import { simulate, initial, pilots, Hz } from '../src/sim.js'

// Alternate spawn positions; use seeds outside the tuning and in-game trial sets.
const rows = []
for (const pilot of pilots) {
  for (let seed = 12001; seed <= 12016; seed++) {
    for (const swap of [false, true]) {
      const match = simulate([initial, pilot], seed, false, swap)
      const captures = match.events.filter((e) => e.type === 'capture')
      const changes = captures.filter((e, i) => i && captures[i - 1].id !== e.id)
      rows.push({
        rules: match.version,
        seed,
        swap,
        opponent: pilot.name,
        winner: match.winner,
        score: match.score,
        seconds: match.tick / Hz,
        firstCapture: captures[0]?.tick / Hz || null,
        changes: changes.length,
        stats: match.summary,
      })
    }
  }
}
process.stdout.write(JSON.stringify({ node: process.version, initial, pilots, rows }, null, 2))
