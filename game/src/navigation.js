import { config as c } from './config.js'
import { grid, walkable, tile } from './level.js'
const width = grid[0].length,
  count = width * grid.length
const id = (p) => Math.round(p.z / c.cell) * width + Math.round(p.x / c.cell)
export const world = (i, j) => ({ x: i * c.cell, z: j * c.cell })
export const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z)
const offset = [
  [1, 0],
  [0, 1],
  [-1, 0],
  [0, -1],
]
// Manhattan A* with four-way edges. Include the start center so replanning
// halfway through a turn always has a safe first waypoint.
export function path(from, to) {
  const start = id(from),
    goal = id(to)
  const tx = goal % width,
    tz = Math.floor(goal / width)
  if (!walkable(tx, tz)) return []
  const parent = new Int32Array(count).fill(-1)
  const score = new Float32Array(count).fill(Infinity)
  const open = [start]
  score[start] = 0
  function f(i) {
    return (
      score[i] +
      Math.abs((i % width) - tx) +
      Math.abs(Math.floor(i / width) - tz)
    )
  }
  while (open.length) {
    let best = 0
    for (let i = 1; i < open.length; i++)
      if (f(open[i]) < f(open[best])) best = i
    const here = open.splice(best, 1)[0]
    if (here === goal) {
      const route = []
      for (let n = here; n !== -1; n = parent[n])
        route.push(world(n % width, Math.floor(n / width)))
      return route.reverse()
    }
    const x = here % width,
      z = Math.floor(here / width)
    for (const [dx, dz] of offset) {
      const n = here + dx + dz * width
      if (!walkable(x + dx, z + dz) || score[n] <= score[here] + 1) continue
      if (score[n] === Infinity) open.push(n)
      parent[n] = here
      score[n] = score[here] + 1
    }
  }
  return []
}
// Slab intersection with the solid cells along a segment. Inflating obstacles
// by the body radius avoids diagonal corner cutting when simplifying a path.
export function clearRun(a, b) {
  const h = c.cell / 2 + c.radius
  const dx = b.x - a.x,
    dz = b.z - a.z
  for (
    let i = Math.ceil((Math.min(a.x, b.x) - h) / c.cell);
    i <= Math.floor((Math.max(a.x, b.x) + h) / c.cell);
    i++
  )
    for (
      let j = Math.ceil((Math.min(a.z, b.z) - h) / c.cell);
      j <= Math.floor((Math.max(a.z, b.z) + h) / c.cell);
      j++
    ) {
      if (walkable(i, j)) continue
      const x = i * c.cell - a.x,
        z = j * c.cell - a.z
      const x0 = dx ? (x - h) / dx : -Infinity,
        x1 = dx ? (x + h) / dx : Infinity
      const z0 = dz ? (z - h) / dz : -Infinity,
        z1 = dz ? (z + h) / dz : Infinity
      if (
        Math.max(0, Math.min(x0, x1), Math.min(z0, z1)) <=
        Math.min(1, Math.max(x0, x1), Math.max(z0, z1))
      )
        return false
    }
  return true
}
export function route(from, to) {
  if (clearRun(from, to)) return [{ x: to.x, z: to.z }]
  const points = path(from, to)
  if (!points.length) return []
  const result = []
  let anchor = from
  for (let i = 1; i < points.length; i++) {
    if (!clearRun(anchor, points[i])) {
      anchor = points[i - 1]
      result.push(anchor)
    }
  }
  const last = points[points.length - 1]
  if (!clearRun(anchor, to)) result.push(last)
  if (clearRun(result.at(-1) || anchor, to)) result.push({ x: to.x, z: to.z })
  return result
}
// Both the AI and the debug view trace the same wall and locker boundaries.
export function barriers(a, b) {
  const sx = Math.sign(b.x - a.x),
    sz = Math.sign(b.z - a.z)
  const dx = (b.x - a.x) / c.cell,
    dz = (b.z - a.z) / c.cell
  let i = Math.round(a.x / c.cell),
    j = Math.round(a.z / c.cell)
  let tx = dx ? (i + sx * 0.5 - a.x / c.cell) / dx : Infinity,
    tz = dz ? (j + sz * 0.5 - a.z / c.cell) / dz : Infinity
  let n = 0
  const solid = (x, z) => '#LE'.includes(tile(x, z))
  while (Math.min(tx, tz) < 1) {
    const X = tx <= tz,
      Z = tz <= tx
    if (X && Z && (solid(i + sx, j) || solid(i, j + sz))) n++
    if (X) {
      i += sx
      tx += Math.abs(1 / dx)
    }
    if (Z) {
      j += sz
      tz += Math.abs(1 / dz)
    }
    if (solid(i, j)) n++
  }
  return n
}
