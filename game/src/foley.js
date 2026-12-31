import { config as c } from './config.js'
const a = c.audio
// Sample a damped resonator driven by a short burst of pressure.
function resonator(rate, hz, decay) {
  const r = Math.exp(-1 / (rate * decay)),
    v = (2 * Math.PI * hz) / rate
  const k = 2 * r * Math.cos(v),
    g = Math.sin(v)
  let last = 0,
    prev = 0
  return (pressure) => {
    const y = pressure * g + k * last - r * r * prev
    prev = last
    last = y
    return y
  }
}
export function imprint(data, rate, type, rand = Math.random) {
  const heavy = type === 'creature',
    sprint = type === 'run'
  const pitch = (heavy ? 0.65 : sprint ? 0.92 : 1) * (0.92 + 0.16 * rand())
  const toe = (sprint ? 0.042 : heavy ? 0.125 : 0.082) * (0.84 + 0.32 * rand())
  const drag = 0.06 + rand() * 0.085
  const heel = resonator(rate, 146 * pitch, 0.032),
    tile = resonator(rate, 765 * pitch, 0.012),
    click = resonator(rate, 2140 * pitch, 0.006)
  let low = 0,
    mid = 0,
    peak = 0
  for (let i = 0; i < data.length; i++) {
    const t = i / rate,
      noise = rand() * 2 - 1
    low += 0.078 * (noise - low)
    mid += 0.4 * (noise - mid)
    const body =
      Math.exp(-t / 0.014) + (t < toe ? 0 : 0.69 * Math.exp(-(t - toe) / 0.026))
    const friction =
      Math.exp(-(((t - toe - 0.046) / drag) ** 2)) *
      (0.35 + 0.65 * Math.sin(139 * t) ** 2)
    const pressure = noise * body
    const value =
      0.125 * heel(pressure) +
      0.071 * tile(pressure) +
      0.045 * click(pressure) +
      low * body * 2.5 +
      (mid - low) * friction * (heavy ? 0.78 : 0.33) +
      0.23 * noise * body
    data[i] =
      value * Math.min(1, t * 1100) * Math.min(1, (data.length - i - 1) / 400)
    peak = Math.max(peak, Math.abs(data[i]))
  }
  for (let i = 0; i < data.length; i++) data[i] /= peak || 1
}
export function samples(ctx) {
  const bank = {}
  for (const type of ['walk', 'run', 'creature']) {
    bank[type] = Array.from({ length: 5 }, () => {
      const sample = ctx.createBuffer(
        1,
        Math.floor(ctx.sampleRate * 0.48),
        ctx.sampleRate,
      )
      imprint(sample.getChannelData(0), ctx.sampleRate, type)
      return sample
    })
  }
  // Stereo impulse with separate first reflections and a diffuse, darker tail.
  const ir = ctx.createBuffer(
    2,
    Math.floor(ctx.sampleRate * a.roomTail),
    ctx.sampleRate,
  )
  for (let side = 0; side < 2; side++) {
    const data = ir.getChannelData(side)
    let smooth = 0
    for (let i = 0; i < data.length; i++) {
      const t = i / ctx.sampleRate
      smooth += 0.31 * (Math.random() * 2 - 1 - smooth)
      if (t > 0.032)
        data[i] = smooth * Math.exp((-6.4 * t) / a.roomTail) * 0.055
    }
    for (const [i, time] of [0.013, 0.023, 0.039, 0.057, 0.091].entries())
      data[Math.floor((time + 0.004 * ((i + side) % 2)) * ctx.sampleRate)] =
        0.73 / (1 + i * 0.46)
  }
  bank.ir = ir
  return bank
}
export function roomEcho(sound) {
  const ctx = sound.ctx,
    echo = ctx.createConvolver(),
    wet = ctx.createGain()
  echo.normalize = false
  echo.buffer = sound.bank.ir
  wet.gain.value = a.reflection
  sound.room.connect(echo).connect(wet).connect(sound.bus)
  return wet
}
export function stepSound(sound, type, index) {
  const ctx = sound.ctx,
    source = ctx.createBufferSource(),
    amp = ctx.createGain()
  const heavy = type === 'creature',
    run = type === 'run'
  const bank = sound.bank[type]
  source.buffer = bank[(index + Math.floor(Math.random() * 3)) % bank.length]
  source.playbackRate.value = 0.92 + Math.random() * 0.16
  amp.gain.value =
    (heavy ? 1.15 : run ? 0.69 : 0.47) * (0.88 + Math.random() * 0.22)
  let target = sound.creature
  if (!heavy) {
    target = ctx.createStereoPanner()
    target.pan.value = index % 2 ? 0.19 : -0.19
    target.connect(sound.room)
    sound.hit('noise', 2300, 670, run ? 0.15 : 0.072, 0.22, 0, target, 0.048)
  } else {
    sound.hit('noise', 2300, 620, 0.47, 0.49, 0.105, target, 0.075)
    sound.hit('sine', 86, 33, 0.38, 0.26, 0, target)
  }
  amp.connect(target)
  sound.connect(source, amp, ctx.currentTime)
}
export function pipe(sound) {
  const p = sound.ctx.createStereoPanner()
  p.pan.value = Math.random() * 1.8 - 0.9
  p.connect(sound.room)
  const f = 320 + Math.random() * 310
  if (Math.random() < 0.5) {
    for (let i = 0; i < 2; i++) {
      const delay = i * 0.37
      sound.hit('noise', 3200, 1300, 0.095, 0.12, delay, p)
      sound.hit(
        'sine',
        f * (1 + i * 0.21),
        f * 2.3,
        0.046,
        0.105,
        delay,
        p,
        0.003,
      )
    }
  } else {
    sound.hit('noise', 1900, 275, 0.24, 0.67, 0, p, 0.027)
    for (const ratio of [1, 1.48, 2.68, 3.17])
      sound.hit('sine', f * ratio, f * ratio * 0.993, 0.038 / ratio, 1.95, 0, p)
    sound.hit('noise', 630, 115, 0.25, 1.68, 0.21, p, 0.29)
  }
}
