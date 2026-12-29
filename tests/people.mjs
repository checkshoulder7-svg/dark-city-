// a game between four people: the one who set it up (the host) against three guests, all playing equally well. Whoever is knocked out runs the news and picks either headline
import * as G from '../src/engine.js'; import { writeFileSync } from 'fs'
const M = +process.argv[2], NP = +process.argv[3] || 4, R = { M, NP, host: 0, un: 0, d: [Array(11).fill(0), Array(11).fill(0)], pips: [0, 0], rolls: [0, 0], dbl: [0, 0], seat: Array(NP).fill(0), bad: [0, 0], turns: [0, 0] }
for (let g = 0; g < M; g++) {
  const S = G.create(crypto.getRandomValues(new Int32Array(1))[0]); for (let i = 0; i < NP; i++) G.addPlayer(S, 'p' + i, ['Ann', 'Bob', 'Cat', 'Dan', 'Eve', 'Fay'][i], false, { c: Math.floor(Math.random() * 6) }); if (S.host !== 'p0') throw Error('host'); G.act(S, 'p0', { t: 'start' }, 0)
  const all = f => { const b = S.players.map(p => p.bot); S.players.forEach(p => { p.bot = true }); try { return f() } finally { S.players.forEach((p, i) => { p.bot = b[i] }) } }, order = S.players.map(p => p.id); if (S.players.some(p => p.bot)) throw Error('bot'); let now = 0, k = 0
  while (S.phase === 'play' && k++ < 90000) {
    if (S.desk && S.desk.n < 0) { G.act(S, S.desk.who, { t: 'print', n: Math.random() < .5 ? 0 : 1 }, now); if (G.held(S)) continue }
    const a = all(() => G.answers(S, now)), c = all(() => G.spotted(S))
    if (c) { now = Math.max(now, c.due); G.act(S, c.to, { t: 'collect', id: c.id }, now) } else if (a) { now += a[2]; G.act(S, a[0], a[1], now) } else if (S.auction) { now = S.auction.ends; G.tick(S, now) }
    else { const w = G.waiting(S); if (!w) { now += 500; G.tick(S, now); continue } const m = G.houseMove(S, w); now += 900; if ((m.t === 'end' || m.t === 'roll') && S.claims.length) now = Math.max(now, S.free); const e = G.act(S, w, m, now); if (e && m.t !== 'offer') throw Error(m.t + ' ' + e) }
    for (const e of S.ev) { if (e.t === 'roll') { const j = e.who === 'p0' ? 0 : 1, s = e.d[0] + e.d[1]; R.rolls[j]++; R.pips[j] += s; R.d[j][s - 2]++; if (e.d[0] === e.d[1]) R.dbl[j]++ } if (e.t === 'turn') R.turns[e.who === 'p0' ? 0 : 1]++ }
    now += S.evMs; S.ev = []
  }
  if (S.phase !== 'over') { R.un++; continue } const w = S.players.find(p => p.rank === 1); if (w.id === 'p0') R.host++; R.seat[order.indexOf(w.id)]++
}
writeFileSync(process.argv[4], JSON.stringify(R)); console.log(JSON.stringify(R))
