import { createGame, makeRenderer, portrait, read, save } from './game.js'
import { outfits } from './people.js'
import { Sound } from './audio.js'
import { locationAt } from './map.js'
import { setupAnalytics } from './analytics.js'

const $ = (id) => document.getElementById(id)
const icons = {
  arrow: 'M4 12h16m-7-7 7 7-7 7',
  play: 'M6 4L20 12 6 20Z',
  shirt: 'M8 3a4 4 0 0 0 8 0l6 3-2 6-3-1v10H7V11l-3 1-2-6z',
  pad: 'M9 6H6Q3 6 2 14Q1 22 6 18l3-3h6l3 3Q23 22 22 14Q21 6 18 6H9ZM6 11h4M8 9v4m7-2h.1m2.6-2h.1',
  expand: 'M4 9V4h5m6 0h5v5m0 6v5h-5m-6 0H4v-5',
  sound: 'M3 9h4l5-5v16l-5-5H3ZM16 8q4 4 0 8M19 5q6 7 0 14',
  mute: 'M3 9h4l5-5v16l-5-5H3ZM16 9l6 6m0-6-6 6',
  close: 'M6 6l12 12M6 18 18 6',
  pause: 'M7 5h3v14H7zM14 5h3v14h-3z',
  home: 'M3 11l9-8 9 8v10h-6v-7H9v7H3Z',
  package: 'M3 7l9-5 9 5v10l-9 5-9-5ZM3 7l9 5 9-5m-9 5v10M8 4l9 5',
  horn: 'M3 10h7l9-6v16l-9-6H3ZM6 14v6h4v-6',
  run: 'M15 3a1.5 1.5 0 1 1 3 0 1.5 1.5 0 1 1-3 0M4 10l4-4 6 2 3 4h4m-8-4-4 6 6 2 1 6M9 14l-3 5H2',
  brake: 'M12 5a7 7 0 1 0 .01 0M4 5q-5 7 0 14M20 5q5 7 0 14M12 9v4m0 2v.2',
}
function icon(el, name) {
  const fill = ['play', 'pause'].includes(name) ? 'currentColor' : 'none'
  el.innerHTML =
    '<svg viewBox="0 0 24 24" fill="' +
    fill +
    '" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="' +
    icons[name] +
    '"/></svg>'
}
document.querySelectorAll('[data-icon]').forEach((el) => icon(el, el.dataset.icon))

let renderer,
  game,
  playing = false,
  loading = false,
  resumeAfterPanel = false
let outfit = Math.min(3, Math.max(0, Math.floor(read('outfit')))),
  choice = outfit
let lastFrame = 0,
  drag = null,
  stickId = null
const sound = new Sound()
const keys = new Set()
const stick = { forward: 0, right: 0, touch: 0 }
const input = (key) => stick[key] ?? Number(keys.has(key))
const panel = $('panel')

function status(message = '') {
  $('status').textContent = message
  $('status').hidden = !message
}
function centerStick() {
  stickId = null
  stick.forward = stick.right = stick.touch = 0
  $('stick').firstElementChild.style.transform = ''
}
function release() {
  keys.clear()
  drag = null
  centerStick()
}
function setPlaying(active) {
  release()
  playing = active
  $('menu').hidden = active
  $('hud').hidden = !active
  $('menu').classList.toggle('paused', !!game)
  $('backHome').hidden = !game
  $('play').children[1].textContent = game ? 'Resume' : 'Start journey'
  sound.enable(active)
  lastFrame = performance.now()
}

async function play() {
  if (loading || playing) return
  loading = true
  try {
    const audioReady = sound.start().catch((error) => console.warn('Sound unavailable', error))
    if (!game) {
      status('Loading Khyber Pakhtunkhwa…')
      await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)))
      renderer ??= makeRenderer()
      game = await createGame(renderer, input, sound, outfit)
      game.frame(0)
    }
    await audioReady
    status()
    setPlaying(true)
  } catch (error) {
    console.error(error)
    status(
      renderer
        ? 'Could not load the game. Reload to try again.'
        : 'This game requires WebGL 2. Enable hardware acceleration in your browser.',
    )
  } finally {
    loading = false
  }
}

function panelOpen(section, title) {
  if (loading || panel.open) return
  resumeAfterPanel = playing
  if (playing) {
    playing = false
    sound.enable(false)
    release()
  }
  for (const id of ['controls', 'clothes', 'atlas', 'analytics']) $(id).hidden = section !== id
  panel.classList.toggle('chart', section === 'atlas')
  $('heading').textContent = title
  panel.showModal()
}
function close() {
  if (panel.open) panel.close()
  if (resumeAfterPanel) setPlaying(true)
  resumeAfterPanel = false
}
function map() {
  if (!playing) return
  game.drawAtlas()
  $('removePin').hidden = !game.hasPin()
  panelOpen('atlas', 'Khyber Pakhtunkhwa')
}
function select(index) {
  choice = index
  Array.from($('looks').children).forEach((button, i) => button.setAttribute('aria-pressed', i === index))
}
function wardrobe() {
  if (loading) return
  if (!$('looks').children.length) {
    try {
      renderer ??= makeRenderer()
      for (let index = 0; index < 4; index++) {
        const button = document.createElement('button')
        const canvas = document.createElement('canvas')
        portrait(renderer, index, canvas)
        button.append(canvas, outfits[index].name)
        button.onclick = () => select(index)
        $('looks').append(button)
      }
      if (game) game.frame(0)
    } catch (error) {
      console.error(error)
      status('WebGL 2 is required to preview outfits.')
      return
    }
  }
  select(outfit)
  panelOpen('clothes', 'Wardrobe')
}

