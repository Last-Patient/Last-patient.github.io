import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { surface, randomStream } from './surfaces.js'
import { config as c } from './config.js'

const a = c.hand
export function motion() {
  let phase = 0,
    yaw = 0,
    pitch = 0,
    weight = 0,
    turn = 0,
    tilt = 0,
    raised = 0,
    click = 0,
    on = false
  const offset = new T.Vector3(),
    aim = new T.Vector3()
  return {
    offset,
    aim,
    reset() {
      phase = yaw = pitch = weight = turn = tilt = raised = click = 0
      on = false
    },
    update(player, light, time, dt) {
      const stride = player.phase
      const speed =
        dt > 0
          ? (Math.max(0, stride - phase) * c.stride) /
            (2 * Math.PI * dt * c.walk)
          : 0
      const damp = 1 - Math.exp(-dt * a.response)
      weight += (Math.min(1.7, speed) - weight) * damp
      const lag = (value, delta) =>
        T.MathUtils.clamp(
          (value + delta) * Math.exp(-dt * a.recenter),
          -0.17,
          0.17,
        )
      turn = lag(turn, player.yaw - yaw)
      tilt = lag(tilt, player.pitch - pitch)
      if (light !== on) click = 1
      click *= 1 - damp
      raised += (+light - raised) * damp
      on = light
      phase = stride
      yaw = player.yaw
      pitch = player.pitch
      const breath = Math.sin(time * a.breath)
      const sway = Math.sin(stride - 0.55) * weight
      const bounce =
        (Math.sin(2 * stride - 0.78) + 0.24 * Math.cos(stride)) * weight
      offset.set(
        0.246 + sway * 0.016 + turn * 0.23,
        0.0035 * breath -
          0.194 -
          0.034 * (1 - raised) +
          bounce * 0.012 -
          tilt * 0.17 -
          click * 0.009,
        -0.425 + 0.012 * Math.cos(stride) * weight + 0.003 * breath,
      )
      aim
        .set(
          0.007 * sway + 0.14 * turn,
          0.009 * bounce - 0.13 * tilt + 0.002 * breath - 0.013 * click,
          -1,
        )
        .normalize()
      this.roll = -0.09 - 0.059 * sway - turn * 0.24
      this.raise = raised
      this.press = click
    },
  }
}

function finish(color, shine, grain, cloth = false) {
  const rand = randomStream(102)
  const map = surface(512, 512, (g, w, h) => {
    const img = g.createImageData(w, h)
    for (let i = 0; i < w * h; i++) {
      const x = i % w,
        y = Math.floor(i / w)
      const f = cloth
        ? Math.cos(x * 1.7 + y * 0.6) * 20 + Math.sin(y * 2.1) * 11
        : 0
      img.data.fill(135 + rand() * 94 + f, 4 * i, 4 * i + 3)
      img.data[4 * i + 3] = 255
    }
    g.putImageData(img, 0, 0)
    for (let i = 0; i < 170; i++) {
      const x = rand() * w,
        y = rand() * h
      g.strokeStyle = i % 3 ? '#43352843' : '#fffdd54a'
      g.lineWidth = rand() * 1.6
      g.beginPath()
      g.moveTo(x, y)
      g.lineTo(x + rand() * 44, y + rand() * 11)
      g.stroke()
    }
  })
  map.wrapT = map.wrapS = T.RepeatWrapping
  return new T.MeshPhongMaterial({
    color,
    map,
    bumpMap: map,
    bumpScale: grain,
    shininess: shine,
    specular: cloth ? 0x22221c : 0x787b79,
  })
}

