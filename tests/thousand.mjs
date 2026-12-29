// How a game goes: a stat list over whole games with the settings everybody starts with, all seats played equally well, one of them a person as far as the game knows. thousand.mjs [GAMES] [PLAYERS]
// (The owner: "Run a thousand games and give me a stat list of how it goes")
import * as G from '../src/engine.js'
const M = +process.argv[2] || 1000, NP = +process.argv[3] || 4, L = () => [], q = (a, p = .5) => a.slice().sort((x, y) => x - y)[Math.floor((a.length - 1) * p)], sum = a => a.reduce((x, y) => x + y, 0), avg = a => sum(a) / (a.length || 1)
const R = { rounds: [], secs: [], wins: 0, seat: Array(NP).fill(0), rolls: [0, 0], pips: [0, 0], dbl: 0, trip: 0, got: 0, slid: 0, gotM: 0, slidM: 0, rent: [], top: [], topAt: {}, deals: [], auctions: [], offers: 0, bargain: [], news: {}, customs: [], outs: [], firstSet: [], sets: [], sky: [], skyGames: 0, lead10: [0, 0], lead20: [0, 0], lead5: [0, 0], last10: 0, winSets: {}, winN: [], landed: Array(G.N).fill(0), earned: Array(G.N).fill(0), winWorth: [], fast: 1e9, slow: 0, wipe: [], never: 0, stays: 0, mort: [], hub3: [0, 0], pay: 0, close: 0, how: { fold: 0 } }
for (let g = 0; g < M; g++) {
  const S = G.create(crypto.getRandomValues(new Int32Array(1))[0]); G.addPlayer(S, 'h', 'Host'); for (let i = 1; i < NP; i++) G.act(S, 'h', { t: 'bot' }, 0); G.act(S, 'h', { t: 'start' }, 0)
  const h = G.P(S, 'h'), all = f => { const b = h.bot; h.bot = true; try { return f() } finally { h.bot = b } }, order = S.players.map(p => p.id), n = { deals: 0, auc: 0, tow: 0, mort: 0 }, marks = {}, bottom = {}; let now = 0, k = 0, big = [0], first = 0, sky = 0, r = 1
  const rank = () => G.alive(S).map(p => [G.worth(S, p.id), p.id]).sort((a, b) => b[0] - a[0])
  while (S.phase === 'play' && k++ < 90000) {
    const a = all(() => G.answers(S, now)), c = all(() => G.spotted(S)), claims = S.claims.slice()
    if (G.held(S) || S.desk && S.desk.n < 0) { G.act(S, S.desk.who, { t: 'print', n: Math.random() < .5 ? 0 : 1 }, now); if (!S.ev.length) S.ev = [] } // knocked out: they pick a headline, either one
    else if (c) { now = Math.max(now, c.due); G.act(S, c.to, { t: 'collect', id: c.id }, now); R.got++; R.gotM += c.n; R.rent.push(c.n); R.earned[c.i] += c.n; if (c.n > big[0]) big = [c.n, c.i] }
    else if (a) { now += a[2]; const e = G.act(S, a[0], a[1], now); if (a[1].t === 'yes' && !e) n.deals++ }
    else if (S.auction) { now = S.auction.ends; G.tick(S, now) }
    else { const w = G.waiting(S), m = G.houseMove(S, w); now += 900; if ((m.t === 'end' || m.t === 'roll') && S.claims.length) now = Math.max(now, S.free); const e = G.act(S, w, m, now); if (e && m.t !== 'offer') throw Error(m.t + ' ' + e); if (m.t === 'offer' && !e) R.offers++; if (m.t === 'mort' && !e) n.mort++ }
    for (const e of S.ev) {
      if (e.t === 'roll') { const j = e.who === 'h' ? 0 : 1; R.rolls[j]++; R.pips[j] += e.d[0] + e.d[1]; if (e.d[0] === e.d[1]) R.dbl++ }
      if (e.t === 'move') R.landed[e.to]++
      if (e.t === 'slip') { R.slid++; R.slidM += e.n }
      if (e.t === 'sold') { n.auc++; if (e.who) R.bargain.push(e.n / G.BOARD[e.i].p) }
      if (e.t === 'news') R.news[e.k] = (R.news[e.k] || 0) + 1
      if (e.t === 'tow') n.tow++
      if (e.t === 'out') R.outs.push([g, S.round])
      if (e.t === 'set' && !first) first = S.round
      if (e.t === 'build' && e.l === G.TOP) sky++
      if (e.t === 'stay') R.stays++
    }
    now += S.evMs; S.ev = []
    if (S.round !== r) { r = S.round; if ([6, 11, 21].includes(r) && S.phase === 'play') { const o = rank(); marks[r - 1] = o[0][1]; if (r === 11) bottom.a = o[o.length - 1][1] } }
  }
  if (S.phase !== 'over') { R.never++; continue }
  const w = S.players.find(p => p.rank === 1); R.rounds.push(S.round); R.secs.push(now / 1000); if (w.id === 'h') R.wins++; R.seat[order.indexOf(w.id)]++; R.deals.push(n.deals); R.auctions.push(n.auc); R.customs.push(n.tow); R.mort.push(n.mort); R.top.push(big[0]); R.topAt[big[1]] = (R.topAt[big[1]] || 0) + 1; if (first) R.firstSet.push(first); R.sky.push(sky); if (sky) R.skyGames++
  for (const [r, key] of [[5, 'lead5'], [10, 'lead10'], [20, 'lead20']]) if (marks[r]) { R[key][1]++; if (marks[r] === w.id) R[key][0]++ } if (bottom.a) { R.lastN = (R.lastN || 0) + 1; if (bottom.a === w.id) R.last10++ }
  R.winWorth.push(w.worth); 
}
const $ = n => n >= 1000 ? '$' + (n / 1000).toFixed(n >= 1e5 ? 0 : 1) + 'M' : '$' + Math.round(n) + 'K', pc = (a, b) => (100 * a / b).toFixed(1) + '%', sets = G.GROUPS.map((name, g) => { const c = G.owns.filter(i => G.BOARD[i].g === g && G.BOARD[i].k === 'lot'); return [name, sum(c.map(i => R.earned[i])) / M] }).sort((a, b) => b[1] - a[1]), F = {}; for (const [g, r] of R.outs) if (!(g in F)) F[g] = r
console.log(`${M} games, ${NP} players, ${R.never} never ended
WINS   the person ${R.wins} (${pc(R.wins, M)}), each computer ${((M - R.wins) / (NP - 1)).toFixed(0)}; by turn order ${R.seat.join(' / ')}
LENGTH rounds: usual ${q(R.rounds)}, shortest ${q(R.rounds, 0)}, longest ${q(R.rounds, 1)}, middle 80% ${q(R.rounds, .1)}-${q(R.rounds, .9)}; computers alone would take ${(q(R.secs) / 60).toFixed(0)} min
DICE   ${sum(R.rolls)} rolls, person ${(R.pips[0] / R.rolls[0]).toFixed(3)}, computers ${(R.pips[1] / R.rolls[1]).toFixed(3)}, doubles ${pc(R.dbl, sum(R.rolls))}
RENT   asked for ${pc(R.got, R.got + R.slid)} of the time (${pc(R.gotM, R.gotM + R.slidM)} of the money); usual rent ${$(q(R.rent))}, average ${$(avg(R.rent))}; biggest of a game usually ${$(q(R.top))}, biggest of all ${$(q(R.top, 1))}
FIRST  full set in round ${q(R.firstSet)} usually (${R.firstSet.length} games had one); first player out in round ${q(Object.values(F))} usually
BUILT  skyscrapers ${avg(R.sky).toFixed(1)} a game, none at all in ${M - R.skyGames}
TRADES ${avg(R.deals).toFixed(1)} a game (${(R.offers / M).toFixed(1)} offers); auctions ${avg(R.auctions).toFixed(1)}, for ${(100 * avg(R.bargain)).toFixed(0)}% of the price; mortgages ${avg(R.mort).toFixed(1)}; customs ${avg(R.customs).toFixed(1)}
LEADER after round 5 wins ${pc(...R.lead5)}, 10 ${pc(...R.lead10)}, 20 ${pc(...R.lead20)}; last after round 10 still wins ${pc(R.last10, R.lastN)}
NEWS   ${(sum(Object.values(R.news)) / M).toFixed(1)} a game: ${Object.entries(R.news).sort((a, b) => b[1] - a[1]).map(([k, n]) => k + ' ' + (n / M).toFixed(1)).join(', ')}
SETS   rent a game: ${sets.map(([n, x]) => n + ' ' + $(x)).join(', ')}
SPOTS  most landed on: ${R.landed.map((n, i) => [n, G.BOARD[i].n]).sort((a, b) => b[0] - a[0]).slice(0, 6).map(([n, x]) => `${x} ${(n / M).toFixed(1)}`).join(', ')}; least: ${R.landed.map((n, i) => [n, G.BOARD[i].n]).sort((a, b) => a[0] - b[0]).slice(0, 3).map(([n, x]) => `${x} ${(n / M).toFixed(1)}`).join(', ')}
EARNS  most rent: ${R.earned.map((n, i) => [n, G.BOARD[i].n]).sort((a, b) => b[0] - a[0]).slice(0, 5).map(([n, x]) => `${x} ${$(n / M)}`).join(', ')}; the biggest rent of the game most often in ${Object.entries(R.topAt).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([i, n]) => G.BOARD[i].n + ' ' + n).join(', ')}`)
