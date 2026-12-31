import { clinicalProps } from './clinical.js'
import * as T from 'three'
import { surface, randomStream } from './surfaces.js'
import { records } from './records.js'
import { grid } from './level.js'
import { config as c } from './config.js'
const S = c.cell,
  H = c.ceiling
export function dressWard(scene, box, oriented, lamps) {
  const r = randomStream(188)
  scene.fog = new T.FogExp2(0x070e13, c.fogDensity)
  const sheets = new Map()
  function print(id, x, y, z, w, h, angle, paint, flat = false, lit = false) {
    if (!sheets.has(id)) {
      const map = surface(512, Math.round((512 * h) / w), paint)
      map.colorSpace = T.SRGBColorSpace
      const options = {
        map,
        transparent: true,
        depthWrite: false,
        side: T.DoubleSide,
      }
      sheets.set(id, {
        material: lit
          ? new T.MeshBasicMaterial(options)
          : new T.MeshLambertMaterial(options),
        matrices: [],
      })
    }
    const p = new T.Object3D()
    p.position.set(x, y, z)
    p.rotation.set(flat ? -Math.PI / 2 : 0, flat ? 0 : angle, flat ? angle : 0)
    p.scale.set(w, h, 1)
    p.updateMatrix()
    sheets.get(id).matrices.push(p.matrix)
  }
  function report(ctx, w, h) {
    ctx.fillStyle = '#cdc8af'
    ctx.fillRect(0, 0, w, h)
    ctx.fillStyle = '#863527'
    ctx.fillRect(24, 23, 60, 60)
    ctx.fillStyle = '#dbd2b2'
    ctx.fillRect(35, 46, 38, 12)
    ctx.fillRect(48, 33, 12, 38)
    ctx.fillStyle = '#282920'
    ctx.font = 'bold 34px Arial'
    ctx.fillText('ST. ORISON', 105, 66)
    ctx.fillRect(25, 103, w - 50, 4)
    for (let i = 0; i < 23; i++) {
      ctx.fillStyle = i % 5 ? '#70695a' : '#333630'
      ctx.fillRect(30, 135 + 22 * i, 124 + 290 * r(), i % 5 ? 5 : 10)
    }
    ctx.save()
    ctx.translate(315, 535)
    ctx.rotate(-0.18)
    ctx.strokeStyle = '#993f35'
    ctx.lineWidth = 5
    ctx.strokeRect(-10, -38, 161, 54)
    ctx.fillStyle = '#993f35'
    ctx.font = 'bold 32px monospace'
    ctx.fillText('REVIEW', 7, 0)
    ctx.restore()
  }
  for (const [i, j, nz] of records) {
    const x = i * S,
      z = (j - 0.5 * nz) * S
    box(0x342c21, x, 1.74, z + 0.04 * nz, 0.59, 0.81, 0.065)
    box(0x949b92, x, 2.105, z + 0.093 * nz, 0.25, 0.088, 0.05)
    print(
      'log',
      x,
      1.74,
      z + 0.078 * nz,
      0.52,
      0.68,
      nz < 0 ? Math.PI : 0,
      report,
      false,
      true,
    )
  }
  const steel = 0x434744
  for (const [j, row] of grid.entries())
    for (const [i, t] of [...row].entries()) {
      const x = i * S,
        z = j * S
      if (t === 'B') {
        const side = i % 2 ? 1 : -1,
          px = x + side * 0.61
        box(steel, px, 1.1, z, 0.034, 2.2, 0.034)
        box(steel, px, 2.2, z, 0.37, 0.029, 0.028)
        box(0xbec3af, px - side * 0.12, 1.99, z, 0.157, 0.3, 0.085)
        box(0x775443, px - side * 0.12, 1.91, z, 0.161, 0.086, 0.088)
        box(0x9aa89c, px - side * 0.12, 1.45, z, 0.012, 0.8, 0.012)
        for (let k = 0; k < 9; k++)
          box(
            0x81867c,
            x + 0.49 * side,
            0.82,
            z + 0.5 + k * 0.178,
            0.036,
            0.035,
            0.077,
          )
      }
      if (t === 'L')
        for (let k = 0; k < 2; k++) {
          const nz = j === 5 || j === 15 ? -1 : 1
          box(
            0xb6ad8e,
            x + (k - 0.5) * 0.586,
            1.44,
            z + nz * 0.616,
            0.19,
            0.066,
            0.026,
          )
        }
      if (t === '.' && r() < 0.11)
        box(0x282f30, x, H - 0.026, z, 0.6, 0.05, 0.38)
      if (t === '.' && r() < 0.05)
        for (let k = 0; k < 4; k++)
          print(
            'paper',
            x + r() - 0.5,
            0.003 + k * 0.001,
            z + r() - 0.5,
            0.24,
            0.33,
            r() * 6,
            report,
            true,
          )
    }
  // Loose admission forms on the desk and floor.
  for (let k = 0; k < 18; k++)
    print(
      'paper',
      S * 14 + (r() - 0.55) * 4,
      0.002 + k * 0.0004,
      S * (21 + r() * 3.1),
      0.235,
      0.318,
      r() * 6,
      report,
      true,
    )
  for (let k = 0; k < 5; k++)
    print(
      'paper',
      12 * S + r() * 0.45,
      1.105 + k * 0.003,
      S * 24 + r() * 0.53,
      0.24,
      0.32,
      r() * 1.3,
      report,
      true,
    )
  // Gurney curtains, fitted within the blocked bed footprint.
  for (const [i, j] of [
    [2, 2],
    [26, 2],
    [6, 24],
    [22, 24],
  ]) {
    const x = i * S - 0.64,
      z = (j + 0.5) * S
    box(steel, x, H - 0.12, z, 0.055, 0.12, 2.65)
    for (let k = 0; k < 18; k++) {
      const u = z - 1.2 + 0.079 * k
      box(steel, x, 2.92, u, 0.012, 0.37, 0.013)
      box(
        k % 2 ? 0x4b6463 : 0x879d91,
        x + (k % 2) * 0.036,
        1.54,
        u,
        0.043,
        2.44 - r() * 0.063,
        0.115,
        k % 2 ? 0.52 : -0.52,
      )
    }
  }
  // Reception noticeboard, wall clock and illuminated medical cross.
  const wall = 18.5 * S
  box(0x362f28, wall - 0.04, 1.91, 22.5 * S, 0.08, 1.27, 2.38)
  box(0x806547, wall - 0.09, 1.91, 22.5 * S, 0.04, 1.16, 2.26)
  for (let i = 0; i < 8; i++)
    print(
      'paper',
      wall - 0.117 - 0.002 * i,
      2.16 - (i % 2) * 0.49,
      21.94 * S + Math.floor(i / 2) * 0.5,
      0.367,
      0.48,
      -Math.PI / 2,
      report,
    )
  print(
    'clock',
    wall - 0.076,
    2.39,
    24 * S,
    0.72,
    0.72,
    -Math.PI / 2,
    (ctx, w) => {
      ctx.translate(w / 2, w / 2)
      ctx.fillStyle = '#212424'
      ctx.beginPath()
      ctx.arc(0, 0, 252, 0, 7)
      ctx.fill()
      ctx.fillStyle = '#e3dec7'
      ctx.beginPath()
      ctx.arc(0, 0, 224, 0, 7)
      ctx.fill()
      for (let i = 0; i < 60; i++) {
        ctx.rotate(Math.PI / 30)
        ctx.fillStyle = '#162324'
        ctx.fillRect(-4, -210, 8, i % 5 ? 14 : 35)
      }
      ctx.rotate(1.88)
      ctx.fillRect(-8, -132, 16, 139)
      ctx.rotate(0.85)
      ctx.fillRect(-5, -181, 10, 196)
    },
  )
  const left = 9.5 * S
  box(0x172226, left + 0.06, 2.13, 22 * S, 0.12, 1.36, 1.36)
  box(0xe15336, left + 0.14, 2.13, 22 * S, 0.058, 0.325, 1.08, 0, true)
  box(0xe15336, left + 0.14, 2.13, 22 * S, 0.058, 1.08, 0.325, 0, true)
  const red = new T.PointLight(0xff3521, 1.3, 5)
  red.position.set(left + 0.54, 2.15, 22 * S)
  scene.add(red)
  // One cord hangs from the broken ceiling raceway.
  const cable = new T.MeshPhongMaterial({ color: 0x161715 })
  for (let i = 0; i < 3; i++) {
    const x = 15 * S + i * 0.085,
      z = 21.5 * S
    const curve = new T.CatmullRomCurve3(
      [
        [x, H, z],
        [x - 0.07, 2.79, z + 0.12],
        [x + 0.19, 2.27 - i * 0.18, z - 0.19],
        [x + 0.09, 1.86 - i * 0.16, z + 0.04],
      ].map((p) => new T.Vector3(...p)),
    )
    scene.add(new T.Mesh(new T.TubeGeometry(curve, 24, 0.013, 5, false), cable))
  }
  box(0x111719, 15 * S, 3.221, 21.5 * S, 0.7, 0.048, 1.41)
  for (let i = 0; i < 5; i++)
    box(0x393534, 15 * S - 0.24 + i * 0.12, 3.18, 21.5 * S, 0.045, 0.056, 1.43)
  // Rust and dried stains collect below leaks and on the vinyl floor.
  function smear(ctx, w, h) {
    ctx.fillStyle = '#461711'
    for (let k = 0; k < 450; k++) {
      const x = w * 0.5 + (r() - 0.5) * w * r(),
        y = h * 0.5 + (r() - 0.5) * h * r()
      ctx.globalAlpha = 0.16 + r() * 0.52
      ctx.beginPath()
      ctx.ellipse(x, y, 1 + r() ** 5 * 23, r() * 5, 0, 0, 7)
      ctx.fill()
    }
  }
  for (const [i, j] of [
    [13.6, 22.7],
    [12.8, 21.7],
    [8, 15],
    [20, 8],
    [25, 15],
    [14, 3],
    [4, 18],
  ])
    print('stain', S * i, 0.009, S * j, 1.71, 1.04, r() * 6, smear, true)
  function sole(ctx, w, h) {
    for (let k = 0; k < 1400; k++) {
      const x = (r() - 0.5) * 1.8,
        y = r() * 2 - 1
      if (
        x * x + y * y > 0.83 ||
        Math.abs(y - 0.26) < 0.13 ||
        Math.sin(y * 34 + x * 2) > 0.64
      )
        continue
      ctx.fillStyle = 'rgba(57,16,10,' + r() + ')'
      ctx.fillRect(
        w * (0.48 + x * 0.42),
        h * (0.5 + y * 0.49),
        5 + 30 * r(),
        17 * r(),
      )
    }
  }
  for (let i = 0; i < 13; i++)
    print(
      'sole',
      14 * S - 0.56 + (i % 2) * 0.26 + 0.17 * Math.sin(i),
      0.012,
      S * 24.5 - i * 0.55,
      0.17,
      0.33,
      0.16 * r() - 0.05,
      sole,
      true,
    )
  function leaking(ctx, w, h) {
    for (let k = 0; k < 210; k++) {
      const x = w * (0.5 + (r() - 0.5) * r())
      const g = ctx.createLinearGradient(0, 0, 0, h * r())
      g.addColorStop(0, 'rgba(42,28,13,.44)')
      g.addColorStop(1, 'rgba(25,19,13,0)')
      ctx.fillStyle = g
      ctx.fillRect(x, 0, 2 + 11 * r(), h)
    }
  }
  for (const [x, z, nz] of [
    [15.7, 20.5, 1],
    [12.2, 20.5, 1],
    [5, 6.5, 1],
    [16, 16.5, 1],
    [12, 9.5, -1],
    [3, 19.5, -1],
    [25, 19.5, -1],
    [23, 26.5, -1],
    [16, 10.5, 1],
  ])
    print(
      'leaks',
      x * S,
      2.21,
      z * S + nz * 0.032,
      1.65,
      1.88,
      nz === 1 ? 0 : Math.PI,
      leaking,
    )
  clinicalProps(scene, box, oriented, print, lamps)
  // Small lamp halos, depth-tested against walls.
  const halo = surface(96, 96, (ctx, w) => {
    const g = ctx.createRadialGradient(48, 48, 0, 48, 48, 48)
    g.addColorStop(0, '#efffff88')
    g.addColorStop(0.29, '#ccffff26')
    g.addColorStop(1, '#badfff00')
    ctx.fillStyle = g
    ctx.fillRect(0, 0, w, w)
  })
  const glow = new T.SpriteMaterial({
    map: halo,
    depthWrite: false,
    blending: T.AdditiveBlending,
    opacity: 0.21,
  })
  for (const l of lamps) {
    const spr = new T.Sprite(glow)
    spr.scale.set(2.8, 1.6, 1)
    spr.position.set(l.x, H - 0.225, l.z)
    scene.add(spr)
  }
  // Batch repeated decals by generated canvas.
  for (const { material, matrices } of sheets.values()) {
    const batch = new T.InstancedMesh(
      new T.PlaneGeometry(),
      material,
      matrices.length,
    )
    matrices.forEach((m, i) => batch.setMatrixAt(i, m))
    scene.add(batch)
  }
}
