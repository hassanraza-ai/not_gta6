import { streets, avenues, bridges, canal, extent, district } from './world.js'
import { pi, clamp } from './geometry.js'

const size = 1024
const scale = size / (2 * extent)
const point = (x, z) => ({ x, z })
export const distance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z)
const junctions = streets.flatMap((x) =>
  avenues.filter((z) => bridges.includes(x) || (z >= -104 && z <= 144)).map((z) => point(x, z)),
)
const roads = junctions.map((a) => junctions.filter((b) => a !== b && (a.x === b.x || a.z === b.z)))

// Route via intersections. A direct line covers the last stretch off the road.
function route(start, end) {
  const best = junctions.map((p) => distance(p, start))
  const prev = junctions.map(() => -1)
  const open = new Set()
  let goal = 0
  for (let i = 0; i < junctions.length; i++) {
    if (best[i] < best[goal]) goal = i
    open.add(i)
  }
  best.fill(Infinity)
  best[goal] = 0
  while (open.size) {
    let i = [...open].reduce((a, b) => (best[a] < best[b] ? a : b))
    open.delete(i)
    for (const next of roads[i]) {
      const k = junctions.indexOf(next)
      const cost = best[i] + distance(junctions[i], next)
      if (cost < best[k]) {
        best[k] = cost
        prev[k] = i
      }
    }
  }
  let i = 0
  junctions.forEach((p, k) => {
    if (distance(p, end) < distance(junctions[i], end)) i = k
  })
  const steps = [end]
  while (i !== -1) {
    steps.unshift(junctions[i])
    i = prev[i]
  }
  steps.unshift(start)
  for (let j = 1; j < steps.length - 1; ) {
    const a = steps[j - 1],
      b = steps[j + 1]
    if (
      (Math.abs(a.x - b.x) < 7 && bridges.some((x) => Math.abs(a.x - x) < 7)) ||
      (Math.abs(a.z - b.z) < 7 && avenues.some((z) => Math.abs(a.z - z) < 7)) ||
      distance(a, b) < 18
    )
      steps.splice(j, 1)
    else j++
  }
  return steps
}

export function createMap(world, vehicles) {
  const map = document.createElement('canvas')
  map.width = map.height = size
  const b = map.getContext('2d')
  b.translate(size / 2, size / 2)
  b.scale(scale, scale)
  function rect(x, z, w, d, color) {
    b.fillStyle = color
    b.fillRect(x - w / 2, z - d / 2, w, d)
  }
  rect(0, 0, 720, 720, '#48604a')
  rect(0, 20, 264, 252, '#776956')
  for (let i = -360; i < 360; i += 36) {
    for (let j = -360; j < 360; j += 52) {
      if (Math.abs(i + 18) > 143 || j < -156 || j >= 153)
        rect(i + 18, j + 26, 34, 49, (i + j) % 3 ? '#576741' : '#7a7640')
    }
  }
  rect(0, canal, 720, 24, '#448397')
  world.blocks.forEach(({ x, z, w, d, h }) => {
    if (h > 0.5 && w > 1) rect(x, z, w, d, '#403d38')
  })
  for (const x of streets)
    rect(x, bridges.includes(x) ? 0 : 20, 9.8, bridges.includes(x) ? 720 : 248, '#c0b7a1')
  for (const z of avenues) rect(0, z, 720, 9.8, '#c0b7a1')

  let last, target, path
  return function draw(canvas, player, heading, job, pin) {
    const big = canvas.id === 'map'
    const c = canvas.getContext('2d')
    const center = big ? { x: 0, z: 0 } : player
    const zoom = big ? scale : 2.76
    const radius = big ? 8 : 5
    const position = (p) => [p.x, p.z]
    const offset = canvas.width / 2
    c.save()
    c.fillStyle = '#22302d'
    c.fillRect(0, 0, canvas.width, canvas.height)
    c.translate(offset, offset)
    c.scale(zoom, zoom)
    c.translate(-center.x, -center.z)
    c.drawImage(map, -extent, -extent, extent * 2, extent * 2)
    const end = pin || job
    if (!last || distance(player, last) > 4 || target !== end) {
      last = point(player.x, player.z)
      target = end
      path = route(last, end)
    }
    c.lineCap = c.lineJoin = 'round'
    c.lineWidth = big ? 3 : 2
    c.strokeStyle = pin ? '#52dbff' : '#ffbd49'
    c.beginPath()
    c.moveTo(...position(player))
    for (const p of path.slice(1)) c.lineTo(...position(p))
    c.stroke()
    if (big) {
      c.textAlign = 'center'
      c.font = 'bold 16px DM, sans-serif'
      c.shadowColor = '#172822'
      c.shadowBlur = 6
      c.fillStyle = '#fff6d9'
      for (const [name, x, z] of [
        ['CHARSADDA', 0, -282],
        ['TANGI FARMS', -189, -251],
        ['MARDAN FIELDS', 182, -251],
        ['KABUL RIVER', -177, -151],
        ['BAB-E-KHYBER', 0, -118],
        ['JAMRUD', -192, 61],
        ['SWABI FARMS', 197, 65],
        ['QISSA KHWANI', 0, -11],
        ['MAHABAT KHAN', 32, -71],
        ['BALA HISAR ROAD', 0, 117],
      ])
        c.fillText(name, x, z)
      c.shadowBlur = 0
    }
    c.strokeStyle = '#152626'
    c.lineWidth = 1.6
    function dot(p, r, color) {
      c.beginPath()
      c.arc(p.x, p.z, r, 0, pi * 2)
      c.fillStyle = color
      c.fill()
      c.stroke()
    }
    for (const v of vehicles)
      if (distance(v.root.position, player) > 1) dot(v.root.position, radius * 0.65, '#81e6a1')
    dot(job, radius, '#ffbd49')
    if (pin) dot(pin, radius, '#52dbff')
    c.translate(player.x, player.z)
    c.rotate(-heading)
    c.beginPath()
    c.moveTo(0, -radius * 1.7)
    c.lineTo(radius, radius * 1.2)
    c.lineTo(0, radius * 0.7)
    c.lineTo(-radius, radius * 1.2)
    c.closePath()
    c.fillStyle = '#fffbe8'
    c.fill()
    c.stroke()
    c.restore()
    if (!big) {
      c.fillStyle = '#142624'
      c.beginPath()
      c.arc(offset, 22, 21, 0, pi * 2)
      c.fill()
      c.fillStyle = '#ffedd1'
      c.textAlign = 'center'
      c.font = 'bold 23px DM, sans-serif'
      c.fillText('N', offset, 30)
      const area = document.getElementById('area')
      const name = district(player.x, player.z)
      if (area.textContent !== name) area.textContent = name
    }
  }
}

export function locationAt(event) {
  const bounds = event.currentTarget.getBoundingClientRect()
  const coord = (pixel, start, length) =>
    clamp((((pixel - start) / length) * 2 - 1) * extent, 1 - extent, extent - 1)
  return {
    x: coord(event.clientX, bounds.left, bounds.width),
    z: coord(event.clientY, bounds.top, bounds.height),
  }
}
