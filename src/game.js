import * as T from 'three'
import { Batch, random, pick, pi, sides, clamp } from './geometry.js'
import { createWorld, paved } from './world.js'
import { textures, atmosphere } from './textures.js'
import { person, stride } from './people.js'
import { vehicle } from './vehicles.js'
import { createMap, distance } from './map.js'

const $ = (id) => document.getElementById(id)
const start = new T.Vector3(-5.12, 0, 8.14)
const garage = [
  ['Rickshaw', 0x00655c, -3.72, 5.4, 0],
  ['Car', 0xd4d1c0, 3.77, -27, pi],
  ['Rickshaw', 0xc04629, 69, 2, pi],
  ['Car', 0x1e5d74, -69, 68, 0],
  ['Rickshaw', 0xedaa23, 126, 111, 0],
  ['Car', 0x862b22, -3.84, -242, 0],
  ['Rickshaw', 0x087566, -134, -254, 0],
  ['Car', 0x778993, 264, -108, pi],
  ['Rickshaw', 0x194277, -256, 47, pi],
  ['Car', 0x205948, -33, 264, pi / 2],
]

const stops = [
  { name: 'Qissa Khwani', x: -4.9, z: 3.7, cargo: 'Kahwa leaves', pay: 350 },
  { name: 'Charsadda', x: -4.56, z: -230, cargo: 'Fresh milk', pay: 450 },
  { name: 'Tangi Farms', x: -134.6, z: -238, cargo: 'Wheat sacks', pay: 600 },
  { name: 'Bala Hisar Road', x: -34, z: 140, cargo: 'Spare parts', pay: 500 },
  { name: 'Swabi Farms', x: 256, z: -22, cargo: 'Peach crates', pay: 550 },
  { name: 'Mahabat Khan', x: 28, z: -46, cargo: 'Embroidered shawls', pay: 250 },
]

export function read(key, fallback = 0) {
  try {
    return Number(localStorage.getItem('raahi.' + key)) || fallback
  } catch {
    return fallback
  }
}
export function save(key, value) {
  try {
    localStorage.setItem('raahi.' + key, String(value))
  } catch {
    /* Local files can run with storage disabled. */
  }
}
function angleDiff(target, current) {
  return Math.atan2(Math.sin(target - current), Math.cos(target - current))
}

export function makeRenderer() {
  const renderer = new T.WebGLRenderer({
    canvas: $('view'),
    antialias: false,
    alpha: true,
    powerPreference: 'high-performance',
  })
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = T.PCFSoftShadowMap
  return renderer
}
const prototypes = []
function avatar(index) {
  prototypes[index] ??= person(index)
  return prototypes[index].clone()
}

export function portrait(renderer, index, canvas) {
  const scene = new T.Scene()
  const camera = new T.PerspectiveCamera(32, 1, 0.1, 10)
  camera.position.set(0, 1.27, 3.54)
  camera.lookAt(0, 0.93, 0)
  const actor = avatar(index)
  actor.rotation.y = pi - 0.43
  const sun = new T.DirectionalLight(0xffedcf, 2.22)
  sun.position.set(3, 4, 4)
  scene.add(actor, new T.HemisphereLight(0xffede0, 0xe7c9bc, 1.8), sun)
  const previous = renderer.getSize(new T.Vector2())
  renderer.setSize(360, 360, false)
  renderer.render(scene, camera)
  canvas.width = canvas.height = 360
  canvas.getContext('2d').drawImage(renderer.domElement, 0, 0, 360, 360)
  renderer.setSize(previous.x, previous.y, false)
}

