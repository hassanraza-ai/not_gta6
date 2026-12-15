import fabricUrl from '../assets/fabric.webp'
import facesUrl from '../assets/faces.webp'
import * as T from 'three'
import { Batch, clamp, paint, tailored, sides, pi } from './geometry.js'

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

const loader = new T.TextureLoader()
function atlas(path) {
  const tex = loader.load(path)
  tex.colorSpace = T.SRGBColorSpace
  tex.anisotropy = 3
  paint(tex)
  return tex
}
const cloth = atlas(fabricUrl)
const faces = atlas(facesUrl)
const veil = new T.MeshLambertMaterial({ map: cloth, side: T.DoubleSide, vertexColors: true })

// Each row follows the drape from one folded edge, around the back of
// the head, to the other edge. Shorter arcs leave the face uncovered.
function dupatta(batch, tint) {
  const rows = [
    [0.816, 0.191, 0.032, 0.157, pi],
    [0.894, 0.208, 0.04, 0.148, pi],
    [1.19, 0.228, 0.069, 0.128, pi],
    [1.284, 0.232, 0.099, 0.092, pi],
    [1.337, 0.257, 0.177, 0.036, pi],
    [1.384, 0.266, 0.188, 0.014, pi],
    [1.413, 0.242, 0.166, 0.006, pi],
    [1.453, 0.189, 0.16, 0.002, pi],
    [1.484, 0.159, 0.154, 0.001, 2.93],
    [1.519, 0.143, 0.156, 0, 2.57],
    [1.564, 0.139, 0.158, 0, 2.39],
    [1.647, 0.133, 0.161, 0, 2.32],
    [1.698, 0.131, 0.161, 0, 2.47],
    [1.731, 0.124, 0.159, 0, 2.81],
    [1.743, 0.119, 0.154, 0, pi],
    [1.779, 0.096, 0.116, 0.003, pi],
    [1.806, 0.052, 0.066, 0.006, pi],
    [1.813, 0, 0, 0.006, pi],
  ]
  const points = [],
    colors = [],
    indices = [],
    uv = []
  const count = 48
  rows.forEach(([y, w, d, offset, arc], j) => {
    for (let k = 0; k <= count; k++) {
      const t = k / count,
        a = arc * (2 * t - 1)
      const edge = Math.min(k, count - k)
      const hem = edge === 0 && arc < pi
      const wave = 1 + 0.019 * Math.sin(11 * a + 4 * y) + 0.013 * Math.cos(6 * a - 7 * y) + (hem ? 0.026 : 0)
      const fold = Math.max(0, 1 - Math.abs(y - 1.39) * 9) * Math.max(0, -Math.cos(a)) ** 2
      points.push(
        w * wave * Math.sin(a),
        y + fold * 0.032 * Math.sin(a * 2.5) + 0.014 * Math.sin(a) * (1.81 - y),
        offset + d * wave * Math.cos(a) - fold * 0.017 * Math.cos(105 * y + a * 4),
      )
      colors.push((hem ? 0.65 : 0.96) * wave * (1 - 0.14 * fold))
      uv.push(0.508 + 0.484 * t, 0.008 + 0.473 * (y - 0.81))
      if (j && k) {
        const p = points.length / 3 - 1
        indices.push(p - count - 2, p - count - 1, p, p, p - 1, p - count - 2)
      }
    }
  })
  const clothMesh = new T.BufferGeometry()
  clothMesh.setAttribute('position', new T.Float32BufferAttribute(points, 3))
  clothMesh.setAttribute('shade', new T.Float32BufferAttribute(colors, 1))
  clothMesh.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  clothMesh.setIndex(indices)
  clothMesh.computeVertexNormals()
  batch.add(clothMesh, tint, 0, 0, 0, 1, 1, 1, null, veil)
}

