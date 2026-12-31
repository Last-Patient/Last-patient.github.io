import test from 'node:test'
import assert from 'node:assert/strict'
import { Run } from '../src/run.js'
import { config as c } from '../src/config.js'
import { worldStart } from '../src/level.js'

const controls = new Set(['KeyW'])
test('pause freezes the whole simulation and resume retains the same run', () => {
  const game = new Run()
  game.resume()
  game.inventory.toggle()
  game.step(0.1, controls)
  game.pause()
  const frozen = JSON.stringify(game)
  for (let i = 0; i < 100; i++) game.step(0.1, controls)
  assert.equal(JSON.stringify(game), frozen)
  game.resume()
  game.step(0.1, controls)
  assert.equal(game.elapsed, 0.2)
  assert.ok(game.inventory.charge < c.batterySeconds)
})
test('only the open exit threshold ends a run in victory', () => {
  const game = new Run()
  const { inventory: s, player: p } = game
  game.resume()
  p.z = 26 * c.cell
  p.yaw = Math.PI
  s.interact(p)
  for (let i = 0; i < 10; i++) game.step(0.05, controls)
  assert.equal(game.mode, 'playing')
  s.keys = c.requiredKeys
  s.interact(p)
  for (let i = 0; i < 40; i++) game.step(0.05, controls)
  assert.equal(game.mode, 'escaped')
  game.pause()
  game.resume()
  assert.equal(game.mode, 'escaped')
})
test('capture is terminal and a fresh run owns all mutable state', () => {
  const game = new Run()
  game.resume()
  game.inventory.read.add(1)
  game.inventory.keys = 2
  game.inventory.items[0].taken = true
  game.inventory.toggle()
  game.monster.x = game.player.x
  game.monster.z = game.player.z - 0.69
  game.step(0.02, controls)
  assert.equal(game.mode, 'caught')
  game.resume()
  assert.equal(game.mode, 'caught')
  const fresh = new Run()
  assert.equal(fresh.elapsed, 0)
  assert.equal(fresh.inventory.keys, 0)
  assert.equal(fresh.inventory.read.size, 0)
  assert.equal(fresh.inventory.on, false)
  assert.equal(fresh.inventory.charge, c.batterySeconds)
  assert.ok(fresh.inventory.items.every((o) => !o.taken))
  assert.equal(fresh.player.z, worldStart.z)
  assert.equal(fresh.monster.mode, 'PATROL')
  assert.ok(!fresh.monster.caught)
})
