// The simulation uses x,z on the floor, headings in radians from +z towards +x.
export const Hz = 30,
  limit = 90,
  target = 30,
  radius = 3.7,
  halfX = 16,
  halfZ = 10,
  body = 0.88
const layout = (rows) =>
  rows.flatMap(([x, z, w, d], i) => [
    [x, z, w, d, i],
    [-x, -z, w, d, i],
  ])
export const walls = layout([
  [7, 0, 1.8, 5],
  [6.2, 5.6, 5.6, 1.8],
  [12, -5.7, 4.2, 2.1],
  [0.6, -7.55, 4, 1.45],
])
export const maps = [
  { name: '废铸造厂', hint: '折线绕行 · 双侧集装箱', walls },
  {
    name: '雪岭林场',
    hint: '中央直道 · 两翼雪堤',
    walls: layout([
      [7, 3.8, 5.6, 1.8],
      [11.3, -4.8, 2, 4.2],
      [3.25, -6.2, 1.7, 3.3],
    ]),
  },
  {
    name: '赤砂电站',
    hint: '错位入口 · 南北长廊',
    walls: layout([
      [7.1, 1.95, 2, 6.1],
      [11.65, -4, 4.6, 1.65],
      [3.95, -6.45, 3.65, 1.5],
    ]),
  },
  {
    name: '潮汐码头',
    hint: '双门分流 · 中路短掩体',
    walls: layout([
      [9.7, 0, 1.8, 3.6],
      [5.6, -4.7, 1.7, 4.9],
      [11.5, 6.65, 5, 1.9],
      [1.7, 7.88, 4, 1.45],
    ]),
  },
]
export const chassis = [
  {
    name: '黄蜂',
    no: '07',
    model: 'WASP',
    role: '中型突击坦克',
    hp: 110,
    speed: 5.25,
    power: 25,
    rate: 1.04,
  },
  {
    name: '磐石',
    no: '12',
    model: 'BASTION',
    role: '重型防御坦克',
    hp: 154,
    speed: 4.15,
    power: 35,
    rate: 1.64,
  },
  {
    name: '雨燕',
    no: '03',
    model: 'SWIFT',
    role: '轻型侦察坦克',
    hp: 88,
    speed: 6.65,
    power: 17,
    rate: 0.73,
  },
]
export const plans = [
  { name: '据点优先', desc: '优先留在信标圈内，阻止对手接管。', heal: 20, dodge: 1 },
  { name: '补给优先', desc: '主动搜寻维修和过载补给，再夺回信标。', heal: 65, dodge: 2 },
  { name: '强势追击', desc: '追击落单的对手，压缩对方回防空间。', heal: 10, dodge: 0 },
]
export const pilots = [
  ['锈钉', 0, 2, 850, [2, 0, 2]],
  ['赤狐', 0, 2, 960, [2, 1, 1]],
  ['重锤', 1, 0, 1050, [0, 3, 1]],
  ['飞隼', 2, 0, 1140, [3, 1, 0]],
  ['夜枭', 0, 1, 1240, [1, 2, 1]],
  ['熔炉', 1, 2, 1350, [3, 0, 1]],
].map(([name, type, plan, rating, slots], i) => ({
  name,
  type,
  plan,
  rating,
  slots,
  heal: plans[plan].heal,
  dodge: i % 3,
  skin: 0,
}))
export const initial = { type: 0, plan: 0, heal: 20, dodge: 1, skin: 0, slots: [2, 1, 1] }
export const stats = (cfg) => {
  const c = chassis[cfg.type],
    [p, h, s] = cfg.slots
  return { ...c, power: c.power + 2 * p, hp: c.hp + 12 * h, speed: c.speed + 0.48 * s }
}
export const valid = (c) =>
  !!c &&
  [c.type, c.plan, c.dodge, c.skin].every((i) => Number.isInteger(i) && i >= 0 && i < 3) &&
  [0, 1, 2].includes(c.rule ?? 0) &&
  Number.isInteger(c.heal) &&
  c.heal >= 0 &&
  c.heal <= 80 &&
  Array.isArray(c.slots) &&
  c.slots.length === 3 &&
  c.slots.every((i) => Number.isInteger(i) && i >= 0 && i <= 3) &&
  c.slots.reduce((a, b) => a + b, 0) <= 4