// Cross sections narrow around the chin and forehead. Sculpt the nose,
// cheekbones and sockets into the front surface before computing normals.
function head(batch, woman, skin, hair, variant) {
  const vertices = [],
    uv = [],
    colors = [],
    indices = []
  const cols = 36,
    rows = 32
  const bump = (value, center, width) => Math.exp(-(((value - center) / width) ** 2))
  const jaw = woman ? 0.92 : 0.97 + variant * 0.009
  const radii = [0.046, 0.075, 0.088, 0.095, 0.101, 0.102, 0.105, 0.104, 0.105, 0.104, 0.094, 0.065, 0.001]
  for (let j = 0; j <= rows; j++) {
    const h = j / rows
    const section = Math.min(h * 12, 11.999)
    const i = Math.floor(section)
    const radius = T.MathUtils.lerp(radii[i], radii[i + 1], section - i)
    for (let k = 0; k <= cols; k++) {
      const a = (k / cols) * 2 * pi
      const x = radius * Math.sin(a) * jaw
      const front = Math.max(0, -Math.cos(a))
      const nose = bump(x, 0, 0.017) * (0.02 * bump(h, 0.447, 0.139) + 0.014 * bump(h, 0.354, 0.044))
      const eye = bump(Math.abs(x), 0.039, 0.023) * 0.009 * bump(h, 0.536, 0.047)
      const cheek = bump(Math.abs(x), 0.05, 0.036) * 0.012 * bump(h, 0.41, 0.081)
      const depth = 0.064 + 0.051 * Math.sin(Math.min(1, h + 0.057) * pi)
      const z = depth * Math.cos(a) - 0.081 * (1 - h) ** 3 - 0.011 - front * (nose + cheek - eye)
      vertices.push(x, 1.506 + h * 0.265, z)
      const u = 0.5 - x / 0.187
      uv.push((woman ? 0.5 : 0) + 0.495 * clamp(u, 0.02, 0.98), clamp((h - 0.04) * 1.27, 0.014, 0.985))
      colors.push(0.7 + front * 0.41)
      if (j && k) {
        const p = j * (cols + 1) + k
        indices.push(p - cols - 2, p - cols - 1, p, p, p - 1, p - cols - 2)
      }
    }
  }
  const surface = new T.BufferGeometry()
  surface.setAttribute('position', new T.Float32BufferAttribute(vertices, 3))
  surface.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  surface.setAttribute('shade', new T.Float32BufferAttribute(colors, 1))
  surface.setIndex(indices)
  surface.computeVertexNormals()
  batch.add(surface, variant % 2 ? 0xf3d9cc : 0xffffff, 0, 0, 0, 1, 1, 1, null, faces)
  for (const side of sides) {
    batch.oval(skin, 0.098 * side, 1.617, -0.001, 0.022, 0.034, 0.018, [0.15])
    batch.oval(0x80452c, 0.108 * side, 1.615, -0.009, 0.009, 0.019, 0.01)
    if (!woman) batch.oval(hair, 0.096 * side, 1.658, -0.022, 0.014, 0.061, 0.034)
  }
  batch.oval(hair, 0, woman ? 1.736 : 1.704, 0.008, 0.115, woman ? 0.064 : 0.089, 0.132)
  batch.oval(hair, 0, 1.647, 0.049, 0.107, 0.105, 0.083)
  for (let i = -6; i <= 6; i++) {
    const a = i * 0.249
    batch.oval(
      hair,
      Math.sin(a) * 0.084,
      1.58 + 0.012 * Math.cos(i * 2),
      Math.cos(a) * 0.066 + 0.041,
      0.029,
      0.037,
      0.031,
      [0.24, a],
    )
  }
}

const clothColor = (tint, brightness = 1.58) => new T.Color(tint).multiplyScalar(brightness)
const joints = new WeakMap()
function rig(model) {
  if (!joints.has(model)) {
    const bones = {}
    model.traverse((part) => {
      if (part.name) bones[part.name] = part
    })
    joints.set(model, bones)
  }
  return joints.get(model)
}

