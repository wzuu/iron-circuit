import { T, PI, vec } from './kit.js'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'
import { tank } from './model.js'
import { hangar } from './world.js'
const canvas = document.querySelector('#view')
const renderer = new T.WebGLRenderer({
  canvas,
  antialias: true,
  alpha: true,
  powerPreference: 'high-performance',
})
const gl = renderer.getContext(),
  info = gl.getExtension('WEBGL_debug_renderer_info')
export const software = !!info && /swiftshader|llvmpipe/i.test(gl.getParameter(info.UNMASKED_RENDERER_WEBGL))
renderer.shadowMap.enabled = true
renderer.shadowMap.type = T.PCFSoftShadowMap
renderer.toneMapping = T.ACESFilmicToneMapping
renderer.toneMappingExposure = 0.95
const pmrem = new T.PMREMGenerator(renderer)
const room = new RoomEnvironment()
const env = pmrem.fromScene(room, 0.03).texture
room.dispose()
pmrem.dispose()
const garage = new T.Scene(),
  eye = new T.PerspectiveCamera(36, 1, 0.1, 65)
garage.environment = env
garage.environmentIntensity = 0.21
const { dust } = hangar(garage)
const cache = new Map(),
  fieldModels = new Map()
let selected,
  spin = -0.755,
  tilt = 0.291,
  width,
  height,
  drag = false
export function select(cfg) {
  const k = [cfg.type, cfg.skin].join()
  if (selected && cache.get(k) === selected) return false
  if (selected) selected.root.visible = false
  if (!cache.has(k)) cache.set(k, tank(garage, cfg, false, true))
  selected = cache.get(k)
  selected.root.visible = true
  return true
}
export function resize() {
  width = innerWidth
  height = innerHeight
  renderer.setPixelRatio(
    Math.min(low ? 1 : 1.7, devicePixelRatio, Math.sqrt((low ? 680000 : 3000000) / (width * height))),
  )
  renderer.setSize(width, height, false)
}
window.addEventListener('resize', resize)
export function showroom(time) {
  const mobile = width <= 1000 && width < height
  const dist = Math.max(12.12, ((mobile ? 13.5 : 20.9) * height) / width)
  garage.fog.density = (0.04 * 12.12) / dist
  eye.aspect = width / height
  eye.position.set(0, 1.35 + Math.sin(tilt) * dist, Math.cos(tilt) * dist)
  eye.lookAt(0, 1.35, 0)
  eye.setViewOffset(
    width,
    height,
    -width * (mobile ? 0.05 : 0.155),
    height * (mobile ? (height < 700 ? 0.09 : 0.116) : 0.031),
    width,
    height,
  )
  eye.updateProjectionMatrix()
  selected.root.rotation.y = spin
  selected.head.rotation.y = reduced ? -0.1 : -0.12 + Math.sin(time * 0.44) * 0.057
  dust.rotation.y = time * 0.018
  dust.position.y = 0.2 * Math.sin(time * 0.25)
  plate.hidden = true
  renderer.shadowMap.enabled = true
  photograph(dist)
}
canvas.onpointerdown = (e) => {
  if (!selected || !selected.root.visible || document.body.classList.contains('playing')) return
  canvas.setPointerCapture(e.pointerId)
  drag = [e.clientX, e.clientY]
  canvas.style.cursor = 'grabbing'
}
canvas.onpointermove = (e) => {
  if (!drag) return
  spin += (e.clientX - drag[0]) * 0.009
  tilt = Math.min(0.91, Math.max(0.09, tilt + (e.clientY - drag[1]) * 0.004))
  drag = [e.clientX, e.clientY]
}
canvas.onlostpointercapture = () => {
  drag = false
  canvas.style.cursor = ''
}
export function reset() {
  spin = -0.755
  tilt = 0.291
}

import { yard } from './world.js'
import { Hz } from './sim.js'
import { glow, lit, group, ring, shadow } from './kit.js'
let field,
  cam,
  arena,
  actors = [],
  markers = [],
  effects,
  background
let low = false,
  reduced = false,
  seeded = null
