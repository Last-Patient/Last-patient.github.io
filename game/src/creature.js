import { sculptFace } from './face.js'
import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { config as c } from './config.js'
import { surface, randomStream } from './surfaces.js'

function tissue(r, cloth = false) {
  const map = surface(512, 512, (ctx, w, h) => {
    ctx.fillStyle = cloth ? '#555c57' : '#c6b3a0'
    ctx.fillRect(0, 0, w, h)
    for (let i = 0; i < 410; i++) {
      const x = r() * w,
        y = r() * h,
        sz = 5 + r() * 49
      const g = ctx.createRadialGradient(x, y, 0, x, y, sz)
      g.addColorStop(
        0,
        ['#29162170', '#610e0850', '#99976033', '#35222155'][i % 4],
      )
      g.addColorStop(1, '#30120800')
      ctx.fillStyle = g
      ctx.fillRect(x - sz, y - sz, sz * 2, sz * 2)
    }
    for (let i = 0; i < 90; i++) {
      let x = r() * w,
        y = r() * h
      ctx.beginPath()
      ctx.moveTo(x, y)
      for (let j = 0; j < 20; j++) {
        x += r() * 11 - 5
        y += r() * 8
        ctx.lineTo(x, y)
      }
      ctx.strokeStyle = i % 3 ? '#65141763' : '#21202c86'
      ctx.lineWidth = 0.4 + r() * 1.7
      ctx.stroke()
    }
    const pixels = ctx.getImageData(0, 0, w, h)
    for (let i = 0; i < w * h; i++) {
      const n = (r() - 0.5) * 44 + (cloth ? (i % 2) * 12 - 6 : 0)
      for (let j = 0; j < 3; j++) pixels.data[i * 4 + j] += n
    }
    ctx.putImageData(pixels, 0, 0)
  })
  map.colorSpace = T.SRGBColorSpace
  return new T.MeshPhongMaterial({
    map,
    color: cloth ? 0x8f9892 : 0x948a85,
    bumpMap: map,
    bumpScale: cloth ? 0.001 : 0.0027,
    shininess: cloth ? 6 : 24,
    specular: cloth ? 0x101111 : 0x201410,
    side: T.DoubleSide,
  })
}
export function creature(scene) {
  const r = randomStream(375),
    skin = tissue(r),
    cloth = tissue(r, true)
  const mat = (color, emissive = 0) =>
    new T.MeshPhongMaterial({
      color,
      emissive,
      shininess: 27,
      side: T.DoubleSide,
    })
  const black = mat(0x060406),
    wine = mat(0x2b0c0a),
    bone = mat(0x807256),
    wire = mat(0x52483c)
  wine.map = skin.map
  wine.bumpMap = skin.map
  wine.bumpScale = 0.002
  for (const m of [wine, black, bone]) m.specular.setHex(0x070404)
  black.specular.setHex(0x010101)
  const batches = new Map()
  function joint(parent, x = 0, y = 0, z = 0) {
    const g = new T.Group()
    g.position.set(x, y, z)
    parent.add(g)
    return g
  }
  function bake(g, material, geo) {
    if (!batches.has(g)) batches.set(g, new Map())
    const byMat = batches.get(g)
    if (!byMat.has(material)) byMat.set(material, [])
    byMat.get(material).push(geo.index ? geo.toNonIndexed() : geo)
  }
  function oval(g, m, x, y, z, w, h, d, angle = 0) {
    bake(
      g,
      m,
      new T.SphereGeometry(1, 14, 10)
        .scale(w, h, d)
        .rotateZ(angle)
        .translate(x, y, z),
    )
  }
  function line(g, m, radius, ...points) {
    const curve = new T.CatmullRomCurve3(points.map((a) => new T.Vector3(...a)))
    bake(g, m, new T.TubeGeometry(curve, points.length * 3, radius, 5, false))
  }
  // Elliptical cross-sections with lateral offsets form a continuous anatomical surface.
  function loft(g, m, rows, ragged = 0) {
    const pos = [],
      uv = [],
      idx = [],
      n = 24
    rows.forEach(([y, w, d, z = 0, x = 0], j) => {
      for (let i = 0; i <= n; i++) {
        const a = (i * 2 * Math.PI) / n,
          u = i / n,
          k = j * (n + 1) + i
        const rough = 1 + 0.026 * Math.cos(a * 5 + j)
        pos.push(
          x + w * Math.sin(a) * rough,
          y - (j === 0 ? ragged * r() : 0),
          z - d * Math.cos(a) * rough,
        )
        uv.push(u, j / (rows.length - 1))
        if (i && j) idx.push(k - n - 2, k, k - 1, k - n - 2, k - n - 1, k)
      }
    })
    const geo = new T.BufferGeometry()
    geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
    geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
    geo.setIndex(idx)
    geo.computeVertexNormals()
    bake(g, m, geo)
  }
  const root = joint(scene),
    hips = joint(root, 0, 1.01),
    chest = joint(hips),
    head = joint(chest, 0, 0.86, 0.29)
  loft(chest, skin, [
    [-0.11, 0.15, 0.12],
    [0.07, 0.19, 0.126],
    [0.23, 0.137, 0.109],
    [0.37, 0.181, 0.14],
    [0.52, 0.24, 0.159, 0.018],
    [0.64, 0.266, 0.184, 0.046],
    [0.72, 0.19, 0.14, 0.085],
    [0.8, 0.093, 0.102, 0.17],
    [0.86, 0.074, 0.08, 0.21],
  ])
  loft(
    hips,
    cloth,
    [
      [-0.29, 0.24, 0.177],
      [-0.12, 0.209, 0.152],
      [0.04, 0.199, 0.142],
      [0.18, 0.166, 0.131],
      [0.25, 0.153, 0.12],
    ],
    0.15,
  )
  for (let i = 0; i < 4; i++)
    line(
      hips,
      wire,
      0.009,
      [-0.16, 0.16 - i * 0.025, 0.055],
      [0.01, 0.139 - i * 0.019, 0.136],
      [0.159, 0.16 - i * 0.025, 0.05],
    )
  loft(
    chest,
    cloth,
    [
      [0.26, 0.18, 0.149, 0.008],
      [0.408, 0.214, 0.164, 0.021],
      [0.514, 0.258, 0.177, 0.027],
    ],
    0.132,
  )

  // Stained open-backed isolation gown, with asymmetric seams.
  loft(
    chest,
    cloth,
    [
      [0.16, 0.185, 0.145, 0.009],
      [0.31, 0.198, 0.151, 0.018],
      [0.51, 0.253, 0.18, 0.031],
      [0.623, 0.288, 0.202, 0.045],
      [0.684, 0.243, 0.178, 0.074],
      [0.755, 0.103, 0.108, 0.149],
    ],
    0.135,
  )
  for (const s of [-1, 1]) {
    line(
      chest,
      cloth,
      0.015,
      [s * 0.22, 0.69, 0.14],
      [s * 0.163, 0.612, 0.207],
      [s * 0.092, 0.486, 0.207],
      [s * 0.043, 0.28, 0.165],
    )
    line(
      chest,
      wire,
      0.006,
      [s * 0.086, 0.754, 0.2],
      [s * 0.108, 0.644, 0.239],
      [s * 0.016, 0.531, 0.231],
    )
  }
  bake(
    chest,
    wire,
    new T.BoxGeometry(0.069, 0.094, 0.009)
      .rotateZ(0.14)
      .translate(0, 0.496, 0.229),
  )
  bake(
    chest,
    bone,
    new T.BoxGeometry(0.056, 0.063, 0.008)
      .rotateZ(0.14)
      .translate(0, 0.502, 0.235),
  )
  for (let i = 0; i < 9; i++)
    oval(chest, bone, 0.005, 0.18 + i * 0.061, -0.125, 0.03, 0.029, 0.037)
  const expression = sculptFace(head, skin, bake, line, oval)
  const limbs = []
  for (const s of [-1, 1]) {
    const arm = joint(chest, s * 0.29, 0.605, 0.04),
      elbow = joint(arm, 0, -0.445),
      hand = joint(elbow, 0, -0.48)
    oval(arm, skin, 0, -0.058, 0, 0.095, 0.136, 0.098)
    loft(
      arm,
      cloth,
      [
        [-0.147, 0.115, 0.119],
        [-0.052, 0.113, 0.126],
        [0.032, 0.099, 0.1],
        [0.081, 0.024, 0.028],
      ],
      0.071,
    )
    if (s === 1)
      loft(elbow, bone, [
        [-0.39, 0.046, 0.054, 0.014],
        [-0.357, 0.05, 0.055, 0.012],
      ])
    loft(arm, skin, [
      [-0.47, 0.05, 0.05],
      [-0.39, 0.046, 0.052],
      [-0.265, 0.068, 0.083, -0.008],
      [-0.11, 0.074, 0.078],
      [0, 0.049, 0.046],
    ])
    loft(elbow, skin, [
      [-0.512, 0.028, 0.033],
      [-0.426, 0.038, 0.04, 0.012],
      [-0.234, 0.05, 0.055],
      [-0.118, 0.074, 0.071],
      [-0.027, 0.06, 0.05],
      [0.034, 0.038, 0.043],
    ])
    for (const e of [-1, 1])
      line(
        elbow,
        skin,
        0.007,
        [0.042 * e, -0.13, 0.05],
        [0.022 * e, -0.36, 0.043],
        [0.018 * e, -0.49, 0.024],
      )
    oval(hand, skin, 0, -0.067, 0, 0.058, 0.106, 0.039)
    for (let i = 0; i < 5; i++) {
      const x = (i - 2) * 0.024,
        h = 0.24 + 0.055 * Math.sin(i * 0.79)
      line(
        hand,
        skin,
        0.0105,
        [x, -0.108, 0],
        [x * 1.33, -0.187, 0.009],
        [x * 1.55, -h, 0.043],
      )
      line(
        hand,
        black,
        0.006,
        [x * 1.55, -h, 0.043],
        [x * 1.49, -h - 0.038, 0.068],
        [x * 1.38, -h - 0.058, 0.096],
      )
    }
    const leg = joint(hips, s * 0.115, -0.026),
      knee = joint(leg, 0, -0.474)
    loft(leg, skin, [
      [-0.51, 0.057, 0.066],
      [-0.38, 0.068, 0.079],
      [-0.21, 0.095, 0.114],
      [0, 0.099, 0.109],
    ])
    oval(knee, skin, 0, -0.014, 0.036, 0.061, 0.077, 0.051)
    loft(knee, skin, [
      [-0.445, 0.041, 0.053],
      [-0.31, 0.047, 0.063, -0.018],
      [-0.172, 0.074, 0.094, -0.039],
      [-0.04, 0.061, 0.072],
      [0.021, 0.054, 0.049],
    ])
    oval(knee, skin, 0, -0.442, 0.056, 0.066, 0.053, 0.132)
    for (let i = 0; i < 5; i++)
      oval(knee, wine, (i - 2) * 0.022, -0.458, 0.169, 0.014, 0.02, 0.037)
    limbs.push({ s, leg, knee, arm, elbow, hand })
  }
  for (const [g, materials] of batches)
    for (const [material, parts] of materials) {
      const mesh = new T.Mesh(mergeGeometries(parts), material)
      mesh.castShadow = mesh.receiveShadow = true
      g.add(mesh)
    }
  batches.clear()
  const shadow = new T.Mesh(
    new T.CircleGeometry(0.46, 24),
    new T.MeshBasicMaterial({
      color: 0x050304,
      transparent: true,
      opacity: 0.48,
      depthWrite: false,
    }),
  )
  shadow.rotation.x = -Math.PI / 2
  shadow.position.y = 0.009
  root.add(shadow)
  const anchor = new T.Vector3()
  return (m, time, attack = 0) => {
    root.position.set(m.x, 0, m.z)
    root.rotation.y = m.yaw
    const chase = m.mode === 'CHASE',
      phase = (m.travel * 2 * Math.PI) / c.stalker.stride,
      breath = time * c.stalker.breathingRate
    const swing = Math.sin(phase),
      tilt = Math.cos(phase)
    hips.position.y = 0.989 - 0.035 * Math.abs(swing) + 0.008 * Math.sin(breath)
    hips.rotation.y = -0.114 * swing
    chest.rotation.set(
      (chase ? 0.302 : 0.135) + 0.022 * Math.sin(breath),
      0.238 * swing,
      -0.041 * tilt,
    )
    head.rotation.set(
      -chest.rotation.x + 0.07 * tilt,
      -0.121 * swing + 0.069 * Math.sin(breath * 0.5),
      0.124 + 0.048 * Math.sin(breath),
    )
    head.rotation.z -= attack * 0.32
    head.rotation.x -= attack * 0.11
    head.rotation.y *= 1 - attack
    chest.rotation.y *= 1 - attack
    hips.rotation.y *= 1 - attack
    expression(
      Math.min(
        1,
        0.035 + 0.035 * Math.sin(breath) + (chase ? 0.15 : 0) + attack * 0.83,
      ),
    )
    for (const { s, leg, knee, arm, elbow, hand } of limbs) {
      const lift = Math.max(0, -s * tilt)
      leg.rotation.x = -0.45 * s * swing - 0.34 * lift - 0.11
      knee.rotation.x = 0.21 + 0.84 * lift
      arm.rotation.set(
        (chase ? 0.67 : 0.42) * s * swing - (chase ? 0.65 : 0.13),
        0,
        s * 0.12,
      )
      elbow.rotation.x = -0.29 + 0.22 * tilt * s
      arm.rotation.x = T.MathUtils.lerp(
        arm.rotation.x,
        -1.43 + s * 0.09,
        attack,
      )
      arm.rotation.z += s * 0.23 * attack
      elbow.rotation.x -= 0.38 * attack
      hand.rotation.set(0.32 + 0.29 * s * tilt, 0, s * 0.12)
    }
    return head.getWorldPosition(anchor)
  }
}
