import * as T from 'three'
import { clamp } from './geometry.js'

export const specifications = {
  Rickshaw: {
    wheelbase: 1.9,
    radius: 0.73,
    length: 2.76,
    mass: 445,
    top: 18,
    thrust: 4.1,
    grip: 6.2,
    gears: [0, 6, 11, 15],
  },
  Car: {
    wheelbase: 2.61,
    radius: 0.89,
    length: 4.46,
    mass: 1220,
    top: 39,
    thrust: 6.45,
    grip: 9.1,
    gears: [0, 10, 18, 27, 35],
  },
  Pickup: {
    wheelbase: 2.97,
    radius: 0.96,
    length: 5.08,
    mass: 1930,
    top: 32,
    thrust: 4.9,
    grip: 7.45,
    gears: [0, 8, 15, 23, 30],
  },
}

// Bicycle steering model. Longitudinal and lateral acceleration share a tyre grip budget.
export class Drivetrain {
  constructor(kind) {
    this.spec = specifications[kind]
    this.gear = 0
    this.speed = this.lateral = this.steer = this.shift = this.reverseDelay = 0
    this.roll = this.pitch = this.spin = this.slip = this.travel = 0
    this.rpm = 900
    this.load = 0
  }
  step(dt, throttle, turn, brake, road, cargo) {
    const { wheelbase, mass, top, thrust, grip, gears } = this.spec
    const v = Math.abs(this.speed)
    const resistance = road ? 1 : 2.4
    const traction = grip * (road ? 1 : 0.56)
    const gripLimit = Math.atan((wheelbase * traction) / (v * v + 1))
    const steerLimit = Math.min(0.61, gripLimit * 1.28 + 0.031)
    this.steer = T.MathUtils.damp(this.steer, -turn * steerLimit, turn ? 7 : 10, dt)
    this.reverseDelay = Math.max(0, this.reverseDelay - dt)
    const opposite = throttle * this.speed < 0
    if (opposite && v > 0.15) this.reverseDelay = 0.18
    this.braking = brake || opposite
    this.shift = Math.max(0, this.shift - dt)
    if (!this.shift) {
      const up = this.gear < gears.length - 1 && v > gears[this.gear + 1]
      const down = this.gear > 0 && v < gears[this.gear] - 0.98
      if (up || down) {
        this.gear += up ? 1 : -1
        this.shift = 0.17
      }
    }
    const max = throttle < 0 ? 6 : top / resistance
    const power = this.braking || this.reverseDelay || this.shift ? 0 : throttle
    const drive =
      power * thrust * (mass / (mass + (cargo ? 55 : 0))) * (1 - 0.1 * this.gear) * clamp((max - v) / 4, 0, 1)
    this.load = T.MathUtils.damp(this.load, Math.abs(power), 9, dt)
    const rpm = 850 + Math.min(v / (gears[this.gear + 1] || top * 1.1), 1.15) * 3750 + this.load * 580
    this.rpm = T.MathUtils.damp(this.rpm, rpm, 9, dt)
    const drag =
      (0.34 + v * 0.026 + v * v * 0.00135) * resistance + (throttle ? 0 : 0.51) + (!road ? v * 0.13 : 0)
    const stop = this.braking ? traction * 1.2 : drag
    const accel = drive - clamp(this.speed / Math.max(dt, 0.0001), -stop, stop)
    const longitudinal = clamp(accel, -traction, traction)
    this.speed += longitudinal * dt
    const desired = (this.speed * Math.tan(this.steer)) / wheelbase
    const available = Math.sqrt(Math.max(traction ** 2 - (longitudinal * 0.93) ** 2, 0.1))
    const lateralForce = clamp(desired * this.speed, -available, available)
    this.spin = T.MathUtils.damp(
      this.spin,
      lateralForce / (Math.sign(this.speed || 1) * Math.max(0.5, v)),
      13,
      dt,
    )
    const slide = desired * this.speed - lateralForce
    this.lateral += dt * (slide * 0.62 - this.lateral * (road ? 5.8 : 3.1))
    this.lateral = clamp(this.lateral, -4, 4)
    this.slip = clamp(
      (Math.abs(slide) * 0.15 + Math.abs(this.lateral) * 0.3 + (brake ? 0.47 : 0)) * Math.min(1, v / 9),
      0,
      1,
    )
    this.travel += this.speed * dt
    this.roll = T.MathUtils.damp(this.roll, -lateralForce * (mass < 600 ? 0.016 : 0.009), 6.2, dt)
    this.pitch = T.MathUtils.damp(this.pitch, longitudinal * 0.0065, 7.3, dt)
    const bump = road ? 0.003 : 0.019
    this.heave =
      bump * Math.min(1, v * 0.14) * (Math.sin(this.travel * 3.2) + 0.48 * Math.sin(this.travel * 7.7))
  }
  impact(fraction) {
    this.speed *= fraction
    this.lateral = 0
    this.spin *= 0.2
    this.pitch = -0.044
  }
}

// Test the oriented car capsule against the nearest part of another vehicle.
export function intersects(
  vehicle,
  x,
  z,
  radius,
  origin = vehicle.root.position,
  angle = vehicle.root.rotation.y,
) {
  const dx = x - origin.x,
    dz = z - origin.z
  if (dx * dx + dz * dz > 25) return false
  const longitudinal = Math.abs(dx * Math.sin(angle) + dz * Math.cos(angle))
  const sideways = dx * Math.cos(angle) - dz * Math.sin(angle)
  const tip = Math.max(0, longitudinal - vehicle.extent)
  return tip * tip + sideways * sideways < (radius + vehicle.radius) ** 2
}
