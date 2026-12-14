import {
  T,
  PI,
  mat,
  mesh,
  group,
  box as block,
  cyl as tube,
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
} from './kit.js'
import { chassis } from './sim.js'
export const liveries = [0xffb20a, 0x10bcbc, 0xe7ede9]
export const skins = ['工程黄', '孔雀青', '冰川白']
// Rings describe clipped corners of cast armour, from bottom to top.
function cast(p, color, layers) {
  const rings = layers.map(([y, w, d, k, z = 0]) =>
    [
      [-w + k, d],
      [w - k, d],
      [w, d - k],
      [w, -d + k],
      [w - k, -d],
      [-w + k, -d],
      [-w, -d + k],
      [-w, d - k],
    ].map(([x, v]) => [x, y, z + v]),
  )
  const pos = [],
    uv = []
  const tri = (a, b, c, u, v, t) => {
    pos.push(...a, ...b, ...c)
    uv.push(...u, ...v, ...t)
  }
  for (let j = 1; j < rings.length; j++) {
    const bot = rings[j - 1],
      top = rings[j]
    for (let i = 0; i < 8; i++) {
      const k = (i + 1) % 8
      tri(bot[i], bot[k], top[k], [0, 0], [1, 0], [1, 1])
      tri(bot[i], top[k], top[i], [0, 0], [1, 1], [0, 1])
    }
  }
  const top = rings.at(-1),
    proj = ([x, , z]) => [0.5 + x * 0.34, 0.5 + z * 0.3]
  for (let i = 1; i < 7; i++) tri(top[0], top[i], top[i + 1], proj(top[0]), proj(top[i]), proj(top[i + 1]))
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  g.computeVertexNormals()
  return mesh(p, g, color)
}
export function tank(parent, cfg, enemy = false, fine = false, compact = false) {
  const box = compact ? (p, c, x, y, z, w, h, d) => block(p, c, x, y, z, w, h, d) : block
  const cyl = compact
    ? (p, c, x, y, z, r, h, n = 12, axis, taper) => tube(p, c, x, y, z, r, h, Math.min(n, 8), axis, taper)
    : tube
  const root = group(parent),
    hull = group(root),
    head = group(root, 0, 1.52, -0.14),
    gun = group(head, 0, 0.53, 0),
    wheels = []
  const heavy = cfg.type === 1,
    light = cfg.type === 2,
    accent = enemy ? 0xee4d38 : liveries[cfg.skin]
  const color = mat(accent, 0.24, 0.46, paint),
    dark = mat(new T.Color(accent).multiplyScalar(0.53).getHex(), 0.37, 0.64, paint)
  const lens = enemy ? red : aqua,
    code = label(chassis[cfg.type].no, '#1c2021', '', 1.45),
    num = label(chassis[cfg.type].no, '#fff7dd', '', 1.5)
  const screw = (p, x, y, z, axis = 'y', r = 0.035) => {
    if (fine) cyl(p, edge, x, y, z, r, 0.03, 6, axis)
  }
  shadow(root, 0, 0.024, 0, 5.6, 6.65, 0.95)
  box(hull, black, 0, 0.74, 0, 2.52, 1, 4.2, 0.17)
  box(hull, iron, 0, 0.69, 2.04, 2, 0.56, 0.45, 0.12)
  cast(hull, color, [
    [0.75, 1.36, 2.23, 0.26],
    [1.13, 1.63, 2.32, 0.32],
    [1.44, 1.51, 1.96, 0.28, -0.06],
  ])
  box(hull, iron, 0, 1.45, -1.62, 1.96, 0.13, 1, 0.04)
  for (let i = -6; i <= 6; i++) box(hull, black, i * 0.138, 1.527, -1.75, 0.083, 0.045, 0.58, 0.012)
  cyl(hull, rubber, 0, 1.48, -0.14, 1.15, 0.2, 32)
  for (const s of [-1, 1]) {
    const X = s * 1.35
    // Continuous treads, recessed rims, cast shoes and sprockets.
    box(hull, rubber, X, 0.58, 0, 0.86, 1.02, 4.47, 0.38)
    for (let j = -2; j <= 2; j++) {
      const z = j * 0.835,
        r = j === 2 || j === -2 ? 0.41 : 0.39
      const wheel = group(compact ? hull : root, X + s * 0.41, 0.562, z)
      if (!compact) wheels.push(wheel)
      cyl(wheel, rubber, 0, 0, 0, r, 0.12, 20, 'x')
      cyl(wheel, steel, s * 0.061, 0, 0, r * 0.82, 0.06, 20, 'x')
      cyl(wheel, iron, s * 0.108, 0, 0, r * 0.69, 0.046, 16, 'x')
      cyl(wheel, j === 0 ? color : steel, s * 0.145, 0, 0, r * 0.32, 0.09, 8, 'x')
      if (fine)
        for (let k = 0; k < 6; k++)
          screw(wheel, s * 0.15, 0.202 * Math.cos((k * PI) / 3), 0.202 * Math.sin((k * PI) / 3), 'x', 0.029)
      if (!compact) bake(wheel)
    }
    if (!compact)
      for (const end of [-1, 1])
        for (let i = 0; i <= 7; i++) {
          const a = (PI * i) / 7,
            b = group(hull, X, 0.585 - 0.49 * Math.cos(a), end * (1.71 + 0.49 * Math.sin(a)))
          b.rotation.x = -a * end
          box(b, iron, 0, 0, 0, 0.936, 0.14, 0.205, 0.026)
          box(b, steel, 0, -0.082, 0, 0.76, 0.045, 0.066)
          if (fine) for (const d of [-1, 1]) cyl(b, black, d * 0.46, 0, 0.06, 0.052, 0.09, 8, 'x')
        }
    if (!compact)
      for (let i = -7; i <= 7; i++) {
        box(hull, iron, X, 0.087, i * 0.22, 0.95, 0.136, 0.197, 0.025)
        if (fine) cyl(hull, steel, X + s * 0.46, 0.105, i * 0.22, 0.046, 0.09, 8, 'x')
      }
    box(hull, black, X, 1.155, 0, 1.02, 0.28, 4.49, 0.07)
    box(hull, color, X, 1.302, 0, 1.03, 0.22, 4.39, 0.06)
    for (let j = -2; j <= 2; j++) {
      const z = j * 0.829
      box(hull, j === -1 ? iron : color, 1.835 * s, 1.09, z, 0.2, heavy ? 0.7 : 0.47, 0.78, 0.045)
      if (j === -1) plane(hull, stripes, s * 1.938, 1.095, z, 0.68, 0.32, 0, (s * PI) / 2)
      for (const k of [-1, 1]) screw(hull, s * 1.943, 1.21, z + k * 0.275, 'x')
      if (j !== -1) box(hull, black, s * 1.942, 1.01, z, 0.015, 0.055, 0.48)
    }
    box(hull, black, X, 1.26, 2.19, 0.74, 0.34, 0.23, 0.06)
    box(hull, steel, X, 1.265, 2.315, 0.54, 0.225, 0.07, 0.032)
    box(hull, lit(0xfff0b3, 2), X, 1.263, 2.365, 0.424, 0.134, 0.05, 0.024)
    if (fine) glow(hull, 0xffd797, X, 1.26, 2.45, 0.95, 0.54, 0.42)
    for (const d of [-1, 1]) box(hull, black, X + d * 0.139, 1.269, 2.4, 0.025, 0.165, 0.025)
    box(hull, black, X, 1.208, -2.208, 0.71, 0.24, 0.2, 0.04)
    box(hull, red, X, 1.235, -2.323, 0.39, 0.09, 0.04)
    box(hull, dark, X * 0.54, 0.952, 2.29, 0.34, 0.24, 0.21, 0.045)
    cyl(hull, steel, X * 0.54, 0.97, 2.417, 0.075, 0.09, 8, 'z')
    box(hull, iron, X, 1.42, -1.67, 0.67, 0.126, 0.96, 0.04)
    for (let j = 0; j < 6; j++) box(hull, black, X, 1.5, -1.98 + 0.12 * j, 0.54, 0.06, 0.058)
    box(hull, black, X, 1.419, 1.56, 0.64, 0.04, 0.64, 0.02)
    box(hull, color, X, 1.45, 1.56, 0.58, 0.05, 0.52, 0.025)
    for (let j = -1; j <= 1; j++) screw(hull, X + 0.2 * j, 1.48, 1.72)
    if (fine)
      wire(
        hull,
        steel,
        [
          [X - 0.19, 1.42, 1.97],
          [X - 0.14, 1.54, 1.97],
          [X + 0.14, 1.54, 1.97],
          [X + 0.19, 1.42, 1.97],
        ],
        0.022,
      )
  }
  box(hull, iron, 0, 1.43, 1.57, 1.29, 0.15, 0.57, 0.047)
  box(hull, color, 0, 1.518, 1.57, 1.18, 0.075, 0.48, 0.034)
  box(hull, black, 0, 1.54, 1.84, 0.56, 0.165, 0.124, 0.03)
  box(hull, lens, 0, 1.56, 1.91, 0.413, 0.054, 0.03)
  plane(hull, code, 0, 1.287, 2.12, 0.46, 0.286, -0.83)
  for (const s of [-1, 1]) box(hull, white, s * 0.73, 1.29, 2.126, 0.138, 0.025, 0.49).rotation.x = 0.64
  // A split turret silhouette and independent recoil assembly.
  const w = heavy ? 1.42 : light ? 0.97 : 1.215,
    h = light ? 0.88 : 1
  cast(head, iron, [
    [0, w * 0.84, 1.13, 0.3],
    [0.17, w, 1.3, 0.3],
    [0.4, w, 1.28, 0.32],
  ])
  cast(head, color, [
    [0.19, w + 0.026, 1.31, 0.375],
    [0.78 * h, w + 0.026, 1.23, 0.32],
    [1 * h, w - 0.18, 1.01, 0.26, -0.04],
  ])
  for (const s of [-1, 1]) {
    const a = group(head, s * (w + 0.044), 0.537 * h, -0.016)
    box(a, color, 0, 0, 0.15, 0.098, 0.567 * h, 1.41, 0.039)
    plane(a, code, s * 0.054, 0, 0.29, 0.642, 0.46 * h, 0, (s * PI) / 2)
    for (const k of [-1, 1])
      box(a, black, s * 0.057, 0.001, -0.327 + k * 0.075, 0.012, 0.531 * h, 0.079).rotation.x = -0.19
    for (const j of [-1, 1]) for (const k of [-1, 1]) screw(a, s * 0.057, j * 0.2 * h, 0.15 + k * 0.61, 'x')
    box(head, iron, s * w, 0.52 * h, -0.827, 0.29, 0.51, 0.5, 0.05)
    for (let j = 0; j < 4; j++) box(head, black, s * (w + 0.15), 0.365 + j * 0.1, -0.826, 0.036, 0.048, 0.384)
    if (heavy) {
      for (let j = -1; j <= 1; j++) box(head, iron, s * 1.36, 0.91, j * 0.65, 0.36, 0.33, 0.61, 0.05)
    }
    const cheek = box(head, dark, s * (w - 0.177), 0.477 * h, 1.083, 0.455, 0.493, 0.26, 0.067)
    cheek.rotation.y = s * 0.75
    if (fine) {
      for (let j = 0; j < 3; j++)
        cyl(
          head,
          iron,
          s * (w - 0.305 + j * 0.104),
          0.568,
          0.997 - j * 0.099,
          0.086,
          0.36,
          10,
          'z',
        ).rotation.x = 1.2
    }
    for (let j = -3; j <= 3; j++) screw(head, s * (w - 0.253), h + 0.012, j * 0.208)
  }
  box(head, black, 0, 0.52, 1.196, 1.084, 0.737, 0.41, 0.122)
  box(head, iron, 0, 0.55, 1.347, 0.92, 0.585, 0.373, 0.083)
  for (const s of [-1, 1]) box(head, steel, s * 0.374, 0.531, 1.543, 0.062, 0.395, 0.033)
  const len = light ? 1.69 : heavy ? 2.16 : 2.39
  for (const x of heavy ? [-0.187, 0.187] : [0]) {
    cyl(gun, black, x, 0, 1.67, 0.269, 0.53, 12, 'z')
    cyl(gun, steel, x, 0, 1.945, 0.218, 0.36, 12, 'z')
    cyl(gun, iron, x, 0, 2.07 + len * 0.5, 0.135, len, 16, 'z')
    cyl(gun, color, x, 0, 2.445, 0.164, 0.72, 12, 'z')
    for (const z of [2.12, 2.82, len + 1.62]) cyl(gun, black, x, 0, z, 0.184, 0.128, 12, 'z')
    for (const z of [len + 1.82, len + 1.973]) cyl(gun, color, x, 0, z, 0.147, 0.084, 12, 'z')
    box(gun, iron, x, 0, len + 2.35, 0.443, 0.431, 0.774, 0.071)
    for (const s of [-1, 1])
      for (let i = 0; i < 3; i++)
        box(gun, rubber, x + s * 0.223, 0, len + 2.16 + i * 0.172, 0.012, 0.22, 0.093).rotation.x = -0.23
    cyl(gun, steel, x, 0, len + 2.748, 0.192, 0.05, 12, 'z')
    cyl(gun, rubber, x, 0, len + 2.781, 0.14, 0.032, 16, 'z')
  }
  box(head, black, 0, 0.45, -1.35, 1.76, 0.58, 0.424, 0.076)
  box(head, dark, 0, 0.49, -1.45, 1.67, 0.44, 0.342, 0.04)
  plane(head, num, 0, 0.48, -1.626, 0.49, 0.32, 0, PI)
  for (const s of [-1, 1]) box(head, iron, s * 0.602, 0.474, -1.435, 0.12, 0.57, 0.457, 0.035)
  cyl(head, black, -0.31, h, 0, 0.563, 0.119)
  cyl(head, dark, -0.31, h + 0.107, 0, 0.485, 0.152)
  cyl(head, color, -0.31, h + 0.187, 0, 0.42, 0.046)
  for (let i = 0; i < 10; i++)
    screw(head, -0.31 + 0.46 * Math.cos(i * 0.628), h + 0.19, 0.46 * Math.sin(i * 0.628))
  box(head, iron, -0.316, h + 0.25, 0.197, 0.458, 0.101, 0.165, 0.025)
  box(head, black, 0.567, h + 0.072, 0.347, 0.51, 0.22, 0.49, 0.057)
  box(head, iron, 0.567, h + 0.192, 0.338, 0.492, 0.085, 0.48, 0.029)
  box(head, lens, 0.567, h + 0.078, 0.594, 0.36, 0.093, 0.041)
  cyl(head, black, 0.669, h, -0.622, 0.171, 0.19, 12)
  cyl(head, steel, 0.669, h + 0.172, -0.622, 0.086, 0.29, 10)
  const antenna = group(head, 0.669, h + 0.25, -0.622)
  antenna.rotation.x = -0.24
  cyl(antenna, black, 0, 0.646, 0, 0.021, 1.377, 7)
  cyl(antenna, amber, 0, 1.294, 0, 0.031, 0.103, 8)
  if (light) {
    cyl(head, black, -0.675, 1.5, -0.658, 0.02, 1.636, 7)
    cyl(head, red, -0.675, 2.31, -0.658, 0.036, 0.098, 7)
  }
  if (fine)
    wire(
      head,
      steel,
      [
        [-0.55, h + 0.19, -0.13],
        [-0.5, h + 0.3, -0.13],
        [-0.16, h + 0.3, -0.13],
        [-0.11, h + 0.19, -0.13],
      ],
      0.023,
    )
  gun.removeFromParent()
  bake(head)
  head.add(gun)
  bake(gun)
  bake(hull)
  root.scale.setScalar(fine ? 1 : light ? 0.418 : heavy ? 0.483 : 0.454)
  return { root, hull, head, gun, wheels, muzzle: len + 2.77 }
}
