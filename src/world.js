import {
  T,
  PI,
  vec,
  mat,
  mesh,
  group,
  box,
  cyl,
  plane,
  beam,
  wire,
  lit,
  label,
  bake,
  shadow,
  glow,
  paint,
  stripes,
  black,
  rubber,
  iron,
  steel,
  edge,
  white,
  aqua,
  amber,
  red,
  gold,
  ring,
  tex,
  grit,
} from './kit.js'
import { maps, radius, random } from './sim.js'
const wall = mat(0x465059, 0.37, 0.78, paint),
  crete = mat(0xc8b99c, 0.08, 0.91, paint),
  rust = mat(0xb24e2d, 0.31, 0.74, paint),
  zinc = mat(0x647e85, 0.52, 0.52, paint),
  yellow = mat(0xf8a912, 0.21, 0.65, paint)
function floorTex(sand) {
  const t = tex(1536, 1024, (c, w, h) => {
    const rnd = random(sand ? 613 : 13)
    c.fillStyle = sand ? '#b4a893' : '#4c565a'
    c.fillRect(0, 0, w, h)
    for (let i = 0; i < (sand ? 55 : 600); i++) {
      const x = rnd() * w,
        y = rnd() * h,
        r = 10 + rnd() * 103,
        g = c.createRadialGradient(x, y, 0, x, y, r)
      g.addColorStop(0, rnd() < 0.64 ? '#241d1947' : '#ffc78422')
      g.addColorStop(1, '#28242100')
      c.fillStyle = g
      c.fillRect(x - r, y - r, r * 2, r * 2)
    }
    for (let x = 0; x < w; x += 192)
      for (let y = 0; y < h; y += 128) {
        c.fillStyle = 'rgba(6,8,7,' + (0.03 + rnd() * (sand ? 0.035 : 0.12)) + ')'
        c.fillRect(x, y, 192, 128)
        c.strokeStyle = sand ? '#16151545' : '#1615159f'
        c.lineWidth = 2
        c.strokeRect(x, y, 192, 128)
        c.strokeStyle = '#e2d6c85c'
        c.lineWidth = 1
        c.strokeRect(x + 2, y + 2, 189, 125)
        for (let a of [7, 185])
          for (let b of [7, 121]) {
            c.fillStyle = '#191c1eaa'
            c.fillRect(x + a, y + b, 3, 3)
          }
        if (rnd() < 0.27) {
          c.strokeStyle = '#2e292550'
          c.beginPath()
          c.moveTo(x, y)
          for (let i = 1; i < 13; i++) c.lineTo(x + i * 7 + rnd() * 14, y + i * 7 + rnd() * 12)
          c.stroke()
        }
      }
    for (let i = 0; i < 14000; i++) {
      c.fillStyle = rnd() > 0.5 ? '#1114103a' : '#ffffef37'
      c.fillRect(w * rnd(), h * rnd(), rnd() * 7, rnd() * 2)
    }
    const img = c.getImageData(0, 0, w, h)
    for (let i = 0; i < img.data.length; i += 4) {
      const f = (rnd() - 0.5) * 43
      for (let j = 0; j < 3; j++) img.data[i + j] += f
    }
    c.putImageData(img, 0, 0)
  })
  t.wrapS = t.wrapT = T.RepeatWrapping
  t.repeat.set(2, 2)
  return mat(0xffffff, sand ? 0.07 : 0.44, sand ? 0.94 : 0.54, t)
}
function lights(scene, arena) {
  scene.background = new T.Color(arena ? 0x918573 : 0x182732)
  scene.fog = new T.FogExp2(arena ? 0xd4c59f : 0x162330, arena ? 0.005 : 0.045)
  scene.add(new T.HemisphereLight(arena ? 0xffefda : 0xc2dcff, 0x92745f, arena ? 1.27 : 0.42))
  const sun = new T.DirectionalLight(arena ? 0xffedc4 : 0xffe6bf, arena ? 2.45 : 4.3)
  sun.position.set(...(arena ? [-13, 20, 10] : [-4, 7, 4]))
  sun.castShadow = true
  const r = arena ? 22 : 7
  Object.assign(sun.shadow.camera, { left: -r, right: r, top: r, bottom: -r, near: 0.1, far: 60 })
  sun.shadow.mapSize.set(2048, 2048)
  sun.shadow.bias = -0.00032
  sun.shadow.normalBias = 0.018
  sun.shadow.radius = 3
  scene.add(sun)
  const fill = new T.DirectionalLight(0xb4dcff, arena ? 0.48 : 2.3)
  fill.position.set(1, 4, -5)
  scene.add(fill)
  if (!arena) {
    for (const [x, y, z, c, p] of [
      [4, 3.8, 1, 0xffda93, 59],
      [-3, 5, -4, 0xbce8ff, 78],
      [-4, 2, 4, 0xffefd7, 12],
    ]) {
      const l = new T.PointLight(c, p, 11)
      l.position.set(x, y, z)
      scene.add(l)
    }
  }
  return sun
}
function crate(p, x, y, z, s, c = iron) {
  const g = group(p, x, y, z)
  box(g, c, 0, s * 0.44, 0, s, s * 0.88, s, 0.042)
  for (const i of [-1, 1]) {
    box(g, black, i * s * 0.29, s * 0.44, 0, s * 0.085, s * 0.91, s * 1.04)
    box(g, steel, 0, s * (0.42 + 0.32 * i), 0, s * 1.025, 0.046, s * 1.026)
  }
  box(g, white, 0, s * 0.49, s * 0.506, s * 0.31, s * 0.18, 0.022)
  box(g, black, 0, s * 0.54, s * 0.522, s * 0.276, s * 0.035, 0.02)
  shadow(g, 0, 0.012, 0, s * 2.35, s * 2)
  return g
}
function drum(p, x, y, z, c) {
  cyl(p, c, x, y + 0.55, z, 0.388, 1.1, 16)
  for (const i of [0, 0.28, 0.8, 1.09]) cyl(p, iron, x, y + i, z, 0.402, 0.042, 16)
  cyl(p, white, x, y + 0.67, z, 0.392, 0.11, 16)
  shadow(p, x, y + 0.015, z, 1.6, 1.6)
}
function strips(p, x, y, z, w, h, light) {
  box(p, light, x, y, z, w, h, 0.066)
  glow(p, light === amber ? 0xffa43f : 0x90dfff, x, y, z + 0.08, w * 1.6, h * 7, 0.46)
}
function gantry(p, x, z, width, y, c) {
  for (const i of [-1, 1]) {
    const X = x + (i * width) / 2
    box(p, c, X, y / 2, z, 0.49, y, 0.6)
    box(p, iron, X, 0.57, z, 0.73, 1.14, 0.86)
    box(p, stripes, X, 1.29, z + 0.36, 0.51, 0.51, 0.04)
    beam(p, c, [X - i * 2.6, y, z], [X, y - 2.42, z], 0.18)
  }
  box(p, c, x, y, z, width + 1, 0.65, 0.55)
  for (let i = -1; i <= 1; i += 2) box(p, iron, x, y + 0.35 * i, z, width + 1.2, 0.09, 0.69)
  box(p, black, x + 0.94, y - 0.52, z, 1.94, 0.5, 0.75)
  for (let i of [-1, 1]) cyl(p, black, x + 0.94 + i * 0.26, y - 1.42, z, 0.026, 1.85)
  box(p, stripes, x + 0.94, y - 2.38, z, 0.84, 0.43, 0.45)
}
export function hangar(scene) {
  const g = group(scene),
    sun = lights(scene, false)
  const floor = floorTex(false)
  plane(g, floor, 0, -0.339, 0, 36, 32, -PI / 2)
  const lamp = lit(0xe4f6ff, 2),
    window = lit(0x7295a7, 0.96)
  // High clerestory, steel trusses and maintenance galleries.
  box(g, wall, 0, 5, -10.8, 38, 12, 0.62)
  for (let j = -4; j <= 4; j++) {
    const x = j * 4
    box(g, iron, x, 4, -10, 0.41, 10, 0.88)
    box(g, black, x, 2, -9.6, 0.59, 4, 0.78)
    box(g, yellow, x, 0.67, -9.1, 0.69, 2, 0.25)
    box(g, stripes, x, 1.76, -9.08, 0.7, 0.41, 0.26)
    for (let k = 0; k < 11; k++) box(g, iron, x + 0.44 + 0.29 * k, 1.75, -10.4, 0.046, 4.2, 0.29)
    box(g, window, x + 2, 5.62, -10.32, 3.83, 3.4, 0.08)
    for (let a = 1; a < 6; a++) box(g, black, x + 0.66 * a, 5.62, -10.23, 0.066, 3.4, 0.14)
    for (let k = -1; k <= 1; k++) box(g, black, x + 2, 5.62 + k * 0.84, -10.23, 4, 0.061, 0.14)
    box(g, iron, x + 2, 3.68, -9.44, 4, 0.28, 2.4)
    strips(g, x + 2, 3.452, -8.25, 2.27, 0.064, lamp)
    for (let k = 0; k < 4; k++) box(g, black, x + k, 4.23, -8.29, 0.061, 0.97, 0.061)
    for (let k = 0; k < 2; k++) box(g, gold, x + 2, 4.23 + k * 0.43, -8.29, 4, 0.061, 0.061)
    beam(g, iron, [x, 6.6, -10], [x, 9, -6], 0.3)
    for (let k = 0; k < 3; k++) box(g, iron, x, 9, -4 + k * 6, 0.31, 0.57, 9)
    if (j % 2) glow(g, 0xa6e0ff, x + 2, 5.7, -9.58, 8, 10, 0.33)
  }
  for (const x of [-9, 9]) {
    box(g, wall, x, 4, 0, 0.35, 12, 23)
    for (let j = 0; j < 7; j++) {
      const z = j * 3 - 9
      box(g, black, x * 0.92, 4, z, 0.68, 10, 0.56)
      box(g, iron, x * 0.89, 1, z, 0.91, 3, 0.78)
      box(g, gold, x * 0.886, 1, z, 0.989, 0.42, 0.8)
      strips(g, x * 0.87, 3.24, z + 0.32, 0.105, 2, lamp)
      for (let i = 0; i < 3; i++)
        cyl(g, i === 1 ? rust : steel, x * 0.948, 3.5 + i * 0.38, z, 0.155, 3, 12, 'z')
    }
  }
  gantry(g, -0.85, -6.9, 14, 7.23, yellow)
  for (const i of [-1, 1]) {
    const x = 6.22 * i
    for (let j = 0; j < 4; j++) {
      crate(g, x, -0.335, -6 + j * 1.54, 1.43, j === 2 ? yellow : wall)
      if (j === 0 || j === 3) crate(g, x, 0.931, -6 + j * 1.54, 1.42, iron)
    }
    for (let j = 0; j < 3; j++) drum(g, x * 0.82, -0.337, -4.73 + j * 0.83, j === 1 ? yellow : rust)
    box(g, iron, x * 0.74, 1.07, -8, 2.15, 3, 0.82)
    for (let j = 0; j < 6; j++) box(g, black, x * 0.74, 0.07 + j * 0.17, -7.55, 1.73, 0.086, 0.084)
    strips(g, x * 0.74, 2.2, -7.52, 1.63, 0.091, amber)
    for (let j = 0; j < 2; j++) box(g, gold, i * (4.67 + j * 0.17), -0.33, 0, 0.064, 0.01, 24)
    for (let j = 0; j < 13; j++)
      box(g, black, i * 5.45, -0.328, -7 + j * 1.2, 0.77, 0.014, 0.3).rotation.y = -0.44
  }
  for (let i = 0; i < 4; i++) {
    wire(
      g,
      i === 2 ? gold : rubber,
      [
        [7, -0.29, -4],
        [4 + i * 0.22, -0.29, -3.3],
        [5 + i * 0.24, -0.29, 1],
        [4.3 + i * 0.2, -0.29, 3.1],
        [6, -0.29, 5.2],
      ],
      0.055,
    )
  }
  for (let j = 0; j < 6; j++) crate(g, -3 + j * 1.21, -0.328, -8.52, 1.17, j === 4 ? rust : iron)
  for (let i = 0; i < 2; i++)
    wire(
      g,
      black,
      [
        [-6, 7, -6],
        [0, 6.4 - i * 0.2, -6.1],
        [4, 6.8, -6.2],
        [8, 6, -6.7],
      ],
      0.035,
    )
  const bay = label('07', '#d3c9aa', '', 1.45)
  plane(g, bay, 4.55, 1.58, -7.55, 1.33, 0.96)
  for (let i = 0; i < 2; i++) {
    const light = box(g, lamp, 3.4 + i * 1.14, 4.32, -8, 0.14, 1.05, 0.14)
    glow(g, 0xade1ff, light.position.x, 4.24, -7.8, 1.2, 2, 0.61)
  }
  // Recessed rotating display bed.
  cyl(g, black, 0, -0.228, 0, 4.41, 0.2, 96)
  cyl(g, iron, 0, -0.136, 0, 4.21, 0.17, 96)
  cyl(g, mat(0x373c41, 0.55, 0.47, paint), 0, -0.074, 0, 3.94, 0.148, 96)
  for (const [r, t, c] of [
    [4.29, 0.034, steel],
    [4.118, 0.114, black],
    [3.93, 0.105, yellow],
    [3.677, 0.035, black],
    [3.4, 0.018, steel],
    [2.99, 0.027, black],
    [2.46, 0.018, steel],
  ]) {
    ring(g, c, 0, r > 4 ? -0.042 : 0.008, 0, r, t)
  }
  for (let j = 0; j < 80; j++) {
    const a = group(g)
    a.rotation.y = (j * PI) / 40
    box(a, j % 5 ? steel : yellow, 0, 0.012, 3.58, j % 5 ? 0.016 : 0.068, 0.008, j % 5 ? 0.088 : 0.189)
    if (j % 5) continue
    box(a, black, 0, 0.007, 3.32, 0.031, 0.009, 1.09)
    cyl(a, black, 0.11, 0.015, 3.725, 0.055, 0.022, 8)
    cyl(a, steel, 0.11, 0.025, 3.725, 0.032, 0.024, 6)
    box(a, black, 0, -0.066, 4.16, 0.84, 0.13, 0.25, 0.04)
    box(a, amber, 0, 0.009, 4.16, 0.68, 0.032, 0.089, 0.015)
    glow(a, 0xff900a, 0, 0.053, 4.16, 1.27, 0.455, 0.54)
  }
  shadow(g, 0, 0.017, 0, 6.65, 5.1, 0.81)
  shadow(g, 0, -0.326, 0, 13, 13)
  for (const x of [-2.69, 2.69]) {
    const m = plane(g, stripes, x, 0.014, 0, 0.24, 2.26, -PI / 2)
    m.rotation.z = 0
  }
  const rnd = random(590),
    vertices = []
  for (let i = 0; i < 270; i++) vertices.push(rnd() * 15 - 7.5, rnd() * 8, rnd() * 10 - 7)
  const points = new T.BufferGeometry()
  points.setAttribute('position', new T.Float32BufferAttribute(vertices, 3))
  const dust = new T.Points(
    points,
    new T.PointsMaterial({
      color: 0xffecd4,
      opacity: 0.39,
      size: 0.019,
      transparent: true,
      depthWrite: false,
    }),
  )
  scene.add(dust)
  bake(g)
  return { sun, dust }
}
function landscape(g, scene, sun, id, walls) {
  const snow = id === 1,
    sand = id === 2,
    port = id === 3,
    rnd = random(438 + id)
  const ground = [0, 0xc0d5df, 0xeab577, 0x84969c][id]
  const rock = [0, 0x536e87, 0xb35f3a, 0x354956][id]
  const accent = [0, 0x55859b, 0xf5c380, 0x269da2][id]
  const base = mat(ground, 0.04, 0.89, paint),
    stone = mat(rock, 0.14, 0.8, paint),
    cap = mat(snow ? 0xf3ffff : accent, 0.12, 0.65, paint)
  sun.color.set(snow ? 0xe5f6ff : sand ? 0xffcc88 : 0xffe6c6)
  sun.position.set(...(snow ? [14, 17, 13] : sand ? [-18, 14, -9] : [-10, 19, 16]))
  scene.background.set(port ? 0x247685 : ground)
  plane(g, port ? mat(0x15818d, 0.32, 0.26, paint) : base, 0, -0.55, 0, 85, 80, -PI / 2)
  box(g, base, 0, -0.33, 0, 32.7, 0.66, 20.7, 0.08)
  const detail = tex(1024, 640, (c, w, h) => {
    const rand = random(720)
    if (port) {
      c.strokeStyle = '#26343c59'
      c.lineWidth = 1
      for (let i = 0; i < 8; i++) for (let j = 0; j < 5; j++) c.strokeRect(i * 128, j * 128, 128, 128)
    }
    for (let i = 0; i < 11200; i++) {
      c.fillStyle = rand() < 0.5 ? '#15222d17' : '#ffffff21'
      c.fillRect(rand() * w, rand() * h, rand() * 4, rand() * 1.8)
    }
    for (let side of [-1, 1]) {
      c.save()
      c.translate(w / 2, h / 2)
      c.scale(side, side)
      c.strokeStyle = port ? '#fbd08ba1' : '#384b5524'
      c.lineWidth = port ? 3 : 7
      for (let k of [-1, 1]) {
        c.beginPath()
        c.moveTo(506, k * 21)
        c.bezierCurveTo(343, k * 22, 388, 166 + k * 19, 183, 187 + k * 20)
        c.stroke()
      }
      c.restore()
    }
  })
  plane(
    g,
    new T.MeshBasicMaterial({ map: detail, transparent: true, depthWrite: false }),
    0,
    0.01,
    0,
    32,
    20,
    -PI / 2,
  )
  function pine(x, z, h) {
    const tree = group(g, x, -0.56, z)
    cyl(tree, 0x554539, 0, h * 0.27, 0, 0.14, h * 0.55, 7)
    for (let j = 0; j < 3; j++) {
      const y = h * (0.38 + j * 0.193),
        r = h * (0.32 - 0.058 * j)
      cyl(tree, 0x1e494a, 0, y, 0, r, h * 0.46, 9, 'y', 0.055)
      cyl(tree, cap, 0, y + h * 0.06, 0, r * 0.91, h * 0.401, 9, 'y', 0.034)
    }
    shadow(tree, 0, 0.03, 0, h, h)
  }
  function bluff(x, z, r) {
    const p = group(g, x, -0.55, z)
    p.rotation.y = rnd() * 2
    for (let j = 0; j < 3; j++)
      cyl(p, j === 2 ? cap : stone, 0, r * (0.27 + j * 0.46), 0, r * (1 - 0.18 * j), r * 0.57, 7, 'y', 0.86)
  }
  for (const s of [-1, 1]) {
    box(g, stone, 0, 0.16, s * 10.24, 32.66, 0.35, 0.47)
    box(g, stone, s * 16.23, 0.16, 0, 0.45, 0.35, 20)
    for (let j = -1; j <= 1; j++) {
      box(g, cap, j * 10, 0.35, s * 10.24, 1.3, 0.07, 0.45)
      box(g, cap, s * 16.23, 0.35, j * 7, 0.45, 0.07, 1.3)
    }
    for (let i = 0; i < 30; i++) {
      const x = s * (17.45 + rnd() * 3.8),
        z = rnd() * 24 - 12
      const high = s === 1 || x < -19
      if (snow) {
        if (i % 3 === 0) bluff(x, z, 0.6 + rnd())
        else pine(x, z, 1.4 + rnd() * (high ? 3.6 : 1.5))
        pine(rnd() * 36 - 18, s * (11.7 + rnd() * 5), 1.2 + rnd() * (s === 1 ? 1.3 : 3.3))
      } else if (sand) {
        if (i % 2 === 0) bluff(x, z, 0.47 + rnd() * 1.33)
        bluff(rnd() * 36 - 18, s * (13 + rnd() * 3), 0.65 + rnd() * 1.73)
        if (i % 3) continue
        const cactus = group(g, x, 0, z)
        cyl(cactus, 0x527452, 0, 0.78, 0, 0.152, 2.1, 8)
        for (const k of [-1, 1]) {
          box(cactus, 0x527452, k * 0.21, 0.65 + k * 0.18, 0, 0.48, 0.18, 0.2, 0.08)
          cyl(cactus, 0x527452, k * 0.41, 0.96 + k * 0.18, 0, 0.109, 0.7, 7)
        }
      } else {
        box(g, lit(0x74c9ca), x, -0.53, z, 0.24 + rnd() * 1.4, 0.01, 0.039)
        box(g, lit(0x74c9ca), rnd() * 34 - 17, -0.53, s * (10.7 + 5 * rnd()), rnd() * 2, 0.01, 0.045)
      }
    }
    if (port) {
      for (let i = -1; i <= 1; i++) {
        const f = cyl(g, rubber, 16.58 * s, -0.06, i * 6, 0.68, 0.39, 18, 'x')
        cyl(g, iron, 16.79 * s, -0.06, i * 6, 0.36, 0.065, 18, 'x')
      }
      const boat = group(g, s * 19.86, -0.57, s * 3)
      box(boat, iron, 0, 0.34, 0, 3.8, 1, 13, 0.4)
      box(boat, steel, 0, 0.86, 0, 3.5, 0.18, 12.4)
      for (let j = -1; j <= 1; j++)
        for (const k of [-1, 1])
          box(
            boat,
            [rust, zinc, cap][(j + 1 + (k + 1)) % 3],
            k * 0.79,
            1.51,
            j * 3.82,
            1.49,
            1.14,
            3.65,
            0.074,
          )
    }
  }
  if (port) {
    box(g, iron, 0, 0, -13.3, 36, 1.1, 3)
    gantry(g, 4, -13.1, 14, 5.3, rust)
    for (let i = 0; i < 6; i++) crate(g, -15 + i * 1.86, 0.55, -13, 1.7, i % 2 ? rust : cap)
  }
  for (const [x, z, w, d, i] of walls) {
    const b = group(g, x, 0, z),
      l = Math.max(w, d),
      t = Math.min(w, d)
    if (d > w) b.rotation.y = PI / 2
    shadow(b, 0, 0.022, 0, l * 1.6, t * 2, 0.72)
    box(b, stone, 0, 0.56, 0, l, 1.12, t, 0.095)
    if (snow) {
      for (const k of [-1, 1]) box(b, iron, k * l * 0.34, 0.57, 0, 0.13, 1.14, t + 0.08)
      box(b, cap, 0, 1.15, 0, l + 0.05, 0.29, t + 0.05, 0.13)
      box(b, accent, 0, 0.74, t * 0.5, l * 0.47, 0.17, 0.036)
    } else if (sand) {
      box(b, cap, 0, 1.08, 0, l, 0.24, t, 0.08)
      const panel = group(b, 0, 1.27, 0)
      panel.rotation.x = 0.095
      box(panel, steel, 0, 0, 0, l - 0.24, 0.09, t - 0.23)
      const n = Math.floor(l * 1.6)
      for (let j = 0; j < n; j++)
        for (const k of [-1, 1])
          box(
            panel,
            0x263e59,
            ((j - (n - 1) / 2) * (l - 0.34)) / n,
            0.055,
            k * (t - 0.33) * 0.25,
            (l - 0.34) / n - 0.023,
            0.036,
            (t - 0.37) * 0.5,
          )
    } else {
      const c = [rust, cap, 0x335377, white][i]
      box(b, c, 0, 0.76, 0, l, 1.3, t, 0.044)
      for (let j = 0.2; j < l - 0.11; j += 0.25) box(b, c, j - l / 2, 0.83, 0, 0.111, 1.25, t + 0.04)
      for (const k of [-1, 1]) box(b, iron, k * (l / 2 - 0.05), 0.75, 0, 0.1, 1.46, t + 0.08)
      box(b, white, 0, 1.472, 0, l * 0.28, 0.018, 0.12)
    }
  }
}

