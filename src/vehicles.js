import { specifications } from './driving.js'
import { seated } from './people.js'
import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { Batch, canvasTexture, clamp, paint, pi, sides } from './geometry.js'

const rubber = 0x19191c,
  chrome = 0xbabec0,
  gold = 0xf4be58,
  glass = 0x28404b
const plates = Array.from({ length: 16 }, (_, number) => {
  const plate = canvasTexture(256, 76, (ctx) => {
    ctx.fillStyle = '#e9e7d6'
    ctx.fillRect(0, 0, 256, 76)
    ctx.fillStyle = '#00633b'
    ctx.fillRect(0, 0, 44, 76)
    ctx.fillStyle = '#242828'
    ctx.font = 'bold 44px sans-serif'
    ctx.fillText('PSH ' + (107 + ((number * 137 + 679) % 890)), 51, 55)
  })
  paint(plate)
  return plate
})
const wheelCache = new Map()
const rounded = new RoundedBoxGeometry(1, 1, 1, 2, 0.14)
function body(batch, tint, x, y, z, w, h, d) {
  batch.add(rounded, tint, x, y, z, w, h, d)
}

function wheel(parent, x, z, r) {
  if (!wheelCache.has(r)) {
    const batch = new Batch()
    const axle = [0, 0, pi / 2]
    const tire = new T.TorusGeometry(r * 0.795, r * 0.205, 8, 28)
    batch.add(tire, 0x1c1c1e, 0, 0, 0, 1, 1, 1.39, [0, pi / 2])
    const metal = new T.CylinderGeometry(1, 1, 1, 28)
    const thickness = r * 0.536
    batch.add(metal, chrome, 0, 0, 0, r * 0.639, thickness, r * 0.639, axle)
    batch.add(metal, 0x282b2c, 0, 0, 0, r * 0.564, thickness + 0.002, r * 0.564, axle)
    batch.cyl(chrome, 0, 0, 0, r * 0.17, thickness + 0.023, axle)
    for (let i = 0; i < 10; i++) {
      const a = (i * pi) / 5
      batch.box(
        i % 2 ? chrome : 0x858888,
        0,
        r * 0.336 * Math.cos(a),
        r * 0.336 * Math.sin(a),
        thickness + 0.014,
        r * 0.49,
        0.026,
        [a],
      )
    }
    wheelCache.set(r, batch.finish(new T.Group()))
  }
  const tire = wheelCache.get(r).clone()
  tire.position.set(x, r, z)
  tire.rotation.order = 'YXZ'
  parent.add(tire)
  return tire
}

