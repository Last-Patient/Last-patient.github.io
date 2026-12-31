import test from 'node:test'
import assert from 'node:assert/strict'
import { motion } from '../src/hand.js'
import { config as c } from '../src/config.js'

function exercise(speed, fps) {
  const hand = motion()
  const player = { yaw: 0, pitch: 0, phase: 0 }
  let swing = 0
  for (let i = 1; i <= fps * 2; i++) {
    player.phase = (speed * i * 2 * Math.PI) / (fps * c.stride)
    hand.update(player, true, i / fps, 1 / fps)
    if (i > fps) swing = Math.max(swing, Math.abs(hand.offset.x - 0.246))
    assert.ok(Math.abs(hand.aim.length() - 1) < 1e-6)
  }
  return { swing, hand, player }
}
test('sprint swings more than walking, stops when blocked and works across frame rates', () => {
  const walk = exercise(c.walk, 60)
  const { swing, hand, player } = exercise(c.run, 60)
  assert.ok(swing > walk.swing * 1.45)
  assert.ok(Math.abs(exercise(c.run, 30).swing - swing) < 0.001)
  for (let i = 0; i < 60; i++) hand.update(player, true, 2 + i / 60, 1 / 60)
  assert.ok(Math.abs(hand.offset.x - 0.246) < 0.0001)
  assert.ok(Math.abs(hand.aim.x) < 0.0001)
})
test('turning and toggling add bounded sway, reset removes old motion', () => {
  const { hand, player } = exercise(c.walk, 60)
  player.yaw = 2
  hand.update(player, false, 2.1, 0.1)
  assert.ok(Math.abs(hand.aim.x) < 0.04)
  hand.reset()
  hand.update({ phase: 0, yaw: 0, pitch: 0 }, false, 0, 0.016)
  assert.equal(hand.raise, 0)
  assert.equal(hand.aim.x, 0)
})