export async function createGame(renderer, input, sound, outfit) {
  const gl = renderer.getContext()
  const info = gl.getExtension('WEBGL_debug_renderer_info')
  const software = info && /swiftshader|llvmpipe|software/i.test(gl.getParameter(info.UNMASKED_RENDERER_WEBGL))
  const compact = software || matchMedia('(pointer:coarse)').matches
  if (software) renderer.shadowMap.enabled = false
  const assets = await textures(compact)
  const scene = new T.Scene()
  const camera = new T.PerspectiveCamera(60, 1, 0.075, 890)
  const environment = atmosphere(scene, assets, compact)
  const world = createWorld(scene, assets, compact)
  const vehicles = garage.map(([kind, color, x, z, yaw]) => {
    const v = vehicle(kind, color, assets)
    v.root.position.set(x, 0, z)
    v.root.rotation.y = yaw
    scene.add(v.root)
    return v
  })
  let carrying = false,
    pin = null,
    car = null,
    nearby = null
  const hero = new T.Group()
  scene.add(hero)
  const shadow = new Batch()
  shadow.plane(assets.under, 0, 0.04, 0, 1.12, 0.94, [-pi / 2])
  shadow.finish(hero, false)
  let clothes
  function wear(index) {
    if (clothes) hero.remove(clothes)
    clothes = avatar(index)
    hero.add(clothes)
    const driver = car?.root.getObjectByName('driver')
    if (driver) {
      driver.removeFromParent()
      seatDriver()
    }
  }
  const pedestrians = []
  function walker(index, x, z, range) {
    const model = avatar(index)
    const group = new T.Group()
    group.add(model)
    group.position.set(x, 0.028, z)
    scene.add(group)
    pedestrians.push({
      group,
      model,
      base: z,
      range,
      pace: 0.9 + random() * 0.5,
      phase: random() * 6,
      dir: pick(sides),
    })
  }
  for (const x of [0, -65, 65, -130, 130])
    for (const side of sides) {
      for (let j = 0; j < 10; j++)
        walker(1 + Math.floor(random() * 7), x + side * (7.72 + random() * 0.26), j * 23 - 89, 8)
    }
  for (const x of [-130, 0, 130])
    for (const side of sides) {
      walker(pick([2, 4, 5]), x + side * 7.71, -246, 19)
    }
  walker(3, 7.56, 2, 5)
  walker(4, -7.54, -4, 5)
  const traffic = []
  function lane(x, z, heading, length, speed) {
    const kind = random() < 0.5 ? 'Car' : 'Rickshaw'
    const v = vehicle(kind, pick([0xc69221, 0xb6c7cc, 0xf4e9d9, 0x9e2a1e, 0x177672]), assets)
    if (kind === 'Rickshaw') seatDriver(v, avatar(4))
    v.root.rotation.y = heading
    v.root.position.set(x, 0, z)
    scene.add(v.root)
    traffic.push({ v, x, z, length, speed, progress: random() * length })
  }
  for (const x of [0, -130, 130, 260, -260])
    for (const s of sides) {
      for (let n = 0; n < 3; n++) lane(x - s * 2, s * 381, s === 1 ? 0 : pi, 762, 7 + random() * 5)
    }
  for (const z of [20, -42, 82, -215, 144])
    for (const s of sides) {
      lane(s * 381, z + s * 2, (s * pi) / 2, 762, 7 + random() * 4)
    }
  const drawMap = createMap(world, vehicles)
  const ring = new T.Mesh(
    new T.RingGeometry(1.21, 1.33, 44),
    new T.MeshBasicMaterial({
      color: 0xffbf38,
      transparent: true,
      opacity: 0.89,
      side: T.DoubleSide,
    }),
  )
  ring.rotation.x = -pi / 2
  scene.add(ring)
  let jobs = Math.max(0, Math.floor(read('jobs'))),
    cash = read('cash')
  wear(outfit)
  let speed = 0,
    heading = 0,
    yaw = 0,
    pitch = 0.18,
    orbit = 0,
    phase = 0,
    time = 0,
    lastMap = -1
  let toastUntil = 0,
    reverseDelay = 0,
    hitCooldown = 0
  const pos = start.clone()
  const current = () => stops[jobs % stops.length]
  const goal = () => stops[(jobs + Number(carrying)) % stops.length]
  const canDeliver = () => distance(pos, goal()) < 4.9 && Math.abs(speed) < 2.6
  const drawAtlas = () => drawMap($('map'), pos, heading, goal(), pin)
  function setPin(p) {
    pin = p
    $('removePin').hidden = !p
    lastMap = -1
    drawAtlas()
  }
  function toast(text) {
    $('toast').textContent = text
    $('toast').hidden = false
    toastUntil = time + 3.35
  }

  function jobInfo() {
    $('contract').textContent = current().cargo + ' • Rs ' + current().pay
    $('objective').textContent = (carrying ? 'Deliver to ' : 'Collect at ') + goal().name
    $('balance').textContent = 'Rs ' + cash.toLocaleString('en-US')
    $('deliver').lastElementChild.textContent = carrying ? 'Deliver' : 'Pick up'
    ring.position.set(goal().x, 0.062, goal().z)
    lastMap = -1
  }
  function deliver() {
    if (!canDeliver()) return
    if (!carrying) {
      carrying = true
      pin = null
      toast('Deliver ' + current().cargo.toLowerCase() + ' to ' + goal().name)
      sound.tone(624, 0.31)
    } else {
      cash += current().pay
      toast('Delivered  •  +Rs ' + current().pay)
      jobs++
      carrying = false
      save('jobs', jobs)
      save('cash', cash)
      sound.reward()
    }
    jobInfo()
  }

  function occupied(x, z, r, ignore) {
    if (world.solid(x, z, r)) return true
    return vehicles.some((v) => {
      if (v === ignore) return false
      const dx = x - v.root.position.x,
        dz = z - v.root.position.z
      if (dx * dx + dz * dz > 16) return false
      const yaw = v.root.rotation.y
      return (
        Math.abs(dx * Math.cos(yaw) - dz * Math.sin(yaw)) < r + v.radius &&
        Math.abs(dx * Math.sin(yaw) + dz * Math.cos(yaw)) < r + v.extent + v.radius
      )
    })
  }

  function clearVehicle(x, z, angle) {
    return [-1, 0, 1].every(
      (s) =>
        !occupied(x + s * Math.sin(angle) * car.extent, z + s * Math.cos(angle) * car.extent, car.radius, car),
    )
  }
  function seatDriver(v = car, model = clothes) {
    if (v?.kind !== 'Rickshaw') return
    const driver = model.clone()
    driver.rotation.z = 0
    driver.name = 'driver'
    driver.scale.multiplyScalar(0.865)
    driver.position.set(0, 0.046, -0.145)
    for (const s of sides) {
      driver.getObjectByName('leg' + s).rotation.x = 0.56
      driver.getObjectByName('arm' + s).rotation.x = 0.95
    }
    v.root.add(driver)
  }

  function onFoot() {
    const driver = car?.root.getObjectByName('driver')
    if (driver) driver.removeFromParent()
    car = null
    hero.visible = true
    speed = 0
    $('speed').hidden = true
    $('horn').hidden = $('brake').hidden = true
    $('sprint').hidden = false
  }
  function drive() {
    if (car) {
      if (Math.abs(speed) > 2.6) return toast('Slow down to exit')
      const angles = [pi / 2, -pi / 2, pi, 0]
      for (const delta of angles) {
        const offset = Math.cos(delta) ** 2 * car.extent + car.radius + 1
        const x = pos.x + Math.sin(heading + delta) * offset
        const z = pos.z + Math.cos(heading + delta) * offset
        if (!occupied(x, z, 0.34)) {
          pos.set(x, 0, z)
          onFoot()
          return
        }
      }
      toast('Move to an open spot to exit')
    } else if (nearby) {
      car = nearby
      pos.copy(car.root.position)
      yaw = heading = car.root.rotation.y
      hero.visible = false
      seatDriver()
      speed = 0
      $('speed').hidden = false
      $('horn').hidden = $('brake').hidden = false
      $('sprint').hidden = true
      sound.tone(88, 0.35, 0.21, 0, 'triangle', 142)
    }
    orbit = 0
    pitch = 0.18
  }

  function reset() {
    onFoot()
    vehicles.forEach((v, i) => {
      const [, , x, z, angle] = garage[i]
      v.root.position.set(x, 0, z)
      v.root.rotation.y = angle
    })
    pos.copy(start)
    heading = yaw = -0.18
    pitch = 0.14
    orbit = 0
    pin = null
    $('removePin').hidden = true
    toastUntil = 0
    jobInfo()
  }
  function look(dx, dy) {
    yaw -= dx * 0.005
    pitch = clamp(pitch + dy * 0.0035, -0.135, 0.98)
    orbit = 1.34
  }

  function walk(dt, forward, right) {
    const strength = Math.min(1, Math.hypot(forward, right))
    const sprint = input('ShiftLeft') || input('ShiftRight') || (strength > 0.93 && input('touch'))
    const pace = sprint ? 6.7 : 3.3
    speed = T.MathUtils.damp(speed, strength * pace, 18, dt)
    if (strength > 0.04) {
      const aim = yaw - Math.atan2(right, forward)
      heading += angleDiff(aim, heading) * (1 - Math.exp(-18 * dt))
      const x = pos.x - Math.sin(aim) * speed * dt
      const z = pos.z - Math.cos(aim) * speed * dt
      if (!occupied(x, pos.z, 0.27)) pos.x = x
      if (!occupied(pos.x, z, 0.27)) pos.z = z
    }
    const old = phase
    phase += speed * dt * (sprint ? 2.1 : 2.78)
    if (Math.floor(phase / pi) !== Math.floor(old / pi)) sound.tone(123, 0.1, 0.079, 0, 'triangle', 40)
    stride(clothes, phase, Math.min(1, speed * 0.21))
    hero.position.copy(pos)
    hero.rotation.y = heading
  }

  function motor(dt, forward, right) {
    const road = paved(pos.x, pos.z)
    const limit = car.max * (road ? 1 : 0.46)
    const braking = input('Space') || speed * forward < 0
    if (braking && forward < 0 && speed > 0) reverseDelay = 0.23
    reverseDelay -= dt
    const aim = input('Space') || (forward < 0 && reverseDelay > 0) ? 0 : forward * (forward < 0 ? 6 : limit)
    const accel = braking ? 22 : !forward ? 5 : road ? 8.8 : 6.6
    speed += clamp(aim - speed, -accel * dt, accel * dt)
    const turn = (right * clamp(speed / 4, -1, 1) * dt * 1.93) / (1 + Math.abs(speed) * 0.041)
    if (clearVehicle(pos.x, pos.z, heading - turn)) heading -= turn
    const x = pos.x - Math.sin(heading) * speed * dt
    const z = pos.z - Math.cos(heading) * speed * dt
    if (clearVehicle(x, z, heading)) pos.set(x, 0, z)
    else {
      if (Math.abs(speed) > 4) sound.tone(94, 0.32, 0.21, 0, 'triangle', 32)
      speed *= -0.19
    }
    car.roll(speed * dt, -right * 0.37)
    car.root.position.copy(pos)
    car.root.rotation.y = heading
    car.root.rotation.z = T.MathUtils.damp(car.root.rotation.z, -turn * 2.12, 6, dt)
    if (orbit < 0) yaw += angleDiff(heading, yaw) * (1 - Math.exp(-5.8 * dt))
    $('speed').firstElementChild.textContent = Math.round(Math.abs(speed) * 3.6)
  }

  function bustle(dt) {
    for (const v of vehicles) v.root.visible = distance(pos, v.root.position) < (compact ? 72 : 152)
    for (const p of pedestrians) {
      const here = p.group.position
      if (Math.abs(here.z - p.base) > p.range) p.dir = here.z > p.base ? -1 : 1
      const gap = distance(pos, here)
      if (gap < 2 && (pos.z - here.z) * p.dir > 0) p.dir *= -1
      here.z += p.dir * p.pace * dt
      p.phase += p.pace * dt * 4.63
      p.group.visible = gap < (compact ? 35 : 63)
      if (p.group.visible) {
        p.group.rotation.y = p.dir > 0 ? pi : 0
        stride(p.model, p.phase, 0.42)
      }
    }
    hitCooldown -= dt
    for (const a of traffic) {
      const root = a.v.root
      const fx = -Math.sin(root.rotation.y),
        fz = -Math.cos(root.rotation.y)
      const here = root.position
      const dx = pos.x - here.x,
        dz = pos.z - here.z
      const gap = Math.hypot(dx, dz)
      const ahead = fx * dx + fz * dz
      const lateral = Math.abs(fx * dz - fz * dx)
      const blocked = gap < 8 && lateral < (car ? 1.95 : 1.34) && ahead > 0
      if (!blocked) {
        a.progress = (a.progress + dt * a.speed) % a.length
        if (root.visible) a.v.roll(dt * a.speed)
      }
      if (car && gap < 2.38 && lateral < 1.62 && Math.abs(speed) > 4 && hitCooldown <= 0) {
        speed *= -0.26
        hitCooldown = 1
        sound.horn()
      }
      here.set(a.x + fx * a.progress, 0, a.z + fz * a.progress)
      root.visible = distance(pos, here) < (compact ? 80 : 162)
    }
  }

  const projected = new T.Vector3()
  function view() {
    const height = car ? 1.41 : 1.21
    let reach = car ? 6.38 + Math.abs(speed) * 0.037 : 3.58
    const vertical = Math.sin(pitch)
    const dx = Math.sin(yaw) * Math.cos(pitch),
      dz = Math.cos(yaw) * Math.cos(pitch)
    for (let d = 0.38; d < reach; d += 0.17) {
      if (world.solid(pos.x + d * dx, pos.z + d * dz, 0.16, height + vertical * d)) {
        reach = Math.max(0.28, d - 0.22)
        break
      }
    }
    camera.position.set(pos.x + reach * dx, Math.max(0.29, height + reach * vertical), pos.z + reach * dz)
    camera.lookAt(pos.x, height, pos.z)
    camera.updateMatrixWorld()
    environment(camera, pos)
    const destination = pin || goal()
    const dist = distance(pos, destination)
    projected.set(destination.x, 2.87 + Math.sin(time * 2) * 0.13, destination.z).project(camera)
    const marker = $('marker')
    marker.hidden = dist < 4.9 || projected.z > 1 || Math.abs(projected.x) > 0.97
    if (!marker.hidden) {
      marker.classList.toggle('pinned', !!pin)
      marker.style.left = 50 + projected.x * 50 + '%'
      marker.style.top = clamp(50 - projected.y * 50, 14, 84) + '%'
      marker.lastElementChild.textContent = Math.round(dist) + ' m'
    }
  }
  function hud() {
    nearby = null
    let closest = 3.32
    for (const v of vehicles) {
      const d = distance(pos, v.root.position)
      if (d < closest) {
        nearby = v
        closest = d
      }
    }
    $('drive').hidden = !car && !nearby
    if (car || nearby)
      $('drive').lastElementChild.textContent = car ? 'Exit ' + car.kind : 'Drive ' + nearby.kind
    $('deliver').hidden = !canDeliver()
    $('toast').hidden = time >= toastUntil
    if (pin && distance(pos, pin) < 5) {
      pin = null
      toast('Waypoint reached')
    }
    if (time - lastMap > 0.075) {
      drawMap($('mini'), pos, heading, goal(), pin)
      lastMap = time
    }
  }

  function resize() {
    const pixels = software ? 430000 : compact ? 1050000 : 2600000
    const ratio = Math.min(devicePixelRatio * 1.25, 1.8, Math.sqrt(pixels / (innerWidth * innerHeight)))
    renderer.setPixelRatio(ratio)
    renderer.setSize(innerWidth, innerHeight, false)
    camera.aspect = innerWidth / innerHeight
    camera.fov = camera.aspect < 1 ? 72 : 60
    camera.updateProjectionMatrix()
  }
  function frame(seconds) {
    const forward = clamp(
      input('KeyW') + input('ArrowUp') - input('KeyS') - input('ArrowDown') + input('forward'),
      -1,
      1,
    )
    const right = clamp(
      input('KeyD') + input('ArrowRight') - input('KeyA') - input('ArrowLeft') + input('right'),
      -1,
      1,
    )
    // Substep at low frame rates to avoid tunnelling through buildings.
    const steps = Math.max(1, Math.ceil(seconds * 60))
    for (let i = 0; i < steps; i++) {
      const dt = seconds / steps
      time += dt
      orbit -= dt
      if (car) motor(dt, forward, right)
      else walk(dt, forward, right)
      bustle(dt)
    }
    world.update(time, pos)
    sound.update(seconds, !!car, Math.abs(speed))
    hud()
    view()
    renderer.render(scene, camera)
  }
  reset()
  resize()
  return {
    frame,
    resize,
    look,
    wear,
    drive,
    deliver,
    reset,
    drawAtlas,
    setPin,
    horn: () => {
      if (car) sound.horn()
    },
    hasPin: () => !!pin,
  }
}