function rickshaw(b, color, art, plate, materials) {
  const cream = 0xf2daa6
  b.box(rubber, 0, 0.34, 0.19, 1.25, 0.096, 1.98)
  body(b, color, 0, 0.53, 0.89, 1.4, 0.53, 0.91)
  body(b, color, 0, 0.72, -0.792, 1.14, 0.66, 0.35)
  b.box(cream, 0, 1.38, -0.795, 1.12, 0.8, 0.05, [-0.14])
  b.add(rounded, glass, 0, 1.396, -0.841, 1.046, 0.618, 0.048, [-0.14], materials.windows)
  b.box(chrome, 0, 1.38, -0.874, 0.025, 0.63, 0.023, [-0.14])
  b.cyl(chrome, 0, 0.764, -1.004, 0.166, 0.112, [pi / 2])
  b.cyl(0xffeda1, 0, 0.764, -1.067, 0.137, 0.03, [pi / 2])
  b.box(color, 0, 1.2, 1.272, 1.36, 1.17, 0.096)
  b.plane(art, 0, 1.256, 1.324, 1.335, 0.821)
  b.box(gold, 0, 0.845, 1.328, 1.36, 0.03, 0.018)
  b.box(chrome, 0, 0.34, 1.348, 1.428, 0.078, 0.062)
  b.plane(plate, 0, 0.529, 1.36, 0.398, 0.12)
  b.box(0x592c1d, 0, 0.81, 0.991, 1.21, 0.156, 0.465)
  b.box(0x4c2c21, 0, 1.052, 1.148, 1.2, 0.402, 0.102)
  body(b, 0x48231f, 0, 0.724, -0.104, 0.662, 0.14, 0.416)
  b.box(0x3c2520, 0, 0.94, 0.062, 0.65, 0.397, 0.089)
  b.rod(rubber, 0.034, [-0.365, 1.014, -0.424], [0.365, 1.014, -0.424])
  b.rod(chrome, 0.038, [0, 1.01, -0.429], [0, 0.66, -0.71])
  b.add(rounded, cream, 0, 1.812, 0.214, 1.47, 0.224, 2.312, null, materials.lacquer)
  for (const z of [-0.78, -0.28, 0.23, 0.76, 1.24]) {
    b.rod(0x966e48, 0.011, [-0.623, 1.92, z], [0.623, 1.92, z])
  }
  for (const h of [0.398, 0.734, 0.812, 1.695, 1.876])
    b.rod(chrome, 0.014, [-0.656, h, 1.359], [0.656, h, 1.359])
  b.plane(art, 0, 0.713, 1.352, 0.788, 0.126, null, [0.06, 0.02, 0.9, 0.21])
  b.box(rubber, 0, 0.524, 1.35, 0.434, 0.142, 0.016)
  b.box(0x806a47, 0, 0.34, 0.33, 1.48, 0.042, 1.1)
  for (let i = -6; i <= 6; i++) b.oval(gold, 0.096 * i, 1.678, 1.353, 0.014, 0.042, 0.014)

  for (const s of sides) {
    b.rod(chrome, 0.015, [s * 0.656, 0.798, 1.36], [s * 0.656, 1.827, 1.36])
    b.rod(chrome, 0.019, [s * 0.61, 0.32, 1.35], [s * 0.65, 0.31, 0.036])
    b.plane(art, s * 0.702, 0.563, 0.828, 0.798, 0.234, [0, (s * pi) / 2], [0.07, 0.14, 0.86, 0.49])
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

// Paint and smoked glass reflect the local sky, with stronger reflections at grazing angles.
function finish(sky, glass = false) {
  const mat = new T.MeshPhongMaterial({
    vertexColors: true,
    shininess: glass ? 118 : 70,
    specular: glass ? 0xc5ccca : 0x97918b,
    side: T.DoubleSide,
  })
  if (glass) {
    mat.transparent = true
    mat.opacity = 0.54
    mat.depthWrite = false
  }
  mat.customProgramCacheKey = () => (glass ? 'windows' : 'lacquer')
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.valley = { value: sky }
    shader.fragmentShader =
      'uniform sampler2D valley;\n' +
      shader.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
      vec3 ray=inverseTransformDirection(reflect(-normalize(vViewPosition), normal), viewMatrix);
      vec2 panorama=vec2(atan(ray.z,ray.x)*0.31831+.8, clamp(.27+ray.y*.62,.025,.98));
      vec3 horizon=texture2D(valley,panorama).rgb;
      float fresnel=pow(1.0-clamp(dot(normal, normalize(vViewPosition)),0.0,1.0),3.);
      outgoingLight+=horizon*(${glass ? '.34' : '.068'}+.37*fresnel)*smoothstep(-.55,.14,ray.y);
      #include <opaque_fragment>`,
      )
  }
  return mat
}
function panel(b, mat, tint, points, reverse = false) {
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(points.flat(), 3))
  const indices = []
  for (let i = 0; i + 3 < points.length; i += 2) indices.push(i, i + 1, i + 2, i + 2, i + 1, i + 3)
  if (reverse) indices.reverse()
  g.setIndex(indices)
  g.computeVertexNormals()
  b.add(g, tint, 0, 0, 0, 1, 1, 1, null, mat)
}
// A continuous body shell with flared arches, tapered ends and a curved shoulder.
function car(b, color, truck, spec, materials, plate) {
  const { lacquer, windows } = materials
  const end = spec.length / 2,
    w = spec.radius - 0.024,
    axle = spec.wheelbase / 2
  const wheel = truck ? 0.381 : 0.316,
    arch = wheel + 0.055,
    belt = truck ? 1.14 : 0.944
  const low = truck ? 0.274 : 0.183
  const front = truck ? -1.22 : -1.154,
    back = truck ? 0.92 : 1.56
  const roofStart = truck ? -0.672 : -0.442,
    roofEnd = 0.82
  const roof = truck ? 1.804 : 1.461
  const sw = truck ? 0.802 : 0.696
  const width = (z) => w - 0.122 * clamp((Math.abs(z) - end + 0.48) / 0.48, 0, 1) ** 2
  const height = (z) => belt - 0.12 * clamp((-z - 1) / (end - 1), 0, 1)
  const stations = [-end, -end + 0.09, -end + 0.23, -1, 0, 0.92, end - 0.21, end - 0.08, end]
  for (const sign of sides) {
    for (let i = -9; i <= 9; i++) stations.push(sign * axle + arch * Math.sin((i * pi) / 18))
    stations.push(sign * axle - arch - 0.006, sign * axle + arch + 0.006)
  }
  stations.sort((a, b) => a - b)
  for (const s of sides) {
    const side = [],
      shoulder = [],
      sill = []
    for (const z of stations) {
      const x = width(z),
        y = height(z)
      const dz = Math.abs(z) - axle
      const cut = Math.abs(dz) <= arch + 0.00001 ? wheel + Math.sqrt(Math.max(0, arch ** 2 - dz ** 2)) : low
      const flare = 0.026 * clamp((0.53 - Math.abs(dz)) / 0.23, 0, 1)
      side.push([s * (x - 0.012 + flare), cut, z], [s * x, y - 0.105, z])
      shoulder.push([s * x, y - 0.105, z], [s * (x - 0.048), y, z])
      sill.push([s * (x - 0.085), cut - 0.022, z], [s * (x - 0.012 + flare), cut, z])
    }
    panel(b, lacquer, color, side, s < 0)
    panel(b, lacquer, color, shoulder, s < 0)
    panel(b, lacquer, truck ? rubber : color, sill, s < 0)
    for (const a of [-axle, axle]) {
      const lip = []
      for (let i = 0; i <= 16; i++) {
        const t = (i * pi) / 16
        for (const r of [arch, arch + (truck ? 0.061 : 0.017)])
          lip.push([s * (w + 0.018), wheel + r * Math.sin(t), a - r * Math.cos(t)])
      }
      panel(b, lacquer, truck ? 0x303138 : color, lip, s < 0)
    }
    b.box(rubber, s * (w - 0.023), low + 0.039, 0, 0.045, 0.074, 1.83)
    if (truck) b.box(chrome, s * (w + 0.04), low - 0.009, 0, 0.17, 0.059, 1.98)
  }
  b.box(0x15171a, 0, low + 0.154, 0, w * 1.83, 0.29, end * 1.83)
  for (const z of [-axle, axle]) b.box(0x121317, 0, wheel, z, w * 1.93, wheel * 1.5, arch * 1.92)
  for (const s of sides) {
    const top = []
    for (const z of stations) {
      const y = height(z)
      top.push([0, y + 0.03, z], [s * (width(z) - 0.048), y, z])
    }
    panel(b, lacquer, color, top, s > 0)
  }
  // The parcel shelf hides the horizontal shell under the cabin.
  const seat = 0x302c29
  b.box(0x292625, 0, belt + 0.031, (front + back) / 2, 2 * (w - 0.071), 0.017, back - front - 0.12)
  b.box(0x28282a, 0, belt + 0.053, front + 0.27, 1.45, 0.062, 0.414)
  for (const s of sides) {
    for (const z of [0.002, truck ? 0.622 : 0.847]) {
      body(b, seat, s * 0.377, belt + 0.085, z, 0.444, 0.265, 0.138)
      body(b, 0x3f3935, s * 0.377, belt + 0.23, z + 0.012, 0.241, 0.157, 0.106)
    }
  }
  b.add(new T.TorusGeometry(0.155, 0.018, 6, 22), rubber, 0.377, belt + 0.087, -0.709, 1, 1, 1, [-0.47])
  b.rod(rubber, 0.031, [0.377, belt + 0.082, -0.707], [0.377, belt + 0.04, -0.937])
  b.rod(rubber, 0.018, [0.23, belt + 0.087, -0.709], [0.52, belt + 0.087, -0.709])
  // The windscreen, quarter lights and rear screen meet at the same pillars.
  for (const s of sides) {
    const corner = s < 0 ? front : back,
      cap = s < 0 ? roofStart : roofEnd
    const base = [s * (w - 0.052), belt, front],
      rear = [s * (w - 0.052), belt, back]
    const top = [s * sw, roof - 0.047, roofStart],
      tail = [s * sw, roof - 0.047, roofEnd]
    panel(b, windows, glass, [base, top, rear, tail], s < 0)
    panel(
      b,
      windows,
      glass,
      [
        [-w + 0.052, belt, corner],
        [-sw, roof - 0.047, cap],
        [w - 0.052, belt, corner],
        [sw, roof - 0.047, cap],
      ],
      s > 0,
    )
    b.rod(color, 0.043, base, top)
    const pillarZ = truck ? 0.648 : 0.604
    panel(
      b,
      lacquer,
      color,
      [[s * (w - 0.045), belt, back - 0.27], [s * (sw + 0.004), roof - 0.042, pillarZ], rear, tail],
      s < 0,
    )
    b.rod(color, 0.055, rear, tail)
    b.rod(rubber, 0.043, [s * (w - 0.04), belt, -0.05], [s * (sw + 0.008), roof - 0.041, 0.035])
    b.rod(chrome, 0.012, base, rear)
    b.rod(color, 0.041, top, tail)
    b.rod(rubber, 0.015, [s * (w - 0.052), belt, -0.89], [s * (sw + 0.025), roof - 0.14, roofStart + 0.105])
    for (const z of [-0.162, truck ? 0.644 : 0.798]) {
      b.box(0x21272b, s * w, belt - 0.154, z, 0.018, 0.04, 0.182)
      b.box(chrome, s * (w + 0.007), belt - 0.14, z, 0.026, 0.022, 0.15)
      b.box(0x282529, s * w, belt - 0.343, z + 0.107, 0.007, 0.49, 0.01)
    }
    b.rod(
      rubber,
      0.035,
      [s * (w - 0.077), belt + 0.04, front + 0.214],
      [s * (w + 0.09), belt + 0.12, front + 0.22],
    )
    body(b, color, s * (w + 0.093), belt + 0.123, front + 0.16, 0.201, 0.123, 0.174)
    b.oval(0xb0b9ba, s * (w + 0.093), belt + 0.123, front + 0.247, 0.086, 0.053, 0.012)
  }
  body(b, color, 0, roof - 0.019, (roofStart + roofEnd) / 2, sw * 2 + 0.068, 0.083, roofEnd - roofStart + 0.098)
  if (truck) {
    b.box(rubber, 0, belt + 0.032, 1.697, w * 1.76, 0.02, 1.46)
    for (const s of sides) {
      b.box(color, s * (w - 0.103), belt + 0.084, 1.705, 0.139, 0.17, 1.543)
      b.rod(chrome, 0.043, [s * 0.665, belt + 0.14, 0.985], [s * 0.665, belt + 0.43, 1.176])
      b.rod(chrome, 0.043, [s * 0.665, belt + 0.43, 1.176], [s * 0.665, belt + 0.108, 1.764])
    }
    b.rod(chrome, 0.047, [-0.67, belt + 0.43, 1.176], [0.67, belt + 0.43, 1.176])
    b.box(color, 0, belt + 0.084, end - 0.081, 1.62, 0.17, 0.16)
  }
  // Bumpers and lighting clusters follow the tapered nose and tail.
  for (const s of sides) {
    const z = s * end,
      h = height(z)
    b.add(rounded, color, 0, (low + h) / 2, z - s * 0.048, 2 * width(z), h - low, 0.139, null, lacquer)
    body(b, truck ? rubber : color, 0, low + 0.119, z - s * 0.038, w * 1.91, 0.242, 0.207)
    b.box(rubber, 0, low + 0.055, z + s * 0.067, w * 1.46, 0.072, 0.022)
    const plateHeight = s < 0 ? (truck ? 0.56 : 0.483) : truck ? 0.458 : 0.599
    b.box(rubber, 0, plateHeight, z + s * 0.069, 0.512, 0.165, 0.018)
    b.plane(plate, 0, plateHeight, z + s * 0.081, 0.477, 0.138, [0, s < 0 ? pi : 0])
    if (s < 0 || !truck)
      b.add(rounded, 0xf1efe6, 0, h - 0.12, z + s * 0.034, 0.094, 0.066, 0.016, null, lacquer)
  }
  const seam = new T.Color(color).multiplyScalar(0.24)
  b.box(seam, 0, low + 0.244, end + 0.03, 1.512, 0.016, 0.034)
  b.box(chrome, 0, truck ? 0.588 : 0.722, end + 0.054, truck ? 1.51 : 0.798, 0.02, 0.038)
  b.box(rubber, 0, low + 0.157, end + 0.068, 1.549, 0.026, 0.009)
  if (truck) {
    b.box(rubber, 0, belt + 0.142, end - 0.057, 1.573, 0.036, 0.129)
    b.box(rubber, 0, belt - 0.028, end + 0.038, 0.298, 0.108, 0.028)
    b.box(chrome, 0, belt - 0.01, end + 0.053, 0.193, 0.026, 0.017)
    b.box(seam, 0, 0.697, end + 0.026, 1.35, 0.027, 0.012)
    for (let i = -6; i <= 6; i++) b.box(0x343339, 0.112 * i, belt + 0.054, 1.707, 0.046, 0.026, 1.395)
  } else {
    b.rod(rubber, 0.009, [0, roof, 0.716], [0, roof + 0.17, 0.904])
    b.box(color, 0, belt + 0.019, end - 0.064, 1.493, 0.041, 0.123)
    b.box(seam, 0, belt - 0.037, end + 0.025, 1.461, 0.012, 0.012)
  }
  for (const s of sides) {
    const x = s * (truck ? 0.7 : 0.391)
    b.box(seam, x, belt - 0.294, end + 0.026, 0.012, truck ? 0.548 : 0.399, 0.017)
    b.box(0x9e2018, s * 0.622, low + 0.154, end + 0.078, 0.144, 0.043, 0.015)
    b.box(rubber, s * (w - 0.091), low + 0.024, axle + wheel + 0.056, 0.23, truck ? 0.275 : 0.146, 0.04)
    if (truck) {
      b.box(0x461518, s * 0.737, 0.759, end + 0.046, 0.135, 0.317, 0.045)
      b.box(0xbb201b, s * 0.737, 0.77, end + 0.077, 0.116, 0.292, 0.019)
      b.box(0xefe0d8, s * 0.737, 0.812, end + 0.092, 0.107, 0.093, 0.011)
    }
  }
  b.box(rubber, 0, belt - 0.285, -end - 0.026, 0.787, 0.239, 0.074)
  for (let i = 0; i < 4; i++) b.box(chrome, 0, belt - 0.368 + i * 0.061, -end - 0.065, 0.777, 0.013, 0.021)
  for (const s of sides) {
    const x = s * (w - 0.295)
    body(b, glass, x, belt - 0.237, -end - 0.036, 0.407, 0.161, 0.079)
    body(b, 0xeff3e6, x, belt - 0.237, -end - 0.054, 0.388, 0.132, 0.071)
    b.box(0xe3963f, x + s * 0.169, belt - 0.233, -end - 0.096, 0.044, 0.109, 0.012)
    b.box(0x421314, x, belt - 0.142, end + 0.035, 0.404, 0.188, 0.047)
    body(b, 0xa41813, x, belt - 0.142, end + 0.062, 0.394, 0.158, 0.028)
    b.box(0xf6daba, x, belt - 0.164, end + 0.078, 0.337, 0.025, 0.012)
    b.box(0xc02012, s * (w - 0.027), belt - 0.14, end - 0.174, 0.036, 0.13, 0.289)
    b.box(rubber, x, low + 0.123, -end - 0.15, 0.268, 0.079, 0.057)
    b.cyl(0xffedcc, x, low + 0.123, -end - 0.183, 0.037, 0.022, [pi / 2])
  }
  b.cyl(chrome, 0.548, low + 0.016, end - 0.092, 0.047, 0.33, [pi / 2])
  b.cyl(0x1d1715, 0.548, low + 0.016, end + 0.076, 0.039, 0.014, [pi / 2])
}

