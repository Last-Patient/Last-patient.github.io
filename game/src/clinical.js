import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { config as c } from './config.js'
import { grid } from './level.js'
import { randomStream } from './surfaces.js'

function radiograph(g, w, h) {
  const r = randomStream(47)
  g.fillStyle = '#9daea3'
  g.fillRect(0, 0, w, h)
  for (let p = 0; p < 2; p++) {
    g.save()
    g.translate(131 + 250 * p, h / 2)
    g.fillStyle = '#10191e'
    g.fillRect(-119, -h / 2 + 5, 238, h - 10)
    g.fillStyle = '#95a6a0'
    g.font = '10px monospace'
    g.fillText('ORISON  /  PA   0' + (8 + p), -108, -h / 2 + 21)
    g.fillText('R', 87, -h / 2 + 34)
    g.rotate(p ? 0.08 : -0.04)
    g.globalCompositeOperation = 'lighter'
    for (const side of [-1, 1]) {
      g.save()
      g.scale(side, 1)
      const fog = g.createRadialGradient(49, 0, 12, 50, 0, 100)
      fog.addColorStop(0, '#0b171c')
      fog.addColorStop(0.65, '#354143')
      fog.addColorStop(1, '#000000')
      g.fillStyle = fog
      g.fillRect(0, -110, 116, 220)
      for (let k = 0; k < 11; k++) {
        const y = -96 + k * 16,
          span = 60 + 37 * Math.sin(0.26 * k)
        g.strokeStyle = '#52635c8a'
        g.lineWidth = 4
        g.beginPath()
        g.moveTo(3, y)
        g.bezierCurveTo(
          span * 0.95,
          y - 26,
          span + 34,
          y + 10,
          span * 0.78,
          y + 30,
        )
        g.quadraticCurveTo(60, y + 39, 26, y + 26)
        g.stroke()
      }
      g.restore()
    }
    for (let k = 0; k < 18; k++) {
      g.fillStyle = '#68736e88'
      g.fillRect(Math.sin(k * 0.38) * 4 - 9, k * 13 - 117, 18, 11)
    }
    g.fillStyle = '#404e4c'
    g.beginPath()
    g.ellipse(16, 54, 34, 54, -0.39, 0, 7)
    g.fill()
    for (let k = 0; k < 12000; k++) {
      g.fillStyle = 'rgba(120,150,150,.08)'
      g.fillRect(r() * 224 - 112, r() * 260 - 130, 1, 1)
    }
    g.restore()
  }
}
function trace(g, w, h) {
  g.fillStyle = '#081916'
  g.fillRect(0, 0, w, h)
  g.font = '22px monospace'
  g.fillStyle = '#77ad93'
  g.fillText('CCU  03    /    LEAD II', 25, 42)
  for (let y = 60; y < h; y += 16) g.fillRect(0, y, w, 0.28)
  g.shadowBlur = 7
  g.shadowColor = g.strokeStyle = '#88d7a4'
  g.lineWidth = 3
  g.beginPath()
  for (let x = 0; x < w; x++) {
    const d = x % 162
    g.lineTo(
      x,
      157 +
        Math.sin(x * 0.08) * 3 +
        20 * Math.exp(-((d - 29) ** 2) / 16) -
        85 * Math.exp(-((d - 37) ** 2) / 8) +
        36 * Math.exp(-((d - 43) ** 2) / 16) -
        15 * Math.exp(-((d - 81) ** 2) / 250),
    )
  }
  g.stroke()
  g.font = '54px monospace'
  g.fillText('---', 380, h - 33)
  g.font = '24px monospace'
  g.fillText('SIGNAL LOST', 25, h - 39)
}

