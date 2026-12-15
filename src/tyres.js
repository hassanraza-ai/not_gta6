import * as T from 'three'
import { canvasTexture, pi, sides } from './geometry.js'

// A bounded pool for the two rear contact patches, independent of the frame rate.
export function tyreEffects(scene) {
  const track = new T.InstancedMesh(
    new T.PlaneGeometry(1, 1).rotateX(-pi / 2),
    new T.MeshBasicMaterial({ color: 0x211e1b, transparent: true, opacity: 0.46, depthWrite: false }),
    256,
  )
  track.frustumCulled = false
  track.count = 0
  track.instanceMatrix.setUsage(T.DynamicDrawUsage)
  const stamp = new T.Object3D()

  const haze = canvasTexture(64, 64, (ctx) => {
    const g = ctx.createRadialGradient(32, 32, 2, 32, 32, 32)
    g.addColorStop(0, '#fff')
    g.addColorStop(0.45, '#ffffff80')
    g.addColorStop(1, '#ffffff00')
    ctx.fillStyle = g
    ctx.fillRect(0, 0, 64, 64)
  })
  const points = new T.BufferGeometry()
  const count = 48
  const positions = new T.BufferAttribute(new Float32Array(3 * count), 3)
  const colors = new T.BufferAttribute(new Float32Array(count * 4), 4)
  points.setAttribute('position', positions)
  points.setAttribute('color', colors)
  const dust = new T.Points(
    points,
    new T.PointsMaterial({
      map: haze,
      size: 1.72,
      transparent: true,
      vertexColors: true,
      depthWrite: false,
    }),
  )
  dust.frustumCulled = false
  dust.visible = false
  scene.add(track, dust)
  const age = new Float32Array(count)
  let mark = 0,
    particle = 0,
    spacing = 0
  function reset() {
    track.count = mark = particle = spacing = 0
    age.fill(0)
    colors.array.fill(0)
    dust.visible = false
  }
  function step(dt, pos, heading, motion, road) {
    if (dust.visible) {
      dust.visible = false
      for (let i = 0; i < count; i++)
        if (age[i] > 0) {
          const left = (age[i] = Math.max(0, age[i] - dt))
          positions.setY(i, positions.getY(i) + dt * (0.3 + left * 0.76))
          positions.setX(i, positions.getX(i) + dt * (0.37 + Math.sin(i) * 0.48))
          colors.setW(i, left * 0.32)
          dust.visible = true
        }
      positions.needsUpdate = colors.needsUpdate = true
    }
    const speed = Math.abs(motion?.speed || 0)
    if (speed < 3 || (road && motion.slip < 0.41)) {
      spacing = 0
      return
    }
    spacing += speed * dt
    if (spacing < (road ? 0.29 : 0.58)) return
    const { wheelbase, radius } = motion.spec
    const depth = wheelbase / 2
    const sin = Math.sin(heading),
      cos = Math.cos(heading)
    for (const s of sides) {
      const edge = s * (radius - 0.095)
      const x = pos.x + sin * depth + cos * edge,
        z = pos.z + cos * depth - sin * edge
      if (road) {
        stamp.position.set(x + (sin * spacing) / 2, 0.016, z + (cos * spacing) / 2)
        stamp.rotation.y = heading
        stamp.scale.set(radius * 0.197, 1, spacing + 0.012)
        stamp.updateMatrix()
        track.setMatrixAt(mark, stamp.matrix)
        mark = (mark + 1) % track.instanceMatrix.count
        track.count = Math.min(track.instanceMatrix.count, track.count + 1)
        track.instanceMatrix.needsUpdate = true
      } else {
        positions.setXYZ(particle, x, 0.19, z)
        colors.setXYZW(particle, 0.77, 0.561, 0.31, 0.15)
        age[particle] = Math.min(0.94, speed / 12)
        particle = (particle + 1) % count
        positions.needsUpdate = colors.needsUpdate = true
        dust.visible = true
      }
    }
    spacing = 0
  }
  return { step, reset }
}