$('play').onclick = play
$('backHome').onclick = () => {
  game.reset()
  game.frame(0)
  setPlaying(true)
}
$('pause').onclick = () => setPlaying(false)
$('radar').onclick = $('job').onclick = map
$('map').onclick = (e) => {
  game.setPin(locationAt(e))
  close()
}
$('removePin').onclick = () => {
  game.setPin(null)
  close()
}
$('drive').onclick = () => game.drive()
$('deliver').onclick = () => game.deliver()
$('horn').onclick = () => game.horn()
$('guide').onclick = () => panelOpen('controls', 'How to play')
$('close').onclick = close
panel.oncancel = (e) => {
  e.preventDefault()
  close()
}
panel.onclick = (e) => {
  if (e.target === panel) {
    const r = panel.getBoundingClientRect()
    if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) close()
  }
}
$('wardrobe').onclick = wardrobe
$('wear').onclick = () => {
  outfit = choice
  save('outfit', outfit)
  if (game) {
    game.wear(outfit)
    game.frame(0)
  }
  close()
}
$('sound').onclick = () => {
  sound.muted = !sound.muted
  $('sound').ariaLabel = sound.muted ? 'Enable sound' : 'Mute sound'
  icon($('sound'), sound.muted ? 'mute' : 'sound')
}
$('fullscreen').hidden = !document.fullscreenEnabled
$('fullscreen').onclick = async () => {
  try {
    if (document.fullscreenElement) await document.exitFullscreen()
    else await document.documentElement.requestFullscreen()
  } catch {
    status('Fullscreen is unavailable in this window.')
  }
}

window.addEventListener('keydown', (event) => {
  const code = event.code
  if (panel.open) {
    if (code === 'KeyM' && panel.classList.contains('chart')) close()
    return
  }
  if (!playing) {
    if (!event.repeat && game && code === 'Escape') play()
    return
  }
  if (event.altKey || event.ctrlKey || event.metaKey) return
  event.preventDefault()
  keys.add(code)
  if (event.repeat) return
  if (code === 'KeyE') game.drive()
  if (code === 'KeyF') game.deliver()
  if (code === 'KeyH') game.horn()
  if (code === 'KeyM') map()
  if (code === 'Escape' || code === 'KeyP') setPlaying(false)
})
window.addEventListener('keyup', (event) => keys.delete(event.code))
window.addEventListener('blur', release)
document.addEventListener('visibilitychange', () => {
  if (document.hidden && playing) setPlaying(false)
})
window.addEventListener('resize', () => {
  if (game) game.resize()
})

$('view').onpointerdown = (e) => {
  if (!playing) return
  drag = { id: e.pointerId, x: e.clientX, y: e.clientY }
  $('view').setPointerCapture(e.pointerId)
}
$('view').onpointermove = (e) => {
  if (!playing || !drag || drag.id !== e.pointerId) return
  game.look(e.clientX - drag.x, e.clientY - drag.y)
  drag.x = e.clientX
  drag.y = e.clientY
}
$('view').onlostpointercapture = () => {
  drag = null
}

function moveStick(e) {
  if (stickId !== e.pointerId) return
  const rect = $('stick').getBoundingClientRect()
  const x = e.clientX - rect.left - rect.width / 2
  const y = e.clientY - rect.top - rect.height / 2
  const radius = Math.max(40, Math.hypot(x, y))
  stick.right = x / radius
  stick.forward = -y / radius
  stick.touch = 1
  $('stick').firstElementChild.style.transform =
    'translate(' + stick.right * 34 + 'px,' + -stick.forward * 34 + 'px)'
}
$('stick').onpointerdown = (e) => {
  stickId = e.pointerId
  $('stick').setPointerCapture(e.pointerId)
  moveStick(e)
}
$('stick').onpointermove = moveStick
$('stick').onlostpointercapture = centerStick
for (const [id, key] of [
  ['brake', 'Space'],
  ['sprint', 'ShiftLeft'],
]) {
  $(id).onpointerdown = (e) => {
    $(id).setPointerCapture(e.pointerId)
    keys.add(key)
  }
  $(id).onlostpointercapture = () => keys.delete(key)
}

function animate(now) {
  if (playing) game.frame(Math.max(0, Math.min(0.2, (now - lastFrame) / 1000)))
  lastFrame = now
  requestAnimationFrame(animate)
}
requestAnimationFrame(animate)
setupAnalytics(() => panelOpen('analytics', 'Privacy & analytics'), close)
