import * as T from 'three'
import { grid } from './level.js'
import { config as c } from './config.js'

export function randomStream(seed = 175) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 4294967296
  }
}
export function surface(w, h, paint) {
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  paint(canvas.getContext('2d'), w, h)
  const texture = new T.CanvasTexture(canvas)
  texture.anisotropy = 4
  return texture
}
// Red = mottled plaster, green = fine grain, blue = damp streaks.
function wearMap() {
  const r = randomStream()
  const texture = surface(1024, 1024, (ctx, w, h) => {
    const img = ctx.createImageData(w, h)
    const levels = [4, 8, 16, 32, 64, 128, 256].map((n) => ({
      n,
      values: Float32Array.from({ length: n * n }, () => r() - 0.5),
    }))
    function noise({ n, values }, u, v) {
      const x = u * n,
        y = v * n,
        i = Math.floor(x),
        j = Math.floor(y)
      const a = x - i,
        b = y - j
      const i1 = (i + 1) % n,
        j1 = (j + 1) % n
      return (
        (values[j * n + i] * (1 - a) + values[j * n + i1] * a) * (1 - b) +
        (values[j1 * n + i] * (1 - a) + values[j1 * n + i1] * a) * b
      )
    }
    for (let x = 0; x < w; x++) {
      const drip = 0.4 + r() * 0.6
      for (let y = 0; y < h; y++) {
        let v = 0,
          stain = 0
        for (const l of levels) {
          v += noise(l, x / w, y / h)
          stain += noise(l, x / w, (y / h) * 0.19)
        }
        const k = (y * w + x) * 4
        img.data[k] = 150 + v * 60
        img.data[k + 1] = r() * 255
        img.data[k + 2] = Math.max(0, stain + 0.08) * drip * 205
        img.data[k + 3] = 255
      }
    }
    ctx.putImageData(img, 0, 0)
    for (let i = 0; i < 2500; i++) {
      const x = r() * w,
        y = r() * h
      ctx.fillStyle = 'rgba(52,80,124,' + r() * 0.63 + ')'
      ctx.fillRect(x, y, r() * 3, 1 + r() ** 5 * 51)
    }
    for (let i = 0; i < 140; i++) {
      let x = r() * w,
        y = r() * h
      ctx.beginPath()
      ctx.moveTo(x, y)
      for (let j = 0; j < 9; j++) {
        x += r() * 14 - 6
        y += r() * 8
        ctx.lineTo(x, y)
      }
      ctx.strokeStyle = 'rgba(25,36,83,.49)'
      ctx.stroke()
    }
  })
  texture.wrapS = texture.wrapT = T.RepeatWrapping
  return texture
}
export function hospitalMaterial(lamps) {
  const wear = wearMap(),
    extent = 32 * c.cell
  // Bake contact darkening and the fluorescent reflections once per floor.
  const lighting = surface(1024, 1024, (ctx, w, h) => {
    ctx.fillStyle = '#ff0000'
    ctx.fillRect(0, 0, w, h)
    ctx.scale(w / 32, h / 32)
    for (const [z, row] of grid.entries())
      for (const [x, t] of [...row].entries()) {
        if ('.PDE'.includes(t)) continue
        const size = t === 'W' ? 0.69 : t === '#' ? 1 : 0.9
        for (let j = 1; j <= 12; j++) {
          const d = size + j * 0.06
          ctx.fillStyle = 'rgba(0,0,0,' + (0.17 - j * 0.011) + ')'
          ctx.fillRect(x - d / 2, z - d / 2, d, d)
        }
      }
    ctx.globalCompositeOperation = 'lighter'
    for (const l of lamps) {
      const x = l.x / c.cell,
        y = l.z / c.cell
      const pool = ctx.createRadialGradient(x, y, 0, x, y, 1.35)
      pool.addColorStop(0, l.warm ? '#00006a' : '#006a00')
      pool.addColorStop(1, '#000000')
      ctx.fillStyle = pool
      ctx.fillRect(x - 1.35, y - 1.35, 2.7, 2.7)
      for (let i = 1; i <= 15; i++) {
        const d = i * 0.038
        ctx.fillStyle = l.warm ? '#000010' : '#001000'
        ctx.fillRect(x - 0.37 - d / 2, y - 0.05 - d / 2, 0.74 + d, 0.1 + d)
      }
    }
  })
  lighting.flipY = false
  const material = new T.MeshPhongMaterial({
    shininess: 38,
    specular: 0x444747,
  })
  material.onBeforeCompile = (shader) => {
    shader.uniforms.wear = { value: wear }
    shader.uniforms.lightAtlas = { value: lighting }
    const vars = 'varying vec3 pos; varying vec3 axis;\n'
    shader.vertexShader =
      vars +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
 pos=(instanceMatrix*vec4(position,1.)).xyz;
 axis=abs(normalize(mat3(instanceMatrix)*normal));`,
      )
    shader.fragmentShader =
      vars +
      'uniform sampler2D wear,lightAtlas;\n' +
      shader.fragmentShader
        .replace(
          '#include <color_fragment>',
          `#include <color_fragment>
 vec2 st=axis.y>.5?pos.xz:vec2(axis.x>.5?pos.z:pos.x,pos.y);
 vec3 a=texture2D(wear,st/vec2(4.9,3.27)).rgb;
 vec3 b=texture2D(wear,st*.77).rgb;
 float m=clamp(.47+.6*a.r+.28*b.r+.16*(b.g-.5),.12,1.12);
 float grime=clamp(a.b*.47+max(0.,.47-b.r)*.7,0.,.9);
 bool floorTile=pos.y<.015 && axis.y>.5;
 if(!floorTile){
 float edge=smoothstep(2.45,3.25,pos.y)+1.-smoothstep(0.,.62,pos.y);
 grime+=edge*(.35+.45*a.b);
 if(axis.y<.5){
 float damage= .55*a.r+.38*b.r-.28*a.b+.15*(b.g-.5);
 float chips=1.-smoothstep(.185,.215,damage);
 diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.12,.095,.071)*(.45+b.g),chips);
 m*=.77+.37*smoothstep(.18,.73,damage);
 }
 m*=.73+.27*smoothstep(.0,.115,abs(pos.y-.96));
 }
 diffuseColor.rgb*=mix(vec3(m),vec3(.23,.139,.09),clamp(grime,0.,.93));
 if(floorTile)diffuseColor.rgb*=texture2D(lightAtlas,pos.xz/${extent.toFixed(3)}).r;`,
        )
        .replace(
          '#include <opaque_fragment>',
          `
 if(floorTile){
 vec3 view=pos-cameraPosition;
 float wet=smoothstep(.46,.54,.7*a.r+.3*b.r-.16*a.b);
 vec2 reflected=pos.xz+view.xz*3.09/max(.1,-view.y)+vec2(a.g-.5,b.g-.5)*mix(.95,.19,wet);
 vec2 glint=texture2D(lightAtlas,reflected/${extent.toFixed(3)}).gb;
 float polish=clamp((a.r+b.r-.7)*1.55,0.,1.)*(.2+.8*a.g)*mix(.27,1.75,wet);
 outgoingLight*=1.-.28*wet;
 outgoingLight+=vec3(.002,.004,.006)*wet*(1.-abs(normalize(view).y));
 outgoingLight+=.24*polish*(vec3(.21,.31,.33)*glint.x+vec3(.36,.17,.07)*glint.y);
 }
 #include <opaque_fragment>`,
        )
  }
  return material
}
