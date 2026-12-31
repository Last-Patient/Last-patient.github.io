import { score, tension } from './score.js'
import { samples, roomEcho, stepSound, pipe } from './foley.js'
import { config as c } from './config.js'
import { dist, barriers } from './navigation.js'
const a = c.audio
export function pulseRate(distance) {
  const near = Math.max(0, 1 - distance / a.pulseRange)
  return a.pulseSlow + (a.pulseFast - a.pulseSlow) * near ** 1.35
}
export function acoustics(p, m, hidden) {
  const d = dist(p, m),
    walls = barriers(p, m)
  const pan =
    ((m.x - p.x) * Math.cos(p.yaw) - (m.z - p.z) * Math.sin(p.yaw)) / (d || 1)
  const level =
    Math.max(0, 1 - d / a.creatureRange) / (1 + (d / a.falloff) ** 1.3)
  return {
    d,
    pan: Math.max(-1, Math.min(1, pan)),
    gain: level * a.wallGain ** walls * (hidden ? a.lockerGain : 1),
    cutoff: hidden ? 530 : walls ? 760 : 5600,
  }
}

// Every attempt has a fresh, disconnectable mix bus. No delayed JS callbacks
// survive a pause or restart. Generated samples and output persist.
export class Sound {
  constructor() {
    this.muted = false
    this.voices = new Set()
    this.ctx = null
  }
  unlock() {
    try {
      if (!this.ctx) {
        const ctx = new AudioContext()
        this.ctx = ctx
        this.bank = samples(ctx)
        this.master = ctx.createGain()
        this.master.gain.value = this.muted ? 0 : a.volume
        const limiter = ctx.createDynamicsCompressor()
        limiter.threshold.value = -13
        limiter.ratio.value = 6
        this.master.connect(limiter).connect(ctx.destination)
        this.noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate)
        const data = this.noise.getChannelData(0)
        for (let i = 0; i < data.length; i++) data[i] = 2 * Math.random() - 1
      }
      if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {})
    } catch {
      this.ctx = null
    }
  }
  mute() {
    this.muted = !this.muted
    if (this.ctx)
      this.master.gain.setTargetAtTime(
        this.muted ? 0 : a.volume,
        this.ctx.currentTime,
        a.ramp,
      )
  }
  stop() {
    if (!this.bus) return
    this.bus.disconnect()
    for (const voice of this.voices) {
      voice.onended = null
      voice.stop()
    }
    this.voices.clear()
    this.bus = null
  }
  connect(source, target, at, duration) {
    this.voices.add(source)
    source.onended = () => this.voices.delete(source)
    source.connect(target)
    if (source.buffer === this.noise) source.start(at, Math.random() * 1.8)
    else source.start(at)
    if (duration) source.stop(at + duration)
  }
  // Short pitch sweeps and filtered noise transients share an exponential envelope.
  hit(
    kind,
    hz,
    end,
    volume,
    duration,
    delay = 0,
    target = this.room,
    attack = 0.008,
  ) {
    if (!this.bus) return
    const ctx = this.ctx,
      t = ctx.currentTime + delay
    const env = ctx.createGain()
    env.gain.setValueAtTime(0.00001, t)
    env.gain.exponentialRampToValueAtTime(Math.max(volume, 0.00002), t + attack)
    env.gain.exponentialRampToValueAtTime(0.00001, t + duration)
    env.connect(target)
    if (kind === 'noise') {
      const src = ctx.createBufferSource(),
        f = ctx.createBiquadFilter()
      src.buffer = this.noise
      src.loop = true
      src.playbackRate.value = 0.91 + Math.random() * 0.18
      f.type = 'bandpass'
      f.frequency.setValueAtTime(hz, t)
      f.frequency.exponentialRampToValueAtTime(end, t + duration)
      f.Q.value = 1.25
      f.connect(env)
      this.connect(src, f, t, duration)
    } else {
      const src = ctx.createOscillator()
      src.type = kind
      src.frequency.setValueAtTime(hz, t)
      src.frequency.exponentialRampToValueAtTime(end, t + duration)
      this.connect(src, env, t, duration)
    }
  }
  begin(run) {
    this.stop()
    if (!this.ctx) return
    const ctx = this.ctx,
      t = ctx.currentTime
    this.bus = ctx.createGain()
    this.bus.connect(this.master)
    this.room = ctx.createGain()
    this.room.connect(this.bus)
    this.echo = roomEcho(this)
    this.music = score(this)
    this.exertion = 0
    this.lastUpdate = t
    this.nextInhale = t + 1.2
    this.pan = ctx.createStereoPanner()
    this.filter = ctx.createBiquadFilter()
    this.creature = ctx.createGain()
    this.creature.gain.value = 0
    this.creature.connect(this.filter).connect(this.pan).connect(this.room)
    this.air = ctx.createGain()
    this.air.gain.setValueAtTime(0.001, t)
    this.air.gain.linearRampToValueAtTime(1, t + 0.65)
    this.air.connect(this.room)
    // Mains hum, subharmonic beating and air moving through a resonant vent.
    for (const [hz, strength] of [
      [48.5, 0.092],
      [49.22, 0.057],
      [98.1, 0.024],
      [143.8, 0.011],
    ]) {
      const osc = ctx.createOscillator(),
        amp = ctx.createGain()
      osc.frequency.value = hz
      amp.gain.value = strength * 0.46
      amp.connect(this.air)
      this.connect(osc, amp, t)
    }
    const hiss = ctx.createBufferSource(),
      duct = ctx.createBiquadFilter(),
      gain = ctx.createGain()
    hiss.buffer = this.noise
    hiss.loop = true
    duct.type = 'bandpass'
    duct.frequency.value = 290
    duct.Q.value = 1.9
    gain.gain.value = 0.17
    duct.connect(gain).connect(this.air)
    this.connect(hiss, duct, t)
    this.lastPhase = run.player.phase
    this.lastTravel = run.monster.travel
    this.nextPulse = t + 0.2
    this.nextBreath = t + 0.32
    this.nextPipe = t + a.pipeMin
    this.nextWarning = t
    this.mode = run.monster.mode
    this.light = run.inventory.on
  }
  growl(strength = 1) {
    this.hit('noise', 670, 119, 0.82 * strength, 1.06, 0, this.creature, 0.16)
    this.hit(
      'noise',
      2850,
      630,
      0.18 * strength,
      0.82,
      0.06,
      this.creature,
      0.1,
    )
    this.hit('triangle', 108, 37, 0.33 * strength, 0.92, 0, this.creature, 0.08)
    this.hit(
      'sawtooth',
      64,
      29,
      0.085 * strength,
      0.8,
      0.06,
      this.creature,
      0.12,
    )
  }
  interact(kind) {
    if (!this.bus) return
    if (kind === 'key') {
      for (const [i, f] of [2104, 3180, 1463].entries())
        this.hit('sine', f, f * 0.97, 0.074, 0.32, i * 0.054)
    } else if (kind === 'locker' || kind === 'exit') {
      this.hit('noise', 1400, 140, 0.46, 0.42)
      this.hit('triangle', 97, 32, 0.26, 0.41, 0.065)
      this.hit('noise', 2100, 470, 0.28, 0.21, 0.19)
    } else if (kind === 'note')
      this.hit('noise', 4400, 960, 0.19, 0.41, 0, this.room, 0.06)
    else {
      this.hit('noise', 3300, 780, 0.22, 0.09)
      this.hit('triangle', 406, 130, 0.085, 0.07, 0.014)
      if (kind === 'battery') this.hit('noise', 1610, 420, 0.34, 0.17, 0.13)
    }
  }
  update(run) {
    if (!this.bus) return
    const { player: p, inventory: s, monster: m } = run
    const t = this.ctx.currentTime
    this.music.update(t, tension(dist(p, m), m.mode, s.hidden))
    if (s.reading) return
    const { d, pan, gain, cutoff } = acoustics(p, m, s.hidden)
    this.pan.pan.setTargetAtTime(pan * 0.96, t, a.ramp)
    this.filter.frequency.setTargetAtTime(cutoff, t, a.ramp)
    this.creature.gain.setTargetAtTime(gain, t, a.ramp)
    if (this.light !== s.on) {
      this.light = s.on
      this.interact('switch')
    }
    if (
      s.on &&
      s.charge < c.batterySeconds * c.lowPower &&
      t >= this.nextWarning
    ) {
      this.hit('sine', 1080, 1040, 0.042, 0.11)
      this.nextWarning = t + a.powerWarning
    }
    const step = Math.floor(p.phase / Math.PI)
    if (step !== Math.floor(this.lastPhase / Math.PI)) {
      if (!s.hidden) stepSound(this, p.running ? 'run' : 'walk', step)
    }
    const dt = Math.min(0.25, t - this.lastUpdate)
    this.lastUpdate = t
    const sprint = p.running && p.phase !== this.lastPhase
    this.exertion +=
      (Number(sprint) - this.exertion) *
      (1 - Math.exp(-dt / (sprint ? 1 : a.recovery)))
    const effort = this.exertion
    this.echo.gain.setTargetAtTime(
      a.reflection * (s.hidden ? 0.17 : 1),
      t,
      0.12,
    )
    if (t >= this.nextInhale) {
      const interval = a.restBreath + (a.runBreath - a.restBreath) * effort
      const level = 0.06 + 0.32 * effort + (s.hidden ? 0.11 : 0)
      this.hit(
        'noise',
        740,
        1780,
        level,
        interval * 0.39,
        0,
        this.bus,
        interval * 0.13,
      )
      this.hit(
        'noise',
        1400,
        380,
        level * 1.18,
        interval * 0.5,
        interval * 0.4,
        this.bus,
        interval * 0.113,
      )
      this.nextInhale = t + interval * (0.92 + 0.16 * Math.random())
    } else if (sprint) this.nextInhale = Math.min(this.nextInhale, t + 1)
    this.lastPhase = p.phase
    if (
      Math.floor(m.travel / a.footStride) !==
      Math.floor(this.lastTravel / a.footStride)
    ) {
      stepSound(this, 'creature', Math.floor(m.travel / a.footStride))
    }
    this.lastTravel = m.travel
    if (t >= this.nextBreath || (this.mode !== 'CHASE' && m.mode === 'CHASE')) {
      this.growl(m.mode === 'CHASE' ? 1.2 : 0.61)
      this.nextBreath =
        t + (m.mode === 'CHASE' ? a.chaseBreath : a.breathPeriod)
    }
    this.mode = m.mode
    if (t >= this.nextPulse) {
      const volume = 0.032 + 0.27 * Math.max(0, 1 - d / a.pulseRange) ** 1.6
      this.hit('sine', 86, 39, volume, 0.21, 0, this.bus, 0.016)
      this.hit('sine', 98, 42, volume * 0.63, 0.185, a.beatGap, this.bus, 0.014)
      this.nextPulse = t + 60 / pulseRate(d)
    }
    if (t >= this.nextPipe) {
      pipe(this)
      this.nextPipe = t + a.pipeMin + Math.random() * a.pipeVariation
    }
  }
  finish(mode) {
    if (!this.bus) return
    this.music.end()
    this.air.gain.setTargetAtTime(0, this.ctx.currentTime, 0.18)
    for (const voice of this.voices)
      if (voice.loop || (voice.type === 'sine' && voice.frequency.value < 150))
        voice.stop(this.ctx.currentTime + 0.32)
    if (mode === 'caught') {
      this.creature.gain.setTargetAtTime(1, this.ctx.currentTime, 0.01)
      this.pan.pan.setTargetAtTime(0, this.ctx.currentTime, 0.016)
      this.filter.frequency.setTargetAtTime(4800, this.ctx.currentTime, 0.016)
      this.growl(1.1)
      const impact = c.scare.impact * 0.62
      this.hit('noise', 3100, 280, 0.48, 0.84, impact)
      this.hit('sawtooth', 426, 117, 0.11, 0.77, impact)
      this.hit('triangle', 781, 239, 0.094, 0.68, impact + 0.013)
      this.hit('sine', 132, 31, 0.38, 0.49, impact)

      this.hit('noise', 1490, 95, 0.75, 1.24)
      this.hit('sine', 123, 26, 0.45, 0.92)
    } else {
      this.hit('noise', 860, 261, 0.29, 2.6, 0, this.room, 0.3)
      this.hit('sine', 73, 29, 0.13, 1)
    }
  }
}
