import * as T from 'three'
import { config as c } from './config.js'
const a = c.scare

export function attackCurve(t) {
  const lunge = T.MathUtils.smoothstep(t, 0, a.impact)
  const recoil = T.MathUtils.smoothstep(t, a.hold, a.duration)
  const kick =
    a.kick * Math.exp(-5 * Math.max(0, t - a.impact)) * lunge * (1 - recoil)
  return { amount: lunge * (1 - 0.84 * recoil), recoil, kick }
}

// Anchor the lens to the rig rather than moving the simulation through walls.
export function capture(scene, camera, pose) {
  const lamp = new T.PointLight(0xffdec1, 0, 1.7)
  scene.add(lamp)
  const shade = document.createElement('div')
  shade.style.cssText =
    'position:fixed;pointer-events:none;inset:0;background:radial-gradient(ellipse at center,transparent 15%,#28000091 63%,#030102 93%);z-index:3'
  shade.hidden = true
  document.body.append(shade)
  let age = 0
  const actor = { mode: 'CHASE', travel: 0 }
  return {
    reset() {
      age = 0
      shade.hidden = true
      lamp.intensity = 0
    },
    frame(run, dt) {
      const { player: p, monster: m } = run
      const { amount, kick } = attackCurve(age)
      const yaw = Math.atan2(p.x - m.x, p.z - m.z)
      const u = Math.sin(yaw),
        v = Math.cos(yaw)
      actor.x = m.x
      actor.z = m.z
      actor.yaw = yaw
      const head = pose(actor, run.elapsed + age, amount)
      const range = 0.72 - 0.37 * amount + 0.017 * Math.sin(age * 24) * amount
      camera.position.set(
        head.x + range * u,
        head.y - 0.055 - 0.058 * (1 - amount) + kick * 0.36,
        head.z + range * v,
      )
      camera.rotation.set(
        0.115 - 0.096 * amount + kick * Math.sin(age * a.jerk),
        yaw + kick * Math.cos(age * a.jerk),
        -0.095 * amount + kick * Math.sin(age * 49),
        'YXZ',
      )
      lamp.position.set(
        camera.position.x + 0.21 * v,
        camera.position.y + 0.16,
        camera.position.z - 0.21 * u,
      )
      lamp.intensity = 0.24 + 0.11 * (1 - amount)
      shade.hidden = false
      shade.style.opacity = 0.5 + 0.49 * amount
      const ended = age >= a.duration
      age = Math.min(a.duration, age + dt)
      return ended
    },
  }
}