export function clinicalProps(scene, box, oriented, print, lamps) {
  const S = c.cell,
    chrome = 0x88918e,
    rubber = 0x141719
  for (const [i, j] of [
    [11.45, 20.5],
    [17.45, 16.5],
    [4, 0.5],
    [24, 0.5],
  ]) {
    const x = i * S,
      z = j * S
    box(0x3d4648, x, 1.92, z + 0.056, 1.56, 0.99, 0.11)
    print('films', x, 1.92, z + 0.116, 1.45, 0.9, 0, radiograph, false, true)
    for (const s of [-1, 1])
      box(chrome, x + s * 0.36, 2.374, z + 0.13, 0.21, 0.047, 0.03)
  }
  print(
    'trace',
    12 * S + 0.28,
    1.51,
    24 * S,
    0.544,
    0.408,
    Math.PI / 2,
    trace,
    false,
    true,
  )
  for (let i = 0; i < 10; i++)
    box(
      rubber,
      12 * S - 0.18 + i * 0.031,
      1.63,
      24 * S + 0.259,
      0.014,
      0.159,
      0.01,
    )
  for (const { x, z } of lamps) {
    for (let i = -5; i <= 5; i++)
      box(0x505858, x + i * 0.114, c.ceiling - 0.166, z, 0.011, 0.077, 0.365)
  }
  // Static metalwork and cloth are batched once, outside the frame loop.
  const batches = new Map()
  function add(color, geometry) {
    if (!batches.has(color)) batches.set(color, [])
    batches.get(color).push(geometry)
  }
  const x = 17 * S,
    z = 24 * S
  const frame = oriented(x, z, -1, 0)
  frame(0x243a3d, 0, 0.508, 0, 0.56, 0.05, 0.51)
  frame(0x243a3d, 0, 0.772, -0.239, 0.55, 0.49, 0.048)
  for (const s of [-1, 1]) {
    const u = s * 0.335
    frame(chrome, u, 0.603, -0.24, 0.029, 0.99, 0.029)
    frame(chrome, u, 0.53, 0.184, 0.03, 0.53, 0.032)
    frame(rubber, u, 1.078, -0.328, 0.043, 0.044, 0.202)
    frame(rubber, u, 0.796, 0, 0.065, 0.049, 0.52)
    frame(chrome, u, 0.36, 0, 0.042, 0.046, 0.67)
    frame(chrome, u * 0.6, 0.315, 0.36, 0.031, 0.406, 0.031)
    frame(rubber, u * 0.6, 0.116, 0.445, 0.197, 0.03, 0.204)
    for (const [radius, y, v, t] of [
      [0.316, 0.337, -0.155, 0.021],
      [0.274, 0.337, -0.155, 0.009],
      [0.082, 0.098, 0.305, 0.018],
    ]) {
      const wheelZ = z + u + (radius === 0.274 ? s * 0.049 : 0)
      add(
        radius === 0.274 ? chrome : rubber,
        new T.TorusGeometry(radius, t, 8, 48).translate(x - v, y, wheelZ),
      )
      if (radius === 0.274) continue
      frame(chrome, u, y, v, 0.119, 0.065, 0.065)
      for (let i = 0; i < 12; i++)
        add(
          chrome,
          new T.CylinderGeometry(0.0025, 0.0025, radius * 2, 4)
            .rotateZ((i * Math.PI) / 12)
            .translate(x - v, y, wheelZ),
        )
    }
  }
  for (const [j, row] of grid.entries())
    for (const [i, t] of [...row].entries()) {
      if (t !== 'B') continue
      const sheet = new T.PlaneGeometry(1.68, 1.69, 52, 46).rotateX(
        -Math.PI / 2,
      )
      const a = sheet.attributes.position
      for (let k = 0; k < a.count; k++) {
        const u = a.getX(k),
          v = a.getZ(k),
          drop = Math.max(0, Math.abs(u) - 0.478)
        const fold =
          Math.sin(31 * v + 4 * Math.sin(6 * u) + i) +
          0.53 * Math.cos(47 * v + 12 * u)
        a.setXYZ(
          k,
          i * S +
            T.MathUtils.clamp(u, -0.51, 0.51) +
            Math.sign(u) * drop * (0.16 + 0.07 * fold),
          0.832 -
            drop * (0.81 + 0.15 * Math.cos(v * 7)) +
            0.017 * fold +
            0.071 * Math.exp(-u * u * 13),
          j * S + S * 0.5 + 0.37 + v + 0.027 * Math.sin(u * 12),
        )
      }
      sheet.computeVertexNormals()
      add(0x81928b, sheet)
    }
  for (const [color, parts] of batches) {
    const mesh = new T.Mesh(
      mergeGeometries(parts),
      new T.MeshPhongMaterial({
        color,
        side: T.DoubleSide,
        shininess: color === chrome ? 37 : 6,
        specular: color === chrome ? 0x777777 : 0x080808,
      }),
    )
    scene.add(mesh)
  }
}
