import { heldLight } from './hand.js'
import { capture } from './capture.js'
import { Sound } from './audio.js'
import { atmosphere } from './atmosphere.js'
import { Run } from './run.js'
import { screens } from './screens.js'
import { titleScene } from './title.js'
import { creature } from './creature.js'
import { debugView } from './debug.js'

import { equipment } from './equipment.js'
import { hud } from './ui.js'
import * as THREE from 'three'
import { config as c } from './config.js'

import { buildHospital } from './hospital.js'

const canvas = document.querySelector('canvas')
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true })
renderer.shadowMap.enabled = true
renderer.shadowMap.type = THREE.PCFShadowMap
const scene = new THREE.Scene(),
  camera = new THREE.PerspectiveCamera(c.fov, 1, c.near, c.far)
const lights = buildHospital(scene),
  pose = creature(scene),
  debug = debugView(),
  updateHud = hud()
const hand = heldLight()
const scare = capture(scene, camera, pose)
let revealed = false
const title = titleScene(scene, camera, pose, lights)
const keys = new Set(),
  menu = screens(action)
const sound = new Sound()
const effects = atmosphere(scene, camera)
const toggle = document.getElementById('sound')
function toggleSound() {
  sound.mute()
  toggle.setAttribute('aria-pressed', String(!sound.muted))
  toggle.textContent = sound.muted ? 'Sound off [M]' : 'Sound on [M]'
  if (run?.mode === 'playing')
    run.inventory.say(sound.muted ? 'Sound off' : 'Sound on')
}
toggle.onclick = toggleSound
let scale = 1,
  sample = 0,
  frames = 0
let run = null,
  gear = null,
  updateEquipment = null,
  pending = null,
  menuTime = 0
