import { config as c } from './config.js'
import { walkable } from './level.js'
import { world, dist, route, barriers } from './navigation.js'
const m = c.stalker
const speeds = {
  PATROL: m.patrolSpeed,
  CHASE: m.chaseSpeed,
  SEARCH: m.searchSpeed,
  INVESTIGATE: m.investigateSpeed,
}
const position = (p) => ({ x: p.x, z: p.z })
export class Monster {
  constructor() {
    Object.assign(this, world(...m.patrol[0]), {
      yaw: 0,
      mode: 'PATROL',
      patrol: 1,
      path: [],
      time: 0,
      refresh: 0,
      travel: 0,
      seenEntry: null,
      caught: false,
      visible: false,
      source: 'waypoint',
      memory: 0,
    })
    this.plan(world(...m.patrol[1]))
  }
  range(s) {
    return s.on ? m.litRange : m.sightRange
  }
  sees(p, s) {
    const d = dist(this, p)
    return (
      !s.hidden &&
      d <= this.range(s) &&
      !barriers(this, p) &&
      (d <= m.nearSight ||
        (p.x - this.x) * Math.sin(this.yaw) +
          (p.z - this.z) * Math.cos(this.yaw) >=
          d * Math.cos(m.visionAngle / 2))
    )
  }
  plan(target) {
    this.goal = position(target)
    this.path = route(this, this.goal)
    this.refresh = m.repath
  }
  enter(mode, target, source) {
    this.mode = mode
    this.time = 0
    this.source = source
    this.plan(target)
  }
  interact(p, s) {
    const witness =
      !s.hidden && s.target(p)?.kind === 'locker' && this.sees(p, s)
    s.interact(p)
    this.seenEntry = witness ? s.hidden : null
    if (this.seenEntry) this.enter('CHASE', p, 'witnessed entry')
  }
  nextPatrol() {
    this.patrol = (this.patrol + 1) % m.patrol.length
    this.enter('PATROL', world(...m.patrol[this.patrol]), 'waypoint')
  }
  search() {
    this.enter('SEARCH', this.lastKnown || this.goal, 'last position')
    this.checksStarted = false
    this.checks = []
    const x = Math.round(this.goal.x / c.cell),
      z = Math.round(this.goal.z / c.cell)
    for (const [dx, dz] of [
      [1, 0],
      [0, 1],
      [-1, 0],
      [0, -1],
    ]) {
      for (let k = m.searchRadius; k > 0; k--) {
        const a = x + dx * k,
          b = z + dz * k
        if (!walkable(a, b)) continue
        const spot = world(a, b)
        if (route(this.goal, spot).length === 1) {
          this.checks.push(spot)
          break
        }
      }
    }
  }
  tick(dt, p, s, running) {
    if (this.caught) return
    this.time += dt
    this.refresh -= dt
    this.memory -= dt
    const d = dist(this, p),
      walls = barriers(this, p)
    this.visible = this.sees(p, s)
    const exposed = s.hidden && s.hidden === this.seenEntry
    const heard =
      !s.hidden && running && d <= m.hearing * m.wallDamping ** walls
    const beam = !s.hidden && s.on && !walls && d < m.lightNotice
    if (this.visible || exposed) {
      this.lastKnown = position(p)
      if (this.mode !== 'CHASE') this.enter('CHASE', p, 'line of sight')
      else if (this.refresh <= 0) this.plan(p)
      if (d <= m.catchRange && !walls) {
        this.caught = true
        return
      }
    } else if (this.mode === 'CHASE') {
      this.search()
    } else if (heard || beam) {
      this.lastKnown = position(p)
      this.memory = m.investigateMemory
      if (this.mode !== 'INVESTIGATE')
        this.enter('INVESTIGATE', p, heard ? 'footsteps' : 'flashlight')
      else if (this.refresh <= 0) this.plan(p)
    } else if (
      this.mode === 'INVESTIGATE' &&
      !this.path.length &&
      this.memory <= 0
    )
      this.search()
    else if (this.mode === 'SEARCH') {
      if (this.time >= m.searchTime && this.checksStarted) this.nextPatrol()
      else if (!this.path.length) {
        if (!this.checksStarted) {
          this.time = 0
          this.checksStarted = true
        }
        if (this.checks.length) this.plan(this.checks.shift())
        else this.yaw += dt * m.scanRate
      }
    } else if (this.mode === 'PATROL' && !this.path.length) this.nextPatrol()
    let budget = speeds[this.mode] * dt
    while (budget > 0 && this.path.length) {
      const goal = this.path[0],
        length = dist(this, goal)
      if (length < 1e-6) {
        this.path.shift()
        continue
      }
      const angle = Math.atan2(goal.x - this.x, goal.z - this.z)
      const diff = Math.atan2(
        Math.sin(angle - this.yaw),
        Math.cos(angle - this.yaw),
      )
      this.yaw += Math.sign(diff) * Math.min(Math.abs(diff), m.turnRate * dt)
      const step = Math.min(length, budget)
      this.x += ((goal.x - this.x) * step) / length
      this.z += ((goal.z - this.z) * step) / length
      budget -= step
      this.travel += step
      if (step >= length) this.path.shift()
    }
  }
}
