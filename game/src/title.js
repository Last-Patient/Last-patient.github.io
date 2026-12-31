import * as T from 'three'
import { config as c } from './config.js'
import { randomStream, surface } from './surfaces.js'

// Painted title made from system type with pitting and scored lettering.
export function lettering() {
  const r = randomStream(607)
  const texture = surface(1120, 960, (ctx, w, h) => {
    ctx.font = '900 500px Impact, "Arial Black", Arial, sans-serif'
    for (const [i, text] of ['LAST', 'PATIENT'].entries()) {
      const bounds = ctx.measureText(text)
      ctx.save()
      ctx.translate(10, i * 478 + 451)
      ctx.scale(1096 / bounds.width, 435 / bounds.actualBoundingBoxAscent)
      ctx.fillStyle = i ? '#d3ccbb' : '#ece8dc'
      ctx.fillText(text, 0, 0)
      ctx.restore()
    }
    ctx.globalCompositeOperation = 'source-atop'
    for (let i = 0; i < 700; i++) {
      const x = r() * w,
        y = r() * h,
        size = 4 + r() * 66
      const g = ctx.createRadialGradient(x, y, 1, x, y, size)
      g.addColorStop(0, 'rgba(40,19,10,' + r() * 0.32 + ')')
      g.addColorStop(1, 'rgba(35,12,9,0)')
      ctx.fillStyle = g
      ctx.fillRect(x - size, y - size, 2 * size, 2 * size)
    }
    ctx.globalCompositeOperation = 'destination-out'
    for (let i = 0; i < 24000; i++) {
      ctx.fillStyle = 'rgba(0,0,0,' + r() + ')'
      ctx.fillRect(r() * w, r() * h, r() ** 4 * 6 + 0.5, r() ** 4 * 7 + 0.5)
    }
    for (let i = 0; i < 300; i++) {
      let x = r() * w,
        y = r() * h
      ctx.beginPath()
      ctx.moveTo(x, y)
      for (let k = 0; k < 10; k++) {
        x += r() * 5 - 2.8
        y += r() * 10
        ctx.lineTo(x, y)
      }
      ctx.strokeStyle = 'rgba(0,0,0,' + r() * 0.76 + ')'
      ctx.lineWidth = r() * 2
      ctx.stroke()
    }
  })
  document.getElementById('logo').src = texture.image.toDataURL()
  texture.dispose()
  const noise = surface(190, 190, (ctx, w, h) => {
    const pixels = ctx.createImageData(w, h)
    for (let i = 0; i < w * h; i++) {
      const shade = Math.floor(r() * 256)
      pixels.data.set([shade, shade, shade, 255], i * 4)
    }
    ctx.putImageData(pixels, 0, 0)
  })
  document.getElementById('static').style.backgroundImage =
    'url(' + noise.image.toDataURL() + ')'
  noise.dispose()
}

export function titleScene(scene, camera, pose, lights) {
  const stage = new T.Group()
  scene.add(stage)
  const x = 14 * c.cell,
    z = 18 * c.cell
  const rim = new T.PointLight(0xff250c, 12, 6)
  const key = new T.PointLight(0xa7dcdd, 2.1, 4)
  stage.add(rim, key)
  const body = { mode: 'PATROL', travel: 0, x: 0, z: 0, yaw: 0 }
  const random = randomStream(39)
  const dust = []
  for (let i = 0; i < 460; i++)
    dust.push(x + random() * 6, 0.2 + random() * 3, z + random() * 4 - 2)
  const particles = new T.BufferGeometry()
  particles.setAttribute('position', new T.Float32BufferAttribute(dust, 3))
  const motes = new T.Points(
    particles,
    new T.PointsMaterial({
      color: 0xffdfbc,
      size: 0.005,
      transparent: true,
      opacity: 0.45,
      depthWrite: false,
    }),
  )
  stage.add(motes)
  return {
    hide() {
      stage.visible = false
    },
    draw(time) {
      stage.visible = true
      const sway = Math.sin(time * c.menuDrift)
      const width = Math.min(camera.aspect, 2.1)
      camera.position.set(
        x,
        1.41 + 0.013 * sway,
        z - 0.55 + 0.018 * Math.cos(time * 0.27),
      )
      camera.rotation.set(0.02, -Math.PI / 2 + 0.018 * sway, -0.023, 'YXZ')
      const distance = 1.58
      body.x = x + distance
      body.z = z - 0.55 + 0.49 * width
      body.yaw =
        -Math.PI / 2 -
        Math.atan2(body.z - camera.position.z, distance) * 0.84 +
        0.07 * Math.sin(time * 0.57)
      pose(body, time)
      lights(time, camera.position)
      rim.position.set(body.x + 1.12, 2.13, body.z + 0.84)
      rim.intensity = c.menuRim * (1 + 0.065 * Math.sin(time * 2.1))
      key.position.set(body.x - 1.23, 2.33, body.z - 0.53)
      motes.position.y = 0.17 * Math.sin(time * 0.48)
      motes.position.z = 0.22 * sway
    },
  }
}
