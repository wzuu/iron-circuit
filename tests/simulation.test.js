import test from 'node:test'
import assert from 'node:assert/strict'
import {
  simulate,
  initial,
  valid,
  pilots,
  control,
  Hz,
  limit,
  target,
  route,
  clear,
  dist,
  stats,
  body,
  halfX,
  halfZ,
} from '../src/sim.js'
import { settle, load, level } from '../src/profile.js'

test('fixed steps and immutable observation frames are reproducible without a display', () => {
  const cfg = [initial, pilots[1]]
  const a = simulate(cfg, 587),
    b = simulate(cfg, 587),
    c = simulate(cfg, 587, false)
  assert.deepEqual(a, b)
  assert.deepEqual(a.events, c.events)
  assert.deepEqual(a.summary, c.summary)
  assert.equal(a.frames.length, a.tick + 1)
  assert.equal(c.frames.length, 0)
  assert.notDeepEqual(a.events, simulate(cfg, 588, false).events)
  const f = a.frames.at(-1),
    first = a.frames[0]
  f.zone.score[0] = 500
  f.cars[0].hp = 0
  assert.equal(first.cars[0].hp, stats(initial).hp)
  assert.equal(first.zone.score[0], 0)
  assert.notEqual(a.score[0], 500)
})

test('control stays locked, freezes on contest and requires neutralization', () => {
  const z = { owner: 0, level: 0, clock: 0, score: [0, 0] }
  let tick = 0
  const advance = (n, left, right) => {
    for (let i = 0; i < n; i++) control(z, [left, right], ++tick)
  }
  advance(4 * Hz, true, false)
  assert.equal(z.level, 0)
  advance(2 * Hz, true, false)
  assert.equal(z.owner, 1)
  advance(Hz, false, false)
  assert.deepEqual(z.score, [1, 0])
  advance(Hz, true, true)
  assert.ok(z.contest)
  assert.equal(z.level, 60)
  assert.equal(z.scoring, 0)
  advance(2 * Hz, false, true)
  assert.equal(z.owner, 0)
  assert.equal(z.level, 0)
  assert.deepEqual(z.score, [1, 0])
  advance(3 * Hz, false, true)
  assert.equal(z.owner, -1)
  assert.deepEqual(z.score, [1, 1])
})
test('visibility graph reaches the beacon and both pickups from both sides', () => {
  for (const x of [-13.4, 13.4])
    for (const z of [-5.45, 0, 5.45]) {
      const end = { x: 0, z }
      let p = { x, z: 0 }
      for (let i = 0; i < 20 && dist(p, end) > 0.001; i++) {
        const n = route(p, end)
        assert.ok(clear(p, n))
        p = n
      }
      assert.deepEqual(p, end)
    }
})
test('all chassis and opponent combinations complete, no wall penetration or stale score', () => {
  const types = new Set()
  for (const type of [0, 1, 2])
    for (const [i, p] of pilots.entries()) {
      const m = simulate([{ ...initial, type, rule: i % 3 }, p], 729 + i)
      assert.ok(m.tick === Hz * limit || m.score.includes(target))
      assert.ok(m.tick <= limit * Hz)
      assert.ok(m.score.every((n) => n >= 0 && n <= target))
      assert.deepEqual(m.score, m.frames.at(-1).zone.score)
      if (m.score[0] !== m.score[1]) assert.equal(m.winner, m.score[0] > m.score[1] ? 0 : 1)
      for (const frame of m.frames)
        for (const a of frame.cars) {
          assert.ok(Number.isFinite(a.yaw + a.aim + a.x + a.z))
          assert.ok(Math.abs(a.x) <= halfX - body && Math.abs(a.z) <= halfZ - body)
          assert.ok(clear(a, a))
          assert.ok(a.hp >= 0)
          assert.equal(!!a.dead, !a.hp)
        }
      for (const e of m.events) {
        types.add(e.type)
        if (e.type === 'kill' && e.tick + Hz * 4 <= m.tick) {
          const c = 1 - e.id
          assert.equal(m.frames[e.tick].cars[c].dead, 4 * Hz)
          assert.equal(m.frames[e.tick + Hz * 4].cars[c].hp, stats(m.configs[c]).hp)
        }
      }
    }
  for (const evt of ['kill', 'spawn', 'capture', 'neutral', 'pickup', 'fire', 'hit', 'spark'])
    assert.ok(types.has(evt), evt)
})
test('configuration and talent budgets are enforced', () => {
  for (const cfg of [initial, ...pilots]) assert.ok(valid(cfg))
  for (const overrides of [
    { type: 4 },
    { slots: [0, 0, 4] },
    { slots: [1, 2, 2] },
    { slots: [-1, 2, 2] },
    { rule: 7 },
    { dodge: 3 },
    { heal: Infinity },
  ]) {
    assert.throws(() => simulate([{ ...initial, ...overrides }, pilots[1]], 1), /无效/)
  }
})
test('practice is unranked, unlocks are earned only in league, archive is bounded', () => {
  const p = load()
  const m = simulate([initial, pilots[0]], 821, false)
  const e = settle(p, m, 0, true)
  assert.equal(p.xp, e.xp)
  assert.equal(p.games, 1)
  const before = JSON.stringify({ ...p, log: [] })
  for (let i = 0; i < 30; i++) settle(p, m, 0, false)
  assert.equal(JSON.stringify({ ...p, log: [] }), before)
  assert.equal(p.log.length, 24)
  assert.equal(level(299), 1)
  assert.equal(level(300), 2)
})
test('same-seed policy change affects recorded decisions', () => {
  const a = simulate([initial, pilots[1]], 840)
  const b = simulate([{ ...initial, plan: 1, heal: 70 }, pilots[1]], 840)
  assert.ok(b.frames.some((f) => f.cars[0].intent === '抢夺补给'))
  assert.ok(!a.frames.some((f) => f.cars[0].intent === '抢夺补给'))
  assert.notDeepEqual(a.events, b.events)
})

import { maps, circuits } from '../src/sim.js'
for (const [id, map] of maps.entries()) {
  test(map.name + ' 双向通路、战斗和重放', () => {
    const graph = circuits[id]
    for (const x of [-13.4, 13.4])
      for (const z of [-5.45, 0, 5.45]) {
        let pos = { x, z: 0 },
          end = { x: 0, z }
        for (let n = 0; n < 16 && dist(pos, end) > 0.001; n++) {
          const next = graph.route(pos, end)
          assert.ok(graph.clear(pos, next))
          pos = next
        }
        assert.deepEqual(pos, end)
      }
    for (const [i, p] of pilots.entries())
      for (const swap of [true, false]) {
        const args = [initial, p]
        const m = simulate(args, 320 + i, true, swap, id)
        assert.equal(m.map, id)
        assert.ok(m.events.some((e) => e.type === 'capture'))
        assert.ok(m.summary.every((a) => a.inside > 0))
        for (const f of m.frames) for (const a of f.cars) assert.ok(graph.clear(a, a))
        assert.deepEqual(m.events, simulate(args, 320 + i, false, swap, id).events)
      }
  })
}