export const clamp = (n, l, h) => Math.max(l, Math.min(n, h))
export const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z)
export function random(seed) {
  let state = seed >>> 0
  return () => (state = (Math.imul(state, 1664525) + 1013904223) >>> 0) / 4294967296
}
const angle = (a, b) => Math.atan2(b.x - a.x, b.z - a.z)
export const delta = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a))
function circuit({ walls }, map) {
  function clear(a, b, pad = body) {
    for (const [x, z, w, d] of walls) {
      const u = w / 2 + pad,
        v = d / 2 + pad
      if (
        Math.min(a.x, b.x) > x + u ||
        Math.max(a.x, b.x) < x - u ||
        Math.min(a.z, b.z) > z + v ||
        Math.max(a.z, b.z) < z - v
      )
        continue
      const dx = b.x - a.x || 1e-10,
        dz = b.z - a.z || 1e-10
      const t = (x - a.x) / dx,
        r = u / Math.abs(dx),
        s = (z - a.z) / dz,
        q = v / Math.abs(dz)
      if (Math.max(0, t - r, s - q) <= Math.min(1, t + r, s + q)) return false
    }
    return true
  }
  // Expanded obstacle corners form a visibility graph shared by every match.
  const nodes = walls.flatMap(([x, z, w, d]) =>
    [-1, 1].flatMap((a) =>
      [-1, 1].map((b) => ({ x: x + a * (w / 2 + body + 0.08), z: z + b * (d / 2 + body + 0.08) })),
    ),
  )
  const paths = nodes.map((a) => nodes.map((b) => (clear(a, b) ? dist(a, b) : Infinity)))
  for (let k = 0; k < nodes.length; k++)
    for (const row of paths)
      for (let j = 0; j < nodes.length; j++) row[j] = Math.min(row[j], row[k] + paths[k][j])
  function route(a, b) {
    if (clear(a, b)) return b
    let best = Infinity,
      point = b
    const ends = nodes.map((n) => (clear(n, b) ? dist(n, b) : Infinity))
    nodes.forEach((v, i) => {
      if (!clear(a, v)) return
      const d = dist(a, v)
      for (let j = 0; j < ends.length; j++) {
        const cost = d + paths[i][j] + ends[j]
        if (cost < best - 1e-8 || (Math.abs(cost - best) < 1e-8 && d > dist(a, point))) {
          point = v
          best = cost
        }
      }
    })
    return point
  }
  function control(zone, inside, tick) {
    const side = inside[0] === inside[1] ? 0 : inside[0] ? 1 : -1
    zone.contest = inside[0] && inside[1]
    zone.scoring = 0
    if (tick <= 4 * Hz || zone.contest) return
    if (side) zone.level = clamp(zone.level + side, -2 * Hz, 2 * Hz)
    else if (!zone.owner) zone.level -= Math.sign(zone.level) * Math.min(0.5, Math.abs(zone.level))
    if (zone.owner && zone.level * zone.owner <= 0) {
      zone.owner = 0
      zone.clock = 0
    }
    if (Math.abs(zone.level) === 2 * Hz && !zone.owner) {
      zone.owner = Math.sign(zone.level)
      return
    }
    if (zone.owner && side !== -zone.owner) {
      zone.scoring = zone.owner
      if (++zone.clock >= Hz) {
        zone.score[zone.owner === 1 ? 0 : 1]++
        zone.clock = 0
      }
    }
  }
  const origin = { x: 0, z: 0 }
  function decide(a, b, supplies, zone, left, shots) {
    const dir = a.home.x > 0 ? 1 : -1,
      cfg = a.cfg,
      hp = Math.ceil((100 * a.hp) / a.max)
    const losing = zone.score[a.id] < zone.score[b.id]
    const ahead = zone.score[a.id] > zone.score[b.id]
    const rule = cfg.rule || 0
    const lock = ahead && rule === 1
    const rush = losing && rule === 2
    const order = lock ? 0 : rush ? 2 : cfg.plan
    const urgent = (losing && left < 16) || zone.score[b.id] >= target - 4
    const box = supplies.find((s) => !s.wait && s.kind === 0)
    const boost = supplies.find((s) => !s.wait && s.kind === 1)
    const canHeal = box && hp <= cfg.heal
    const hasPoint = zone.owner === (a.id === 0 ? 1 : -1)
    let goal, why, intent
    if (!urgent && !lock && canHeal) {
      goal = box
      intent = '紧急维修'
      why = '耐久 ' + hp + '% ≤ ' + cfg.heal + '%，寻找维修箱'
    } else if (!urgent && order === 1 && boost && !a.buff && (!b.dead || hasPoint)) {
      goal = boost
      intent = '抢夺补给'
      why = '过载箱可用，补给指令优先'
    } else if (!urgent && order === 2 && !b.dead && (hasPoint || dist(b, origin) < 6 || b.hp < b.max * 0.4)) {
      goal = dist(a, b) < 3.05 ? { x: a.x + 0.6 * (a.x - b.x), z: a.z + 0.6 * (a.z - b.z) } : b
      intent = '主动追击'
      why = rush ? '比分落后，切换追击' : hasPoint ? '已控制信标，前压拦截' : '目标靠近或受损，执行追击'
    } else {
      const t = a.phase
      goal = { x: dir * (2.18 + 0.66 * Math.cos(t * 0.75)), z: dir * 2.15 * Math.sin(t) }
      intent = urgent ? '紧急回防' : hasPoint ? '坚守信标' : '争夺信标'
      why = urgent
        ? '比分告急，放弃补给'
        : lock
          ? '比分领先，执行守点条件'
          : hasPoint
            ? '己方持有信标，留圈防守'
            : '信标未受控，优先入圈'
    }
    let p = route(a, goal)
    if (cfg.dodge && p === goal) {
      for (const s of shots) {
        if (s.id === a.id) continue
        const dt = ((a.x - s.x) * s.vx + (a.z - s.z) * s.vz) / 400
        if (
          dt <= 0 ||
          dt > 0.2 * cfg.dodge ||
          Math.hypot(s.x + s.vx * dt - a.x, s.z + s.vz * dt - a.z) > 1.05
        )
          continue
        const sign = (a.x - s.x) * s.vz - (a.z - s.z) * s.vx > 0 ? 1 : -1
        const evade = { x: a.x + sign * s.vz * 0.09, z: a.z - sign * s.vx * 0.09 }
        if (clear(a, evade) && Math.abs(evade.x) < 15 && Math.abs(evade.z) < 9) {
          p = evade
          intent = '侧向规避'
          why = '预测 ' + dt.toFixed(2) + ' 秒后受到冲击'
          break
        }
      }
    }
    return { p, why, intent }
  }
  function move(a, x, z) {
    x = clamp(x, -halfX + body, halfX - body)
    z = clamp(z, -halfZ + body, halfZ - body)
    if (clear(a, { x, z: a.z })) a.x = x
    if (clear(a, { x: a.x, z })) a.z = z
  }
  function simulate(configs, seed = 1, record = true, swap = false) {
    if (configs.length !== 2 || !configs.every(valid)) throw Error('无效的出场配置')
    const rng = random(seed),
      frames = [],
      events = [],
      shots = [],
      zone = { owner: 0, level: 0, clock: 0, score: [0, 0], contest: false, scoring: 0 }
    const cars = configs.map((cfg, id) => {
      const side = (id ? 1 : -1) * (swap ? -1 : 1),
        home = { x: side * 13.4, z: 0 },
        yaw = (-side * Math.PI) / 2,
        c = stats(cfg)
      return {
        ...c,
        ...home,
        home,
        cfg,
        id,
        max: c.hp,
        yaw,
        aim: yaw,
        vx: 0,
        vz: 0,
        roll: 0,
        dead: 0,
        buff: 0,
        guard: 0,
        cool: 0,
        flash: 0,
        kick: 0,
        phase: rng() * 6.28,
        damage: 0,
        kills: 0,
        items: 0,
        inside: 0,
        intent: '驶向信标',
        why: '开场部署',
        p: origin,
      }
    })
    const supplies = [-1, 1].map((s, kind) => ({ x: 0, z: s * 5.45, kind, wait: kind ? Hz * 5 : 0 }))
    let tick = 0,
      serial = 0
    function emit(type, a, point = a, value = 0) {
      events.push({ tick, type, id: a.id, x: point.x, z: point.z, value, reason: a.why })
    }
    function save() {
      if (!record) return
      frames.push({
        cars: cars.map(({ x, z, yaw, aim, roll, hp, dead, guard, buff, kick, flash, intent, why }) => ({
          x,
          z,
          yaw,
          aim,
          roll,
          hp,
          dead,
          guard,
          buff,
          kick,
          flash,
          intent,
          why,
        })),
        zone: { ...zone, score: [...zone.score] },
        supplies: supplies.map((s) => ({ ...s })),
        shots: shots.map((s) => ({ ...s })),
      })
    }
    save()
    while (tick < limit * Hz && Math.max(...zone.score) < target) {
      tick++
      for (const s of supplies) if (s.wait) s.wait--
      for (const a of cars) {
        if (a.dead && !--a.dead) {
          Object.assign(a, a.home, {
            hp: a.max,
            guard: 45,
            vx: 0,
            vz: 0,
            cool: 6,
            flash: 0,
            kick: 0,
            p: origin,
            intent: '重返赛场',
            why: '复位完成',
          })
          emit('spawn', a)
        }
      }
      if (tick % 4 === 1)
        for (const a of cars)
          if (!a.dead) Object.assign(a, decide(a, cars[1 - a.id], supplies, zone, limit - tick / Hz, shots))
      for (const a of cars) {
        if (a.dead) continue
        a.phase += 0.063
        for (const k of ['buff', 'guard', 'cool', 'flash', 'kick']) if (a[k]) a[k]--
        const aim = angle(a, a.p),
          speed = Math.min(a.speed, dist(a, a.p) * 6)
        a.vx += (Math.sin(aim) * speed - a.vx) * 0.48
        a.vz += (Math.cos(aim) * speed - a.vz) * 0.48
        const ox = a.x,
          oz = a.z
        move(a, a.x + a.vx / Hz, a.z + a.vz / Hz)
        a.roll += Math.hypot(a.x - ox, a.z - oz)
        if (speed > 0.8) a.yaw += clamp(delta(a.yaw, aim), -0.18, 0.18)
      }
      const [A, B] = cars
      if (!A.dead && !B.dead && dist(A, B) < 1.9) {
        const push = (1.9 - dist(A, B)) * 0.5,
          ang = angle(A, B)
        for (const a of cars) {
          const shift = a.id ? push : -push
          move(a, a.x + Math.sin(ang) * shift, a.z + Math.cos(ang) * shift)
        }
      }
      for (const a of cars) {
        if (a.dead) continue
        const b = cars[1 - a.id]
        for (const s of supplies)
          if (!s.wait && dist(a, s) < 1.35 && (s.kind || a.hp < a.max)) {
            if (s.kind) a.buff = 7 * Hz
            else a.hp = Math.min(a.max, a.hp + 52)
            a.items++
            s.wait = 12 * Hz
            emit('pickup', a, s, s.kind)
          }
        const lead = (dist(a, b) / 20) * 0.68
        const desired = b.dead ? a.yaw : angle(a, { x: b.x + b.vx * lead, z: b.z + b.vz * lead })
        a.aim += clamp(delta(a.aim, desired), -0.215, 0.215)
        if (
          !b.dead &&
          !a.cool &&
          !b.guard &&
          Math.abs(delta(a.aim, desired)) < 0.19 &&
          dist(a, b) < 14 &&
          clear(a, b, 0.12)
        ) {
          const dir = a.aim + (rng() - 0.5) * 0.12
          shots.push({
            uid: serial++,
            x: a.x,
            z: a.z,
            vx: 20 * Math.sin(dir),
            vz: 20 * Math.cos(dir),
            id: a.id,
            life: 42,
            bounce: 1,
            damage: a.power,
          })
          a.cool = Math.round(a.rate * Hz * (a.buff ? 0.57 : 1) * (1 + rng() * 0.09))
          a.kick = 6
          emit('fire', a)
        }
      }
      for (let i = shots.length - 1; i >= 0; i--) {
        const s = shots[i],
          a = cars[s.id],
          b = cars[1 - s.id]
        const x = s.x + s.vx / Hz,
          z = s.z + s.vz / Hz
        if (!clear(s, { x, z }, 0.06) || Math.abs(x) > halfX || Math.abs(z) > halfZ) {
          if (!s.bounce--) s.life = 0
          else if (!clear(s, { x, z: s.z }, 0.06) || Math.abs(x) > halfX) s.vx *= -1
          else s.vz *= -1
          emit('spark', a, s)
        } else {
          s.x = x
          s.z = z
        }
        if (!b.dead && !b.guard && dist(b, s) < 1.07) {
          a.damage += Math.min(b.hp, s.damage)
          b.hp = Math.max(0, b.hp - s.damage)
          b.flash = 5
          s.life = 0
          emit('hit', a, b, s.damage)
          if (!b.hp) {
            b.dead = Hz * 4
            b.buff = 0
            a.kills++
            emit('kill', a, b)
            b.intent = '等待复位'
            b.why = '耐久耗尽，等待复位'
          }
        }
        if (--s.life <= 0) shots.splice(i, 1)
      }
      const before = zone.owner
      const inside = cars.map((a) => !a.dead && dist(a, origin) <= radius)
      for (const a of cars) if (inside[a.id]) a.inside++
      control(zone, inside, tick)
      if (zone.owner !== before)
        emit(zone.owner ? 'capture' : 'neutral', cars[(zone.owner || -before) === 1 ? 0 : 1], origin)
      save()
    }
    const diff = zone.score[0] - zone.score[1] || cars[0].damage - cars[1].damage
    return {
      version: 1,
      map,
      configs,
      seed,
      events,
      frames,
      tick,
      score: zone.score,
      winner: !diff ? -1 : diff > 0 ? 0 : 1,
      summary: cars.map(({ damage, kills, items, inside }) => ({ damage, kills, items, inside })),
    }
  }

  return { simulate, clear, route, control }
}
export const circuits = maps.map(circuit)
export const { clear, route, control } = circuits[0]
export function simulate(configs, seed = 1, record = true, swap = false, map = 0) {
  return circuits[map].simulate(configs, seed, record, swap)
}
