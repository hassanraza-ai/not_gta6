import assert from 'node:assert/strict'
import test from 'node:test'
import { Drivetrain, intersects, specifications } from '../src/driving.js'

function advance(drive, seconds, { throttle = 1, steer = 0, brake = false, road = true, cargo = false } = {}) {
  for (let i = 0; i < seconds * 60; i++) drive.step(1 / 60, throttle, steer, brake, road, cargo)
  return drive
}

test('gears change and the vehicles accelerate at different rates', () => {
  const [car, truck, auto] = ['Car', 'Pickup', 'Rickshaw'].map((kind) => advance(new Drivetrain(kind), 10))
  assert.ok(car.speed > truck.speed && truck.speed > auto.speed)
  for (const d of [car, truck, auto]) {
    assert.ok(d.gear > 0 && d.speed <= d.spec.top)
    advance(d, 7, { brake: true })
    assert.equal(d.speed, 0)
    advance(d, 2, { throttle: -1 })
    assert.ok(d.speed < 0 && d.speed >= -6)
  }
})

test('cargo affects acceleration and loose surfaces increase stopping distance', () => {
  for (const kind of Object.keys(specifications)) {
    const full = advance(new Drivetrain(kind), 3, { cargo: true })
    const empty = advance(new Drivetrain(kind), 3)
    assert.ok(full.speed < empty.speed)
    function stop(road) {
      const drive = new Drivetrain(kind)
      drive.speed = 12
      return advance(drive, 5, { brake: true, road }).travel
    }
    assert.ok(stop(false) > stop(true))
  }
})

test('steering changes direction in reverse and skids remain bounded', () => {
  const d = new Drivetrain('Car')
  advance(d, 6, { steer: 1 })
  assert.ok(d.spin < 0 && d.slip > 0 && d.slip <= 1)
  advance(d, 9, { throttle: -1, steer: 1 })
  assert.ok(d.speed < 0 && d.spin > 0)
  assert.ok(Math.abs(d.lateral) <= 4)
})

test('collision checks follow the orientation of a pickup and its proposed position', () => {
  const root = { position: { x: 20, z: 5 }, rotation: { y: Math.PI / 2 } }
  const { radius, length } = specifications.Pickup
  const pickup = { root, radius, extent: length / 2 - radius }
  assert.ok(intersects(pickup, 22.4, 5, 0.25))
  assert.ok(!intersects(pickup, 20, 7.4, 0.25))
  assert.ok(intersects(pickup, 20, 7.4, 0.25, root.position, 0))
  assert.ok(!intersects(pickup, 22.4, 5, 0.25, { x: 15, z: 5 }))
})
