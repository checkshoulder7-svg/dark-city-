// Dark City: the rules. No screen, no network. The same file runs on the phone that hosts a Wi-Fi game and on the server.
export const PROTO = 7 // goes up whenever the board or the rules change, so phones on different versions never share a game
// All money is in thousands: 20000 is $20M. Everything stays a multiple of 10, so it always prints cleanly.
export const START_CASH = 10000, /* the owner: "almost never see auctions". It was 20000 */ PAYDAY = 2500, FEE = 500, MAXP = 6, TOP = 4, TOKENS = 36
export const LEVELS = ['Shops', 'Low-rise', 'Mid-rise', 'High-rise', 'Skyscraper']
export const money = n => { const a = Math.abs(Math.round(n)), m = n < 0 ? '\u2212$' : '$'; return a < 1000 ? m + a + 'K' : m + String(Math.round(a / 10) / 100) + 'M' }

const lot = (n, g, p, r, b) => ({ k: 'lot', n, g, p, r, b })
export const GROUPS = ['Northern lights', 'Thin air', 'Grand bazaars', 'Old stone', 'Canals', 'Fiesta', 'Big harbours', 'Bright lights']
// A square of 40: four corners and nine spaces a side. Every side holds two whole sets of three with something else between them, so a set never runs round a corner (the owner's rule).
// The first and last space on each side are never for sale, so every city has room for its buildings beside it.
export const BOARD = [
  { k: 'payday', n: 'Payday' },
  { k: 'news', n: 'Late news' },
  lot('Winnipeg', 0, 800, [50, 350, 1100, 2700, 4400], 700),
  lot('Oslo', 0, 800, [50, 350, 1100, 2700, 4400], 700),
  lot('Reykjavik', 0, 1000, [80, 450, 1350, 3300, 5300], 700),
  { k: 'hub', n: 'Night Train', p: 2400 },
  lot('La Paz', 1, 1100, [80, 450, 1300, 3000, 4900], 800),
  lot('Cusco', 1, 1100, [80, 450, 1300, 3000, 4900], 800),
  lot('Kathmandu', 1, 1300, [100, 520, 1500, 3400, 5500], 800),
  { k: 'mail', n: 'Postcard' },
  { k: 'customs', n: 'Customs' },
  { k: 'news', n: 'Late news' },
  lot('Marrakech', 2, 1500, [130, 700, 2000, 4500, 7000], 1000),
  lot('Mumbai', 2, 1500, [130, 700, 2000, 4500, 7000], 1000),
  lot('Istanbul', 2, 1700, [150, 800, 2250, 5000, 7800], 1000),
  { k: 'svc', n: 'Duty Free', p: 2000 },
  lot('Cairo', 3, 2000, [170, 950, 2700, 5900, 9000], 1200),
  lot('Athens', 3, 2000, [170, 950, 2700, 5900, 9000], 1200),
  lot('Rome', 3, 2300, [200, 1050, 3000, 6600, 10000], 1200),
  { k: 'mail', n: 'Postcard' },
  { k: 'layover', n: 'Layover' },
  { k: 'news', n: 'Late news' },
  lot('Venice', 4, 2500, [230, 1200, 3500, 7500, 11000], 1300),
  lot('Bangkok', 4, 2500, [230, 1200, 3500, 7500, 11000], 1300),
  lot('Amsterdam', 4, 2800, [250, 1350, 3900, 8200, 12000], 1300),
  { k: 'hub', n: 'Red-eye', p: 2400 },
  lot('Lisbon', 5, 3000, [280, 1500, 4400, 9000, 13000], 1500),
  lot('Havana', 5, 3000, [280, 1500, 4400, 9000, 13000], 1500),
  lot('Rio', 5, 3300, [300, 1700, 4900, 9800, 14000], 1500),
  { k: 'mail', n: 'Postcard' },
  { k: 'search', n: 'Random search' },
  { k: 'news', n: 'Late news' },
  lot('Cape Town', 6, 3600, [330, 1900, 5500, 10500, 15000], 1600),
  lot('Sydney', 6, 3600, [330, 1900, 5500, 10500, 15000], 1600),
  lot('Hong Kong', 6, 4000, [370, 2150, 6200, 12000, 17000], 1600),
  { k: 'hub', n: 'Last Ferry', p: 2400 },
  lot('Paris', 7, 4500, [450, 2500, 7200, 13300, 19000], 1800),
  lot('New York', 7, 4500, [450, 2500, 7200, 13300, 19000], 1800),
  lot('Tokyo', 7, 5500, [600, 3000, 8600, 16000, 22500], 1800),
  { k: 'tax', n: 'Property tax' }
]
export const N = BOARD.length, at = n => BOARD.findIndex(b => b.n === n), CUSTOMS = at('Customs'), LAYOVER = at('Layover')
export const owns = BOARD.map((b, i) => (b.p ? i : -1)).filter(i => i >= 0)
const members = GROUPS.map((_, g) => BOARD.map((b, i) => (b.g === g ? i : -1)).filter(i => i >= 0))
export const HUBS = BOARD.map((b, i) => (b.k === 'hub' ? i : -1)).filter(i => i >= 0)
export const DUTY = at('Duty Free'), HUB_RENT = [0, 350, 1000, 2700], DUTY_RENT = 100 // Duty Free charges this much for every dot on the dice
export const family = i => BOARD[i].k === 'lot' ? members[BOARD[i].g] : BOARD[i].k === 'hub' ? HUBS : [DUTY]

export const MAIL = [
  { x: 'Somebody in Lisbon finally pays you back.', cash: 1300 },
  { x: 'Your old arcade cabinet sells for silly money.', cash: 800 },
  { x: 'A film crew wants your rooftop for one night.', cash: 1200 },
  { x: 'You clean out the fountain at the mall. It\u2019s your mall, so it\u2019s fine.', cash: 600 },
  { x: 'Your synth record charts in exactly one country.', cash: 900 },
  { x: 'You sell the jet ski. Good riddance.', cash: 700 },
  { x: 'Your aunt tucks some cash in with the holiday photos.', cash: 500 },
  { x: 'The lobby floods. The nice lobby.', cash: -1500 },
  { x: 'All the neon needs new tubes. All of it.', cash: -1200 },
  { x: 'You fed the meter. In the wrong city.', cash: -500 },
  { x: 'The power bill arrives in a box.', cash: -800 },
  { x: 'Your karaoke night goes viral. Everyone pays you $250K.', each: 250 },
  { x: 'You grab the bill without looking. Pay everyone $200K.', each: -200 },
  { x: 'Every sign gets repainted. $300K for each level you\u2019ve built.', fix: 300 },
  { x: 'The elevators all want checking. $200K for each level you\u2019ve built.', fix: 200 },
  { x: 'You left your charger at the next stop. Go to the next train, plane or ferry.', hub: 1 },
  { x: 'You slept through your stop. Go back four spaces.', back: 4 },
  { x: 'The boss signs off early. Go to Payday.', to: 0 },
  { x: 'There is a live lobster in your carry-on. Straight to customs.', tow: 1 },
  { x: 'You know somebody at the front of the customs line. Keep this for later.', pass: 1 },
  { x: 'A friend swears Tokyo is better at night. Go and see.', to: at('Tokyo') },
  { x: 'Your cover band is booked in Rio. Go there.', to: at('Rio') },
  { x: 'Cheap seats to Cairo, leaving right now. Go there.', to: at('Cairo') },
  { x: 'Flight cancelled. Enjoy the layover.', to: LAYOVER }
]

// Late news changes the city. Most of it is for everybody.
// From version 14 (the owner wanted events that also touch full sets, so a game stays open) to 27 more than half was a blow to whoever was doing best. "They're ticking people off. Big players feel like they're getting cheated with too many disadvantages. Honestly the disadvantages also just make the game drag out" (the owner, version 28). Since then there is less of it, never two rounds in a row, and nobody is hit twice within four.
// Version 38 brought fog, land rushes, open borders and no signal, and took the storm, the power cut and the underdog's money out. That was a misunderstanding: "Oh no oops I didn't mind those sorry didn't want that removed" (the owner). They're back since version 39. What it all costs the leader is measured in tests/fair.mjs.
// t: its name. x: what it says. {g} a set, {c} a city, {p} whoever is at customs.
export const NEWS = [
  { k: 'party', t: 'Festival', x: 'Everybody wants to go to {g}. Rent there is doubled for two rounds.' },
  { k: 'party', t: 'Festival', x: 'The song of the summer is about {g}. Rent there is doubled for two rounds.' },
  { k: 'party', t: 'Festival', x: 'A film crew is shooting in {g}, and everybody comes to watch. Rent there is doubled for two rounds.' },
  { k: 'bonus', t: 'Guidebooks', x: 'The new guidebooks are out. The bank pays $500K for every full set.' },
  { k: 'bonus', t: 'Guidebooks', x: 'The streets have never looked better. The bank pays $500K for every full set.' },
  { k: 'cheap', t: 'Cheap cranes', x: 'Cranes are going cheap. Building costs half for two rounds.' },
  { k: 'cheap', t: 'Cheap cranes', x: 'Two builders are fighting over the same job. Building costs half for two rounds.' },
  { k: 'fog', t: 'Fog', x: 'Nobody can see past the next corner. Everybody rolls one die on their next turn.' }, // it lasted two rounds until version 43: "Make fog only one turn" (the owner),
  { k: 'fog', t: 'Fog', x: 'The harbour fog has come up into the streets. Everybody rolls one die on their next turn.' },
  { k: 'rush', t: 'Land rush', x: '{c} goes to auction right now. Anybody can bid.' },
  { k: 'rush', t: 'Land rush', x: 'Everybody suddenly wants a plot in {c}. It goes to auction right now.' },
  { k: 'open', t: 'Open borders', x: 'Customs lets everybody out. {p}' },
  { k: 'mute', t: 'No signal', x: 'The phones are dead, so no rent alerts for a whole round. Watch your cities, and tap one to collect.' },
  { k: 'check', t: 'Inspectors', x: 'Building inspectors, everywhere, all at once. $100K for every level you\u2019ve built.' },
  { k: 'grant', t: 'Underdog', x: 'The bank bets on the underdog. {p} gets $2M.' },
  { k: 'grant', t: 'Underdog', x: 'A rich stranger likes {p}\u2019s style. {p} gets $2M.' },
  { k: 'dark', t: 'Power cut', x: 'The power is out all over {g}. No rent there for a whole round.' },
  { k: 'dark', t: 'Power cut', x: 'Somebody dug up every street in {g}. No rent there for a whole round.' },
  { k: 'storm', t: 'Storm', x: 'A storm hits {g}. One building there loses a level.' },
  { k: 'storm', t: 'Storm', x: 'Somebody in {g} used the cheap concrete. One building there loses a level.' }
]
export const LEVY = 100, GRANT = 2000, BONUS = 500
// The arsenal, an experiment the host can switch on (the owner: "each player having an arsenal and a way to get arsenal cards. These cards could be used to attack other players. I wanna keep it fair feeling").
// Postcards bring one card each ("rare, about 3 each"). One a turn, before you roll; three in your hand; safe for a full round after a hit. No card takes a city or knocks anybody out.
export const ARMS = [
  { k: 'wreck', t: 'Wrecking crew', kind: 'hit', who: 'Any building', when: 'Before you roll', x: 'One building loses a level. Its owner gets half the cost back.' },
  { k: 'train', t: 'Wrong train', kind: 'hit', who: 'Any player', when: 'Before you roll', x: 'Send a player to a random square. They pay whatever it costs there.' }, // the owner: "Make it send a player of your choice to a random square. Forget the 2 mill." Spin the globe did the same, and is gone
  { k: 'bulb', t: 'Power cut', kind: 'hit', who: 'Any full set', when: 'Before you roll', x: 'One full set earns no rent for a round.' },
  { k: 'umbrella', t: 'Insurance', kind: 'block', who: 'You', when: 'By itself', x: 'Stops the next attack on you, even when you\u2019re away.' },
  { k: 'letter', t: 'Return to sender', kind: 'block', who: 'You', when: 'By itself', x: 'The next attack on you hits whoever played it.' },
  { k: 'case', t: 'First class', kind: 'self', who: 'You', when: 'Instead of a roll', x: 'Go to any square instead of rolling.' },
  { k: 'shades', t: 'Dark glasses', kind: 'self', who: 'You', when: 'Before you roll', x: 'Next time you land, the landlord gets no alert.' }
]
export const HAND = 3, arm = k => ARMS.find(c => c.k === k)
// A public notice: one player pays, it's printed like the news, and everybody sees it. (The owner: "make it cost like 250k. Everybody will see that one. Make it look something like a news card")
export const NOTICE = 250, WORDS = 120, reading = x => Math.min(6500, 2600 + 35 * x.length) // what it costs, how long it may be, and how long the card stays up
export const plain = (x, n) => [...String(x ?? '').replace(/[\u0000-\u001f\u007f\u200b\u200e\u200f\u2028-\u202e\u2066-\u2069\ufeff]+/g, ' ').replace(/\s+/g, ' ').trim()].slice(0, n).join('').trim() // what somebody typed, on one line
export const DESK = 14000 // how long somebody who is out has to pick the headline

