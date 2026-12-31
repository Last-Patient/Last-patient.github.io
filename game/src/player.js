import { config as c } from './config.js'
import { worldStart, walkable, tile } from './level.js'

// Axis-separated swept steps let a blocked component slide along the wall.
export function clear(x, z, exitOpen = false) {
  const half = c.cell / 2
  for (
    let i = Math.round((x - c.radius) / c.cell);
    i <= Math.round((x + c.radius) / c.cell);
    i++
  )
    for (
      let j = Math.round((z - c.radius) / c.cell);
      j <= Math.round((z + c.radius) / c.cell);
      j++
    ) {
      if (walkable(i, j) || (exitOpen && tile(i, j) === 'E')) continue
      const dx = Math.max(0, Math.abs(x - i * c.cell) - half),
        dz = Math.max(0, Math.abs(z - j * c.cell) - half)
      if (dx * dx + dz * dz < c.radius * c.radius) return false
    }
  return true
}
export class Player {
  constructor() {
    Object.assign(this, worldStart, { yaw: 0, pitch: 0, phase: 0, bob: 0 })
  }
  look(dx, dy) {
    this.yaw -= dx * c.sensitivity
    this.pitch = Math.max(
      -c.pitchLimit,
      Math.min(c.pitchLimit, this.pitch - dy * c.sensitivity),
    )
  }
  move(side, forward, running, dt) {
    const speed = running ? c.run : c.walk
    const scale = (speed * dt) / Math.max(1, Math.hypot(side, forward))
    const cos = Math.cos(this.yaw),
      sin = Math.sin(this.yaw)
    const dx = (side * cos - forward * sin) * scale,
      dz = (-side * sin - forward * cos) * scale
    const n = Math.max(1, Math.ceil(Math.hypot(dx, dz) / c.stepSize))
    const x = this.x,
      z = this.z
    for (let i = 0; i < n; i++) {
      if (clear(this.x + dx / n, this.z, this.exitOpen)) this.x += dx / n
      if (clear(this.x, this.z + dz / n, this.exitOpen)) this.z += dz / n
    }
    const travel = Math.hypot(this.x - x, this.z - z)
    this.running = running && travel > 0
    this.phase += (travel * 2 * Math.PI) / c.stride
    const target = travel ? (Math.sin(this.phase) * c.bob * speed) / c.walk : 0
    this.bob += (target - this.bob) * (1 - Math.exp(-c.settleRate * dt))
  }
}
