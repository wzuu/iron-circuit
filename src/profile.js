import { valid, initial, pilots } from './sim.js'
export const xpPerLevel = 300
export const level = (xp) => Math.floor(xp / xpPerLevel) + 1
export const rank = (mmr) => (mmr >= 1300 ? '铸锋大师' : mmr >= 1180 ? '黄金' : mmr >= 1050 ? '白银' : '青铜')
export const key = 'iron-circuit.foundry.1'
export function load() {
  try {
    const p = JSON.parse(localStorage.getItem(key))
    if (
      p &&
      valid(p.cfg) &&
      pilots[p.rival] &&
      Array.isArray(p.log) &&
      Array.isArray(p.medals) &&
      [p.xp, p.mmr, p.wins, p.games].every(Number.isFinite)
    ) {
      p.log = p.log.filter(
        (e) =>
          e &&
          valid(e.cfg) &&
          Number.isInteger(e.rival) &&
          pilots[e.rival] &&
          Number.isInteger(e.seed) &&
          Number.isFinite(e.gain) &&
          Number.isFinite(e.xp) &&
          Array.isArray(e.score) &&
          e.score.length === 2 &&
          e.score.every(Number.isFinite) &&
          (!e.comparison ||
            (Array.isArray(e.comparison.score) &&
              e.comparison.score.every(Number.isFinite) &&
              Number.isFinite(e.comparison.change))),
      )
      return p
    }
  } catch {}
  return {
    cfg: structuredClone(initial),
    rival: 1,
    xp: 0,
    mmr: 1000,
    log: [],
    medals: [],
    wins: 0,
    games: 0,
    muted: false,
    fast: false,
    reduced: false,
  }
}
export function settle(p, m, rival, official) {
  const v = m.winner === 0 ? 1 : m.winner === 1 ? 0 : 0.5
  const gain = official ? Math.round(40 * (v - 1 / (1 + 10 ** ((pilots[rival].rating - p.mmr) / 400)))) : 0
  const xp = official ? 60 + v * 60 : 0
  const entry = {
    cfg: m.configs[0],
    map: m.map,
    rival,
    seed: m.seed,
    score: m.score,
    winner: m.winner,
    official,
    gain,
    xp,
    date: Date.now(),
    version: m.version,
  }
  const previous =
    !official &&
    p.log.find(
      (e) => (e.map ?? 0) === m.map && e.seed === m.seed && e.rival === rival && e.version === m.version,
    )
  if (previous)
    entry.comparison = {
      score: previous.score,
      change: m.score[0] - m.score[1] - (previous.score[0] - previous.score[1]),
    }
  if (official) {
    p.games++
    p.mmr += gain
    p.xp += xp
    if (v === 1) {
      p.wins++
      if (!p.medals.includes(rival)) p.medals.push(rival)
    }
  }
  p.log.unshift(entry)
  p.log.length = Math.min(24, p.log.length)
  return entry
}
