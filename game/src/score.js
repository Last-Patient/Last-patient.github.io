import { config as c } from './config.js'
const a = c.audio
// Original eight-bar cue. Bass, two bowed voices and sparse prepared piano.
const bars = [
  [38, 57, 65, [76, null, null, 77]],
  [34, 53, 64, [null, null, 69, null]],
  [38, 58, 69, [null, 72, null, null]],
  [37, 55, 70, [67, null, null, null]],
  [31, 50, 58, [74, null, 73, null]],
  [39, 58, 65, [null, null, null, 65]],
  [33, 52, 62, [70, null, null, 64]],
  [33, 55, 61, [null, 62, null, null]],
]
const frequency = (n) => 440 * 2 ** ((n - 69) / 12)
export function tension(distance, mode, hidden) {
  const proximity = Math.max(0, 1 - distance / a.pulseRange)
  return mode === 'CHASE' ? 1 : proximity * (hidden ? 0.36 : 0.8)
}
export function score(sound) {
  const ctx = sound.ctx,
    beat = 60 / a.tempo
  const mix = ctx.createGain(),
    pulse = ctx.createGain(),
    strings = ctx.createGain()
  mix.gain.value = a.music
  pulse.gain.value = 0
  strings.gain.value = 0.34
  pulse.connect(mix)
  strings.connect(mix)
  mix.connect(sound.room)
  const wave = ctx.createPeriodicWave(
    new Float32Array(13),
    Float32Array.from([
      0, 1, 0.47, 0.33, 0.13, 0.115, 0.075, 0.11, 0.043, 0.035, 0.025, 0.015,
      0.03,
    ]),
  )
  function voice(hz, when, length, attack, volume, pan, target, bowed = false) {
    const source = ctx.createOscillator(),
      env = ctx.createGain(),
      position = ctx.createStereoPanner()
    position.pan.value = pan
    source.frequency.value = hz
    if (bowed) {
      source.setPeriodicWave(wave)
      const vibrato = ctx.createOscillator(),
        amount = ctx.createGain()
      amount.gain.value = 6 + Math.random() * 5
      vibrato.frequency.value = 4.1 + Math.random()
      amount.connect(source.detune)
      sound.connect(vibrato, amount, when, length)
      source.detune.setValueAtTime(-17, when)
      source.detune.linearRampToValueAtTime(0, when + attack)
    }
    env.gain.setValueAtTime(0, when)
    env.gain.linearRampToValueAtTime(volume, when + attack)
    if (bowed)
      env.gain.linearRampToValueAtTime(volume * 0.8, when + length * 0.7)
    env.gain.exponentialRampToValueAtTime(0.00001, when + length)
    env.connect(position).connect(target)
    sound.connect(source, env, when, length)
  }
  let next = ctx.currentTime + 0.025,
    tick = 0
  return {
    update(t, danger) {
      pulse.gain.setTargetAtTime(danger ** 2, t, 0.24)
      strings.gain.setTargetAtTime(0.34 + 0.66 * danger, t, 0.7)
      next = Math.max(next, t)
      while (next < t + a.lookAhead) {
        const [bass, low, high, notes] =
            bars[Math.floor(tick / 8) % bars.length],
          i = tick % 8
        if (!i) {
          voice(
            frequency(bass),
            next,
            beat * 5.3,
            0.54,
            0.092,
            -0.11,
            mix,
            true,
          )
          voice(
            frequency(low),
            next,
            beat * 5.5,
            1.2,
            0.066,
            -0.63,
            strings,
            true,
          )
          voice(
            frequency(high),
            next,
            beat * 5.4,
            1.72,
            0.045,
            0.62,
            strings,
            true,
          )
          voice(
            frequency(high) * 1.008,
            next,
            beat * 5.1,
            1.47,
            0.029,
            0.32,
            strings,
            true,
          )
        }
        const note = notes[i / 2]
        if (note) {
          const f = frequency(note),
            side = tick % 16 < 8 ? 0.38 : -0.42
          for (const [ratio, strength, life] of [
            [1, 0.071, 4.6],
            [1.003, 0.042, 3.6],
            [2.008, 0.032, 2.1],
            [3.039, 0.015, 0.8],
            [5.1, 0.009, 0.37],
          ])
            voice(f * ratio, next, life, 0.008, strength, side, mix)
        }
        if (danger > 0.035) {
          voice(
            frequency(bass + (i % 3 === 0 ? 12 : 0)),
            next,
            0.36,
            0.038,
            i % 3 === 0 ? 0.134 : 0.088,
            i % 2 ? 0.25 : -0.25,
            pulse,
            true,
          )
          if (i === 0 || i === 5)
            sound.hit('sine', 113, 38, 0.26, 0.45, next - t, pulse, 0.012)
        }
        tick++
        next += beat / 2
      }
    },
    end() {
      mix.gain.setTargetAtTime(0, ctx.currentTime, 0.07)
    },
  }
}
