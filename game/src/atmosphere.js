import * as T from 'three'
import { randomStream } from './surfaces.js'
import { config as c } from './config.js'

// Dust occupies a small volume around the player. Only the part illuminated
// by the torch contributes. Opaque surfaces occlude it with the depth buffer.
export function atmosphere(scene, camera) {
  const r = randomStream(64),
    settings = c.visuals
  const geometry = new T.BufferGeometry()
  const positions = new Float32Array(settings.dustCount * 3)
  for (let i = 0; i < positions.length; i++) positions[i] = r()
  geometry.setAttribute('position', new T.BufferAttribute(positions, 3))
  const shader = new T.ShaderMaterial({
    uniforms: {
      clock: { value: 0 },
      origin: { value: new T.Vector3() },
      direction: { value: new T.Vector3() },
    },
    vertexShader: `uniform float clock;uniform vec3 origin,direction;
 varying float intensity;
 void main(){
 vec3 p=position*vec3(10.,3.25,10.)+vec3(sin(clock*3.+position.y*51.)*.08,clock,cos(clock*2.+position.z*19.)*.1);
 p.xz=mod(p.xz-origin.xz+5.,10.)-5.+origin.xz;
 p.y=mod(p.y,3.25);
 vec3 rel=p-origin;
 float d=length(rel);
 intensity=smoothstep(.94,.995,dot(normalize(rel),direction))*(1.-smoothstep(2.,5.,d))*smoothstep(.2,.7,d)*.48;
 gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
 gl_PointSize=clamp(4.5/max(.1,d),1.,5.);
 }`,
    fragmentShader: `varying float intensity;
 void main(){gl_FragColor=vec4(.94,.92,.76,intensity*(1.-smoothstep(.05,.5,length(gl_PointCoord-.5))));}`,
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
  })
  const dust = new T.Points(geometry, shader)
  dust.frustumCulled = false
  scene.add(dust)
  const grain = document.getElementById('grain')
  grain.style.backgroundImage =
    document.getElementById('static').style.backgroundImage
  grain.style.opacity = settings.grain
  return (run) => {
    dust.visible = !!run?.inventory.on && run.mode === 'playing'
    grain.hidden = run?.mode !== 'playing'
    if (!dust.visible) return
    shader.uniforms.clock.value = run.elapsed * settings.dustDrift
    shader.uniforms.origin.value.copy(camera.position)
    camera.getWorldDirection(shader.uniforms.direction.value)
  }
}
