// The copy of the game in the workshop, for trying out what isn't live yet. It starts in the middle of a game against the computer, and a panel sets off whatever you want to see.
// None of this is in the real game: build.mjs only puts it in with `node build.mjs try`.
import * as G from './engine.js'
import { ticket } from './arms.js'
const B = G.BOARD, lots = g => G.owns.filter(i => B[i].k === 'lot' && B[i].g === g), at = n => B.findIndex(b => b.n === n)
export const NEWS = [['fog', 'Fog'], ['rush', 'Land rush'], ['mute', 'No signal'], ['open', 'Open borders'], ['party', 'Festival'], ['cheap', 'Cheap cranes'], ['bonus', 'Guidebooks'], ['check', 'Inspectors'], ['storm', 'Storm'], ['dark', 'Power cut'], ['grant', 'Underdog']]
export const modes = { arms: true, teams: true, goals: true, dealt: false } // what the next test game has on
const calm = S => { S.claims = []; S.dues = []; S.auction = null; S.desk = null; S.dbl = 0; S.used = false; S.free = 0; S.trades = [] }
const show = (r, more = 1, now = Date.now()) => { r.S.seq += more; r.S.actAt = now; r.all(now) }
export function setUp(r, me) { // round six: everybody has a set and a few buildings, a third of the board is still free
  const S = r.S, k0 = G.mate(S, me), o = S.players.filter(p => p.id !== me).sort((a, b) => (a === k0) - (b === k0)).map(p => p.id) /* a partner comes last */, own = (g, w, l) => lots(g).forEach((i, k) => { S.lots[i] = { o: w, l: Array.isArray(l) ? l[k] : l, m: false } })
  calm(S); S.lots = {}; own(4, me, [2, 3, 2]); own(6, o[0], [3, 2, 2]); own(1, o[1], [1, 2, 2]); own(3, o[2], 1); S.lots[at('Tokyo')] = { o: me, l: 0, m: false }; S.lots[at('Night Train')] = { o: o[0], l: 0, m: false }
  S.players.forEach((p, i) => { p.cash = [7200, 8400, 6100, 9300][i % 4]; p.pos = [2, 13, 24, 33][i % 4]; p.held = 0 }); S.round = 6; S.turn = S.players.findIndex(p => p.id === me); S.step = 'roll'; S.dice = null; S.news = []; S.hands = { [me]: ['wreck', 'umbrella', 'train'], [o[0]]: ['umbrella'], [o[1]]: ['train'] }; S.safe = {}; S.dim = {}; S.ev = []; S.evMs = 0; show(r)
}
// the dice of the next roll are looked up beforehand, so that it really happens by the ordinary rules
const steer = (S, id, to, from) => { const p = G.P(S, id); p.pos = from; for (let k = 1; k < 6000; k++) { const c = JSON.parse(JSON.stringify(S)); c.rng = k * 7 + 1; if (!G.act(c, id, { t: 'roll' }, 1) && G.P(c, id).pos === to && c.claims.length) { S.rng = k * 7 + 1; return true } } return false }
const other = (S, me) => S.players.find(p => !G.mates(S, p.id, me) && !p.out)
export function story(r, me, k) {
  const S = r.S; if (S.phase !== 'play') return; calm(S); S.ev = []; S.evMs = 0; S.news = []; S.hits = {}; if (S.round < 3) S.round = 3
  S.turn = S.players.findIndex(p => p.id === me); S.step = 'roll'; S.dice = null; for (const p of S.players) p.held = 0 // one thing at a time, on your turn
  if (k === 'open') { const o = other(S, me); for (const p of [G.P(S, me), o]) { p.pos = G.CUSTOMS; p.held = 1 } }
  if (k === 'mute') { // and one of the others is about to land on you
    const o = other(S, me); let mine = G.lotsOf(S, me).filter(i => B[i].k === 'lot' && !S.lots[i].m && G.rent(S, i) >= 100); if (!mine.length) { S.lots[at('Paris')] = { o: me, l: 0, m: false }; mine = [at('Paris')] } mine.sort((a, b) => G.rent(S, b) - G.rent(S, a)); delete S.hands[o.id]; G.tell(S, 'mute'); S.turn = S.players.indexOf(o); S.step = 'roll'; S.dice = null
    for (const i of mine) if (steer(S, o.id, i, (i - 7 + G.N) % G.N)) break; return show(r)
  }
  if (!G.tell(S, k)) return false; if (S.auction) S.auction.ends = Date.now() + S.evMs + 16000; show(r)
}
export function take(r, me, c) { const S = r.S, H = S.hands[me] ||= []; if (H.length >= G.HAND) H.shift(); H.push(c); S.used = false; S.safe = {}; S.ev = [{ t: 'got', who: me, c }]; S.evMs = 2700; if (G.cur(S).id !== me || S.step !== 'roll' || S.dbl) { calm(S); S.turn = S.players.findIndex(p => p.id === me); S.step = 'roll'; S.dice = null; G.P(S, me).held = 0 } show(r) }
export function hit(r, me) { // one of them plays a card on you, a different one every time
  const S = r.S, o = other(S, me), kinds = ['train', 'wreck', 'bulb'], n = hit.n = ((hit.n ?? -1) + 1) % 3; calm(S); S.safe = {}; S.turn = S.players.indexOf(o); S.step = 'roll'; S.dice = null; S.ev = []; S.evMs = 0; o.held = 0
  for (let q = 0; q < 3; q++) { const c = kinds[(n + q) % 3], T = G.targets(S, o.id, c), a = { t: 'card', c }; S.hands[o.id] = [c]; if (c === 'wreck') a.i = T.find(i => S.lots[i].o === me); else if (c === 'bulb') a.g = T.find(g => S.lots[lots(g)[0]].o === me); else a.id = me; if ((a.i ?? a.g ?? a.id) === undefined) continue; if (!G.act(S, o.id, a, Date.now())) return show(r, 0) }
}
export function deal(r, me) { // one of them wants a card of yours
  const S = r.S, o = other(S, me), H = S.hands[me] ||= []; if (!H.length) H.push('wreck'); S.hands[o.id] = ['bulb']; S.trades = []; S.auction = null; S.dues = []; S.claims = []; G.act(S, o.id, { t: 'offer', to: me, give: { cash: 900, lots: [], pass: 0, cards: ['bulb'] }, get: { cash: 0, lots: [], pass: 0, any: 1 } }, Date.now()); show(r)
}
const CHAT = ['Anyone selling Paris?', 'That rent is criminal', 'I\u2019m one bad roll away from broke', 'Who keeps buying the trains?', 'Don\u2019t you dare build there', 'Trade me Cairo and we\u2019re friends again', 'Good luck on that corner']
export function talk(r, me) { // one of the others says something in the chat
  const S = r.S, L = S.players.filter(p => p.id !== me && !p.out), n = talk.n = (talk.n ?? -1) + 1, p = L[n % L.length], l = { id: r.talk.length ? r.talk[r.talk.length - 1].id + 1 : 1, w: p.id, n: p.name, x: CHAT[n % CHAT.length], at: Date.now() }; r.talk.push(l); for (const c of r.io.conns()) c.send({ t: 'line', l })
}
export function goal(r, me) { // yours is done, and your next turn comes round
  const S = r.S; if (!S.goals[me]) return; calm(S); S.goals[me] = { k: 'sets' }; for (const g of [0, 1, 2, 3, 4, 5, 6, 7]) { const L = lots(g); if (L.some(i => S.lots[i] && S.lots[i].o === me)) continue; const f = L.find(i => !S.lots[i]); if (f !== undefined) S.lots[f] = { o: me, l: 0, m: false } } if (G.progress(S, me, 'sets')[0] < 6) S.goals[me] = { k: 'rich' }, G.P(S, me).cash = S.opts.cash * 2
  const n = S.players.length, last = S.players[(S.players.findIndex(p => p.id === me) + n - 1) % n]; S.players.forEach(p => { p.held = 0 }); S.turn = S.players.indexOf(last); S.step = 'manage'; S.news = []; G.act(S, last.id, { t: 'end' }, Date.now()); show(r, 0)
}
export function win(r, me) { // the others run out of money
  const S = r.S; calm(S); for (const p of S.players.filter(p => !p.out && !G.mates(S, p.id, me))) { S.dues = []; S.turn = S.players.indexOf(p); if (S.phase === 'play') G.act(S, p.id, { t: 'fold' }, Date.now()) } show(r, 0)
}
const chip = (k, t, on) => `<button class="btn sm${on ? ' teal' : ''}" data-a="b-mode" data-k="${k}" aria-pressed="${on}">${t}</button>`
export const panel = (D, w) => `<button class="btn hot" data-a="b-talk">Let somebody chat</button><h5>Late news</h5><div class="chips">${NEWS.map(([k, t]) => `<button class="btn sm" data-a="b-news" data-k="${k}">${t}</button>`).join('')}</div>${D.opts.arms ? `<h5>Take a card</h5><div class="deck8">${G.ARMS.map(c => `<button data-a="b-card" data-c="${c.k}" aria-label="${c.t}">${ticket(c.k, w)}</button>`).join('')}</div><button class="btn" data-a="b-hit">Let somebody play one on you</button><button class="btn" data-a="b-deal">Let somebody offer you a card</button>` : ''}<div class="row">${D.goal && !D.goal.r ? '<button class="btn" data-a="b-goal">Reach my goal</button>' : ''}<button class="btn" data-a="b-win">Win the game</button></div><h5>Another game with</h5><div class="chips">${chip('arms', 'Arsenal', modes.arms)}${chip('teams', 'Teams of two', modes.teams)}${chip('dealt', 'Dealt cities', modes.dealt)}${chip('goals', 'Secret goals', modes.goals)}</div><div class="row"><button class="btn" data-a="b-again" data-k="new">From the start</button><button class="btn" data-a="b-again">From the middle</button></div>`
