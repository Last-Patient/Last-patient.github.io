import { records } from './records.js'
import { config as c } from './config.js'
import { cellsOf, rooms, tile } from './level.js'

// Mounts sit on the wall bordering a clear approach cell, facing into the room.
export const keyMounts = [
  [1, 4, 1, 1],
  [2, 14, 1, 1],
  [3, 24, 1, 1],
  [4, 2, 11, 1],
  [5, 14, 11, 1],
  [6, 26, 11, 1],
  [7, 4, 26, -1],
  [8, 24, 26, -1],
]
export const batteryMounts = [
  [7, 1, 1],
  [11, 1, 1],
  [20, 1, 1],
  [4, 11, 1],
  [12, 11, 1],
  [24, 11, 1],
  [7, 26, -1],
  [21, 26, -1],
  [2, 7, 1],
  [18, 7, 1],
  [26, 7, 1],
  [6, 19, -1],
  [22, 19, -1],
]
function draw(list, count, random) {
  const options = list.slice()
  return Array.from(
    { length: count },
    () => options.splice(Math.floor(random() * options.length), 1)[0],
  )
}
export function mount(kind, i, j, nz) {
  return {
    kind,
    i,
    j,
    nz,
    x: i * c.cell,
    z: (j - nz * 0.5) * c.cell + nz * 0.1,
    taken: false,
  }
}
// Test each crossed grid boundary. The endpoint may be on the face of a solid tile.
export function sight(x, z, X, Z) {
  const dx = (X - x) / c.cell,
    dz = (Z - z) / c.cell
  let i = Math.round(x / c.cell),
    j = Math.round(z / c.cell)
  const sx = Math.sign(dx),
    sz = Math.sign(dz)
  let a = dx ? (i + 0.5 * sx - x / c.cell) / dx : Infinity,
    b = dz ? (j + 0.5 * sz - z / c.cell) / dz : Infinity
  const blocked = (u, v) => '#LE'.includes(tile(u, v))
  while (Math.min(a, b) < 1 - 1e-6) {
    const crossX = a <= b,
      crossZ = b <= a
    if (crossX) {
      i += sx
      a += Math.abs(1 / dx)
      if (blocked(i, j)) return false
    }
    if (crossZ) {
      j += sz
      b += Math.abs(1 / dz)
      if (blocked(i, j)) return false
    }
  }
  return true
}
export class Inventory {
  constructor(random = Math.random) {
    this.charge = c.batterySeconds
    this.on = false
    this.hidden = null
    this.reading = null
    this.read = new Set()
    this.keys = 0
    this.unlocked = false
    this.open = 0
    this.message = ''
    this.timer = 0
    this.items = draw(keyMounts, c.requiredKeys, random).map(
      ([number, ...spot]) => ({
        ...mount('key', ...spot),
        number,
        room: rooms.find((r) => Number(r[4]) === number)[5],
      }),
    )
    const packs = [
      random() < 0.5 ? [15, 26, -1] : [16, 26, -1],
      ...draw(batteryMounts, c.batteryCount - 1, random),
    ]
    this.items.push(...packs.map((args) => mount('battery', ...args)))
    for (const { x, z } of cellsOf('L')) {
      const nz = z === 5 || z === 15 ? -1 : 1
      this.items.push({
        ...mount('locker', x, z + nz, nz),
        z: z * c.cell + nz * (c.cell / 2 + 0.01),
      })
    }
    records.forEach(([x, z, nz, time, title, text, author], index) =>
      this.items.push({
        ...mount('note', x, z, nz),
        time,
        title,
        text,
        author,
        index,
      }),
    )
    const exit = cellsOf('E')[0]
    this.items.push(mount('exit', exit.x, exit.z - 1, -1))
  }
  say(text) {
    this.message = text
    this.timer = c.messageTime
  }
  toggle() {
    if (this.hidden || this.reading) return
    if (this.charge <= 0) {
      this.say('Battery empty · Find a power cell')
      return
    }
    this.on = !this.on
  }
  step(dt, p) {
    this.timer = Math.max(0, this.timer - dt)
    if (this.on) {
      this.charge = Math.max(0, this.charge - dt)
      if (!this.charge) {
        this.on = false
        this.say('Battery empty · Find a power cell')
      }
    }
    if (this.unlocked) {
      this.open = Math.min(1, this.open + dt / c.doorTime)
      p.exitOpen = this.open === 1
    }
  }
  target(p) {
    if (this.hidden) return this.hidden
    let result = null,
      best = Infinity
    for (const item of this.items) {
      if (item.taken) continue
      const dx = item.x - p.x,
        dz = item.z - p.z,
        d = Math.hypot(dx, dz)
      if (d > c.reach || dz * item.nz >= 0) continue
      const alignment = (-dx * Math.sin(p.yaw) - dz * Math.cos(p.yaw)) / d
      if (
        alignment < c.aimCos ||
        Math.abs(p.pitch) > c.interactionPitch ||
        !sight(p.x, p.z, item.x, item.z)
      )
        continue
      const cost = d * (2 - alignment)
      if (cost < best) {
        result = item
        best = cost
      }
    }
    return result
  }
  interact(p) {
    if (this.reading) {
      this.reading = null
      return
    }
    const item = this.target(p)
    if (!item) return
    this.timer = 0
    if (item.kind === 'note') {
      this.read.add(item.index)
      this.reading = item
      return
    }
    if (item.kind === 'locker') {
      if (this.hidden) {
        this.hidden = null
        return
      }
      this.hidden = item
      this.on = false
      p.x = item.i * c.cell
      p.z = item.j * c.cell
      p.yaw = item.nz < 0 ? 0 : Math.PI
      p.pitch = p.bob = 0
      return
    }
    if (item.kind === 'exit') {
      if (this.keys < c.requiredKeys) {
        this.say('Locked · Find all ' + c.requiredKeys + ' keys')
        return
      }
      this.unlocked = true
      this.say('Exit unlocked')
    } else if (item.kind === 'key') {
      this.keys++
      this.say(
        this.keys === c.requiredKeys
          ? 'All keys found · Return to reception'
          : item.room + ' · Key collected',
      )
    } else {
      if (this.charge >= c.batterySeconds) {
        this.say('Battery full')
        return
      }
      this.charge = Math.min(c.batterySeconds, this.charge + c.refillSeconds)
      this.say('Flashlight recharged')
    }
    item.taken = true
  }
}
