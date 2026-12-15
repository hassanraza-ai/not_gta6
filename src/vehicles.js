import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { Batch, canvasTexture, paint, pi, sides } from './geometry.js'

const rubber = 0x19191c,
  chrome = 0xbabec0,
  gold = 0xf4be58,
  glass = 0x28404b
const plate = canvasTexture(256, 76, (ctx) => {
  ctx.fillStyle = '#e9e7d6'
  ctx.fillRect(0, 0, 256, 76)
  ctx.fillStyle = '#00633b'
  ctx.fillRect(0, 0, 44, 76)
  ctx.fillStyle = '#242828'
  ctx.font = 'bold 44px sans-serif'
  ctx.fillText('PSH 786', 51, 55)
})
paint(plate)
const rounded = new RoundedBoxGeometry(1, 1, 1, 2, 0.14)
function body(batch, tint, x, y, z, w, h, d) {
  // RoundedBoxGeometry is non-indexed.
  if (!rounded.index) rounded.setIndex(Array.from({ length: rounded.attributes.position.count }, (_, i) => i))
  batch.add(rounded, tint, x, y, z, w, h, d)
}

function wheel(parent, x, z, r) {
  const batch = new Batch()
  const axle = [0, 0, pi / 2]
  batch.cyl(rubber, 0, 0, 0, r, 0.2, axle)
  batch.cyl(chrome, 0, 0, 0, r * 0.66, 0.205, axle)
  batch.cyl(0x414142, 0, 0, 0, r * 0.45, 0.21, axle)
  batch.cyl(chrome, 0, 0, 0, r * 0.24, 0.225, axle)
  for (let i = 0; i < 6; i++) {
    batch.cyl(
      chrome,
      0,
      0.33 * r * Math.sin((i * pi) / 3),
      0.33 * r * Math.cos((i * pi) / 3),
      0.017,
      0.221,
      axle,
    )
  }
  const tire = batch.finish(parent)
  tire.position.set(x, r, z)
  tire.rotation.order = 'YXZ'
  return tire
}

function rickshaw(b, color, art) {
  const cream = 0xf2daa6
  b.box(rubber, 0, 0.34, 0.19, 1.25, 0.096, 1.98)
  body(b, color, 0, 0.53, 0.89, 1.4, 0.53, 0.91)
  body(b, color, 0, 0.72, -0.792, 1.14, 0.66, 0.35)
  b.box(cream, 0, 1.38, -0.795, 1.12, 0.8, 0.05, [-0.14])
  b.box(glass, 0, 1.396, -0.841, 1.046, 0.618, 0.048, [-0.14])
  b.box(chrome, 0, 1.38, -0.874, 0.025, 0.63, 0.023, [-0.14])
  b.cyl(chrome, 0, 0.764, -1.004, 0.166, 0.112, [pi / 2])
  b.cyl(0xffeda1, 0, 0.764, -1.067, 0.137, 0.03, [pi / 2])
  b.box(color, 0, 1.2, 1.272, 1.36, 1.17, 0.096)
  b.plane(art, 0, 1.256, 1.324, 1.335, 0.821)
  b.box(gold, 0, 0.845, 1.328, 1.36, 0.03, 0.018)
  b.box(chrome, 0, 0.34, 1.348, 1.428, 0.078, 0.062)
  b.plane(plate, 0, 0.529, 1.353, 0.398, 0.12)
  b.box(0x592c1d, 0, 0.81, 0.991, 1.21, 0.156, 0.465)
  b.box(0x4c2c21, 0, 1.052, 1.148, 1.2, 0.402, 0.102)
  body(b, 0x48231f, 0, 0.724, -0.104, 0.662, 0.14, 0.416)
  b.box(0x3c2520, 0, 0.94, 0.062, 0.65, 0.397, 0.089)
  b.rod(rubber, 0.034, [-0.365, 1.014, -0.424], [0.365, 1.014, -0.424])
  b.rod(chrome, 0.038, [0, 1.01, -0.429], [0, 0.66, -0.71])
  body(b, cream, 0, 1.818, 0.214, 1.47, 0.221, 2.312)
  for (const s of sides) {
    b.box(chrome, s * 0.65, 1.044, 0.298, 0.048, 1.485, 0.048)
    b.box(chrome, s * 0.651, 1.211, 1.221, 0.056, 1.025, 0.064)
    b.box(color, s * 0.674, 0.62, 0.872, 0.06, 0.06, 0.942)
    b.box(chrome, s * 0.69, 0.975, 0.962, 0.03, 0.05, 0.58)
    b.box(gold, s * 0.691, 0.672, 0.843, 0.044, 0.041, 0.9)
    b.plane(art, s * 0.737, 1.803, 0.219, 2.174, 0.191, [0, (s * pi) / 2], [0, 0, 1, 0.27])
    b.rod(chrome, 0.012, [s * 0.507, 1.141, -0.805], [s * 0.789, 1.362, -0.807])
    b.oval(rubber, s * 0.79, 1.379, -0.812, 0.083, 0.113, 0.037)
    b.oval(chrome, s * 0.79, 1.379, -0.796, 0.07, 0.095, 0.035)
    b.box(chrome, s * 0.53, 0.596, 1.348, 0.172, 0.288, 0.028)
    b.box(0xb81811, s * 0.53, 0.542, 1.375, 0.131, 0.127, 0.026)
    b.box(0xf89721, s * 0.53, 0.676, 1.375, 0.131, 0.085, 0.026)
    b.box(0xf3901b, s * 0.434, 0.761, -0.974, 0.117, 0.078, 0.054)
    b.rod(chrome, 0.028, [s * 0.125, 0.242, -1.047], [s * 0.125, 0.696, -0.813])
  }
  b.plane(art, 0, 1.799, 1.375, 1.38, 0.132, null, [0, 0, 1, 0.21])
  for (let i = -7; i <= 7; i++) {
    b.oval(i % 2 ? gold : 0xe03427, i * 0.09, 0.295, 1.353, 0.021, 0.044, 0.02)
  }
}

