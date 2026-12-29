// a page to try the board from straight above and in the usual 3D view. It runs the game's own board. Made by node art/view.mjs
import { makeWorld } from '../src/world.js'
import * as G from '../src/engine.js'
const $ = q => document.querySelector(q), all = q => [...document.querySelectorAll(q)], NAMES = ['You', 'Lois', 'Vern', 'Pearl', 'Doug', 'Marge'], TK = [12, 28, 17, 16, 34, 21]
const game = late => { // six players in the middle of a game
  const S = G.create(11), now = Date.now(); NAMES.forEach((n, i) => G.addPlayer(S, 'p' + (i + 1), n, false, { tk: TK[i], c: i })); G.act(S, 'p1', { t: 'start' }, now); S.players.sort((a, b) => a.id < b.id ? -1 : 1)
  S.players.forEach((p, i) => { p.tk = TK[i]; p.c = i; p.pos = [7, 13, 22, 28, 33, 38][i]; p.cash = 6000 }); const id = S.players.map(p => p.id), set = [[0, 4], [1, 2], [2, 3], [3, 1], [4, 4], [5, 2], [0, 3], [1, 4]]
  G.BOARD.forEach((b, i) => { if (!b.p) return; if (b.g === undefined) { if (late || i % 3) S.lots[i] = { o: id[i % 6], l: 0, m: false } } else if (late) S.lots[i] = { o: id[set[b.g][0]], l: set[b.g][1], m: false }; else if (b.g === 1 || b.g === 6) S.lots[i] = { o: id[b.g === 1 ? 2 : 0], l: 1, m: false }; else if (i % 2) S.lots[i] = { o: id[(i * 7) % 6], l: 0, m: false } })
  S.phase = 'play'; S.turn = 0; S.step = 'roll'; S.ev = []; S.round = late ? 14 : 5; S.seq++; return G.view(S, 'p1')
}
let world, S, v = 'deep', late = 1, busy = false
const room = now => { const p = $('#panel').getBoundingClientRect(), side = p.top < 8 || innerWidth >= 760; world.insets(0, side ? 8 : $('header').getBoundingClientRect().bottom + 6, side ? innerWidth - p.left + 4 : 0, side ? 8 : innerHeight - p.top + 6, now) }
const paint = () => { all('[data-v]').forEach(b => b.setAttribute('aria-pressed', b.dataset.v === v)); all('[data-g]').forEach(b => b.setAttribute('aria-pressed', +b.dataset.g === late)); $('#go').disabled = busy }
const put = now => { world.setTop(v !== 'tilt', now); paint() }, deal = now => { const at = S && S.players[0].pos; S = game(late); if (at !== undefined) S.players[0].pos = at; world.sync(S, now) }
const move = async () => { if (busy) return; busy = true; paint(); const p = S.players[0], n = 3 + Math.floor(Math.random() * 7), t = Date.now(), wait = ms => new Promise(ok => setTimeout(ok, Math.max(0, ms))); await world.walk(p.id, p.pos, n, false, 190); await wait(n * 190 - (Date.now() - t)); p.pos = (p.pos + n) % G.BOARD.length; await wait(180); world.sync(S); busy = false; paint() }
document.addEventListener('click', e => { const b = e.target.closest('button'); if (!b || !world) return; if (b.id === 'go') move(); else if (b.dataset.v) { v = b.dataset.v; put() } else if (!busy) { late = +b.dataset.g; deal(); paint() } })
Promise.race([Promise.all(['550 40px "Big Shoulders"', '400 40px "Overpass Variable"'].map(f => document.fonts.load(f))), new Promise(ok => setTimeout(ok, 2500))]).catch(() => {}).then(() => {
  try { world = makeWorld($('#c'), { tap() {}, onView(top) { const n = top ? 'deep' : 'tilt'; if (n !== v) { v = n; paint() } } }) } catch (e) { $('#no').style.display = 'grid'; $('#panel').style.display = 'none'; return }
  world.mode('play', true); deal(true); room(true); put(true); addEventListener('resize', () => { world.resize(); room(true) }); requestAnimationFrame(() => requestAnimationFrame(() => { $('#c').classList.add('on'); document.title = 'Nightopoly 2D view'; window.ready = world }))
}); paint()
