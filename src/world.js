import * as T from 'three'
import { gate } from './gate.js'
import { Batch, pick, random, sides, pi } from './geometry.js'

export const streets = [-260, -130, -65, 0, 65, 130, 260]
export const avenues = [-325, -215, -104, -42, 20, 82, 144, 260]
export const bridges = [-260, -130, 0, 130, 260]
export const canal = -155
export const extent = 360
const ground = [-pi / 2]
const stone = [0xc1a688, 0xcb9066, 0xb6836b, 0xefcd9f, 0xe9c9aa]
const fabricColors = [0xf39c18, 0xdc3535, 0x168854, 0xf5df8d, 0x206696, 0xcd2579]

export function district(x, z) {
  if (Math.abs(z + 121) < 10 && Math.abs(x) < 13) return 'Bab-e-Khyber'
  if (Math.abs(z - canal) < 18) return 'Kabul River'
  if (z < canal) {
    if (Math.abs(x) < 80 && z > -265) return 'Charsadda'
    return x > 0 ? 'Mardan Fields' : 'Tangi Farms'
  }
  if (Math.abs(x) > 141 || z > 154) return x > 0 ? 'Swabi Farms' : 'Jamrud'
  if (x > 0 && x < 65 && z < -42) return 'Mahabat Khan'
  if (Math.abs(x) < 38 && z < 42) return 'Qissa Khwani'
  return z > 70 ? 'Bala Hisar Road' : 'Old City'
}

export function paved(x, z) {
  return (
    streets.some((road) => Math.abs(x - road) < 4.9 && (bridges.includes(road) || (z >= -104 && z <= 144))) ||
    avenues.some((road) => Math.abs(z - road) < 4.9)
  )
}