export function person(index) {
  const { fabric, vest, cap, scarf, shawl } = outfits[index]
  const cotton = clothColor(fabric)
  const skin = [0xaf6e49, 0xb37555, 0xc88965, 0xb57650][index % 4]
  const hair = index === 7 ? 0x453128 : 0x211710
  const root = new T.Group()
  const torso = new Batch()
  tailored(
    torso,
    cotton,
    [
      [0.545, 0.23, 0.168],
      [0.569, 0.234, 0.167],
      [0.73, 0.218, 0.169],
      [0.905, 0.193, 0.139],
      [0.965, 0.179, 0.13],
      [1.065, 0.173, 0.122],
      [1.2, 0.178, 0.129],
      [1.3, 0.203, 0.133],
      [1.387, 0.214, 0.107],
      [1.43, 0.173, 0.093],
      [1.466, 0.077, 0.069],
      [1.466, 0, 0],
    ],
    0,
    0,
    0.046,
    cloth,
  )
  if (vest) {
    tailored(
      torso,
      clothColor(vest, 1.89),
      [
        [0.913, 0.206, 0.154],
        [0.932, 0.207, 0.154],
        [1.026, 0.191, 0.138],
        [1.084, 0.186, 0.133],
        [1.29, 0.214, 0.146],
        [1.405, 0.221, 0.115],
        [1.466, 0.097, 0.083],
        [1.467, 0, 0],
      ],
      0,
      0,
      0.012,
      cloth,
      1,
    )
    for (let i = 0; i < 6; i++) torso.oval(0xb18b52, 0, 0.994 + i * 0.076, -0.144, 0.009, 0.009, 0.007)
    for (const s of sides) {
      torso.box(0x192b2b, s * 0.105, 1.034, -0.119, 0.098, 0.011, 0.007, [0, -s * 0.45])
      torso.rod(0x233430, 0.004, [s * 0.055, 0.952, 0.144], [s * 0.068, 1.33, 0.139])
    }
    torso.box(vest, 0, 1.026, 0.135, 0.256, 0.021, 0.014)
    torso.box(0xbda177, 0, 1.026, 0.144, 0.037, 0.022, 0.004)
  }
  torso.cyl(skin, 0, 1.508, 0, 0.068, 0.163)
  torso.cyl(vest || fabric, 0, 1.462, 0, 0.092, 0.059)
  torso.cyl(fabric, 0, 1.494, 0, 0.079, 0.018)
  const skull = new Batch()
  head(skull, !!shawl, skin, hair, index)
  if (shawl) {
    const tint = clothColor(shawl)
    dupatta(torso, tint)
    tailored(torso, 0xd2a861, [
      [0.55, 0.243, 0.176],
      [0.569, 0.244, 0.176],
    ])
  } else if (cap) {
    tailored(
      skull,
      clothColor(cap),
      [
        [1.715, 0.121, 0.139],
        [1.73, 0.134, 0.148],
        [1.753, 0.132, 0.149],
        [1.79, 0.135, 0.141],
        [1.818, 0.107, 0.106],
        [1.831, 0, 0],
      ],
      0,
      0,
      0.026,
      cloth,
      1,
    )
    if (index !== 4) {
      const roll = new T.TorusGeometry(0.125, 0.024, 10, 28)
      skull.add(roll, cap, 0, 1.739, 0, 1, 1.095, 1, [pi / 2 - 0.104])
      skull.add(roll, 0x694834, 0, 1.728, 0, 1, 1.095, 0.27, [pi / 2 - 0.104])
    }
  } else {
    for (let i = 0; i < 15; i++) {
      const a = (i * pi * 2) / 15
      skull.oval(
        i % 3 ? hair : 0x36251e,
        0.076 * Math.sin(a),
        1.726 + 0.014 * Math.sin(3 * a),
        0.092 * Math.cos(a),
        0.039,
        0.054,
        0.044,
        [-0.31, a],
      )
    }
  }
  if (scarf) {
    for (const sign of sides) {
      const drape = [
        [0.675, 0.117, 0.022, sign * 0.189],
        [0.728, 0.113, 0.028, sign * 0.183],
        [0.938, 0.093, 0.023, sign * 0.159],
        [1.082, 0.085, 0.028, sign * 0.144],
        [1.312, 0.089, 0.034, sign * 0.132],
        [1.411, 0.102, 0.055, sign * 0.084],
        [1.473, 0.095, 0.063, sign * 0.031],
        [1.507, 0.077, 0.042, 0],
        [1.509, 0, 0, 0],
      ]
      tailored(torso, clothColor(scarf, 1.85), drape, -0.147, 0, 0.079, cloth, 3)
      for (const y of [0.704, 0.732, 0.772]) torso.box(0x9a5a26, -0.147, y, sign * 0.211, 0.217, 0.008, 0.008)
      for (let i = 0; i < 15; i++) torso.cyl(scarf, -0.255 + 0.015 * i, 0.654, sign * 0.185, 0.0035, 0.049)
    }
  }
  const chest = torso.finish(root)
  chest.name = 'chest'
  const neck = new T.Group()
  chest.add(neck)
  neck.name = 'neck'
  neck.position.y = 1.52
  skull.finish(neck).position.y = -1.52

  for (const side of sides) {
    const b = new Batch()
    tailored(
      b,
      cotton,
      [
        [-0.411, 0.093, 0.092],
        [-0.347, 0.1, 0.107],
        [-0.226, 0.103, 0.113],
        [-0.028, 0.104, 0.12],
        [0.052, 0.099, 0.117],
      ],
      0,
      0,
      0.049,
      cloth,
      2,
    )
    const leg = b.finish(root)
    leg.name = 'leg' + side
    leg.position.set(0.103 * side, 0.852, 0)
    tailored(
      b,
      cotton,
      [
        [-0.368, 0.058, 0.069],
        [-0.338, 0.063, 0.071],
        [-0.304, 0.079, 0.094],
        [-0.283, 0.067, 0.071],
        [-0.242, 0.084, 0.092],
        [-0.143, 0.091, 0.104],
        [0.009, 0.093, 0.098],
        [0.047, 0.081, 0.093],
      ],
      0,
      0,
      0.058,
      cloth,
      2,
    )
    const knee = b.finish(leg)
    knee.name = 'knee' + side
    knee.position.y = -0.39
    b.oval(skin, 0, -0.02, -0.042, 0.061, 0.044, 0.128)
    b.oval(0x492f21, 0, -0.021, -0.12, 0.071, 0.046, 0.069)
    for (const s of sides) b.rod(0x674324, 0.021, [s * 0.057, -0.021, -0.04], [-s * 0.045, 0.021, -0.107])
    b.box(0x392519, 0, -0.021, 0.072, 0.117, 0.037, 0.028)
    b.oval(0x221b19, 0, -0.057, -0.044, 0.074, 0.025, 0.148)
    const foot = b.finish(knee)
    foot.name = 'foot' + side
    foot.position.y = -0.39
    tailored(
      b,
      cotton,
      [
        [-0.316, 0.064, 0.068],
        [-0.278, 0.066, 0.072],
        [-0.218, 0.064, 0.073],
        [-0.074, 0.08, 0.081],
        [0.008, 0.081, 0.084],
        [0.068, 0.053, 0.058],
        [0.086, 0, 0],
      ],
      0,
      0,
      0.048,
      cloth,
      2,
    )
    const arm = b.finish(chest)
    arm.name = 'arm' + side
    arm.position.set(0.205 * side, 1.347, 0)
    arm.rotation.z = side * 0.103
    tailored(
      b,
      cotton,
      [
        [-0.261, 0.052, 0.051],
        [-0.23, 0.053, 0.052],
        [-0.211, 0.066, 0.065],
        [-0.178, 0.058, 0.065],
        [-0.086, 0.07, 0.068],
        [0, 0.068, 0.067],
        [0.034, 0.054, 0.059],
      ],
      0,
      0,
      0.053,
      cloth,
      2,
    )
    b.rod(skin, 0.033, [0, -0.243, 0], [0, -0.302, 0])
    b.oval(skin, 0, -0.333, 0, 0.035, 0.062, 0.044)
    b.oval(skin, -side * 0.021, -0.33, -0.039, 0.015, 0.039, 0.018, [0.45])
    for (let i = 0; i < 4; i++)
      b.oval(skin, 0, -0.384 + 0.005 * Math.abs(i - 1), -0.027 + 0.018 * i, 0.015, 0.042, 0.011)
    const elbow = b.finish(arm)
    elbow.name = 'elbow' + side
    elbow.position.y = -0.288
  }
  if (shawl) root.scale.setScalar(0.954)
  return root
}