export function fidelity(fast, still) {
  low = fast
  reduced = still
  renderer.shadowMap.type = fast ? T.PCFShadowMap : T.PCFSoftShadowMap
  resize()
}
function burstPool() {
  const tracks = new T.InstancedMesh(
    new T.BoxGeometry(),
    new T.MeshBasicMaterial({ transparent: true, opacity: 0.23, depthWrite: false }),
    156,
  )
  tracks.frustumCulled = false
  field.add(tracks)
  const sparks = new T.InstancedMesh(new T.BoxGeometry(), new T.MeshBasicMaterial(), 256)
  const clouds = new T.InstancedMesh(
    new T.IcosahedronGeometry(1, 0),
    new T.MeshStandardMaterial({ roughness: 1 }),
    128,
  )
  sparks.frustumCulled = clouds.frustumCulled = false
  field.add(sparks, clouds)
  const temp = new T.Object3D(),
    color = new T.Color()
  function add(m, c, x, y, z, w, h, d, angle = 0, rx = 0) {
    if (m.count >= m.instanceMatrix.count) return
    temp.position.set(x, y, z)
    temp.scale.set(w, h, d)
    temp.rotation.set(rx, angle, 0, 'YXZ')
    temp.updateMatrix()
    m.setColorAt(m.count, color.setHex(c))
    m.setMatrixAt(m.count++, temp.matrix)
  }
  return (frame, match, tick) => {
    sparks.count = clouds.count = tracks.count = 0
    for (const s of frame.shots)
      add(sparks, s.id ? 0xff4924 : 0xffe379, s.x, 0.67, s.z, 0.155, 0.145, 1.3, Math.atan2(s.vx, s.vz))
    if (!reduced) {
      const now = Math.floor(tick)
      for (let j = now - (now % 3); j > Math.max(0, now - 90); j -= 3) {
        for (let i = 0; i < 2; i++) {
          const a = match.frames[j].cars[i],
            b = match.frames[j - 1].cars[i]
          if (a.dead || b.dead || a.roll - b.roll < 0.05 || Math.hypot(a.x, a.z) < 3.8) continue
          const f = 1 - (now - j) / 90
          for (const sign of [-1, 1])
            add(
              tracks,
              0x211c16,
              a.x + sign * 0.59 * Math.cos(a.yaw),
              0.058,
              a.z - sign * 0.59 * Math.sin(a.yaw),
              f * 0.39,
              0.006,
              0.118,
              a.yaw,
            )
          if (j >= now - 12 && a.roll - b.roll > 0.145) {
            const size = (now - j) * 0.022
            add(
              clouds,
              0xb7a58d,
              a.x - Math.sin(a.yaw) * 0.93,
              0.19 + size,
              a.z - Math.cos(a.yaw) * 0.93,
              size,
              size * 0.71,
              size * 1.1,
              a.yaw,
            )
          }
        }
      }
    }
    const events = match.events
    for (let i = events.length - 1; i >= 0; i--) {
      const e = events[i],
        dt = (tick - e.tick) / Hz
      if (dt < 0) continue
      if (dt > 1.36) break
      const big = e.type === 'kill',
        hit = e.type === 'hit' || e.type === 'spark',
        fire = e.type === 'fire'
      if (!big && !hit && !fire && e.type !== 'pickup' && e.type !== 'spawn') continue
      const a = match.frames[e.tick].cars[e.id],
        x = e.x + (fire ? Math.sin(a.aim) * 2 : 0),
        z = e.z + (fire ? Math.cos(a.aim) * 2 : 0)
      if (fire && dt < 0.148) {
        const s = (1 - dt * 6) * 0.62
        add(sparks, 0xffef99, x, 0.917, z, s, s, 1.37 * s, a.aim, dt * 11)
      }
      if (reduced) continue
      if (dt < (big ? 0.85 : 0.37))
        for (let j = 0; j < (big ? 29 : 9); j++) {
          const ang = j * 2.39 + e.tick,
            r = dt * (4 + (j % 6)),
            y = 0.68 + dt * (2 + (j % 7)) - dt * dt * 14
          if (y < 0) continue
          const c = e.type === 'pickup' || e.type === 'spawn' ? 0x43fada : j % 2 ? 0xffbc22 : 0xfff1a4
          add(
            sparks,
            c,
            x + r * Math.cos(ang),
            y,
            z + r * Math.sin(ang),
            0.075,
            0.083,
            0.32,
            PI / 2 - ang,
            dt * 6,
          )
        }
      if (big || fire || hit)
        for (let j = 0; j < (big ? 15 : 4); j++) {
          const f = dt / (big ? 1.32 : 0.55)
          if (f > 1) continue
          const size = (big ? 0.79 : 0.234) * (1 - f) * (0.64 + Math.sin(j) * 0.25 + f)
          const r = (0.27 + f * 1.65) * (big ? 1 : 0.4)
          add(
            clouds,
            big && dt < 0.28 ? (j % 2 ? 0xffc42c : 0xff5617) : fire ? 0xc1b39e : j % 2 ? 0x4c4945 : 0x70655b,
            x + r * Math.sin(j * 3),
            0.86 + f * (1 + (j % 4)),
            z + r * Math.cos(j * 3),
            size,
            size,
            size,
            j,
            j + f,
          )
        }
    }
    for (const m of [tracks, sparks, clouds]) {
      m.instanceMatrix.needsUpdate = true
      if (m.instanceColor) m.instanceColor.needsUpdate = true
    }
  }
}
const fields = new Map()
let active = -1
function initField(id) {
  if (active === id) return
  active = id
  stamp = ''
  if (fields.has(id)) {
    ;({ field, arena, background, markers, effects, actors } = fields.get(id))
    return
  }
  markers = []
  actors = []
  field = new T.Scene()
  field.environment = env
  field.environmentIntensity = 0.26
  cam = new T.OrthographicCamera(-1, 1, 1, -1, 0.1, 120)
  arena = yard(field, id)
  background = field.background
  effects = burstPool()
  for (let i = 0; i < 2; i++) {
    const m = group(field),
      c = lit(i ? 0xff3925 : 0xffbf0d, 1.2)
    ring(m, c, 0, 0.146, 0, 1.36, 0.097)
    const aura = glow(m, i ? 0xff2605 : 0xffbc03, 0, 0.58, 0, 3.8, 3.8, 0.29)
    const halo = ring(m, lit(0x84e7ff), 0, 0.18, 0, 1.52, 0.086)
    const light = arena.sun.position
    const contact = shadow(m, (-light.x / light.y) * 0.68, 0.122, (-light.z / light.y) * 0.68, 3.8, 4.4, 0.74)
    markers.push({ m, aura, halo, contact })
  }
  fields.set(id, { field, arena, background, markers, effects, actors })
}
export function enter(match) {
  initField(match.map)
  if (seeded === match) return
  for (const a of actors) a.root.visible = false
  actors = match.configs.map((cfg, i) => {
    const k = [active, cfg.type, cfg.skin, i, software || low].join()
    if (!fieldModels.has(k)) fieldModels.set(k, tank(field, cfg, !!i, false, software || low))
    return fieldModels.get(k)
  })
  fields.get(active).actors = actors
  seeded = match
}
function camera(cx, cz, w, h, ang) {
  cam.left = -w / 2
  cam.right = w / 2
  cam.top = h / 2
  cam.bottom = -h / 2
  cam.position.set(cx, Math.sin(ang) * 50, cz + Math.cos(ang) * 50)
  cam.lookAt(cx, 0, cz)
  cam.updateProjectionMatrix()
  cam.updateMatrixWorld()
}
export function matchView(match, tick, mode) {
  const follow = mode === 3
  const idx = Math.floor(tick),
    t = tick - idx,
    frame = match.frames[idx],
    next = match.frames[idx + 1] || frame
  const projected = []
  arena.update(frame, tick / Hz, reduced)
  effects(frame, match, tick)
  const portrait = width <= 1000 && height > width
  const coord = []
  for (let i = 0; i < 2; i++) {
    const actor = actors[i],
      a = frame.cars[i],
      b = next.cars[i],
      m = markers[i]
    actor.root.visible = !a.dead
    m.m.visible = !a.dead
    m.contact.visible = software || low
    m.contact.rotation.z = a.yaw + (b.yaw - a.yaw) * t
    m.halo.visible = !!(a.guard || a.buff)
    const interp = (k) => (a.dead || b.dead ? a[k] : a[k] + (b[k] - a[k]) * t)
    const x = interp('x'),
      z = interp('z')
    actor.root.position.set(x, 0.137, z)
    m.m.position.set(x, 0, z)
    actor.root.rotation.y = interp('yaw')
    actor.head.rotation.y = interp('aim') - interp('yaw')
    actor.gun.position.z = -0.048 * interp('kick')
    actor.hull.rotation.x = reduced ? 0 : -0.012 * a.kick
    m.aura.material.opacity = 0.24 + 0.11 * a.flash
    for (const wheel of actor.wheels) wheel.rotation.x = interp('roll') * 5
    coord.push([x, z])
  }
  const [x, z] = coord[0]
  // Ease into a follow camera. A short frame history also avoids snapping on a seek.
  const track = match.frames[Math.max(0, idx - 5)].cars[0]
  let fx = x * 0.38 + track.x * 0.62,
    fz = z * 0.38 + track.z * 0.62
  const avail = portrait ? Math.max(0.4, 1 - 365 / height) : Math.max(0.46, 1 - 182 / height)
  const zoom = follow ? (portrait ? 0.59 : 0.62) : 1
  const w =
    (portrait
      ? Math.max(
          21.3,
          ((mode === 1 ? 26 : mode === 2 ? 35 : 30) * width) / height / Math.max(0.45, 1 - 282 / height),
        )
      : Math.max(34.15, ((mode === 1 ? 17 : mode === 2 ? 22 : 20) * width) / height / avail)) * zoom
  const h = (w * height) / width,
    ang = [1.04, PI / 4, PI / 2 - 0.00001, 0.8][mode]
  if (follow) {
    // Clamp the focus before the viewport leaves the modeled yard.
    const inset = (v, span) => Math.sign(v) * Math.min(Math.abs(v), Math.max(0,span))
    fx = inset(fx, portrait ? (38-h)/2/Math.sin(ang) : (40-w)/2)
    fz = inset(fz, portrait ? (24-w)/2 : (27-h)/2/Math.sin(ang))
  }
  camera(follow ? fx : 0, (follow ? fz : 0) + (portrait ? h * 0.016 : -0.014 * h), w, h, ang)
  if (portrait) {
    const px = (follow ? fx : 0) - h * 0.012,
      pz = follow ? fz : 0
    cam.position.set(px - Math.cos(ang) * 50, Math.sin(ang) * 50, pz)
    cam.lookAt(px, 0, pz)
    cam.updateMatrixWorld()
  }
  if (software || low) cachedStage(w, h, ang, portrait, follow)
  else {
    plate.hidden = true
    arena.stage.visible = true
    field.background = background
    renderer.shadowMap.enabled = true
    renderer.render(field, cam)
  }
  for (const [x, z] of coord) {
    const pt = vec(x, 1.68, z).project(cam)
    const clearance = mode===2 ? 1.15*width/w : 0
    projected.push([((pt.x + 1) * width) / 2, ((1 - pt.y) * height) / 2-clearance])
  }
  for (const site of frame.supplies) {
    const pt = vec(site.x, 0.35, site.z).project(cam)
    projected.push([((pt.x + 1) * width) / 2, ((1 - pt.y) * height) / 2])
  }
  return projected
}
export function postcard(id = 0) {
  initField(id)
  renderer.shadowMap.enabled = true
  const moving = field.children.filter((obj) => obj !== arena.stage && !obj.isLight && obj.visible)
  moving.forEach((obj) => (obj.visible = false))
  field.background = background
  arena.stage.visible = true
  renderer.setSize(500, 270, false)
  camera(0, 0, 32, 17.28, 0.72)
  cam.position.x += 20
  cam.lookAt(0, 0, 0)
  renderer.render(field, cam)
  moving.forEach((obj) => (obj.visible = true))
  const data = canvas.toDataURL('image/jpeg', 0.91)
  resize()
  return data
}

