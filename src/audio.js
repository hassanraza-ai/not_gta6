import birds from '../assets/audio/birds.mp3'
import market from '../assets/audio/market.mp3'
import ignition from '../assets/audio/ignition.mp3'
import engine from '../assets/audio/engine.mp3'
import diesel from '../assets/audio/diesel.mp3'
import idle from '../assets/audio/idle.mp3'
import door from '../assets/audio/door.mp3'
import horn from '../assets/audio/horn.mp3'
import shutdown from '../assets/audio/shutdown.mp3'

const clips = { birds, market, ignition, engine, diesel, idle, door, horn, shutdown }
export class Sound {
  muted = false
  buffers = {}
  layers = {}
  async start() {
    if (this.ctx) return this.ctx.resume()
    if (!window.AudioContext) return
    const ctx = (this.ctx = new AudioContext())
    this.master = ctx.createGain()
    this.master.gain.value = 0
    this.master.connect(ctx.createDynamicsCompressor()).connect(ctx.destination)
    const noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate)
    const samples = noise.getChannelData(0)
    for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1
    this.buffers.noise = noise
    await Promise.all(
      Object.entries(clips).map(async ([name, data]) => {
        this.buffers[name] = await ctx.decodeAudioData(data.slice().buffer)
      }),
    )
    for (const [name, file, cutoff] of [
      ['birds', 'birds', 10000],
      ['market', 'market', 1320],
      ['engine', 'engine', 3800],
      ['diesel', 'diesel', 3000],
      ['idle', 'idle', 2400],
      ['wind', 'noise', 355],
      ['tyres', 'noise', 730],
      ['gravel', 'noise', 3500],
      ['skid', 'noise', 1420],
      ['traffic', 'diesel', 1600],
      ['river', 'noise', 1400],
    ])
      this.layers[name] = this.play(file, 0, 1, cutoff, true)
    this.layers.skid.filter.type = 'bandpass'
    this.layers.skid.filter.Q.value = 7
  }
  enable(playing) {
    if (this.ctx)
      this.master.gain.setTargetAtTime(playing && !this.muted ? 0.77 : 0, this.ctx.currentTime, 0.026)
  }
  play(name, volume, rate = 1, cutoff = 9000, loop = false, duration = 0) {
    if (!this.buffers[name]) return
    const ctx = this.ctx,
      now = ctx.currentTime
    const source = ctx.createBufferSource(),
      gain = ctx.createGain()
    const filter = ctx.createBiquadFilter(),
      pan = ctx.createStereoPanner()
    source.buffer = this.buffers[name]
    source.loop = loop
    source.playbackRate.value = rate
    filter.frequency.value = cutoff
    gain.gain.value = volume
    source.connect(filter).connect(gain).connect(pan).connect(this.master)
    source.start(now, name === 'noise' ? Math.random() : 0)
    if (duration) {
      gain.gain.exponentialRampToValueAtTime(0.0001, now + duration)
      source.stop(now + duration)
    }
    return { source, gain, pan, filter }
  }
  tone(freq, length, volume = 0.15, offset = 0) {
    if (!this.ctx || this.muted) return
    const ctx = this.ctx,
      start = ctx.currentTime + offset
    const source = ctx.createOscillator(),
      gain = ctx.createGain()
    source.frequency.value = freq
    gain.gain.setValueAtTime(0, start)
    gain.gain.linearRampToValueAtTime(volume, start + 0.014)
    gain.gain.exponentialRampToValueAtTime(0.0001, start + length)
    source.connect(gain).connect(this.master)
    source.start(start)
    source.stop(start + length)
  }
  footsteps(hard, amount) {
    const rate = 0.87 + Math.random() * 0.27
    this.play('noise', 0.32 * amount, rate, hard ? 350 : 240, false, 0.132)
    this.play('noise', 0.071 * amount, rate, hard ? 1600 : 4100, false, hard ? 0.078 : 0.19)
  }
  enter(kind) {
    if (kind !== 'Rickshaw') this.play('door', 0.64)
    this.play('ignition', 0.97, kind === 'Pickup' ? 0.81 : kind === 'Rickshaw' ? 1.27 : 1)
  }
  exit(kind) {
    this.play('shutdown', 0.94)
    if (kind !== 'Rickshaw') this.play('door', 0.59, 0.96)
  }
  impact(speed) {
    const volume = Math.min(0.98, speed / 15)
    this.play('door', volume, 0.65, 2100)
    this.play('noise', volume, 1, 530, false, 0.42)
  }
  update(pos, yaw, car, drive, road, traffic) {
    if (!this.layers.engine || this.muted) return
    const now = this.ctx.currentTime
    function mix(layer, gain, rate = 1, pan = 0) {
      layer.gain.gain.setTargetAtTime(gain, now, 0.079)
      layer.source.playbackRate.setTargetAtTime(rate, now, 0.061)
      layer.pan.pan.setTargetAtTime(pan, now, 0.18)
    }
    const urban = Math.max(0, Math.min(1, (154 - Math.max(Math.abs(pos.x), Math.abs(pos.z - 19))) / 25))
    const river = Math.max(0, 1 - Math.abs(pos.z + 155) / 32)
    const v = Math.abs(drive?.speed || 0),
      rev = (drive?.rpm || 0) / 4600,
      load = drive?.load || 0
    const layers = this.layers
    mix(layers.birds, (1 - urban * 0.82) * (car ? 0.072 : 0.188))
    mix(layers.market, urban * (car ? 0.066 : 0.168))
    mix(layers.river, river * 0.18, 0.8)
    mix(layers.wind, 0.046 + v * 0.004, 1 + v * 0.014)
    mix(layers.engine, car?.kind === 'Car' ? 0.19 + load * 0.28 : 0, 0.64 + rev * 1.23)
    mix(layers.diesel, car?.kind === 'Pickup' ? 0.275 + load * 0.25 : 0, 0.61 + rev * 1.19)
    mix(layers.idle, car?.kind === 'Rickshaw' ? 0.26 + load * 0.23 : car ? 0.094 : 0, 0.82 + rev * 1.79)
    mix(layers.tyres, Math.min(0.14, v * 0.006), 0.7 + v * 0.029)
    mix(layers.gravel, road ? 0 : Math.min(0.131, v * 0.012), 1 + v * 0.024)
    mix(layers.skid, road ? (drive?.slip || 0) * 0.34 : 0)
    layers.skid.filter.frequency.setTargetAtTime(850 + v * 28 + Math.sin(now * 22) * 60, now, 0.04)
    let gain = 0,
      pan = 0,
      rate = 1
    for (const a of traffic) {
      const here = a.v.root.position
      const x = here.x - pos.x,
        z = here.z - pos.z
      const d = Math.max(1, Math.hypot(x, z))
      const intensity = (0.18 + a.speed * 0.007) / (1 + (d / 7) ** 2)
      if (intensity > gain) {
        const direction = a.v.root.rotation.y
        gain = intensity
        pan = (x * Math.cos(yaw) - z * Math.sin(yaw)) / d
        rate = 0.83 + a.speed * 0.039 + (0.165 * (x * Math.sin(direction) + z * Math.cos(direction))) / d
      }
    }
    mix(layers.traffic, gain, rate, pan)
  }
  horn(kind) {
    this.play('horn', 0.82, kind === 'Rickshaw' ? 1.38 : kind === 'Pickup' ? 0.79 : 1)
  }
  reward() {
    for (const [i, hz] of [523, 659, 784, 1046].entries()) this.tone(hz, 0.48, 0.17, 0.095 * i)
  }
}