// Local dimensions in millimetres. The barrel points down negative Z.
function model() {
  const root = new T.Group(),
    batches = new Map()
  const metal = finish(0x353e43, 50, 0.23),
    grip = finish(0x14191b, 19, 0.36, true),
    brass = finish(0xc48b38, 41, 0.17)
  const leather = finish(0x695847, 14, 0.32, true),
    patch = finish(0x322a24, 11, 0.32, true),
    coat = finish(0x364240, 7, 0.48, true)
  const indicator = new T.MeshBasicMaterial()
  function add(mat, geo) {
    if (!batches.has(mat)) batches.set(mat, [])
    batches.get(mat).push(geo.index ? geo.toNonIndexed() : geo)
  }
  function ring(mat, z, r, d, r2 = r) {
    add(
      mat,
      new T.CylinderGeometry(r, r2, d, 56)
        .rotateX(-Math.PI / 2)
        .translate(0, 0, z),
    )
  }
  function tube(mat, points, radius) {
    const path = new T.CatmullRomCurve3(points.map((p) => new T.Vector3(...p)))
    add(mat, new T.TubeGeometry(path, 24, radius, 9, false))
  }
  function pad(mat, x, y, z, w, h, d, angle = 0) {
    add(
      mat,
      new T.SphereGeometry(1, 28, 20)
        .scale(w, h, d)
        .rotateX(angle)
        .translate(x, y, z),
    )
  }
  ring(grip, 0, 31, 166)
  ring(metal, -97, 35, 39)
  ring(metal, -138, 56, 46, 34)
  ring(metal, -180, 56, 39)
  ring(grip, -201, 58, 10)
  ring(brass, -193, 56.7, 4)
  ring(brass, -112, 36, 6)
  ring(metal, 83, 33, 16)
  ring(grip, 93, 31, 5)
  ring(metal, 96, 24, 2)
  for (let j = 0; j < 6; j++) ring(grip, -162 - 4.7 * j, 57, 2.4)
  for (let j = 0; j < 5; j++) ring(metal, 60 + j * 5, 33, 2.7)
  for (let j = 0; j < 24; j++) {
    const angle = (2 * Math.PI * j) / 24
    add(metal, new T.BoxGeometry(4, 6, 30).translate(0, 35, -93).rotateZ(angle))
  }
  pad(grip, 0, 35, -94, 16, 5, 18)
  pad(brass, 0, 39, -94, 12, 2, 13)
  pad(grip, 0, 40, -94, 10, 2, 11)
  pad(indicator, 0, 42, -94, 3.4, 1, 3.4)
  // Palm, thenar pad, bent thumb and four fingers curled under the grip.
  pad(leather, 43, -9, 4, 28, 49, 70, -0.17)
  pad(leather, 32, 18, 18, 25, 28, 46, -0.34)
  pad(leather, 11, 35, -3, 19, 17, 39, -0.23)
  tube(
    leather,
    [
      [39, 15, 24],
      [26, 33, 8],
      [1, 41, -14],
      [-9, 37, -36],
      [-13, 31, -53],
    ],
    15,
  )
  pad(leather, -13, 32, -51, 15, 15, 20, -0.28)
  pad(patch, -12, 42, -51, 12, 6, 15, -0.28)
  tube(
    patch,
    [
      [30, 42, 11],
      [18, 51, -1],
      [8, 54, -14],
      [2, 51, -29],
    ],
    1.2,
  )
  for (let i = 0; i < 4; i++) {
    const z = -44 + i * 29,
      r = 15 - i * 0.65
    tube(
      leather,
      [
        [39, -21, z],
        [16, -41, z],
        [-14, -41, z + 2],
        [-38, -22, z + 4],
        [-41, 3, z + 1],
        [-31, 21 - i * 4, z - 1],
      ],
      r,
    )
    pad(patch, -31, 21 - i * 4, z - 1, r, r, r)
    tube(
      patch,
      [
        [-43, -28, z + 5],
        [-53, -13, z + 4],
        [-55, 3, z + 1],
        [-46, 18 - i * 4, z],
      ],
      0.95,
    )
  }
  // Angled forearm and folded jacket cuff.
  const wrist = new T.Vector3(65, -26, 54),
    axis = new T.Vector3(0.58, -0.48, 0.66).normalize()
  const rotation = new T.Quaternion().setFromUnitVectors(
    new T.Vector3(0, 1, 0),
    axis,
  )
  function sleeve(mat, start, end, r1, r2) {
    const center = wrist.clone().addScaledVector(axis, (start + end) / 2)
    add(
      mat,
      new T.CylinderGeometry(r2, r1, end - start, 40)
        .applyQuaternion(rotation)
        .translate(...center.toArray()),
    )
  }
  sleeve(leather, -29, 48, 47, 43)
  sleeve(patch, 16, 54, 50, 52)
  sleeve(coat, 49, 315, 63, 98)
  for (let i = 0; i < 6; i++)
    sleeve(patch, 18 + 5 * i, 21 + 5 * i, 51 + i * 0.35, 52 + i * 0.35)
  for (const [s, r] of [
    [50, 66],
    [67, 69],
    [103, 75],
    [138, 78],
  ])
    sleeve(coat, s, s + 14, r, r - 6)
  for (const [mat, parts] of batches)
    root.add(new T.Mesh(mergeGeometries(parts), mat))
  return { root, indicator }
}

export function heldLight() {
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(c.fov, 1, 5, 1200)
  const { root, indicator } = model(),
    state = motion()
  const key = new T.DirectionalLight(0xffe0ba, 1),
    rim = new T.DirectionalLight(0xa9daff, 1.15)
  key.position.set(-2, 3, -2)
  rim.position.set(1, 1, -3)
  scene.add(root, key, rim, new T.HemisphereLight(0xc7d4df, 0x736357, 0.35))
  return {
    state,
    draw(renderer, aspect) {
      camera.aspect = aspect
      camera.updateProjectionMatrix()
      root.position.copy(state.offset).multiplyScalar(1000)
      root.position.x *= Math.min(1, aspect / 1.5)
      root.rotation.set(
        0.235 + 0.6 * state.aim.y - 0.12 * (1 - state.raise),
        0.34 - 0.8 * state.aim.x,
        state.roll,
        'YXZ',
      )
      key.intensity = 0.48 + state.raise * 1.55
      indicator.color.setHex(state.raise > 0.5 ? 0x91ffcd : 0x252c2e)
      // Independent depth prevents cutting the fingers off against walls.
      renderer.autoClear = false
      renderer.clearDepth()
      renderer.render(scene, camera)
      renderer.autoClear = true
    },
  }
}