export function vehicle(kind, color, assets, number) {
  const root = new T.Group()
  const sprung = new T.Group()
  root.add(sprung)
  const b = new Batch()
  const spec = specifications[kind]
  const auto = kind === 'Rickshaw',
    truck = kind === 'Pickup'
  const materials = (assets.carMaterials ??= { lacquer: finish(assets.sky), windows: finish(assets.sky, true) })
  const plate = plates[number % plates.length]
  if (auto) rickshaw(b, color, assets.art, plate, materials)
  else car(b, color, truck, spec, materials, plate)
  b.finish(sprung)
  const lamps = new Batch()
  for (const s of sides) {
    if (auto) lamps.box(0xff2418, s * 0.53, 0.542, 1.395, 0.135, 0.125, 0.026)
    else
      lamps.box(
        0xff2418,
        s * (spec.radius - 0.319),
        (truck ? 1.14 : 0.944) - 0.112,
        spec.length / 2 + 0.088,
        0.35,
        0.061,
        0.019,
      )
  }
  if (!auto) lamps.box(0xff3022, 0, truck ? 1.743 : 0.991, truck ? 0.851 : 1.523, 0.31, 0.037, 0.027)
  const brakeLights = lamps.finish(sprung, false)
  brakeLights.children[0].material = brakeMaterial
  brakeLights.visible = false
  b.plane(assets.under, 0, 0.041, 0, spec.radius * 3.28, spec.length * 1.38, [-pi / 2])
  for (const s of sides) {
    const x = s * (spec.radius - 0.09)
    const z = spec.wheelbase / 2
    b.plane(assets.under, x, 0.043, z, 0.7, 1.05, [-pi / 2])
    if (!auto) b.plane(assets.under, x, 0.043, -z, 0.7, 1.05, [-pi / 2])
  }
  b.finish(root, false)
  const wheels = []
  if (auto) wheels.push(wheel(root, 0, -1.04, 0.247))
  for (const s of sides) {
    if (auto) wheels.push(wheel(root, s * 0.626, 0.865, 0.26))
    else
      for (const end of sides)
        wheels.push(wheel(root, s * (spec.radius - 0.088), (end * spec.wheelbase) / 2, truck ? 0.381 : 0.316))
  }
  function roll(distance, steer = 0, motion) {
    for (const tire of wheels) {
      tire.rotation.x -= distance / tire.position.y
      if (tire.position.z < 0) tire.rotation.y = steer
    }
    sprung.rotation.x = motion?.pitch || 0
    sprung.rotation.z = motion?.roll || 0
    sprung.position.y = motion?.heave || 0
    brakeLights.visible = !!motion?.braking
  }
  function seatDriver(driver) {
    seated(driver)
    driver.name = 'driver'
    driver.scale.multiplyScalar(auto ? 0.865 : 0.89)
    if (auto) driver.position.set(0, 0.046, -0.145)
    else driver.position.set(0.377, truck ? 0.105 : -0.235, -0.168)
    sprung.add(driver)
  }
  return {
    kind,
    root,
    sprung,
    roll,
    seatDriver,
    height: auto ? 1.94 : truck ? 1.83 : 1.49,
    radius: spec.radius,
    extent: spec.length / 2 - spec.radius,
  }
}
const brakeMaterial = new T.MeshBasicMaterial({ color: 0xff3529 })