export function createWorld(scene, t, compact) {
  const blocks = []
  const chunks = []
  const grid = new Map()
  const chunkSize = 16
  const index = (v) => Math.floor(v / chunkSize)
  const key = (i, j) => i * 1000 + j
  function block(x, z, w, d, h = 4) {
    const rect = { x, z, w, d, h }
    blocks.push(rect)
    for (let i = index(x - w / 2 - 3); i <= index(x + w / 2 + 3); i++) {
      for (let j = index(z - d / 2 - 3); j <= index(z + d / 2 + 3); j++) {
        const k = key(i, j)
        if (!grid.has(k)) grid.set(k, [])
        grid.get(k).push(rect)
      }
    }
  }
  function solid(x, z, r, y = 0) {
    if (Math.abs(x) > extent - r || Math.abs(z) > extent - r) return true
    const nearby = grid.get(key(index(x), index(z)))
    return nearby?.some((o) => y < o.h && Math.abs(x - o.x) < o.w / 2 + r && Math.abs(z - o.z) < o.d / 2 + r)
  }

  gate(scene, block)
  // The long roads cross the river on five concrete bridges.
  const land = new Batch()
  const sand = new T.Color().setRGB(3.75, 2.8, 1.71)
  land.plane(t.road, 0, -0.036, 0, 1720, 1720, ground, [0, 0, 173, 173], sand)
  for (const x of streets) {
    const through = bridges.includes(x)
    const length = through ? 1050 : 248
    land.plane(t.road, x, -0.006, through ? 0 : 20, 10, length, ground, [0, 0, 1, length / 10])
    for (let z = through ? -412 : -97; z < (through ? 412 : 144); z += 7) {
      if (avenues.some((v) => Math.abs(v - z) < 6)) continue
      land.box(0xe6d8b9, x, -0.002, z, 0.104, 0.008, 2.96)
      for (const s of sides) land.box(0xeee3c6, x + 4.73 * s, -0.002, z, 0.104, 0.008, 7)
    }
  }
  for (const z of avenues) {
    land.plane(t.road, 0, 0.001, z, 1050, 10, ground, [0, 0, 105, 1])
    for (let x = -412; x < 412; x += 7) {
      if (streets.some((v) => Math.abs(v - x) < 6)) continue
      land.box(0xe8d6b0, x, 0.004, z, 2.92, 0.007, 0.11)
    }
  }
  const water = new T.Mesh(
    new T.PlaneGeometry(1000, 23),
    new T.MeshPhongMaterial({
      color: 0x59978c,
      specular: 0xc8edf7,
      shininess: 14,
      bumpMap: t.road,
      bumpScale: 0.46,
    }),
  )
  water.material.bumpMap = t.road.clone()
  water.material.bumpMap.repeat.set(96, 5)
  water.rotation.x = -pi / 2
  water.position.set(0, -0.019, canal)
  scene.add(water)
  let lastBank = -422
  for (const next of [...bridges, 422]) {
    const length = next - lastBank - 10
    const x = (lastBank + next) / 2
    block(x, canal, length, 23, 0.3)
    for (const s of sides) land.box(0xb39c77, x, 0.09, canal + s * 11.55, length, 0.23, 0.4)
    lastBank = next
  }
  for (const x of bridges)
    for (const side of sides) {
      const edge = x + side * 4.98
      block(edge, canal, 0.32, 26, 1.14)
      land.box(0xc1ad90, edge, 0.25, canal, 0.34, 0.5, 26)
      land.box(0x89735c, edge, 1.06, canal, 0.22, 0.17, 26)
      for (let z = -12; z <= 12; z += 2) {
        land.box(0xd9c8ae, edge, 0.72, canal + z, 0.25, 0.68, 0.25)
        land.box(0x362d23, edge, 0.27, canal + z, 0.354, 0.43, 1)
      }
    }
  land.finish(scene, false)

  function tree(b, x, z, height) {
    block(x, z, 0.51, 0.51, height * 0.44)
    const yaw = random() * pi
    for (let n = 0; n < 2; n++) {
      b.plane(t.neem, x, height / 2 - 0.11, z, height * (0.81 + n * 0.1), height, [0, yaw + (pi / 2) * n])
    }
    b.cyl(0x604132, x, height * 0.13, z, 0.195, height * 0.26)
    b.plane(t.under, x, 0.04, z, height * 0.79, height * 0.68, ground)
  }

  function house(b, x, z, w, d, h, facing, shop = false) {
    const tint = pick(stone)
    const sheet = shop ? t.shops : t.houses
    const u = Math.floor(random() * 3) / 3,
      v = Math.floor(random() * 2) / 2
    const a = Math.sin(facing),
      c = Math.cos(facing)
    const width = Math.abs(a) > 0.5 ? d : w
    const depth = Math.abs(a) > 0.5 ? w : d
    block(x, z, width, depth, h)
    b.box(tint, x, h * 0.5, z, width, h, depth)
    for (let i = 0; i < 4; i++) {
      const angle = facing + (i * pi) / 2
      const offset = (i % 2 ? w : d) * 0.5 + 0.014
      b.plane(
        i === 0 ? sheet : t.houses,
        x + Math.sin(angle) * offset,
        h * 0.5,
        z + Math.cos(angle) * offset,
        i % 2 ? d : w,
        h,
        [0, angle],
        [u + 0.002, v + 0.002, 1 / 3 - 0.004, 0.496],
      )
    }
    b.box(tint, x, h + 0.08, z, width + 0.32, 0.16, depth + 0.32)
    const fx = x + (a * d) / 2,
      fz = z + (c * d) / 2
    if (shop) {
      const wood = 0x63432c
      const upper = h * 0.568
      b.box(wood, fx + a * 0.31, upper, fz + c * 0.31, w * 0.72, 0.16, 0.65, [0, facing])
      b.box(0x4e3627, fx + a * 0.44, h * 0.957, fz + c * 0.44, w * 0.74, 0.18, 0.89, [0, facing])
      b.box(wood, fx + a * 0.61, upper + 0.81, fz + c * 0.61, w * 0.693, 0.081, 0.08, [0, facing])
      for (let i = -7; i <= 7; i++) {
        const offset = i * w * 0.048
        const x = fx + c * offset + a * 0.61,
          z = fz - a * offset + c * 0.61
        if (i % 7 === 0) b.box(wood, x, upper + h * 0.194, z, 0.092, h * 0.395, 0.092)
        else b.box(wood, x, upper + 0.42, z, 0.04, 0.77, 0.04)
      }

      // Projecting shade cloth, wooden supports and a valance above the counter.
      const cloth = pick([0xe4b261, 0x953a29, 0x336d5c, 0xdcd0ae, 0xa95126])
      b.box(cloth, fx + a * 0.76, h * 0.299, fz + c * 0.76, w - 0.17, 0.08, 1.57, [0.145, facing])
      b.box(cloth, fx + a * 1.5, h * 0.299 - 0.182, fz + c * 1.5, w - 0.17, 0.19, 0.054, [0, facing])
      for (const end of sides) {
        const dx = fx + c * end * (w / 2 - 0.22),
          dz = fz - a * end * (w / 2 - 0.22)
        b.rod(0x694634, 0.031, [dx, h * 0.294 - 0.6, dz], [dx + a * 1.29, h * 0.294 - 0.1, dz + c * 1.29])
      }
    }
    if (random() < 0.48) {
      b.box(tint, x, h + 0.91, z, w * 0.48, 1.81, d * 0.47)
      b.cyl(pick([0x46434a, 0x63859b, 0xc1b29a]), x, h + 2.36, z, 0.59, 1.17)
    }
    if (random() < 0.18) {
      // Rooftop antenna and a small angled satellite dish.
      const post = x + width * 0.32
      b.cyl(0x675f54, post, h + 0.74, z, 0.026, 1.45)
      b.oval(0xd6cebb, post, h + 1.43, z, 0.45, 0.085, 0.45, [0.93, 0.52])
      b.rod(0x585653, 0.022, [post, h + 1.24, z], [post + 0.27, h + 1.72, z + 0.42])
    }
    b.plane(t.under, fx, 0.046, fz, w * 1.38, 3.6, [-pi / 2, facing])
  }

  function dome(b, x, z, bottom, radius) {
    const ivory = 0xf5e2bf
    b.cyl(ivory, x, bottom, z, radius * 0.86, radius * 0.5)
    b.oval(ivory, x, bottom + radius * 0.62, z, radius, radius * 0.86, radius)
    b.cyl(0x98632b, x, bottom + radius * 1.66, z, radius * 0.038, radius * 0.8)
    b.oval(0xc59232, x, bottom + radius * 1.59, z, radius * 0.123, radius * 0.123, radius * 0.123)
  }
  function mosque(b) {
    const red = 0xe9dec5,
      trim = 0xfff3d8
    block(32, -75, 38, 27, 16)
    b.box(red, 32, 5.45, -75, 38, 10.9, 27)
    for (const y of [1, 9.6, 11]) b.box(trim, 32, y, -75, 38.33, 0.28, 27.33)
    for (let x = 16; x < 51; x += 5.33) {
      b.box(trim, x, 3.82, -61.48, 4.39, 6.58, 0.29)
      b.oval(trim, x, 7.1, -61.48, 2.195, 1.96, 0.16)
      b.oval(0x483129, x, 7.02, -61.4, 1.88, 1.71, 0.25)
      b.box(0x483129, x, 3.82, -61.32, 3.76, 6.51, 0.29)
    }
    for (const x of [21, 32, 43]) dome(b, x, -74, 11.44, x === 32 ? 6.48 : 4.18)
    for (const x of [12, 52])
      for (const z of [-60, -90]) {
        block(x, z, 3, 3, 25)
        b.cyl(red, x, 12.27, z, 1.53, 24.54)
        for (const y of [5, 12, 19, 24]) {
          b.cyl(trim, x, y, z, 1.92, 0.55)
          b.cyl(trim, x, y + 0.72, z, 1.56, 0.23)
        }
        for (let i = 0; i < 8; i++)
          b.cyl(trim, x + 1.16 * Math.cos((i * pi) / 4), 26, z + 1.16 * Math.sin((i * pi) / 4), 0.136, 3.13)
        dome(b, x, z, 27.53, 1.82)
      }
  }

  function stall(b, x, z) {
    block(x, z, 1.32, 2.7, 2.4)
    b.box(0x805131, x, 0.768, z, 1.32, 0.31, 2.69)
    const awning = pick(fabricColors)
    for (const sign of sides) {
      b.box(0x593625, x, 0.392, z + sign * 1.05, 1.1, 0.78, 0.103)
      b.cyl(0x5f4627, x, 1.479, z + sign * 1.21, 0.038, 1.78)
    }
    for (let j = 0; j < 9; j++)
      b.box(j % 2 ? awning : 0xffeba6, x, 2.35, z - 1.24 + j * 0.31, 1.85, 0.132, 0.312)
    for (let i = 0; i < 5; i++) {
      const tint = pick([0xe8a328, 0xea5925, 0x73961c, 0xd13516])
      for (let k = 0; k < 5; k++) {
        b.oval(tint, x + (k - 2) * 0.24, 0.975 + random() * 0.068, z + (i - 2) * 0.49, 0.148, 0.146, 0.215)
      }
    }
  }

  for (const left of [-130, -65, 0, 65])
    for (const top of [-104, -42, 20, 82]) {
      const b = new Batch()
      b.plane(t.paving, left + 32.5, 0.025, top + 31, 54.8, 51.8, ground, [0, 0, 12.8, 12.8])
      if (left === 0 && top === -104) {
        mosque(b)
        for (const x of [10, 28, 47]) tree(b, x, -52, 9)
      } else {
        // Each city block has a courtyard accessible through the centre alley.
        for (const sign of sides) {
          const x = left + 32.5 + sign * 19.2
          for (let k = 0; k < 5; k++) {
            const z = top + 12.65 + 9.16 * k
            const shop = Math.abs(x) < 25 || (top === -42 && random() < 0.85) || random() < 0.23
            house(
              b,
              x,
              z,
              9.08,
              9.42,
              shop ? 8.08 + random() * 1.26 : 6.6 + random() * 4,
              (sign * pi) / 2,
              shop,
            )
          }
          for (const offset of [-9.43, 9.43]) {
            house(
              b,
              left + 32.5 + offset,
              top + 31 + sign * 18.43,
              9.5,
              7.28,
              7.9,
              sign < 0 ? pi : 0,
              random() < 0.4,
            )
          }
          tree(b, left + 32.5 + sign * 7, top + 32, 9 + random() * 5)
        }
      }
      if (left === 0 || left === -65) {
        const side = left === 0 ? 1 : -1
        stall(b, side * 6.76, top + 23)
        tree(b, side * 6.42, top + 12, 9 + random() * 4)
        tree(b, side * 6.32, top + 40, 8 + random() * 2)
      }
      chunks.push({ x: left + 32.5, z: top + 31, group: b.finish(scene) })
    }

  // Power lines and strings of pennants cross the market streets.
  const street = new Batch()
  for (const x of [-65, 0, 65]) {
    for (let z = -101; z < 132; z += 29) {
      const px = x + 5.57
      street.cyl(0x746253, px, 3.86, z, 0.106, 7.75)
      street.box(0x413c33, px, 7.34, z, 1.81, 0.1, 0.106)
      block(px, z, 0.22, 0.22, 7.8)
      for (const dx of [-0.72, 0, 0.72]) {
        for (let n = 0; n < 5; n++) {
          const point = (i) => [px + dx, 7.45 - 0.7 * Math.sin((i * pi) / 5), z + i * 5.8]
          street.rod(0x352c24, 0.018, point(n), point(n + 1))
        }
      }
    }
  }
  for (const z of [-33, 34]) {
    const point = (i) => [i * 0.8 - 8, 6.77 - Math.sin((pi * i) / 20) * 1.55, z + 0.13 * i]
    for (let i = 0; i < 20; i++) {
      street.rod(0x433124, 0.012, point(i), point(i + 1))
      const [x, y, pz] = point(i + 0.5)
      street.box(pick(fabricColors), x, y - 0.267, pz, 0.4, 0.48, 0.014, [0.16 * random(), -0.16, 0.086])
    }
  }
  street.finish(scene)

  for (const x of [-130, 0, 130])
    for (const s of sides) {
      const village = new Batch()
      for (let n = 0; n < 5; n++) {
        house(village, x + s * 13, -227 - 10 * n, 9.48, 9, 5.8 + random() * 1.5, (-s * pi) / 2)
        if (n % 2 === 0) tree(village, x + s * 6.94, -226 - 10 * n, 9 + random() * 4)
      }
      for (let n = 0; n < 3; n++) house(village, x + s * (24 + 10 * n), -227, 9.75, 9, 6.25, 0)
      chunks.push({ x: x + 27 * s, z: -247, group: village.finish(scene) })
    }

  // Crop rows follow the field boundaries. Keep a clear path to each bridge.
  const fields = []
  const xs = [-460, -350, -260, -130, 0, 130, 260, 350, 460]
  const zs = [-455, -325, -215, -173, -137, -104, -42, 20, 82, 144, 260, 355, 455]
  for (let i = 1; i < xs.length; i++)
    for (let j = 1; j < zs.length; j++) {
      const x = (xs[i] + xs[i - 1]) / 2,
        z = (zs[j] + zs[j - 1]) / 2
      if ((Math.abs(x) < 130 && z > -104 && z < 144) || z === canal) continue
      const w = xs[i] - xs[i - 1] - 15,
        d = zs[j] - zs[j - 1] - 15
      const b = new Batch()
      const hue = pick([0xcdad47, 0xbec34a, 0x91b438, 0x6ba031, 0xe3bb54])
      const village = z === -270 && Math.abs(x) < 195
      if (village) {
        for (let k = -1; k <= 1; k++) tree(b, x + k * 14, z + 21, 11 + random() * 3)
      } else {
        const base = new T.Color(hue).multiplyScalar(2.8)
        b.plane(t.road, x, -0.024, z, w, d, ground, [0, 0, w * 0.14, d * 0.14], base)
        for (let n = 0; n < d; n += 1.7) {
          b.plane(t.crop, x, 0.305, z - d / 2 + n, w, 0.716, null, [0, 0, w / 3.6, 1], hue)
        }
        for (let n = 0; n < w; n += 2.25) {
          b.plane(t.crop, x - w / 2 + n, 0.303, z, d, 0.68, [0, pi / 2], [0, 0, d / 3.7, 1], hue)
        }
      }
      const crops = b.finish(scene, false)
      fields.push({ x, z, crops })
      for (const side of sides) {
        for (let k = 0; k < 4; k++) {
          if (random() < 0.66) tree(b, x + (side * w) / 2, z + (random() - 0.5) * d, 7 + random() * 8)
        }
      }
      chunks.push({ x, z, group: b.finish(scene) })
    }
  function update(time, pos) {
    water.material.bumpMap.offset.x = time * 0.055
    for (const { x, z, group } of chunks)
      group.visible = Math.hypot(x - pos.x, z - pos.z) < (compact ? 197 : 310)
    for (const { x, z, crops } of fields) crops.visible = Math.abs(x - pos.x) < 165 && Math.abs(z - pos.z) < 165
  }
  return { solid, blocks, update }
}
