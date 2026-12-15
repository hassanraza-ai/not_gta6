import * as T from 'three'

let seed = 12345
export function random() {
  seed = (Math.imul(1664525, seed) + 1013904223) | 0
  return (seed >>> 0) / 4294967296
}
export const pick = (items) => items[Math.floor(random() * items.length)]
export const clamp = T.MathUtils.clamp
export const pi = Math.PI
export const sides = [-1, 1]

export function canvasTexture(width, height, draw) {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  draw(canvas.getContext('2d'), width, height)
  const texture = new T.CanvasTexture(canvas)
  texture.colorSpace = T.SRGBColorSpace
  texture.wrapS = texture.wrapT = T.RepeatWrapping
  texture.anisotropy = 4
  return texture
}

const plain = new T.MeshLambertMaterial({ vertexColors: true })
const materials = new Map()
export function paint(texture, options = {}) {
  const material = new T.MeshLambertMaterial({ vertexColors: true, map: texture, ...options })
  materials.set(texture, material)
  return material
}
const cube = new T.BoxGeometry()
const flat = new T.PlaneGeometry()
const ball = new T.SphereGeometry(1, 10, 7)
const pipe = new T.CylinderGeometry(1, 1, 1, 10)
const transform = new T.Matrix4()
const rotation = new T.Quaternion()
const vector = new T.Vector3()
const scale = new T.Vector3()
const position = new T.Vector3()
const normalMatrix = new T.Matrix3()
const color = new T.Color()
const euler = new T.Euler()
const up = new T.Vector3(0, 1, 0)

// Accumulate indexed geometry per material, so a decorated block or vehicle
// can be drawn with just a few calls regardless of the number of parts.
export class Batch {
  parts = new Map()
  add(geometry, tint, x, y, z, w, h, d, angles, texture, uv) {
    const material = texture?.isMaterial ? texture : materials.get(texture) || plain
    if (!this.parts.has(material)) {
      this.parts.set(material, { vertices: [], normals: [], colors: [], uv: [], indices: [] })
    }
    const part = this.parts.get(material)
    const start = part.vertices.length / 3
    if (angles?.isQuaternion) rotation.copy(angles)
    else rotation.setFromEuler(euler.set(angles?.[0] || 0, angles?.[1] || 0, angles?.[2] || 0, 'YXZ'))
    transform.compose(position.set(x, y, z), rotation, scale.set(w, h, d))
    normalMatrix.getNormalMatrix(transform)
    color.set(tint)
    const attr = geometry.attributes
    for (let i = 0; i < attr.position.count; i++) {
      vector.fromBufferAttribute(attr.position, i).applyMatrix4(transform)
      part.vertices.push(vector.x, vector.y, vector.z)
      vector.fromBufferAttribute(attr.normal, i).applyNormalMatrix(normalMatrix)
      part.normals.push(vector.x, vector.y, vector.z)
      const light = attr.shade?.getX(i) ?? 1
      part.colors.push(color.r * light, color.g * light, color.b * light)
      if (material.map) {
        const u = attr.uv.getX(i),
          v = attr.uv.getY(i)
        part.uv.push(uv ? uv[0] + u * uv[2] : u, uv ? uv[1] + v * uv[3] : v)
      }
    }
    if (geometry.index) for (const i of geometry.index.array) part.indices.push(start + i)
    else for (let i = 0; i < attr.position.count; i++) part.indices.push(start + i)
  }
  box(tint, x, y, z, w, h, d, angles) {
    this.add(cube, tint, x, y, z, w, h, d, angles)
  }
  oval(tint, x, y, z, w, h, d, angles) {
    this.add(ball, tint, x, y, z, w, h, d, angles)
  }
  cyl(tint, x, y, z, r, h, angles) {
    this.add(pipe, tint, x, y, z, r, h, r, angles)
  }
  plane(texture, x, y, z, w, h, angles, uv, tint = 0xffffff) {
    this.add(flat, tint, x, y, z, w, h, 1, angles, texture, uv)
  }
  rod(tint, radius, a, b) {
    const dir = new T.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2])
    const length = dir.length()
    const angle = new T.Quaternion().setFromUnitVectors(up, dir.normalize())
    this.cyl(tint, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2, radius, length, angle)
  }
  finish(parent, cast = true) {
    const group = new T.Group()
    for (const [material, part] of this.parts) {
      const geo = new T.BufferGeometry()
      const attr = (name, list, size) => geo.setAttribute(name, new T.Float32BufferAttribute(list, size))
      attr('position', part.vertices, 3)
      attr('normal', part.normals, 3)
      attr('color', part.colors, 3)
      if (part.uv.length) attr('uv', part.uv, 2)
      geo.setIndex(part.indices)
      const mesh = new T.Mesh(geo, material)
      mesh.castShadow = cast && !material.transparent
      mesh.receiveShadow = !material.transparent
      group.add(mesh)
    }
    this.parts.clear()
    parent.add(group)
    return group
  }
}

// Elliptical cross sections describe a garment or body part from hem to top.
export function tailored(batch, shade, sections, x = 0, z = 0, folds = 0, texture, tile = 0) {
  const geo = new T.BufferGeometry()
  const points = [],
    uv = [],
    index = [],
    shades = []
  const count = folds ? 24 : 16
  sections.forEach(([y, width, depth, shift = 0], row) => {
    for (let i = 0; i <= count; i++) {
      const theta = (i / count) * pi * 2
      const wrinkle = 1 + folds * (Math.cos(8 * theta + y * 2) + 0.37 * Math.cos(13 * theta - y * 7))
      points.push(width * wrinkle * Math.sin(theta), y, shift + depth * wrinkle * Math.cos(theta))
      const height = (y - sections[0][0]) / (sections.at(-1)[0] - sections[0][0])
      const around = 0.5 + 0.5 * Math.sin(theta)
      uv.push(
        (tile % 2) * 0.5 + 0.005 + around * 0.49,
        tile < 2 ? 0.505 + 0.49 * height : 0.005 + 0.49 * height,
      )
      const curved = 0.8 + 0.2 * Math.abs(Math.cos(theta))
      const crease = folds * (1 - Math.cos(8 * theta))
      shades.push((curved - crease) * (row === 0 ? 0.76 : 1))
      if (row && i) {
        const k = row * (count + 1) + i
        index.push(k - count - 2, k - count - 1, k, k, k - 1, k - count - 2)
      }
    }
  })
  geo.setAttribute('position', new T.Float32BufferAttribute(points, 3))
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geo.setAttribute('shade', new T.Float32BufferAttribute(shades, 1))
  geo.setIndex(index)
  geo.computeVertexNormals()
  batch.add(geo, shade, x, 0, z, 1, 1, 1, null, texture)
}
