import * as T from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { random } from './sim.js'
export { T }
const cache = new Map(),
  geo = new Map()
export const vec = (...a) => new T.Vector3(...a)
export const PI = Math.PI
export function mat(c, metalness = 0.27, roughness = 0.63, map = null) {
  if (c.isMaterial) return c
  const k = [c, metalness, roughness, map?.uuid].join('/')
  if (!cache.has(k)) cache.set(k, new T.MeshStandardMaterial({ color: c, metalness, roughness, map }))
  return cache.get(k)
}
export function lit(color, n = 1) {
  const k = 'light' + color + '-' + n
  if (!cache.has(k)) cache.set(k, new T.MeshBasicMaterial({ color: new T.Color(color).multiplyScalar(n) }))
  return cache.get(k)
}
export function tex(w, h, draw) {
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  draw(canvas.getContext('2d'), w, h)
  const t = new T.CanvasTexture(canvas)
  t.colorSpace = T.SRGBColorSpace
  t.anisotropy = 4
  return t
}
export function label(text, fg = '#fff5d5', bg = '', ratio = 2) {
  const t = tex(512, Math.round(512 / ratio), (c, w, h) => {
    if (bg) {
      c.fillStyle = bg
      c.fillRect(0, 0, w, h)
    }
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    c.font = '1000 ' + h * 1.14 + 'px Arial, sans-serif'
    c.fillStyle = fg
    c.fillText(text, w / 2, h * 0.54, w * 0.96)
  })
  return new T.MeshStandardMaterial({
    map: t,
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
  })
}
function place(p, m, x, y, z) {
  m.position.set(x, y, z)
  p.add(m)
  return m
}
export const group = (p, x = 0, y = 0, z = 0) => place(p, new T.Group(), x, y, z)
export function mesh(p, g, c, x = 0, y = 0, z = 0) {
  const m = place(p, new T.Mesh(g, mat(c)), x, y, z)
  m.castShadow = m.receiveShadow = !m.material.transparent && !m.material.isMeshBasicMaterial
  return m
}
function geometry(k, fn) {
  if (!geo.has(k)) geo.set(k, fn())
  return geo.get(k)
}
export function box(p, c, x, y, z, w, h, d, r = 0) {
  const g = r
    ? geometry([w, h, d, r].join(), () => new RoundedBoxGeometry(w, h, d, 1, r))
    : geometry('box', () => new T.BoxGeometry())
  const m = mesh(p, g, c, x, y, z)
  if (!r) m.scale.set(w, h, d)
  return m
}
export function cyl(p, c, x, y, z, r, h, n = 24, axis = 'y', taper = 1) {
  const m = mesh(
    p,
    geometry('c' + n + '-' + taper, () => new T.CylinderGeometry(taper, 1, 1, n)),
    c,
    x,
    y,
    z,
  )
  m.scale.set(r, h, r)
  if (axis === 'x') m.rotation.z = -PI / 2
  if (axis === 'z') m.rotation.x = PI / 2
  return m
}
export function ring(p, c, x, y, z, r, t, h = 0, n = 96) {
  const m = mesh(
    p,
    geometry('ring' + [r, t, n].join(), () => new T.RingGeometry(r - t, r, n)),
    c,
    x,
    y + h,
    z,
  )
  m.rotation.x = -PI / 2
  m.castShadow = false
  return m
}
export function plane(p, c, x, y, z, w, h, rx = 0, ry = 0) {
  const m = mesh(
    p,
    geometry('plane', () => new T.PlaneGeometry()),
    c,
    x,
    y,
    z,
  )
  m.scale.set(w, h, 1)
  m.rotation.set(rx, ry, 0, 'YXZ')
  m.castShadow = false
  return m
}
export function beam(p, c, a, b, w, d = w) {
  const dir = vec(...b).sub(vec(...a))
  const m = box(p, c, ...a.map((v, i) => (v + b[i]) / 2), w, dir.length(), d)
  m.quaternion.setFromUnitVectors(vec(0, 1, 0), dir.normalize())
  return m
}
export function wire(p, c, points, r) {
  const curve = new T.CatmullRomCurve3(points.map((point) => vec(...point)))
  return mesh(p, new T.TubeGeometry(curve, points.length * 5, r, 8), c)
}
// Collapse static parts in the local coordinate system of their articulation.
export function bake(root) {
  root.updateWorldMatrix(true, true)
  const inv = root.matrixWorld.clone().invert(),
    sets = new Map(),
    sources = []
  root.traverse((m) => {
    if (!m.isMesh || m.material.transparent || m.userData.keep) return
    const k = m.material.uuid + Number(m.castShadow)
    if (!sets.has(k)) sets.set(k, { items: [], sample: m })
    sets.get(k).items.push(m)
  })
  for (const { items, sample } of sets.values()) {
    if (items.length === 1) continue
    const geos = items.map((m) => {
      const g = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone()
      g.applyMatrix4(inv.clone().multiply(m.matrixWorld))
      sources.push(m)
      return g
    })
    const g = mergeGeometries(geos, false),
      o = mesh(root, g, sample.material)
    o.castShadow = sample.castShadow
    o.userData.baked = true
    geos.forEach((t) => t.dispose())
  }
  sources.forEach((m) => m.removeFromParent())
  return root
}
export function free(root) {
  root.traverse((m) => {
    if (m.userData.baked) m.geometry.dispose()
  })
  root.removeFromParent()
}
export function grit(size = 512, pits = 600, stripe = false) {
  return tex(size, size, (c, w, h) => {
    const rnd = random(187)
    c.fillStyle = '#eee'
    c.fillRect(0, 0, w, h)
    for (let i = 0; i < 180; i++) {
      const x = rnd() * w,
        y = rnd() * h,
        r = 10 + rnd() * 90,
        g = c.createRadialGradient(x, y, 0, x, y, r)
      g.addColorStop(0, 'rgba(63,55,49,.059)')
      g.addColorStop(1, 'rgba(90,85,70,0)')
      c.fillStyle = g
      c.fillRect(x - r, y - r, r * 2, r * 2)
    }
    if (stripe) {
      c.fillStyle = '#272720'
      for (let i = -1; i < 5; i++) {
        c.beginPath()
        c.moveTo(i * 128, 0)
        c.lineTo(i * 128 + 63, 0)
        c.lineTo(i * 128 - 40, h)
        c.lineTo(i * 128 - 103, h)
        c.fill()
      }
    }
    for (let i = 0; i < pits; i++) {
      let x = rnd() * w,
        y = rnd() * h
      c.fillStyle = rnd() > 0.3 ? '#241f166b' : '#ffffffae'
      c.fillRect(x, y, rnd() * 6, rnd() * 2)
    }
    const pixels = c.getImageData(0, 0, w, h)
    for (let i = 0; i < pixels.data.length; i += 4) {
      let a = (rnd() - 0.5) * 38
      for (let j = 0; j < 3; j++) pixels.data[i + j] += a
    }
    c.putImageData(pixels, 0, 0)
  })
}
export const paint = grit(),
  stripes = mat(0xffb521, 0.17, 0.6, grit(512, 600, true))
