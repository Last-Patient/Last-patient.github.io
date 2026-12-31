import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Sound, pulseRate, acoustics } from '../src/audio.js'
import { world } from '../src/navigation.js'
import { config as c } from '../src/config.js'

test('silent startup, graceful fallback, and mute before the first click', () => {
  const sound = new Sound()
  assert.equal(sound.ctx, null)
  sound.mute()
  assert.equal(sound.muted, true)
  sound.begin({})
  sound.interact('locker')
  sound.stop()
  assert.equal(sound.voices.size, 0)
})
test('heartbeat increases smoothly from distant to close', () => {
  assert.equal(pulseRate(50), c.audio.pulseSlow)
  assert.ok(pulseRate(16) < pulseRate(8))
  assert.ok(pulseRate(8) < pulseRate(2))
  assert.equal(pulseRate(0), c.audio.pulseFast)
})
test('walls and locker doors attenuate creature sound and turning reverses stereo position', () => {
  const p = { ...world(13, 8), yaw: 0 },
    m = world(16, 8)
  const clear = acoustics(p, m, false),
    behind = acoustics(p, world(13, 5), false),
    hidden = acoustics(p, m, true)
  assert.ok(clear.gain > behind.gain && clear.cutoff > behind.cutoff)
  assert.ok(clear.gain > hidden.gain && clear.cutoff > hidden.cutoff)
  assert.equal(clear.pan, 1)
  p.yaw = Math.PI
  assert.equal(acoustics(p, m, false).pan, -1)
})
