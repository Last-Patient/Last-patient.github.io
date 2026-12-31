import test from 'node:test'
import assert from 'node:assert/strict'
import { Run } from '../src/run.js'
import { config as c } from '../src/config.js'

// Fix only the random draw. All movement, pursuit, pickups and door checks
// run against the production simulation. No position or inventory overrides.
test('a full shift can be escaped with the creature active', () => {
  const game = new Run(() => 0),
    p = game.player,
    s = game.inventory,
    keys = new Set()
  game.resume()
  function advance(duration) {
    for (; duration > 1e-6; duration -= 0.05)
      game.step(Math.min(0.05, duration), keys)
  }
  function walk(i, j) {
    const dx = i * c.cell - p.x,
      dz = j * c.cell - p.z
    p.yaw = Math.atan2(-dx, -dz)
    keys.add('KeyW')
    advance(Math.hypot(dx, dz) / c.walk)
    keys.clear()
  }
  // Wait for the patrol to move past the western wing.
  advance(34)
  walk(14, 18)
  walk(8, 18)
  walk(8, 8)
  for (const i of [4, 14, 24]) {
    walk(i, 8)
    walk(i, 1.15)
    assert.equal(s.target(p)?.kind, 'key')
    game.monster.interact(p, s)
    walk(i, 8)
  }
  assert.equal(s.keys, 3)
  walk(20, 8)
  walk(20, 18)
  walk(14, 18)
  walk(14, 26)
  game.monster.interact(p, s)
  advance(c.doorTime + 0.02)
  walk(14, 27)
  assert.equal(game.mode, 'escaped')
  assert.equal(game.monster.caught, false)
})
