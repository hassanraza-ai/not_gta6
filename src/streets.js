import * as T from 'three'
import { clamp, pi, pick, random, sides, Batch } from './geometry.js'
import { distance } from './map.js'
import { stride } from './people.js'
import { vehicle } from './vehicles.js'
import { intersects } from './driving.js'

function turnTo(current, target, rate) {
  return current + Math.atan2(Math.sin(target - current), Math.cos(target - current)) * rate
}

// Offset each side of a circuit for left-hand traffic. Sample the rounded
// corners once, at approximately half-metre intervals, for constant-speed travel.
function circuit(left, top, right, bottom, reverse) {
  const corners = [
    [left, top],
    [right, top],
    [right, bottom],
    [left, bottom],
  ]
  if (reverse) corners.reverse()
  const lane = reverse ? -1.86 : 1.86
  const points = corners.map(
    ([x, z]) => new T.Vector3(x + (x === left ? -lane : lane), 0, z + (z === top ? -lane : lane)),
  )
  const path = new T.CurvePath()
  const curves = points.map((center, i) => {
    const before = points[(i + 3) % 4],
      after = points[(i + 1) % 4]
    const start = center.clone().lerp(before, 6.3 / center.distanceTo(before))
    const end = center.clone().lerp(after, 6.3 / center.distanceTo(after))
    return new T.QuadraticBezierCurve3(start, center, end)
  })
  for (let i = 0; i < 4; i++) {
    path.add(curves[i])
    path.add(new T.LineCurve3(curves[i].v2, curves[(i + 1) % 4].v0))
  }
  const length = path.getLength()
  const count = Math.ceil(length * 2)
  const samples = Array.from({ length: count }, (_, i) => path.getPoint(i / count))
  return {
    length,
    at(travel, out) {
      const f = ((travel % length) / length) * count
      const i = Math.floor(f)
      return out.copy(samples[i]).lerp(samples[(i + 1) % count], f - i)
    },
  }
}

