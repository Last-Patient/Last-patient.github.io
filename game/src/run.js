import { Player } from './player.js'
import { Inventory } from './interactables.js'
import { Monster } from './monster.js'
import { config as c } from './config.js'
import { tile } from './level.js'

// Replace the entire simulation on restart. The static scene stays resident.
export class Run {
  constructor(random = Math.random) {
    this.player = new Player()
    this.inventory = new Inventory(random)
    this.monster = new Monster()
    this.elapsed = 0
    this.mode = 'paused'
  }
  resume() {
    if (this.mode === 'paused') this.mode = 'playing'
  }
  pause() {
    if (this.mode === 'playing') this.mode = 'paused'
  }
  step(dt, keys) {
    const { player: p, inventory: s, monster: m } = this
    if (this.mode !== 'playing' || s.reading) return
    this.elapsed += dt
    const x = p.x,
      z = p.z
    s.step(dt, p)
    const sprint = keys.has('ShiftLeft') || keys.has('ShiftRight')
    if (!s.hidden)
      p.move(
        keys.has('KeyD') - keys.has('KeyA'),
        keys.has('KeyW') - keys.has('KeyS'),
        sprint,
        dt,
      )
    if (
      p.exitOpen &&
      tile(Math.round(p.x / c.cell), Math.round(p.z / c.cell)) === 'E'
    ) {
      p.pitch = 0
      p.yaw = Math.PI
      this.mode = 'escaped'
      return
    }
    m.tick(dt, p, s, sprint && Math.hypot(p.x - x, p.z - z) > 0)
    if (m.caught) {
      this.mode = 'caught'
      s.hidden = null
      p.yaw = Math.atan2(p.x - m.x, p.z - m.z)
      p.pitch = 0.06
    }
  }
}
