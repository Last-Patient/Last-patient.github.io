import { grid } from './level.js'
import { config as c } from './config.js'
import { barriers } from './navigation.js'
export function debugView() {
  const canvas = document.createElement('canvas')
  canvas.width = 580
  canvas.height = 660
  canvas.style.cssText =
    'position:fixed;right:3vw;top:16%;width:min(32vw,55vh);z-index:5;pointer-events:none;background:#091113ee;box-shadow:0 0 0 1px #607773'
  canvas.hidden = true
  document.body.append(canvas)
  const ctx = canvas.getContext('2d')
  let last = -Infinity
  return {
    reset() {
      canvas.hidden = true
      last = -Infinity
    },
    toggle() {
      canvas.hidden = !canvas.hidden
      last = -Infinity
    },
    draw(t, m, p, s) {
      if (canvas.hidden || t - last < c.stalker.debugInterval) return
      last = t
      ctx.clearRect(0, 0, 580, 660)
      ctx.save()
      ctx.translate(10, 10)
      ctx.scale(20 / c.cell, 20 / c.cell)
      grid.forEach((row, j) =>
        [...row].forEach((ch, i) => {
          ctx.fillStyle =
            ch === '#'
              ? '#526466'
              : ch === 'L'
                ? '#7294a6'
                : ch === 'E'
                  ? '#e47a6c'
                  : '.PD'.includes(ch)
                    ? '#152223'
                    : '#2b393d'
          ctx.fillRect((i - 0.5) * c.cell, (j - 0.5) * c.cell, c.cell, c.cell)
        }),
      )
      ctx.beginPath()
      ctx.moveTo(m.x, m.z)
      for (let i = -48; i <= 48; i++) {
        const angle = m.yaw + (i * c.stalker.visionAngle) / 96
        const dx = Math.sin(angle),
          dz = Math.cos(angle)
        let lo = 0,
          hi = m.range(s)
        for (let k = 0; k < 9; k++) {
          const d = (lo + hi) / 2
          if (barriers(m, { x: m.x + dx * d, z: m.z + dz * d })) hi = d
          else lo = d
        }
        ctx.lineTo(m.x + dx * lo, m.z + dz * lo)
      }
      ctx.closePath()
      ctx.fillStyle = '#ef694744'
      ctx.fill()
      ctx.beginPath()
      ctx.arc(m.x, m.z, c.stalker.nearSight, 0, Math.PI * 2)
      ctx.strokeStyle = '#fa785b'
      ctx.lineWidth = 0.06
      ctx.stroke()
      ctx.beginPath()
      ctx.moveTo(m.x, m.z)
      for (const node of m.path) ctx.lineTo(node.x, node.z)
      ctx.strokeStyle = '#ffcf65'
      ctx.lineWidth = 0.14
      ctx.stroke()
      for (const [v, color, angle] of [
        [p, '#52fff1', p.yaw + Math.PI],
        [m, '#ff6446', m.yaw],
      ]) {
        ctx.save()
        ctx.translate(v.x, v.z)
        ctx.rotate(-angle)
        ctx.fillStyle = color
        ctx.beginPath()
        ctx.moveTo(0, 1)
        ctx.lineTo(-0.63, -0.57)
        ctx.lineTo(0.63, -0.57)
        ctx.fill()
        ctx.restore()
      }
      ctx.restore()
      ctx.fillStyle = '#fff'
      ctx.font = 'bold 25px monospace'
      ctx.fillText(m.mode + '  /  ' + m.source, 16, 591)
      ctx.font = '20px monospace'
      ctx.fillStyle = '#c2dad6'
      ctx.fillText(
        'SIGHT ' +
          (m.visible ? 'YES' : 'NO') +
          '   LOCKER ' +
          (s.hidden ? (m.seenEntry ? 'WITNESSED' : 'HIDDEN') : '—'),
        16,
        621,
      )
      ctx.fillText('CYAN YOU   RED CREATURE   GOLD PATH   [V]', 16, 648)
    },
  }
}