export function seated(model) {
  const bones = rig(model)
  model.rotation.set(0, 0, 0)
  bones.chest.rotation.set(0, 0, 0)
  bones.neck.rotation.y = 0
  for (const s of sides) {
    bones['leg' + s].rotation.x = 1.35
    bones['knee' + s].rotation.x = -1.29
    bones['foot' + s].rotation.x = -0.06
    bones['arm' + s].rotation.x = 0.72
    bones['elbow' + s].rotation.x = 0.72
  }
}

export function stride(model, phase, amount, time = 0, look = 0) {
  const bones = rig(model)
  const run = Math.max(0, amount - 0.58) / 0.42
  const bob = (0.012 - 0.044 * Math.sin(phase) ** 2) * amount
  model.position.y = bob
  bones.chest.rotation.y = -Math.sin(phase) * amount * 0.125
  bones.chest.rotation.x = -run * 0.059
  bones.neck.rotation.y = look - bones.chest.rotation.y * 0.57
  bones.neck.rotation.x = Math.sin(time * 2.8) * 0.024
  model.rotation.z = Math.cos(phase) * 0.024 * amount
  for (const side of sides) {
    const swing = side * Math.sin(phase) * amount
    const lift = Math.max(0, side * Math.cos(phase)) * amount
    const forward = 0.397 * swing - 0.11 * run * lift
    const height = 0.762 + bob - lift * (0.135 + 0.205 * run)
    const flex = Math.acos(clamp(Math.hypot(height, forward) / 0.78, 0, 1))
    const angle = Math.atan2(forward, height)
    bones['leg' + side].rotation.x = angle + flex
    bones['knee' + side].rotation.x = -2 * flex
    bones['foot' + side].rotation.x = flex - angle - lift * 0.48
    bones['arm' + side].rotation.x = -0.135 - 0.48 * swing - 0.32 * run
    bones['elbow' + side].rotation.x = 0.22 + 0.82 * run - 0.18 * swing
  }
}
