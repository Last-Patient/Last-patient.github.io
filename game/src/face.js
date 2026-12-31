import * as T from 'three'
import { randomStream } from './surfaces.js'

// The face is a single deforming surface. Each horizontal ring has a pair of
// separate lip edges at the mouth, joined again beyond the corners.
export function sculptFace(head, skin, bake, line, oval) {
  const r = randomStream(1972),
    segments = 192,
    rows = 156,
    lip = 50
  const pos = [],
    opened = [],
    col = [],
    uv = [],
    index = []
  const gaussian = (x, y) => Math.exp(-x * x - y * y)
  const clamp = T.MathUtils.clamp
  const sockets = new T.MeshPhongMaterial({
    color: 0x090708,
    specular: 0x151111,
  })
  const throat = new T.MeshBasicMaterial({ color: 0x090305 })
  const ivory = new T.MeshPhongMaterial({
    color: 0x938066,
    map: skin.map,
    specular: 0x5b4837,
  })
  const root = new T.Group()
  head.add(root)
  for (let j = 0; j <= rows; j++) {
    const lower = j <= lip
    const v = lower
      ? -0.174 + (0.09 * j) / lip
      : -0.084 + (0.298 * (j - lip - 1)) / (rows - lip - 1)
    const height = (v - 0.02) / 0.194
    const ring = Math.sqrt(Math.max(0.000001, 1 - height * height))
    for (let i = 0; i <= segments; i++) {
      const angle = 2 * Math.PI * (i / segments - 0.5),
        front = Math.max(0, Math.cos(angle))
      const x =
          Math.sin(angle) * ring * 0.138 * (1 - 0.14 * clamp(-v * 9, 0, 1)),
        u = Math.abs(x)
      const asym = x > 0 ? 1 : -1
      const eyeY = 0.021 + 0.004 * asym - 0.13 * (u - 0.05)
      const mouth = Math.sqrt(Math.max(0, 1 - (u / 0.054) ** 2)) * front
      const pull = Math.exp(-Math.abs(v + 0.084) * 18) * front
      const y =
        v +
        pull * (0.006 * Math.sin(x * 26) + 0.006 * Math.sin(x * 68)) +
        (lower ? -0.018 : 0.014) * mouth * pull
      const e = (a, b, w, h) => gaussian((u - a) / w, (y - b) / h) * front
      const socket = e(0.052, eyeY, 0.034, 0.024)
      const brow = e(0.051, 0.052 - 0.28 * (u - 0.05), 0.041, 0.013)
      const lid = e(0.052, eyeY - 0.014, 0.026, 0.004)
      const cheek = e(0.081, -0.014, 0.034, 0.017)
      const hollow = e(0.085, -0.063, 0.029, 0.042)
      const nose =
        e(0, -0.016, 0.013, 0.046) + 0.62 * e(0.006, -0.029, 0.019, 0.011)
      const nostril = e(0.013, -0.036, 0.006, 0.0045)
      const crease = e(
        0.026 + Math.max(0, -y - 0.03) * 0.62,
        -0.059,
        0.004,
        0.042,
      )
      const lips =
        Math.exp(-Math.abs(v + 0.084) * 140) *
        front *
        clamp((0.064 - u) * 100, 0, 1)
      const bruising =
        e(0.055, -0.002, 0.043, 0.041) + 0.62 * e(0.045, -0.091, 0.05, 0.051)
      const seam =
        e(0.056 + 0.21 * y + 0.003 * Math.sin(y * 170), 0.108, 0.0028, 0.065) *
        (x < 0 ? 1 : 0)
      const grooves =
        Math.sin(y * 692 + Math.sin(x * 47) * 2 + 0.6 * Math.cos(x * 105)) *
        e(0.045, 0.092, 0.07, 0.023)
      const streaks =
        Math.pow(
          0.5 +
            0.5 *
              Math.sin(x * 427 + 0.86 * Math.cos(y * 70) + Math.sin(y * 37)),
          4,
        ) * e(0.05, -0.036, 0.03, 0.051)
      const shade = Math.max(
        0.014,
        1 -
          0.4 * bruising -
          0.92 * socket -
          0.44 * hollow -
          0.63 * crease -
          0.4 * streaks -
          0.8 * nostril -
          0.62 * seam -
          0.56 * lips +
          0.13 * grooves,
      )
      const red = clamp(seam + lips + 0.5 * streaks + 0.36 * bruising, 0, 1)
      col.push(
        shade * (1 + 0.19 * red),
        shade * (1 - 0.73 * red),
        shade * (1 - 0.59 * red),
      )
      const z =
        Math.cos(angle) * ring * 0.162 -
        0.019 +
        0.033 * e(0, -0.098, 0.063, 0.08) +
        0.013 * brow -
        0.03 * socket +
        0.006 * lid +
        0.038 * nose -
        0.012 * nostril +
        0.022 * cheek -
        0.018 * hollow -
        0.006 * crease -
        0.003 * seam +
        0.007 * lips +
        0.00086 * grooves +
        0.0006 * (r() - 0.5)
      pos.push(x, y, z)
      const opening = lower
        ? clamp((-v - 0.027) / 0.057, 0, 1) * (0.68 + 0.32 * mouth) * front
        : 0
      opened.push(x - 0.012 * opening, y - opening * 0.091, z - opening * 0.016)
      uv.push(i / segments, j / rows)
      const k = pos.length / 3 - 1
      if (i && j && (j !== lip + 1 || u > 0.054 || front === 0))
        index.push(
          k - segments - 2,
          k - segments - 1,
          k,
          k - segments - 2,
          k,
          k - 1,
        )
    }
  }
  const geo = new T.BufferGeometry()
  geo.setIndex(index)
  for (const [name, data, size] of [
    ['position', pos, 3],
    ['color', col, 3],
    ['uv', uv, 2],
  ])
    geo.setAttribute(name, new T.Float32BufferAttribute(data, size))
  geo.computeVertexNormals()
  geo.morphAttributes.position = [new T.Float32BufferAttribute(opened, 3)]
  const flesh = skin.clone()
  flesh.vertexColors = true
  flesh.bumpScale = 0.0011
  flesh.specular.setHex(0x23191a)
  const mask = new T.Mesh(geo, flesh)
  mask.castShadow = mask.receiveShadow = true
  head.add(mask)
  // The mouth interior stretches behind both dental arches.
  const cavity = new T.Mesh(new T.SphereGeometry(1, 20, 16), throat)
  head.add(cavity)
  const sclera = new T.MeshPhongMaterial({
    color: 0x806e5a,
    specular: 0x99958a,
    shininess: 84,
  })
  const enamel = new T.MeshPhongMaterial({
    color: 0x645d4c,
    emissive: 0x22221b,
  })
  const glint = new T.MeshBasicMaterial({ color: 0xfce9c4 })
  const hair = new T.MeshPhongMaterial({
    color: 0x0e0b09,
    specular: 0x1d1714,
    shininess: 28,
  })
  const cap = new T.MeshPhongMaterial({ color: 0x19120f, map: skin.map })
  oval(head, cap, 0, 0.066, -0.056, 0.145, 0.17, 0.14)
  for (const side of [-1, 1]) {
    const x = 0.05 * side,
      y = 0.021 + 0.004 * side
    oval(head, sockets, x, y, 0.113, 0.026, 0.012, 0.009, -0.12 * side)
    oval(head, sclera, x, y, 0.119, 0.017, 0.0068, 0.006)
    oval(head, enamel, x, y, 0.124, 0.007, 0.007, 0.003)
    oval(head, sockets, x, y, 0.126, 0.003, 0.004, 0.0016)
    oval(head, glint, x - 0.002, y + 0.002, 0.128, 0.0016, 0.0016, 0.001)
    oval(head, skin, 0.131 * side, -0.002, -0.01, 0.018, 0.041, 0.023)
    for (let i = 0; i < 5; i++) {
      const x = side * (i + 0.5) * 0.0104
      for (const lower of [true, false]) {
        const tooth = new T.SphereGeometry(1, 9, 8)
        const points = tooth.attributes.position
        for (let j = 0; j < points.count; j++) {
          const y = points.getY(j)
          points.setY(j, Math.sign(y) * Math.abs(y) ** 0.52)
        }
        tooth
          .scale(0.0045 + r() * 0.001, 0.009 + r() * 0.006, 0.006)
          .rotateZ((r() - 0.5) * 0.49)
          .translate(
            x,
            (lower ? -0.102 : -0.07) +
              0.008 * Math.sin(x * 42) +
              (lower ? 1 : -1) * x * x * 2,
            0.143 - x * x * 4.9,
          )
        bake(lower ? root : head, ivory, tooth)
      }
    }
    // Wet, uneven locks cross the temple and veil one side of the face.
    for (let i = 0; i < 76; i++) {
      const front = i < 26
      const x = side * (0.104 + r() * 0.055)
      const z = front ? 0.096 + r() * 0.05 : 0.073 - r() * 0.18
      const end = -0.11 - r() * 0.33
      const drift = side * (r() - 0.5) * 0.048
      const edge =
        side * (front && side > 0 ? 0.048 + r() * 0.072 : 0.108 + r() * 0.037)
      line(
        head,
        hair,
        0.00036 + r() ** 2 * 0.00185,
        [side * (0.008 + r() * 0.05), 0.213 + r() * 0.02, -0.022],
        [edge * 0.72, 0.182 + r() * 0.014, z * 0.67],
        [edge, 0.098, z + 0.016],
        [edge + side * 0.018, 0.012, z + 0.007],
        [x + drift, -0.083, z + 0.005],
        [x + drift * 0.8, end, z + 0.008 + r() * 0.045],
      )
    }
  }
  const stain = new T.MeshPhongMaterial({ color: 0x280c09, specular: 0x29100c })
  for (let k = 0; k < 8; k++) {
    const x = 0.027 + r() * 0.04
    line(
      head,
      stain,
      0.00035 + r() * 0.00075,
      [x, 0.009, 0.129],
      [x + 0.003, -0.005, 0.132],
      [x + 0.002, -0.026 - r() * 0.033, 0.121],
    )
  }
  return (amount) => {
    mask.morphTargetInfluences[0] = amount
    root.position.set(-amount * 0.011, -amount * 0.087, -amount * 0.016)
    cavity.position.set(-0.005 * amount, -0.086 - 0.044 * amount, 0.097)
    cavity.scale.set(0.057, 0.032 + 0.05 * amount, 0.034)
  }
}