export const ROUNDS = [15, 25, 40, 0], CASH = [10000, 15000, 20000, 30000]
// Rent has to be asked for. A visitor can't end their turn for this long after landing, so a landlord always has a fair chance.
export const HUSH = 5000 // and this long when nobody told them, because they have to see it for themselves
export const GRACE = 2800 // how long a landlord always gets to notice, before the visitor may move on
export const TIMES = [0, 30, 60, 120] // seconds for a whole turn
export const defaults = () => ({ rounds: 0, /* to the end, unless the host changes it (the owner asked) */ auction: true, pot: true, /* fines wait on Layover for whoever lands there (the owner: on by default, December 29) */ arms: false, /* the arsenal */ teams: false, dealt: false, goals: false, /* all four are experiments, off unless the host turns them on */ timer: 0, day: false, /* all day: it waits for everybody, however long they take */ ask: true, desk: true, /* whoever is out runs the news (the owner: "make it an option, some people don't like it"). Games from before version 22 don't say, and have it */ cash: START_CASH })

function rnd(S) { // mulberry32, kept in the state so a saved game carries on the same way
  let t = (S.rng = (S.rng + 0x6d2b79f5) | 0)
  t = Math.imul(t ^ (t >>> 15), t | 1)
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296
}
const die = S => 1 + Math.floor(rnd(S) * 6)
const shuffled = (S, a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd(S) * (i + 1));[a[i], a[j]] = [a[j], a[i]] } return a }

// What the recap at the end is made of: every round's standings (`hist`), and a few running totals (`tally`)
const blank = () => ({ rent: {}, bill: null, slid: {}, held: {}, via: {}, deal: null, saved: {}, ed: {} })
const fresh = () => ({ turn: 0, step: 'roll', dice: null, dbl: 0, lots: {}, deck: [], auction: null, dues: [], claims: [], free: 0, trades: [], round: 1, pot: 0, news: [], paper: [], desk: null, ed: null, stays: [], hist: [], tally: blank(), log: [], bt: {}, notices: [], hits: {}, hands: {}, arms: [], safe: {}, dim: {}, used: false, goals: {}, paid: {} })
export const create = seed => ({ v: PROTO, phase: 'lobby', rng: seed | 0, opts: defaults(), players: [], host: null, tid: 1, seq: 0, ev: [], evMs: 0, actAt: 0, began: 0, ...fresh() })
export const P = (S, id) => S.players.find(p => p.id === id)
export const cur = S => S.players[S.turn]
export const alive = S => S.players.filter(p => !p.out)
export const lotsOf = (S, id) => owns.filter(i => S.lots[i] && S.lots[i].o === id)
export const hasSet = (S, id, i) => family(i).every(j => S.lots[j] && S.lots[j].o === id)
export const countIn = (S, id, i) => family(i).filter(j => S.lots[j] && S.lots[j].o === id).length
export const mortValue = i => BOARD[i].p / 2
export const clearCost = i => Math.ceil(BOARD[i].p * .055) * 10
export const sellValue = i => BOARD[i].b / 2

// In a last-one-standing game rents climb after round 15, and that is what ends it. Paydays only stop after round 60, for the rare game that won't end.
// Until version 16 they stopped after round 30. The owner's friends took it for a bug, and in simulations it made no difference: four players finish around round 33 either way.
export const LASTPAY = 60
export const climb = S => S.opts && !S.opts.rounds && S.round > 15 ? 1 + .5 * Math.ceil((S.round - 15) / 5) : 1
export const payday = S => !S.opts.rounds && S.round > LASTPAY ? 0 : PAYDAY
export const foggy = S => (S.news || []).some(n => n.k === 'fog'), muted = S => (S.news || []).some(n => n.k === 'mute')
export const newsOn = (S, i) => { const o = S.lots[i] && S.lots[i].o; return (S.news || []).filter(n => n.k === 'strike' ? n.who === o : n.g !== undefined && BOARD[i].g === n.g) } // what's in the news about a city right now
const swing = (S, i) => newsOn(S, i).reduce((m, n) => n.k === 'party' ? m * 2 : 0, 1)
export const rent = (S, i, sum) => Math.round(baseRent(S, i, sum) * climb(S) * swing(S, i) / 10) * 10
export const buildCost = (S, i) => (S.news || []).some(n => n.k === 'cheap') ? Math.round(BOARD[i].b / 20) * 10 : BOARD[i].b
function baseRent(S, i, sum) {
  const L = S.lots[i], b = BOARD[i]
  if (!L || L.m) return 0
  if (b.k === 'lot') return L.l ? b.r[L.l] : b.r[0] * (hasSet(S, L.o, i) ? 2 : 1)
  if (b.k === 'hub') return HUB_RENT[countIn(S, L.o, i)]
  return (sum || 7) * DUTY_RENT
}
export function worth(S, id) {
  const p = P(S, id); let w = p.cash
  for (const i of lotsOf(S, id)) { const L = S.lots[i]; w += L.m ? BOARD[i].p / 2 : BOARD[i].p; if (L.l) w += L.l * BOARD[i].b }
  return w
}
export function raisable(S, id) {
  let w = 0
  for (const i of lotsOf(S, id)) { const L = S.lots[i]; if (!L.m) w += mortValue(i); if (L.l) w += L.l * sellValue(i) }
  return w
}
const kin = (S, id, i) => family(i).filter(j => S.lots[j] && S.lots[j].o === id) // your own cities in this set
const built = (S, i) => kin(S, S.lots[i].o, i).some(j => S.lots[j].l)
// You can only build once you own the whole set, one step at a time all round it, and not while one of the three is mortgaged.
export const canBuild = (S, id, i) => {
  const L = S.lots[i]; return !!L && BOARD[i].k === 'lot' && L.o === id && !L.m && L.l < TOP && hasSet(S, id, i) && family(i).every(j => !S.lots[j].m && S.lots[j].l >= L.l)
}
export const canSell = (S, id, i) => { const L = S.lots[i]; return !!L && L.o === id && L.l > 0 && kin(S, id, i).every(j => S.lots[j].l <= L.l) }
export const canMort = (S, id, i) => { const L = S.lots[i]; return !!L && L.o === id && !L.m && !built(S, i) }
export const canTrade = (S, id, i) => { const L = S.lots[i]; return !!L && L.o === id && !built(S, i) }
// who the table is waiting for
export const held = S => !!(S.desk && S.desk.by) // everybody is waiting for a headline
export const waiting = S => S.phase !== 'play' || S.auction || held(S) ? null : S.dues.length ? S.dues[0].who : cur(S).id
const myTurn = (S, id) => cur(S).id === id && !S.auction && !held(S) && !S.dues.length

// how long the phones take to show each thing, so nobody's computer player runs ahead of the picture
const MS = { roll: 1650, card: 2700, pay: 650, buy: 900, dealt: 4200, goal: 3400, tow: 2000, sold: 1300, out: 1700, climb: 1900, turn: 450, build: 450, deal: 800, news: 3600, got: 2700, arm: 3800, wreck: 900, slip: 1000, claim: 0, set: 1300, stay: 1400, desk: 700 }
function ev(S, t, o) { S.ev.push({ t, ...o }); S.evMs += (MS[t] || 0) + (t === 'auction' && o.rush ? 3200 : 0) + (t === 'move' ? o.jump ? 1700 : Math.min(12, Math.abs(o.n)) * 128 + 420 : 0) }
function say(S, x, who) { S.log.push({ x, who }); if (S.log.length > 60) S.log.shift() }
const $ = money

function give(S, id, n, why) { const p = P(S, id); p.cash += n; ev(S, 'pay', { to: id, n, why }) }
const add = (o, k, n) => { o[k] = (o[k] || 0) + n }
const mark = S => { const h = S.hist; h.push([S.round, ...S.players.map(p => p.out ? 0 : worth(S, p.id))]); if (h.length > 160) S.hist = h.filter((_, i) => i % 2 === 0 || i === h.length - 1) }
function bill(S, who, to, i, n) { // somebody asked for rent, and it counts whether or not they can pay it
  const T = S.tally, H = S.paid[to] ||= []; if (!H.includes(who)) H.push(who); add(T.rent, i, n); if (!T.bill || n > T.bill.n) T.bill = { who, to, i, n, r: S.round }; if (T.via[i] && T.via[i].who === to) T.via[i].n += n
}
const bank = (S, i) => { const T = S.tally, v = T.via[i]; delete T.via[i]; if (v && v.n > (T.deal ? T.deal.n : 0)) T.deal = { ...v, i } } // a city that once changed hands in a trade moves on: was that the trade of the game so far?
function owe(S, who, to, n, why) { if (n > 0) S.dues.push({ who, to: to || null, n, why }) }
function settle(S) {
  while (S.dues.length) {
    const d = S.dues[0], p = P(S, d.who)
    if (p.out) { S.dues.shift(); continue }
    if (p.cash < d.n) { d.short = true; return }
    p.cash -= d.n
    const t = d.to && P(S, d.to)
    if (t && !t.out) t.cash += d.n
    else if (S.opts.pot) S.pot += d.n
    ev(S, 'pay', { from: d.who, to: t && !t.out ? d.to : undefined, n: d.n, why: d.why })
    say(S, t ? `${p.name} pays ${t.name} ${$(d.n)} for ${d.why}` : `${p.name} pays ${$(d.n)} for ${d.why}`, p.id)
    S.dues.shift()
  }
}
const dutyFee = (S, p) => { const L = S.lots[DUTY]; owe(S, p.id, L && !L.m && !mates(S, L.o, p.id) ? L.o : null, FEE, 'the customs fee') }