function resize() {
  camera.aspect = innerWidth / innerHeight
  camera.updateProjectionMatrix()
  renderer.setPixelRatio(
    scale *
      Math.min(
        devicePixelRatio,
        c.maxPixelRatio,
        Math.sqrt(c.pixelBudget / (innerWidth * innerHeight)),
      ),
  )
  renderer.setSize(innerWidth, innerHeight)
}
resize()
window.addEventListener('resize', resize)
const active = () => document.pointerLockElement === canvas
// Dispose only resources owned by this run. Ward geometry and character rig are shared.
function clearRun() {
  sound.stop()
  scare.reset()
  hand.state.reset()
  revealed = false
  keys.clear()
  debug.reset()
  if (gear) {
    scene.remove(gear)
    const resources = new Set()
    gear.traverse((node) => {
      if (node.geometry) resources.add(node.geometry)
      if (node.material) {
        resources.add(node.material)
        if (node.material.map) resources.add(node.material.map)
      }
      if (node.shadow) resources.add(node.shadow)
    })
    for (const entry of resources) entry.dispose()
  }
  run = gear = updateEquipment = null
}
function action(type) {
  if (pending) return
  if (type === 'menu') {
    clearRun()
    menuTime = 0
    menu.show('menu')
    return
  }
  if (type === 'paused') {
    menu.show(type, run)
    return
  }
  // Commit the transition only after pointer lock succeeds.
  sound.unlock()
  pending = type
  try {
    canvas.requestPointerLock()?.catch(failed)
  } catch {
    failed()
  }
}
function failed() {
  if (!pending) return
  pending = null
  menu.error()
}
function pause() {
  keys.clear()
  if (run?.mode === 'playing') {
    sound.stop()
    run.pause()
    debug.reset()
    menu.show('paused', run)
  }
  if (active()) document.exitPointerLock()
}
document.addEventListener('pointerlockerror', failed)
document.addEventListener('pointerlockchange', () => {
  keys.clear()
  if (!active()) {
    pause()
    return
  }
  if (!pending) {
    document.exitPointerLock()
    return
  }
  if (pending === 'start') {
    clearRun()
    run = new Run()
    gear = new THREE.Group()
    scene.add(gear)
    updateEquipment = equipment(gear, camera, run.inventory)
  }
  pending = null
  title.hide()
  run.resume()
  sound.begin(run)
  sample = frames = 0
  menu.show('playing', run)
  last = performance.now()
})
document.addEventListener('mousemove', (e) => {
  if (
    active() &&
    run?.mode === 'playing' &&
    !run.inventory.hidden &&
    !run.inventory.reading
  )
    run.player.look(e.movementX, e.movementY)
})
window.addEventListener('keydown', (e) => {
  if (e.code === 'KeyM' && !e.repeat && !e.ctrlKey && !e.metaKey) {
    toggleSound()
    return
  }
  if (e.code === 'Escape') {
    if (active()) pause()
    else menu.back()
    return
  }
  if (!active() || run?.mode !== 'playing') return
  keys.add(e.code)
  if (e.repeat) return
  if (e.code === 'KeyV') debug.toggle()
  if (run.inventory.reading && e.code !== 'KeyE') return
  if (e.code === 'KeyF') run.inventory.toggle()
  if (e.code === 'KeyE') {
    const s = run.inventory,
      item = s.target(run.player)
    const kind = s.reading ? 'note' : item?.kind
    run.monster.interact(run.player, s)
    if (kind) sound.interact(kind)
  }
})
window.addEventListener('keyup', (e) => keys.delete(e.code))
window.addEventListener('blur', pause)
window.addEventListener('pagehide', () => sound.stop())
document.addEventListener('visibilitychange', () => {
  if (document.hidden) pause()
})
let last = performance.now()
function frame(now) {
  const dt = Math.max(0, Math.min(c.maxFrame, (now - last) / 1000))
  last = now
  if (dt > 0 && (!run || run.mode === 'playing')) {
    sample += dt
    frames++
    const v = c.visuals
    if (sample >= v.sampleTime) {
      const mean = sample / frames
      const next =
        mean > v.slowFrame
          ? Math.max(v.minimumScale, scale - 0.1)
          : mean < v.fastFrame
            ? Math.min(1, scale + 0.05)
            : scale
      if (scale !== next) {
        scale = next
        resize()
      }
      sample = frames = 0
    }
  }
  if (!run) {
    menuTime += dt
    title.draw(menuTime)
    menu.tick(menuTime)
  } else {
    const { player, monster, inventory: s } = run
    if (active() && run.mode === 'playing') {
      run.step(dt, keys)
      sound.update(run)
      if (run.mode !== 'playing') {
        keys.clear()
        debug.reset()
        sound.finish(run.mode)
        if (run.mode === 'caught') {
          s.on = false
          document.getElementById('overlay').hidden = true
          document.getElementById('mask').hidden = true
        } else menu.show(run.mode, run)
        document.exitPointerLock()
      }
    }
    if (run.mode === 'caught') {
      if (scare.frame(run, dt) && !revealed) {
        revealed = true
        menu.show('caught', run)
      }
    } else {
      pose(monster, run.elapsed)
      camera.position.set(player.x, c.eye + player.bob, player.z)
      camera.rotation.set(player.pitch, player.yaw, 0, 'YXZ')
      if (s.hidden) camera.position.z = s.hidden.z + s.hidden.nz * 0.12
    }
    if (run.mode === 'playing') hand.state.update(player, s.on, run.elapsed, dt)
    updateEquipment(hand.state)
    if (run.mode === 'playing') {
      updateHud(s, player)
      debug.draw(now / 1000, monster, player, s)
    } else menu.tick(run.elapsed)
    lights(run.elapsed, player, s.open)
  }
  effects(run)
  renderer.render(scene, camera)
  if (
    run?.mode === 'playing' &&
    !run.inventory.hidden &&
    !run.inventory.reading
  )
    hand.draw(renderer, camera.aspect)
  requestAnimationFrame(frame)
}
action('menu')
requestAnimationFrame(frame)