export const black = mat(0x171d21, 0.35, 0.68),
  rubber = mat(0x101419, 0.05, 0.92),
  iron = mat(0x3e474b, 0.6, 0.46),
  steel = mat(0x788589, 0.7, 0.42),
  edge = mat(0xabb0ac, 0.69, 0.32),
  gold = mat(0xe6931b, 0.28, 0.52),
  white = mat(0xeae3cb, 0.2, 0.6),
  aqua = lit(0x66eeff, 1.9),
  amber = lit(0xffac37, 2),
  red = lit(0xff4821, 1.6)
const fade = tex(256, 256, (c, w, h) => {
  const g = c.createRadialGradient(128, 128, 0, 128, 128, 128)
  g.addColorStop(0, '#fff')
  g.addColorStop(0.38, '#ffffffaa')
  g.addColorStop(1, '#ffffff00')
  c.fillStyle = g
  c.fillRect(0, 0, w, h)
})
export function shadow(p, x, y, z, w, d, opacity = 0.85) {
  return plane(
    p,
    new T.MeshBasicMaterial({ map: fade, transparent: true, depthWrite: false, color: 0x030507, opacity }),
    x,
    y,
    z,
    w,
    d,
    -PI / 2,
  )
}
export function glow(p, c, x, y, z, w, h, o = 0.6) {
  const s = place(
    p,
    new T.Sprite(
      new T.SpriteMaterial({
        map: fade,
        transparent: true,
        depthWrite: false,
        color: c,
        opacity: o,
        blending: T.AdditiveBlending,
      }),
    ),
    x,
    y,
    z,
  )
  s.scale.set(w, h, 1)
  return s
}
