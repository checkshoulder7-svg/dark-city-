// Is anything tilted against people? The same brain plays every seat, and as far as the game knows one of them is a person. Whatever happens to that seat should happen to the others just as often. even.mjs [GAMES] [PLAYERS] [CATCH]
// CATCH: how often the person asks for their rent, 0 to 1. Left out, they miss it exactly as often as a computer does. (The owner: "There's no artificial difficulty right? Can you do a check")
import * as G from '../src/engine.js'
const M = +process.argv[2] || 400, NP = +process.argv[3] || 4, CATCH = process.argv[4] === undefined || process.argv[4] === '-' ? null : +process.argv[4], SALT = +process.argv[5] || 0, JSONOUT = process.argv[6] === 'json'
const T = () => ({ rolls: 0, sum: 0, dbl: 0, d: Array(36).fill(0), want: 0, got: 0, v: 0, buyWant: 0, buyGot: 0, buyV: 0, bad: 0, good: 0, dbl2: 0, pay: 0, cards: 0, cash: 0, tow: 0, turns: 0, land: [0, 0, 0], miss: [0, 0, 0], due: 0, lost: 0, offers: 0, won: 0, paid: 0, list: 0 })
const R = { n: 0, wins: 0, first: 0, firstWins: 0, rounds: 0, peeks: {}, flips: 0, flipped: 0, p: T(), c: T() }, HIDDEN = new Set(['rng', 'deck', 'paper', 'hits', 'nope', 'ed'])
const guard = S => new Proxy(S, { get(t, k) { if (HIDDEN.has(k)) R.peeks[k] = (R.peeks[k] || 0) + 1; return t[k] } }), size = n => n >= 5000 ? 2 : n >= 1500 ? 1 : 0
for (let g = 0; g < M; g++) {
  const S = G.create(crypto.getRandomValues(new Int32Array(1))[0]); G.addPlayer(S, 'h', 'Host'); for (let i = 1; i < NP; i++) G.act(S, 'h', { t: 'bot' }, 0); G.act(S, 'h', { t: 'start' }, 0)
  const h = G.P(S, 'h'), kind = id => id === 'h' ? R.p : R.c, think = f => { h.bot = true; const r = f(); h.bot = false; return r }; let now = 0, k = 0, seen = new Set(); const at = S.players.indexOf(h); if (!at) R.first++
  while (S.phase === 'play' && !h.out && k++ < 60000) {
    const V = guard(S), a = think(() => G.answers(V, now)); let c = think(() => G.spotted(S)); const lots0 = Object.fromEntries(Object.entries(S.lots).map(([i, L]) => [i, { ...L }]))
    if (CATCH !== null) { for (const q of S.claims) if (q.to === 'h' && !seen.has(q.id)) { seen.add(q.id); q.miss = Math.random() >= CATCH } c = think(() => G.spotted(S)) }
    for (const q of S.claims) if (!q.seen) { q.seen = 1; if (q.to !== 'h') { const s = size(q.n), t = kind(q.who); t.land[s]++; if (q.miss) t.miss[s]++ } else { R.p.due += q.n; if (q.miss) R.p.lost += q.n } if (q.to !== 'h') { R.c.due += q.n; if (q.miss) R.c.lost += q.n } }
    // would a computer decide anything differently if the others were computers, or people?
    if (k % 23 === 0 && !a && !c && !S.auction) { const w = G.waiting(S); if (w !== 'h') { const x = structuredClone(S), y = structuredClone(S); for (const q of y.players) if (q.id !== w) q.bot = !q.bot; R.flips++; if (JSON.stringify(G.houseMove(x, w)) !== JSON.stringify(G.houseMove(y, w))) R.flipped++ } }
    if (k % 7 === 0 && a && a[0] !== 'h') { const y = structuredClone(S); y.players.find(q => q.id === 'h').bot = true; const z = structuredClone(S); const f = L => { const r = G.answers({ ...L, players: L.players.map(q => ({ ...q, bot: q.id === a[0] })) }, now); return JSON.stringify(r) }; R.flips++; if (f(y) !== f(z) || f(z) !== JSON.stringify(a)) R.flipped++ }
    if (c) { now = Math.max(now, c.due); const e = G.act(S, c.to, { t: 'collect', id: c.id }, now); if (e) throw Error(e) }
    else if (a) { now += a[2]; const e = G.act(S, a[0], a[1], now); if (e && a[1].t !== 'yes') throw Error(e) }
    else if (S.auction) { now = S.auction.ends; G.tick(S, now) }
    else {
      const w = G.waiting(S), p = G.P(S, w), t = kind(w), m = G.houseMove(guard(S), w); now += 900; if ((m.t === 'end' || m.t === 'roll') && S.claims.length) now = Math.max(now, S.free)
      if (m.t === 'roll') { // where the dice could take them, against where they did
        const toll = [], buy = []; for (let x = 1; x < 7; x++) for (let y = 1; y < 7; y++) { const i = (p.pos + x + y) % G.N, L = S.lots[i]; toll.push(L && L.o !== w && !L.m ? G.rent(S, i, x + y) : 0); buy.push(G.BOARD[i].p && !L ? 1 : 0) }
        const free = !p.held, e = G.act(S, w, m, now); if (e) throw Error(e); const [x, y] = S.dice, j = (x - 1) * 6 + y - 1; t.rolls++; t.sum += x + y; t.d[j]++; if (x === y) t.dbl++
        if (free) { const E = toll.reduce((a, b) => a + b, 0) / 36, F = buy.reduce((a, b) => a + b, 0) / 36; t.want += E; t.got += toll[j]; t.v += toll.reduce((a, b) => a + (b - E) ** 2, 0) / 36; t.buyWant += F; t.buyGot += buy[j]; t.buyV += F - F * F }
      } else { const e = G.act(S, w, m, now); if (e && m.t !== 'offer') throw Error(m.t + ' ' + e); if (m.t === 'offer' && !e) (m.to === 'h' ? R.p : R.c).offers++ }
    }
    for (const e of S.ev) {
      if (e.t === 'turn') kind(e.who).turns++
      if (e.t === 'pay' && e.why === 'payday') { const t = kind(e.to); t.pay++; if (e.n > G.PAYDAY) t.dbl2++ }
      if (e.t === 'card') { const t = kind(e.who); t.cards++; t.cash += e.cash || 0 }
      if (e.t === 'tow') kind(e.who).tow++
      if (e.t === 'sold' && e.who) { const t = kind(e.who); t.won++; t.paid += e.n; t.list += G.BOARD[e.i].p }
      if (e.t === 'news') { const own = g => (Object.entries(lots0).find(([i]) => G.BOARD[i].g === g && G.BOARD[i].k === 'lot') || [0, {}])[1].o
        if (e.k === 'dark' || e.k === 'storm') { const o = own(e.g); if (o) kind(o).bad++ } else if (e.k === 'check') { for (const q of G.alive(S)) if (Object.values(lots0).some(L => L.o === q.id && L.l)) kind(q.id).bad++ } else if (e.k === 'grant') kind(e.who).good++ }
      if (e.t === 'pay' && /full set/.test(e.why || '')) kind(e.to).good++
    }
    now += S.evMs; S.ev = []
  }
  R.n++; R.rounds += S.round; if (S.phase === 'over' && !h.out && h.rank === 1) { R.wins++; if (!at) R.firstWins++ }
}
if (JSONOUT) console.log(JSON.stringify(R)); else console.log(R)
