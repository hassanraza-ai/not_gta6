import * as T from 'three'
import { random, paint, canvasTexture, pick, pi } from './geometry.js'
import road from '../assets/road.webp'
import art from '../assets/art.webp'
import houses from '../assets/houses.webp'
import shops from '../assets/shops.webp'
import neem from '../assets/tree.webp'
import sky from '../assets/sky.webp'

export async function textures(compact) {
  const loader = new T.TextureLoader()
  const assets = {}
  await Promise.all(
    Object.entries({ road, art, houses, shops, neem, sky }).map(async ([name, path]) => {
      const tex = await loader.loadAsync(path)
      tex.colorSpace = T.SRGBColorSpace
      tex.wrapT = tex.wrapS = T.RepeatWrapping
      tex.anisotropy = compact ? 1 : name === 'road' ? 8 : 4
      if (name === 'neem') paint(tex, { side: T.DoubleSide, alphaTest: 0.48 })
      else paint(tex)
      assets[name] = tex
    }),
  )
  assets.sky.wrapS = T.MirroredRepeatWrapping
  assets.sky.repeat.x = 2
  assets.sky.wrapT = T.ClampToEdgeWrapping

  assets.under = canvasTexture(128, 128, (ctx) => {
    const gradient = ctx.createRadialGradient(64, 64, 0, 64, 64, 64)
    gradient.addColorStop(0, '#1d0d04e5')
    gradient.addColorStop(0.45, '#261208a1')
    gradient.addColorStop(1, '#26120800')
    ctx.fillStyle = gradient
    ctx.fillRect(0, 0, 128, 128)
  })
  paint(assets.under, { transparent: true, depthWrite: false })
  assets.crop = canvasTexture(512, 128, (ctx) => {
    for (let i = 0; i < 2400; i++) {
      const x = random() * 512
      const h = 26 + random() * 97
      const lean = random() * 42 - 21
      ctx.fillStyle = pick(['#9c955d', '#f9eeaf', '#b9b172', '#eee9be', '#746739'])
      ctx.beginPath()
      ctx.moveTo(x - 3, 128)
      ctx.lineTo(x + lean, 128 - h)
      ctx.lineTo(x + 2, 128)
      ctx.fill()
      if (i % 3 === 0) {
        ctx.beginPath()
        ctx.ellipse(x + lean, 134 - h, 1.6, 7, lean / 100, 0, pi * 2)
        ctx.fill()
      }
    }
  })
  paint(assets.crop, { side: T.DoubleSide, alphaTest: 0.51 })
  assets.paving = canvasTexture(256, 256, (ctx) => {
    for (let i = 0; i < 16; i++)
      for (let j = -1; j < 8; j++) {
        ctx.fillStyle = 'hsl(28 15% ' + (55 + random() * 20) + '%)'
        ctx.fillRect(j * 32 + (i % 2) * 16, i * 16, 32, 16)
        ctx.strokeStyle = '#614d3b'
        ctx.strokeRect(j * 32 + (i % 2) * 16, i * 16, 32, 16)
      }
  })
  paint(assets.paving)
  assets.flag = canvasTexture(240, 160, (ctx) => {
    ctx.fillStyle = 'white'
    ctx.fillRect(0, 0, 240, 160)
    ctx.fillStyle = '#014932'
    ctx.fillRect(60, 0, 180, 160)
    const circle = (x, y, r, fill) => {
      ctx.beginPath()
      ctx.arc(x, y, r, 0, pi * 2)
      ctx.fillStyle = fill
      ctx.fill()
    }
    circle(147, 81, 49, 'white')
    circle(160, 70, 44, '#014932')
    ctx.fillStyle = 'white'
    ctx.beginPath()
    for (let i = 0; i < 10; i++) {
      const r = i % 2 ? 7 : 17
      ctx.lineTo(169 + Math.cos((i * pi) / 5 - 0.75) * r, 60 + Math.sin((i * pi) / 5 - 0.75) * r)
    }
    ctx.fill()
  })
  paint(assets.flag, { side: T.DoubleSide })
  return assets
}

export function atmosphere(scene, assets, compact) {
  const sky = new T.Mesh(
    new T.CylinderGeometry(560, 560, 657, 96, 1, true),
    new T.MeshBasicMaterial({ map: assets.sky, side: T.BackSide, fog: false, depthWrite: false }),
  )
  sky.rotation.y = -0.91
  sky.renderOrder = -1
  scene.background = new T.Color(0x4984c2)
  scene.fog = new T.FogExp2(0xead6b9, 0.0063)
  const sun = new T.DirectionalLight(0xffdfad, 2.84)
  const hemi = new T.HemisphereLight(0xfff7f0, 0xd5b493, 1.82)
  scene.add(sky, sun, sun.target, hemi)
  sun.castShadow = true
  sun.shadow.mapSize.setScalar(compact ? 1024 : 2048)
  Object.assign(sun.shadow.camera, { left: -27, right: 27, top: 27, bottom: -27, near: 1, far: 125 })
  sun.shadow.bias = -0.00025
  sun.shadow.normalBias = 0.024
  sun.shadow.radius = 2
  return (camera, pos) => {
    sky.position.copy(camera.position)
    sky.position.y += 164
    sun.target.position.set(pos.x, 0, pos.z)
    sun.position.set(pos.x + 24, 44, pos.z - 43)
  }
}
