import * as T from 'three'
import { Batch, canvasTexture, paint, tailored, sides, pi } from './geometry.js'

export const outfits = [
  { name: 'Chitrali', fabric: 0xf3e4c8, vest: 0x1a4144, scarf: 0x543421, cap: 0xac8662 },
  { name: 'Peshawari', fabric: 0x385275, vest: 0x172436 },
  { name: 'Marigold', fabric: 0xd9912d, shawl: 0x972634 },
  { name: 'Jade', fabric: 0x196963, shawl: 0xe5bf75 },
  { fabric: 0xc0d0d5, cap: 0xf3e3c5, vest: 0x6b5847 },
  { fabric: 0x795743, scarf: 0x1b4538 },
  { fabric: 0x693255, shawl: 0xf5b6af },
  { fabric: 0xede2c2, cap: 0x433b39 },
]

const blockPrint = canvasTexture(128, 128, (ctx) => {
  ctx.fillStyle = '#472620'
  ctx.fillRect(0, 0, 128, 128)
  for (const y of [0, 64, 128])
    for (const x of [0, 64, 128]) {
      ctx.save()
      ctx.translate(x, y)
      for (let i = 0; i < 8; i++) {
        ctx.rotate(pi / 4)
        ctx.fillStyle = '#a74020'
        ctx.strokeStyle = '#da8d40'
        ctx.lineWidth = 1.8
        ctx.beginPath()
        ctx.ellipse(0, 16, 5, 11, 0, 0, pi * 2)
        ctx.fill()
        ctx.stroke()
        ctx.fillStyle = 'ivory'
        ctx.fillRect(-2, 14, 4, 4)
      }
      ctx.restore()
    }
  ctx.strokeStyle = '#fbeac1'
  ctx.lineWidth = 3
  ctx.strokeRect(1, 1, 126, 126)
})
paint(blockPrint)