// On software WebGL cache the immovable yard once per projection. All moving
// objects still use the same world camera, mesh animation and event clock.
const plate = document.createElement('canvas')
plate.style.cssText = 'position:fixed;left:0;top:0;pointer-events:none;transform-origin:top left'
plate.hidden = true
canvas.before(plate)
let stamp = ''
function cachedStage(w, h, ang, portrait, follow) {
  const key = [active, ang, w, h, follow, portrait, canvas.width, canvas.height].join()
  const dw = follow ? Math.max(w,portrait ? 24 : 40) : w,
    dh = follow ? Math.max(h*1.04,portrait ? 39 : 28) : h*1.04
  if (stamp !== key) {
    const staticCam = cam.clone()
    staticCam.left = -dw / 2
    staticCam.right = dw / 2
    staticCam.top = dh / 2
    staticCam.bottom = -dh / 2
    staticCam.position.copy(
      portrait
        ? vec(-Math.cos(ang) * 50, Math.sin(ang) * 50, 0)
        : vec(0, Math.sin(ang) * 50, Math.cos(ang) * 50),
    )
    staticCam.lookAt(0, 0, 0)
    staticCam.updateProjectionMatrix()
    const moving = field.children.filter((obj) => obj !== arena.stage && !obj.isLight && obj.visible)
    moving.forEach((obj) => (obj.visible = false))
    field.background = background
    arena.stage.visible = true
    renderer.shadowMap.enabled = true
    renderer.setSize((width * dw) / w, (height * dh) / h, false)
    renderer.render(field, staticCam)
    plate.width = canvas.width
    plate.height = canvas.height
    plate.getContext('2d').drawImage(canvas, 0, 0)
    moving.forEach((obj) => (obj.visible = true))
    renderer.setSize(width, height, false)
    stamp = key
  }
  field.background = null
  arena.stage.visible = false
  renderer.shadowMap.enabled = false
  plate.hidden = false
  const origin = vec(0, 0, 0).project(cam)
  plate.style.width = (width * dw) / w + 'px'
  plate.style.height = (height * dh) / h + 'px'
  plate.style.transform =
    'translate(' +
    ((1 + origin.x - dw / w) * width) / 2 +
    'px,' +
    ((1 - origin.y - dh / h) * height) / 2 +
    'px)'
  renderer.render(field, cam)
}

