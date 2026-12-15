export class Sound {
  muted = false

  start() {
    if (this.ctx || !window.AudioContext) return
    const ctx = (this.ctx = new AudioContext())
    this.master = ctx.createGain()
    this.master.connect(ctx.destination)
    this.engine = ctx.createOscillator()
    this.engine.type = 'triangle'
    this.gain = ctx.createGain()
    this.gain.gain.value = 0
    this.engine.connect(this.gain).connect(this.master)
    this.engine.start()
    const noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate)
    const channel = noise.getChannelData(0)
    let previous = 0
    for (let i = 0; i < channel.length; i++) {
      previous = previous * 0.972 + 0.028 * (Math.random() * 2 - 1)
      channel[i] = previous
    }
    const wind = ctx.createBufferSource()
    wind.buffer = noise
    wind.loop = true
    this.wind = ctx.createGain()
    this.wind.gain.value = 0.16
    wind.connect(this.wind).connect(this.master)
    wind.start()
    this.enable(true)
  }
  enable(playing) {
    if (this.ctx)
      this.master.gain.setTargetAtTime(playing && !this.muted ? 0.67 : 0, this.ctx.currentTime, 0.02)
  }
  tone(freq, length, volume = 0.15, offset = 0, type = 'sine', finish = freq) {
    const ctx = this.ctx
    if (!ctx || this.muted) return
    const start = ctx.currentTime + offset
    const source = ctx.createOscillator()
    const gain = ctx.createGain()
    source.type = type
    source.frequency.setValueAtTime(freq, start)
    source.frequency.linearRampToValueAtTime(finish, start + length)
    gain.gain.setValueAtTime(0, start)
    gain.gain.linearRampToValueAtTime(volume, start + 0.014)
    gain.gain.exponentialRampToValueAtTime(0.0001, start + length)
    source.connect(gain).connect(this.master)
    source.start(start)
    source.stop(start + length)
  }
  update(dt, driving, speed) {
    if (!this.ctx || this.muted) return
    const now = this.ctx.currentTime
    this.engine.frequency.setTargetAtTime(46 + speed * 4.5 + Math.sin(now * 23) * 1.56, now, 0.05)
    this.gain.gain.setTargetAtTime(driving ? 0.16 : 0, now, 0.09)
    this.wind.gain.setTargetAtTime(0.13 + speed * 0.019, now, 0.195)
    if (Math.random() < dt * 0.24) {
      const freq = 2400 + Math.random() * 800
      this.tone(freq, 0.18, 0.04, 0, 'sine', freq * 1.33)
      this.tone(freq * 1.21, 0.25, 0.033, 0.16, 'sine', freq * 0.86)
    }
  }
  horn() {
    for (const hz of [358, 451]) this.tone(hz, 0.44, 0.145, 0, 'sawtooth')
  }
  reward() {
    for (const [i, hz] of [523, 659, 784, 1046].entries()) this.tone(hz, 0.48, 0.17, 0.095 * i)
  }
}