export function person(index) {
  const { fabric, vest, cap, scarf, shawl } = outfits[index]
  const skin = [0xaf6e49, 0xb37555, 0xc88965, 0xb57650][index % 4]
  const hair = 0x221915
  const root = new T.Group()
  const torso = new Batch()
  tailored(
    torso,
    fabric,
    [
      [0.53, 0.238, 0.16],
      [0.55, 0.239, 0.162],
      [0.82, 0.2, 0.148],
      [1.09, 0.165, 0.124],
      [1.28, 0.198, 0.143],
      [1.4, 0.206, 0.118],
      [1.46, 0.096, 0.086],
      [1.46, 0, 0],
    ],
    0,
    0,
    0.038,
  )
  if (vest) {
    tailored(torso, vest, [
      [0.916, 0.205, 0.16],
      [0.945, 0.207, 0.161],
      [1.11, 0.177, 0.14],
      [1.31, 0.213, 0.15],
      [1.41, 0.209, 0.125],
      [1.47, 0.096, 0.087],
      [1.47, 0, 0],
    ])
    for (let i = 0; i < 6; i++) torso.oval(0xd9a55c, 0, 1 + i * 0.078, -0.15, 0.012, 0.012, 0.008)
    for (const side of sides)
      torso.box(0x18262a, side * 0.122, 1.06, -0.116, 0.087, 0.012, 0.01, [0, -side * 0.52])
  }
  torso.cyl(skin, 0, 1.493, 0, 0.07, 0.145)
  torso.cyl(vest || fabric, 0, 1.465, 0, 0.094, 0.059)
  torso.oval(skin, 0, 1.626, -0.019, 0.107, 0.145, 0.122)
  torso.oval(skin, 0, 1.605, -0.137, 0.017, 0.026, 0.022)
  for (const sign of sides) {
    torso.oval(skin, 0.105 * sign, 1.609, -0.014, 0.019, 0.031, 0.022)
    torso.oval(hair, 0.043 * sign, 1.644, -0.129, 0.022, 0.005, 0.006)
    torso.oval(0x251c18, 0.043 * sign, 1.629, -0.132, 0.012, 0.006, 0.005)
  }
  torso.oval(0x793e32, 0, 1.563, -0.129, 0.027, 0.004, 0.006)
  torso.oval(hair, 0, 1.686, 0.009, 0.119, 0.112, 0.129)
  torso.oval(hair, 0, 1.636, 0.064, 0.104, 0.112, 0.079)
  if (shawl) {
    tailored(
      torso,
      shawl,
      [
        [0.87, 0.186, 0.065, 0.126],
        [1.26, 0.222, 0.1, 0.098],
        [1.43, 0.265, 0.139, 0.037],
        [1.55, 0.151, 0.115, 0.043],
        [1.68, 0.142, 0.124, 0.025],
        [1.76, 0.118, 0.124, 0.005],
        [1.804, 0.074, 0.08],
        [1.823, 0, 0],
      ],
      0,
      0,
      0.036,
    )
    for (const side of sides) {
      torso.rod(shawl, 0.049, [side * 0.104, 1.75, -0.077], [side * 0.138, 1.5, -0.087])
      torso.rod(shawl, 0.063, [side * 0.138, 1.5, -0.087], [-side * 0.076, 1.325, -0.132])
    }
    torso.oval(shawl, 0, 1.769, -0.065, 0.123, 0.055, 0.092)
    tailored(torso, 0xdeb676, [
      [0.54, 0.245, 0.165],
      [0.558, 0.244, 0.164],
    ])
  } else {
    torso.oval(hair, 0, 1.544, -0.049, 0.092, 0.07, 0.103)
    torso.oval(hair, 0, 1.574, -0.135, 0.045, 0.01, 0.012)
    if (index === 0 || index === 7) {
      torso.oval(cap, 0, 1.78, 0.012, 0.142, 0.057, 0.147, [-0.13])
      const roll = new T.TorusGeometry(0.126, 0.026, 8, 22)
      torso.add(roll, cap, 0, 1.751, 0, 1, 1, 1, [pi / 2 - 0.13])
    } else if (cap) {
      torso.cyl(cap, 0, 1.751, 0, 0.13, 0.077)
      torso.oval(cap, 0, 1.782, 0, 0.135, 0.036, 0.135)
    } else {
      for (let i = 0; i < 14; i++) {
        const t = (i * pi) / 7
        torso.oval(
          i % 3 ? hair : 0x31201a,
          0.079 * Math.sin(t),
          1.728 + 0.019 * Math.sin(3 * t),
          0.085 * Math.cos(t),
          0.049,
          0.057,
          0.054,
        )
      }
    }
  }
  if (scarf) {
    for (const sign of sides) {
      const drape = [
        [0.7, 0.1, 0.018, sign * 0.179],
        [0.85, 0.108, 0.026, sign * 0.169],
        [1.06, 0.071, 0.025, sign * 0.137],
        [1.34, 0.079, 0.034, sign * 0.128],
        [1.44, 0.09, 0.05, sign * 0.087],
        [1.493, 0.077, 0.055, sign * 0.03],
        [1.502, 0.065, 0.035, 0],
      ]
      tailored(torso, index === 0 ? 0xffffff : scarf, drape, -0.135, 0, 0.07, index === 0 ? blockPrint : null)
      for (let i = 0; i < 9; i++) torso.cyl(scarf, -0.221 + 0.021 * i, 0.68, sign * 0.18, 0.005, 0.049)
    }
  }
  torso.finish(root)
  for (const side of sides) {
    const leg = new Batch()
    tailored(
      leg,
      fabric,
      [
        [-0.75, 0.066, 0.072],
        [-0.699, 0.069, 0.074],
        [-0.655, 0.087, 0.094],
        [-0.632, 0.078, 0.091],
        [-0.57, 0.093, 0.097],
        [-0.347, 0.105, 0.117],
        [-0.19, 0.11, 0.122],
        [0.046, 0.099, 0.119],
      ],
      0,
      0,
      0.06,
    )
    leg.oval(skin, 0, -0.779, -0.042, 0.067, 0.044, 0.131)
    leg.oval(0x492f21, 0, -0.779, -0.119, 0.076, 0.048, 0.068)
    leg.rod(0x573823, 0.022, [-0.053, -0.787, -0.064], [0.045, -0.728, -0.097])
    leg.rod(0x573823, 0.022, [0.053, -0.787, -0.064], [-0.045, -0.728, -0.097])
    leg.box(0x3e2b1d, 0, -0.786, 0.072, 0.117, 0.04, 0.028)
    leg.oval(0x241c19, 0, -0.813, -0.045, 0.076, 0.023, 0.142)
    const pivot = leg.finish(root)
    pivot.name = 'leg' + side
    pivot.position.set(side * 0.105, 0.838, 0)

    const arm = new Batch()
    tailored(
      arm,
      fabric,
      [
        [-0.49, 0.057, 0.058, -0.064],
        [-0.45, 0.062, 0.062, -0.058],
        [-0.419, 0.071, 0.072, -0.051],
        [-0.3, 0.066, 0.069, -0.016],
        [-0.21, 0.07, 0.074],
        [-0.012, 0.076, 0.08],
        [0.053, 0.057, 0.056],
        [0.081, 0, 0],
      ],
      0,
      0,
      0.045,
    )
    arm.rod(skin, 0.042, [0, -0.47, -0.066], [0, -0.584, -0.1])
    arm.oval(skin, 0, -0.61, -0.112, 0.043, 0.082, 0.055, [0.2])
    const sleeve = arm.finish(root)
    sleeve.name = 'arm' + side
    sleeve.position.set(side * 0.207, 1.35, 0)
    sleeve.rotation.z = side * 0.112
  }
  if (shawl) root.scale.setScalar(0.954)
  return root
}

export function stride(model, phase, amount) {
  const swing = Math.sin(phase) * amount
  model.position.y = Math.abs(Math.sin(phase)) * 0.052 * amount
  model.rotation.z = Math.cos(phase) * 0.034 * amount
  for (const side of sides) {
    model.getObjectByName('leg' + side).rotation.x = side * swing * 0.54
    model.getObjectByName('arm' + side).rotation.x = -0.065 - side * swing * 0.53
  }
}