export function yard(scene, id = 0) {
  const walls = maps[id].walls
  const g = group(scene),
    sun = lights(scene, true)
  if (id) landscape(g, scene, sun, id, walls)
  else {
    plane(g, floorTex(true), 0, 0, 0, 48, 32, -PI / 2)
    const rnd = random(99)
    // Rail ties and old tram tracks.
    for (const s of [-1, 1]) {
      for (const i of [-1, 1]) {
        const x = s * 13.4,
          z = i * 1.72
        box(g, white, x, 0.023, z, 3.66, 0.018, 0.093)
        box(g, white, x + 1.82, 0.023, z - 0.32 * i, 0.093, 0.017, 0.66)
        box(g, white, x - 1.82, 0.023, z - 0.32 * i, 0.093, 0.017, 0.66)
      }
      plane(g, label(s === -1 ? '01' : '02', '#fff5d5', '', 1.45), s * 13.4, 0.039, 0, 2.1, 1.57, -PI / 2)
      // Yard perimeter and factory sidings. The raised pieces stay out of play.
      for (let j = 0; j < 16; j++) {
        const x = j * 2 - 15
        box(g, crete, x, 0.36, s * 10.33, 1.985, 0.72, 0.56, 0.05)
        if (j === 4 || j === 11) box(g, yellow, x, 0.728, s * 10.33, 1.9, 0.05, 0.43)
      }
      for (let j = 0; j < 10; j++) {
        const z = j * 2 - 9
        box(g, crete, s * 16.36, 0.41, z, 0.66, 0.82, 1.982, 0.04)
        if (j === 4) box(g, yellow, s * 16.36, 0.838, z, 1.8, 0.04, 0.47).rotation.y = PI / 2
      }
      for (let j = 0; j < 3; j++) {
        const z = s * (10.98 + j * 0.44)
        cyl(g, j === 1 ? rust : steel, 0, 0.57, z, 0.19, 34, 12, 'x')
        for (let k = 0; k < 9; k++) cyl(g, iron, -16 + k * 4, 0.57, z, 0.23, 0.14, 12, 'x')
      }
      for (let k = 0; k < 4; k++) {
        const x = s * 18.6,
          z = k * 5 - 7.9
        if (((k === 0 || k === 1) && s === 1) || (k === 3 && s === -1)) {
          cyl(g, wall, x, 1.6, z, 1.94, 3.2, 24)
          cyl(g, steel, x, 3.23, z, 1.8, 0.21, 24, 'y', 0.5)
          for (let i = 0; i < 4; i++) cyl(g, i === 2 ? rust : iron, x, 0.28 + i * 0.9, z, 1.99, 0.186, 24)
          cyl(g, iron, x, 3.41, z, 0.58, 0.21)
          wire(
            g,
            rust,
            [
              [x, 3.4, z],
              [x, 4, z],
              [x + s * 2.35, 4, z],
              [x + s * 2.63, 2, z],
              [x + s * 2.66, 0.3, z],
            ],
            0.173,
          )
          for (let i = 0; i < 7; i++) box(g, gold, x - 1.96 * s, 0.26 + i * 0.45, z, 0.094, 0.084, 0.7)
        } else {
          for (let i = -1; i <= 1; i++)
            crate(g, x, 0, z + 1.42 * i, 1.35, i ? iron : rust).rotation.y = rnd() * 0.4
          for (let i = 0; i < 3; i++) drum(g, x - s * 1.16, 0, z + i * 0.84 - 1.61, i === 1 ? gold : rust)
        }
      }
      for (let i = 0; i < 80; i++) {
        const x = (rnd() - 0.5) * 31,
          z = s * (10.03 - rnd() * 0.4)
        for (let b = 0; b < 3; b++)
          box(g, b ? 0x76703d : 0x958540, x, 0.135, z, 0.047, 0.18 + 0.48 * rnd(), 0.074).rotation.z =
            rnd() * 2 - 1
      }
      for (let i = 0; i < 5; i++) {
        const x = s * (i * 2.73 + 1.4)
        crate(g, x, 0, 12.85, 1.7, i % 2 ? iron : yellow)
        box(g, iron, x, 0.32, 13.69, 2.65, 0.62, 1.94)
      }
    }
    for (const [x, z, w, d, i] of walls) {
      const wallG = group(g, x, 0, z),
        len = Math.max(w, d),
        wid = Math.min(w, d)
      if (d > w) wallG.rotation.y = PI / 2
      shadow(wallG, 0, 0.067, 0, len * 1.49, wid * 1.96, 0.64)
      box(wallG, iron, 0, 0.157, 0, len, 0.31, wid, 0.057)
      if (i === 1 || i === 2) {
        // Corrugated shipping bins
        const c = zinc
        box(wallG, c, 0, 0.79, 0, len - 0.12, 1.24, wid - 0.09, 0.066)
        for (let j = -len / 2 + 0.24; j < len / 2 - 0.16; j += 0.26) {
          box(wallG, c, j, 0.85, 0, 0.13, 1.2, wid, 0.025)
        }
        for (const a of [-1, 1]) {
          box(wallG, iron, len * 0.481 * a, 0.878, 0, 0.157, 1.27, wid)
          box(wallG, c, 0, 1.468, (wid / 2 - 0.08) * a, len, 0.111, 0.14)
        }
        plane(
          wallG,
          label(i === 1 ? 'IC  •  07' : 'IC  •  42', '#f5eede', '', 3.3),
          0,
          1.48,
          0.06,
          2.44,
          0.68,
          -PI / 2,
        )
      } else {
        const count = i === 0 ? 3 : 2
        for (let j = 0; j < count; j++) {
          const a = len / count,
            b = -len / 2 + a * (j + 0.5)
          box(wallG, crete, b, 0.72, 0, a - 0.033, 1.14, wid - 0.08, 0.075)
          box(wallG, crete, b, 1.305, 0, a - 0.051, 0.085, wid * 0.85)
          if (j === 0) plane(wallG, yellow, b, 1.354, 0, 0.26, wid * 0.85, -PI / 2)
          for (const k of [-1, 1]) box(wallG, iron, b, 0.76, k * (wid / 2), 0.12, 0.956, 0.062)
        }
      }
    }
    // Rear mill, overhead crane, warning beacons, heat stacks.
    gantry(g, -3, -12.45, 17, 5.43, yellow)
    for (let i = -3; i <= 3; i++) {
      const x = i * 6
      box(g, wall, x, 2, -15, 5.99, 5, 3.84)
      box(g, zinc, x, 4.59, -15, 6, 0.29, 4.18)
      for (let j = -2; j <= 2; j++) {
        box(g, black, x + j, 2.6, -13.036, 0.86, 1.39, 0.14)
        box(g, j === -1 ? amber : steel, x + j, 2.63, -12.958, 0.64, 1.1, 0.053)
      }
      if (i % 2) {
        cyl(g, iron, x, 5, -14, 0.84, 4.8, 20, 'y', 0.86)
        cyl(g, rust, x, 6.39, -14, 0.81, 0.76)
        cyl(g, black, x, 7.44, -14, 0.87, 0.23)
      }
    }
  }
  // Mechanical signal dial, translucent progress is layered on top.
  cyl(g, iron, 0, 0.023, 0, radius, 0.06, 80)
  cyl(g, mat(0x465159, 0.45, 0.68, paint), 0, 0.06, 0, radius - 0.27, 0.045, 80)
  for (const r of [1.32, 2.89, 3.14, 3.64]) ring(g, steel, 0, 0.091, 0, r, 0.051)
  for (let i = 0; i < 48; i++) {
    const k = group(g)
    k.rotation.y = (i * PI) / 24
    box(k, i % 4 ? steel : white, 0, 0.105, 3.31, i % 4 ? 0.043 : 0.112, 0.033, i % 4 ? 0.164 : 0.333)
    if (i % 6 === 0) cyl(k, black, 0, 0.094, 2.66, 0.09, 0.028, 8)
  }
  cyl(g, black, 0, 0.088, 0, 0.951, 0.058, 8)
  plane(g, label('A', '#ffefc2', '', 1), 0, 0.127, 0, 1.26, 1.19, -PI / 2)
  bake(g)
  const neutral = lit(0xfdeac7),
    blue = lit(0xffbd18, 1.35),
    enemy = lit(0xff3f29, 1.4)
  const rim = ring(scene, neutral, 0, 0.126, 0, radius, 0.108)
  const dial = ring(scene, blue, 0, 0.127, 0, 3.09, 0.17, 0, 100)
  const center = ring(scene, neutral, 0, 0.144, 0, 1.18, 0.108, 0, 8)
  const pickups = [-1, 1].map((s) => {
    const x = 0,
      z = s * 5.45,
      c = s === -1 ? lit(0x36ffbe) : aqua
    const p = group(scene, x, 0.09, z)
    cyl(p, black, 0, 0, 0, 0.93, 0.12, 8)
    ring(p, c, 0, 0.067, 0, 0.87, 0.075, 0, 8)
    const gift = group(p)
    box(gift, iron, 0, 0, 0, 1, 0.75, 1, 0.09)
    for (let i = 0; i < 4; i++) {
      const f = group(gift)
      f.rotation.y = (i * PI) / 2
      box(f, c, 0, 0, 0.515, 0.117, 0.55, 0.027).rotation.z = s === -1 ? 0 : -0.5
      if (s === -1) box(f, c, 0, 0, 0.518, 0.55, 0.117, 0.027)
      box(f, c, 0, 0.521, 0.02, 0.15, 0.051, 0.654).rotation.y = s === -1 ? 0 : 0.18
    }
    glow(gift, s === -1 ? 0x45ffb3 : 0x62dfff, 0, 0.44, 0, 2.5, 2.5, 0.51)
    return gift
  })
  // Sample ambient motion from replay time so seeking leaves no stale particles.
  const wind = new T.BufferGeometry()
  const specks = new Float32Array(105 * 3)
  const noise = random(485)
  const seeds = specks.map(() => noise())
  wind.setAttribute('position', new T.BufferAttribute(specks, 3))
  const motes = new T.Points(
    wind,
    new T.PointsMaterial({
      color: id === 1 ? 0xffffff : 0xffe6b2,
      size: id === 1 ? 0.069 : 0.048,
      transparent: true,
      opacity: id === 1 ? 0.86 : 0.55,
      depthWrite: false,
    }),
  )
  motes.frustumCulled = false
  scene.add(motes)
  return {
    sun,
    stage: g,
    update(frame, time, reduced) {
      motes.visible = !reduced && id !== 3
      if (motes.visible) {
        for (let j = 0; j < specks.length; j += 3) {
          const k = seeds[j]
          specks[j] = ((k * 40 + time * (id === 2 ? 3 : 0.61)) % 40) - 20
          specks[j + 1] = (seeds[j + 1] * 6 + time * (id === 1 ? -1 : 0.32) + 300) % 6
          specks[j + 2] = seeds[j + 2] * 24 - 12 + 0.48 * Math.sin(k * 21 + time)
        }
        wind.attributes.position.needsUpdate = true
      }
      const { zone } = frame
      rim.material = zone.contest
        ? Math.sin(time * 9) > 0.1
          ? enemy
          : blue
        : zone.owner === 1
          ? blue
          : zone.owner === -1
            ? enemy
            : neutral
      dial.material = zone.level > 0 ? blue : enemy
      dial.geometry.setDrawRange(0, 6 * Math.floor((Math.abs(zone.level) * 100) / 60))
      center.rotation.z = time * (zone.contest ? 2 : 0.4)
      center.material = rim.material
      pickups.forEach((g, i) => {
        g.visible = !frame.supplies[i].wait
        g.position.y = 0.79 + 0.126 * Math.sin(time * 3)
        g.rotation.y = time * 1.3
      })
    },
  }
}
