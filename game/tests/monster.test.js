import test from 'node:test'
import assert from 'node:assert/strict'
import { Monster } from '../src/monster.js'
import { config as c } from '../src/config.js'
import { Inventory } from '../src/interactables.js'
import { clear } from '../src/player.js'
import { walkable, grid } from '../src/level.js'
import {
  world,
  path,
  route,
  barriers,
  clearRun,
  dist,
} from '../src/navigation.js'
const dt = 1 / 60
function at(x, z, yaw = 0) {
  return Object.assign(new Monster(), world(x, z), { yaw })
}
test('A* finds a clear route to every accessible tile, with no corner cuts', () => {
  const start = world(14, 25)
  for (const [j, row] of grid.entries())
    for (let i = 0; i < row.length; i++) {
      if (!walkable(i, j)) continue
      const target = world(i, j)
      let last = start
      const nodes = route(start, target)
      assert.deepEqual(nodes.at(-1), target)
      for (const p of nodes) {
        assert.ok(clearRun(last, p))
        last = p
      }
    }
  assert.equal(path(world(8, 8), world(20, 8)).length, 13)
  assert.deepEqual(path(start, world(14, 16)), [])
})
test('block sight and attenuate running through a wall, sense a clear footstep behind', () => {
  const m = at(13, 8, Math.PI),
    s = new Inventory()
  const p = world(13, 5)
  assert.ok(barriers(m, p) > 0)
  s.on = true
  m.tick(dt, p, s, true)
  assert.equal(m.mode, 'PATROL')
  s.on = false
  m.tick(dt, world(18, 8), s, true)
  assert.equal(m.mode, 'INVESTIGATE')
})
test('active light extends vision and attracts attention beyond the vision cone', () => {
  const m = at(8, 8, Math.PI / 2),
    s = new Inventory(),
    p = world(17, 8)
  assert.ok(!m.sees(p, s))
  s.on = true
  assert.ok(m.sees(p, s))
  m.yaw = -Math.PI / 2
  m.tick(dt, p, s, false)
  assert.equal(m.mode, 'INVESTIGATE')
  m.yaw = Math.PI / 2
  m.tick(dt, p, s, false)
  assert.equal(m.mode, 'CHASE')
})
test('loss of contact searches the last sighting then resumes patrol', () => {
  const m = at(8, 8, Math.PI / 2),
    s = new Inventory()
  m.tick(dt, world(13, 8), s, false)
  assert.equal(m.mode, 'CHASE')
  m.tick(dt, world(14, 25), s, false)
  assert.equal(m.mode, 'SEARCH')
  assert.deepEqual(m.goal, world(13, 8))
  for (let i = 0; i < (c.stalker.searchTime + 4) / dt; i++)
    m.tick(dt, world(14, 25), s, false)
  assert.equal(m.mode, 'PATROL')
})
test('an unseen locker is safe, witnessed entry is pursued to capture', () => {
  for (const witnessed of [false, true]) {
    const s = new Inventory(),
      m = at(1, 1, witnessed ? 0 : Math.PI)
    const p = { ...world(1, 4), pitch: 0, yaw: Math.PI }
    m.interact(p, s)
    assert.ok(s.hidden)
    for (let i = 0; i < 180; i++) m.tick(dt, p, s, false)
    assert.equal(m.caught, witnessed)
  }
})
test('patrol covers the whole loop without clipping and the creature can be outrun', () => {
  assert.ok(c.walk < c.stalker.chaseSpeed && c.stalker.chaseSpeed < c.run)
  const m = new Monster(),
    s = new Inventory(),
    visited = new Set()
  s.hidden = {}
  for (let i = 0; i < 6000; i++) {
    const prev = { x: m.x, z: m.z }
    m.tick(1 / 30, world(14, 25), s, false)
    assert.ok(clear(m.x, m.z))
    assert.ok(dist(prev, m) <= c.stalker.patrolSpeed / 30 + 0.00001)
    visited.add(m.patrol)
  }
  assert.equal(visited.size, c.stalker.patrol.length)
})
