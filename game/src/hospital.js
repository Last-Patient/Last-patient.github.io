import { hospitalMaterial } from './surfaces.js'
import { dressWard } from './ward.js'
import * as T from 'three'
import { config as c } from './config.js'
import { grid, tile, rooms } from './level.js'
import { fixtures } from './fixtures.js'

const S = c.cell,
  H = c.ceiling
// Divide static geometry into batches so entire regions outside the view are culled.
export function buildHospital(scene) {
  const groups = new Map(),
    lamps = []
  const steel = 0x384549,
    enamel = 0xbebaa8,
    teal = 0x485f58
  const matrix = new T.Object3D()
  function box(color, x, y, z, w, h, d, rotation = 0, glow = false) {
    const key = [Math.floor(x / (S * 9)), Math.floor(z / (S * 9)), glow].join()
    if (!groups.has(key)) groups.set(key, { glow, items: [] })
    matrix.position.set(x, y, z)
    matrix.rotation.set(0, rotation, 0)
    matrix.scale.set(w, h, d)
    matrix.updateMatrix()
    groups.get(key).items.push([matrix.matrix.clone(), new T.Color(color)])
  }
  // Local X points to the viewer's right on every wall.
  function oriented(x, z, nx, nz) {
    return (color, u, y, v, w, h, d, glow = false) =>
      box(
        color,
        x + u * nz + v * nx,
        y,
        z - u * nx + v * nz,
        w,
        h,
        d,
        Math.atan2(nx, nz),
        glow,
      )
  }
  function sign(
    x,
    y,
    z,
    nx,
    nz,
    w,
    h,
    title,
    sub = '',
    bg = '#123337',
    fg = '#d8eddf',
  ) {
    const canvas = document.createElement('canvas')
    canvas.width = 1024
    canvas.height = Math.round((1024 * h) / w)
    const ctx = canvas.getContext('2d'),
      a = canvas.width,
      b = canvas.height
    ctx.fillStyle = bg
    ctx.fillRect(0, 0, a, b)
    ctx.strokeStyle = fg
    ctx.lineWidth = 3
    ctx.strokeRect(9, 9, a - 18, b - 18)
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillStyle = fg
    ctx.font = 'bold ' + Math.floor(b * (sub ? 0.43 : 0.63)) + 'px Arial'
    ctx.fillText(title, a / 2, b * (sub ? 0.39 : 0.54), a * 0.89)
    if (sub) {
      ctx.font = 'bold ' + Math.floor(b * 0.19) + 'px monospace'
      ctx.fillText(sub, a / 2, b * 0.78, a * 0.88)
    }
    const map = new T.CanvasTexture(canvas)
    map.colorSpace = T.SRGBColorSpace
    map.anisotropy = 4
    const m = new T.Mesh(
      new T.PlaneGeometry(w, h),
      new T.MeshBasicMaterial({ map, color: 0x87958b }),
    )
    m.position.set(x, y, z)
    m.rotation.y = Math.atan2(nx, nz)
    scene.add(m)
  }
  function lamp(i, j, warm = false) {
    const x = i * S,
      z = j * S
    lamps.push({ x, z, warm })
    box(0x222c31, x, H - 0.063, z, 1.31, 0.126, 0.41)
    box(0x788483, x, H - 0.13, z, 1.24, 0.034, 0.36)
    for (const dz of [-0.082, 0.082])
      box(
        warm ? 0xc78f64 : 0x8daad0,
        x,
        H - 0.162,
        z + dz,
        1.14,
        0.042,
        0.065,
        0,
        true,
      )
  }
  for (const [x, z] of [
    [4, 3],
    [14, 3],
    [24, 3],
    [3, 8],
    [9, 8],
    [15, 8],
    [22, 8],
    [26, 8],
    [8, 13],
    [20, 13],
    [14, 13],
    [3, 13],
    [25, 13],
    [4, 18],
    [10, 18],
    [14, 18],
    [21, 18],
    [26, 18],
    [4, 23],
    [14, 22],
    [24, 24],
    [14, 26],
  ])
    lamp(x, z, (x + z) % 5 === 0 || (x === 10 && z === 18))
  for (let j = 0; j < grid.length; j++)
    for (let i = 0; i < grid[j].length; i++) {
      const t = tile(i, j),
        x = i * S,
        z = j * S
      if (t === '#' || t === 'E') continue
      const corridor =
        (j >= 7 && j <= 9) ||
        (j >= 17 && j <= 19) ||
        (j >= 10 && j <= 16 && ((i >= 7 && i <= 9) || (i >= 19 && i <= 21)))
      box(0x2d3635, x, -0.056, z, S, 0.094, S)
      for (const a of [-1, 1])
        for (const b of [-1, 1]) {
          const band = corridor && (j === 8 || j === 18 || i === 8 || i === 20)
          const color = band ? 0x616b63 : a === b ? 0x90968c : 0x808985
          box(
            color,
            x + (a * S) / 4,
            -0.035,
            z + (b * S) / 4,
            S / 2 - 0.009,
            0.07,
            S / 2 - 0.009,
          )
        }
      box(0x313a3d, x, H + 0.06, z, S, 0.1, S)
      for (const a of [-1, 1])
        box(
          (i + j * 3) % 11 === 0 ? 0x747975 : 0xa1a59a,
          x + (a * S) / 4,
          H + 0.023,
          z,
          S / 2 - 0.014,
          0.046,
          S - 0.015,
        )
      for (const [nx, nz] of [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ]) {
        const other = tile(i - nx, j - nz)
        if (other !== '#' && other !== 'E') continue
        const face = oriented(x - (nx * S) / 2, z - (nz * S) / 2, nx, nz)
        if (other === 'E') {
          face(steel, 0, (H + 2.44) / 2, 0, S, H - 2.44, 0.15)
          face(0x161d20, 0, 1.22, -S, S, 2.44, 0.05)
          face(0x3a4848, 0, 0, -S / 2, S, 0.02, S)
          for (const side of [-1, 1])
            face(steel, (side * S) / 2, 1.22, -S / 2, 0.05, 2.44, S)
          sign(
            x,
            2.71,
            z + S / 2 - 0.085,
            0,
            -1,
            0.88,
            0.3,
            'EXIT',
            '',
            '#870f0c',
            '#ffeec6',
          )
          continue
        }
        face(enamel, 0, H / 2, -0.065, S + 0.002, H, 0.13)
        face(teal, 0, 0.625, 0.009, S, 1.25, 0.019)
        face(0x193b41, 0, 0.075, 0.03, S, 0.15, 0.06)
        face(0x20363b, 0, 0.94, 0.041, S, 0.136, 0.078)
        face(0x748381, 0, 0.974, 0.082, S, 0.022, 0.01)
        face(0x234f52, 0, 1.31, 0.014, S, 0.049, 0.028)
        face(steel, 0, H - 0.054, 0.026, S, 0.108, 0.052)
      }
      fixtures(t, i, j, box, oriented)
    }
  for (const [i, j, nx, nz, num, title] of rooms) {
    const door = oriented(i * S, j * S, nx, nz)
    for (const s of [-1, 1]) {
      door(steel, s * (S / 2 - 0.055), 1.23, 0, 0.11, 2.46, S + 0.09)
      door(
        0x7a9691,
        s * (S / 2 - 0.055),
        1.23,
        S / 2 + 0.055,
        0.105,
        2.46,
        0.025,
      )
    }
    door(enamel, 0, (H + 2.41) / 2, 0, S, H - 2.41, S)
    door(steel, 0, 2.41, 0, S, 0.117, S + 0.11)
    sign(
      i * S + nx * (S / 2 + 0.01),
      2.81,
      j * S + nz * (S / 2 + 0.01),
      nx,
      nz,
      1.33,
      0.36,
      num + '  /  ' + title,
    )
  }
  // Reception portal, wayfinding and service counters.
  const X = 14 * S
  for (const s of [-1, 1]) {
    box(steel, X + s * (1.5 * S - 0.04), 1.3, 20 * S, 0.12, 2.6, S + 0.12)
    box(steel, X + s * 1.2, 2.98, 20.55 * S, 0.023, 0.54, 0.023)
  }
  box(steel, X, 2.58, 20.55 * S, 2.94, 0.54, 0.105)
  sign(X, 2.58, 20.55 * S + 0.055, 0, 1, 2.86, 0.47, 'RECEPTION   +')
  sign(X, 2.58, 20.55 * S - 0.055, 0, -1, 2.86, 0.47, 'RECEPTION   +')
  sign(
    X,
    1.9,
    16.5 * S + 0.015,
    0,
    1,
    3.5,
    0.88,
    'ST. ORISON',
    'H O S P I T A L    /    0 1',
  )
  sign(
    X,
    1.93,
    9.5 * S - 0.02,
    0,
    -1,
    3.1,
    0.74,
    'INPATIENT',
    'W A R D S    0 1   -   0 8',
  )
  for (const s of [-1, 1]) {
    const u = X + s * 2.8

    box(0x19292d, u, 1.89, 16.5 * S + 0.022, 1.09, 1.08, 0.04)
    box(0x355958, u, 1.89, 16.5 * S + 0.05, 1, 0.98, 0.025)
    box(steel, u, 1.89, 16.5 * S + 0.07, 0.048, 1, 0.03)
    box(steel, u, 1.89, 16.5 * S + 0.07, 1, 0.041, 0.03)
  }
  // Suspended cable runs follow the two long hallways.
  for (const row of [8, 18]) {
    for (const side of [-1, 1]) {
      for (const offset of [1.46, 1.65])
        box(
          steel,
          14 * S,
          H - 0.19,
          row * S + side * offset,
          27 * S,
          0.094,
          0.098,
        )
      for (let i = 1; i <= 27; i += 3)
        box(0x596562, i * S, H - 0.14, row * S + side * 1.55, 0.054, 0.28, 0.47)
    }
  }
  dressWard(scene, box, oriented, lamps)
  const material = hospitalMaterial(lamps)
  const basic = new T.MeshBasicMaterial(),
    unit = new T.BoxGeometry()
  for (const { items, glow } of groups.values()) {
    const mesh = new T.InstancedMesh(
      unit,
      glow ? basic : material,
      items.length,
    )
    mesh.receiveShadow = mesh.castShadow = !glow
    items.forEach(([m, color], i) => {
      if (!glow) {
        const x = m.elements[12],
          z = m.elements[14]
        let d = Infinity
        for (const l of lamps) d = Math.min(d, (l.x - x) ** 2 + (l.z - z) ** 2)
        color.multiplyScalar(0.46 + 0.54 * Math.exp(-d / 10))
      }
      mesh.setMatrixAt(i, m)
      mesh.setColorAt(i, color)
    })
    scene.add(mesh)
  }
  scene.add(new T.HemisphereLight(0xacc1ce, 0x66767b, c.ambientPower))
  const red = new T.PointLight(0xff301d, c.exitGlow, 5)
  red.position.set(X, 2.45, 26 * S)
  scene.add(red)
  const pool = Array.from(
    { length: 4 },
    () => new T.PointLight(0xffffff, 1, c.lampReach),
  )
  scene.add(...pool)
  return (time, p, opening = 0) => {
    red.color.setHex(opening > 0 ? 0xcde6ed : 0xff301d)
    red.intensity = opening > 0 ? opening * 9 : c.exitGlow
    for (const l of lamps) l.dist = (p.x - l.x) ** 2 + (p.z - l.z) ** 2
    lamps.sort((a, b) => a.dist - b.dist)
    pool.forEach((light, i) => {
      const l = lamps[i],
        phase = time * c.flickerRate + l.z
      light.color.set(l.warm ? 0xffb675 : 0xb5e5de)
      light.position.set(l.x, H - 0.36, l.z)
      const fade =
        1 - T.MathUtils.smoothstep(l.dist, 10, Math.min(53, lamps[4].dist))
      light.intensity =
        c.lampPower *
        fade *
        (1 + c.flickerDepth * Math.sin(phase) * Math.cos(phase * 1.73))
    })
  }
}