function car(b, color) {
  for (const s of sides) {
    b.box(rubber, s * 0.828, 0.579, 0, 0.042, 0.082, 3.36)
    b.box(color, s * 0.704, 1.142, -0.039, 0.053, 0.526, 0.084)
    b.box(rubber, s * 0.862, 1.043, -0.803, 0.248, 0.104, 0.132)
    b.box(0xe3d0a0, s * 0.553, 0.677, -1.865, 0.455, 0.195, 0.04)
    b.box(0xae1b16, s * 0.55, 0.664, 1.865, 0.401, 0.191, 0.042)
    b.box(0xff9410, s * 0.69, 0.689, 1.895, 0.092, 0.076, 0.019)
    for (const offset of [-0.15, 0.79]) b.box(chrome, s * 0.836, 0.841, offset, 0.031, 0.032, 0.166)
  }
  body(b, color, 0, 0.599, 0, 1.668, 0.687, 3.71)
  body(b, glass, 0, 1.117, 0.234, 1.421, 0.707, 2.121)
  b.box(glass, 0, 1.154, -0.91, 1.306, 0.076, 0.798, [0.82])
  for (const side of sides) {
    b.box(color, side * 0.664, 1.147, -0.947, 0.058, 0.747, 0.075, [-0.733])
    b.box(color, side * 0.683, 1.141, 1.227, 0.054, 0.542, 0.15)
    b.box(rubber, 0, 0.395, side * 1.847, 1.683, 0.166, 0.131)
  }
  body(b, color, 0, 1.465, 0.272, 1.424, 0.083, 2.078)
  b.box(rubber, 0, 0.661, -1.862, 0.617, 0.203, 0.042)
  b.box(chrome, 0, 0.68, -1.887, 0.614, 0.033, 0.022)
  b.plane(plate, 0, 0.614, 1.863, 0.445, 0.134)
}

export function vehicle(kind, color, assets) {
  const root = new T.Group()
  const b = new Batch()
  const auto = kind === 'Rickshaw'
  if (auto) rickshaw(b, color, assets.art)
  else car(b, color)
  b.finish(root)
  b.plane(assets.under, 0, 0.022, 0, auto ? 2.26 : 2.86, auto ? 3.86 : 5, [-pi / 2])
  b.finish(root, false)
  const wheels = []
  if (auto) wheels.push(wheel(root, 0, -1.04, 0.247))
  for (const s of sides) {
    if (auto) wheels.push(wheel(root, s * 0.626, 0.865, 0.26))
    else for (const end of sides) wheels.push(wheel(root, s * 0.796, end * 1.183, 0.319))
  }
  function roll(distance, steer = 0) {
    for (const tire of wheels) {
      tire.rotation.x -= distance / tire.position.y
      if (tire.position.z < 0) tire.rotation.y = steer
    }
  }
  return { kind, root, roll, radius: auto ? 0.78 : 0.87, extent: auto ? 0.63 : 1.023, max: auto ? 17 : 30 }
}
