import { randomStream, surface } from './surfaces.js'
import * as T from 'three'
import { config as c } from './config.js'
import { rooms } from './level.js'
import { sight } from './interactables.js'
const S = c.cell
const cube = new T.BoxGeometry()
function block(parent, color, x, y, z, w, h, d, lit = false) {
  const m = new T.Mesh(
    cube,
    lit
      ? new T.MeshBasicMaterial({ color })
      : new T.MeshPhongMaterial({ color }),
  )
  m.position.set(x, y, z)
  m.scale.set(w, h, d)
  parent.add(m)
  return m
}
function pickup(item) {
  const group = new T.Group()
  group.rotation.y = item.nz > 0 ? 0 : Math.PI
  group.position.set(item.x, 1.63, item.z)
  const key = item.kind === 'key',
    accent = key ? 0xffc25e : 0x86e9d1

  const metal = new T.MeshPhongMaterial({
    color: 0xa9aca6,
    shininess: 72,
    specular: 0xbdbaba,
  })
  const brass = new T.MeshPhongMaterial({
    color: 0xe2af54,
    emissive: 0x714019,
    shininess: 86,
    specular: 0xfdd487,
  })
  function fit(geometry, material, x, y, z) {
    const mesh = new T.Mesh(geometry, material)
    mesh.position.set(x, y, z)
    group.add(mesh)
    return mesh
  }
  function pin(x, y, z, size) {
    const mesh = fit(
      new T.CylinderGeometry(size, size, 0.026, 12),
      metal,
      x,
      y,
      z,
    )
    mesh.rotation.x = Math.PI / 2
  }
  block(group, 0x4a504b, 0, 0, -0.074, 0.34, 0.53, 0.049)
  block(group, 0x21282a, 0, 0, -0.047, 0.29, 0.48, 0.024)
  for (const side of [-1, 1])
    for (const end of [-1, 1]) pin(side * 0.151, end * 0.242, -0.044, 0.009)
  block(group, accent, 0, 0.205, -0.026, 0.115, 0.009, 0.014, true)
  if (key) {
    pin(0, 0.153, 0.006, 0.02)
    fit(new T.TorusGeometry(0.057, 0.007, 8, 32), metal, 0, 0.097, 0.018)
    const pivot = new T.Group()
    group.add(pivot)
    pivot.rotation.z = -0.18
    pivot.position.set(0, 0.05, 0.018)
    const ring = new T.Mesh(new T.TorusGeometry(0.045, 0.012, 8, 24), brass)
    ring.position.y = -0.044
    pivot.add(ring)
    for (const [x, y, w, h] of [
      [0, -0.147, 0.024, 0.136],
      [0.016, -0.193, 0.028, 0.032],
      [0.025, -0.157, 0.042, 0.015],
    ]) {
      const tooth = new T.Mesh(cube, brass)
      tooth.position.set(x, y, 0)
      tooth.scale.set(w, h, 0.019)
      pivot.add(tooth)
    }
    const tag = block(
      group,
      0x9e351a,
      -0.074,
      0.005,
      0.003,
      0.043,
      0.145,
      0.013,
    )
    tag.rotation.z = -0.43
  } else {
    for (const x of [-0.06, 0.06]) {
      const body = fit(
        new T.CylinderGeometry(0.053, 0.053, 0.292, 16),
        new T.MeshPhongMaterial({ color: 0x255044, emissive: 0x062e22 }),
        x,
        -0.02,
        0.023,
      )
      for (const y of [-0.171, 0.128])
        fit(new T.CylinderGeometry(0.054, 0.054, 0.021, 16), metal, x, y, 0.023)
      fit(
        new T.CylinderGeometry(0.022, 0.022, 0.018, 12),
        metal,
        x,
        0.143,
        0.023,
      )
      const label = block(
        group,
        accent,
        x,
        0.065,
        0.077,
        0.052,
        0.009,
        0.006,
        true,
      )
      block(group, accent, x, 0.065, 0.078, 0.009, 0.052, 0.006, true)
    }
  }
  return group
}
function paintedArrow(ctx, h, down) {
  const rand = randomStream(888)
  ctx.save()
  ctx.translate(512, h / 2)
  ctx.scale(down ? 0.8 : 1, h / 350)
  if (down) ctx.rotate(Math.PI / 2)
  const strokes = down
    ? [
        [
          [-144, 0],
          [135, 0],
        ],
        [
          [19, -118],
          [135, 0],
          [24, 103],
        ],
      ]
    : [
        [
          [-405, -97],
          [-428, 102],
        ],
        [
          [-283, -108],
          [-412, 5],
          [-291, 91],
        ],
        [
          [-110, -111],
          [-231, -93],
          [-247, 97],
          [-100, 73],
        ],
        [
          [-232, -6],
          [-125, -17],
        ],
        [
          [-63, -115],
          [10, -23],
          [84, -126],
        ],
        [
          [10, -28],
          [-4, 88],
        ],
        [
          [130, -4],
          [447, -47],
        ],
        [
          [319, -131],
          [447, -47],
          [341, 66],
        ],
      ]
  ctx.lineJoin = 'round'
  for (const stroke of strokes) {
    for (let k = 0; k < 17; k++) {
      ctx.beginPath()
      for (const [x, y] of stroke)
        ctx.lineTo(x + rand() * 17 - 9, y + rand() * 20 - 10)
      ctx.strokeStyle = k === 0 ? '#311606' : k < 4 ? '#ffb047' : '#ffe89e99'
      ctx.lineWidth = k === 0 ? 39 : k < 4 ? 21 : rand() * 5
      ctx.stroke()
    }
  }
  ctx.globalCompositeOperation = 'destination-out'
  for (let i = 0; i < 4300; i++)
    ctx.fillRect(
      rand() * 1000 - 500,
      rand() * 320 - 160,
      rand() * 6,
      rand() * 4,
    )
  ctx.restore()
}
function exitDoor(scene, item) {
  const outside = surface(640, 1024, (ctx, w, h) => {
    const rand = randomStream(46)
    const sky = ctx.createLinearGradient(0, 0, 0, h)
    sky.addColorStop(0, '#6b838b')
    sky.addColorStop(0.66, '#f0ecd7')
    sky.addColorStop(1, '#65716c')
    ctx.fillStyle = sky
    ctx.fillRect(0, 0, w, h)
    for (let layer = 0; layer < 4; layer++) {
      ctx.fillStyle = ['#839497', '#627776', '#435756', '#273c3f'][layer]
      const base = 645 + layer * 42
      for (let n = 0; n < 27; n++) {
        const x = rand() * w,
          height = 90 + rand() * 235
        ctx.fillRect(x, base - height, 4, height)
        for (let y = 0; y < height; y += 4) {
          const spread = y * (rand() * 0.16 + 0.09)
          ctx.beginPath()
          ctx.moveTo(x - spread, base - height + y + rand() * 17)
          ctx.lineTo(x, base - height + y - 20)
          ctx.lineTo(x + spread, base - height + y + rand() * 17)
          ctx.fill()
        }
      }
      ctx.fillRect(0, base, w, h - base)
      const haze = ctx.createLinearGradient(0, base - 220, 0, base + 32)
      haze.addColorStop(0, '#bdd0d200')
      haze.addColorStop(1, '#c9deddcc')
      ctx.fillStyle = haze
      ctx.fillRect(0, base - 220, w, h)
    }
    for (let j = 0; j < 3400; j++) {
      ctx.fillStyle = rand() < 0.5 ? '#bbc9ba22' : '#111b1c16'
      ctx.fillRect(rand() * w, 800 + rand() * 224, rand() * 50, 1)
    }
  })
  outside.colorSpace = T.SRGBColorSpace
  const view = new T.Mesh(
    new T.PlaneGeometry(S, 2.44),
    new T.MeshBasicMaterial({ map: outside }),
  )
  view.position.set(item.x, 1.22, item.z + S + 0.05)
  view.rotation.y = Math.PI
  scene.add(view)
  const doors = [-1, 1].map((side) => {
    const leaf = new T.Group()
    leaf.position.set(item.x, 0, item.z + 0.1)
    block(leaf, 0x48605e, 0, 1.22, 0, S / 2, 2.44, 0.08)
    block(leaf, 0x1e252b, 0, 1.76, -0.052, 0.34, 0.62, 0.025)
    block(leaf, 0x090f13, 0, 1.76, -0.072, 0.29, 0.56, 0.02)
    block(leaf, 0x9d9880, 0, 1.13, -0.09, 0.55, 0.067, 0.09)
    const led = block(
      leaf,
      0xff5849,
      -side * 0.25,
      1.28,
      -0.06,
      0.055,
      0.055,
      0.03,
      true,
    )
    scene.add(leaf)
    return { leaf, side, led }
  })
  return (state) => {
    for (const { leaf, side, led } of doors) {
      leaf.position.x =
        item.x +
        side * (S / 4 + (S / 2) * T.MathUtils.smoothstep(state.open, 0, 1))
      if (state.unlocked) led.material.color.set(0x71eba9)
    }
  }
}
function panel(scene, x, y, z, nx, nz, width, height) {
  const canvas = document.createElement('canvas')
  canvas.width = 1024
  canvas.height = Math.round((1024 * height) / width)
  const ctx = canvas.getContext('2d')
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 4
  const mesh = new T.Mesh(
    new T.PlaneGeometry(width, height),
    new T.MeshBasicMaterial({ map, transparent: true, depthWrite: false }),
  )
  mesh.position.set(x, y, z)
  mesh.rotation.y = Math.atan2(nx, nz)
  scene.add(mesh)
  return {
    mesh,
    paint(lines, solid) {
      const h = canvas.height
      ctx.clearRect(0, 0, 1024, h)
      if (!solid) {
        paintedArrow(ctx, h, lines[0] === '↓')
        map.needsUpdate = true
        return
      }
      if (solid) {
        ctx.fillStyle = '#0b191a'
        ctx.fillRect(0, 0, 1024, h)
      }
      ctx.fillStyle = '#ffe497'
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.font =
        'bold ' + Math.floor((h / lines.length) * 0.82) + 'px monospace'
      lines.forEach((line, i) =>
        ctx.fillText(line, 512, (h * (i + 0.52)) / lines.length, 954),
      )
      map.needsUpdate = true
    },
  }
}
export function equipment(scene, camera, state) {
  const lamp = new T.SpotLight(
    0xfff1cf,
    c.beamPower,
    c.beamRange,
    c.beamAngle,
    c.beamSoftness,
    c.beamDecay,
  )
  lamp.castShadow = true
  lamp.shadow.mapSize.set(c.shadowSize, c.shadowSize)
  lamp.shadow.camera.near = 0.08
  lamp.shadow.bias = -0.00035
  lamp.shadow.normalBias = 0.017
  scene.add(lamp, lamp.target)
  const pickups = [],
    clues = []
  const directory = panel(
    scene,
    14 * S,
    1.9,
    16.5 * S + 0.025,
    0,
    1,
    3.51,
    0.89,
  )
  clues.push(directory)
  const door = exitDoor(
    scene,
    state.items.find((i) => i.kind === 'exit'),
  )
  for (const item of state.items) {
    if (item.kind !== 'key' && item.kind !== 'battery') continue
    const mesh = pickup(item)
    scene.add(mesh)
    pickups.push({ item, mesh })
    if (item.kind !== 'key') continue
    for (const [i, j, nx, nz, num] of rooms.filter(
      (r) => +r[4] === item.number,
    )) {
      const clue = panel(
        scene,
        i * S + nx * (S / 2 + 0.04) - nz * S,
        1.78,
        j * S + nz * (S / 2 + 0.04) + nx * S,
        nx,
        nz,
        1.26,
        0.43,
      )
      clue.paint(['KEY  →'], false)
      clues.push({ ...clue, item })
    }
    const mark = panel(
      scene,
      item.x,
      2.2,
      item.z - item.nz * 0.055,
      0,
      item.nz,
      0.62,
      0.41,
    )
    mark.paint(['↓'], false)
    clues.push({ ...mark, item })
  }
  const direction = new T.Vector3(),
    ray = new T.Vector3()
  let previous = -1
  return (hand) => {
    door(state)
    for (const { mesh, item } of pickups) mesh.visible = !item.taken
    if (previous !== state.keys) {
      previous = state.keys
      const lines = state.items
        .filter((i) => i.kind === 'key' && !i.taken)
        .sort((a, b) => a.number - b.number)
        .map(
          (i) =>
            (i.i <= 14 ? '←  ' : '   ') +
            '0' +
            i.number +
            '  /  ' +
            i.room +
            (i.i > 14 ? '  →' : ''),
        )
      directory.paint(lines.length ? lines : ['RETURN TO EXIT'], true)
    }
    lamp.shadow.autoUpdate = state.on
    lamp.intensity = state.on ? c.beamPower : 0
    direction.copy(hand.aim).applyQuaternion(camera.quaternion)
    lamp.position
      .copy(hand.offset)
      .multiplyScalar(0.31)
      .applyQuaternion(camera.quaternion)
      .add(camera.position)
    lamp.target.position.copy(camera.position).addScaledVector(direction, 5)
    for (const { mesh, item } of clues) {
      mesh.visible = false
      if (!state.on || item?.taken) continue
      ray.subVectors(mesh.position, camera.position)
      const distance = ray.length()
      if (distance > c.beamRange) continue
      const dot = ray.normalize().dot(direction)
      if (
        dot < c.clueCos ||
        !sight(
          camera.position.x,
          camera.position.z,
          mesh.position.x,
          mesh.position.z,
        )
      )
        continue
      mesh.visible = true
      mesh.material.opacity = T.MathUtils.smoothstep(dot, c.clueCos, 0.965)
    }
  }
}
