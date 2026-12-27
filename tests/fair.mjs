// What the news does to whoever is ahead, over whole games between computer players, with and without somebody at the news desk who has a grudge. fair.mjs [GAMES] [ENGINE]
// (The owner, version 28: "they're ticking people off. Big players feel like they're getting cheated with too many disadvantages. Honestly the disadvantages also just make the game drag out.")
const G = await import(process.argv[3] || '../src/engine.js'), M = +process.argv[2] || 200, ok = (n, v) => { console.log(v ? 'ok  ' : 'BAD ', n); if (!v) process.exitCode = 1 }, BAD = ['dark', 'storm', 'check', 'strike'], owner = (L, g) => (L[G.owns.find(i => G.BOARD[i].g === g && G.BOARD[i].k === 'lot' && L[i])] || {}).o
for (const [np, grudge, sets] of [[4, false], [4, true], [3, true], [6, true], [2, false], [4, false, true]]) {
  const len = [], kinds = {}; let hits = 0, cost = 0, gain = 0, news = 0, row = 0, twice = 0, both = 0, lateBad = 0, most = 0, n = 0, open = [0, 0]
  for (let g = 0; g < M; g++) {
    const S = G.create(g * 7919 + np); G.addPlayer(S, 'h', 'Host'); S.players[0].bot = true; for (let i = 1; i < np; i++) G.act(S, 'h', { t: 'bot' }, 0); G.act(S, 'h', { t: 'start' }, 0); let z = g * 31 + 7, now = 0, k = 0, r = 1, at12, mine = {}; const rnd = () => (z = (z * 48271) % 2147483647) / 2147483647, hit = {}, last = { r: -9 }
    if (sets) { const N = k => Math.floor(rnd() * k), sh = a => { for (let i = a.length - 1; i > 0; i--) { const j = N(i + 1);[a[i], a[j]] = [a[j], a[i]] } return a }, gs = sh(G.GROUPS.map((_, i) => i)), ids = S.players.map(p => p.id); for (const i of G.owns) { const b = G.BOARD[i], w = b.k === 'lot' ? gs.indexOf(b.g) : -1; S.lots[i] = { o: w >= 0 && w < np ? ids[w] : ids[N(np)], l: 0, m: false } } } // everybody starts with one whole set, as after a lot of trading
    const top = () => G.alive(S).map(p => [G.worth(S, p.id), p.id]).sort((a, b) => b[0] - a[0])[0][1], hurts = (o, t) => o.k === 'strike' ? (o.who === t ? 3 : 0) : o.k === 'check' ? 1 : ['dark', 'storm'].includes(o.k) ? (owner(S.lots, o.g) === t ? 4 : -1) : o.k === 'party' ? (G.owns.some(i => G.BOARD[i].g === o.g && S.lots[i] && S.lots[i].o === t) ? -2 : 1) : o.k === 'bonus' ? -1 : 0
    const pick = () => { const a = S.desk.a, t = top(); if (a.every(o => BAD.includes(o.k))) both++; return +(hurts(a[1], t) > hurts(a[0], t)) }
    while (S.phase === 'play' && k++ < 60000 && S.round < 400) {
      if (grudge) for (const q of S.players) if (q.out && q.bot) { q.bot = false; q.away = 0 }
      const t = top(), L0 = Object.fromEntries(Object.entries(S.lots).map(([i, l]) => [i, { ...l }])), few = S.players.length > 2 && G.alive(S).length === 2, a = G.answers(S, now), c = G.spotted(S)
      if (S.desk && S.desk.n < 0 && !G.held(S) && rnd() < .3) { G.act(S, S.desk.who, { t: 'print', n: pick() }, now); S.ev = [] }
      if (G.held(S)) { now += 4000; G.act(S, S.desk.who, { t: 'print', n: pick() }, now) } else if (c) { now = Math.max(now, c.due); G.act(S, c.to, { t: 'collect', id: c.id }, now) } else if (a) { now += a[2]; G.act(S, a[0], a[1], now) } else if (S.auction) { now = S.auction.ends; G.tick(S, now) }
      else { const w = G.waiting(S), m = G.houseMove(S, w); now += 900; const e = G.act(S, w, m, now); if (e && (m.t === 'end' || m.t === 'roll')) now += 3000 }
      for (const e of S.ev) {
        if (e.t === 'news') { news++; kinds[e.k] = (kinds[e.k] || 0) + 1
          if (BAD.includes(e.k)) { if (few) lateBad++; if (S.round - last.r < 2) row++; last.r = S.round; const who = e.k === 'check' ? Object.keys(S.players.reduce((o, p) => (o[p.id] = 1, o), {})).filter(id => Object.values(L0).some(l => l.o === id && l.l)) : [e.who || owner(L0, e.g)]; if (e.k !== 'check' && S.round - (hit[who[0]] ?? -9) < 4) twice++; for (const id of who) hit[id] = S.round; if (who.includes(t)) { hits++; mine[g] = (mine[g] || 0) + 1 } }
          if (e.k === 'storm') for (const i in L0) if (L0[i].o === t && G.BOARD[i].g === e.g && S.lots[i] && S.lots[i].o === t && L0[i].l > S.lots[i].l) cost += (L0[i].l - S.lots[i].l) * G.BOARD[i].b }
        if (e.t === 'pay' && e.from === t && e.why === 'the inspectors') cost += e.n; if (e.t === 'pay' && e.to === t && /full set/.test(e.why || '')) gain += e.n
        if (e.t === 'move' && S.lots[e.to] && S.lots[e.to].o === t && e.who !== t && !S.lots[e.to].m) { const d = (S.dice || [3, 4])[0] + (S.dice || [3, 4])[1], a = G.rent(S, e.to, d), b = G.rent({ ...S, news: [] }, e.to, d); a < b ? cost += b - a : gain += a - b }
      }
      if (S.round !== r && S.phase === 'play') { if (r === 12) at12 = top(); r = S.round }
    }
    if (S.phase !== 'over') continue; n++; len.push(S.round); most = Math.max(most, mine[g] || 0); if (at12) { open[1]++; if (at12 === S.players.find(p => p.rank === 1).id) open[0]++ }
  }
  len.sort((a, b) => a - b); const M$ = x => '$' + (x / n / 1000).toFixed(1) + 'M'
  console.log(`     ${np} players${sets ? ', everybody starts with a set' : ''}${grudge ? ', whoever is out goes after the leader' : ''}: ${len[n >> 1]} rounds (90% by ${len[n * .9 | 0]}); the news hits the leader ${(hits / n).toFixed(1)} times a game (at most ${most}), costs them ${M$(cost)} and brings them ${M$(gain)}; whoever leads after round 12 wins ${(100 * open[0] / open[1]).toFixed(0)}%; ${(news / n).toFixed(1)} stories: ${Object.keys(kinds).sort((a, b) => kinds[b] - kinds[a]).map(k => k + ' ' + (kinds[k] / n).toFixed(1)).join(', ')}`)
  ok(`${np}: every game ends, never two bad stories to choose from, never bad news two rounds in a row, nobody hit twice within four rounds, none once two are left ${[M - n, both, row, twice, lateBad].some(Boolean) ? [M - n, both, row, twice, lateBad] : ''}`, n === M && !both && !row && !twice && !lateBad); ok(`${np}: it doesn\u2019t cost the leader more than it brings, give or take`, cost / n < 6000 && cost < gain * 1.6 + 1e6 && hits / n < 3)
}