export function streetLife(scene, assets, avatar, parked, world, compact) {
  const walkers = [],
    traffic = []
  function resident(x, z, side, low, high, canCross = false) {
    const index = pick([1, 2, 3, 4, 5, 6, 7])
    const model = avatar(index)
    const group = new T.Group()
    group.add(model)
    const shadow = new Batch()
    shadow.plane(assets.under, 0, 0.041, 0, 0.87, 0.83, [-pi / 2])
    shadow.finish(group, false)
    const offset = 7.75 + random() * 0.28
    group.position.set(x + side * offset, 0.021, z)
    group.scale.setScalar(0.91 + random() * 0.135)
    group.rotation.y = pick([0, pi])
    scene.add(group)
    walkers.push({
      group,
      model,
      x,
      offset,
      side,
      low,
      high,
      canCross,
      mode: 'walk',
      target: low + random() * (high - low),
      wait: 0,
      pace: 1.03 + random() * 0.61,
      phase: random() * 6,
      speed: 0,
      look: 0,
    })
  }
  for (const x of [-130, -65, 0, 65, 130])
    for (const side of sides) {
      for (const start of [-104, -42, 20, 82]) {
        for (let k = 0; k < (x === 0 ? 4 : 2); k++) {
          resident(x, start + 9 + k * 11 + random() * 4, side, start + 7, start + 54, k === 0)
        }
      }
      if (x % 130 === 0) for (let k = 0; k < 3; k++) resident(x, -265 + k * 14, side, -270, -224)
    }

  const loops = [
    [0, -215, 130, 82],
    [-65, -42, 0, 82],
    [0, -104, 65, 20],
    [-130, -104, 130, 144],
    [-260, -215, 0, 20],
    [0, -325, 260, 144],
    [-130, -215, 130, 260],
    [-65, 20, 65, 144],
    [-260, -325, 260, 260],
    [-130, -42, 65, 82],
    [0, 20, 130, 144],
    [-130, -104, 0, 20],
  ]
  const palette = [0xe8ded1, 0x8c9499, 0x9a392e, 0x234755, 0x2c343c, 0x477557]
  for (const bounds of loops)
    for (const reverse of [false, true]) {
      const route = circuit(...bounds, reverse)
      const count = Math.ceil(route.length / 356)
      for (let i = 0; i < count; i++) {
        const kind = pick(['Car', 'Car', 'Rickshaw', 'Pickup'])
        const v = vehicle(kind, pick(palette), assets, traffic.length + parked.length)
        const driver = avatar(kind === 'Rickshaw' ? pick([1, 4, 7]) : 1 + (traffic.length % 7))
        v.seatDriver(driver)
        const travel = ((i + random()) * route.length) / count
        route.at(travel, v.root.position)
        const ahead = route.at(travel + 1, new T.Vector3())
        const current = v.root.position
        if (
          traffic.some((a) => distance(a.v.root.position, current) < 10) ||
          distance(current, { x: -4, z: 5 }) < 9
        )
          continue
        v.root.rotation.y = Math.atan2(current.x - ahead.x, current.z - ahead.z)
        const cruise = (kind === 'Rickshaw' ? 8 : 10) + random() * 3.6
        traffic.push({
          route,
          v,
          driver,
          travel,
          cruise,
          speed: cruise * 0.6,
          limit: cruise,
          id: traffic.length,
        })
        scene.add(v.root)
      }
    }

  function pedestrian(p, dt, time, pos, car, playerSpeed) {
    const here = p.group.position
    const gap = distance(here, pos)
    p.group.visible = gap < (compact ? 39 : 68)
    const atShop = p.mode === 'shop'
    p.wait -= dt
    const avoid = gap < (car ? 3.6 : 1.4)
    if (atShop && p.wait <= 0) {
      const targetSide = p.x - p.side * p.offset
      if (
        p.canCross &&
        random() < 0.41 &&
        !world.solid(targetSide, here.z, 0.31) &&
        !world.solid(p.x - 5.7, here.z, 0.4) &&
        !world.solid(p.x + 5.7, here.z, 0.4)
      )
        p.mode = 'wait'
      else {
        p.target = p.target < (p.low + p.high) / 2 ? p.high - random() * 9 : p.low + random() * 9
        p.mode = 'walk'
      }
    }
    if (p.mode === 'wait') {
      const busy = traffic.some(
        (a) =>
          Math.abs(a.v.root.position.x - p.x) < 4.6 &&
          Math.abs(a.v.root.position.z - here.z) < a.speed * 3.7 + 7,
      )
      const blocked = parked.some(
        (v) => Math.abs(v.root.position.x - p.x) < 6 && Math.abs(v.root.position.z - here.z) < 3,
      )
      if (!busy && !blocked && gap > Math.abs(playerSpeed) * 3 + 5) {
        p.side *= -1
        p.mode = 'cross'
      } else if (p.wait < -5) {
        p.mode = 'walk'
        p.target = p.target < (p.low + p.high) / 2 ? p.high - random() * 9 : p.low + random() * 9
      }
    }
    const crossing = p.mode === 'cross'
    let tx = p.x + p.side * p.offset,
      tz = p.target
    if (crossing) tz = here.z
    if (avoid && !crossing) tx = p.x + p.side * 8.16
    const moving = (crossing || p.mode === 'walk') && (!avoid || crossing || car)
    let goal = moving ? Math.atan2(here.x - tx, here.z - tz) : p.side < 0 ? pi / 2 : -pi / 2
    if (avoid && !car) goal = Math.atan2(here.x - pos.x, here.z - pos.z)
    if (p.mode === 'wait') goal = (p.side * pi) / 2
    p.group.rotation.y = turnTo(p.group.rotation.y, goal, 1 - Math.exp(-dt * 7))
    let pace = moving ? (crossing ? (gap < 6 ? 3.6 : 2.05) : p.pace) : 0
    if (p.group.visible && !crossing && moving) {
      for (const other of walkers) {
        if (p === other || !other.group.visible) continue
        const there = other.group.position
        if ((there.z - here.z) * (tz - here.z) > 0 && distance(here, there) < 0.83) {
          tx += tz > here.z ? 0.38 : -0.38
          pace *= 0.6
        }
      }
    }
    const remaining = Math.hypot(tx - here.x, tz - here.z)
    p.speed = T.MathUtils.damp(p.speed, pace, 9, dt)
    const step = Math.min(p.speed * dt, remaining)
    const dx = (tx - here.x) / Math.max(0.001, remaining),
      dz = (tz - here.z) / Math.max(0.001, remaining)
    const x = here.x + dx * step,
      z = here.z + dz * step
    if ((moving && remaining < 0.11) || (moving && world.solid(x, z, 0.18))) {
      p.mode = 'shop'
      p.wait = 1 + random() * 5
      p.speed = 0
    } else if (moving) {
      here.set(x, 0.021, z)
      p.phase += step * 4.4
    }
    if (p.group.visible) {
      p.look = T.MathUtils.damp(p.look, avoid ? 0.38 : Math.sin(time * 0.92 + p.low) * 0.17, 4, dt)
      stride(p.model, p.phase, Math.min(0.86, p.speed * 0.37), time, p.look)
    }
  }

  // Plan before moving so braking at crossings does not depend on update order.
  const ahead = new T.Vector3(),
    future = new T.Vector3()
  function plan(a, pos, car) {
    const here = a.v.root.position
    a.route.at(a.travel + 1, ahead)
    const fx = ahead.x - here.x,
      fz = ahead.z - here.z
    a.route.at(a.travel + 11, future)
    const curve = Math.abs(fx * (future.z - here.z) - fz * (future.x - here.x))
    let limit = curve > 1.4 ? 5.1 : a.cruise
    const yieldTo = (p, r, pace = 0) => {
      const x = p.x - here.x,
        z = p.z - here.z
      const along = fx * x + fz * z
      if (along <= 0 || along > 30 || Math.abs(fx * z - fz * x) > a.v.radius + r) return
      const clear = along - a.v.extent - a.v.radius - r - 1.24
      limit = Math.min(
        limit,
        Math.max(0, Math.min(clear * 1.12, Math.sqrt(Math.max(0, clear * 8 + pace * pace)))),
      )
    }
    if (car) {
      const angle = car.root.rotation.y
      for (const k of [-1, 0, 1]) {
        future.set(pos.x + k * car.extent * Math.sin(angle), 0, pos.z + k * car.extent * Math.cos(angle))
        yieldTo(future, car.radius + 0.12)
      }
    } else yieldTo(pos, 0.61)
    for (const v of parked) if (v !== car) yieldTo(v.root.position, v.radius)
    for (const p of walkers) if (p.mode === 'cross') yieldTo(p.group.position, 0.53)
    for (const other of traffic) {
      if (other === a) continue
      const there = other.v.root.position
      if (Math.abs(there.x - here.x) > 31 || Math.abs(there.z - here.z) > 31) continue
      const angle = other.v.root.rotation.y
      const dot = -fx * Math.sin(angle) - fz * Math.cos(angle)
      if (dot > 0.5) yieldTo(there, other.v.radius + other.v.extent, other.speed)
      else if (Math.abs(dot) < 0.75) {
        const dx = there.x - here.x,
          dz = there.z - here.z
        const approach = fx * dx + fz * dz
        const cross = dx * Math.sin(angle) + dz * Math.cos(angle)
        if (
          approach > 0 &&
          cross > -2 &&
          cross < 18 &&
          (cross < approach - 1 || (Math.abs(cross - approach) <= 1 && a.id > other.id))
        ) {
          limit = Math.min(limit, Math.max(0, (approach - 5) * 0.9))
        }
      }
    }
    a.limit = limit
  }
  function blocksPlayer(v, next, angle, pos, car) {
    if (Math.abs(next.x - pos.x) > 6 || Math.abs(next.z - pos.z) > 6) return false
    if (!car) return intersects(v, pos.x, pos.z, 0.32, next, angle)
    const dx = Math.sin(car.root.rotation.y) * car.extent,
      dz = Math.cos(car.root.rotation.y) * car.extent
    return (
      intersects(v, pos.x, pos.z, car.radius, next, angle) ||
      intersects(v, pos.x - dx, pos.z - dz, car.radius, next, angle) ||
      intersects(v, pos.x + dx, pos.z + dz, car.radius, next, angle)
    )
  }
  const next = new T.Vector3()
  let decision = 0
  function update(dt, time, pos, car, speed) {
    for (const p of walkers) pedestrian(p, dt, time, pos, car, speed)
    decision -= dt
    if (decision <= 0) {
      for (const a of traffic) plan(a, pos, car)
      decision = 0.095
    }
    for (const a of traffic) {
      const { v, route } = a
      const here = v.root.position
      const length = dt * a.speed
      a.speed += clamp(a.limit - a.speed, -7.4 * dt, 2.6 * dt)
      const travel = (a.travel + length) % route.length
      route.at(travel, next)
      route.at(travel + 1.28, ahead)
      const heading = Math.atan2(next.x - ahead.x, next.z - ahead.z)
      if (blocksPlayer(v, next, heading, pos, car)) {
        a.speed = 0
        v.roll(0, 0, { braking: true })
        continue
      }
      a.travel = travel
      here.copy(next)
      route.at(a.travel + 3.7, future)
      const angle = Math.atan2(ahead.x - future.x, ahead.z - future.z)
      v.root.rotation.y = heading
      const gap = distance(here, pos)
      v.root.visible = gap < (compact ? 89 : 158)
      a.driver.visible = gap < (compact ? 19 : 36)
      if (v.root.visible)
        v.roll(length, clamp(Math.sin(angle - heading), -0.46, 0.46), { braking: a.limit < a.speed - 0.31 })
    }
  }
  function occupied(x, z, r) {
    return traffic.some((a) => Math.abs(a.v.root.position.x - x) < 4 && intersects(a.v, x, z, r))
  }
  return { traffic, walkers, update, occupied }
}