// A small circle of confusion behind the turntable keeps attention on the model.
const lensRT = new T.WebGLRenderTarget(1, 1, { type: T.HalfFloatType, samples: software ? 0 : 4 })
lensRT.depthTexture = new T.DepthTexture(1, 1)
const finalScene = new T.Scene(),
  screenCam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1)
const lens = new T.ShaderMaterial({
  uniforms: {
    source: { value: lensRT.texture },
    depth: { value: lensRT.depthTexture },
    stepSize: { value: new T.Vector2() },
    focus: { value: 12 },
  },
  vertexShader: 'varying vec2 coord;void main(){coord=uv; gl_Position=vec4(position.xy,0.,1.);}',
  fragmentShader: `
 uniform sampler2D source;
 uniform sampler2D depth;
 uniform vec2 stepSize;
 uniform float focus;
 varying vec2 coord;
 void main(){
   float d=texture2D(depth,coord).x;
   float z=6.5/(65.-64.9*d);
   float blur=smoothstep(2.35,7.,z-focus);
   vec3 base=texture2D(source,coord).rgb;
   vec3 acc=base;
   if(blur>.01){
    vec2 ray=vec2(1.,0.);
    for(int i=1;i<=16;i++){
      ray=mat2(-.7374,.6755,-.6755,-.7374)*ray;
      acc+=texture2D(source,coord+ray*sqrt(float(i))*.88*stepSize*blur).rgb;
    }
    base=acc/17.;
   }
   if(blur<.5){
    vec2 px=stepSize*.4;
    base=.48*base+.13*(texture2D(source,coord+px).rgb+texture2D(source,coord-px).rgb+texture2D(source,coord+vec2(px.x,-px.y)).rgb+texture2D(source,coord+vec2(-px.x,px.y)).rgb);
   }
   base*=mix(vec3(1.05,1.,.96),vec3(.71,.81,.9),blur);
   base=max(vec3(0.),base-vec3(.006));
   gl_FragColor=vec4(base,1.);
   #include <tonemapping_fragment>
   #include <colorspace_fragment>
   gl_FragColor.rgb+=.016*(fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.005837))))-.5);
 }`,
})
finalScene.add(new T.Mesh(new T.PlaneGeometry(2, 2), lens))
function photograph(dist) {
  if (software && drag) {
    const px = renderer.getPixelRatio()
    renderer.setPixelRatio(Math.min(px, Math.sqrt(176000 / (width * height))))
    renderer.shadowMap.enabled = false
    renderer.render(garage, eye)
    renderer.shadowMap.enabled = true
    return
  }
  const res = Math.min(
    low ? 1 : 1.7,
    devicePixelRatio,
    Math.sqrt((low ? 680000 : 3000000) / (width * height)),
  )
  if (renderer.getPixelRatio() !== res) renderer.setPixelRatio(res)
  if (low || !gl.getExtension('EXT_color_buffer_float')) {
    renderer.render(garage, eye)
    return
  }
  const factor = software ? Math.min(1.35, Math.sqrt(2000000 / (canvas.width * canvas.height))) : 1
  lensRT.setSize(Math.round(canvas.width * factor), Math.round(canvas.height * factor))
  lens.uniforms.focus.value = dist
  lens.uniforms.stepSize.value.set(height / 800 / width, 1 / 800)
  renderer.setRenderTarget(lensRT)
  renderer.render(garage, eye)
  renderer.setRenderTarget(null)
  renderer.render(finalScene, screenCam)
}
