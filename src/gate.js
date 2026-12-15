import { Batch, canvasTexture, paint, pick, pi, sides } from './geometry.js'

function sign(text, english) {
  const texture = canvasTexture(1024, 258, (ctx) => {
    ctx.fillStyle = '#075244'
    ctx.fillRect(0, 0, 1024, 258)
    ctx.strokeStyle = ctx.fillStyle = '#fff5df'
    ctx.lineWidth = 7
    ctx.strokeRect(10, 10, 1004, 238)
    ctx.textAlign = 'center'
    ctx.font = 'bold 98px "Noto Naskh Arabic", Tahoma, sans-serif'
    ctx.fillText(text, 512, 117)
    ctx.font = 'bold 66px sans-serif'
    ctx.fillText(english, 512, 215)
  })
  paint(texture)
  return texture
}

// A gateway inspired by Bab-e-Khyber, at the end of the bazaar road.
export function gate(scene, assets, block) {
  const b = new Batch()
  const z = -121
  const masonry = canvasTexture(512, 512, (ctx) => {
    ctx.fillStyle = '#8c745d'
    ctx.fillRect(0, 0, 512, 512)
    for (let row = 0; row < 16; row++)
      for (let col = -1; col < 8; col++) {
        ctx.fillStyle = pick(['#b6926c', '#b39877', '#ceb189', '#cdac83', '#bda383'])
        ctx.fillRect(col * 64 + (row % 2) * 32 + 1, row * 32 + 1, 62, 30)
      }
  })
  paint(masonry)
  const stone = 0xb59371,
    sand = 0xe0c198
  const plaque = sign('باب خیبر', 'BAB-E-KHYBER')
  const board = sign('چارسده     ↑      پېښور', 'CHARSADDA   ↑   PESHAWAR')
  for (const side of sides) {
    const x = side * 8.8
    block(x, z, 6, 5.1, 15)
    b.box(stone, x, 7.1, z, 6, 14.2, 5.1)
    for (const face of sides) {
      b.plane(masonry, x, 7.1, z + face * 2.56, 6, 14.2, [0, face < 0 ? pi : 0], [0, 0, 1, 2.7])
      b.plane(masonry, x + face * 3.01, 7.1, z, 5.1, 14.2, [0, (face * pi) / 2], [0, 0, 1, 2.7])
      for (const y of [5, 9.1, 11.9])
        for (const dx of [-1.5, 0, 1.5]) {
          b.box(0x4b3421, x + dx, y, z + face * 2.59, 0.245, 1.03, 0.12)
        }
    }
    for (const y of [0.44, 10.48, 13.9]) b.box(sand, x, y, z, 6.46, 0.39, 5.53)
    for (let i = -2; i <= 2; i++) b.box(stone, x + 1.27 * i, 14.62, z, 0.788, 1.05, 5.12)
    b.cyl(0x846339, x, 16, z, 0.064, 4.55)
    b.plane(assets.flag, x + 1.28, 17.46, z, 2.6, 1.73)
    b.plane(plaque, 0, 11.47, z + side * 1.77, 6, 1.5, [0, side < 0 ? pi : 0])
  }
  for (let i = 0; i < 40; i++) {
    const x = -5.8 + (i + 0.5) * 0.29
    const y = 5.15 + 4.5 * Math.sqrt(1 - (x / 5.8) ** 2)
    b.box(stone, x, (12.8 + y) * 0.5, z, 0.291, 12.8 - y, 3.48)
    b.box(sand, x, y + 0.31, z, 0.3, 0.66, 3.53)
  }
  for (let i = -5; i <= 5; i++) b.box(stone, i * 1.05, 13.16, z, 0.55, 0.83, 3.48)
  b.box(sand, 0, 12.71, z, 12, 0.2, 3.55)
  b.box(0x77746a, 6.42, 2.17, -143, 0.114, 4.35, 0.12)
  b.box(0x77746a, 8.91, 2.17, -143, 0.114, 4.35, 0.12)
  b.plane(board, 7.675, 3.83, -142.92, 5.1, 1.28)
  b.finish(scene)
}
