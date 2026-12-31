import { config as c } from './config.js'
// Cell centers are integer multiples of cell size. D = open doorway, P = start.
// # wall, E exit, B/C bed head/foot, W waiting seats, T table, L locker.
export const grid = Object.freeze([
  '#############################',
  '#........#.........#........#',
  '#.B...B..#..T...T..#..B...B.#',
  '#.C...C..#.........#..C...C.#',
  '#........#.........#........#',
  '#L.......#L........#..WW...L#',
  '####D#########D#########D####',
  '#...........................#',
  '#...........................#',
  '#...........................#',
  '#######...#########...#######',
  '#....L#...#......T#...#.....#',
  '#..T..#...#.......#...#..T..#',
  '#.....D...D...TT..D...D.....#',
  '#..B..#...#.......#...#..B..#',
  '#..C..#...#L......#...#L.C..#',
  '#######...#########...#######',
  '#...........................#',
  '#...........................#',
  '#...........................#',
  '####D########...########D####',
  '#L.......#.........#.......L#',
  '#........#.TT....W.#........#',
  '#........#..T....W.#........#',
  '#..B..B..#..T....W.#..B..B..#',
  '#..C..C..#....P..W.#..C..C..#',
  '#........#.WW......#........#',
  '##############E##############',
])
export const tile = (x, z) => grid[z]?.[x] ?? '#'
export const walkable = (x, z) => '.PD'.includes(tile(x, z))
export function cellsOf(symbol) {
  const result = []
  grid.forEach((row, z) =>
    [...row].forEach((t, x) => {
      if (t === symbol) result.push({ x, z })
    }),
  )
  return result
}
export const start = cellsOf('P')[0]
export const worldStart = { x: start.x * c.cell, z: start.z * c.cell }
export const rooms = [
  [4, 6, 0, 1, '01', 'WARD A'],
  [14, 6, 0, 1, '02', 'PHARMACY'],
  [24, 6, 0, 1, '03', 'WARD B'],
  [6, 13, 1, 0, '04', 'TRIAGE'],
  [10, 13, -1, 0, '05', 'RECORDS'],
  [18, 13, 1, 0, '05', 'RECORDS'],
  [22, 13, -1, 0, '06', 'SURGERY'],
  [4, 20, 0, -1, '07', 'RECOVERY'],
  [24, 20, 0, -1, '08', 'ISOLATION'],
]