function tow(S, p) {
  add(S.tally.held, p.id, 1); ev(S, 'tow', { who: p.id, from: p.pos }); p.pos = CUSTOMS; p.held = 1; S.dbl = 0; S.step = 'manage'
  say(S, `${p.name} gets held at customs`, p.id)
}
export const behind = (S, p) => S.round > 1 && alive(S).length > 1 && alive(S).every(q => q === p || worth(S, q.id) > worth(S, p.id)) // whoever is worth the least gets a double payday
function advance(S, p, n, jump) {
  const from = p.pos, to = ((from + n) % N + N) % N
  p.pos = to
  ev(S, 'move', { who: p.id, from, to, n, jump })
  if (n > 0 && from + n >= N && payday(S)) { const m = PAYDAY * (behind(S, p) ? 2 : 1); give(S, p.id, m, 'payday'); say(S, `${p.name} collects ${$(m)} on payday${m > PAYDAY ? ', double for being last' : ''}`, p.id) }
  land(S, p)
}
const goTo = (S, p, to) => advance(S, p, (to - p.pos + N) % N || N, true)
function land(S, p) {
  const i = p.pos, b = BOARD[i]
  if (b.p) {
    const L = S.lots[i]
    if (!L) { S.step = 'buy'; return }
    if (L.o !== p.id && mates(S, L.o, p.id)) return say(S, `${p.name} stays with ${P(S, L.o).name} in ${b.n}`, p.id) // partners
    if (L.o !== p.id && !L.m) {
      const n = rent(S, i, S.dice ? S.dice[0] + S.dice[1] : 7), o = P(S, L.o); if (!n) return say(S, `${p.name} lands in ${b.n}, where nobody can ask for rent right now`, p.id)
      const s = S.stays.find(s => s.to === p.id && s.c.includes(i))
      if (s) { s.n--; add(S.tally.saved, p.id, n); ev(S, 'stay', { who: p.id, to: o.id, i, n, left: s.n }); say(S, `${p.name} stays free in ${b.n}${s.n ? `, ${s.n} left` : ''}`, p.id); tidy(S); return }
      if (!S.opts.ask || S.opts.day) { bill(S, p.id, L.o, i, n); return owe(S, p.id, L.o, n, `rent in ${b.n}`) }
      const q = muted(S) || !!S.dim[p.id]; delete S.dim[p.id]; S.claims.push({ id: S.tid++, who: p.id, to: L.o, i, n, wait: (q ? 1600 : 500) + Math.floor(rnd(S) * 1800), miss: rnd(S) < (q ? .55 : n >= 5000 ? .07 : n >= 1500 ? .14 : .24), ...(q ? { q } : {}) }); ev(S, 'claim', { who: p.id, to: o.id, i, n, ...(q ? { q } : {}) }); say(S, `${p.name} lands on ${o.name}\u2019s ${b.n}`, p.id)
    }
  } else if (b.k === 'tax') owe(S, p.id, null, taxFor(S, p.id), 'property tax')
  else if (b.k === 'search') tow(S, p)
  else if (b.k === 'layover') { if (S.opts.pot && S.pot) { const n = S.pot; S.pot = 0; give(S, p.id, n, 'the pot'); say(S, `${p.name} picks up ${$(n)} of fines on Layover`, p.id) } }
  else if (b.k === 'mail') S.opts.arms ? deal(S, p) : mail(S, p)
  else if (b.k === 'news') news(S, p)
}
export function taxFor(S, id) { let n = 0; for (const i of lotsOf(S, id)) n += 250 + S.lots[i].l * 250; return Math.max(600, n) }
function mail(S, p) {
  if (!S.deck.length) S.deck = shuffled(S, MAIL.map((_, i) => i)).filter(i => !(MAIL[i].pass && S.players.some(q => q.passes)))
  const c = MAIL[S.deck.pop()]
  ev(S, 'card', { who: p.id, x: c.x, cash: c.cash })
  say(S, `${p.name} gets a postcard: ${c.x}`, p.id)
  if (c.cash > 0) give(S, p.id, c.cash, 'a postcard')
  else if (c.cash < 0) owe(S, p.id, null, -c.cash, 'a postcard')
  else if (c.each) for (const q of alive(S)) { if (q !== p) c.each > 0 ? owe(S, q.id, p.id, c.each, 'karaoke night') : owe(S, p.id, q.id, -c.each, 'the bill') }
  else if (c.fix) { let n = 0; for (const i of lotsOf(S, p.id)) n += S.lots[i].l; owe(S, p.id, null, n * c.fix, 'repairs') }
  else if (c.hub) { let n = 1; while (BOARD[(p.pos + n) % N].k !== 'hub') n++; advance(S, p, n, true) }
  else if (c.back) advance(S, p, -c.back)
  else if (c.to !== undefined) goTo(S, p, c.to)
  else if (c.tow) tow(S, p)
  else if (c.pass) p.passes++
}
// The news. The computer prints a story whenever somebody lands on Late news. Once a person is out of the game they run the news desk instead (the owner liked the idea of giving them something to do):
// there are always two headlines on it, and they pick one whenever they like. It goes to print when the next round starts, or when somebody lands on Late news, whichever comes first.
// Nobody waits for them, except when somebody has just landed there and nothing is picked yet. Several take turns, whoever went out first begins. In an all-day game the computer does it all.
// Bad news never comes two rounds in a row, and nobody is hit twice within SPARE rounds, whoever is picking. Once everybody but two is out (`late`) there is none at all, and no help for the one behind either, or the longest games would get longer still.
const BAD = ['check', 'dark', 'storm', 'strike'], SPARE = 4 // strike: "no rent for {p}", only in games from before version 28
const since = (S, id) => S.round - ((S.hits || {})[id] ?? -9), late = S => S.players.length > 2 && alive(S).length === 2, quiet = S => late(S) ? [...BAD, 'grant', 'fog'] : Object.values(S.hits || {}).some(r => S.round - r < 2) ? BAD : []
const floors = (S, id) => lotsOf(S, id).reduce((n, i) => n + S.lots[i].l, 0), owner = (S, g) => (S.lots[members[g].find(i => S.lots[i])] || {}).o // who a power cut or a storm would hit: both need buildings or a full set, so all three have one owner
const target = (S, o) => o.who || (o.g !== undefined ? owner(S, o.g) : o.k === 'check' ? alive(S).map(q => [floors(S, q.id), q.id]).sort((a, b) => b[0] - a[0])[0][1] : null) // inspectors go for everybody, but mostly for whoever has built the most
const editors = S => S.opts.day || S.opts.desk === false ? [] : S.players.filter(q => q.out && !q.bot && !q.away).sort((a, b) => b.rank - a.rank)
function openDesk(S) {
  const E = editors(S), d = S.desk; if (d) S.paper.unshift(...d.a.map(o => o.j)); S.desk = null; if (!E.length || S.phase !== 'play') return
  const a = draw(S), b = a && draw(S, BAD.includes(a.k) ? BAD : [a.k], [a.j]); /* never two bad ones to choose from */ if (!b) { if (a) S.paper.push(a.j); return }
  const e = E[(E.findIndex(q => q.id === S.ed) + 1) % E.length]; S.ed = e.id; S.desk = { who: e.id, a: [a, b], n: -1 }
}
function news(S, p) {
  const d = S.desk, e = d && P(S, d.who); if (d && d.n < 0 && !e.bot && !e.away) { d.by = p.id; ev(S, 'desk', { who: d.who, by: p.id }); return } // everybody waits a moment for the headline
  press(S, p.id)
}
function press(S, by, early) { // to print: what's picked on the desk, if it can still happen, or else the computer's next story. early: a round is just starting
  const d = S.desk, o = d && [d.a[d.n], d.a[1 - d.n], d.a[0]].find(o => o && can(S, o)), x = o || draw(S); if (d) { S.paper.unshift(...d.a.filter(q => q !== o).map(q => q.j)); S.desk = null }
  if (x) print(S, x, by, o && d.n >= 0 ? d.who : undefined, early); openDesk(S)
}
function can(S, o) { // could this story still happen?
  const c = o.g === undefined ? [] : members[o.g].filter(i => S.lots[i]), busy = S.news.some(n => o.g !== undefined && n.g === o.g || o.who && n.who === o.who || ['cheap', 'fog', 'mute'].includes(o.k) && n.k === o.k), up = c.some(i => S.lots[i].l), q = o.who && P(S, o.who)
  if (BAD.includes(o.k) && (quiet(S).includes(o.k) || since(S, target(S, o)) < SPARE) || o.k === 'strike') return false // somebody was hit after this went on the desk
  if (o.k === 'rush') return !S.lots[o.i]; if (o.k === 'open') return alive(S).some(q => q.held); if (o.k === 'mute') return !busy && alerts(S)
  return o.k === 'dark' ? c.length === 3 && hasSet(S, S.lots[c[0]].o, c[0]) && !busy : o.k === 'storm' ? up : o.k === 'party' ? c.some(i => !S.lots[i].m) && !busy : o.k === 'grant' ? !q.out && !late(S) : o.k === 'check' ? owns.some(i => S.lots[i] && S.lots[i].l) : o.k === 'bonus' ? GROUPS.some((_, g) => hasSet(S, owner(S, g), members[g][0])) : !busy
}
const alerts = S => S.opts.ask && !S.opts.day // rent has to be asked for at all
export const title = n => (NEWS.find(c => c.k === n.k) || {}).t || { strike: 'Rent strike' }[n.k]
export const headline = (S, n) => n.x || NEWS.find(c => c.k === n.k).x.replace('{g}', GROUPS[n.g]).replace(/\{p\}/g, n.who ? P(S, n.who).name : '') // news from before version 16 didn't keep its words
export const brief = x => x.replace('for two rounds', 'this round').replace('for a whole round', 'this round') // an edition at the start of a round is about that round only. With one every round, anything longer would pile up and drag the game out
const seat = (round, turn) => round * 10 + turn // the fog lifts once it has been everybody's turn, whoever brought it last: that's their turn in the next round
function print(S, o, by, ed, early) {
  const { k, g, who, i } = o, out = k === 'open' ? alive(S).filter(q => q.held) : [], x = (early ? brief(o.x) : o.x).replace('{p}', `${names(out.map(q => q.name))} ${out.length > 1 ? 'walk' : 'walks'} free.`), till = o.span && (early ? S.round : S.round + o.span)
  if (BAD.includes(k)) { S.hits ||= {}; for (const q of k === 'check' ? alive(S).filter(q => floors(S, q.id)) : [P(S, target(S, o))]) S.hits[q.id] = S.round }
  if (k === 'storm') S.lots[members[g].filter(i => S.lots[i]).sort((a, b) => S.lots[b].l - S.lots[a].l)[0]].l-- // the tallest one, so the three stay even
  if (k === 'check') for (const q of alive(S)) owe(S, q.id, null, lotsOf(S, q.id).reduce((n, i) => n + S.lots[i].l, 0) * LEVY, 'the inspectors')
  if (till) S.news.push({ k, g, who, till, x, ed, ...(k === 'fog' && !early ? { end: seat(till, S.turn) - (by === cur(S).id ? 0 : 1) /* somebody sent there by a card, before the one whose turn it is has rolled */ } : {}) }); if (ed) add(S.tally.ed, ed, 1); for (const q of out) q.held = 0; ev(S, 'news', { k, g, who, i, till, x, by, ed, ...(out.length ? { out: out.map(q => q.id) } : {}) }); say(S, `Late news: ${x}`, by || ed)
  if (k === 'grant') give(S, who, GRANT, 'being the underdog')
  if (k === 'rush') { ev(S, 'auction', { i, rush: true }); S.auction = { i, bid: 0, by: null, no: [], rush: true, step: S.step } } // the clock starts once everybody has seen it (`act`, `tick`)
  if (k === 'bonus') for (const q of alive(S)) { const n = GROUPS.filter((_, g) => hasSet(S, q.id, members[g][0])).length; if (n) give(S, q.id, n * BONUS, n > 1 ? 'full sets' : 'a full set') }
}
export function tell(S, k) { const keep = S.paper, L = NEWS.map((c, i) => c.k === k ? i : -1).filter(i => i >= 0); S.paper = shuffled(S, L); const o = draw(S, NEWS.map(c => c.k).filter(x => x !== k)); S.paper = keep; if (o) print(S, o, null); return !!o } // one story of this kind, right now. Only the copy in the workshop asks for that
const names = L => L.length < 2 ? L[0] || 'Nobody' : L.slice(0, -1).join(', ') + ' and ' + L[L.length - 1]
function draw(S, no = [], out = S.desk ? S.desk.a.map(o => o.j) : []) { // the next story that can happen right now, and whom it's about. Nothing happens until it's printed. no: kinds to leave out, out: stories that are on the desk already
  const not = [...no, ...quiet(S)], fair = id => since(S, id) >= SPARE, roll = L => L[Math.floor(rnd(S) * L.length)], cities = GROUPS.map((_, g) => members[g])
  const levels = g => cities[g].some(i => S.lots[i] && S.lots[i].l), whole = g => { const L = S.lots[cities[g][0]]; return L && hasSet(S, L.o, cities[g][0]) ? L.o : null }, busy = g => S.news.some(n => n.g === g), all = GROUPS.map((_, g) => g), back = []
  for (let t = 0; t < NEWS.length * 2; t++) {
    if (!S.paper.length) S.paper = shuffled(S, NEWS.map((_, i) => i).filter(i => !back.includes(i) && !out.includes(i))); const j = S.paper.pop(), c = NEWS[j]; if (!c) break; const o = { j, k: c.k }; if (not.includes(c.k)) { back.push(j); continue }
    if (c.k === 'dark') { const L = all.filter(g => whole(g) && fair(whole(g)) && !busy(g)); if (!L.length) continue; o.g = roll(L); o.span = 1 }
    else if (c.k === 'storm') { const L = all.filter(g => levels(g) && fair(owner(S, g))); if (!L.length) continue; o.g = roll(L) }
    else if (c.k === 'party') { const L = all.filter(g => !busy(g) && cities[g].some(i => S.lots[i] && !S.lots[i].m)); if (!L.length) continue; o.g = roll(L); o.span = 2 }
    else if (c.k === 'check') { if (!all.some(levels) || !fair(target(S, o))) continue }
    else if (c.k === 'bonus') { if (!all.some(whole)) continue }
    else if (c.k === 'rush') { const L = owns.filter(i => BOARD[i].k === 'lot' && !S.lots[i]); if (!L.length || !S.opts.auction || S.opts.day || S.round < 2) continue; o.i = roll(L) } // any free city, not the next one somebody lands on (the owner: "I think it should be a random plot instead")
    else if (c.k === 'grant') { if (S.round < 3) continue; o.who = alive(S).sort((a, b) => worth(S, a.id) - worth(S, b.id))[0].id }
    else if (c.k === 'open') { if (!alive(S).some(q => q.held)) continue }
    else if (c.k === 'mute') { if (!alerts(S) || S.round < 3 || S.news.some(n => n.k === 'mute')) continue; o.span = 1 }
    else { if (S.news.some(n => n.k === c.k)) continue; o.span = c.k === 'fog' ? 1 : 2 }
    o.x = c.x.replace('{g}', GROUPS[o.g]).replace('{c}', o.i === undefined ? '' : BOARD[o.i].n).replace(/\{p\}/g, o.who ? P(S, o.who).name : '{p}'); S.paper.unshift(...back); return o
  }
  S.paper.unshift(...back); return null
}
function lapse(S) { // the turn is passing: whatever wasn't collected is lost
  for (const c of S.claims) { const p = P(S, c.who), o = P(S, c.to); if (p.out || o.out) continue; add(S.tally.slid, p.id, c.n); ev(S, 'slip', { who: p.id, to: o.id, i: c.i, n: c.n }); say(S, `${p.name} slips out of ${BOARD[c.i].n}. ${o.name} misses ${$(c.n)}`, p.id) } S.claims = []
}
function nextTurn(S) {
  if (checkOver(S)) return
  lapse(S)
  S.dbl = 0; S.dice = null; S.step = 'roll'
  let k = S.turn
  let begin = false; do { k++; if (k >= S.players.length) { k = 0; begin = true; mark(S); S.round++ } } while (S.players[k].out)
  if (k <= S.turn && climb(S) > 1 && S.round % 5 === 1) { say(S, `Everyone\u2019s rents are now \u00d7${climb(S)}`); const stop = S.round === LASTPAY + 1; if (stop) say(S, 'No more paydays from here on'); ev(S, 'climb', { n: Math.round((climb(S) - 1) * 100), stop }) }
  if (S.opts.rounds && S.round > S.opts.rounds) { S.round = S.opts.rounds; return finish(S) }
  S.news = S.news.filter(n => S.round <= n.till && !(n.end < seat(S.round, k))); S.notices = (S.notices || []).filter(n => S.round <= n.till)
  if (begin && editors(S).length) { if (S.desk && S.desk.n >= 0) press(S, null, true); else openDesk(S) } // a new round, a new edition
  S.turn = k; if (S.players[k].bot) prune(S, t => t.late && t.from === S.players[k].id, true) // a computer takes back what nobody answered when its next turn comes
  else prune(S, t => t.from === S.players[k].id && S.round - (t.r ??= S.round) >= 2, 'late') // and a person's offer runs out after two rounds, or somebody could say yes to one that's long forgotten
  S.used = false; if (S.auction) S.auction.turn = true; else ev(S, 'turn', { who: S.players[k].id }); reached(S, S.players[k]); settle(S)
}
function checkOver(S) { if (S.phase === 'play' && sides(S) < 2) { finish(S); return true } return S.phase === 'over' }
function finish(S) {
  S.phase = 'over'; S.auction = null; S.desk = null; S.dues = []; S.claims = []; S.trades = []; const h = S.hist[S.hist.length - 1]; if (h && h[0] >= S.round) S.hist.pop(); mark(S); for (const i in S.tally.via) bank(S, i)
  if (S.opts.rounds) for (const p of alive(S)) reached(S, p) // the last chance for a secret goal
  const left = alive(S).sort((a, b) => worth(S, b.id) - worth(S, a.id))
  left.forEach((p, i) => { p.rank = i + 1; p.worth = worth(S, p.id) })
  if (S.opts.teams) { const sum = t => S.players.filter(q => q.team === t).reduce((n, q) => n + (q.out ? 0 : q.worth), 0), last = t => Math.min(...S.players.filter(q => q.team === t).map(q => q.rank)), T = [...new Set(S.players.map(q => q.team))].sort((a, b) => sum(b) - sum(a) || last(a) - last(b)); for (const q of S.players) q.rank = T.indexOf(q.team) + 1; ev(S, 'over', { who: left.find(q => q.rank === 1).id, team: T[0] }); return say(S, `${TEAMS[T[0]]} wins`, left[0].id) } // both of them win, also whoever was out before the end
  ev(S, 'over', { who: left[0].id }); say(S, `${left[0].name} wins`, left[0].id)
}
function fold(S, p, to) {
  const c = to && P(S, to), lots = lotsOf(S, p.id)
  for (const i of lots) { const L = S.lots[i]; p.cash += L.l * (L.l ? sellValue(i) : 0); L.l = 0 }
  for (const i of lots) { bank(S, i); if (c && !c.out) S.lots[i].o = c.id; else delete S.lots[i] }
  if (c && !c.out) { c.cash += p.cash; c.passes += p.passes }
  p.rank = alive(S).length; p.cash = 0; p.passes = 0; delete S.hands[p.id]; p.out = true; p.worth = 0
  S.dues = S.dues.filter(d => d.who !== p.id).map(d => d.to === p.id ? { ...d, to: null } : d)
  S.trades = S.trades.filter(t => t.from !== p.id && t.to !== p.id); S.claims = S.claims.filter(c => c.who !== p.id && c.to !== p.id)
  tidy(S); ev(S, 'out', { who: p.id, to: c ? c.id : undefined }); say(S, c ? `${p.name} is out. ${c.name} takes everything` : `${p.name} is out`, p.id)
  if (checkOver(S)) return
  if (c && !c.out) gotSet(S, c.id, lots)
  if (!S.desk) openDesk(S)
  settle(S)
  if (cur(S) === p) nextTurn(S)
}
// ---- game modes: experiments, like the arsenal ----
// Teams of two: partners pay each other no rent, can't play cards on each other, and win or lose together, also when one of them is out before the end.
export const TEAMS = ['Uptown', 'Downtown', 'Riverside'] // the first two seats are a team, and so on
export const mates = (S, a, b) => a === b || !!S.opts.teams && P(S, a) && P(S, b) && P(S, a).team === P(S, b).team
export const mate = (S, id) => S.opts.teams ? S.players.find(q => q.id !== id && q.team === P(S, id).team) : undefined
const sides = S => S.opts.teams ? new Set(alive(S).map(q => q.team)).size : alive(S).length // who is still in it against each other
// Dealt cities: everybody starts with one cheap, one middling and one dear city, never two of a set. Whoever gets the cheaper ones gets the difference in money.
function dealOut(S) {
  const band = [[0, 1, 2], [3, 4, 5], [6, 7]].map(G => shuffled(S, G.flatMap(g => members[g]))), got = S.players.map(q => [q.id, band.map(b => b.pop())]), sum = L => L.reduce((n, i) => n + BOARD[i].p, 0), top = Math.max(...got.map(([, L]) => sum(L)))
  for (const [id, L] of got) { for (const i of L) S.lots[i] = { o: id, l: 0, m: false }; P(S, id).cash += top - sum(L) } ev(S, 'dealt', { L: got }); say(S, 'Everybody is dealt three cities')
}
// Secret goals: one each, and only you see yours. Whoever has done theirs when their turn comes round gets paid for it, and then everybody sees what it was.
// n: what it pays. The harder ones pay more: in 300 games between computers, who don't even try, 73% collected from everybody and 13% had both Winnipeg and Tokyo
const cityCount = (S, id, f) => lotsOf(S, id).filter(i => BOARD[i].k === 'lot' && f(i))
export const GOALS = [
  { k: 'hubs', t: 'Night traveller', x: 'Own the Night Train, the Red-eye and the Last Ferry.', n: 4000, f: (S, id) => [countIn(S, id, HUBS[0]), 3] },
  { k: 'sets', t: 'Globetrotter', x: 'Own a city in six different sets.', n: 4000, f: (S, id) => [new Set(cityCount(S, id, () => true).map(i => BOARD[i].g)).size, 6] },
  { k: 'top', t: 'High life', x: 'Build a skyscraper.', n: 3000, f: (S, id) => [Math.max(0, ...lotsOf(S, id).map(i => S.lots[i].l)), TOP] },
  { k: 'two', t: 'Double act', x: 'Own two full sets.', n: 2000, f: (S, id) => [GROUPS.filter((_, g) => hasSet(S, id, members[g][0])).length, 2] },
  { k: 'ten', t: 'Big landlord', x: 'Own ten cities.', n: 4000, f: (S, id) => [cityCount(S, id, () => true).length, 10] },
  { k: 'rich', t: 'Deep pockets', x: 'Have twice the money you started with, in cash.', n: 4000, f: (S, id) => [Math.max(0, P(S, id).cash), S.opts.cash * 2], money: true },
  { k: 'ends', t: 'Winnipeg to Tokyo', x: 'Own both Winnipeg and Tokyo.', n: 5000, f: (S, id) => [['Winnipeg', 'Tokyo'].filter(n => { const L = S.lots[at(n)]; return L && L.o === id }).length, 2] },
  { k: 'all', t: 'Everybody pays', x: 'Collect rent from every other player.', n: 1500, f: (S, id) => { const L = S.players.filter(q => !mates(S, q.id, id)), H = (S.paid || {})[id] || []; return [L.filter(q => H.includes(q.id)).length, L.length] } }
]
export const goalOf = k => GOALS.find(g => g.k === k)
export const progress = (S, id, k) => goalOf(k).f(S, id)
function reached(S, p) { const g = S.opts.goals && S.goals[p.id]; if (!g || g.r || p.out) return; const G = goalOf(g.k), [a, b] = G.f(S, p.id); if (a < b) return; g.r = S.round; ev(S, 'goal', { who: p.id, k: g.k, n: G.n }); say(S, `${p.name} reveals a secret goal: ${G.t}`, p.id); give(S, p.id, G.n, 'a secret goal') }
// ---- the arsenal ----
const handOf = (S, id) => S.hands[id] ||= []
export const isSafe = (S, id) => (S.safe || {})[id] >= S.round
function deal(S, p) { // a postcard brings a card. Nobody else is told which (`view`)
  if (!S.arms.length) S.arms = shuffled(S, [0, 1, 2].flatMap(() => ARMS.map(c => c.k))).filter(k => k !== 'shades' || alerts(S))
  const c = S.arms.pop(), H = handOf(S, p.id), full = H.length >= HAND; if (!full) H.push(c)
  ev(S, 'got', { who: p.id, c, full }); say(S, full ? `${p.name} finds a card, but their hand is full` : `${p.name} finds a card`, p.id)
}
const wreckable = (S, i) => { const L = S.lots[i]; return !!L && L.l > 0 && canSell(S, L.o, i) } // the tallest in its set, so the three stay even
export const targets = (S, id, k) => k === 'wreck' ? owns.filter(i => wreckable(S, i) && !mates(S, S.lots[i].o, id) && !isSafe(S, S.lots[i].o)) : k === 'bulb' ? GROUPS.map((_, g) => g).filter(g => { const o = owner(S, g); return o && !mates(S, o, id) && !isSafe(S, o) && hasSet(S, o, members[g][0]) && !S.news.some(n => n.g === g && n.k === 'dark') }) : k === 'case' ? BOARD.map((_, i) => i).filter(i => i !== P(S, id).pos) : alive(S).filter(q => !mates(S, q.id, id) && !isSafe(S, q.id)).map(q => q.id)
function drop(S, p, i, from) { // somebody is put down on a square by a card: rent and tax as always, but never more than the money they have, so no card knocks anybody out. They pass no payday
  const b = BOARD[i], L = S.lots[i]; p.held = 0; ev(S, 'move', { who: p.id, from: p.pos, to: i, n: (i - p.pos + N) % N || N, jump: true, card: true }); p.pos = i
  const pay = (n, to, why) => { n = Math.min(n, Math.floor(Math.max(0, p.cash) / 10) * 10); if (!n) return; if (to) bill(S, p.id, to, i, n); owe(S, p.id, to, n, why); settle(S) }
  if (L && !L.m && !mates(S, L.o, p.id)) pay(rent(S, i), L.o, `rent in ${b.n}`); else if (b.k === 'tax') pay(taxFor(S, p.id), null, 'property tax'); else if (b.k === 'search') { const d = S.dbl, t = S.step; tow(S, p); S.dbl = d; S.step = t } else if (b.k === 'layover') land(S, p)
}
function playCard(S, p, a, go, now) {
  const H = handOf(S, p.id), c = arm(a.c); if (!c || !H.includes(a.c)) return 'You don\u2019t have that card.'
  if (c.kind === 'block') return 'That one works by itself.'; if (S.step !== 'roll' || S.dbl || S.claims.length) return 'You can only play a card before you roll.'; if (S.used) return 'One card a turn.'
  if (a.c === 'shades') { if (S.dim[p.id]) return 'You already have them on.'; go(); S.dim[p.id] = true; spend(S, p, a.c); ev(S, 'arm', { who: p.id, c: a.c }); say(S, `${p.name} puts on dark glasses`, p.id); return }
  if (a.c === 'case') {
    if (p.held) return 'Not while you\u2019re at customs.'; if (!whole(a.i) || !BOARD[a.i] || a.i === p.pos) return 'Pick a square to go to.'
    go(); spend(S, p, a.c); ev(S, 'arm', { who: p.id, c: a.c, i: a.i }); say(S, `${p.name} flies first class to ${BOARD[a.i].n}`, p.id); S.dice = null; S.step = 'manage'; goTo(S, p, a.i); afterMove(S, now); return
  }
  const T = targets(S, p.id, a.c), aim = a.c === 'wreck' ? a.i : a.c === 'bulb' ? a.g : a.id; if (!T.includes(aim)) return isSafe(S, a.c === 'wreck' ? (S.lots[a.i] || {}).o : a.c === 'bulb' ? owner(S, a.g) : a.id) ? 'They were just hit. They\u2019re safe for a round.' : 'That isn\u2019t something you can pick.'
  const o = P(S, a.c === 'wreck' ? S.lots[a.i].o : a.c === 'bulb' ? owner(S, a.g) : a.id), Q = handOf(S, o.id), j = Q.findIndex(k => k === 'umbrella' || k === 'letter'), shield = j < 0 ? null : Q.splice(j, 1)[0], back = shield === 'letter', v = back ? p : o
  go(); spend(S, p, a.c); S.safe[o.id] = S.round + 1; add(S.tally.shots ||= {}, p.id, 1); let i = a.i, g = a.g // whoever is aimed at is safe for a round, also when it bounced
  if (back) { if (a.c === 'wreck') i = owns.filter(k => S.lots[k] && S.lots[k].o === p.id && wreckable(S, k)).sort((x, y) => rent(S, y) - rent(S, x))[0]; if (a.c === 'bulb') g = GROUPS.map((_, k) => k).filter(k => owner(S, k) === p.id && hasSet(S, p.id, members[k][0])).sort((x, y) => rent(S, members[y][2]) - rent(S, members[x][2]))[0] }
  if (a.c === 'train') do i = Math.floor(rnd(S) * N); while (i === v.pos)
  const miss = back && (a.c === 'wreck' && i === undefined || a.c === 'bulb' && g === undefined) // it came back, and there's nothing to hit
  ev(S, 'arm', { who: p.id, c: a.c, to: o.id, i: a.c === 'train' && shield === 'umbrella' ? undefined : i, g, ...(shield ? { shield } : {}), ...(miss ? { miss } : {}) }); say(S, `${p.name} plays ${c.t} on ${o.name}`, p.id)
  if (shield) say(S, back ? `${o.name} sends it back${miss ? ', but there\u2019s nothing to hit' : ''}` : `${o.name} is insured. Nothing happens`, o.id); if (shield === 'umbrella' || miss) return
  if (a.c === 'wreck') { S.lots[i].l--; ev(S, 'wreck', { who: v.id, i, l: S.lots[i].l }); give(S, v.id, sellValue(i), 'the damage') }
  else if (a.c === 'bulb') S.news.push({ k: 'dark', g, till: S.round + 1, x: `${p.name} cut the power in ${GROUPS[g]}. No rent there for a whole round.` })
  else drop(S, v, i)
}
const spend = (S, p, c) => { const H = handOf(S, p.id); H.splice(H.indexOf(c), 1); S.used = true }
function botCard(S, id) { // what a computer would do with its hand right now
  const p = P(S, id), H = S.hands[id] || []; if (!S.opts.arms || !H.length || S.used || S.step !== 'roll' || S.dbl || S.claims.length) return null; const by = (L, f) => L.map(x => [f(x), x]).sort((a, b) => b[0] - a[0])[0]
  for (const c of H) {
    const T = targets(S, id, c), sum = g => members[g].reduce((n, i) => n + rent(S, i), 0)
    if (c === 'wreck') { const b = by(T, i => { const L = S.lots[i], was = rent(S, i); L.l--; const v = was - rent(S, i); L.l++; return v }); if (b && b[0] >= 1500) return { t: 'card', c, i: b[1] } }
    if (c === 'bulb') { const b = by(T, sum); if (b && b[0] >= 3000) return { t: 'card', c, g: b[1] } }
    if (c === 'train' && S.round > 5) { const b = by(T, q => worth(S, q)); if (b) return { t: 'card', c, id: b[1] } }
    if (c === 'shades' && !S.dim[id]) { let n = 0; for (let k = 2; k < 13; k++) { const i = (p.pos + k) % N, L = S.lots[i]; if (L && !L.m && !mates(S, L.o, id)) n += rent(S, i) * (6 - Math.abs(7 - k)) / 36 } if (n >= 700) return { t: 'card', c } }
    if (c === 'case' && !p.held) { const b = by(owns.filter(i => !S.lots[i] && BOARD[i].k === 'lot' && p.cash >= BOARD[i].p * 1.1), i => { const f = members[BOARD[i].g], m = f.filter(j => S.lots[j] && S.lots[j].o === id).length, t = f.map(j => S.lots[j] && S.lots[j].o).filter(o => o && o !== id); return m === 2 ? 3 : t.length === 2 && t[0] === t[1] ? 2 : 0 }); if (b && b[0]) return { t: 'card', c, i: b[1] }; if (S.round > 15 && payday(S) && p.pos) return { t: 'card', c, i: 0 } }
  }
  return null
}
// The last city of a set just changed hands. Building starts here, so everybody stops for a moment to see it.
function gotSet(S, id, lots) {
  for (const g of new Set(lots.filter(i => BOARD[i].k === 'lot' && hasSet(S, id, i)).map(i => BOARD[i].g))) { const f = owns.filter(j => BOARD[j].g === g && BOARD[j].k === 'lot'); ev(S, 'set', { who: id, g, m: f.some(j => S.lots[j].m) }); say(S, `${P(S, id).name} has all of ${GROUPS[g]}`, id) }
}
function sellLot(S, i, id, n) {
  const p = P(S, id); p.cash -= n; S.lots[i] = { o: id, l: 0, m: false }; tidy(S)
  ev(S, 'buy', { who: id, i, n }); say(S, `${p.name} buys ${BOARD[i].n} for ${$(n)}`, id); gotSet(S, id, [i])
}
function afterMove(S, now) { settle(S); if (S.claims.length) { S.free = now + S.evMs + (S.claims.some(c => c.q) ? HUSH : GRACE); for (const c of S.claims) c.due ??= now + S.evMs + c.wait } }
function hammer(S) {
  const a = S.auction; S.auction = null
  if (a.by) { ev(S, 'sold', { who: a.by, i: a.i, n: a.bid }); sellLot(S, a.i, a.by, a.bid) }
  else { ev(S, 'sold', { i: a.i }); say(S, `Nobody bids on ${BOARD[a.i].n}`) }
  if (!a.rush) return rest(S)
  S.step = a.step; if (a.turn) ev(S, 'turn', { who: cur(S).id }) // it broke into the start of a turn or the end of a move, and that carries on
}
// Free stays, promised in a trade: `to` lands n times on these cities and pays nothing. The promise goes with the city, whoever owns it next, and covers the rest of the set once the same person has it.
function tidy(S) {
  for (const s of S.stays) s.c = members[s.g].filter(i => { const L = S.lots[i]; return L && L.o !== s.to && (s.c.includes(i) || s.c.some(j => S.lots[j] && S.lots[j].o === L.o)) })
  S.stays = S.stays.filter(s => s.n > 0 && s.c.length && !P(S, s.to).out)
}
function promise(S, by, to, stay) {
  for (const k in stay || {}) { const g = +k, c = members[g].filter(i => S.lots[i] && S.lots[i].o === by), q = S.stays.find(s => s.to === to && s.g === g && s.c.some(i => c.includes(i))); if (q) q.n += stay[k]; else if (c.length) S.stays.push({ g, c, to, n: stay[k] }) }
}
export const staysOf = (S, id) => (S.stays || []).filter(s => s.to === id), staysAt = (S, i) => (S.stays || []).filter(s => s.c.includes(i))
export const MAXSTAY = 3
export const canPromise = (S, by, mine, theirs) => GROUPS.map((_, g) => g).filter(g => members[g].some(i => theirs.lots.includes(i) || S.lots[i] && S.lots[i].o === by && !mine.lots.includes(i))) // the sets somebody would own something in, once the trade is done
const clean = s => String(s || '').replace(/[\u0000-\u001f<>&"'`\u200b-\u200f\u202a-\u202e]/g, '').replace(/\s+/g, ' ').trim().slice(0, 12).trim()
export { clean as cleanName }
const whole = n => Number.isInteger(n) && n >= 0 && n < 1e7
// Arsenal cards in a trade (version 41, the owner: "When arsenal is turned on you should be able to trade them"). Hands stay secret: you offer cards of your own by name, and ask for some of theirs without knowing what they hold. Whoever says yes picks which ones to hand over.
// In one side of a trade: cards: ['wreck'], any: how many of their choice. Other players only ever see how many cards change hands
const named = s => s.cards || [], swapped = s => named(s).length + (s.any || 0), inHand = (S, id) => S.hands ? (S.hands[id] || []).length : (S.cards || {})[id] || 0
const holds = (H, L) => { const c = H.slice(); return L.every(k => { const j = c.indexOf(k); return j >= 0 && !!c.splice(j, 1) }) }, without = (H, L) => { for (const k of L) H.splice(H.indexOf(k), 1); return L }
const WORTH = { wreck: 800, train: 500, bulb: 600, umbrella: 500, letter: 450, case: 500, shades: 400 }, least = (H, n) => H.slice().sort((a, b) => WORTH[a] - WORTH[b]).slice(0, n), cardSum = L => L.reduce((n, k) => n + WORTH[k], 0)
const cardless = s => ({ ...s, cards: undefined, any: swapped(s) || undefined }) // what everybody else gets to see
function side(S, id, s) {
  if (!s || !whole(s.cash) || !Array.isArray(s.lots) || s.lots.length > 30 || new Set(s.lots).size !== s.lots.length || !whole(s.pass || 0)) return 'That trade doesn\u2019t add up.'
  const p = P(S, id)
  if (s.cash > p.cash) return `${p.name} doesn\u2019t have that much cash.`
  if ((s.pass || 0) > p.passes) return `${p.name} has no customs pass.`
  if (!s.lots.every(i => canTrade(S, id, i))) return 'One of those can\u2019t be traded right now.'
  if (s.cards !== undefined && (!Array.isArray(s.cards) || s.cards.length > HAND || !s.cards.every(arm)) || !whole(s.any || 0) || swapped(s) && !S.opts.arms) return 'That trade doesn\u2019t add up.'
  if (swapped(s) > inHand(S, id)) return `${p.name} doesn\u2019t have that many cards.`
  if (S.hands && !holds(S.hands[id] || [], named(s))) return 'One of those cards isn\u2019t there any more.'
  if (s.stay !== undefined && (!s.stay || typeof s.stay !== 'object' || !Object.keys(s.stay).every(g => GROUPS[g] && whole(s.stay[g]) && s.stay[g] >= 1 && s.stay[g] <= MAXSTAY))) return 'That trade doesn\u2019t add up.'
}
// An offer is off for good once one of the cities in it belongs to somebody else. Both sides are told. Being short of money, or a building in the way, can pass, so those stay.
function prune(S, gone = t => P(S, t.from).out || P(S, t.to).out || t.give.lots.some(i => !S.lots[i] || S.lots[i].o !== t.from) || t.get.lots.some(i => !S.lots[i] || S.lots[i].o !== t.to) || [[t.from, t.give], [t.to, t.get]].some(([id, s]) => swapped(s) > inHand(S, id) || !holds(S.hands && S.hands[id] || [], named(s))), back) {
  if (S.phase === 'play') for (const t of S.trades.filter(gone)) { S.trades = S.trades.filter(q => q !== t); ev(S, 'void', { from: t.from, to: t.to, back }) }
}
const alike = (x, y) => { const k = s => JSON.stringify([s.cash || 0, [...s.lots].sort((a, b) => a - b), s.pass ? 1 : 0, Object.entries(s.stay || {}).filter(e => e[1]).sort(), named(s).slice().sort(), s.any || 0]); return k(x) === k(y) }
// Nobody gives their things away when they've lost (version 42, the owner: "Players are trading off their properties when they lose so the ppl they land on don't get the payout", then "I dont want it to be too limited a bit of snark is fun"). From the moment you land on somebody until they're paid, a trade has to leave you able to pay them, or keep what you have worth as much as a fire sale would bring: cities count at half price on both sides, so selling cheap is fine, and buying dear to sell cheap again and again isn't a way round it. Any deal with the one you owe is fine.
export const owes = (S, id) => S.dues.filter(d => d.who === id).concat(S.claims.filter(c => c.who === id))
const fire = (S, s) => s.cash + (s.pass || 0) * 500 + s.lots.reduce((n, i) => n + BOARD[i].p / (S.lots[i].m ? 4 : 2), 0)
const TUT = ['Nice try.', 'Smooth.', 'We all saw that.', 'Bold move.']
function dodge(S, p, gives, gets, o, you) {
  const L = owes(S, p.id).filter(d => d.to !== o.id), n = L.reduce((n, d) => n + d.n, 0); if (!n || p.cash - gives.cash + gets.cash >= n || fire(S, gets) >= fire(S, gives)) return
  const c = L.find(d => d.to), to = c ? P(S, c.to).name : 'the bank', says = TUT[Math.round(n / 50) % TUT.length]
  return p.id === you ? `${says} ${c ? to : 'The bank'}\u2019s ${$(n)} comes first. Until then, half price is as low as you can go.` : `${says} ${p.name} owes ${to} ${$(n)}. Until that\u2019s paid, half price is as low as it goes.`
}
export function tradeProblem(S, t, you) { // you: whose phone it’s for
  const a = P(S, t.from), b = P(S, t.to)
  if (!a || !b || a === b || a.out || b.out) return 'That player isn\u2019t in the game.'
  const e = side(S, t.from, t.give) || side(S, t.to, t.get); if (e) return e
  if (![t.give, t.get].some(s => s.cash || s.lots.length || s.pass || swapped(s) || Object.keys(s.stay || {}).length)) return 'Put something in the trade first.'
  for (const [p, m, o] of [[a, t.give, t.get], [b, t.get, t.give]]) if (swapped(o) && inHand(S, p.id) - swapped(m) + swapped(o) > HAND) return `${p.name} can only hold ${HAND} cards.`
  for (const [by, m, o] of [[a, t.give, t.get], [b, t.get, t.give]]) for (const g in m.stay || {}) if (!canPromise(S, by.id, m, o).includes(+g)) return `${by.name} wouldn\u2019t own anything in ${GROUPS[g]}.`
  const e2 = dodge(S, a, t.give, t.get, b, you) || dodge(S, b, t.get, t.give, a, you); if (e2) return e2
  const x = S.auction; if (x && x.by) for (const [p, m, o] of [[a, t.give, t.get], [b, t.get, t.give]]) if (p.id === x.by && p.cash - m.cash + o.cash < x.bid) return `${p.name} needs that money for the auction.`
}

export const BOTS = ['Marge', 'Doug', 'Pearl', 'Vern', 'Lois', 'Stan']
export function addPlayer(S, id, name, bot, want) {
  if (S.phase !== 'lobby') return 'The game has already started.'
  if (S.players.length >= MAXP) return 'This game is full.'
  let n = clean(name) || 'Player', k = 2
  const taken = x => S.players.some(p => p.name.toLowerCase() === x.toLowerCase())
  const base = n; while (taken(n)) n = base.slice(0, 10) + ' ' + k++
  const pick = (k, n, w) => { const used = S.players.map(p => p[k]); if (Number.isInteger(w) && w >= 0 && w < n && !used.includes(w)) return w; let c = 0; while (used.includes(c)) c++; return c }
  const c = pick('c', 6, want && want.c), tk = pick('tk', TOKENS, want && want.tk)
  S.players.push({ id, name: n, c, tk, bot: !!bot, cash: 0, pos: 0, held: 0, passes: 0, out: false, away: 0 })
  if (!S.host && !bot) S.host = id
}

// One move. Returns a sentence when the move isn't allowed, and leaves the state alone in that case.
export function act(S, id, a, now) { const e = move(S, id, a, now); if (!e) prune(S); if (!e) clocks(S, now); return e }
const clocks = (S, now) => { if (held(S) && !S.desk.ends) S.desk.ends = now + S.evMs + DESK; if (S.auction && !S.auction.ends) S.auction.ends = now + S.evMs + 16000 }
function move(S, id, a, now) {
  const p = P(S, id), T = a && a.t
  if (!p) return 'You\u2019re watching this one.'
  const go = () => { S.ev = []; S.evMs = 0; S.seq++; S.actAt = now }
  if (S.phase === 'lobby') {
    const boss = id === S.host
    if (T === 'color' && whole(a.c) && a.c < 6 && !S.players.some(q => q.c === a.c)) { go(); p.c = a.c; return }
    if (T === 'token' && whole(a.tk) && a.tk < TOKENS && !S.players.some(q => q.tk === a.tk)) { go(); p.tk = a.tk; return }
    if (T === 'name' && clean(a.name)) { const n = clean(a.name); if (S.players.some(q => q !== p && q.name.toLowerCase() === n.toLowerCase())) return 'Somebody already has that name.'; go(); p.name = n; return }
    if (!boss) return 'Only the person who set up the game can do that.'
    if (T === 'opts') {
      const o = a.o || {}; go()
      if (ROUNDS.includes(o.rounds)) S.opts.rounds = o.rounds
      if (CASH.includes(o.cash)) S.opts.cash = o.cash
      if (TIMES.includes(o.timer)) { S.opts.timer = o.timer; if (o.timer) S.opts.day = false }
      if (typeof o.day === 'boolean') { S.opts.day = o.day; if (o.day) S.opts.timer = 0 }
      for (const k of ['auction', 'pot', 'ask', 'desk', 'arms', 'teams', 'dealt', 'goals']) if (typeof o[k] === 'boolean') S.opts[k] = o[k]
      return
    }
    if (T === 'bot') { if (S.players.length >= MAXP) return 'Six players is the most.'; go(); const free = BOTS.filter(n => !S.players.some(q => q.name === n)); let k = 1; while (P(S, 'b' + k)) k++; return addPlayer(S, 'b' + k, free[0], true, { tk: (Math.floor((now || 0) / 7) + S.players.length * 11) % TOKENS }) } // a computer player takes any piece that's free
    if (T === 'team') { const i = S.players.findIndex(q => q.id === a.id), n = S.players.length, j = (i + 2) % Math.max(2, n - n % 2); if (i < 0 || n < 3 || j === i) return 'Not now.'; go();[S.players[i], S.players[j]] = [S.players[j], S.players[i]]; return } // changes seats with somebody in the next team
    if (T === 'kick') { if (a.id === id || !P(S, a.id)) return 'Nobody to remove.'; go(); S.players = S.players.filter(q => q.id !== a.id); return }
    if (T === 'start') {
      if (S.players.length < 2) return 'You need at least two players.'
      if (S.opts.teams && ![4, 6].includes(S.players.length)) return 'Teams of two need four or six players.'
      go(); S.phase = 'play'; if (S.opts.teams) S.players.forEach((q, k) => { q.team = k >> 1 }); else S.players.forEach(q => { delete q.team }); S.players = shuffled(S, S.players); S.players.forEach(q => { Object.assign(q, { cash: S.opts.cash, pos: 0, held: 0, passes: 0, out: false }); delete q.rank; delete q.worth })
      if (S.opts.teams) { const T = [0, 1, 2].map(t => S.players.filter(q => q.team === t)), O = shuffled(S, T.filter(t => t.length)); S.players = [...O.map(t => t[0]), ...O.map(t => t[1])] } // the teams take turns
      Object.assign(S, fresh(), { began: now }); if (S.opts.dealt) dealOut(S); if (S.opts.goals) { const G = shuffled(S, GOALS.map(g => g.k)); S.players.forEach((q, k) => { S.goals[q.id] = { k: G[k] } }) } S.hist.push([0, ...S.players.map(q => S.opts.dealt ? worth(S, q.id) : q.cash)])
      ev(S, 'turn', { who: S.players[0].id }); say(S, `${S.players[0].name} goes first`); return
    }
    return 'Not now.'
  }
  if (S.phase === 'over') {
    if (T === 'again') { if (id !== S.host) return 'Only the person who set up the game can do that.'; go(); S.phase = 'lobby'; S.players.forEach(q => { q.out = false; q.cash = 0; q.pos = 0; delete q.rank }); return }
    return 'The game is over.'
  }
  if (T === 'print') { // whoever runs the news desk has picked
    const d = S.desk; if (!d || d.who !== id) return 'Too late. It\u2019s already in print.'; if (a.n !== 0 && a.n !== 1) return 'Not now.'
    d.n = a.n; if (d.by) { go(); press(S, d.by); settle(S) } return // nobody is waiting: it goes out with the next edition, and they can still change their mind
  }
  if (p.out) return 'You\u2019re out of this one.'

  if (T === 'notice') {
    const x = plain(a.x, WORDS), L = S.notices || [], last = L.find(n => n.who === id), bid = S.auction && S.auction.by === id ? S.auction.bid : 0
    if (!x) return 'Write something first.'; if (last && now - last.at < 20000) return 'The ink on your last one is still wet. Give it a few seconds.'
    if (S.dues.some(d => d.who === id)) return 'Pay what you owe first.'; if (p.cash - bid < NOTICE) return bid && p.cash >= NOTICE ? 'You need that money for the auction.' : `A notice costs ${$(NOTICE)}, and you have ${$(p.cash)}.`
    const rest = Math.max(0, S.actAt + S.evMs - now), ms = reading(x); go(); S.actAt += rest; p.cash -= NOTICE; if (S.opts.pot) S.pot += NOTICE
    S.notices = [...L.filter(n => n !== last), { id: S.tid++, who: id, x, at: now, till: S.round + 1 }].slice(-3); ev(S, 'notice', { who: id, x, n: NOTICE }); S.evMs += ms; say(S, `${p.name} puts up a notice: \u201c${x}\u201d`, id)
    if (S.claims.length) { S.free += ms; for (const c of S.claims) if (c.due) c.due += ms } if (S.auction) S.auction.ends += ms; if (held(S) && S.desk.ends) S.desk.ends += ms // every clock waits while people read, so nobody can buy their way past a landlord or through an auction
    return
  }

  if (T === 'collect') { // the landlord speaks up
    const c = S.claims.find(c => c.to === id && (a.id === undefined || c.id === a.id)); if (!c) return 'Too late. They\u2019ve gone.'; if (S.auction) return 'Wait for the auction to finish.'
    go(); S.claims = S.claims.filter(q => q !== c); bill(S, c.who, id, c.i, c.n); owe(S, c.who, id, c.n, `rent in ${BOARD[c.i].n}`); settle(S); return
  }
  // Trades work at any time, also during an auction or while everybody waits for a headline. (The owner: "looks like sometimes trades don't go through". Until version 18 an auction threw every offer away and nobody was told.)
  if (T === 'offer') {
    const t = { from: id, to: a.to, give: a.give, get: a.get }, asked = S.trades.find(q => q.id === a.re && q.from === a.to && q.to === id)
    if (a.give && a.give.any || a.get && Array.isArray(a.get.cards) && a.get.cards.length && !holds(asked ? named(asked.give) : [], a.get.cards)) return 'That trade doesn\u2019t add up.' // naming a card of theirs only works for one they've offered. Otherwise anybody could find out what somebody holds by asking
    const e = tradeProblem(S, t, id); if (e) return e
    const twin = [...S.trades, ...(S.nope && now - S.nope.at < 4000 ? [S.nope] : [])].find(q => q.from === a.to && q.to === id && alike(q.give, a.get) && alike(q.get, a.give)); if (twin) return S.trades.includes(twin) ? `${P(S, a.to).name} already offers you exactly that.` : 'You just turned exactly that down.' // nobody means to send somebody's own terms back to them. Phones from before version 23 did it when a thumb tapped twice
    const re = S.trades.find(q => q.id === a.re && q.from === a.to && q.to === id) // the offer this one answers: it's off the table the moment there's a different one, not before
    go(); S.trades = S.trades.filter(q => q.from !== id && q !== re); const pick = s => ({ cash: s.cash, lots: s.lots.slice(), pass: s.pass || 0, ...(Object.keys(s.stay || {}).length ? { stay: { ...s.stay } } : {}), ...(named(s).length ? { cards: s.cards.slice() } : {}), ...(s.any ? { any: s.any } : {}) })
    S.trades.push({ id: S.tid++, from: id, to: a.to, give: pick(a.give), get: pick(a.get), at: now, r: S.round, ...(re ? { re: true } : {}) }); ev(S, 'offer', { who: id, to: a.to }); return
  }
  if (T === 'yes' || T === 'no') {
    const t = S.trades.find(q => q.id === a.id); if (!t) return 'That offer is gone.'
    if (T === 'no') { if (t.to !== id && t.from !== id) return 'Not yours.'; go(); S.trades = S.trades.filter(q => q !== t); if (t.to === id) S.nope = { from: t.from, to: id, give: t.give, get: t.get, at: now }; ev(S, ...t.to === id ? ['nope', { who: id, to: t.from }] : ['void', { from: id, to: t.to, back: true }]); return }
    if (t.to !== id) return 'Not yours.'
    const e = tradeProblem(S, t, id); if (e) return e // it stays on the table: whoever is short may have the money again in a minute
    const mine = named(t.get).concat(t.get.any ? Array.isArray(a.pick) ? a.pick : [] : []); if (mine.length !== swapped(t.get) || mine.length && !holds(handOf(S, id), mine)) return t.get.any === 1 ? 'Pick the card you\u2019ll hand over first.' : 'Pick the cards you\u2019ll hand over first.'
    go(); S.trades = S.trades.filter(q => q !== t)
    const f = P(S, t.from); if (swapped(t.give) || mine.length) { const A = without(handOf(S, f.id), named(t.give).slice()), B = without(handOf(S, id), mine.slice()); handOf(S, id).push(...A); handOf(S, f.id).push(...B) }
    f.cash += t.get.cash - t.give.cash; p.cash += t.give.cash - t.get.cash
    f.passes += t.get.pass - t.give.pass; p.passes += t.give.pass - t.get.pass
    for (const [L, to, from] of [[t.give.lots, id, f.id], [t.get.lots, f.id, id]]) for (const i of L) { bank(S, i); S.tally.via[i] = { who: to, from, r: S.round, n: 0 }; S.lots[i].o = to }
    promise(S, f.id, id, t.give.stay); promise(S, id, f.id, t.get.stay); tidy(S)
    ev(S, 'deal', { who: id, to: f.id, a: t.give, b: mine.length ? { ...t.get, cards: mine, any: undefined } : t.get }); say(S, `${f.name} and ${p.name} make a trade`, f.id); gotSet(S, p.id, t.give.lots); gotSet(S, f.id, t.get.lots)
    S.claims = S.claims.filter(c => S.lots[c.i] && S.lots[c.i].o === c.to)
    return
  }
  if (S.auction) {
    const x = S.auction
    if (T === 'bid') {
      if (x.no.includes(id)) return 'You\u2019ve dropped out of this one.'
      if (x.by === id) return 'You already have the high bid.'
      if (!whole(a.n) || a.n < x.bid + 50 || a.n < 100) return 'Somebody just went higher.'
      if (a.n > p.cash) return 'You don\u2019t have that much cash.'
      go(); x.bid = a.n; x.by = id; x.ends = Math.max(x.ends, now + 7000); ev(S, 'bid', { who: id, n: a.n })
      if (alive(S).every(q => q.id === id || x.no.includes(q.id) || q.cash < x.bid + 50)) hammer(S)
      return
    }
    if (T === 'nobid') {
      if (x.no.includes(id) || x.by === id) return 'Not now.'
      go(); x.no.push(id)
      if (alive(S).every(q => x.no.includes(q.id) || q.id === x.by || q.cash < x.bid + 50)) hammer(S)
      return
    }
    return 'Wait for the auction to finish.'
  }
  if (held(S)) return 'Wait for the headline.'

  const due = S.dues[0], short = due && due.who === id
  if (T === 'build' || T === 'sell' || T === 'mort' || T === 'clear') {
    if (!short && !myTurn(S, id)) return 'You can do that on your turn.'
    const i = a.i, L = S.lots[i]; if (!L || L.o !== id) return 'That isn\u2019t your city.'
    if (T === 'build') { if (short) return 'Pay what you owe first.'; if (BOARD[i].k === 'lot' && !hasSet(S, id, i)) return 'You need the whole set to build there.'; if (!canBuild(S, id, i)) return 'You can\u2019t build there yet.'; const n = buildCost(S, i); if (p.cash < n) return 'You can\u2019t afford that yet.'; go(); p.cash -= n; L.l++; ev(S, 'build', { who: id, i, l: L.l }); say(S, `${p.name} builds a ${LEVELS[L.l].toLowerCase()} in ${BOARD[i].n}`, id); return }
    if (T === 'sell') { if (!canSell(S, id, i)) return 'Sell from the tallest city in the set first.'; go(); p.cash += sellValue(i); L.l--; ev(S, 'build', { who: id, i, l: L.l }); return }
    if (T === 'mort') { if (!canMort(S, id, i)) return 'Sell the buildings in this set first.'; go(); L.m = true; p.cash += mortValue(i); ev(S, 'mort', { who: id, i }); return }
    if (!L.m) return 'That one isn\u2019t mortgaged.'; if (p.cash < clearCost(i)) return 'You can\u2019t afford that yet.'; if (short) return 'Pay what you owe first.'
    go(); L.m = false; p.cash -= clearCost(i); ev(S, 'mort', { who: id, i }); return
  }
  if (T === 'settle') { if (!short) return 'You don\u2019t owe anything.'; if (p.cash < due.n) return `You\u2019re still ${$(due.n - p.cash)} short.`; go(); settle(S); return }
  if (T === 'fold') { // whoever stops without owing anything leaves it all to their partner. Giving up before a landlord has asked doesn't cheat them either
    const c = S.claims.filter(c => c.who === id).sort((x, y) => y.n - x.n)[0], to = short ? due.to : c && c.n > p.cash ? c.to : (mate(S, id) || {}).id; go(); fold(S, p, to); return }

  if (!myTurn(S, id)) return 'It isn\u2019t your turn.'
  if (T === 'fee' || T === 'pass') {
    if (!p.held || S.step !== 'roll') return 'You\u2019re not at customs.'
    if (T === 'pass') { if (!p.passes) return 'You don\u2019t have a pass.'; go(); p.passes--; p.held = 0; say(S, `${p.name} makes a call and walks through customs`, id); return }
    if (p.cash < FEE) return 'You can\u2019t afford the fee. Try rolling a double.'
    go(); p.held = 0; dutyFee(S, p); settle(S); return
  }
  if (T === 'card') return playCard(S, p, a, go, now)
  if (T === 'roll') {
    if (S.step !== 'roll') return 'You\u2019ve already rolled.'
    if (S.claims.length && now < S.free) return 'Not so fast. Give them a second to notice.' // after a double too: rolling again is slipping by
    go(); lapse(S); const fog = foggy(S) && !p.held, d = S.dice = fog ? [die(S), 0] : [die(S), die(S)], two = d[0] === d[1] // in the fog everybody rolls one, except at customs, where it takes a double to get out
    ev(S, 'roll', { who: id, d: fog ? [d[0]] : d })
    if (p.held) {
      S.step = 'manage'
      if (two) { p.held = 0; S.dbl = 0; say(S, `${p.name} rolls a double and gets through customs`, id) }
      else if (p.held >= 3) { p.held = 0; dutyFee(S, p) }
      else { p.held++; say(S, `${p.name} stays at customs`, id); return }
      advance(S, p, d[0] + d[1]); afterMove(S, now); return
    }
    if (!two) S.dbl = 0 // a plain roll ends the run of doubles, so nothing later in the turn can hand the dice back
    else if (++S.dbl >= 3) { say(S, `Three doubles in a row looks suspicious`, id); tow(S, p); return }
    S.step = two ? 'roll' : 'manage'
    advance(S, p, d[0] + d[1]); afterMove(S, now); return
  }
  if (T === 'buy' || T === 'skip') {
    const i = p.pos; if (S.step !== 'buy') return 'Nothing to buy here.'
    if (T === 'buy') { if (p.cash < BOARD[i].p) return 'You can\u2019t afford that yet.'; go(); sellLot(S, i, id, BOARD[i].p); rest(S) }
    else { go(); rest(S); if (S.opts.auction && !S.opts.day) { ev(S, 'auction', { i }); S.auction = { i, bid: 0, by: null, no: [], ends: now + 14000 } } }
    return
  }
  if (T === 'end') {
    if (S.step !== 'manage') return S.step === 'roll' ? 'Roll first.' : 'Buy it or pass first.'
    if (S.claims.length && now < S.free) return 'Not so fast. Give them a second to notice.'
    go(); nextTurn(S); return
  }
  return 'Not now.'
}
const rest = S => { S.step = S.dbl > 0 && !cur(S).held ? 'roll' : 'manage' }
export const again = S => S.dbl > 0 && !cur(S).held
export function tick(S, now) {
  const d = S.desk, a = S.auction; if (S.phase !== 'play' || !(a && now >= a.ends || d && d.by && now >= d.ends)) return false
  S.ev = []; S.evMs = 0; S.seq++; S.actAt = now; if (a) hammer(S); else { press(S, d.by); settle(S) } clocks(S, now); return true // nobody picked in time, so the computer does
}

// ---- computer players (also used when somebody's phone drops) ----
const bonus = (S, id, i) => { const c = countIn(S, id, i), f = family(i), sum = f.reduce((n, j) => n + BOARD[j].p, 0); return f.length < 2 ? 0 : c === f.length ? sum * (BOARD[i].k === 'lot' ? .9 : .5) : c === f.length - 1 && f.length > 2 ? sum * .15 : 0 }
function hold(S, id) { // what a player's lots are worth to them
  let w = 0; const seen = new Set()
  for (const i of lotsOf(S, id)) { const L = S.lots[i]; w += L.m ? BOARD[i].p * .55 : BOARD[i].p + (L.l ? L.l * BOARD[i].b : 0); const k = family(i)[0]; if (!seen.has(k)) { seen.add(k); w += bonus(S, id, i) } }
  return w
}
function gain(S, t, id) { // what the trade is worth to id, minus a share of what it does for the other side
  const c = { players: S.players, lots: { ...S.lots } }, o = t.from === id ? t.to : t.from
  const a0 = hold(c, id), b0 = hold(c, o)
  for (const i of t.give.lots) c.lots[i] = { ...c.lots[i], o: t.to }
  for (const i of t.get.lots) c.lots[i] = { ...c.lots[i], o: t.from }
  const mine = t.from === id ? t.get : t.give, theirs = t.from === id ? t.give : t.get
  const card = (s, by) => cardSum(named(s)) + (s.any ? id === by ? cardSum(least((S.hands || {})[by] || [], s.any)) : 350 * s.any : 0) // what they'd hand over themselves is the one they need least
  const cash = mine.cash - theirs.cash + (swapped(mine) || swapped(theirs) ? card(mine, o) - 1.3 * card(theirs, id) : 0) + (mine.pass - theirs.pass) * 500 + .45 * comfort(S, c.lots, o, mine.stay) - .6 * comfort(S, c.lots, id, theirs.stay)
  const theirsNow = hold(c, o) - b0 - cash; return hold(c, id) - a0 + cash + (mates(S, id, o) ? .5 * theirsNow : -.22 * Math.max(0, theirsNow)) // what helps a partner helps you
}
function comfort(S, lots, by, stay) { // roughly what free stays with somebody are worth: how often they'd come up in the rest of the game, times the rent there
  let w = 0; for (const g in stay || {}) {
    const c = members[g].filter(i => lots[i] && lots[i].o === by); if (!c.length) continue
    const m = Math.max(1, S.opts.rounds ? S.opts.rounds - S.round : 14) * 1.17 * c.length / N; let p = Math.exp(-m), sum = p, uses = 0; for (let k = 1; k <= stay[g]; k++) { uses += 1 - sum; p *= m / k; sum += p }
    w += uses * climb(S) * c.reduce((n, i) => n + BOARD[i].r[c.length === members[g].length ? Math.max(2, lots[i].l) : 0], 0) / c.length
  } return w
}
function threat(S, id) { let m = 0; for (const i of owns) { const L = S.lots[i]; if (L && !mates(S, L.o, id)) m = Math.max(m, rent(S, i)) } return m }
const wantUpTo = (S, id, i) => {
  const f = family(i), mine = countIn(S, id, i), rival = Math.max(0, ...S.players.filter(q => !mates(S, q.id, id) && !q.out).map(q => countIn(S, q.id, i)))
  return BOARD[i].p * (1 + (f.length < 2 ? 0 : (mine === f.length - 1 ? .9 : mine ? .25 : 0) + (rival === f.length - 1 ? .45 : 0)))
}
export function lateMove(S, id) { // the clock ran out: pay what's owed, otherwise roll if it hasn't been done, buy nothing, and end
  return S.dues.length ? houseMove(S, id, true) : cur(S).id !== id ? null : { t: S.step === 'buy' ? 'skip' : S.step === 'roll' ? 'roll' : 'end' }
}
export function houseMove(S, id, soft) { // soft: only standing in for a person, so no trades and no building sprees
  const p = P(S, id), cash = p.cash, safe = Math.min(6500, 1100 + threat(S, id) * .35)
  if (S.dues.length && S.dues[0].who === id) {
    if (cash >= S.dues[0].n) return { t: 'settle' }
    const mine = lotsOf(S, id)
    const single = mine.filter(i => canMort(S, id, i)).sort((a, b) => (countIn(S, id, a) - countIn(S, id, b)) || BOARD[a].p - BOARD[b].p)[0]
    if (single !== undefined) return { t: 'mort', i: single }
    const s = mine.filter(i => canSell(S, id, i)).sort((a, b) => BOARD[a].b - BOARD[b].b)[0]
    return s !== undefined ? { t: 'sell', i: s } : { t: 'fold' }
  }
  if (cur(S).id !== id) return null
  if (S.step === 'buy') { const i = p.pos; return cash >= BOARD[i].p && (cash - BOARD[i].p >= safe * .6 || wantUpTo(S, id, i) > BOARD[i].p * 1.4) ? { t: 'buy' } : { t: 'skip' } }
  if (!soft) { const c = botCard(S, id); if (c) return c }
  if (p.held && S.step === 'roll') {
    const late = threat(S, id) > 4000
    if (!late && p.held < 3) { if (p.passes) return { t: 'pass' }; if (cash > FEE + safe) return { t: 'fee' } }
    return { t: 'roll' }
  }
  if (S.step === 'roll') return { t: 'roll' }
  const mine = lotsOf(S, id)
  const m = mine.filter(i => S.lots[i].m && cash - clearCost(i) > safe + 1300).sort((a, b) => countIn(S, id, b) - countIn(S, id, a) || BOARD[b].p - BOARD[a].p)[0]
  if (m !== undefined) return { t: 'clear', i: m }
  const b = mine.filter(i => canBuild(S, id, i) && cash - buildCost(S, i) > safe + (soft ? 2700 : 0)).sort((x, y) => S.lots[x].l - S.lots[y].l || BOARD[y].p - BOARD[x].p)[0]
  if (b !== undefined) return { t: 'build', i: b }
  if (!soft && !S.trades.some(t => t.from === id && !t.late) && S.round >= 3 && (S.bt[id] || 0) <= S.round - 2) { const o = dream(S, id); S.bt[id] = S.round; if (o) return o }
  return { t: 'end' }
}
function dream(S, id) { // look for one trade both sides would like
  const p = P(S, id); let best = null, top = 0
  for (const i of owns) {
    const L = S.lots[i]; if (!L || L.o === id || !canTrade(S, L.o, i) || countIn(S, id, i) !== family(i).length - 1) continue
    const o = P(S, L.o); if (o.out) continue
    const mine = [null, ...lotsOf(S, id).filter(j => canTrade(S, id, j) && family(j) !== family(i))], set = BOARD[i].k === 'lot' ? BOARD[i].g : -1
    for (const j of mine) for (const k of [-.8, -.4, 0, .4, .8, 1.3, 1.9, 2.5]) for (const f of set >= 0 && (j === null || k === 0) ? [0, 1, 2] : [0]) { // f: "and you stay free there"
      const c = Math.round(BOARD[i].p * k / 100) * 100
      const t = { from: id, to: o.id, give: { cash: Math.max(0, c), lots: j === null ? [] : [j], pass: 0, ...(f ? { stay: { [set]: f } } : {}) }, get: { cash: Math.max(0, -c), lots: [i], pass: 0 } }
      if (p.cash - t.give.cash < 800 || tradeProblem(S, t)) continue
      const g = gain(S, t, id), h = gain(S, t, o.id)
      if (g > 330 && h > 200 && Math.min(g, h * 1.5) > top) { top = Math.min(g, h * 1.5); best = t }
    }
  }
  return best && { t: 'offer', to: best.to, give: best.give, get: best.get }
}
export function answers(S, now) { // computer players' replies to offers and auctions: [id, move, wait in ms] or null
  if (S.phase !== 'play' || held(S)) return null
  if (S.auction) {
    const x = S.auction
    for (const p of alive(S)) {
      if (!p.bot || p.id === x.by || x.no.includes(p.id) || x.by && mates(S, x.by, p.id)) continue // nobody bids against their partner
      const max = Math.min(wantUpTo(S, p.id, x.i) * (.8 + ((S.seq * 7 + p.c * 13 + x.i) % 10) / 25), p.cash - Math.min(2000, 500 + threat(S, p.id) * .2))
      const step = x.bid < 800 ? 100 : x.bid < 2600 ? 200 : 300
      if (x.bid + step <= max && x.bid + step >= 100) return [p.id, { t: 'bid', n: x.bid + step }, 900 + ((S.seq * 37) % 900)]
      return [p.id, { t: 'nobid' }, 500]
    }
    return null
  }
  for (const t of S.trades) { const p = P(S, t.to); if (p.bot) return [p.id, { t: gain(S, t, p.id) > 130 && p.cash + t.give.cash - t.get.cash > 500 && !tradeProblem(S, t) ? 'yes' : 'no', id: t.id, ...(t.get.any ? { pick: least(S.hands[p.id] || [], t.get.any) } : {}) }, 1600] }
  return null
}
// Rent that a computer player spots, or that is collected for somebody whose phone has dropped
export const spotted = S => S.phase === 'play' && !S.auction ? S.claims.filter(c => { const o = P(S, c.to); return o.away && !o.bot || o.bot && !c.miss }).sort((a, b) => a.due - b.due)[0] || null : null
// What everybody is allowed to see
// A saved game from the board before this one (36 spaces, up to version 12) carries on: everything keeps its place, by name.
const OLD36 = () => { const L = BOARD.map((_, i) => i).filter(i => BOARD[i].k !== 'news'); return L.length === 36 ? L : null }
export function upgrade(S) {
  if (S && S.v === 3) S = board40(S); if (S && S.v === 4) S = { ...S, v: 5, desk: null, ed: null, stays: [], hist: S.phase === 'play' ? [[S.round - 1, ...S.players.map(p => p.out ? 0 : worth(S, p.id))]] : [], tally: blank(), began: S.actAt } // version 16: the news desk, free stays, the recap
  if (S && S.v === 5) S = { ...S, v: 6, opts: { ...S.opts, arms: false }, paper: [], desk: null, hands: {}, arms: [], safe: {}, dim: {}, used: false, hits: S.hits || {} } // version 38: other headlines, the arsenal
  if (S && S.v === 6) { const T = L => (L || []).map(k => k === 'globe' ? 'train' : k); S = { ...S, v: 7, opts: { ...S.opts, teams: false, dealt: false, goals: false }, paper: [], desk: null, goals: {}, paid: {}, arms: T(S.arms), hands: Object.fromEntries(Object.entries(S.hands || {}).map(([k, L]) => [k, T(L)])) } } // version 39: one card fewer, game modes, three headlines back
  return S
}
function board40(S) {
  const to = OLD36(), T = i => to[i], side = s => ({ ...s, lots: s.lots.map(T) })
  return { ...S, v: 4, news: [], paper: [], lots: Object.fromEntries(Object.entries(S.lots).map(([i, L]) => [T(+i), L])), players: S.players.map(p => ({ ...p, pos: T(p.pos) })), claims: (S.claims || []).map(c => ({ ...c, i: T(c.i) })), auction: S.auction && { ...S.auction, i: T(S.auction.i) }, trades: (S.trades || []).map(t => ({ ...t, give: side(t.give), get: side(t.get) })), ev: [], evMs: 0 }
}
export function view(S, pid) { const { rng, deck, bt, paper, ed, hist, tally, nope, hits, arms, hands, dim, goals, paid, ...o } = S; if (S.opts.goals && goals) { o.goal = goals[pid] && { ...goals[pid], at: S.phase === 'play' && !(P(S, pid) || {}).out ? progress(S, pid, goals[pid].k) : undefined }; o.goals = Object.fromEntries(Object.entries(goals).filter(([, g]) => g.r || S.phase === 'over')) } if (S.opts.arms) { o.hand = (hands || {})[pid] || []; o.cards = Object.fromEntries(S.players.map(p => [p.id, ((hands || {})[p.id] || []).length])); o.dim = !!(dim || {})[pid]; o.tca = 1 /* this table knows cards in a trade. Phones only offer them where it does */; o.ev = S.ev.map(e => e.t === 'got' && e.who !== pid ? { ...e, c: undefined } : e.t === 'deal' && e.who !== pid && e.to !== pid ? { ...e, a: cardless(e.a), b: cardless(e.b) } : e); o.trades = S.trades.map(t => t.from !== pid && t.to !== pid ? { ...t, give: cardless(t.give), get: cardless(t.get) } : t) } if (S.phase === 'over') Object.assign(o, { hist, tally }); if (o.desk && o.desk.who !== pid) { const { a, n, ...d } = o.desk; o.desk = d } // only the person at the desk sees what's on it
  o.claims = S.claims.map(({ id, who, to, i, n, q }) => ({ id, who, to, i, n, ...(q ? { q } : {}) })); return o }
