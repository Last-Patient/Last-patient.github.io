import test from 'node:test'
import assert from 'node:assert/strict'
import { config as c } from '../src/config.js'
import { Player, clear } from '../src/player.js'
import { tile, walkable } from '../src/level.js'
import { Inventory, sight } from '../src/interactables.js'
function approach(item) {
  return Object.assign(new Player(), {
    x: item.i * c.cell,
    z: item.j * c.cell,
    yaw: item.nz === 1 ? 0 : Math.PI,
  })
}
test('all random mounts have clear approaches and solid backing', () => {
  const spots = new Set()
  for (let i = 0; i < 125; i++) {
    const state = new Inventory(() => i / 125)
    const ids = new Set()
    for (const item of state.items) {
      const id = item.i + ',' + item.j
      assert.ok(!ids.has(id))
      ids.add(id)
      spots.add(id)
      assert.ok(walkable(item.i, item.j), id)
      assert.ok('#LE'.includes(tile(item.i, item.j - item.nz)), id)
      const p = approach(item)
      assert.equal(state.target(p), item)
      p.yaw += Math.PI
      assert.notEqual(state.target(p), item)
    }
    assert.equal(state.items.filter((i) => i.kind === 'key').length, 3)
    assert.equal(
      state.items.filter((i) => i.kind === 'battery').length,
      c.batteryCount,
    )
  }
  assert.equal(spots.size, 8 + 15 + 8 + 1 + 4)
})
test('each locker hides, disables light, and releases into clear floor', () => {
  const s = new Inventory()
  for (const item of s.items.filter((i) => i.kind === 'locker')) {
    const p = approach(item)
    s.toggle()
    s.interact(p)
    assert.equal(s.hidden, item)
    s.toggle()
    assert.ok(!s.on)
    s.interact(p)
    assert.ok(!s.hidden && clear(p.x, p.z))
  }
})
test('full batteries are preserved, drain stops when off and empty cells can be recharged', () => {
  const s = new Inventory(),
    item = s.items.find((i) => i.kind === 'battery'),
    p = approach(item)
  s.interact(p)
  assert.ok(!item.taken)
  s.toggle()
  s.step(4, p)
  s.toggle()
  s.step(30, p)
  assert.equal(s.charge, c.batterySeconds - 4)
  s.toggle()
  s.step(c.batterySeconds, p)
  s.toggle()
  assert.ok(!s.on && s.charge === 0)
  s.interact(p)
  assert.equal(s.charge, c.refillSeconds)
  assert.ok(item.taken)
  s.interact(p)
  assert.equal(s.charge, c.refillSeconds)
})
test('exit requires three unique keys, stays solid until open and never lets the player leave the map', () => {
  const s = new Inventory(),
    exit = s.items.find((i) => i.kind === 'exit'),
    p = approach(exit)
  for (const item of s.items.filter((i) => i.kind === 'key')) {
    s.interact(p)
    assert.ok(!s.unlocked)
    const q = approach(item)
    s.interact(q)
    s.interact(q)
  }
  assert.equal(s.keys, c.requiredKeys)
  s.interact(p)
  assert.ok(s.unlocked)
  s.step(c.doorTime / 2, p)
  assert.ok(!p.exitOpen)
  s.step(c.doorTime, p)
  p.move(0, 1, true, 2)
  assert.ok(p.z > 26.5 * c.cell && p.z < 27.5 * c.cell)
})
test('rays cross open doors but stop at medical room walls', () => {
  assert.equal(sight(14 * c.cell, 8 * c.cell, 14 * c.cell, 2 * c.cell), true)
  assert.equal(sight(13 * c.cell, 8 * c.cell, 13 * c.cell, 2 * c.cell), false)
})

test('shift records open and close, each counted once with no keys consumed', () => {
  const state = new Inventory()
  for (const item of state.items.filter((i) => i.kind === 'note')) {
    const p = approach(item)
    for (let j = 0; j < 2; j++) {
      state.interact(p)
      assert.equal(state.reading, item)
      state.interact(p)
      assert.equal(state.reading, null)
    }
  }
  assert.equal(state.read.size, 4)
  assert.equal(state.keys, 0)
})
