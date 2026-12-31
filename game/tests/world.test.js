import test from 'node:test'
import assert from 'node:assert/strict'
import { config as c } from '../src/config.js'
import { grid, tile, walkable, cellsOf, start, rooms } from '../src/level.js'
import { Player, clear } from '../src/player.js'
test('one connected floor with eight rooms and a sealed perimeter', () => {
  const queue = [start],
    seen = new Set()
  for (const { x, z } of queue) {
    const id = x + ',' + z
    if (seen.has(id)) continue
    seen.add(id)
    for (const [i, j] of [
      [x + 1, z],
      [x - 1, z],
      [x, z + 1],
      [x, z - 1],
    ])
      if (walkable(i, j)) queue.push({ x: i, z: j })
  }
  assert.equal(
    seen.size,
    [...grid.join('')].filter((t) => '.PD'.includes(t)).length,
  )
  assert.equal(new Set(rooms.map((r) => r[4])).size, 8)
  assert.equal(cellsOf('E').length, 1)
  assert.ok(cellsOf('L').length >= 5)
  for (const row of grid) assert.equal(row.length, grid[0].length)
  for (let x = 0; x < grid[0].length; x++)
    assert.ok(!walkable(x, 0) && !walkable(x, grid.length - 1))
  grid.forEach((row, j) =>
    assert.ok(!walkable(0, j) && !walkable(row.length - 1, j)),
  )
})
function traverse(p, x, z) {
  const dx = x * c.cell - p.x,
    dz = z * c.cell - p.z
  p.move(Math.sign(dx), -Math.sign(dz), true, Math.hypot(dx, dz) / c.run)
  assert.ok(Math.hypot(x * c.cell - p.x, z * c.cell - p.z) < 1e-6)
  p.x = x * c.cell
  p.z = z * c.cell
}
test('walk the corridor loop from reception and back', () => {
  const p = new Player()
  for (const [x, z] of [
    [14, 18],
    [8, 18],
    [8, 8],
    [20, 8],
    [20, 18],
    [14, 18],
    [14, 25],
  ])
    traverse(p, x, z)
})
test('cross every doorway in both directions', () => {
  for (const [x, z, nx, nz] of rooms) {
    assert.equal(tile(x, z), 'D')
    const p = new Player()
    p.x = (x + nx) * c.cell
    p.z = (z + nz) * c.cell
    traverse(p, x - nx, z - nz)
    traverse(p, x + nx, z + nz)
  }
})
test('sprinting cannot cross walls, exit or furniture and slides along walls', () => {
  const p = new Player()
  p.move(0, -1, true, 10)
  assert.ok(p.z < 26.5 * c.cell - c.radius && p.z > 26 * c.cell)
  p.move(1, -1, true, 0.25)
  assert.ok(p.x > 14 * c.cell + 0.7 && clear(p.x, p.z))
  p.move(0, 1, true, 10)
  assert.ok(p.z > 16.5 * c.cell)
  for (const t of 'LBTWCE#')
    for (const { x, z } of cellsOf(t)) assert.ok(!clear(x * c.cell, z * c.cell))
})
test('diagonal speed, frame independence, pitch and yaw', () => {
  for (const fps of [24, 60, 144]) {
    const p = new Player()
    for (let i = 0; i < fps; i++) p.move(1, 1, false, 1 / fps)
    assert.ok(
      Math.abs(Math.hypot(p.x - 14 * c.cell, p.z - 25 * c.cell) - c.walk) <
        1e-6,
    )
    p.look(100, 1e6)
    assert.equal(p.pitch, -c.pitchLimit)
    assert.ok(p.yaw < 0)
  }
})
