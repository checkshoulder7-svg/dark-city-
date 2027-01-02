import * as G from './engine.js'
import { SAYS, FACES, LETTER, LINE as SAID } from './room.js'
import { FACE, LINE, picture } from './says.js'
import { story, awards, chart } from './recap.js'
import { notify } from './notify.js'
import { store, online, newOnline, local, guest } from './net.js'
import * as R from './rtc.js'
import { COLORS, CNAMES, SETS, hues, badge, postcard } from './faces.js'
import { TOKEN_NAMES } from './charms.js'
import { makeWorld } from './world.js'
import { makeFlat } from './flat.js'
import { icon } from './icons.js'
import { ticket, back, stub, ink } from './arms.js'
import * as Bench from './bench.js'
import { play, buzz, haptic, sound, wake } from './sound.js'
import { music } from './music.js'
import { isFull, canFull, setFull, keepFull, hasGap, fill as fillUp } from './full.js'
import qrcode from 'qrcode-generator'
import jsQR from 'jsqr'

const SERVER = window.CL_SERVER || __SERVER__, SITE = __SITE__
const app = document.getElementById('app'), cv = document.getElementById('cv'), $ = q => app.querySelector(q), $$ = q => [...app.querySelectorAll(q)]
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]))
const m$ = G.money, wait = ms => new Promise(r => setTimeout(r, ms)), clone = s => JSON.parse(JSON.stringify(s)), B = G.BOARD, wide = () => innerWidth > innerHeight * 1.05
const tidy = v => v === 'true' ? true : v === 'false' ? false : v === '' || isNaN(v) ? v : +v
const pickAny = n => Math.floor(Math.random() * n)

let name = store.get('name', __TRY__ ? 'You' : ''), piece = store.get('piece', null), follow = store.get('follow', true)
if (!piece || !(piece.tk >= 0 && piece.c >= 0)) { piece = { tk: pickAny(G.TOKENS), c: pickAny(6) }; store.set('piece', piece) }
let world = null, screen = 'home', link = null, S = null, D = null, you = null, seats = false, skew = 0
let sheet = null, queue = [], busy = false, acting = false, note = '', picks = null, inv = null, cam = null, tellT, lost = 0, lostT, pend = false, cardKey = ''

const me = () => D && G.P(D, you), col = p => COLORS[p.c]
const pics = {}, pic = (tk, c) => world ? pics[tk + ':' + c] ||= world.portrait(tk, c, 216) : 'data:,'
// twenty pieces are photographed one at a time, a moment apart and your own first, so the screen never stops to wait for them
let shots = 0; const fill = () => { shots = 0; const e = document.querySelector('.on img[data-pic]') || document.querySelector('img[data-pic]'); if (!e) return; const k = e.dataset.pic, [t, c] = k.split(':').map(Number); let u = ''; try { u = pic(t, c) } catch (x) { console.warn(x) } document.querySelectorAll(`img[data-pic="${k}"]`).forEach(m => { m.src = u; m.removeAttribute('data-pic') }); shots = setTimeout(fill, 12) }
const soon = (tk, c) => { if (pics[tk + ':' + c]) return `src="${pics[tk + ':' + c]}"`; shots ||= setTimeout(fill, 30); return `data-pic="${tk}:${c}"` }
const img = (p, x = '') => `<img class="pic" alt="" draggable="false" src="${pic(p.tk, p.c)}"${x}>`
const disc = p => `<span class="disc" style="--c:${col(p)}">${esc([...p.name][0].toUpperCase())}</span>`
const nm = p => p.id === you ? 'You' : esc(p.name), verb = (p, a, b) => p.id === you ? `You ${a}` : `<b>${esc(p.name)}</b> ${b}`
const familyName = i => B[i].k === 'lot' ? G.GROUPS[B[i].g] : B[i].k === 'hub' ? 'Getaways' : 'One of a kind'
const xy = i => `--x:${hues(i)[1]};--y:${hues(i)[2]}`
const put = (el, html) => { if (el && el._h !== html) { el._h = html; el.innerHTML = html } }
const btn = (a, t, c = '', x = '') => `<button class="btn ${c}" data-a="${a}" ${x}>${t}</button>`

function tell(x) { const t = document.getElementById('toast'); t.innerHTML = `<span role="status">${esc(x)}</span>`; clearTimeout(tellT); tellT = setTimeout(() => (t.innerHTML = ''), 2600 + x.length * 25) }

// ---------- the opening screen: a grown-up city at night, nobody's in particular ----------
const DEMO = (() => { const s = G.create(5); s.phase = 'demo'; for (const i of G.owns) if (i % 4) s.lots[i] = { o: '-', l: B[i].k === 'lot' ? [2, 1, 3, 1, 2, 4, 1][i % 7] : 0, m: false }; return s })()
// The choices are a departures board, the same one people's messages come up on (the owner: "clean up the homepage, it looks a little too webpagey"). Every row is a button
const COLS = 12, dep = ([a, t, ic, say], hot) => `<button class="dep${hot ? ' hot' : ''}" data-a="${a}" aria-label="${say || t}"><i class="p">${icon(ic)}</i>${[...t.toUpperCase().padEnd(COLS)].slice(0, COLS).map(c => `<i><b${c === 'W' || c === 'M' ? ' class="w"' : ''}>${c === ' ' ? '' : c}</b></i>`).join('')}</button>`
const flutter = (L, turns) => { // flaps turn over a few letters before they stop at the right one
  if (matchMedia('(prefers-reduced-motion:reduce)').matches) return; const end = L.map(x => x.textContent)
  L.forEach((x, k) => { let n = end[k] ? turns(k) : 0; const turn = () => { x.textContent = n ? FLAPS[Math.random() * FLAPS.length | 0] : end[k]; x.animate && x.animate([{ transform: 'scaleY(.08)' }, { transform: 'none' }], 62); if (n--) setTimeout(turn, 66) }; if (n) turn() })
}
const flick = (b = 10) => { play('step'); buzz(b); if (sheet) drawSheet() } // a light switch: heard and felt, unless that's the one you just turned off
const relabel = (b, t) => { if (!b.classList.contains('dep')) return void (b.textContent = t + '\u2026'); const L = [...b.querySelectorAll('i:not(.p) b')]; L.forEach((x, k) => { x.className = ''; x.textContent = (t[k] || '').toUpperCase().trim() }); flutter(L, k => 2 + k * .5 | 0) }
const heroes = {}, hero = () => world ? heroes[piece.tk + ':' + piece.c] ||= world.portrait(piece.tk, piece.c, 420) : 'data:,'
let opened = false; const city = () => { if (world) { world.pause(false); world.unparty(); world.mode('home'); world.hot(-1); world.clearDice(); world.sync(DEMO, true) } }
function home() {
  store.set('in', undefined); inAt = 0
  stopNear(); screen = 'home'; S = D = null; you = null; sheet = null; queue = []; acting = false; note = ''
  city()
  const solo = store.get('solo'), last = store.get('last'), lan = store.get('lan'), ok = g => g && g.S && G.upgrade(g.S).v === G.PROTO && g.S.phase === 'play'
  const again = [last && Date.now() - last.at < 6 * 864e5 && last.v >= 3 ? ['re-online', `Back to ${last.code}`, 'back', `Back to game ${last.code}`] : null, ok(lan) ? ['re-lan', 'Wi-Fi game', 'back', 'Carry on hosting the Wi-Fi game'] : null, ok(solo) ? ['re-solo', 'Carry on', 'back', `Carry on against the computer, round ${solo.S.round}`] : null].filter(Boolean)
  const L = [...again, ['new', 'Play online', 'world'], ['join', 'Enter a code', 'key'], ['lan', 'Same room', 'scan'], ['solo', 'Vs computer', 'bot', 'Play against the computer']]
  app.innerHTML = `<div class="page home${opened ? '' : ' first'}"><div class="hbar"><button class="ver" data-a="update" aria-label="Version ${__N__}. Check for updates">${icon('again')}v${__N__}</button><span></span>${installable() ? `<button class="rnd pill" data-a="install">${icon('phone')}Install</button>` : ''}<button class="rnd" data-a="rules" aria-label="How to play">${icon('help')}</button><button class="rnd" data-a="menu" aria-label="Settings">${icon('gear')}</button></div>
  <h1 class="title big" aria-label="Dark City">${[...'Dark City'].map((c, k) => `<span aria-hidden="true" style="--k:${(k * 7) % 10}">${c === ' ' ? '\u00a0' : c}</span>`).join('')}</h1>
  <div class="gate"><div class="star"><button class="mypic" data-a="piece" aria-label="Choose your piece"><img alt="" draggable="false" src="${hero()}"></button><label class="plate"><input id="nm" maxlength="12" placeholder="Your name" aria-label="Your name" autocomplete="off" autocapitalize="words" spellcheck="false" enterkeyhint="done" value="${esc(name)}">${icon('pen')}</label></div>
  <div class="deps" style="--n:${L.length}">${L.map((r, k) => dep(r, !k)).join('')}</div></div></div>`; if (!opened) { opened = true; flutter($$('.dep i:not(.p) b'), k => 2 + (k % COLS) * .4 + (k / COLS | 0) * 1.3 | 0) }
  measure(true); if (window.clUpdate) window.clUpdate()
}
const standalone = () => navigator.standalone || matchMedia('(display-mode:standalone)').matches || window.CL_APP || /CornerLotApp/.test(navigator.userAgent)
const ios = () => /iP(hone|ad|od)/.test(navigator.userAgent) || (/Mac/.test(navigator.userAgent) && navigator.maxTouchPoints > 1)
const installable = () => !standalone() && /^https?:/.test(location.protocol)
function needName(then) { const el = $('#nm'), v = G.cleanName(el ? el.value : name); if (!v) { tell('Type your name first.'); el && el.focus(); return } name = v; store.set('name', v); then() }
function page(title, html, back = 'home', cls = '') { app._pg = (app._pg || 0) + 1; if (world) world.pause(true); app.innerHTML = `<div class="page sheetpage scroll ${cls}"><div class="head"><button class="iconb" data-a="${back}" aria-label="Back">${icon('back')}</button><h2>${title}</h2></div>${html}</div>` }
function joinPage(code = '') { // the code goes up on the same board, one letter to a flap. It sits at the top because the keyboard takes the bottom half
  screen = 'join'
  page('Join a game', `${name ? '' : `<label class="plate"><input id="nm" maxlength="12" placeholder="Your name" aria-label="Your name" autocomplete="off" autocapitalize="words" spellcheck="false">${icon('pen')}</label>`}<div class="deps"><label class="cflaps">${'<i><b></b></i>'.repeat(4)}<input id="cd" maxlength="4" aria-label="Four-letter code" autocomplete="off" autocapitalize="characters" autocorrect="off" spellcheck="false" enterkeyhint="go" value="${code}"></label>${dep(['join-go', 'Join', 'next'], true)}</div>
  <p class="muted" style="line-height:1.4;text-align:center">The four letters are on your friend\u2019s screen.</p>`, 'home', 'city')
  const cd = $('#cd'), end = () => cd.setSelectionRange(4, 4); cd.addEventListener('click', end); cd.addEventListener('focus', () => setTimeout(end)) // the real field can't be seen, so letters always go on, and come off, at the end
  codeFlaps(); $(code && !name ? '#nm' : '#cd').focus()
}
function codeFlaps() { const v = $('#cd').value; $$('.cflaps i').forEach((x, k) => { const b = x.firstChild, c = v[k] || ''; x.className = k === Math.min(v.length, 3) ? 'cur' : ''; if ((b.dataset.c || '') === c) return; b.dataset.c = c; b.className = c === 'W' || c === 'M' ? 'w' : ''; b.textContent = c; if (c) flutter([b], () => 1) }) }

// ---------- connecting ----------
const on = {
  up() { lost = 0; clearTimeout(lostT); netBar() }, down(final, host) { lost = final ? 2 : host ? 3 : 1; clearTimeout(lostT); if (lost === 3) lostT = setTimeout(() => { if (lost === 3) { lost = 4; netBar() } }, 12000); netBar() },
  msg(m) {
    if (!link) return // the last word of a table this phone has just left
    if (m.t === 's') { if (link && link.kind !== 'guest' && m.s.phase !== 'over') inGame(); else store.set('in', undefined); const seat = m.you && m.you !== you; skew = m.now - Date.now(); you = m.you; if (seat && link && link.kind === 'online') sendBell(); seats = !m.you; pend = false; S = m.s; if (link && link.kind === 'online') store.set('last', S.phase === 'over' ? undefined : { code: link.code, at: Date.now(), v: G.PROTO, day: S.opts.day && S.phase === 'play' ? S.seq : undefined }); settled(m.s); arrive(m.s) }
    else if (m.t === 'err') { pend = false; tell(m.x); unsent(); if (sheet && sheet.sent) { sheet.sent = null; drawSheet() } render() }
    else if (m.t === 'say') said(m)
    else if (m.t === 'post') mailIn(m)
    else if (m.t === 'talk' || m.t === 'line') talkIn(m)
    else if (m.t === 'crew') met(m.L)
    else if (m.t === 'note') tell(m.x)
    else if (m.t === 'missed') tell(m.n > 1 ? `The computer played ${m.n} rolls for you while you were away.` : 'The computer rolled for you while you were away.')
    else if (m.t === 'none') { // a slip in the code keeps its letters, to put right, and doesn't cost you the game you were in
      const c = link ? link.code : '', l = store.get('last'); quit(); if (l && l.code === c) { store.set('last', undefined); home(); return tell('That game isn\u2019t there any more.') }
      joinPage(c); tell('No game has that code. Check the letters with your friend.')
    }
    else if (m.t === 'old') { // the two sides are on different versions of the rules
      const c = link && link.kind === 'online' && link.code; quit(); home()
      if (m.newer && c) { store.set('next', { code: c, at: Date.now(), v: G.PROTO }); tell('There\u2019s a newer version of the game. Getting it now.'); window.clUpdate && window.clUpdate(true) } // the page swaps itself, then goes straight to that game
      else tell(m.newer ? 'This phone has an older version than that game. Open it once with internet to update it.' : c ? 'That game is on an older version. Try again in a minute.' : 'The phone hosting that game has an older version. Open the game there once with internet to update it.')
    }
    else if (m.t === 'bye') { const k = link && link.kind; quit(k === 'guest'); home(); tell(m.x) }
  }
}
// which game this phone is in the middle of, in case the phone throws the page away while you're answering a text
let inAt = 0; const inGame = now => { if (now || Date.now() - inAt > 15000) { inAt = Date.now(); store.set('in', { k: link.kind, at: inAt }) } }
document.addEventListener('visibilitychange', () => { if (link && link.kind !== 'guest' && S && S.phase !== 'over' && screen !== 'home') inGame(true) })
// ---- notifications: only for online games, and only for somebody who isn't looking
const sendBell = async () => { const l = link, a = await notify.mine(SERVER); if (a && l === link) l.send({ t: 'push', s: a }) }
const bellable = () => link && link.kind === 'online' && (notify.can || ios() && !standalone())
async function bell() {
  if (!notify.can) return open({ k: 'inst', h: '<p style="margin-bottom:4px">On an iPhone, notifications only work when the game is on your Home Screen.</p><ol class="steps"><li>Open this page in <b>Safari</b>.</li><li>Tap <b>Share</b>, then <b>Add to Home Screen</b>.</li><li>Open Dark City from its new icon, join with the same code and turn notifications on.</li></ol>', t: 'Notifications' })
  if (notify.on) { await notify.stop(); if (link) link.send({ t: 'push', s: null }); tell('Notifications are off.') }
  else {
    const l = link, r = await notify.start(SERVER); store.set('asked', true)
    if (r.on) { if (l && l === link && l.kind === 'online') l.send({ t: 'push', s: r.on }); tell('You\u2019ll hear when it\u2019s your turn.') } else tell(r === 'blocked' ? 'Notifications are blocked. Allow them for Dark City in your phone\u2019s settings.' : r === 'failed' ? 'That didn\u2019t work. Check your connection and try again.' : 'No problem. You can turn them on later in the settings.')
  }
  if (sheet && sheet.k === 'bell') shut(); else if (sheet) drawSheet(); if (screen === 'lobby') lobby()
}
if (navigator.serviceWorker) navigator.serviceWorker.addEventListener('message', e => { const c = e.data && e.data.open; if (c && /^[A-Z]{4}$/.test(c) && !(link && link.kind === 'online' && link.code === c) && name) goOnline(c) }) // a notification was tapped while the game was already open
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') notify.clear() }); notify.clear()
function netBar() { let n = document.getElementById('net'); if (!lost || ['home', 'wait', 'lan', 'scan', 'lanhome'].includes(screen)) { n && n.remove(); return } if (!n) { n = document.createElement('div'); n.id = 'net'; app.append(n) } put(n, `<span>${lost === 1 ? 'Reconnecting\u2026' : lost === 2 ? 'Lost the phone that\u2019s hosting' : lost === 3 ? 'Waiting for the phone that\u2019s hosting\u2026' : 'The host isn\u2019t answering. Is there a code on its screen?'}</span>${lost % 2 ? '' : `<button class="btn sm" data-a="rejoin">${lost === 2 ? 'Scan again' : 'Scan it'}</button>`}`) } // a host who is only answering a text comes back by itself, so at first there is just the wait
function quit(end) { shutDoor(); if (link) { link.close(end); link = null } inv = null; showCode = false; lost = 0; netBar(); S = D = post = talk = null; saying = null; mine2 = ''; typing = false; for (const k in drafts) delete drafts[k]; awake(false) }
let before = 0 // how far an all-day game had got when this phone last saw it
let brandNew = false // a game this phone has just made starts out the way its owner had the news desk last time
const habits = () => { if (!brandNew || !S || S.phase !== 'lobby' || !link || !you || you !== S.host) return; brandNew = false; if (store.get('desk') === false && S.opts.desk !== false) go({ t: 'opts', o: { desk: false } }) }
function goOnline(code, made) { quit(); brandNew = !!made; { const l = store.get('last'); before = l && l.code === code && l.day || 0 } page('Joining ' + code, '<p class="muted">Finding the table\u2026</p>', 'home', 'city'); screen = 'wait'; const l = link = online(SERVER, code, name, on); setTimeout(() => { if (link === l && screen === 'wait' && !S) page('Joining ' + code, made ? `<p class="near">No answer from the game server. Still trying.</p><p class="near muted">All in the same room? The phones can do without it.</p>${btn('direct-now', 'Connect directly')}` : `<p class="near">Still trying. This phone may have no internet.</p><p class="near muted">In the same room? The host can tap <b>No internet?</b> under the code. Then scan it again.</p>${btn('lan-join', 'Scan again')}`, 'home', 'city') }, 7000) }
async function startOnline(b) {
  const was = b.innerHTML; b.disabled = true; relabel(b, 'Setting up')
  try { goOnline(await newOnline(SERVER), true) } catch (e) { b.disabled = false; b.innerHTML = was; tell(navigator.onLine === false ? 'You\u2019re offline. Same room and computer games still work.' : e.message.length < 60 && / /.test(e.message) && !/fetch|load/i.test(e.message) ? e.message : 'Couldn\u2019t reach the game server. Check your internet and try again.') }
}
function startLocal(kind, saved) { quit(); brandNew = !saved; screen = 'wait'; link = local(kind, name, on, saved); if (kind === 'solo' && !saved) setTimeout(() => { for (let i = 0; i < 3; i++) link.send({ t: 'a', a: { t: 'bot' } }) }, 0) }
let lock
async function awake(v) { try { if (v && !lock && navigator.wakeLock && document.visibilityState === 'visible') { lock = await navigator.wakeLock.request('screen'); lock.addEventListener('release', () => (lock = null)) } else if (!v && lock) { lock.release(); lock = null } } catch {} }
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && link) awake(true) })
const go = a => { if (pend && a.t !== 'bid' && a.t !== 'collect') return; if (link && link.send({ t: 'a', a })) { pend = true; setTimeout(() => (pend = false), 1500); return true } tell('Not connected right now. Hang on a second.') }

// ---------- playing out what just happened ----------
function arrive(s) {
  awake(true)
  const held = screen === 'lan' || screen === 'scan'
  if (s.phase === 'lobby') { queue = []; acting = false; D = s; picks = null; if (held) codeNews(); else if (showCode) { showCode = false; link.kind === 'lan' ? lanAdd() : codePage() } else lobby(); return }
  if (s.phase === 'play' && link.kind === 'lan' && (held || showCode)) { queue = []; D = clone(s); if (held) codeNews(); else { showCode = false; lanAdd() } return } // a phone is coming back in, and the game going on meanwhile mustn't take the code away
  if (screen !== 'game') { setTimeout(missed, 1200); const l = before; before = 0; queue = []; if (held) stopNear(); D = clone(s); openGame(); if (s.phase === 'play' && you && (s.opts.teams || s.opts.dealt || s.opts.goals) && me() && !me().out && store.get('intro') !== s.began) { store.set('intro', s.began); open({ k: 'intro' }) } else if (l && s.opts.day && s.phase === 'play' && s.seq - l > 1) open({ k: 'log' }); else if (seats && s.phase === 'play' && s.players.some(p => !p.out && (p.bot || p.away))) open({ k: 'seats' }); else if (s.opts.day && s.phase === 'play' && link.kind === 'online' && notify.can && !notify.on && !notify.blocked && !store.get('asked')) open({ k: 'bell' }); return }
  queue.push(s); if (!busy) run()
}
async function run() {
  busy = true
  while (queue.length && screen === 'game') {
    const s = queue.shift(), quick = queue.length > 2 || document.visibilityState !== 'visible' || s.seq !== D.seq + 1
    if (!quick) { acting = s.ev.some(e => !['bid', 'offer', 'nope', 'void', 'build', 'mort', 'auction'].includes(e.t)); for (const e of s.ev) { await step(e, s); if (screen !== 'game' || queue.length > 3) break } }
    if (screen !== 'game') break
    acting = false; D = clone(s); offers(); if (world) world.sync(D); render(); aimCam()
  }
  busy = false; missed(); if (screen !== 'game') acting = false
}
function aimCam() {
  if (!world || screen !== 'game' || !D) return; const c = G.cur(D), buy = D.phase === 'play' && D.step === 'buy' && !D.dues.length && !D.auction, i = peek ?? (D.auction ? D.auction.i : buy ? c.pos : -1)
  if (aim) { const T = G.targets(D, you, aim.c), some = aim.c === 'wreck' ? T : aim.c === 'bulb' ? G.owns.filter(i => B[i].k === 'lot' && T.includes(B[i].g)) : []; world.hot(aim.c === 'bulb' && aim.g !== undefined ? G.owns.filter(i => B[i].k === 'lot' && B[i].g === aim.g) : aim.i ?? -1, some) } else world.hot(i); if (D.phase === 'play') world.look(follow && buy && c.id === you ? c.pos : null)
}
const say = (h, lead) => { note = h; const el = $('#msg'); if (el) { put(el, `<span>${h}</span>`); el.className = lead ? 'lead' : '' } }
function delta(id, n) { const el = $(`[data-p="${id}"]`); if (!el) return; const d = document.createElement('span'); d.className = 'dl' + (n < 0 ? ' neg' : ''); d.textContent = (n < 0 ? '\u2212' : '+') + m$(Math.abs(n)); el.append(d); setTimeout(() => d.remove(), 1700) }
const fx = (cls, html, ms, style = '') => { const box = $('#fx'); if (!box) return; const d = document.createElement('div'); d.className = cls; d.style.cssText = style; d.innerHTML = html; box.append(d); setTimeout(() => d.remove(), ms) }
const paper = (e, till) => { // the front page
  const who = e.who && G.P(D, e.who), by = e.ed && (e.ed === you ? 'Your headline' : `Picked by ${esc(G.P(D, e.ed).name)}`)
  const at = e.i ?? (e.g !== undefined ? first(e.g) + 1 : undefined), t = G.title(e) // what it is stands on it in the biggest letters (the owner, about the land rush: "needs to be super obvious what's happening")
  return `<div${e.g !== undefined ? ` style="${xy(first(e.g))}"` : ''}><h4${t ? ' class="late"' : ''}>Late news</h4>${t ? `<h5>${t}</h5>` : ''}<div class="bdy">${at !== undefined ? `<i style="background-image:url(${badge(at, 160)})"></i>` : ink(e.k) || (who ? img(who) : '')}<p>${esc(G.headline(D, e))}</p></div>${by || till ? `<small>${till ? `<span>${till}</span>` : ''}${by || ''}</small>` : ''}</div>`
}
async function step(e, s) {
  const p = e.who && G.P(D, e.who), w = world, mine = e.who === you, near = x => mine && follow && w && w.look(x) // everyone else's moves play out on the board while the view stays put
  if (e.t === 'turn') {
    D.turn = s.players.findIndex(q => q.id === e.who); D.step = 'roll'; D.dice = null; D.round = s.round; w && (w.clearDice(), w.look(null), w.hot(-1), w.turn(D)); note = ''; render()
    if (mine) { w && w.fresh(); unpeek(); play('turn'); buzz(30); fx('ban big', '<span>Your turn</span>', 1250); await wait(420) } else { say(`${verb(p, '', 'is up.')}`); await wait(300) }
  } else if (e.t === 'roll') {
    say(e.who === you ? 'You roll\u2026' : `${verb(p, '', 'rolls\u2026')}`); if (w && mine && follow) w.plaza(); play('dice', w && w.roll(e.d, !mine), !mine); render(); await wait(1150)
    const two = e.d[0] === e.d[1], sum = e.d.reduce((a, b) => a + b), at = w ? w.sum() : [innerWidth / 2, innerHeight * .4]; fx(`sum big${mine ? '' : ' less'}`, `${sum}${two ? '<small>Double</small>' : e.d.length < 2 ? '<small>Fog, one die</small>' : ''}`, 700, `left:${at[0]}px;top:${at[1]}px`); buzz(two ? [12, 40, 12] : 12); say(`${verb(p, 'roll', 'rolls')} <b>${sum}</b>${two ? ', a double' : e.d.length < 2 ? ' in the fog' : ''}.`); await wait(500); w && w.clearDice(true)
  } else if (e.t === 'move') {
    const n = Math.abs(e.n), fly = e.jump || n > 12; if (e.card && p.held) { p.held = 0; if (w) w.free(e.who) } if (w) { mine && follow && w.follow(e.who); w.walk(e.who, e.from, e.n, e.jump, 128, k => play('step', k)) } if (fly) play('fly'); await wait(fly ? 1500 : n * 128 + 80); p.pos = e.to; buzz(8); await wait(260)
  } else if (e.t === 'card') {
    play('card'); const amt = e.cash ? `<span class="big ${e.cash > 0 ? 'up' : 'dn'}">${e.cash > 0 ? '+' : '\u2212'}${m$(Math.abs(e.cash))}</span>` : ''
    say(`${verb(p, 'get', 'gets')} a postcard.`); fx('mail', `<div><em>${p.id === you ? 'To you' : 'To ' + esc(p.name)}</em><svg class="mark" viewBox="0 0 70 34" style="fill:none" stroke="currentColor" stroke-width="2"><circle cx="17" cy="17" r="14"/><circle cx="17" cy="17" r="9"/><path d="M33 8q6-4 12 0t12 0 12 0M33 16q6-4 12 0t12 0 12 0M33 24q6-4 12 0t12 0 12 0"/></svg><span class="stamp" style="background-image:url(${badge(G.owns[(s.seq * 5 + e.x.length) % G.owns.length], 160)})"></span><p>${esc(e.x)}</p>${amt}</div>`, 2500); await wait(2450)
  } else if (e.t === 'news') {
    play('card'); buzz([15, 30, 15])
    D.news = s.news; if (e.k === 'storm') { D.lots = { ...D.lots }; for (const i in D.lots) if (B[i].k === 'lot' && B[i].g === e.g) D.lots[i] = s.lots[i] } for (const id of e.out || []) { G.P(D, id).held = 0; if (w) w.free(id) } w && w.news(D, e); drawNews()
    D.desk = s.desk; say(e.by ? `${verb(G.P(D, e.by), 'land', 'lands')} on late news.` : `Round ${s.round}, and a new edition.`); fx('mail paper', paper(e), 3500); await wait(3450)
  } else if (e.t === 'got') { // a postcard brought a card. Only whoever found it sees which
    D.hand = s.hand; D.cards = s.cards; play('card')
    if (mine && e.c) { buzz([12, 40, 12]); say(e.full ? 'Your hand is full, so it blows away.' : 'It\u2019s in your hand, beside your money.'); fx(`play got${e.full ? ' full' : ''}`, `<div class="vs">${e.full ? 'Your hand is full' : 'You find a card'}</div><div class="two">${ticket(e.c, cardW())}</div>`, 2700, '--ms:2.7s'); if (!e.full) cash(); await wait(2600) }
    else { const r = $(`[data-p="${e.who}"]`), q = r && r.getBoundingClientRect(); say(e.full ? `${verb(p, '', 'finds')} a card, but their hand is full.` : `${verb(p, '', 'finds')} a card.`); if (q) fx('flew', back(62), 1600, wide() ? `left:${q.left - 44}px;top:${Math.max(8, q.top - 20)}px` : `left:${q.left + q.width / 2}px;top:${q.bottom + 8}px`); await wait(1500); cash() }
  } else if (e.t === 'goal') { // somebody did what they were secretly after
    const k = G.goalOf(e.k); D.goals = s.goals; if (mine) D.goal = s.goal; play('sold'); buzz([20, 40, 20]); say(`${verb(p, 'reveal', 'reveals')} a secret goal: <b>${k.t}</b>.`); fx('play', `<div class="vs">${img(p)}<span>${nm(p)}</span></div><div class="two">${goalCard({ k: e.k, r: s.round }, 'big2')}</div>`, 3400, '--ms:3.4s'); drawNews(); await wait(3300)
  } else if (e.t === 'dealt') { D.lots = s.lots; for (const p of D.players) p.cash = G.P(s, p.id).cash; if (w) w.sync(D); say('Everybody is dealt three cities.'); play('card'); cash(); await wait(1500)
  } else if (e.t === 'arm') { await played(e, s, p)
  } else if (e.t === 'wreck') {
    D.lots = { ...D.lots, [e.i]: s.lots[e.i] }; play('tow'); buzz([40, 30, 60]); w && w.raise(e.i, D, false); w && w.dust && w.dust(e.i); say(`<b>${B[e.i].n}</b> loses a level.`); await wait(900)
  } else if (e.t === 'pay') {
    if (e.from) { G.P(D, e.from).cash -= e.n; delta(e.from, -e.n) } if (e.to) { G.P(D, e.to).cash += e.n; delta(e.to, e.n) } w && w.pay(e.from, e.to, e.n)
    if (e.from === you) { play('lose'); buzz(25) } else play(e.to === you ? 'get' : 'coin')
    say(e.from && e.to ? `${verb(G.P(D, e.from), 'pay', 'pays')} ${e.to === you ? 'you' : esc(G.P(D, e.to).name)} <b>${m$(e.n)}</b> for ${esc(e.why)}.` : e.from ? `${verb(G.P(D, e.from), 'pay', 'pays')} <b>${m$(e.n)}</b> for ${esc(e.why)}.` : `${verb(G.P(D, e.to), 'collect', 'collects')} <b>${m$(e.n)}</b>${e.why === 'payday' ? e.n > G.PAYDAY ? ' on payday, double for being last' : ' on payday' : e.why === 'the pot' ? ' of fines on Layover' : /^(a )?full set/.test(e.why) ? ` for ${e.why}` : ''}.`)
    cash(); await wait(620)
  } else if (e.t === 'tow') {
    play('tow'); buzz([30, 40, 30]); say(`${verb(p, 'get', 'gets')} held at customs.`); if (w) { mine && follow && w.follow(e.who); w.walk(e.who, p.pos, (G.CUSTOMS - p.pos + G.N) % G.N || 1, true) } await wait(1450); p.pos = G.CUSTOMS; p.held = 1; w && w.held(e.who); play('sold'); cash(); await wait(480)
  } else if (e.t === 'claim') { const o = G.P(D, e.to); if (e.q) D.dim = false; say(e.q ? e.who === you ? `You land on <b>${esc(o.name)}</b>\u2019s ${B[e.i].n}, and nobody tells them.` : `<b>${esc(p.name)}</b> lands in ${B[e.i].n}.` : e.who === you ? `You land on <b>${esc(o.name)}</b>\u2019s ${B[e.i].n}.` : e.to === you ? `<b>${esc(p.name)}</b> lands on your ${B[e.i].n}.` : `<b>${esc(p.name)}</b> lands on ${esc(o.name)}\u2019s ${B[e.i].n}.`) }
  else if (e.t === 'slip') { const o = G.P(D, e.to); play(e.who === you ? 'get' : e.to === you ? 'lose' : 'step'); if (e.to === you) { fx('ban big', `<span>Missed ${m$(e.n)}</span>`, 1250); buzz([20, 50, 20]) } else if (e.who === you) fx('ban big', '<span>Got away!</span>', 1250); say(e.who === you ? `You slip out of ${B[e.i].n}. <b>${esc(o.name)}</b> never noticed.` : e.to === you ? `<b>${esc(p.name)}</b> slips out of your ${B[e.i].n} without paying.` : `<b>${esc(p.name)}</b> slips out of ${esc(o.name)}\u2019s ${B[e.i].n} without paying.`); await wait(950) }
  else if (e.t === 'stay') { const o = G.P(D, e.to); play(e.who === you ? 'get' : e.to === you ? 'lose' : 'step'); if (e.who === you) { fx('ban big', '<span>Free stay!</span>', 1250); buzz([12, 30, 12]) } D.stays = s.stays; say(`${e.who === you ? 'You stay' : `<b>${esc(p.name)}</b> stays`} free in ${e.to === you ? 'your' : `${esc(o.name)}\u2019s`} ${B[e.i].n}${e.left ? `, ${times(e.left)} more after this` : ', and that was the last one'}.`); await wait(1300) }
  else if (e.t === 'desk') { D.desk = s.desk; if (e.who === you) { play('turn'); buzz([40, 60, 40]); fx('ban big', '<span>Your headline!</span>', 1250) } else play('card'); await wait(600) }
  else if (e.t === 'auction') { play('card'); if (e.rush) { // it can come up in the middle of anything, about a city nobody was looking at. So the city lights up, its name fills the screen, and only then does the bidding open
    D.auction = null; unpeek(); if (w) { w.beam(e.i); w.hot(e.i) } play('turn'); buzz([30, 60, 30, 60, 30]); say(`<b>${B[e.i].n}</b> goes to auction right now.`); fx('rush', `<i class="big">Land rush</i><b>${B[e.i].n}</b><span>goes to auction right now</span>`, 3100); await wait(3100) } }
  else if (e.t === 'bid') { play('bid'); buzz(6) }
  else if (e.t === 'sold') { play('sold'); D.auction = null; w && w.beam(null); say(e.who ? `Sold to ${e.who === you ? '<b>you</b>' : `<b>${esc(G.P(D, e.who).name)}</b>`} for <b>${m$(e.n)}</b>.` : `Nobody wants ${B[e.i].n} today.`); render(); await wait(e.who ? 420 : 1100) }
  else if (e.t === 'buy') { D.lots = { ...D.lots, [e.i]: s.lots[e.i] }; G.P(D, e.who).cash -= e.n; delta(e.who, -e.n); near(e.i); w && w.sold(e.i, D); play('buy'); buzz(18); say(`${verb(p, 'buy', 'buys')} <b>${B[e.i].n}</b> for ${m$(e.n)}.`); D.step = s.step === 'buy' ? 'manage' : s.step; render(); await wait(880) }
  else if (e.t === 'build') { const up = e.l > ((D.lots[e.i] || {}).l || 0); D.lots = { ...D.lots, [e.i]: s.lots[e.i] }; w && w.raise(e.i, D, up); play(up ? 'build' : 'step'); buzz(10); say(up ? `${verb(p, 'build', 'builds')} a <b>${G.LEVELS[e.l].toLowerCase()}</b> in ${B[e.i].n}.` : `${verb(p, 'sell', 'sells')} a step in ${B[e.i].n}.`); await wait(e.who === you ? 60 : 420) }
  else if (e.t === 'mort') { play('step'); say(`${verb(p, s.lots[e.i].m ? 'mortgage' : 'pay off', s.lots[e.i].m ? 'mortgages' : 'pays off')} <b>${B[e.i].n}</b>.`) }
  else if (e.t === 'deal') { play('deal'); buzz(20); const o = G.P(D, e.to), t = `${o.id === you ? 'You' : o.name} and ${p.id === you ? 'you' : p.name} made a trade.`; say(esc(t)); tell(t); await wait(700) }
  else if (e.t === 'set') { if (e.who === you) { fx('ban big', '<span>Full set!</span>', 1250); buzz([12, 30, 18]) } play('get'); say(`${verb(p, 'have', 'has')} all of <b>${G.GROUPS[e.g]}</b>${e.m ? '' : ' and can build there now'}.`); await wait(1250) }
  else if (e.t === 'nope') { if (e.to === you) tell(`${p.name} turned down your offer.`) }
  else if (e.t === 'void') { const f = G.P(D, e.from), o = G.P(D, e.to), late = e.back === 'late'; if (e.to === you) tell(late ? `${f.name}\u2019s offer ran out.` : e.back ? `${f.name} took the offer back.` : `${f.name}\u2019s offer is off. Something in it belongs to somebody else now.`); else if (e.from === you && late) tell(`Your offer to ${o.name} ran out. There was no answer for two rounds.`); else if (e.from === you && !e.back) tell(`Your offer to ${o.name} is off. Something in it belongs to somebody else now.`) }
  else if (e.t === 'offer') { if (e.who === you) tell(`Offer sent to ${G.P(D, e.to).name}.`); else if (e.to !== you) say(`${verb(p, '', 'makes')} ${esc(G.P(D, e.to).name)} an offer.`) }
  else if (e.t === 'out') { play('out'); buzz([40, 60, 80]); say(`${verb(p, 'are', 'is')} out of money and out of the game.`); await wait(1650); if (e.who === you && s.desk) { play('turn'); fx('ban big', '<span>You run the news</span>', 1900); await wait(1500) } }
  else if (e.t === 'climb') { fx('ban big', `<span>Rents \u00d7${1 + e.n / 100}</span>`, 1250); say(`Everyone\u2019s rents are now <b>\u00d7${1 + e.n / 100}</b>.`); play('tow'); await wait(1800); if (e.stop) { fx('ban big', '<span>No more paydays</span>', 2300); say('It\u2019s been a long game, so there are <b>no more paydays</b> from here on.'); play('tow'); await wait(2400) } }
  else if (e.t === 'notice') { const n = (s.notices || []).find(n => n.who === e.who && n.x === e.x); D.notices = s.notices; p.cash -= e.n; delta(e.who, -e.n); cash(); say(`${verb(p, 'pay', 'pays')} <b>${m$(e.n)}</b> for a public notice.`); if (n && !sheet) { printed(n); drawNews(); await wait(G.reading(n.x) - 50) } } // with something else open it waits until that's closed
  else if (e.t === 'over') play('win')
}
// A card somebody plays: it flies in from their side, with who it's for above it and what it does below. A card that stops it, or sends it back, lands on top a moment later
const cardW = () => Math.round(Math.min(196, innerWidth * .5, (innerHeight - (wide() ? 150 : 390)) / 1.4))
async function played(e, s, p) {
  const c = G.arm(e.c), o = e.to && G.P(D, e.to), hit = e.shield === 'letter' ? p : o, H = o && (o.id === you ? 'you' : esc(o.name)), W = hit && (hit.id === you ? 'You' : esc(hit.name)), s1 = W === 'You' ? 'lose' : 'loses', at = e.i !== undefined ? B[e.i].n : '', w = world, k = cardW()
  const does = e.miss ? 'But there\u2019s nothing to hit.' : e.c === 'wreck' ? `<b>${at}</b> loses a level. ${W} ${W === 'You' ? 'get' : 'gets'} half the cost back.` : e.c === 'bulb' ? `The lights go out in <b>${G.GROUPS[e.g]}</b>. No rent there for a round.` : e.c === 'train' ? `${W} ${W === 'You' ? 'end' : 'ends'} up at <b>${at}</b>.` : e.c === 'case' ? `Straight to <b>${at}</b>.` : 'The next landlord gets no alert.'
  const text = e.shield === 'umbrella' ? `${W} ${W === 'You' ? 'are' : 'is'} insured. <b>Nothing happens.</b>` : e.shield ? `${o.id === you ? 'You send' : `${esc(o.name)} sends`} it straight back. ${does}` : does
  D.hand = s.hand; D.cards = s.cards; D.safe = s.safe; D.used = s.used; if (e.c === 'shades') D.dim = s.dim; if (sheet && sheet.k === 'hand') shut(); play('fly'); cash(); if (o && o.id === you) buzz([40, 60, 40])
  say(o ? `${verb(p, 'play', 'plays')} <b>${c.t}</b> on ${H}.` : `${verb(p, 'play', 'plays')} <b>${c.t}</b>.`)
  fx('play', `<div class="vs">${img(p)}<span>${nm(p)}</span>${o ? `${icon('next')}${img(o)}<span>${nm(o)}</span>` : ''}</div><div class="two${e.shield ? ' hitby' : ''}">${ticket(e.c, k)}${e.shield ? ticket(e.shield, Math.round(k * .82), 'over2') : ''}</div><p class="out2"${e.shield ? ' style="--at:1.6s"' : ''}>${text}</p>`, 3800, '--ms:3.8s')
  if (e.i !== undefined && w && !e.miss && e.shield !== 'umbrella') w.hot(e.i); await wait(e.shield ? 1300 : 420); play(e.shield ? 'sold' : e.c === 'wreck' ? 'bang' : 'card'); if (e.shield) buzz(30); await wait(e.shield ? 2350 : 3230); if (w) w.hot(-1)
  if (e.c === 'bulb' && !e.miss && e.shield !== 'umbrella') { D.news = s.news; play('tow'); if (w) w.news(D, { k: 'dark', g: e.g }); drawNews() }
}
// What somebody says: a face stands there as itself, a sentence is a small departures board hanging from their card (yours stands on your panel), and its flaps turn until the words are there. (The owner: "I don't like the plain white speech bubbles, make them thematic too")
const FLAPS = 'ABCDEFGHIKLMNOPRSTUWY'; let signs = 0
function said(m) {
  const el = $(`[data-p="${m.who}"]`), t = SAYS[m.n]; if (!el || !t) return; play('say'); el.querySelector('.bub')?.remove()
  const face = m.n >= FACES, b = document.createElement('span'); b.className = face ? 'bub face' : 'bub'; b.setAttribute('role', 'img'); b.setAttribute('aria-label', t)
  b.innerHTML = face ? `<img alt="" src="${picture(FACE, m.n - FACES)}">` : `<i class="p"><img alt="" src="${picture(LINE, m.n)}"></i>${[...t.toUpperCase()].map(c => `<i><b>${c === ' ' ? '' : c}</b></i>`).join('')}`
  b.style.zIndex = 7 + signs++ % 6; el.append(b); setTimeout(() => b.remove(), face ? 2600 : 3300)
  const at = q => q.getBoundingClientRect(), r = at(b), dx = r.left < 8 ? 8 - r.left : Math.min(0, innerWidth - 8 - r.right); if (dx) b.style.setProperty('--dx', dx + 'px') // never over the edge of the screen
  for (let d = 0; d < 4; d++) { b.style.setProperty('--d', d * 36 + 'px'); const q = b.at = at(b); if (![...document.querySelectorAll('.bub')].some(({ at: x }) => x !== q && q.left < x.right + 4 && q.right > x.left - 4 && q.top < x.bottom + 3 && q.bottom > x.top - 3)) break } // two next to each other hang at different heights
  b.classList.add('on'); if (face || matchMedia('(prefers-reduced-motion:reduce)').matches) return
  flutter([...b.querySelectorAll('i b')], k => 3 + (k * .6 | 0))
}

// ---------- waiting room ----------
const kindName = () => link.kind === 'online' ? 'Online game' : link.kind === 'solo' ? 'Against the computer' : 'Wi\u2011Fi game'
// The pieces, on shelves: thirty-six in one grid is a lot to scroll through. On a phone held upright the chessmen come four to a row: king, queen, rook and bishop of each side, and between them the knights and pawns
const RACKS = [['Music', [20, 17, 18, 19, 6, 5]], ['Chess', [8, 9, 10, 11, 12, 13, 34, 35, 30, 31, 32, 33]], ['Vehicles', [16, 0, 2, 1, 15]], ['Fruit', [21, 23, 26, 27, 29, 22, 25, 24, 28]], ['Classic', [3, 4, 7, 14]]]
let rack = null // the shelf you're looking at, or null: the one your own piece is on
const picker = (act, tk, c, used = [], big = false) => { const k = rack ?? Math.max(0, RACKS.findIndex(r => r[1].includes(tk))), L = RACKS[k][1], wide = innerWidth > innerHeight, n = !big || wide ? 6 : L.length > 9 ? 4 : L.length > 4 ? 3 : 2
  const rows = wide ? 2 : 3, room = wide ? innerHeight - 246 : innerHeight * .88 - 318, tall = big ? Math.max(rows * 52, Math.min(rows * 130, room)) : 0, w = Math.min((Math.min(innerWidth, 540) * (wide ? .84 : 1) - 34) / n - 6, (tall / rows - 6) * .86) | 0
  return `<div class="seg racks" role="tablist">${RACKS.map(([t], i) => `<button role="tab" aria-selected="${i === k}" class="${i === k ? 'on' : ''}" data-a="rack" data-i="${i}">${t}</button>`).join('')}</div><div class="pieces"${big ? ` style="grid-template-columns:repeat(${n},${w}px);height:${tall | 0}px"` : ''}>${L.map(i => `<button data-a="${act}" data-t="${i}" class="${tk === i ? 'on' : ''}" style="--c:${COLORS[c]}" ${used.includes(i) && tk !== i ? 'disabled' : ''} aria-label="${TOKEN_NAMES[i]}"><img alt="" draggable="false" ${soon(i, c)}></button>`).join('')}</div>` }
const seg = (k, vals, cur, ro) => `<div class="seg${ro ? ' ro' : ''}" role="radiogroup">${vals.map(([v, t]) => `<button role="radio" aria-checked="${v === cur}" class="${v === cur ? 'on' : ''}" data-a="opt" data-k="${k}" data-v="${v}">${t}</button>`).join('')}</div>`
const PACES = [[false, 'In one go'], [true, 'All day']], TIMERS = [[0, 'Off'], [30, '30 s'], [60, '1 min'], [120, '2 min']]
const lengths = { 15: 'Short', 25: 'Medium', 40: 'Long', 0: 'Last one standing' }
const optLine = o => [lengths[o.rounds], `${m$(o.cash)} each`, o.day ? 'all day' : o.timer ? TIMERS.find(t => t[0] === o.timer)[1] + ' a turn' : '', o.auction || o.day ? '' : 'no auctions', o.ask || o.day ? '' : 'automatic rent', o.pot ? '' : 'no fines on Layover', o.desk !== false || o.day ? '' : 'no news desk', ...MODES.filter(m => o[m[0]]).map(m => m[1].toLowerCase())].filter(Boolean).join(', ')
const MODES = [ // still being tried out: off unless the host turns them on (the owner: "I want it to be in game options off by default", and "all game options to be in the tab, time, experimental, all of it")
  ['arms', 'Arsenal', 'Postcards bring cards to play on each other: attacks, insurance and shortcuts.', 'Postcards are just postcards.'],
  ['teams', 'Teams of two', 'Partners pay each other no rent, and win together. For four or six players.', 'Everybody for themselves.'],
  ['dealt', 'Dealt cities', 'Everybody starts with three random cities, so trading starts right away.', 'Everybody starts with money only.'],
  ['goals', 'Secret goals', 'Everybody gets a goal that only they can see. Reach it and the bank pays.', 'No goals but winning.']]
const teamTag = p => D && D.opts.teams && p.team !== undefined ? `<i class="tm t${p.team}">${G.TEAMS[p.team][0]}</i>` : ''
function lobby() {
  const boss = you === D.host, mine = me(), o = D.opts, was = screen, top = $('.lob') ? $('.lob').scrollTop : 0, down = $('#sh .in') ? $('#sh .in').scrollTop : 0, usedC = D.players.map(p => p.c), usedT = D.players.map(p => p.tk); if (was !== 'lobby') rack = null; screen = 'lobby'
  if (world) { world.pause(false); if (was !== 'lobby') { world.unparty(); world.clearDice(); world.hot(-1); world.mode('lobby') } world.sync(D, was !== 'lobby') }
  const n = D.players.length, free = 6 - n
  put(app, `<div class="page lobby"><div class="ltop"><div class="head"><button class="iconb" data-a="leave" aria-label="Leave">${icon('back')}</button><h2>${kindName()}</h2>${canFull() && !isFull() ? `<button class="iconb" data-a="full" aria-label="Full screen">${icon('full')}</button>` : ''}</div>
  ${link.kind === 'online' ? `<div class="codebox"><span class="big">${link.code}</span><span class="pair">${btn('scan-me', icon('scan'), 'blue sm sq', 'aria-label="Show a code to scan"')}${btn('share', icon('share') + 'Send link', 'blue sm')}</span></div>` : link.kind === 'lan' ? btn('lan-add', icon('scan') + 'Scan to join', 'teal', n > 5 ? 'disabled' : '') : ''}</div>
  <div class="panel lob"><div class="seats${o.teams ? ' tms' : ''}">${D.players.map((p, q) => `${o.teams && q % 2 === 0 ? `<div class="sidehd t${q >> 1}"><b>${G.TEAMS[q >> 1]}</b></div>` : ''}<div class="seat${o.teams ? ' t' + (q >> 1) : ''}" style="--c:${col(p)}">${img(p)}<span class="n">${esc(p.name)}<small>${p.away ? 'offline' : p.id === you ? 'you' : p.bot ? icon('bot') + 'computer' : p.id === D.host ? 'host' : 'ready'}${p.bot ? '' : winsOf(p)}</small></span>${boss && o.teams && n > 2 && (q + 2) % (n - n % 2) !== q ? `<button class="iconb flat" data-a="team" data-id="${p.id}" aria-label="Move ${esc(p.name)} to the next team">${icon('swap')}</button>` : ''}${boss && p.id !== you ? `<button class="iconb flat" data-a="kick" data-id="${p.id}" aria-label="Remove ${esc(p.name)}">${icon('close')}</button>` : ''}</div>`).join('')}${free && boss ? `<button class="seat empty" data-a="bot">${icon('bot')}Add a computer</button>` : ''}${free > (boss ? 1 : 0) && n % 2 === (boss ? 0 : 1) ? '<div class="seat empty">Open seat</div>' : ''}</div>
  <button class="optrow opts" data-a="options"><span>Game options<small>${optLine(o)}</small></span>${icon(boss ? 'pen' : 'next')}</button>
  ${mine ? `${picker('token', mine.tk, mine.c, usedT)}<div class="dots">${COLORS.map((c, i) => `<button data-a="color" data-c="${i}" class="${mine.c === i ? 'on' : ''}" ${usedC.includes(i) && mine.c !== i ? 'disabled' : ''} aria-label="${CNAMES[i]}"><i style="--c:${c}"></i></button>`).join('')}</div>` : ''}
  ${boss ? btn('start', n < 2 ? 'Waiting for friends' : o.teams && n !== 4 && n !== 6 ? 'Teams need four or six players' : 'Start the game', 'hot lg', n < 2 || o.teams && n !== 4 && n !== 6 ? 'disabled' : '') : seats ? '<p class="muted">This game is full.</p>' : `<p class="muted" style="text-align:center;padding:10px 0">${D.host ? esc(G.P(D, D.host).name) : 'Someone'} starts the game.</p>`}</div></div>`)
  const l = $('.lob'); if (l) l.scrollTop = top; if (sheet) { drawSheet(); const n = $('#sh .in'); if (n) n.scrollTop = down } netBar(); // the options stay where they were scrolled to
  measure(was !== 'lobby'); if (brandNew) setTimeout(habits)
}
const inviteUrl = () => SITE + '?g=' + link.code
async function share() {
  const u = inviteUrl(), text = `Play Dark City with me. The code is ${link.code}.`
  if (navigator.share) { try { await navigator.share({ title: 'Dark City', text, url: u }); return } catch (e) { if (e.name === 'AbortError') return } }
  await copy(text + ' ' + u); tell('Link copied. Paste it to your friends.')
}
async function copy(t) { try { await navigator.clipboard.writeText(t); return } catch {} const a = document.createElement('textarea'); a.value = t; document.body.append(a); a.select(); try { document.execCommand('copy') } catch {} a.remove() }

// ---------- same room ----------
// One phone shows a code and everybody else scans it. That's all there is to it: with internet it's an ordinary online game, without it the phones talk to each other directly (rtc.js).
// (The owner: "is there any other way we could do local multiplayer", "let's do the one scan. But I'm not sure it works. The scanning didn't work when we tested, but the network we tested on didn't have internet access")
const crew = () => store.get('crew', []) // everybody this phone has sat at a table with: [name, fingerprint, when]
const met = L => { const now = Date.now(), N = L.filter(x => x && /^[\w-]{43}$/.test(x[1]) && x[1] !== store.get('fp')).map(x => [String(x[0]).slice(0, 12), x[1], now]); if (N.length) store.set('crew', [...N, ...crew().filter(x => !N.some(y => y[1] === x[1]))].slice(0, 16)) }
setTimeout(() => R.who().then(x => { const c = x.kept ? x.fp : undefined; if (store.get('fp') === c) return; store.set('fp', c); if (c && link && link.kind !== 'solo') link.send({ t: 'me', c }) }).catch(() => {}), 1200)
let door = null, past = [], near = null, seenCam = false, showCode = false, pending = null, there = [], nextT // door: the code this phone has up, with the connections behind it. past: the codes before it, which somebody may just have scanned. near: this phone knocking on somebody else's
function lanPage() { screen = 'lanhome'; page('Same room', `<div class="deps">${dep(['lan-host', 'Host a game', 'scan', 'Host a game: show a code for the others to scan'], true)}${dep(['lan-join', 'Join a game', 'cam', 'Join a game: scan the code on the host\u2019s phone'])}</div><p class="muted" style="line-height:1.45">One phone hosts, and everyone else scans its code. No internet? It still works, over any Wi\u2011Fi or one phone\u2019s hotspot, if everyone has opened the game once before.</p>`, 'home', 'city') }
const fresh = to => { try { sessionStorage.setItem('cl.go', to) } catch {} location.reload() } // Chrome only looks which networks there are when a page makes its first connection. After a change of Wi-Fi, or a hotspot, the page has to start again
async function lanHost(b) {
  if (R.used) return fresh('lan-host'); if (b) { b.disabled = true; relabel(b, 'One moment') } const at = app._pg
  if (navigator.onLine !== false) try { const code = await newOnline(SERVER, 4000); if (app._pg !== at) return; goOnline(code, true); showCode = true; return } catch (e) { if (app._pg !== at) return; if (e.name === 'Error') { if (b) lanPage(); return tell(e.message) } } // the server did answer, so there is internet, but it won't have another game just now
  lanDirect()
}
function lanDirect() { if (R.used) return fresh('lan-direct'); startLocal('lan'); showCode = true }
function direct() { if (link) { link.send({ t: 'leave' }); store.set('last', undefined); quit(true) } lanDirect() } // some phone in the room has no internet, so not over the server after all
function lanOn(g) { startLocal('lan', g); showCode = g.S.players.filter(p => !p.bot && !p.out).length > 1 } // carrying on: everybody else has lost this phone, so the code comes first
function qr(t) { // capitals take less room in a code, so the front of a link goes in as capitals and the squares can be bigger
  const q = qrcode(0, 'L'), m = t.match(/^https:\/\/[a-z0-9.-]+\//); if (m) q.addData(m[0].toUpperCase(), 'Alphanumeric'); q.addData(m ? t.slice(m[0].length) : t, 'Byte'); q.make()
  const n = q.getModuleCount(); let d = ''; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (q.isDark(y, x)) d += `M${x} ${y}h1v1h-1z`; return `<div class="qr"><svg viewBox="-2 -2 ${n + 4} ${n + 4}" shape-rendering="crispEdges" role="img" aria-label="Code to scan"><path d="${d}"/></svg></div>`
}
let camAsk = 0
async function openCam() {
  if (cam) return cam; if (!navigator.mediaDevices) throw 0; const n = ++camAsk, s = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment', width: { ideal: 1920 }, height: { ideal: 1080 } }, audio: false })
  seenCam = true; if (n !== camAsk) { s.getTracks().forEach(t => t.stop()); throw 0 } return cam = s
}
function leaveCam() { camAsk++; if (cam) { cam.getTracks().forEach(t => t.stop()); cam = null } }
const allowed = async () => { if (!seenCam) try { await openCam() } catch {} leaveCam() } // once a page may use the camera, the browser tells it every address the phone has. Without that it may be the wrong one
const askCam = () => seenCam ? '' : ' Say yes if it asks for the camera. Without it, a phone may not find the others on the Wi\u2011Fi.'
function shutDoor() { clearTimeout(nextT); for (const d of [door, ...past]) if (d) d.end(); if (door && inv === door) inv = null; door = null; past = [] }
function stopNear() { leaveCam(); shutDoor(); const n = near; near = null; if (n && n.r) n.r.end(); inv = null }

// ---- the phone that hosts
async function newCode(room) {
  const d = await R.invite(crew().map(x => x[1]), w => ring(w, d), x => took(x, room)); d.at = Date.now(); d.phone = await R.phone(); return d
}
async function lanAdd() {
  const room = link; sheet = null; screen = 'lan'; if (door && Date.now() - door.at < 9e5) { leaveCam(); return codePage() } shutDoor()
  page('Scan to join', `<p class="muted" style="line-height:1.45">Getting a code\u2026${askCam()}</p>`, 'lan-back'); const pg = app._pg; await allowed(); let d
  try { d = await newCode(room) } catch (e) { console.warn(e); if (app._pg === pg) { A['lan-back'](); tell('This browser can\u2019t connect phones directly.') } return }
  if (app._pg !== pg || link !== room || !room) return d.end(); door = inv = d; codePage()
}
const strangers = () => [door, ...past].reduce((n, d) => n + (d ? d.waiting() : 0), 0) // new phones that are waiting to be scanned back
function ring(w, d) { // somebody has scanned the code
  if (!d) return; d.knocked = Date.now(); codeSay(); setTimeout(codeSay, 3000); if (w === 'stranger' && strangers() && screen === 'lan' && $('#near')) { buzz(20); setTimeout(() => { if (strangers() && screen === 'lan' && $('#near')) lanScan() }, 900) }
}
function took(x, room) { // somebody is in. The next one gets a new code, but whoever has scanned this one at the same moment still gets in with it
  if (link !== room) return x.end(); R.attach(room, x); store.set('near', Date.now()); clearTimeout(nextT); nextT = setTimeout(async () => {
    const up = () => link === room && door && (screen === 'lan' || screen === 'scan'); if (!up()) return; if (!waited()) { leaveCam(); return A['lan-back']() }
    const old = door, d = await newCode(room).catch(() => null); if (!d) return; if (!up() || door !== old) return d.end(); past.push(old); setTimeout(() => { old.end(); past = past.filter(x => x !== old) }, 45000); door = inv = d
    if (!strangers()) { leaveCam(); codePage() } else if (screen === 'lan') lanScan(); else { const n = $('.near'); if (n) n.textContent = 'And the next one.' }
  }, 500)
}
const hereNow = () => D ? D.players.filter(p => !p.bot && !p.away) : []
const waited = () => S && (S.phase === 'lobby' ? S.players.length < 6 : S.phase === 'play' && S.players.some(p => p.id !== you && !p.bot && !p.out && p.away)) // is there anybody still to come?
const crewRow = () => { const L = hereNow(), on = D && D.phase === 'play'; return (L.length > 1 ? `<div class="increw">${L.map(p => `<span>${img(p)}${p.id === you ? 'You' : esc(p.name)}</span>`).join('')}</div>` : '') + (L.length > 1 || on ? btn('lan-back', on ? 'Back to the game' : 'Done', 'hot lg') : '') }
function codePage() { // the code on the hosting phone, whichever kind of game it is
  const net = link.kind === 'online'; sheet = null; screen = 'lan'; there = hereNow().map(p => p.id)
  page(D && D.phase === 'play' ? 'Scan to come back' : 'Scan to join', `${qr(net ? inviteUrl() : door.code)}<p id="near" class="near" aria-live="polite"></p><div id="crew" class="stack">${crewRow()}</div><div class="row">${net ? btn('share', 'Send the link', 'sm') + (you === D.host && D.phase === 'lobby' ? btn('direct', 'No internet?', 'sm') : '') : btn('lan-scan', 'Scan a new phone', 'sm') + btn('stuck', 'Not working?', 'sm')}</div>`, 'lan-back', 'codepg'); codeSay()
}
const gated = p => p.android >= 17 && ['Chrome', 'Edge', 'Brave'].includes(p.app) && !store.get('near') // Android 17 keeps these off the Wi-Fi until they're allowed on it, and doesn't say so. Once this phone has been in a direct game it has been allowed
function codeSay() {
  const el = $('#near'), d = door; if (!el || screen !== 'lan') return; if (link && link.kind === 'online') { el.innerHTML = `Any phone\u2019s camera can read it. Or type <b class="big">${link.code}</b>`; return } if (!d) return
  const p = d.phone, S2 = strangers(), hot = Date.now() - (d.knocked || 0) < 2900, warn = !S2 && !hot && (p.mobile || gated(p)); el.classList.toggle('warn', !!warn)
  el.innerHTML = S2 ? 'That phone is new here. Scan the code on it.' : hot ? 'Somebody\u2019s there. Letting them in\u2026' : p.mobile ? 'This phone is on mobile data, so the others can\u2019t find it on the Wi\u2011Fi. Turn mobile data off, unless this phone is sharing its hotspot.' : warn ? 'Android may keep this phone hidden from the others. If nobody gets in, tap <b>Not working?</b>' : 'On their phone: <b>Same room</b>, then <b>Join a game</b>.'
}
function codeNews() { // somebody came in or left while the code is up
  const L = hereNow(); for (const p of L) if (p.id !== you && !there.includes(p.id)) { tell(D.phase === 'lobby' ? `${p.name} is in.` : `${p.name} is back.`); play('deal'); buzz(20) } there = L.map(p => p.id); put($('#crew'), crewRow())
}
let nagged = 0; const nag = x => { if (Date.now() - nagged > 3500) { nagged = Date.now(); tell(x) } return false }
const lanScan = () => { // a phone this one hasn't met is scanned back. The camera stays on for as long as there are more of them
  const done = new Set(); scan('Scan their phone', 'You two haven\u2019t played together before, so this phone scans theirs back, once.', 'lan-add', '', async t => {
    const p = R.read(t); if (!door || done.has(p.u)) return false; if (p.k !== 'a') return p.k === 'o' ? nag('That phone is hosting too. One of you taps Join a game.') : false
    done.add(p.u); buzz(20); const d = [door, ...past].find(x => !p.to || x.me.u === p.to), x = d && await d.answer(p); if (!x) { leaveCam(); codePage(); tell('That was for an older code. Let them scan this one.'); return true }
    door.them = p; const n = $('.near'), room = link; if (n) n.textContent = 'Connecting\u2026'; setTimeout(() => { if (x.ch.readyState === 'open' || link !== room || !door || screen !== 'scan') return; leaveCam(); screen = 'lan'; stuck() }, 9000); return false
  })
}

// ---- the phones that join
const lanJoin = () => { if (link && !S) quit(); if (R.used) return fresh('lan-join'); scan('Join a game', 'Point it at the code on the phone that\u2019s hosting.', 'lan', btn('join', 'Type the four letters instead'), async t => { const o = R.read(t); if (o.k === 'a') return nag('That\u2019s not the host\u2019s code.'); buzz(20); leaveCam(); if (o.k === 'g') goOnline(o.code); else knock(o); return true }) }
async function knock(o) { // this phone has read the host's code
  stopNear(); const my = near = { o }, live = () => near === my; let soon2 = 5500; R.phone().then(p => { if (p.mobile) soon2 = 2500 }) // on mobile data it's as good as certain that nothing will come back
  const made = async names => { const r = my.r = inv = await R.knock(o, names); r.ch.then(ch => { if (!live() || my.r !== r) return; near = null; store.set('near', Date.now()); quit(); play('deal'); screen = 'wait'; page('Joining\u2026', '<p class="near">Finding your seat\u2026</p>', 'home', 'city'); link = guest(ch, name, on) }); return r }
  const draw = { wait: () => page('Connecting\u2026', `<p class="near">Keep both phones on.${askCam()}</p>`, 'lan'), code: () => page('Show them this', `${qr(my.r.code)}<p class="near">You two haven\u2019t played together before, so the host scans you back, once.</p><div class="row">${btn('stuck', 'Not working?', 'sm')}</div>`, 'lan', 'codepg'), stuck }
  const show = x => { my.shown = x; if (screen === 'lan') draw[x]() }; my.back = () => my.shown === 'code' ? show('code') : A.lan()
  screen = 'lan'; awake(true); show('wait'); await allowed(); if (!live()) return; let r, t0 = Date.now()
  try { r = await made(crew().some(x => x[1] === o.fp)) } catch (e) { console.warn(e); if (live()) { stopNear(); lanPage(); tell('That didn\u2019t work. Scan the code again.') } return }
  while (live()) { // it goes on trying whatever the screen says, so once the Wi-Fi is put right it carries on by itself
    const { back } = await r.heard(), t = Date.now() - t0; if (!live()) return
    if (my.moved && !back || r.one && back && t > 4000) { const one = r.one && !back; my.moved = false; r.end(); r = await made(one).catch(() => r); t0 = Date.now(); continue } // the phone has changed networks, or the host does answer but doesn't know this phone after all
    const want = back || t < soon2 ? r.one ? 'wait' : 'code' : 'stuck'; if (want !== my.shown) show(want); await wait(400)
  }
}
// Back from the phone's settings, or onto another network: the addresses in the code may be wrong now, so it's made again as long as nobody has used it
function moved() { if (near) near.moved = true; else if (door && screen === 'lan' && $('#near') && !door.knocked) anew() }
function anew() { if (link.room.io.conns().length < 2) { quit(); fresh('lan-more') } else { shutDoor(); lanAdd() } } // a hotspot that has just been turned on is only seen by a page that starts again, and that's no loss while nobody else is on the line: the game is kept
{ let hid = 0; document.addEventListener('visibilitychange', () => { if (document.visibilityState !== 'visible') hid = Date.now(); else if (hid && Date.now() - hid > 4000) moved() }); const c = navigator.connection; let was = c && c.type; if (c && c.addEventListener) c.addEventListener('change', () => { if (c.type !== was) { was = c.type; moved() } }) }

// ---- the camera, on either side
let eye = (() => { try { return 'BarcodeDetector' in window ? new BarcodeDetector({ formats: ['qr_code'] }) : null } catch { return null } })() // the phone's own reader, where the browser has one
async function scan(title, hint, back, also, got) {
  sheet = null; screen = 'scan'; page(title, `<div class="cam"><video playsinline muted autoplay></video></div><p class="near">${hint}</p>`, back, 'codepg'); awake(true); scan.got = got; const v = $('video')
  try { v.srcObject = await openCam(); await v.play(); const t = cam.getVideoTracks()[0], c = t.getCapabilities ? t.getCapabilities() : {}; if (c.focusMode && c.focusMode.includes('continuous')) t.applyConstraints({ advanced: [{ focusMode: 'continuous' }] }).catch(() => {}) } catch { if (v.isConnected && screen === 'scan') { $('.cam').outerHTML = `<p class="near">The camera is blocked. Allow it for ${standalone() ? 'Dark City' : 'this page'} in your phone\u2019s settings, then try again.</p>${also}`; $('.near:last-child')?.remove() } return }
  const c = document.createElement('canvas'), x = c.getContext('2d', { willReadFrequently: true }), found = async t => t && R.read(t) && await got(t); let k = 0, blind = 0
  while (v.isConnected && screen === 'scan') {
    if (v.videoWidth) {
      if (eye) { let L = []; try { L = await Promise.race([eye.detect(v), wait(1500).then(() => { throw 0 })]) } catch { if (++blind > 2) eye = null } for (const b of L) if (await found(b.rawValue)) return } // it isn't on every phone, and now and then it only says it is
      const m = Math.min(v.videoWidth, v.videoHeight), big = m > 900 // the whole picture at half its size, which also takes the grain out of it. Then a closer look at the middle, because a code across the table is only a small part of the picture
      for (const [part, z] of [[1, big ? .5 : 1], k++ % 2 ? [.4, 1] : [.62, big ? .75 : 1]]) {
        const s = m * part, o = Math.round(s * z); c.width = c.height = o; x.drawImage(v, (v.videoWidth - s) / 2, (v.videoHeight - s) / 2, s, s, 0, 0, o, o); const r = jsQR(x.getImageData(0, 0, o, o).data, o, o, { inversionAttempts: 'dontInvert' }); if (r && await found(r.data)) return
      }
    }
    await wait(40)
  }
}

// ---- when nothing gets through. A page isn't told why, so: what this phone can see is wrong comes first, then what it usually is
async function trouble() {
  const p = await R.phone(), r = door || near && near.r, me = r ? r.me.c : [], them = door ? (door.them || {}).c || [] : r ? r.host.c : [], L = [], add = (t, x) => L.push(`<li><b>${t}</b> ${x}</li>`), short = c => c.filter(x => /^\d/.test(x[0])).map(x => x[0]).slice(0, 2).join(' and ')
  const allow = (a, whose) => `In ${whose} settings: <b>Apps</b>, <b>${a}</b>, <b>Permissions</b>, <b>Nearby devices</b>, <b>Allow</b>. Then close ${a} completely and open the game again.`
  if (p.mobile) add('This phone is on mobile data.', 'Turn mobile data off, so that it uses the Wi\u2011Fi. Leave it on only if this phone is sharing its hotspot.')
  if (R.apart(me, them)) add('The phones are on different networks.', `This one is ${short(me)}, the other is ${short(them)}. Put them on the same Wi\u2011Fi.`)
  if (p.local === 'denied') add('This page isn\u2019t allowed on the Wi\u2011Fi.', 'Tap the icon beside the address, then <b>Permissions</b>, and allow the local network.')
  if (gated(p)) add(`Android 17 keeps ${p.app} off the Wi\u2011Fi until you allow it.`, allow(p.app, 'your phone\u2019s'))
  if (!p.mobile) add('Mobile data is still on.', 'On a Wi\u2011Fi without internet, Android phones go around it. Turn mobile data off on both phones, and stay connected if one of them asks.')
  if (!gated(p)) add('The other phone has Android 17.', allow('Chrome', 'that phone\u2019s'))
  add('The Wi\u2011Fi keeps phones apart.', 'Guest networks do that, and so do VPN apps. Turn on one phone\u2019s hotspot and put the others on it.')
  if (door && !door.knocked) add('The other phone has an older version.', `Its opening screen shows the number in the corner. It needs v${__N__}, so open the game there once with internet.`)
  return `<p class="near">These phones can\u2019t reach each other. It\u2019s usually one of these, on either phone:</p><ol class="steps">${L.slice(0, 5).join('')}</ol>`
}
async function facts() { // to send to whoever is trying to find out why
  const p = await R.phone(), r = door || near && near.r, list = c => [...new Set((c || []).map(x => x[0]))].join(', ') || 'none', h = r && r.heard ? await r.heard() : {}
  return [`Dark City ${__N__}, ${door ? 'hosting' : 'joining'}`, p.build, `Android ${p.android || 'no'}, ${p.app || 'app'}, network ${p.net || 'not told'}, local network ${p.local || 'not told'}, online ${navigator.onLine}, camera ${seenCam}`, `this phone: ${list(r && r.me.c)}`, `the other: ${list(door ? (door.them || {}).c : r && r.host.c)}`, door ? `${door.about()}, scanned back ${!!door.them}, knows ${crew().length}` : r ? `one scan ${r.one}, asked ${h.asked}, heard ${h.back}, line ${r.pc.iceConnectionState}` : '', new Date().toISOString()].filter(Boolean).join('\n')
}
async function stuck() {
  if (screen !== 'lan') return; const host = !!(link && link.kind === 'lan'), was = app._pg, h = await trouble(); if (screen !== 'lan' || app._pg !== was) return
  page('Not connecting', `${h}<div class="stack">${host ? '' : '<p class="near">Leave this open. Once it\u2019s fixed, it connects by itself. If the host has a new code up, scan that one.</p>'}${btn('lan-again', host ? 'Show a new code' : 'Scan again', 'hot')}${btn('lan-facts', 'Copy the details', 'quiet')}</div>`, host ? 'lan-add' : 'near-back')
}

// ---------- the table ----------
let eyes
function openGame() {
  screen = 'game'; sheet = null; parked = null; peek = null; acting = false; note = ''; cardKey = ''; typing = false
  app._h = null; app.innerHTML = `<div id="game"><div id="tops"></div><div id="vw"><button data-a="view"></button><button data-a="centre" hidden aria-label="Back to the usual view"></button></div><div id="nw"></div><div id="fx"></div><div id="clk" hidden><i></i><b></b></div><div id="chat" hidden><button data-a="chat" aria-label="Chat with everybody">Chat</button><div class="lns" role="log" aria-label="Chat"></div><div class="cbox"></div></div>${__TRY__ ? '<button id="tryb" data-a="bench">Try it out</button>' : ''}<div class="panel" id="dock"><div class="mine"></div><div id="msg"></div><div class="acts"></div></div><div id="card"></div></div><div id="over"></div><div id="park"></div><div id="peek"></div><div id="sh"></div>`
  if (world) { world.pause(false); world.unparty(); world.clearDice(); world.setTop(store.get('top', false), true); world.mode('play'); world.sync(D, true) } viewBtn()
  offers(); render(); measure(true); aimCam(); netBar(); if (eyes) eyes.disconnect(); eyes = window.ResizeObserver && new ResizeObserver(() => measure()); if (eyes) for (const q of ['#tops', '#dock', '#card', '#nw']) eyes.observe($(q))
}
function viewBtn() { const v = $('#vw'); if (!v) return; const [b, c] = v.children, t = world && world.top; v.hidden = !world || world.flat; b.setAttribute('aria-label', t ? 'Show the city in 3D' : 'Look straight down'); put(b, t ? '3D' : 'Top'); put(c, icon('centre')); c.hidden = !(world && world.away) }
let wasTop; const onView = t => { if (t !== wasTop) { if (wasTop !== undefined) { play('step'); buzz(8) } wasTop = t; store.set('top', t); setTimeout(measure) } viewBtn() } // it has clicked into the view from above, or left it, or been moved
function measure(now) { // tell the 3D table how much room the panels leave it
  if (holding()) return placeChat() // the board stays where it is behind your cards
  placePeek(); if (!world) return; const r = q => { const e = $(q); return e && e.offsetHeight ? e.getBoundingClientRect() : null }, w = wide()
  if (screen === 'game' && $('#over').innerHTML) { const l = r('.end .lob'); const q = r('.end .top p'); if (l) w ? world.insets(0, (q ? q.bottom : 60) + 10, innerWidth - l.left, 0, now) : world.insets(0, (q ? q.bottom : 80) + 10, 0, innerHeight - l.top, now) }
  else if (screen === 'home') { const t = r('.title'), n = r('.deps'); if (t && n) w ? world.insets(0, t.bottom, innerWidth - n.left + 14, 0, now) : world.insets(0, t.bottom, 0, innerHeight - n.top, now) }
  else if (screen === 'game') { const t = r('#tops'), d = r('#dock'), c = $('#card').firstElementChild ? r('#card') : null; if (!d) return; const n = world.top && r('#nw'); if (w) { const x = Math.min(d.left, t ? t.left : 1e5, c ? c.left : 1e5) - 6; let lo = 6; if (n && n.width && lo + Math.max(0, x - lo - innerHeight + 12) / 2 < n.right + 4) lo = Math.max(n.right, n.left + 62) + 4; world.insets(lo, 6, innerWidth - x, 6, now) } else { // seen from above the board fills the width, so on a short phone it steps down to make room for the news
    const lo = (c ? c.top : d.top) - 6; let hi = (t ? t.bottom : 20) + 10; if (n && n.width && hi + Math.max(0, lo - hi - innerWidth) / 2 < n.bottom + 4) hi = n.bottom + 4; world.insets(0, hi, 0, innerHeight - lo, now) } }
  else if (screen === 'lobby') { const t = r('.ltop'), l = r('.lob'); if (l) w ? world.insets(0, 40, innerWidth - l.left, 40, now) : world.insets(0, t ? t.bottom : 0, 0, innerHeight - l.top, now) }
}
let turnT, size = ''; const resized = force => { if (document.activeElement && /INPUT|TEXTAREA/.test(document.activeElement.tagName)) return; const s = innerWidth + 'x' + innerHeight + 'x' + cv.clientHeight; if (s === size && force !== true) return; clearTimeout(turnT); turnT = setTimeout(() => { size = s; if (world) world.resize(); measure(true); if (sheet && sheet.k === 'piece') drawSheet() }, 60) }
addEventListener('resize', resized); document.addEventListener('focusout', () => setTimeout(resized, 250)); if (window.ResizeObserver) new ResizeObserver(resized).observe(cv)
keepFull(store.get('full', undefined), () => { if (sheet && sheet.k === 'menu') drawSheet(); if (screen === 'lobby') lobby() })
const flags = p => (p.id === you ? '' : teamTag(p)) + (p.held ? `<i class="hot">${icon('held')}</i>` : '') + (p.passes ? `<i>${icon('pass')}</i>` : '') + (p.away && !p.auto ? `<i class="hot">${icon('off')}</i>` : '') + (D.opts.arms && !p.out && G.isSafe(D, p.id) ? `<i class="sf" title="Safe for a round">${icon('shield')}</i>` : '') + (D.opts.arms && !p.out && p.id !== you && D.cards && D.cards[p.id] ? `<i class="tn">${D.cards[p.id]}</i>` : '')
const byBot = p => (p.bot || p.auto) && !p.out, nameTag = p => `${byBot(p) && link && link.kind !== 'solo' ? icon('bot') + (p.was || p.auto ? '<em>for </em>' : '') : ''}${esc(p.name)}` // a little robot beside the name of everybody the computer is playing for (unless they all are), and "for Bob" when it's a person's seat
function cash() {
  const k = Math.max(0, D.players.findIndex(p => p.id === you)), others = [...D.players.slice(k), ...D.players.slice(0, k)].filter(p => p.id !== you), w = $('#tops'), ids = others.map(p => p.id).join(), now = D.phase === 'play' && G.cur(D).id
  if (w._ids !== ids) { w._ids = ids; w.innerHTML = others.map(p => `<button class="pc" data-a="player" data-id="${p.id}" data-p="${p.id}"><span class="z"></span></button>`).join(''); w.className = others.length > 4 ? 'six' : '' }
  for (const p of others) { const el = w.querySelector(`[data-p="${p.id}"]`); el.className = 'pc' + (p.out ? ' out' : now === p.id ? ' now' : '') + (p.was && p.bot || p.auto ? ' gone' : ''); el.style.setProperty('--c', col(p)); put(el.firstChild, `${img(p)}<span class="n">${nameTag(p)}</span><span class="c">${p.out ? 'Out' : m$(p.cash)}</span><span class="fl">${flags(p)}</span>`) }
  const m = me(), el = $('.mine'); if (!el.dataset.p) { el.dataset.p = you || '-'; el.innerHTML = '<span class="z" style="display:contents"></span><span class="z" style="display:contents"></span><span class="z" style="display:contents"></span>' }
  if (you && el.dataset.p !== you) el.dataset.p = you
  const round = `Round ${D.round}${D.opts.rounds ? ' of ' + D.opts.rounds : ''}${G.climb(D) > 1 ? `, rents \u00d7${G.climb(D)}` : ''}${G.payday(D) ? '' : ', no paydays'}`
  el.className = 'mine' + (m && now === m.id ? ' now' : ''); if (m) el.style.setProperty('--c', col(m)); if (!m) el.style.paddingLeft = '4px'; else el.style.paddingLeft = ''
  put(el.firstChild, `${m ? img(m) : ''}<span class="cash big">${m ? m.out ? 'Out' : m$(m.cash) : 'Watching'}<small>${m ? teamTag(m) : ''}${round}</small></span>${m ? `<span class="fl">${flags({ ...m, away: 0, bot: 0 })}${D.dim ? `<i>${icon('shades')}</i>` : ''}</span>` : ''}`); put(el.children[2], `${you && link.kind !== 'solo' ? `<button class="iconb" data-a="saymenu" aria-label="Say something${senders().length ? ', you have mail' : ''}">${icon('chat')}${senders().length ? '<i class="dot"></i>' : ''}</button>` : ''}<button class="iconb" data-a="menu" aria-label="Settings">${icon('gear')}</button>`)
  fan(el.children[1], m)
}
// Your cards, beside your money. They lie together while you wait, and spread like a hand of cards when you can play one (the owner: "I'd like them to fan out more with a little animation"). The same elements stay, so they move instead of being drawn again
function fan(box, m) {
  $('#dock').classList.toggle('armed', !!(m && !m.out && D.opts.arms))
  if (!m || m.out || !D.opts.arms) return put(box, ''); const H = D.hand || [], had = box._n
  put(box, `<button class="fan" data-a="hand" aria-label="Your cards: ${H.map(c => G.arm(c).t).join(', ') || 'none yet'}">${H.map((c, i) => stub(c, i, H.length)).join('') || '<i class="none"></i>'}</button>`)
  const b = box.firstChild, up = mayPlay(); if (had && H.length > had.length) b.lastChild.classList.add('new'); box._n = H
  if (b.classList.contains('up') !== up) { void b.offsetWidth; b.classList.toggle('up', up) }
}
// Tap your cards and they rise out of the bar with your name and money, and open like a hand held up from it. The bar says what the one you've picked does, and plays it. (Version 41, the owner: "let's try and see what it would look like if they just fan out from the bar".)
const holding = () => !!(sheet && sheet.k === 'hand' && D && D.hand && D.hand.length)
function handBar() { // what the bar shows in the meantime, or nothing
  if (!holding()) return null; const k = D.hand[Math.min(sheet.q || 0, D.hand.length - 1)], c = G.arm(k), no = whyNot(k), may = D.tca && !me().out && D.players.some(p => p.id !== you && !p.out)
  return { msg: `<span class="hsay"><h3>${c.t}<button class="lnk" data-a="cards">All cards</button></h3>${c.x}${no && c.kind !== 'block' ? `<small>${no}</small>` : ''}</span>`, tall: D.hand.some(x => G.arm(x).kind !== 'block' && whyNot(x)), acts: `<button class="btn side" data-a="shut">${icon('close')}Close</button>${may ? `<button class="btn side plum" data-a="t-card" data-c="${k}">${icon('swap')}Trade</button>` : ''}${c.kind === 'block' ? btn('', 'Works by itself', 'lg main', 'disabled') : btn('arm', c.k === 'shades' ? 'Put them on' : 'Play it', 'hot lg main', `data-c="${k}" ${no ? 'disabled' : ''}`)}` }
}
function holdUp() { // lay the hand out: as big as there's room for, its foot tucked behind the bar, starting from the little cards in it
  const box = $('.held'), d = $('#dock').getBoundingClientRect(), f = $('.mine .fan'), n = box.children.length, w = wide(), top = w ? 10 : ($('#tops') || d).getBoundingClientRect().bottom + 14, tuck = .13, W = Math.min(w ? 190 : 196, (innerWidth - 22) / [1, 1.15, 1.86, 2.42][n], (d.top - top - 34) / (1.4 * (1 - tuck) + .06)) | 0
  const span = W * [1, 1.15, 1.86, 2.42][n] / 2, cx = Math.max(span + 10, Math.min(innerWidth - span - 10, w ? d.left + d.width / 2 : innerWidth / 2)), b = f && f.getBoundingClientRect(), y = d.top + W * 1.4 * tuck
  for (const [k, v] of Object.entries({ '--w': W + 'px', left: cx + 'px', top: y + 'px', '--fx': (b ? b.left + b.width / 2 - cx : 0) + 'px', '--fy': (b ? b.top + b.height / 2 - (y - W * .7) : 60) + 'px', '--fs': (25 / W).toFixed(3) })) box.style.setProperty(k, v)
  for (const t of box.querySelectorAll('.tk')) t.style.setProperty('--q', (W / 100).toFixed(3) + 'px'); choose(sheet.q); if (sheet.up) box.classList.add('still'); sheet.up = true
}
const choose = q => [...$('.held').children].forEach((x, i) => { x.classList.toggle('on', i === q); x.style.zIndex = i === q ? 9 : i + 1 })
function render() { if (screen !== 'game' || !D) return; cash(); stage(); drawNews(); drawPark(); drawPeek(); if (sheet) drawSheet(); if (D.phase === 'over' && !acting) over() }

// What the news is doing right now, for as long as it lasts: one low strip, a few marks each, however much is going on. (The owner: "the news indicators cover the board in 2d view when there's more than 2. Can you make them smaller or maybe a tab".)
// The colour of the set, or whoever it's about, then what it does to the rent, then a dot for every round it still counts. The words are one tap away, on the front page
const heard = {}
function drawNews() {
  const el = $('#nw'); if (!el || !D) return; const on = D.phase === 'play', now = Date.now(), first = !el._on; el._on = true
  const wait = on ? D.trades.filter(t => t.from === you && !G.P(D, t.to).bot) : [], news = on ? D.news || [] : [], ads = on ? D.notices || [] : [], mail = on ? senders() : []
  const gl = on && D.goal && !D.goal.r && D.goal.at; put(el, (gl ? `<button data-a="goal" class="gl" aria-label="Your secret goal: ${G.goalOf(D.goal.k).t}">${icon('goal')}<b>${G.goalOf(D.goal.k).money ? `${Math.min(99, Math.floor(gl[0] / gl[1] * 100))}%` : `${gl[0]}/${gl[1]}`}</b></button>` : '') + (L => { if (!L.length) return ''; const n = L.reduce((n, x) => n + x[1], 0), one = L.length === 1 && L[0][0]; return `<button ${one ? `data-a="letter" data-id="${one.id}"` : 'data-a="mailbox"'} class="lt${one ? '' : ' all'}" aria-label="Mail from ${L.map(x => esc(x[0].name)).join(', ')}${n > 1 ? `, ${n} letters` : ''}">${ENV}${L.slice(0, 3).map(x => img(x[0])).join('')}${one ? `<em>${esc(one.name)}</em>` : ''}${n > 1 ? `<b>${n}</b>` : ''}</button>` })(mail) /* one envelope, however many people wrote */ + wait.map(t => { const p = G.P(D, t.to); return `<button data-a="mine" data-id="${t.id}" class="wt" aria-label="Your offer to ${esc(p.name)}, no answer yet">${icon('swap')}${img(p)}<b>?</b></button>` }).join('') + (news.length || ads.length ? `<div class="tape">${icon('news')}${news.map((n, q) => {
    const k = [D.began, n.k, n.g, n.who, n.i, n.till].join(), i = n.g !== undefined ? B.findIndex(b => b.k === 'lot' && b.g === n.g) : -1, left = n.k === 'fog' ? 0 : Math.max(0, n.till - D.round), p = n.who && G.P(D, n.who); heard[k] ||= first ? 1 : now
    const t = n.k === 'cheap' ? 'Building at half price' : n.k === 'strike' ? `${n.who === you ? 'You collect' : esc(p.name) + ' collects'} no rent` : n.k === 'fog' ? 'Fog: everybody rolls one die, for one turn' : n.k === 'mute' ? 'No signal: nobody hears about their rent' : `${G.GROUPS[n.g]}: ${n.k === 'party' ? 'double rent' : 'no rent'}`
    return `<button data-a="paper" data-i="${q}" data-k="${k}" style="${i >= 0 ? xy(i) : ''}" class="${i >= 0 ? 'set' : ''}${['party', 'cheap', 'fog', 'mute'].includes(n.k) ? ' up' : ''}${now - heard[k] < 3600 ? ' new' : ''}" aria-label="${t}${n.k === 'fog' ? '' : `, ${left > 0 ? left + (left > 1 ? ' more rounds' : ' more round') : 'this round'}`}">${i >= 0 ? '<i></i>' : p ? img(p) : icon(n.k === 'fog' ? 'fog' : n.k === 'mute' ? 'mute' : 'hammer')}${n.k === 'fog' ? '<b>1</b>' : n.k === 'mute' ? '' : `<b>${n.k === 'cheap' ? '\u00bd' : n.k === 'party' ? '\u00d72' : '$0'}</b>`}<s>${'<u></u>'.repeat(Math.min(3, left + 1))}</s></button>` }).join('')}${ads.map(n => { const p = G.P(D, n.who), k = adKey(n), left = Math.max(0, n.till - D.round); heard[k] ||= first ? 1 : now + G.reading(n.x) - 3500; return `<button data-a="ad" data-id="${n.id}" data-k="${k}" class="nt${now - heard[k] < 3600 ? ' new' : ''}" aria-label="Public notice from ${n.who === you ? 'you' : esc(p.name)}">${icon('horn')}${img(p)}<s>${'<u></u>'.repeat(left + 1)}</s></button>` }).join('')}</div>` : ''))
  const size = el._h + innerWidth + 'x' + innerHeight; if (el._fit !== size && el.firstElementChild) { // always one row (one column sideways): the more there is, the tighter it gets
    el._fit = size; for (const c of ['', 'many', 'most']) { el.className = 'fit ' + c; const r = el.lastElementChild.getBoundingClientRect(); if (wide() ? r.bottom < innerHeight - 6 : r.right < innerWidth - 8) break }
    el.classList.remove('fit')
  }
  for (const b of $$('#nw .new')) b.style.animationDelay ||= Math.max(0, 3200 - now + heard[b.dataset.k]) + 'ms' // it drops into the strip as the front page goes away
}
const pips = (n, c) => `<span class="pips"${c ? ` style="--c:${c}"` : ''}>${[1, 2, 3, 4].map(k => `<i${k <= n ? ' class="y"' : ''}></i>`).join('')}</span>`
function rentTable(i) {
  const b = B[i], L = D.lots[i], up = G.climb(D), r = n => m$(Math.round(n * up / 10) * 10), set = L && G.hasSet(D, L.o, i), row = (t, v, on, l) => `<div class="${on ? 'on' : ''}"><span>${l ? pips(l) : ''}${t}</span><b>${v}</b></div>`
  if (b.k === 'lot') return `<div class="rents">${row('Rent', r(b.r[0]), L && !L.l && !set)}${row('Full set', r(b.r[0] * 2), L && !L.l && set)}${[1, 2, 3, 4].map(k => row(G.LEVELS[k], r(b.r[k]), L && L.l === k, k)).join('')}</div>`
  const c = L ? G.countIn(D, L.o, i) : 0
  if (b.k === 'hub') return `<div class="rents one">${G.HUB_RENT.slice(1).map((v, k) => row(['Own one', 'Own two', 'Own all three'][k], r(v), c === k + 1)).join('')}</div>`
  return `<div class="rents one">${row('Rent', `${r(G.DUTY_RENT)} \u00d7 the roll`, c === 1)}<div><span>Also keeps everyone\u2019s customs fees</span></div></div>`
}
const pcard = (i, low, x = '') => `<div class="pcard${low ? ' low' : ''}" style="background-image:url(${postcard(i)})">${x}<div class="cap"><h3 class="big">${B[i].n}</h3>${B[i].p ? `<span class="set"><i style="${xy(i)}"></i>${familyName(i)}${haveOf(i)}</span>` : ''}</div></div>`
const haveOf = i => { // how close anyone is to the whole set, which decides whether this one is worth buying
  const f = G.family(i); if (!D || f.length < 2) return ''; const n = you ? G.countIn(D, you, i) : 0, L = D.lots[i], q = n || L ? null : D.players.find(p => G.countIn(D, p.id, i) === f.length - 1)
  return n ? `, you have ${n === f.length ? 'all 3' : n + ' of 3'}` : q ? `, ${esc(q.name)} has 2 of 3` : ''
}
// ---------- tap a city: whose it is, what's built there and what it costs to land ----------
let peek = null
function unpeek() { if (peek === null) return; peek = null; drawPeek(); placePeek(); aimCam() }
function placePeek() { // the card and the view buttons sit just above whatever panel is at the bottom
  const el = $('#peek'), v = $('#vw'); if (!el || !v) return; drawNews(); const pk = $('#park'), n = $('#nw'), up = Math.round($('#tops').getBoundingClientRect().bottom + 8)
  n.style.top = wide() ? '' : up + 'px' // the news hangs under the players' cards, or sideways under the view buttons (the owner: "top left of the screen instead of the bottom")
  if (wide()) { el.style.bottom = $('#clk').style.bottom = pk.style.bottom = ''; el.style.marginBottom = pk.firstElementChild ? pk.offsetHeight + 8 + 'px' : ''; return placeChat() } el.style.marginBottom = ''
  const at = q => { const e = $(q); return e && e.offsetHeight ? e.getBoundingClientRect() : null }, low = $('.solo') ? at('.solo') : $('#card').firstElementChild ? at('#card') : at('#dock'), t = at('#tops'), base = low ? low.top : innerHeight, ph = pk.firstElementChild ? pk.offsetHeight + 8 : 0, top = base - ph, h = el.firstElementChild ? el.offsetHeight : 0, fits = top - (t ? t.bottom : 0) > h + 60
  pk.style.bottom = innerHeight - base + 8 + 'px'
  el.style.bottom = fits ? innerHeight - top + 8 + 'px' : 'calc(var(--sb) + 8px)'; v.style.bottom = $('#clk').style.bottom = innerHeight - top + 10 + (h && fits ? h + 8 : 0) + 'px'; if (__TRY__) $('#tryb').style.bottom = v.style.bottom; placeChat()
}
const aside = { payday: () => G.payday(D) ? `Pass it or land on it and collect ${m$(G.PAYDAY)}. Whoever is worth the least gets double.` : 'Paydays have stopped.', news: () => 'Something changes in the city, for everybody.', mail: () => D && D.opts.arms ? `You find a card for your arsenal. You can hold ${G.HAND}.` : 'Somebody\u2019s sent you a postcard. It might be good news.', tax: m => `$250K a city and $250K a step, $600K at least.${m && !m.out ? ` Yours is ${m$(G.taxFor(D, you))} right now.` : ''}`, customs: () => `Landing here is just a visit. If you\u2019re held, roll a double or pay the ${m$(G.FEE)} fee.`, layover: () => D.opts.pot ? `Whoever lands here takes the fines. There\u2019s ${m$(D.pot)} in it.` : 'Nothing happens here. Enjoy it.', search: () => 'Straight to customs, with no payday on the way.' }
function drawPeek() {
  const el = $('#peek'); if (!el) return; if (peek === null || !D) { put(el, ''); el._i = null; return }
  const i = peek, b = B[i], L = D.lots[i], o = L && G.P(D, L.o), m = me(), own = o && o.id === you, f = b.p ? G.family(i) : [], n = o ? G.countIn(D, o.id, i) : 0, fact = (t, v, c = '') => `<span>${t}<b class="${c}">${v}</b></span>`
  const x = `<button class="iconb flat" data-a="unpeek" aria-label="Close">${icon('close')}</button>`, head = t => `<div class="top"><span class="bd" style="background-image:url(${badge(i, 160)})"></span><div style="flex:1;min-width:0"><h3 class="big">${b.n}</h3><div class="own">${t}</div></div>${x}</div>`
  let h = head(b.p ? o ? `${img(o)}<span>${own ? '<b>You</b> own it' : `<b>${esc(o.name)}</b> owns it`}${L.m ? ', mortgaged' : ''}</span>` : `<span>Nobody owns it yet</span>` : `<span>${aside[b.k](m)}</span>`)
  if (b.p) {
    const now = o && (L.m || !G.rent(D, i)) ? 'None' : b.k === 'svc' ? m$(Math.round(G.DUTY_RENT * G.climb(D) / 10) * 10) + ' \u00d7 the roll' : o ? m$(G.rent(D, i)) : b.k === 'lot' ? m$(Math.round(b.r[0] * G.climb(D) / 10) * 10) : '', top = L && L.l === 4, into = parked && parked.k === 'trade' && o && (own || o.id === picks.to) && G.canTrade(D, o.id, i) ? (own ? picks.give : picks.get).lots.includes(i) ? 'Take out of the trade' : 'Add to the trade' : '', acts = into ? btn('t-add', into, 'hot', `data-i="${i}"`) : own ? lotBtns(i, 2) : o && m && !m.out && D.phase === 'play' && G.canTrade(D, o.id, i) ? btn('trade-for', 'Offer a trade', 'sm', `data-i="${i}"`) : ''
    h += `<div class="facts">${b.k === 'lot' ? fact('Built', o ? L.l ? pips(L.l, col(o)) + G.LEVELS[L.l] : 'Just shops' : 'Empty lot') : f.length > 1 ? fact('Owns', o ? `${n} of ${f.length}` : 'Nobody') : ''}${now ? fact(o ? 'Rent now' : 'Rent', now, 'big') : ''}${o ? b.k === 'lot' ? fact('Next step', top ? 'Finished' : n < f.length ? 'Needs all 3' : f.some(j => D.lots[j].m) ? 'Pay off first' : m$(G.buildCost(D, i)), top || n < f.length || f.some(j => D.lots[j].m) ? '' : 'big') : '' : fact('Price', m$(b.p), 'big')}</div>
    ${f.length > 1 ? `<div class="fam" style="${xy(i)}">${f.map(j => { const q = D.lots[j] && G.P(D, D.lots[j].o); return `<button data-a="peek" data-i="${j}" class="${j === i ? 'on' : ''}" aria-label="${B[j].n}, ${q ? q.id === you ? 'yours' : esc(q.name) : 'for sale'}"><i${q ? ` class="o" style="--c:${col(q)}"` : ''}></i>${B[j].n}</button>` }).join('')}</div>` : ''}
    ${G.staysAt(D, i).map(s => `<p class="fre">${icon('stay')}<span>${s.to === you ? '<b>You</b> stay' : `<b>${esc(G.P(D, s.to).name)}</b> stays`} free here ${times(s.n)} more.</span></p>`).join('')}<div class="row">${acts}${btn('rents', 'All rents', acts ? 'sm' : 'quiet', `data-i="${i}"`)}</div>`
  }
  const still = el._i === i; put(el, `<div class="panel pk${still ? ' still' : ''}" role="dialog" aria-label="${b.n}">${h}</div>`); el._i = i; placePeek()
}
// ---------- the arsenal ----------
let aim = null // the card being played: { c, id, i, g }. The board does the choosing: tap a building, a set or a square
const mayPlay = () => !!(D && D.opts.arms && D.phase === 'play' && you && G.cur(D).id === you && D.step === 'roll' && !D.dbl && !D.used && !D.claims.length && !D.auction && !D.dues.length && !G.held(D) && (D.hand || []).some(c => G.arm(c).kind !== 'block'))
const hasTarget = c => c === 'shades' ? !D.dim : c === 'case' ? !me().held : G.targets(D, you, c).length > 0
const whyNot = c => { const k = G.arm(c), m = me(); return k.kind === 'block' ? 'It works by itself, the next time somebody plays a card on you.' : G.cur(D).id !== you ? 'You can play it on your turn, before you roll.' : D.step !== 'roll' || D.dbl ? 'Next turn. A card is played before you roll.' : D.used ? 'One card a turn, and you\u2019ve played yours.' : c === 'shades' && D.dim ? 'You already have a pair on.' : c === 'case' && m.held ? 'Not while you\u2019re at customs.' : !hasTarget(c) ? c === 'wreck' ? 'There\u2019s no building to hit right now.' : c === 'bulb' ? 'Nobody else has a full set right now.' : 'Everybody is safe right now.' : !mayPlay() ? 'Not just now.' : '' }
const lands = i => { const L = D.lots[i], b = B[i]; return b.p && !L ? `${b.n} is for sale at ${m$(b.p)}.` : !L || L.m ? '' : L.o === you ? `${b.n} is yours.` : G.mates(D, L.o, you) ? 'Your partner owns it, so there\u2019s no rent.' : `${esc(G.P(D, L.o).name)} can ask for ${m$(G.rent(D, i))}.` }
function aimCard(m) {
  const c = G.arm(aim.c), o = aim.id && G.P(D, aim.id), who = aim.c === 'train', T = G.targets(D, you, aim.c), at = aim.i !== undefined ? B[aim.i].n : '', L = aim.i !== undefined && D.lots[aim.i]
  const say = aim.c === 'wreck' ? L ? `<b>${at}</b> goes from ${G.LEVELS[L.l].toLowerCase()} to ${G.LEVELS[L.l - 1].toLowerCase()}. ${esc(G.P(D, L.o).name)} gets ${m$(G.sellValue(aim.i))} back.` : 'Tap a lit building on the board. It loses a level.' : aim.c === 'bulb' ? aim.g !== undefined ? `No rent in <b>${G.GROUPS[aim.g]}</b> for ${esc(G.P(D, D.lots[first(aim.g)].o).name)}, until the end of round ${D.round + 1}.` : 'Tap a lit set on the board. It earns nothing for a round.' : aim.c === 'case' ? at ? `You fly to <b>${at}</b> instead of rolling. ${lands(aim.i)}` : 'Tap the square you want to go to.' : !o ? 'Who\u2019s going?' : `<b>${esc(o.name)}</b> ends up on a random square, and pays whatever it costs there.`
  const ready = aim.c === 'wreck' || aim.c === 'case' ? aim.i !== undefined : aim.c === 'bulb' ? aim.g !== undefined : !!o
  return `<div class="panel dc${cardKey === 'aim' + aim.c ? ' still' : ''}"><div class="in"><div class="aim">${ticket(aim.c, 74)}<div><h2 class="big">${c.t}</h2><p>${say}</p></div></div>${who ? `<div class="whos">${D.players.filter(p => !G.mates(D, p.id, you) && !p.out).map(p => { const s = !T.includes(p.id); return `<button data-a="aim-who" data-id="${p.id}" style="--c:${col(p)}" class="${aim.id === p.id ? 'on' : ''}" ${s ? 'disabled' : ''}>${img(p)}<span>${esc(p.name)}</span>${s ? '<small>safe</small>' : ''}</button>` }).join('')}</div>` : ''}<div class="row">${btn('aim-off', 'Not now', 'sm')}${btn('fire', 'Play it', 'hot', ready ? '' : 'disabled')}</div></div></div>`
}
const canDo = () => { const m = me(); return m ? G.lotsOf(D, you).filter(i => G.canBuild(D, you, i) && m.cash >= G.buildCost(D, i)).length : 0 }
const restText = (b, i) => ({ customs: 'Just visiting customs.', layover: 'Nothing to do here. Enjoy it.', payday: 'Right on payday.' }[b.k] || (D.lots[i] && D.lots[i].o === you ? `${b.n} is yours.` : D.lots[i] && G.mates(D, D.lots[i].o, you) ? `${b.n} is your partner\u2019s. No rent between you.` : D.lots[i] && D.lots[i].m ? 'It\u2019s mortgaged, so no rent.' : b.p && !D.lots[i] ? `${b.n} is still for sale.` : b.p && !G.rent(D, i) ? 'Nobody can ask for rent there right now. Lucky you.' : ''))
function stage() {
  const m = me(), c = G.cur(D), mine = c.id === you && m && !m.out, i = c.pos, b = B[i], due = D.dues[0], can = !acting && mine && !D.auction && !due ? canDo() : 0
  let msg = note, lead = false, main = '', card = '', key = ''; if (aim && !(mine && D.step === 'roll' && mayPlay())) aim = null
  const claim = !D.auction && m && D.claims.find(c => c.to === you && !c.q), hot = mine && !D.auction ? D.claims.filter(c => c.who === you) : [], left = D.free - Date.now() - skew
  const w8 = t => btn('', t, 'lg main', 'disabled'), live = m && !m.out && D.phase === 'play'
  const box = (head, body) => `<div class="panel dc${cardKey === key ? ' still' : ''}${D.auction && D.auction.rush ? ' rsh' : ''}">${head}<button class="iconb cm" data-a="menu" aria-label="Settings">${icon('gear')}</button><div class="in">${body}</div></div>`
  const slip = (act, label) => { // on somebody's property: they get a moment to notice before you may move on
    const k = hot[hot.length - 1], o = G.P(D, k.to), more = hot.length > 1 ? `, and ${esc(G.P(D, hot[0].to).name)} for ${m$(hot[0].n)}` : ''; grace = hot.some(c => c.q) ? G.HUSH : G.GRACE; clearTimeout(slipT); if (left > 0) slipT = setTimeout(render, left + 40)
    return { msg: `${act === 'roll' ? 'Double. ' : ''}<b>${esc(o.name)}</b> ${k.q ? 'hasn\u2019t been told. They can still spot you, and ask for' : 'can ask for'} ${m$(k.n)}${more} until you ${act === 'roll' ? 'roll again' : 'end your turn'}.`, main: btn(act, `${left > 0 ? `<i class="fill" style="animation-duration:${grace}ms;animation-delay:${Math.round(left - grace)}ms"></i>` : ''}<span>${label}</span>`, `go lg main${left > 0 ? ' hold' : ' live'}`, left > 0 ? 'disabled' : '') }
  }
  if (D.phase === 'over') { msg = 'That\u2019s the game.'; main = btn('standings', 'See the standings', 'hot lg main') }
  else if (D.auction) {
    const x = D.auction, w = x.by && G.P(D, x.by), out = !m || m.out || x.no.includes(you), lead = x.by === you, cost = B[x.i]
    key = 'auc' + x.i; msg = x.rush ? 'Land rush' : 'Auction'; main = w8(msg)
    card = box(pcard(x.i, true, x.rush ? '<b class="rib">Land rush</b>' : ''), `<div class="bid">${w ? img(w) : ''}<div style="flex:1"><div class="big">${x.bid ? m$(x.bid) : 'No bids yet'}</div><p class="muted">${x.rush && !w ? 'Nobody owned it. The highest bid gets it. ' : ''}${w ? (lead ? 'You have the high bid.' : `${esc(w.name)} has the high bid.`) : `Usually ${m$(cost.p)}.`}${m && !m.out ? ` You have ${m$(m.cash)}.` : ''}</p></div></div><div class="time"><i></i></div>${m && !m.out ? out ? w8('You dropped out') : `<div class="row">${[100, 500, 1000].map(n => x.bid + n).map(n => btn('bid', m$(n), 'hot', `data-n="${n}" ${n > m.cash || lead ? 'disabled' : ''}`)).join('')}</div>${btn('nobid', lead ? 'You\u2019re in front' : 'Drop out', 'sm', lead ? 'disabled' : '')}` : ''}`)
  } else if (claim && !(due && due.who === you)) { const v = G.P(D, claim.who); msg = `<b>${esc(v.name)}</b> is in your ${B[claim.i].n}.`; main = btn('collect', `Collect ${m$(claim.n)}`, 'hot lg main live', `data-id="${claim.id}"`) }
  else if (acting) main = w8(mine ? '\u2026' : `${esc(c.name)}\u2019s turn`)
  else if (due) {
    const w = G.P(D, due.who), to = due.to && G.P(D, due.to)
    if (w.id === you) {
      const short = due.n - m.cash; key = 'due' + due.n + due.why
      card = box('', `<div class="bid">${to ? img(to) : ''}<div style="flex:1"><h2 class="big">You owe ${m$(due.n)}</h2><p class="muted" style="margin-top:4px">${to ? `To ${esc(to.name)}, for ${esc(due.why)}.` : `For ${esc(due.why)}.`}</p></div></div><p class="${short > 0 ? 'bad' : 'good'}">${short > 0 ? `You\u2019re ${m$(short)} short. ${G.raisable(D, you) >= short ? 'Mortgage cities or sell buildings to cover it.' : 'Even selling everything won\u2019t cover it, unless somebody trades with you.'}` : 'You have enough now.'}</p>${short > 0 ? btn('lots', 'Raise the money', 'hot lg') : btn('settle', `Pay ${m$(due.n)}`, 'go lg')}<div class="row">${btn('trade', 'Trade', 'sm blue')}${btn('fold', 'Give up', 'sm')}</div>`)
    } else { msg = `<b>${esc(w.name)}</b> owes ${m$(due.n)} and is finding the money.`; main = w8('Waiting') }
  } else if (mine && D.step === 'buy') {
    const ok = m.cash >= b.p; key = 'buy' + i
    card = box(pcard(i), `${rentTable(i)}${ok ? '' : `<p class="bad">You\u2019re ${m$(b.p - m.cash)} short. Mortgage something, or let it go.</p>`}${btn('buy', `Buy for ${m$(b.p)}`, 'go lg', ok ? '' : 'disabled')}<div class="row">${btn('skip', D.opts.auction ? 'Auction it' : 'Leave it', 'sm plum')}${btn('lots', `You have ${m$(m.cash)}`, 'sm')}</div>`)
  } else if (mine && D.step === 'roll' && m.held) {
    key = 'held' + m.held; card = box('', `<div class="bid">${img(m)}<div style="flex:1"><h2 class="big">Held at customs</h2><p class="muted" style="margin-top:4px">${m.held >= 3 ? `Last try. Roll a double, or the ${m$(G.FEE)} fee is due.` : `Roll a double to get through, or pay the ${m$(G.FEE)} fee.`}</p></div></div>${btn('roll', 'Try for a double', 'hot lg')}<div class="row">${btn('fee', `Pay ${m$(G.FEE)}`, 'blue', m.cash < G.FEE ? 'disabled' : '')}${m.passes ? btn('pass', 'Use your pass', 'teal') : ''}</div>`)
  } else if (mine && D.step === 'roll' && hot.length) { ({ msg, main } = slip('roll', 'Slip by, roll again')) }
  else if (mine && D.step === 'roll' && aim && mayPlay()) { key = 'aim' + aim.c; card = aimCard(m); msg = 'Playing a card'; main = w8('Playing a card') }
  else if (mine && D.step === 'roll') { lead = true; const fog = G.foggy(D) && !D.dbl ? 'Fog. You roll one die.' : ''; msg = (D.dbl ? 'Double. Go again.' : 'Your turn') + (note || fog ? `<small>${fog || note}</small>` : ''); main = btn('roll', (D.dbl ? 'Roll again' : 'Roll'), 'hot lg main live') }
  else if (mine && hot.length) { ({ msg, main } = slip('end', 'Slip away')) }
  else if (mine) { msg = `${note || restText(b, i)}${can ? ' You can build.' : ''}`; main = btn('end', 'End turn', 'go lg main') }
  else if (D.opts.day && !c.bot) { const long = c.away && Date.now() + skew - Math.max(c.away, D.actAt) > 432e5; msg = c.bell && c.away ? `<b>${esc(c.name)}</b> has been notified. You can close the game, it keeps your place.` : `Waiting for <b>${esc(c.name)}</b>. You can close the game, it keeps your place.`; main = live && long ? btn('nudge', 'Play on without them', 'lg main', `data-id="${c.id}" ${c.skip ? 'disabled' : ''}`) : live ? btn('tellthem', `Tell ${esc(c.name)}`, 'blue lg main') : w8(`${esc(c.name)}\u2019s turn`) }
  else { msg = `${c.away ? `<b>${esc(c.name)}</b> ${c.min ? 'stepped away for a moment.' : 'lost their connection.'}${link.kind === 'solo' ? '' : c.auto ? ' The computer is playing for them.' : ' The computer plays for them if they\u2019re gone long.'}` : note || `<b>${esc(c.name)}</b> ${D.step === 'buy' ? `is looking at ${b.n}.` : 'is up.'}${c.was && c.bot ? ' The computer plays for them.' : ''}`}`; const w = c.away ? 20000 - (Date.now() + skew - c.away) : 1; main = c.away && w <= 0 && live ? btn('nudge', 'Don\u2019t wait', 'lg main', `data-id="${c.id}" ${c.skip ? 'disabled' : ''}`) : w8(`${esc(c.name)}\u2019s turn`); clearTimeout(nudgeT); if (c.away && w > 0) nudgeT = setTimeout(render, w + 60) }
  const desk = D.phase === 'play' && D.desk, atDesk = desk && desk.who === you && desk.a, rush = G.held(D); let clips = ''
  if (rush && !atDesk && !D.auction) { const e = G.P(D, desk.who); msg = `${verb(G.P(D, desk.by), 'land', 'lands')} on late news. <b>${esc(e.name)}</b> picks the headline.`; main = w8('Waiting for the news'); card = ''; lead = false }
  if (atDesk && !D.auction) { // out of the game, but not out of work
    if (rush) msg = `${verb(G.P(D, desk.by), 'land', 'lands')} on late news.`
    clips = `<p class="ed${rush ? ' rush' : ''}">${rush ? 'Everybody\u2019s waiting. Which one goes to print?' : desk.n < 0 ? `You run the news. Pick the headline for round ${D.round + 1}.` : `Goes to print in round ${D.round + 1}. Tap the other to switch.`}</p><div class="clips">${desk.a.map((o, n) => `<button class="clip${desk.n === n ? ' on' : desk.n >= 0 ? ' off' : ''}" data-a="print" data-n="${n}" aria-pressed="${desk.n === n}"><i ${o.g !== undefined ? `style="background-image:url(${postcard(first(o.g) + 1)})"` : 'class="who"'}>${o.g !== undefined ? '' : o.who ? img(G.P(D, o.who)) : icon('news')}</i><span>${esc(rush ? o.x : G.brief(o.x))}</span></button>`).join('')}</div>${rush ? '<div class="time"><i></i></div>' : ''}`
  } else if (m && m.out && !desk && !D.opts.day && D.opts.desk !== false && D.phase === 'play') msg += '<small>No news to run right now. Your desk opens again next round.</small>'
  else if (m && m.out && desk && !rush && !D.auction) msg += `<small>${esc(G.P(D, desk.who).name)} has the news desk this round. You take turns.</small>`
  const up = card || clips ? null : handBar(); if (holding() && !up) setTimeout(() => holding() && $('#card').firstElementChild && shut()) // something came up that needs an answer
  $('#dock').classList.toggle('holding', !!up); $('#dock').classList.toggle('tall', !!(up && up.tall)); const el = $('#msg'); put(el, up ? up.msg : `<span>${msg}</span>`); el.className = up ? '' : lead ? 'lead' : ''; const ds = $('.acts'); ds.classList.toggle('desk', !!clips)
  const side = live ? `${`<button class="btn side blue" data-a="lots">${icon('city')}Cities${can ? `<span class="badge">${can}</span>` : ''}</button>`}<button class="btn side plum" data-a="trade">${icon('swap')}Trade</button>` : ''
  $('.acts').classList.toggle('one', !!claim && !up)
  put($('.acts'), up ? up.acts : clips ? clips : !m && seats && D.phase === 'play' ? D.players.some(byBot) ? btn('seats', 'Take over from the computer', 'hot lg main') : D.players.some(p => p.away && !p.out) ? btn('seats', 'I\u2019m one of the players', 'lg main') : w8('Watching') : side + main); if (!!clips !== !!ds._c) { ds._c = !!clips; measure() }
  const act = ($('.acts .main') || { dataset: {} }).dataset.a; if (act !== mainIs) { mainIs = act; mainAt = Date.now() }
  const box2 = $('#card'); if (!card) key = ''; put(box2, card); if (cardKey !== key) { cardKey = key; cardAt = Date.now(); measure() } else if (card) box2.firstElementChild.classList.add('still'); clock()
}
// the turn timer: a small ring that empties, on the left above whatever panel is at the bottom
let lastS = -1
setInterval(() => {
  const el = $('#clk'), c = S && S.clk, T = S && S.opts.timer; if (!el) return
  const on = !!(T && c && c.left === undefined && screen === 'game' && S.phase === 'play' && G.P(S, c.who)); if (el.hidden === on) el.hidden = !on; if (!on) { lastS = -1; return }
  const ms = Math.max(0, Math.min(T * 1000, c.at - Date.now() - skew)), s = Math.ceil(ms / 1000), mine = c.who === you
  el.style.setProperty('--c', col(G.P(S, c.who))); el.style.setProperty('--p', ms / T / 10); if (s === lastS) return
  el.className = s <= 10 ? 'low' : ''; el.classList.toggle('me', mine); el.lastChild.textContent = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`
  if (mine && lastS > s && document.visibilityState === 'visible') { if (s === 10) { buzz(30); play('bid') } else if (s < 5 && s > 0) play('step'); else if (!s) { tell('Time\u2019s up. The turn moves on.'); buzz([30, 50, 30]) } }
  lastS = s
}, 200)
let slipT, nudgeT, clk; function clock() { clearInterval(clk); const q = D.auction || G.held(D) && D.desk; if (!q) return; const f = () => { const el = $('.time i'); if (!el || !(D.auction || G.held(D))) return clearInterval(clk); el.style.transform = `scaleX(${Math.max(0, Math.min(1, (q.ends - Date.now() - skew) / 14000))})` }; f(); clk = setInterval(f, 60) }

// Wins between friends: every finished game with at least two people in it is remembered on each phone. Counted are the games in which everybody who is here now took part, so all their phones say the same
function keepScore(s) {
  const H = s.players.filter(p => !p.bot && p.f), w = s.players.find(p => p.rank === 1), W = s.opts.teams ? H.filter(p => p.rank === 1).map(p => p.f) : null; if (!s.began || link.kind === 'solo' || H.length < 2 || !w || !H.some(p => p.id === you)) return
  const L = store.get('games', []), id = s.began + ':' + H.map(p => p.f).sort().join(); if (!L.some(g => g.id === id)) { L.push({ id, h: H.map(p => p.f), w: w.bot ? null : w.f, ...(W ? { ws: W } : {}) }); store.set('games', L.slice(-300)) }
}
const together = ps => { const F = ps.filter(p => !p.bot && p.f), L = F.length < 2 ? [] : store.get('games', []).filter(g => F.every(p => g.h.includes(p.f))); return { n: L.length, by: F.map(p => [p, L.filter(g => g.ws ? g.ws.includes(p.f) : g.w === p.f).length]).sort((a, b) => b[1] - a[1]) } }
const winsOf = (p, t = together(D.players)) => { const n = (t.by.find(x => x[0] === p) || [])[1]; return n ? `, ${n} ${n > 1 ? 'wins' : 'win'}` : '' }
const tallyLine = ps => { const t = together(ps); return t.n < 2 ? '' : `<div class="tly"><span>${t.n} games together</span>${t.by.filter(x => x[1]).map(([p, n]) => `<b style="--c:${col(p)}">${img(p)}${n}</b>`).join('')}</div>` }
// The recap's chart. Slide a finger along it to see any round, tap a name to pick out one line
let ch = null
const goalCard = (g, x = '') => { const k = G.goalOf(g.k), [a, b] = g.at || [], f = k.money ? m$ : v => v; return `<div class="gcd ${x}"><span>${icon('goal')}Secret goal</span><h3>${k.t}</h3><p>${k.k === 'rich' ? `Have ${m$(D.opts.cash * 2)} in cash.` : k.x}</p><footer><b>${m$(k.n)}</b>${g.r ? `<em>Done in round ${g.r}</em>` : g.at ? `<em>${f(a)} of ${f(b)}</em><i style="--v:${Math.min(1, a / b)}"></i>` : ''}</footer></div>` }
function drawChart() {
  const box = $('.chw'), W = box && Math.round(box.clientWidth); if (!W || box.firstChild && ch && ch.W === W) return
  const H = Math.round(Math.max(170, Math.min(250, W * .62, innerHeight * .5))); ch = { ...chart(D, W, H, col, p => pic(p.tk, p.c)), W, at: null, one: null }; box.innerHTML = ch.svg; const el = box.firstChild
  const to = e => { const k = ch.near(e.clientX - el.getBoundingClientRect().left); if (k !== ch.at) { ch.at = k; buzz(4); readChart() } }
  el.addEventListener('pointerdown', e => { try { el.setPointerCapture(e.pointerId) } catch {} to(e) }); el.addEventListener('pointermove', e => { if (e.pointerType === 'mouse' || e.pressure || el.hasPointerCapture(e.pointerId)) to(e) })
  el.addEventListener('keydown', e => { const d = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (d) { ch.at = Math.max(0, Math.min(ch.n - 1, (ch.at ?? ch.n - 1) + d)); readChart(); e.preventDefault() } }); readChart()
}
function readChart() {
  const k = ch.at ?? ch.n - 1, end = k === ch.n - 1, svg = $('.ch'), cur = svg.querySelector('.cur'); $('.rd').textContent = end ? `At the end, in round ${ch.round(k)}` : k ? `After round ${ch.round(k)}` : 'At the start'
  cur.toggleAttribute('hidden', ch.at === null); cur.setAttribute('transform', `translate(${ch.x(k)} 0)`)
  for (const g of svg.querySelectorAll('.ln')) { const i = D.players.findIndex(p => p.id === g.dataset.p), d = g.querySelector('.dt'); g.classList.toggle('dim', !!ch.one && ch.one !== g.dataset.p); if (d) { d.toggleAttribute('hidden', ch.at === null || !ch.alive(k, i)); d.setAttribute('cx', ch.x(k)); d.setAttribute('cy', ch.y(ch.val(k, i))) } }
  for (const b of $$('.key button')) { const i = D.players.findIndex(p => p.id === b.dataset.id), v = ch.val(k, i); b.querySelector('b').textContent = !v ? 'Out' : v < 1e4 ? m$(v) : `$${v < 1e5 ? (v / 1000).toFixed(1).replace('.0', '') : Math.round(v / 1000)}M`; b.classList.toggle('dim', !!ch.one && ch.one !== b.dataset.id); b.setAttribute('aria-pressed', ch.one === b.dataset.id) }
}
function over() {
  const o = $('#over'); if (D) keepScore(D); if (o.innerHTML || !D) return
  const L = D.players.slice().sort((a, b) => a.rank - b.rank || (b.id === you) - (a.id === you) || G.worth(D, b.id) - G.worth(D, a.id)), w = L[0], team = D.opts.teams && w.team !== undefined, mineToo = w.id === you || team && me() && me().team === w.team, two = team ? L.filter(p => p.team === w.team) : []; sheet = null; unpeek(); put($('#sh'), ''); $('#game').style.display = 'none'
  o.innerHTML = `<div class="page end"><div class="top"><h1 class="big"><span>${mineToo ? 'You win' : team ? `${G.TEAMS[w.team]} wins` : esc(w.name) + ' wins'}</span></h1><p style="margin-top:8px;font-weight:600">${team ? `${two.map(p => p.id === you ? 'You' : esc(p.name)).sort((a, b) => (b === 'You') - (a === 'You')).join(' and ')}, ${D.opts.rounds && D.round >= D.opts.rounds ? `worth the most together after ${D.round} rounds` : `the last team standing in round ${D.round}`}.` : D.opts.rounds && L[1] && !L[1].out ? `Worth the most after ${D.round} rounds.` : `Last one standing in round ${D.round}.`}</p></div>
  <div class="panel lob"><div class="stand">${L.map(p => `<div class="seat" style="--c:${col(p)}">${img(p)}<span class="n">${teamTag(p)}${esc(p.name)}</span><b>${p.out ? 'broke' : m$(p.worth)}</b></div>`).join('')}</div>${tallyLine(D.players)}${D.tally ? `<div class="row">${btn('recap', 'How it went', you === D.host ? 'lg' : 'hot lg')}${you === D.host ? btn('again', 'Play again', 'hot lg') : ''}</div>` : ''}${you === D.host ? D.tally ? '' : btn('again', 'Play again', 'hot lg') : `<p class="muted" style="text-align:center">${D.host ? esc(G.P(D, D.host).name) : 'The host'} can start another one.</p>`}<div class="row">${btn('look', 'Look at the board', 'sm blue')}${btn('leave-now', 'Leave', 'sm')}</div></div></div>`
  if (world) { world.clearDice(); world.hot(-1); measure(); world.mode('over'); world.party(w.id, D, (k, near) => { if (k) { play('bang', near); near && buzz(12) } else play('rise') }) }
}

// ---------- mail ----------
// Letters go from one player to one other, for free, and nobody else can read them. A public notice goes to everybody and costs money. (The owner: "add a mail feature where you can send a message to another player, and it shows like a trade offer or the news indicators", and "add a public notice but make it cost like 250k. Everybody will see that one. Make it look something like a news card. Make sure it's clear that it costs")
let post = null // what this player has written and received, or null at a table that doesn't know mail (a phone on version 26 is hosting)
const drafts = {}, thread = id => (post || []).filter(l => l.f === id || l.t === id), unread = id => (post || []).filter(l => l.f === id && l.t === you && !l.s), canWrite = p => !!post && !!you && p.id !== you && !p.bot
const senders = () => post && D ? D.players.map(p => [p, unread(p.id).length]).filter(x => x[1]) : []
const ENV = `<svg class="env" viewBox="0 0 34 23" aria-hidden="true"><rect width="34" height="23" rx="2.5" fill="#a3afc1"/><path d="M1.500 4 17 14 32.500 4" fill="none" stroke="#56637c" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/>${[0, 1, 2, 3, 4].map(k => [0, 20.3].map(y => `<path d="M${2.6 + k * 6.6} ${y}h3.500l-2.200 2.700h-3.500z" fill="${k % 2 ? '#3a4d74' : '#94504b'}"/>`).join('')).join('')}</svg>`
const letter = (l, big) => { const mine = l.f === you; return big ? `<div class="airm"><div><p>${esc(l.x)}</p><small>${mine ? 'From you' : `From ${esc(G.P(D, l.f).name)}`}, round ${l.r}</small></div></div>` : `<div class="old${mine ? ' me' : ''}"><p>${esc(l.x)}</p><small>${mine ? 'You' : esc(G.P(D, l.f).name)}, round ${l.r}</small></div>` }
function seen(id) { const L = unread(id); if (!L.length) return; for (const l of L) l.s = 1; link.send({ t: 'seen', f: id }); drawNews(); cash() }
function mailIn(m) {
  const l = m.new && m.L.find(l => l.id === m.new), s = sheet; post = m.L; if (screen !== 'game' || !D) return
  if (l && l.f === you) { if (s && s.k === 'write' && s.id === l.t && s.sent) { delete drafts[l.t]; shut(); tell(`Sent to ${G.P(D, l.t).name}.`); play('card'); flight($('.mine .pic'), $(`#tops [data-p="${l.t}"]`)) } }
  else if (l) { play('mail'); buzz([14, 60, 14]); if (!(s && (s.k === 'read' || s.k === 'write') && s.id === l.f)) tell(`Mail from ${G.P(D, l.f).name}.`) }
  cash(); drawNews(); if (sheet && ['say', 'mailbox', 'read', 'write'].includes(sheet.k)) drawSheet()
  const b = l && l.f !== you && $('#nw .lt'); if (b) flight($(`#tops [data-p="${l.f}"]`), b, b)
}
function flight(from, to, el) { // the envelope itself, from whoever wrote it to where it lands
  if (!from || !to || !to.animate || matchMedia('(prefers-reduced-motion:reduce)').matches) return; const at = q => { const r = q.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2] }, a = at(from), b = at(to), o = { duration: 850, easing: 'cubic-bezier(.3,.9,.3,1)' }
  if (el) { el.animate([{ transform: `translate(${a[0] - b[0]}px,${a[1] - b[1]}px) scale(1.9) rotate(-10deg)`, opacity: 0 }, { opacity: 1, offset: .2 }, { transform: 'none', opacity: 1 }], o); el.classList.add('glow'); return }
  const d = document.createElement('div'); d.className = 'flyer'; d.innerHTML = ENV; d.style.cssText = `left:${a[0]}px;top:${a[1]}px`; $('#fx').append(d); d.animate([{ transform: 'translate(-50%,-50%) scale(.5)', opacity: 0 }, { transform: `translate(calc(-50% + ${(b[0] - a[0]) * .3}px),calc(-50% + ${(b[1] - a[1]) * .3}px)) scale(1.6) rotate(-8deg)`, opacity: 1, offset: .35 }, { transform: `translate(calc(-50% + ${b[0] - a[0]}px),calc(-50% + ${b[1] - a[1]}px)) scale(.6)`, opacity: 0 }], o).onfinish = () => d.remove()
}
function inked() { // what's on the paper decides what the button says
  const s = sheet, el = $('#wr'); if (!s || !el) return; const x = el.value.trim(), m = me(), left = el.maxLength - el.value.length; $('#left').textContent = left <= 40 ? `${left} left` : ''
  if (s.k === 'write') { const b = $('#sh [data-a=post]'); b.disabled = !x || !!s.sent; b.textContent = s.sent ? 'Sending\u2026' : 'Send it'; put($('#lt'), (L => L.length ? `<div class="pile">${L.map(l => letter(l)).join('')}</div>` : '')(thread(s.id).reverse())); seen(s.id); return }
  const poor = !m || m.out || m.cash < G.NOTICE, b = $('#sh [data-a=print-ad]'); b.disabled = !x || poor || !!s.sent; b.textContent = s.sent ? 'Printing\u2026' : `Print it for ${m$(G.NOTICE)}`; const c = $('#purse'); c.className = poor ? 'bad' : ''; c.textContent = !m || m.out ? 'You\u2019re out of money.' : poor ? `You only have ${m$(m.cash)}.` : `You have ${m$(m.cash)}.`
}
function sending(o) { // the paper stays where it is until the table has really got it
  if (!link || !link.send(o)) return tell('Not connected right now. Try again in a second.')
  const s = sheet; s.sent = true; inked(); setTimeout(() => { if (sheet === s && s.sent) { s.sent = null; inked(); tell('No answer from the game yet. Try again.') } }, 6000)
}
// ---------- the chat ----------
// Above your own bar, on the left: a small button, and beside it what was just said, straight on the night behind it and gone again after a few seconds. The button opens the last lines and a place to type. (The owner: "something small and transparent in the bottom left above the player icon would be a good addition")
let talk = null // the last lines, or null at a table that doesn't know the chat (a phone on version 43 is hosting)
let heardTo = 0, typing = false /* or { pc, h }: on a computer or not, and how high the screen was before the keyboard */, mine2 = '' /* what's being typed */, saying = null /* on its way to the table */, lnT, sayT, chatShut = 0
const chatHere = () => !!talk && !!link && (link.kind !== 'solo' || __TRY__) && store.get('chat', true), kbd = () => window.CL_TEST && window.__vv || window.visualViewport, mouse = matchMedia('(hover:hover) and (pointer:fine)')
const lineOf = l => { const p = D && G.P(D, l.w); return `<b style="--c:${p ? col(p) : 'var(--m)'}">${l.w === you ? 'You' : esc(l.n)}</b> <bdi>${esc(l.x)}</bdi>` }
function talkIn(m) {
  const k = link.kind + (link.code || '')
  if (m.t === 'talk') { const o = store.get('talk'), last = m.L.length ? m.L[m.L.length - 1].id : 0; talk = m.L; heardTo = o && o.c === k && o.id <= last ? o.id : last; store.set('talk', { c: k, id: heardTo }) } // somebody new isn't shown what was said before they came, but it's there when they open it
  else if (talk) { talk.push(m.l); if (talk.length > 40) talk.shift(); if (m.l.w === you && saying) { saying = null; clearTimeout(sayT) } }
  if (screen === 'game' && D) { placeChat(); if (typing) chatLog(); lines() }
}
function lines() { // what was said since the last time, as soon as somebody can see it
  clearTimeout(lnT); const box = $('#chat .lns'); if (!box || !talk || !link) return; const L = talk.filter(l => l.id > heardTo); if (!L.length) return
  if (document.visibilityState !== 'visible' || sheet || $('#chat').hidden && chatHere()) { lnT = setTimeout(lines, 500); return }
  heardTo = L[L.length - 1].id; store.set('talk', { c: link.kind + (link.code || ''), id: heardTo }); if (!chatHere()) return; if (L.some(l => l.w !== you)) play('say'); if (typing) return
  const max = wide() ? 5 : innerHeight < 700 ? 2 : 3
  for (const l of L.slice(-max)) { const d = document.createElement('p'); d.innerHTML = lineOf(l); box.append(d); setTimeout(() => d.classList.add('go'), 8000 + l.x.length * 45); setTimeout(() => d.remove(), 8700 + l.x.length * 45) }
  while (box.children.length > max) box.firstChild.remove()
}
function chatLog() { const el = $('#chat .clog'); if (!el) return; const low = el.scrollHeight - el.scrollTop - el.clientHeight < 30; put(el, talk.map(l => `<p>${lineOf(l)}</p>`).join('')); el.hidden = !talk.length; if (low || !el._was) el.scrollTop = el.scrollHeight; el._was = true }
const logHigh = n => { const c = $('#chat .clog'), h = Math.max(0, Math.round(n)) + 'px'; if (c && c.style.maxHeight !== h) { c.style.maxHeight = h; c.scrollTop = c.scrollHeight } } // the newest line stays the one you see
function placeChat() {
  const el = $('#chat'); if (!el || !D) return; const g = $('#game'), on = chatHere() && !holding() && !aim && (!$('#over').innerHTML || !!$('.solo')), box = $('#chat .cbox'); el.hidden = !on; g.classList.toggle('tk', on); if (!on) { if (typing) closeChat(); return }
  const at = q => { const e = $(q); return e && e.offsetHeight ? e.getBoundingClientRect() : null }, G0 = g.getBoundingClientRect(), low = $('.solo') ? at('.solo') : $('#card').firstElementChild ? at('#card') : at('#dock'), t = at('#tops'), w = wide(), st = el.style, v = kbd(), edge = v ? Math.min(innerHeight, v.offsetTop + v.height) : innerHeight, room = low ? low.top - (t ? t.bottom : 0) - 16 : 0
  const col2 = w && low && room > 48; el.classList.toggle('open', typing); el.classList.toggle('sidec', !!col2); el.classList.remove('kb', 'up'); st.left = st.right = st.top = st.bottom = ''; if (!low) return
  $('#chat>button').hidden = !you || typing; if (!typing && box.firstChild) put(box, '')
  const above = w ? (col2 ? G0.bottom - low.top + 8 + 'px' : `calc(var(--sb) + ${10 + ['#park', '#peek'].reduce((n, q) => n + ($(q).firstElementChild ? $(q).offsetHeight + 8 : 0), 0)}px)`) : $('#vw').style.bottom
  if (typing && typing.pc) { st.bottom = above; return logHigh(Math.min(190, innerHeight * .5 - 90)) }
  if (typing) { // on a phone at the top, under the other players, like a letter. A keyboard takes the bottom half, and many phones don't say that it's there (full screen on Android): in version 44 this stood at the bottom and went behind it (the owner: "it goes back under your keyboard and you can't see what your typing")
    const y = v ? v.offsetTop : 0, end = Math.min(y + typing.h * (w ? .4 : .46), edge - 6), top = Math.max(y + 6, Math.min(w || !t ? y + 8 : t.bottom + 8, end - 112)); el.classList.add('kb'); st.top = top - G0.top + 'px'; st.bottom = 'auto'; return logHigh(Math.min(124, end - top - 52))
  }
  st.bottom = above; if (!w) { const c = !$('#clk').hidden; st.right = `calc(var(--sr) + ${c ? 158 : 62}px)`; if (innerWidth - 62 - (c ? 158 : 62) < 150) { el.classList.add('up'); st.right = 'calc(var(--sr) + 62px)' } } else if (!col2) st.right = innerWidth - low.left + 8 + 'px'
}
function openChat() { // the keyboard may only come up right after a tap, so this has to happen at once
  if (!chatHere() || !you || typing) return; unpeek(); typing = { pc: pressed ? pressed === 'mouse' : mouse.matches, h: innerHeight }; heardTo = talk.length ? talk[talk.length - 1].id : heardTo; $('#chat .lns').innerHTML = ''; play('step')
  $('#chat .cbox').innerHTML = `<div class="clog scroll"></div><div class="crow"><input id="tx" maxlength="${SAID}" placeholder="Say it to everybody" aria-label="Your message to everybody" enterkeyhint="send" autocomplete="off" autocapitalize="sentences"><button data-a="chat-go" aria-label="Send">${icon('next')}</button></div>`
  const i = $('#tx'); i.value = mine2; chatLog(); placeChat(); chatLog(); i.focus({ preventScroll: true }); i.setSelectionRange(i.value.length, i.value.length)
}
function closeChat() { if (!typing) return; typing = false; chatShut = closedAt = Date.now(); const i = $('#tx'); if (i) i.blur(); const b = $('#chat .cbox'); if (b) b.innerHTML = ''; placeChat() }
function sayIt() {
  const i = $('#tx'); if (!i) return; const x = i.value.trim(); if (!x) return closeChat(); if (saying) return; if (!link || !link.send({ t: 'talk', x })) return tell('Not connected right now. Try again in a second.')
  saying = x; mine2 = i.value = ''; clearTimeout(sayT); sayT = setTimeout(() => { if (saying) { unsent(); tell('That didn\u2019t go out. It\u2019s still in the chat.') } }, 5000); if (typing.pc) i.focus(); else closeChat() // on a phone the keyboard hides half the game, so it goes away again
}
function unsent() { if (!saying) return; clearTimeout(sayT); mine2 = saying; saying = null; const i = $('#tx'); if (i && !i.value) i.value = mine2 }
let pressed = '' // mouse, touch or pen: what the last press was made with. A phone's own word for what it has isn't always right
document.addEventListener('pointerdown', e => { pressed = e.pointerType; if (typing && !e.target.closest('#chat')) closeChat() }, true)
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') lines() })
if (window.visualViewport) for (const t of ['resize', 'scroll']) visualViewport.addEventListener(t, () => { if (typing) placeChat() })
// the notice: a card like the news, once in the middle of the screen for everybody, then a mark in the strip for as long as it's up
const adDoor = () => { const m = me(), no = !m || m.out; return `<button class="adv" data-a="notice" ${no ? 'disabled' : ''}><b>Public notice</b><small>${no ? 'You\u2019re out of money.' : 'Everybody sees it.'}</small><em>${m$(G.NOTICE)}</em></button>` }
const ad = n => { const p = G.P(D, n.who); return `<div class="ad"><h4>Public notice</h4><div class="bdy">${img(p)}<p>${esc(n.x)}</p></div><small><span>${m$(G.NOTICE)}</span>Paid for by ${n.who === you ? 'you' : esc(p.name)}</small></div>` }
const adKey = n => 'ad' + (D.began || 0) + ':' + n.id, adsSeen = new Set(store.get('ads', []))
function printed(n) { adsSeen.add(adKey(n)); store.set('ads', [...adsSeen].slice(-12)); play('card'); buzz([15, 30, 15]); fx('mail paper', ad(n), G.reading(n.x)) }
function missed() { // somebody who wasn't looking still gets to see it once
  if (screen !== 'game' || !D || D.phase !== 'play' || busy || document.visibilityState !== 'visible') return; const n = (D.notices || []).find(n => n.who !== you && !adsSeen.has(adKey(n))); if (n && !sheet) { printed(n); setTimeout(missed, G.reading(n.x)) }
}
document.addEventListener('visibilitychange', () => setTimeout(missed, 700))

// ---------- sheets ----------
let shAt = null
const CALM = 320; let openedAt = 0, closedAt = 0, cardAt = 0, mainAt = 0, mainIs = '' // for a moment after something opens or closes, a second tap of the same thumb does nothing: it was meant for what was there before
function open(s) { sheet = s; shAt = null; openedAt = Date.now(); drawSheet(); drawPark() }
// A trade can be put down to look at the board, and picked up again just as it was. While it's down, cities can be tapped straight into it.
let parked = null
const parks = s => !!s && screen === 'game' && (s.k === 'trade' && !!(picks && picks.to) || s.k === 'offer')
function park() { if (!parks(sheet)) return; if (sheet.k === 'trade') parked = sheet; shut(); play('step') }
function unpark(b) { const id = b && b.dataset && +b.dataset.id; if (!id && !parked) return; const p = id ? { k: 'offer', id } : parked; if (!id) parked = null; unpeek(); play('step'); open(p) }
// The bars above the panel at the bottom: a trade of yours that's been put down, and every offer you haven't answered yet, so an offer can't get lost however it was closed
function drawPark() {
  const el = $('#park'); if (!el || !D) return
  if (parked && (D.phase !== 'play' || !picks || !G.P(D, picks.to) || G.P(D, picks.to).out)) parked = null
  const few = s => [s.cash ? m$(s.cash) : '', ...s.lots.map(i => B[i].n), s.pass ? 'a customs pass' : '', ...(s.cards || []).map(k => G.arm(k).t), s.any ? nCards(s.any) : '', ...Object.keys(s.stay || {}).map(g => `${stays(s.stay[g])} in ${G.GROUPS[g]}`)].filter(Boolean).join(', ')
  const bar = (o, t, get, give, id) => `<div class="panel pkd${id ? ' ask' : ''}" data-a="unpark"${id ? ` data-id="${id}"` : ''} role="button" aria-label="Bring the trade back"><i class="grab"></i>${img(o)}<span class="n">${t}<small>You get ${few(get) || (id ? 'nothing' : 'nothing yet')}. You give ${few(give) || (id ? 'nothing' : 'nothing yet')}.</small></span><button class="iconb flat" data-a="unpark"${id ? ` data-id="${id}"` : ''} aria-label="Bring it back">${icon('up')}</button></div>`
  const L = sheet ? [] : waiting().filter(t => !(parked && picks && picks.re === t.id)).slice(-2)
  put(el, L.map(t => { const o = G.P(D, t.from); return bar(o, `${esc(o.name)} ${t.re ? 'wants something different' : 'offers a trade'}`, t.give, t.get, t.id) }).join('') + (parked && !sheet ? bar(G.P(D, picks.to), `Trade with ${esc(G.P(D, picks.to).name)}`, picks.get, picks.give) : '')); placePeek()
}
// swiping: down on the top of the panel puts it away, up on the bar brings it back
app.addEventListener('pointerdown', e => {
  const bar = e.target.closest('.pkd'), hd = e.target.closest('.sheet.put header'), box = bar || hd && hd.parentElement; if (!box || !bar && e.target.closest('button')) return
  const y0 = e.clientY, t0 = e.timeStamp; let d = 0; box.style.animation = 'none'; try { box.setPointerCapture(e.pointerId) } catch {}
  const mv = v => { d = v.clientY - y0; box.style.transform = `translateY(${bar ? Math.max(-70, Math.min(10, d)) : Math.max(0, d)}px)` }
  const up = v => { box.removeEventListener('pointermove', mv); box.removeEventListener('pointerup', up); box.removeEventListener('pointercancel', up); const fast = Math.abs(d) / Math.max(1, v.timeStamp - t0) > .5; if (v.type === 'pointerup' && (bar ? d < -22 : d > 90 || fast && d > 24)) { swiped = Date.now(); bar ? unpark(bar) : park() } else { box.style.transition = 'transform .18s'; box.style.transform = ''; setTimeout(() => (box.style.transition = ''), 200) } }
  box.addEventListener('pointermove', mv); box.addEventListener('pointerup', up); box.addEventListener('pointercancel', up)
})
let swiped = 0
function shut() { const was = sheet; let up = was && was.k === 'hand' && $('.held'); sheet = null; if (was) closedAt = Date.now(); const h = $('#sh'); if (up) { up.classList.add('down'); up.classList.remove('still'); app.append(up); setTimeout(() => up.remove(), 330) } if (h) put(h, ''); if (was && was.k === 'hand' && screen === 'game') setTimeout(render); if (was && screen === 'game') { drawPark(); setTimeout(offers); setTimeout(missed, 500) } }
// ---- offers. (The owner: "looks like sometimes trades don't go through". They were counted per page, not per game, so a second game could hide them; the screen closed on a tap that was never sent; and once closed there was no way back.)
const told = new Set(), tkey = t => (D.began || 0) + ':' + t.id, waiting = () => D && D.phase === 'play' && you ? D.trades.filter(t => t.to === you) : []
function offers() { // An offer never opens by itself. It used to, and landed right under a thumb on its way to Roll: the first tap hit "Make a different offer", the second "Send the offer", and that was a trade nobody had chosen. (The owner: "check if there's a way players are accidentally doing trades".) It knocks, and waits in a bar above the buttons
  if (screen !== 'game') return
  for (const t of waiting()) if (!told.has(tkey(t))) { told.add(tkey(t)); play('offer'); buzz([18, 70, 18]); if (sheet) tell(`${G.P(D, t.from).name} offers you a trade. It\u2019s waiting above your buttons.`) }
  drawPark()
}
const terms = (a, b) => JSON.stringify([a, b].map(s => [s.cash || 0, [...s.lots].sort((x, y) => x - y), s.pass || 0, Object.entries(s.stay || {}).filter(e => e[1]).sort(), [...s.cards || []].sort(), s.any || 0]))
function send(a) { // an offer or an answer: the screen stays until the table has really got it
  if (!link || !link.send({ t: 'a', a })) return tell('Not connected right now. Try again in a second.')
  const s = sheet; if (!s) return; s.sent = a.t; s.last = lastMine(S); drawSheet(); setTimeout(() => { if (sheet === s && s.sent) { s.sent = null; drawSheet(); tell('No answer from the game yet. Try again.') } }, 6000)
}
const lastMine = s => Math.max(0, ...s.trades.filter(t => t.from === you).map(t => t.id))
function settled(s) { 
  if (sheet && sheet.k === 'notice' && sheet.sent && (s.notices || []).some(n => n.who === you && n.id !== sheet.last)) { delete drafts['*']; return shut() } // it's in print
  if (!sheet || !(sheet.k === 'offer' ? !s.trades.some(t => t.id === sheet.id) : sheet.sent === 'offer' && lastMine(s) > sheet.last)) return
  const t = sheet.k === 'offer' && D && D.trades.find(t => t.id === sheet.id); shut(); if (t && s.trades.some(q => q.from === t.from && q.to === you)) tell(`${G.P(D, t.from).name} changed the offer. Have another look.`)
}
const same = () => shAt === sheet.k + (sheet.i ?? sheet.id ?? '')
const wrap = (t, body, fixed = '', head = '') => `<div id="shade" class="${same() ? 'still' : ''}" data-a="shade"><div class="sheet panel${parks(sheet) ? ' put' : ''}" role="dialog" aria-label="${t.replace(/<[^>]*>/g, '')}">${head || `<header>${parks(sheet) ? '<i class="grab"></i>' : ''}<h2 class="big">${t}</h2>${parks(sheet) ? `<button class="btn sm look" data-a="park">See the board</button>` : ''}<button class="iconb" data-a="shut" aria-label="Close">${icon('close')}</button></header>`}<div class="in"${fixed ? ' style="padding-bottom:6px"' : ''}>${body}</div>${fixed ? `<div class="fixed">${fixed}</div>` : ''}</div></div>`
const shutB = `<button class="iconb" data-a="shut" aria-label="Close">${icon('close')}</button>`
const tile = (i, x = '') => `<span class="ct on" style="background-image:url(${badge(i, 160)})" ${x}><span>${B[i].n}</span></span>`
const setsOf = L => { const seen = new Set(), out = []; for (const i of L) { const f = G.family(i); if (!seen.has(f[0])) { seen.add(f[0]); out.push(f) } } return out }
const setHead = (f, id) => { const n = f.filter(j => D.lots[j] && D.lots[j].o === id).length; return `<h5><i class="dotc"></i>${familyName(f[0])}<small class="${n === f.length ? 'full' : ''}">${f.length < 2 ? '' : n === f.length ? 'Full set' : `${id === you ? 'you have' : 'has'} ${n} of ${f.length}`}</small></h5>` }
const elsewhere = j => { const q = D.lots[j] && G.P(D, D.lots[j].o); return `<div class="ct away">${B[j].n}<small>${q ? `${disc(q)}${q.id === you ? 'you' : esc(q.name)}` : 'for sale'}</small></div>` } // the rest of a set, and who has it
const slim = (f, id, picked, k) => { // k: the side being filled in, or nothing when it's only being shown
  const own = f.filter(j => D.lots[j] && D.lots[j].o === id && (k || picked.includes(j))), rest = f.filter(j => !own.includes(j)), full = f.length > 1 && f.every(j => D.lots[j] && D.lots[j].o === id)
  return `<div class="slim" style="${xy(f[0])}">${own.map(i => { const on = picked.includes(i), L = D.lots[i], x = `<i style="background-image:url(${badge(i, 160)})"></i><span>${B[i].n}${L.m ? '<small>mortgaged</small>' : k && !G.canTrade(D, id, i) ? '<small>built on</small>' : ''}</span>`; return k ? `<button class="sl${on ? ' on' : ''}" data-a="t-lot" data-k="${k}" data-i="${i}" aria-pressed="${on}" ${G.canTrade(D, id, i) ? '' : 'disabled'}>${x}</button>` : `<div class="sl">${x}</div>` }).join('')}${full && k ? '<div class="rest"><b>Full set</b></div>' : rest.length ? `<div class="rest">${rest.map(j => { const q = D.lots[j] && G.P(D, D.lots[j].o); return `<span>${B[j].n}${q ? disc(q) : ''}</span>` }).join('')}</div>` : ''}</div>` // a city without a marker is still for sale
}
const sideTxt = (s, free, arms = '') => { const L = []; if (s.cash) L.push(`<div class="big" style="font-size:26px">${m$(s.cash)}</div>`); for (const f of setsOf(s.lots)) L.push(slim(f, D.lots[s.lots.find(i => f.includes(i))].o, s.lots)); if (s.pass) L.push(`<div style="display:flex;gap:6px;align-items:center;font-weight:600;font-size:14px">${icon('pass')}Customs pass</div>`); if (arms) L.push(arms); if (free) L.push(free); return L.join('') || '<div class="muted">Nothing</div>' }
// Arsenal cards in a trade: yours by name, theirs only by number, because nobody knows what somebody else holds
const nCards = n => n === 1 ? '1 arsenal card' : `${n} arsenal cards`
const armRow = (k, x, a = '') => `<${a ? 'button' : 'div'} class="tkr${x ? ' on' : ''}" ${a}>${stub(k)}<span>${G.arm(k).t}<small>${G.arm(k).x}</small></span></${a ? 'button' : 'div'}>`
const armTxt = (s, who) => (s.cards || []).map(k => armRow(k)).join('') + (s.any ? `<div class="tkr">${'<i class="stub bk"></i>'.repeat(s.any)}<span>${nCards(s.any)}<small>${who}</small></span></div>` : '')
// free stays: "land there n times and pay nothing", for a whole set, as part of a trade
const first = g => B.findIndex(b => b.k === 'lot' && b.g === g), times = n => n === 1 ? 'once' : n === 2 ? 'twice' : `${n} times`, stays = n => `${n} free stay${n > 1 ? 's' : ''}`
const stayIn = (g, by, mine, theirs) => B.map((b, i) => b.k === 'lot' && b.g === g && (theirs.lots.includes(i) || D.lots[i] && D.lots[i].o === by && !mine.lots.includes(i)) ? b.n : '').filter(Boolean) // where, once the trade is done
const stayTxt = (by, mine, theirs) => Object.keys(mine.stay || {}).map(g => `<div class="sty on" style="${xy(first(+g))}">${icon('stay')}<span>${stays(mine.stay[g])}<small>${stayIn(+g, by, mine, theirs).join(', ')}</small></span></div>`).join('')
const fills = (id, t) => { const has = j => t.lots.includes(j) || D.lots[j] && D.lots[j].o === id; return [...new Set(t.lots.filter(i => B[i].k === 'lot' && G.family(i).every(has)).map(i => B[i].g))] } // the sets this would complete
const setNote = (id, t) => { const c = { lots: { ...D.lots } }; for (const i of t.lots) c.lots[i] = { ...c.lots[i], o: id }; const k = [...new Set(t.lots.filter(i => G.family(i).length > 1 && G.family(i).every(j => c.lots[j] && c.lots[j].o === id)).map(familyName))]; return k.join(' and ') }
const setLine = (i, id) => { const f = G.family(i).filter(j => !(D.lots[j] && D.lots[j].o === id)); const by = {}; for (const j of f) (by[D.lots[j] ? D.lots[j].o : ''] ||= []).push(B[j].n); return Object.keys(by).sort().map(o => o ? `${o === you ? 'You have' : esc(G.P(D, o).name) + ' has'} ${by[o].length > 1 && by[o].length === G.family(i).length - 1 ? 'the other two' : by[o].join(' and ')}` : `${by[o].join(' and ')} for sale`).join(', ') }
function drawSheet() {
  const s = sheet, m = me(); let h = ''; if (!s) return
  if ((s.k === 'write' || s.k === 'notice') && same() && $('#wr')) return inked() // never redrawn while somebody is writing: news from the table must not take the words or the keyboard away
  if (s.k === 'paper') { const n = (D.news || []).find(n => n.k === s.n.k && n.g === s.n.g && n.who === s.n.who); if (!n) return shut(); h = `<div id="shade" class="mid${same() ? ' still' : ''}" data-a="shut"><div class="mail paper" role="dialog" aria-label="Late news">${paper(n, n.k === 'fog' ? 'Until everybody\u2019s had a turn' : n.till > D.round ? `Until the end of round ${n.till}` : 'Until this round is over')}</div></div>` } // the owner: "make it so you can tap the news indicator and see the card"
  if (s.k === 'space') {
    const i = s.i, b = B[i], L = D.lots[i], o = L && G.P(D, L.o)
    if (!b.p) h = wrap(b.n, `<p>${aside[b.k](m)}</p>`, '', pcard(i, false, shutB))
    else {
      const own = o && o.id === you, act = own ? lotBtns(i, 1) : '', line = b.k === 'svc' ? '' : setLine(i, o ? o.id : you)
      h = wrap(b.n, `<div class="bid">${o ? img(o) : ''}<p style="flex:1">${o ? `<b>${own ? 'You own' : esc(o.name) + ' owns'} it</b>${L.m ? ', but it\u2019s mortgaged, so no rent.' : L.l ? `, with a ${G.LEVELS[L.l].toLowerCase()}.` : '.'}` : `<b>For sale at ${m$(b.p)}.</b>`}${b.k !== 'lot' ? '' : o && G.hasSet(D, o.id, i) ? ` Each step up costs ${m$(b.b)}.` : ` Whoever owns all three can build, at ${m$(b.b)} a step.`}${line ? `<br><span class="muted">${line}.</span>` : ''}</p></div>${rentTable(i)}`, act || (o && !own && m && !m.out && D.phase === 'play' && !D.auction && G.canTrade(D, o.id, i) ? btn('trade-for', 'Offer a trade for it', 'hot', `data-i="${i}"`) : ''), pcard(i, false, shutB))
    }
  }
  if (s.k === 'player') { const p = G.P(D, s.id), L = G.lotsOf(D, p.id); h = wrap(esc(p.name), `${D.opts.teams ? `<p>${teamTag(p)} <b>${G.TEAMS[p.team]}</b>${G.mates(D, p.id, you) ? '. Your partner: no rent between you, and you win together' : `, with ${esc((G.mate(D, p.id) || {}).name || 'nobody')}`}.</p>` : ''}${D.goals && D.goals[p.id] && D.phase === 'play' ? `<p>${icon('goal')} Did a secret goal in round ${D.goals[p.id].r}: <b>${G.goalOf(D.goals[p.id].k).t}</b>.</p>` : ''}<p class="muted">${p.out ? 'Out of the game.' : `${m$(p.cash)} in cash, worth ${m$(G.worth(D, p.id))} in all.${p.auto ? ' Away right now, so the computer is playing for them. Their seat is kept.' : p.away ? ' Away right now. Their seat is kept.' : p.bot ? p.was ? ' They left the game, so the computer is playing for them.' : ' A computer player.' : ''}`}</p>${G.staysOf(D, p.id).map(s => `<p class="fre">${icon('stay')}<span>${stays(s.n)} in ${s.c.map(i => B[i].n).join(', ')}</span></p>`).join('')}${L.length ? setBoxes(p.id) : p.out ? '' : '<p>No cities yet.</p>'}`, m && !m.out && !p.out && D.phase === 'play' ? canWrite(p) ? `<div class="row">${btn('letter', 'Write a letter', '', `data-id="${p.id}"`)}${btn('trade-with', 'Offer a trade', 'hot', `data-id="${p.id}"`)}</div>` : btn('trade-with', 'Offer a trade', 'hot', `data-id="${p.id}"`) : canWrite(p) ? btn('letter', 'Write a letter', '', `data-id="${p.id}"`) : '') }
  if (s.k === 'lots') {
    const L = G.lotsOf(D, you), due = D.dues[0] && D.dues[0].who === you ? D.dues[0] : null
    h = wrap('My cities', `${due ? `<p class="${m.cash < due.n ? 'bad' : 'good'}">${m.cash < due.n ? `You need ${m$(due.n - m.cash)} more.` : 'That\u2019s enough to cover it.'}</p>` : `<p class="muted">${m$(m.cash)} in cash, worth ${m$(G.worth(D, you))} in all.</p>`}${L.length ? setBoxes(you, 1) + `<p class="muted" style="font-size:14px">Own all three cities in a set to build there, and keep the three even as you go. Selling a step gives half back. A mortgage pays half the price and stops the rent.</p>` : '<p>Nothing yet. Land on a city nobody owns and buy it.</p>'}`, due && m.cash >= due.n ? btn('settle', `Pay ${m$(due.n)}`, 'go lg') : '')
  }
  if (s.k === 'trade') h = tradeSheet()
  if (s.k === 'mine') { const t = D.trades.find(t => t.id === s.id); if (!t) return shut(); const o = G.P(D, t.to); h = wrap(`Your offer to ${esc(o.name)}`, `<p class="muted">${o.away ? `${esc(o.name)} is away right now. The offer waits for them.` : `${esc(o.name)} hasn\u2019t answered yet.`}</p><div class="duo"><div class="side2" style="--c:${col(o)}"><h4>${img(o)}<span>You get</span></h4>${sideTxt(t.get, stayTxt(o.id, t.get, t.give), armTxt(t.get, `${esc(o.name)} picks which`))}</div><div class="side2" style="--c:${col(m)}"><h4>${img(m)}<span>You give</span></h4>${sideTxt(t.give, stayTxt(you, t.give, t.get), armTxt(t.give))}</div></div>`, btn('take-back', 'Take it back', '', `data-id="${t.id}"`)) }
  if (s.k === 'offer') { const t = D.trades.find(t => t.id === s.id); if (!t) { shut(); return } told.add(tkey(t)); const f = G.P(D, t.from), n1 = setNote(you, t.give), n2 = setNote(f.id, t.get), bad = G.tradeProblem(D, t, you), gone = (t.get.cards || []).slice(), free = (D.hand || []).map((k, i) => [k, i]).filter(([k]) => { const j = gone.indexOf(k); return j < 0 || (gone.splice(j, 1), false) }), pk = s.pick = (s.pick || []).filter(i => free.some(x => x[1] === i)), few2 = t.get.any && pk.length !== t.get.any; h = wrap(`${esc(f.name)} wants to trade`, `<div class="duo"><div class="side2" style="--c:${col(f)}"><h4>${img(f)}<span>You get</span></h4>${sideTxt(t.give, stayTxt(f.id, t.give, t.get), armTxt(t.give))}</div><div class="side2" style="--c:${col(m)}"><h4>${img(m)}<span>You give</span></h4>${sideTxt(t.get, stayTxt(you, t.get, t.give), (t.get.cards || []).map(k => armRow(k)).join('') + (t.get.any ? `<p class="hint">${t.get.any === 1 ? 'One of your cards. Pick which:' : `${t.get.any} of your cards. Pick which:`}</p>${free.map(([k, i]) => armRow(k, pk.includes(i), `data-a="t-hand" data-i="${i}" data-n="${t.get.any}" aria-pressed="${pk.includes(i)}"`)).join('')}` : ''))}</div></div>${n1 ? `<p class="good">This gives you all of ${n1}.</p>` : ''}${n2 ? `<p class="bad">This gives ${esc(f.name)} all of ${n2}.</p>` : ''}${bad ? `<p class="bad">${bad}</p>` : ''}`, `<div class="row">${btn('no', s.sent === 'no' ? 'Sending\u2026' : 'No thanks', '', `data-id="${t.id}" ${s.sent ? 'disabled' : ''}`)}${btn('yes', s.sent === 'yes' ? 'Sending\u2026' : few2 ? t.get.any === 1 ? 'Pick a card first' : `Pick ${t.get.any} cards first` : s.sure ? 'Sure? Tap again' : 'Trade', s.sure && !s.sent ? 'go sure' : 'go', `data-id="${t.id}" ${bad || s.sent || few2 ? 'disabled' : ''}`)}</div>${btn('counter', 'Make a different offer', 'quiet', `data-id="${t.id}"`)}`) }
  if (s.k === 'mailbox') { const L = D.players.filter(p => p.id !== you && (canWrite(p) || thread(p.id).length)); h = wrap('Mail', `${L.length ? `<p class="muted">Letters are free, and only the two of you can read them.</p><div class="stack">${L.map(p => { const l = thread(p.id).pop(), n = unread(p.id).length; return `<button class="seat lrow" style="--c:${col(p)};--h:58px" data-a="letter" data-id="${p.id}">${img(p)}<span class="n">${esc(p.name)}<small>${l ? (l.f === you ? 'You: ' : '') + esc(l.x) : 'No letters yet'}</small></span>${n ? `<i class="cnt">${n}</i>` : icon('next')}</button>` }).join('')}</div>` : '<p>There\u2019s nobody else here to write to. The computer doesn\u2019t read mail.</p>'}<p class="muted" style="margin-top:4px">Or tell everybody at once.</p>${adDoor()}`) }
  if (s.k === 'read') { // the new ones lie open on top, whatever was said before is under them
    const p = G.P(D, s.id), L = thread(s.id).reverse(); if (!p || !L.length) return shut(); s.open ||= new Set(); for (const l of unread(s.id)) s.open.add(l.id); if (!s.open.size) s.open.add(L[0].id); seen(s.id); const open = L.filter(l => s.open.has(l.id)), rest = L.filter(l => !s.open.has(l.id))
    h = wrap('', `${open.map(l => letter(l, true)).join('')}${rest.length ? `<div class="pile">${rest.map(l => letter(l)).join('')}</div>` : ''}`, canWrite(p) ? `<div class="row">${m && !m.out && !p.out && D.phase === 'play' ? btn('trade-with', 'Offer a trade', '', `data-id="${p.id}"`) : ''}${btn('write', 'Write back', 'hot', `data-id="${p.id}"`)}</div>` : `<p class="muted">${esc(p.name)} has left the game.</p>`, `<header>${img(p)}<h2 class="big">${esc(p.name)}</h2>${shutB}</header>`)
  }
  if (s.k === 'write') { const p = G.P(D, s.id); if (!p) return shut(); seen(s.id); h = wrap('', `<div class="airm"><div><textarea id="wr" data-to="${p.id}" rows="4" maxlength="${LETTER}" placeholder="Write to ${esc(p.name)}\u2026" aria-label="Your letter to ${esc(p.name)}" enterkeyhint="send" autocapitalize="sentences">${esc(drafts[p.id] || '')}</textarea><small id="left"></small></div></div>${btn('post', 'Send it', 'hot lg', `data-id="${p.id}"`)}<p class="muted">Only ${esc(p.name)} can read it. Mail is free.${p.away ? ` ${esc(p.name)} is away right now, so it waits.` : ''}</p><div id="lt"></div>`, '', `<header>${img(p)}<h2 class="big">To ${esc(p.name)}</h2>${shutB}</header>`).replace('class="sheet', 'class="sheet tall') }
  if (s.k === 'notice') h = wrap('Tell everybody', `<div class="paper typed"><div class="ad"><h4>Public notice</h4><div class="bdy">${img(m)}<textarea id="wr" data-to="*" rows="3" maxlength="${G.WORDS}" placeholder="What should everybody know?" aria-label="Your public notice" enterkeyhint="done" autocapitalize="sentences">${esc(drafts['*'] || '')}</textarea></div><small><span id="left"></span>Paid for by ${esc(m.name)}</small></div></div><p class="price">${icon('cash')}<span>Costs <b>${m$(G.NOTICE)}</b><small id="purse"></small></span></p>${btn('print-ad', '', 'hot lg')}<p class="muted">Everybody sees it, printed like the news. It stays up until the end of the next round.</p>`).replace('class="sheet', 'class="sheet tall')
  if (s.k === 'ad') { const n = (D.notices || []).find(n => n.id === s.id); if (!n) return shut(); h = `<div id="shade" class="mid${same() ? ' still' : ''}" data-a="shut"><div class="mail paper" role="dialog" aria-label="Public notice">${ad(n)}</div></div>` }
  if (s.k === 'say') h = wrap('Say something', `${post ? `<div class="posts"><button class="airm" data-a="mailbox"><div><b>Mail</b><small>To one player. Free.</small></div>${senders().length ? `<i class="badge">${senders().reduce((n, x) => n + x[1], 0)}</i>` : ''}</button>${adDoor()}</div>` : ''}<div class="faces">${FACE.map((_, n) => `<button data-a="say" data-n="${n + FACES}" aria-label="${SAYS[n + FACES]}"><img alt="" draggable="false" src="${picture(FACE, n)}"></button>`).join('')}</div><div class="lines">${LINE.map((_, n) => `<button data-a="say" data-n="${n}"><img alt="" draggable="false" src="${picture(LINE, n)}">${SAYS[n]}</button>`).join('')}</div>`)
  if (s.k === 'menu') { // a house at night: upstairs every window is a switch, lit when it's on, and downstairs are the doors to everything else. (The owner: "clean up the settings tab, it looks a little too webpagey")
    const at = screen !== 'home' && link, w = (a, t, ic, on, say) => `<button class="wdw${on ? ' on' : ''}" role="switch" aria-checked="${!!on}" data-a="${a}" aria-label="${say || t}"><i>${icon(ic)}</i><span>${t}<small>${on ? 'On' : 'Off'}</small></span></button>`, d = (a, t, ic) => `<button class="door" data-a="${a}">${icon(ic)}<span>${t}</span></button>`
    const W = [w('sound', 'Sounds', 'sound', sound.on), w('music', 'Music', 'music', music.on), haptic.can && w('buzz', 'Vibration', 'buzz', haptic.on), at && bellable() && w('bell', 'Alerts', 'bell', notify.on), w('follow', 'Follow cam', 'centre', follow, 'Camera follows your piece'), (canFull() || isFull()) && w('full', 'Full screen', 'full', isFull()), at && at.kind !== 'solo' && talk && w('chat-on', 'Chat', 'chat', store.get('chat', true), 'Show the chat')].filter(Boolean)
    const L = [at && d('log', 'What\u2019s happened', 'timer'), d('rules', 'How to play', 'book'), at && at.kind === 'online' && d('share', 'Send the link', 'share'), at && at.kind === 'lan' && link.room && d('lan-add', 'Reconnect a phone', 'scan'), hasGap() && d('fillup', 'Fill the screen', 'full'), at && installable() && d('install', 'Install', 'phone'), !at && d('update', 'Check for updates', 'again')].filter(Boolean)
    h = wrap('Settings', `<div class="house"><div class="wins" style="--n:${W.length};--m:${W.length === 4 ? 4 : 3}">${W.join('')}</div><div class="doors">${L.join('')}</div></div>${at ? `<button class="leave" data-a="leave">${icon('door')}Leave the game</button>` : ''}`)
    if (at && at.kind === 'online') h = h.replace('</h2>', `</h2><span class="tiles" role="img" aria-label="Game code ${at.code}">${[...at.code].map(c => `<i>${c}</i>`).join('')}</span>`)
  }
  if (s.k === 'recap') { // the chart is drawn once the sheet has its width
    const A = awards(D, nm), H = D.hist && D.hist.length > 3; h = wrap('How it went', `${H ? `<p class="lede">${story(D, nm)}</p><div class="chw"></div><p class="rd"></p><div class="key" style="--n:${D.players.length < 4 ? D.players.length : D.players.length === 4 ? 2 : 3}">${D.players.slice().sort((a, b) => a.rank - b.rank).map(p => `<button data-a="r-one" data-id="${p.id}" style="--c:${col(p)}">${img(p)}<span>${nm(p)}<b></b></span></button>`).join('')}</div>` : ''}${A.length ? `<div class="aws">${A.map(([a, b, p, i]) => `<div class="aw">${p ? img(p) : `<i style="background-image:url(${badge(i, 160)})"></i>`}<span><b>${a}</b>${esc(b)}</span></div>`).join('')}</div>` : ''}${D.goals ? `<h5 class="gh">Secret goals</h5><div class="aws">${D.players.slice().sort((a, b) => a.rank - b.rank).filter(p => D.goals[p.id]).map(p => { const g = D.goals[p.id], k = G.goalOf(g.k); return `<div class="aw">${img(p)}<span><b>${k.t}</b>${nm(p)} ${g.r ? `got there in round ${g.r}, for ${m$(k.n)}.` : 'never got there.'}</span></div>` }).join('')}</div>` : ''}`)
  }
  if (s.k === 'log') h = wrap('What\u2019s happened', `<div class="logl">${D.log.slice().reverse().map(l => { const p = l.who && G.P(D, l.who); return `<div>${p ? disc(p) : '<span class="disc" style="--c:#3d3568"></span>'}<span>${esc(l.x)}</span></div>` }).join('')}</div>`)
  if (s.k === 'rules') h = wrap('How to play', rules())
  if (__TRY__ && s.k === 'bench') h = wrap('Try it out', Bench.panel(D, Math.min(118, (Math.min(innerWidth, 540) * (wide() ? .84 : 1) - 72) / 4)), btn('shut', 'Back to the board', 'hot'))
  if (s.k === 'cards') { const w = Math.min(170, (Math.min(innerWidth, 540) * (wide() ? .84 : 1) - 48) / 2); h = wrap('The arsenal', `<p>Landing on a postcard space brings one of these. You can hold ${G.HAND}. Play one a turn, before you roll, or trade them. Whoever gets hit is safe for a full round, and no card can take a city or knock anybody out.</p><div class="deck8">${G.ARMS.map(c => ticket(c.k, w)).join('')}</div>`) }
  if (s.k === 'hand' && !(D.hand || []).length) h = wrap('Your arsenal', `<p>No cards yet. Landing on a postcard space brings one, and you can hold ${G.HAND}.</p>`, btn('cards', 'See all the cards'))
  else if (s.k === 'hand') { const H = D.hand; s.q = H[s.q] !== undefined ? s.q : Math.max(0, H.findIndex(c => !whyNot(c))); h = `<div id="shade" class="hold" data-a="shade"><div class="held">${H.map((x, i) => `<button data-a="pick" data-i="${i}" style="--a:${i - (H.length - 1) / 2};--i:${i}" aria-label="${G.arm(x).t}">${ticket(x, 200)}</button>`).join('')}</div></div>` }
  if (s.k === 'options') {
    const o = D.opts, ro = you !== D.host, opt = (t, k, vals, cur, x) => `<div class="opt"><span>${t}</span>${seg(k, vals, cur, ro)}${x ? `<small>${x}</small>` : ''}</div>`, yes = [[false, 'Off'], [true, 'On']]
    h = wrap('Game options', opt('Length', 'rounds', [[15, 'Short'], [25, 'Medium'], [40, 'Long'], [0, 'To the end']], o.rounds, o.rounds ? `${o.rounds} rounds, then whoever is worth the most wins.` : 'Last one standing. Rents climb after round 15 so it does end.')
      + (link.kind === 'online' ? opt('Pace', 'day', PACES, !!o.day, o.day ? 'It waits for everybody, for as long as it takes, even with the game closed. Nobody is ever played for, rent is paid by itself and there are no auctions. A game is kept for a week after the last turn.' : 'Everyone plays at the same time. All day waits for each person instead, even for hours.') : '')
      + (o.day ? '' : opt('Turn timer', 'timer', TIMERS, o.timer, o.timer ? 'When it runs out the turn moves on: it rolls if you haven\u2019t, buys nothing and ends. It waits during auctions, and a double starts it again.' : 'Everybody takes as long as they like.'))
      + opt('Starting cash', 'cash', G.CASH.map(v => [v, m$(v)]), o.cash, o.auction && !o.day ? 'Less to start with means more auctions.' : '')
      + (o.day ? '' : opt('When someone passes on a city', 'auction', [[true, 'Auction it'], [false, 'Leave it']], o.auction) + opt('Rent', 'ask', [[true, 'Has to be collected'], [false, 'Automatic']], o.ask, o.ask ? 'If the landlord doesn\u2019t ask before the turn ends, the visitor slips away for free.' : 'Everyone pays the moment they land.'))
      + opt('Landing on Layover', 'pot', [[true, 'Wins the fines'], [false, 'Just a rest']], o.pot, o.pot ? 'Taxes, fees and other fines pile up there until somebody lands on it.' : 'Nothing happens there.')
      + (o.day ? '' : opt('Players who are out', 'desk', [[true, 'Run the news'], [false, 'Just watch']], o.desk !== false, o.desk !== false ? 'They take turns picking the headline for the next round.' : 'The news only changes when somebody lands on Late news.'))
      + (bellable() ? `<div class="opt"><span>Notify me on my turn</span><div class="seg" role="radiogroup">${yes.map(([v, t]) => `<button role="radio" aria-checked="${v === notify.on}" class="${v === notify.on ? 'on' : ''}" ${v === notify.on ? '' : 'data-a="bell"'}>${t}</button>`).join('')}</div><small>Only for this phone.</small></div>` : '')
      + `<div class="labs"><h5>Experiments<small>Still being tried out</small></h5>${MODES.map(([k, t, on, off]) => opt(t, k, yes, !!o[k], o[k] ? on : off) + (k === 'arms' && o.arms ? btn('cards', 'See the cards', 'quiet') : '')).join('')}</div>`, btn('shut', 'Done', 'hot'))
  }
  if (s.k === 'intro') { // how you start: your partner, your cities, your goal
    const q = G.mate(D, you), L = D.opts.dealt ? G.lotsOf(D, you).filter(i => B[i].k === 'lot') : [], m = me()
    h = wrap('How you start', `<div class="begin${D.goal && (q || L.length) ? ' two2' : ''}"><div>${q ? `<div class="pairup t${m.team}">${img(m)}${img(q)}<p><b>${G.TEAMS[m.team]}</b>You and ${esc(q.name)}. No rent between you, and you win together.</p></div>` : ''}${L.length ? `<div class="tri">${L.map(i => `<div style="${xy(i)}"><i style="background-image:url(${badge(i, 160)})"></i><b>${B[i].n}</b><small>${m$(B[i].p)}</small></div>`).join('')}</div><p class="muted" style="text-align:center">Yours already. Everybody has three, so somebody may want to trade.</p>` : ''}</div>${D.goal ? goalCard(D.goal) : ''}</div>`, btn('shut', 'Let\u2019s go', 'hot lg'))
  }
  if (s.k === 'goal') h = wrap('Your secret goal', D.goal ? `${goalCard(D.goal)}<p class="muted" style="text-align:center">Nobody else can see it. Have it done when your turn comes round, and the bank pays you.</p>` : '', btn('shut', 'Close'))
  if (s.k === 'piece') h = wrap('Your piece', `${picker('my-token', piece.tk, piece.c, [], true)}<div class="dots">${COLORS.map((c, i) => `<button data-a="my-color" data-c="${i}" class="${piece.c === i ? 'on' : ''}" aria-label="${CNAMES[i]}"><i style="--c:${c}"></i></button>`).join('')}</div>${innerWidth > innerHeight ? '' : '<p class="muted" style="font-size:14px">If a friend already has it, you can pick another before the game starts.</p>'}`, btn('shut', 'Done', 'hot'))
  if (s.k === 'seats') h = joinSheet(s.me)
  if (s.k === 'sure') h = wrap(s.t, `<p>${s.x}</p>`, `<div class="row">${btn('shut', s.no, 'blue')}${btn(s.a, s.yes, 'red')}</div>`)
  if (s.k === 'bell') h = wrap('Hear when it\u2019s your turn?', '<p>You can close the game between turns. Your phone tells you when it\u2019s your turn, or when somebody offers you a trade.</p>', btn('bell', 'Yes, notify me', 'hot lg') + btn('bell-no', 'Not now', 'quiet'))
  if (s.k === 'inst') h = wrap(s.t || 'Put it on your phone', s.h, s.f || '')
  let el = $('#sh'); if (!el) { el = document.createElement('div'); el.id = 'sh'; app.append(el) }
  const old = el.querySelector('.in'), y = old && same() ? old.scrollTop : 0; put(el, h); shAt = s.k + (s.i ?? s.id ?? ''); if (s.k === 'hand' && el.querySelector('.held')) return holdUp(); const n = el.querySelector('.in'); if (n && y) n.scrollTop = y; if (s.k === 'recap') drawChart(); if (s.k === 'write' || s.k === 'notice') inked()
}
function setBoxes(id, edit) { // somebody's cities, a set at a time
  const L = G.lotsOf(D, id), seen = new Set(), out = []
  for (const i of L) { const f = G.family(i); if (seen.has(f[0])) continue; seen.add(f[0]); const mine = f.filter(j => L.includes(j)), full = mine.length === f.length; out.push(`<div class="setbox" style="${xy(i)}"><h4><i class="dotc" style="${xy(i)}"></i><span>${familyName(i)}</span><small class="${full ? 'full' : ''}">${f.length < 2 ? '' : full ? 'Full set' : setLine(i, id)}</small></h4>${mine.map(j => lotRow(j, edit)).join('')}${edit ? lastOne(f, mine) : ''}</div>`) } return out.join('')
}
function lastOne(f, mine) { // one city short of a set, and somebody else has it: that's what trading is for
  const j = f.find(j => !mine.includes(j)), L = D.lots[j]; if (B[f[0]].k !== 'lot' || mine.length !== f.length - 1 || !L || D.phase !== 'play' || D.auction || !G.canTrade(D, L.o, j)) return ''
  return btn('trade-for', `Offer ${esc(G.P(D, L.o).name)} a trade for ${B[j].n}`, 'sm', `data-i="${j}"`)
}
function lotRow(i, edit) { const L = D.lots[i], b = B[i], o = G.P(D, L.o); return `<div class="lr${L.m ? ' m' : ''}" style="--c:${col(o)}"><span class="bd" style="background-image:url(${badge(i, 160)})"></span><span class="d">${b.n}<small>${L.m ? 'Mortgaged' : `${b.k === 'lot' ? L.l ? pips(L.l, 'var(--y)') + G.LEVELS[L.l] + ', ' : '' : ''}${b.k === 'svc' ? m$(G.rent(D, i, 1)) + ' \u00d7 roll' : m$(G.rent(D, i)) + (b.k === 'lot' && L.l ? '' : ' rent')}`}</small></span>${edit ? lotBtns(i) : ''}</div>` }
function lotBtns(i, big) {
  const L = D.lots[i], b = B[i], m = me(), due = D.dues[0] && D.dues[0].who === you, ok = D.phase === 'play' && !acting && (due || (G.cur(D).id === you && !D.dues.length && !D.auction)), out = []
  const k = (a, t, v, on, go) => big === 2 && !on ? '' : big ? btn(a, `${t} ${v}`, (go ? 'go' : '') + (big === 2 ? ' sm' : ''), `data-i="${i}" ${on && ok ? '' : 'disabled'}`) : `<button class="mini${go && on && ok ? ' go' : ''}" data-a="${a}" data-i="${i}" ${on && ok ? '' : 'disabled'}>${t}<br>${v}</button>`
  if (L.m) out.push(k('clear', 'Pay off', m$(G.clearCost(i)), m.cash >= G.clearCost(i) && !due, !due))
  else {
    if (L.l) out.push(k('sell', 'Sell', m$(G.sellValue(i)), G.canSell(D, you, i))); else out.push(k('mort', 'Mortgage', m$(G.mortValue(i)), G.canMort(D, you, i)))
    if (b.k === 'lot' && L.l < G.TOP && G.hasSet(D, you, i)) out.push(k('build', 'Build', m$(G.buildCost(D, i)), G.canBuild(D, you, i) && m.cash >= G.buildCost(D, i) && !due, 1))
  }
  if (big === 2) return ok ? out.join('') : ''
  return big ? `<div class="row">${out.join('')}</div>${ok ? '' : '<p class="muted" style="text-align:center;font-size:14px">You can do this on your turn.</p>'}` : out.join('')
}
const wanted = id => { const i = G.lotsOf(D, id).find(i => B[i].k === 'lot' && G.countIn(D, you, i) === 2 && G.canTrade(D, id, i)); return i === undefined ? '' : `has ${B[i].n}, your missing third` }
// Somebody who came in after the start. Two kinds of seats, never mixed up: the computer's, which anybody can have, and friends' who are only away, which stay theirs
function joinSheet(me) {
  const cities = p => { const n = G.lotsOf(D, p.id).length; return n ? n === 1 ? '1 city' : n + ' cities' : 'no cities yet' }
  const L = D.players.filter(p => !p.out), bots = L.filter(p => p.bot), away = L.filter(p => !p.bot && p.away), here = L.filter(p => !p.bot && !p.away), q = me && away.find(p => p.id === me), ago = p => { const n = Math.round((Date.now() + skew - p.away) / 6e4); return n < 2 ? 'just now' : n < 90 ? `for ${n} minutes` : `for ${Math.round(n / 60)} hours` }
  if (q) return wrap(`Are you ${esc(q.name)}?`, `<div class="jn one" style="--c:${col(q)}">${img(q)}<span class="n">${esc(q.name)}<small>${m$(q.cash)}, ${cities(q)}</small></span></div><p>This moves ${esc(q.name)}\u2019s seat to this phone. If you\u2019re somebody else, leave it: ${esc(q.name)} can come back at any time and carry on.</p>`, btn('sit-me', `Yes, I\u2019m ${esc(q.name)}`, 'hot lg', `data-id="${q.id}"`) + btn('seats', 'No, go back', 'quiet'))
  const row = (p, sub, a, t) => `<button class="jn${p.bot ? '' : ' away'}" style="--c:${col(p)}" data-a="${a}" data-id="${p.id}">${img(p)}<span class="n">${p.bot ? icon('bot') : ''}${esc(p.name)}<small>${sub}</small></span><span class="w">${m$(p.cash)}<small>${cities(p)}</small></span><b>${t}</b></button>`
  return wrap('This game has started', `${bots.length ? `<div class="jns"><h4>${icon('bot')}The computer is playing these</h4><p>They\u2019re free. Take one over and carry on with its money and cities.</p>${bots.map(p => row(p, p.was ? `${esc(p.name)} left the game` : 'Computer player', 'sit', 'Take over')).join('')}</div>` : ''}${away.length ? `<div class="jns"><h4>${icon('off')}Away, seat kept</h4><p>These belong to friends who\u2019ll be back. Only tap yours, if you\u2019re on a different phone now.</p>${away.map(p => row(p, `Away ${ago(p)}${p.auto ? ', the computer is covering' : ''}`, 'seat-me', 'That\u2019s me')).join('')}</div>` : ''}${here.length ? `<p class="muted">${bots.length || away.length ? '' : 'Everybody is here and playing, so there\u2019s no free seat. '}Playing now: ${here.map(p => esc(p.name)).join(', ')}.</p>` : ''}`, btn('shut', 'Just watch', 'quiet'))
}
function startTrade(to, lot, arm) { if (parked && parked.k === 'trade' && (!to || to === picks.to)) { if (lot !== undefined && !picks.get.lots.includes(lot)) picks.get.lots.push(lot); return unpark() } parked = null; picks = { to, give: half({ cards: arm ? [arm] : [] }), get: half({ lots: lot !== undefined ? [lot] : [] }) }; open({ k: 'trade' }) }
const half = (s = {}) => ({ cash: s.cash || 0, lots: [...s.lots || []], pass: s.pass || 0, stay: { ...s.stay }, cards: [...s.cards || []], any: s.any || 0 }) // one side of a trade that's being put together
function tradeSheet() {
  const t = picks, m = me(), all = D.players.filter(p => p.id !== you && !p.out)
  if (!t.to || !all.some(p => p.id === t.to)) return wrap('Trade with\u2026', `<div class="stack">${all.map(p => `<button class="seat" style="--c:${col(p)};--h:58px" data-a="t-who" data-id="${p.id}">${img(p)}<span class="n">${esc(p.name)}<small>${m$(p.cash)}, ${wanted(p.id) || `${G.lotsOf(D, p.id).length} cities`}</small></span>${icon('next')}</button>`).join('')}</div>`)
  const o = G.P(D, t.to), side = (k, p, title) => {
    const L = G.lotsOf(D, p.id), s = t[k]; s.lots = s.lots.filter(i => G.canTrade(D, p.id, i)); s.cash = Math.min(s.cash, p.cash); const cb = (n, x) => `<button class="mini" data-a="t-cash" data-k="${k}" data-n="${n}" ${n < 0 ? s.cash ? '' : 'disabled' : s.cash < p.cash ? '' : 'disabled'}>${x}</button>`
    const may = G.canPromise(D, p.id, s, t[k === 'give' ? 'get' : 'give']), up = t.open === k; for (const g in s.stay) if (!may.includes(+g)) delete s.stay[g]
    const mineH = D.tca && k === 'give' ? D.hand || [] : [], n = D.tca && k === 'get' ? Math.min(G.HAND, (D.cards || {})[p.id] || 0) : 0; s.cards = s.cards.filter(c => k === 'get' ? D.trades.some(q => q.id === t.re && (q.give.cards || []).includes(c)) : mineH.includes(c)); s.any = Math.max(0, Math.min(s.any, n - s.cards.length))
    const arms = mineH.length ? `<div class="tks"><span>Your cards</span>${mineH.map((c, i) => [c, mineH.slice(0, i).filter(x => x === c).length]).map(([c, dup], i) => { const on = s.cards.filter(x => x === c).length > dup; return `<button class="tkc${on ? ' on' : ''}" data-a="t-arm" data-c="${c}" data-on="${on ? 1 : ''}" aria-pressed="${on}" aria-label="${G.arm(c).t}">${stub(c)}</button>` }).join('')}</div>${s.cards.map(c => `<p class="hint">${G.arm(c).t}</p>`).join('')}${t.ask ? `<p class="hint">${esc(o.name)} asked for ${nCards(t.ask)}.</p>` : ''}`
      : n ? `${s.cards.map(c => armRow(c, true, `data-a="t-arm" data-k="get" data-c="${c}" data-on="1" aria-pressed="true"`)).join('')}${n > s.cards.length ? `<button class="tkr any${s.any ? ' on' : ''}" data-a="t-any" data-n="${n - s.cards.length}" aria-label="Ask for arsenal cards: ${s.any} of ${n - s.cards.length}"><i class="stub bk"></i><span>Arsenal card<small>${s.any ? `${esc(o.name)} picks which` : `${esc(o.name)} has ${n}`}</small></span><b>${s.any ? '\u00d7' + s.any : '0'}</b></button>` : ''}` : ''
    const list = may.filter(g => up || s.stay[g]).map(g => { const n = s.stay[g] || 0; return `<button class="sty${n ? ' on' : ''}" style="${xy(first(g))}" data-a="t-stay" data-k="${k}" data-g="${g}" aria-label="Free stays in ${G.GROUPS[g]}: ${n}"><span>${G.GROUPS[g]}</span><b>${n ? '\u00d7' + n : '0'}</b></button>` }).join('')
    return `<div class="side2" style="--c:${col(p)}"><h4>${img(p)}<span>${title}</span><b class="big">${s.cash ? m$(s.cash) : '$0'}</b></h4><div class="cash2">${cb(-100, '\u2212100K')}${cb(100, '+100K')}${cb(-1000, '\u22121M')}${cb(1000, '+1M')}</div>${may.length || p.passes ? `<div class="xtra">${may.length ? `<button class="mini${up ? ' go' : ''}" data-a="t-stays" data-k="${k}" aria-expanded="${up}">${icon('stay')}${up ? 'Done' : 'Free stays'}</button>` : ''}${p.passes ? `<button class="mini${s.pass ? ' go' : ''}" data-a="t-pass" data-k="${k}" aria-pressed="${!!s.pass}">${icon('pass')}Customs pass</button>` : ''}</div>` : ''}${list && up ? `<p class="hint">${k === 'get' ? 'You' : esc(o.name)} could land there free. Tap for how often.</p>` : ''}${list}${arms}${L.length ? setsOf(L).map(f => slim(f, p.id, s.lots, k)).join('') : '<p class="muted" style="font-size:14px">No cities to trade.</p>'}</div>`
  }
  const echo = t.re && t.was === terms(t.give, t.get) && D.trades.some(q => q.id === t.re) // word for word what they asked for
  const e = G.tradeProblem(D, { from: you, to: t.to, give: t.give, get: t.get }, you), n1 = setNote(you, t.get), n2 = setNote(o.id, t.give)
  return wrap(`Trade with ${esc(o.name)}`, `<div class="duo">${side('get', o, 'You get')}${side('give', m, 'You give')}</div>` + (e && !/first\.$/.test(e) ? `<p class="bad">${esc(e)}</p>` : '') + (n1 ? `<p class="good">You\u2019d own all of ${n1}.</p>` : '') + (n2 ? `<p class="bad">${esc(o.name)} would own all of ${n2}.</p>${fills(o.id, t.give).filter(g => !t.get.stay[g]).map(g => btn('t-stay', `${icon('stay')}Ask to stay free there twice`, 'sm', `data-k="get" data-g="${g}" data-n="2"`)).join('')}` : ''), btn('t-send', sheet.sent ? 'Sending\u2026' : echo ? 'Change something first' : 'Send the offer', 'hot lg', e || echo || sheet.sent ? 'disabled' : ''))
}
const rules = () => `<div class="steps"><p><b>The idea.</b> Go around the world, buy the cities you land on, and charge everyone else rent. An empty plot is for sale. Once somebody buys it, their first shops go up, and a small tab in their colour goes on the edge of the board beside it.</p><p><b>Rent.</b> Nobody pays until you ask. When someone lands on your city, tap <b>Collect</b> before their turn ends or they roll again, or they slip away for free. If it\u2019s you who landed, wait it out and hope they\u2019re not looking.</p><p><b>Sets.</b> Three cities side by side in the same colour are a set. Own all three and the rent doubles.</p><p><b>Building.</b> You need the whole set first. Then each city can grow from shops to low\u2011rise, mid\u2011rise, high\u2011rise and skyscraper, and the rent grows with it. Build the three up together, a step at a time.</p><p><b>Auctions.</b> Don\u2019t want it? It goes to the highest bidder, and you can bid too.</p><p><b>Getaways.</b> The train, the plane and the ferry pay more the more of them you own.</p><p><b>Duty Free.</b> It charges ${m$(G.DUTY_RENT)} for every dot on the dice, and keeps every customs fee.</p><p><b>Late news.</b> Four spaces change the city. Most of it is for everybody: double rents, cheap cranes, money for full sets, a land rush, open borders, or fog, when everybody rolls one die. Now and then it\u2019s a power cut, a storm or the inspectors, but never two rounds in a row, and nobody gets hit twice within four. With no signal, nobody hears about their rent for a round. Watch your cities, and tap one when somebody\u2019s standing on it. What\u2019s still going on stays in the small strip on the screen. Tap a mark to read it.</p><p><b>Out of money?</b> You\u2019re out of the game, but you run the news: every round you pick one of two headlines, and it\u2019s printed when the next round starts. If a few of you are out, you take turns. Whoever sets up the game can turn that off.</p><p><b>Trading.</b> Offer anybody any mix of cities and cash. An offer waits above their buttons for two rounds. To say yes to one, tap <b>Trade</b>, then tap it again.</p><p><b>Mail.</b> Tap the speech bubble, then <b>Mail</b>, to write to one player. It\u2019s free, nobody else can read it, and an envelope waits at the top left until it\u2019s opened.</p><p><b>Chat.</b> The round Chat button above your own bar is for everybody at the table, and it\u2019s free. What people say stays on the screen for a few seconds, and the button shows the last lines again. You can turn it off in the settings.</p><p><b>Public notice.</b> Everybody sees it, printed like the news. It costs ${m$(G.NOTICE)}.</p><p><b>Free stays.</b> A trade can include them: \u201cstay free in my cities, twice\u201d. They\u2019re used up by themselves when you land there, and they stay with the cities even if those are sold.</p><p><b>Payday.</b> ${m$(G.PAYDAY)} each time round. Whoever is worth the least gets double.</p><p><b>Long games.</b> When you play to the end, everyone\u2019s rents go up by half every five rounds after round 15. If it\u2019s still going after round ${G.LASTPAY}, paydays stop too.</p><p><b>Customs.</b> Three doubles in a row, a bad postcard or a random search gets you held. Roll a double or pay ${m$(G.FEE)} to get through.</p><p><b>Trades.</b> Offer anyone cities and cash at any time, even when it isn\u2019t your turn. It\u2019s how most sets get finished.</p><p><b>Running short.</b> Mortgage cities and sell buildings to cover it. If you can\u2019t, you\u2019re out and whoever you owe takes everything. You can still trade your way out of it, even at fire-sale prices, but until they\u2019re paid nothing goes for less than half price.</p><p><b>Winning.</b> Last one standing, or whoever is worth the most when the rounds run out.</p><p><b>Experiments.</b> At the end of the game options, all off to start with. <b>Arsenal</b>: postcards bring cards to play on each other, one a turn, before you roll. You can trade them too. <b>Teams of two</b>: partners pay each other no rent and win together. <b>Dealt cities</b>: everybody starts with three. <b>Secret goals</b>: reach yours and the bank pays.</p><p><b>Looking around.</b> Drag with one finger to turn and tilt the city, and it stays where you leave it. Slide it with two fingers, pinch to zoom, twist to turn. Drag down far enough and it clicks into the view from straight above, or tap <b>Top</b>. Tap any city to see who owns it and what\u2019s built there.</p></div>`

// ---------- taps ----------
const setPiece = o => { piece = { ...piece, ...o }; store.set('piece', piece) }
// looks for a newer version, says what it found, and swaps to it
let looking = false
async function update() {
  if (looking) return; looking = true; tell('Looking for a newer version\u2026')
  try {
    const r = await Promise.race([fetch('version.json?' + Date.now(), { cache: 'no-store' }), wait(9000).then(() => { throw 0 })]), v = await r.json()
    if (!(v.n > __N__)) return tell(`You have the newest version, number ${__N__}.`)
    tell(`Getting version ${v.n}\u2026`); store.set('ver', __N__); if (window.clUpdate) window.clUpdate(true)
    await wait(12000); if (screen !== 'home') return // it swaps by itself as soon as it has arrived. If it hasn't, start clean
    if (window.caches) for (const k of await caches.keys()) await caches.delete(k)
    if (navigator.serviceWorker) for (const g of await navigator.serviceWorker.getRegistrations()) await g.unregister()
    location.reload()
  } catch { tell('Can\u2019t reach the internet right now. Try again when you\u2019re connected.') } finally { looking = false }
}
{ const v = store.get('ver', 0); if (v !== __N__) { store.set('ver', __N__); if (v && v < __N__) setTimeout(() => tell(`Updated to version ${__N__}.`), 900) } }
const A = {
  home, new: b => needName(() => startOnline(b)), join: () => { const n = $('#nm'), v = n && G.cleanName(n.value); if (v) { name = v; store.set('name', v) } joinPage() }, rules: () => open({ k: 'rules' }), options: () => open({ k: 'options' }), piece: () => { rack = null; open({ k: 'piece' }) },
  rack: b => { rack = +b.dataset.i; sheet ? drawSheet() : lobby() }, 'my-token': b => { setPiece({ tk: +b.dataset.t }); mypic() }, 'my-color': b => { setPiece({ c: +b.dataset.c }); mypic() },
  'join-go'() { const c = $('#cd').value.toUpperCase().replace(/[^A-Z]/g, ''); if (c.length !== 4) return tell('The code is four letters.'); needName(() => goOnline(c)) },
  're-online'() { needName(() => goOnline(store.get('last').code)) }, 're-solo'() { startLocal('solo', store.get('solo')) }, 're-lan'() { lanOn(store.get('lan')) },
  solo: () => needName(() => startLocal('solo')), lan: () => { stopNear(); if (screen !== 'home') return lanPage(); needName(lanPage) }, 'lan-host': lanHost, 'lan-join': lanJoin, direct: () => hereNow().length > 1 ? open({ k: 'sure', t: 'Without internet?', x: 'The phones connect directly instead. Everybody who\u2019s already in has to scan again.', no: 'Stay online', yes: 'Connect directly', a: 'direct-now' }) : direct(), 'direct-now': direct, 'scan-me': codePage, 'lan-direct': lanDirect, stuck, 'near-back': () => near ? near.back() : A.lan(), 'lan-again': () => { if (!link) { stopNear(); return fresh('lan-join') } anew() }, 'lan-more': () => { const g = store.get('lan'); if (!g || !g.S || G.upgrade(g.S).v !== G.PROTO) return lanDirect(); startLocal('lan', g); showCode = true }, rejoin: () => { quit(); lanJoin() }, async 'lan-facts'() { await copy(await facts()); tell('Copied. Send it to whoever\u2019s fixing this.') }, 'near-go': () => needName(() => { const o = pending; pending = null; o ? knock(o) : home() }),
  'lan-add': lanAdd, 'lan-scan': lanScan, 'lan-back'() { stopNear(); if (!S) return home(); app._h = null; if (S.phase === 'lobby') { D = S; lobby() } else { D = clone(S); openGame() } },
  install() { if (window.clInstall && window.clInstall()) return; open({ k: 'inst', h: ios() ? '<p style="margin-bottom:4px">Safari always keeps its own bars. Opened from an icon on your Home Screen, the game fills the screen.</p><ol class="steps"><li>Open this page in <b>Safari</b>.</li><li>Tap <b>Share</b>, then <b>Add to Home Screen</b>.</li><li>Open Dark City from its new icon. After that it works with no internet too.</li></ol>' : '<ol class="steps"><li>Open your browser\u2019s menu.</li><li>Tap <b>Install app</b> or <b>Add to Home screen</b>.</li><li>Open Dark City from its new icon. After that it works with no internet too.</li></ol>', f: !ios() && __APK__ ? `<a class="btn blue" style="text-decoration:none" href="${__APK__}" download>Get the Android app file instead</a>` : '' }) },
  share, color: b => { setPiece({ c: +b.dataset.c }); go({ t: 'color', c: +b.dataset.c }) }, token: b => { setPiece({ tk: +b.dataset.t }); go({ t: 'token', tk: +b.dataset.t }) }, kick: b => go({ t: 'kick', id: b.dataset.id }), bot: () => go({ t: 'bot' }), start: () => go({ t: 'start' }),
  opt: b => { const k = b.dataset.k, v = tidy(b.dataset.v); if (k === 'desk' && you === D.host) store.set('desk', v); go({ t: 'opts', o: { [k]: v } }) }, view() { if (world && !world.flat) world.setTop(!world.top) }, centre() { if (world) world.recentre() }, peek: b => { peek = +b.dataset.i; drawPeek(); aimCam() }, unpeek, rents: b => open({ k: 'space', i: +b.dataset.i }),
  leave() { if (screen === 'lobby' && link.kind === 'solo') return A['leave-now'](); open({ k: 'sure', t: 'Leave the game?', x: link.kind === 'solo' ? 'It\u2019s saved. You can carry on from the opening screen.' : link.kind === 'lan' && link.room ? 'This phone is hosting, so the game stops for everyone. It\u2019s saved here if you want to carry on.' : screen === 'lobby' ? 'You can come back with the same code.' : link.kind === 'online' ? 'The computer plays your turns until you come back. A friend who comes in late can take over for you, though.' : 'The computer plays your turns from here.', no: 'Stay', yes: 'Leave', a: 'leave-now' }) },
  'leave-now'() { const k = link && link.kind, ph = S && S.phase; if (k === 'online' || k === 'guest') { link.send({ t: 'leave' }); if (ph !== 'play') store.set('last', undefined) } const end = ph !== 'play'; quit(end); if (end && (k === 'solo' || k === 'lan')) store.set(k, undefined); app._h = null; home() },
  player: b => { if (aim && aim.c === 'train') { if (G.targets(D, you, aim.c).includes(b.dataset.id)) { aim.id = b.dataset.id; play('step'); render(); aimCam() } return } open({ k: 'player', id: b.dataset.id }) }, lots: () => open({ k: 'lots' }), menu: () => open({ k: 'menu' }), log: () => open({ k: 'log' }), saymenu: () => open({ k: 'say' }), chat: () => openChat(), 'chat-go': () => sayIt(), 'chat-on': () => { store.set('chat', !store.get('chat', true)); placeChat(); flick() }, seats: () => open({ k: 'seats' }), sit: b => { link.send({ t: 'sit', id: b.dataset.id, name }); shut() }, 'seat-me': b => open({ k: 'seats', me: b.dataset.id }), 'sit-me': b => { link.send({ t: 'sit', id: b.dataset.id, name, me: true }); shut() },
  say: b => { link.send({ t: 'say', n: +b.dataset.n }); shut() }, sound: () => { sound.set(!sound.on); flick() }, bell, 'bell-no': () => { store.set('asked', true); shut() }, music: () => { music.set(!music.on); flick() }, buzz: () => { haptic.set(!haptic.on); flick([30, 40, 30]) }, async tellthem() { const c = G.cur(D), t = `${c.name}, it\u2019s your turn in Dark City (game ${link.code}).`; if (navigator.share) { try { await navigator.share({ text: t }); return } catch (e) { if (e.name === 'AbortError') return } } await copy(t); tell('Copied. Paste it to them.') }, nudge: b => { link.send({ t: 'nudge', id: b.dataset.id }); b.disabled = true }, fillup: () => { Promise.resolve(fillUp()).then(() => setTimeout(() => sheet && drawSheet(), 400)) }, update, full: () => { if (!canFull()) return tell('The app always fills the screen.'); const v = !isFull(); store.set('full', v); Promise.resolve(setFull(v)).then(() => setTimeout(() => { if (sheet && sheet.k === 'menu') drawSheet() }, 120)) }, follow: () => { follow = !follow; store.set('follow', follow); flick(); aimCam() }, shut,
  look() { $('#over').innerHTML = `<div class="solo">${btn('standings', 'Back to the standings', 'hot')}</div>`; if (world) { world.unparty(); world.insets(0, 20, 0, 90); world.setTop(false, true); world.mode('play'); world.sync(D, true) } }, standings: () => { $('#over').innerHTML = ''; over() }, again: () => go({ t: 'again' }),
  recap: () => open({ k: 'recap' }), 'r-one': b => { if (!ch) return; ch.one = ch.one === b.dataset.id ? null : b.dataset.id; play('step'); readChart() },
  mailbox: () => open({ k: 'mailbox' }), letter: b => openMail(b.dataset.id), write: b => openMail(b.dataset.id, true), post: b => { const x = $('#wr').value.trim(); if (x) sending({ t: 'mail', to: b.dataset.id, x }) },
  notice: () => open({ k: 'notice' }), 'print-ad'() { const x = $('#wr').value.trim(), n = (D.notices || []).find(n => n.who === you); if (!x) return; sheet.last = n ? n.id : 0; sending({ t: 'a', a: { t: 'notice', x } }) }, ad: b => { play('card'); open({ k: 'ad', id: +b.dataset.id }) },
  paper: b => { const n = D.news[+b.dataset.i]; if (n) { play('card'); open({ k: 'paper', n, i: 'n' + b.dataset.i }) } },
  print: b => { const n = +b.dataset.n; if (!D.desk || D.desk.n === n) return; link.send({ t: 'a', a: { t: 'print', n } }); D.desk.n = n; play('step'); buzz(12); render() },
  hand: () => { play('card'); open({ k: 'hand' }); render() }, cards: () => { const was = holding(); open({ k: 'cards' }); if (was) render() }, pick: b => { const i = +b.dataset.i; if (i === sheet.q) return; sheet.q = i; play('step'); buzz(6); choose(i); stage()
  }, 't-card': b => { const c = b.dataset.c; shut(); if (parked && parked.k === 'trade' && picks && picks.to) { if (!picks.give.cards.includes(c)) picks.give.cards.push(c); return unpark() } const o = D.players.filter(p => p.id !== you && !p.out); startTrade(o.length === 1 ? o[0].id : null, undefined, c)  }, goal: () => open({ k: 'goal' }), team: b => { play('step'); go({ t: 'team', id: b.dataset.id }) },
  arm: b => { const c = b.dataset.c; if (whyNot(c)) return; shut(); if (c === 'shades') return go({ t: 'card', c }); const T = G.targets(D, you, c); aim = { c }; if (T.length === 1 && c !== 'case') Object.assign(aim, c === 'wreck' ? { i: T[0] } : c === 'bulb' ? { g: T[0] } : { id: T[0] }); peek = null; play('card'); drawPeek(); render(); aimCam() },
  'aim-who': b => { aim.id = b.dataset.id; play('step'); render(); aimCam() }, 'aim-off': () => { aim = null; render(); aimCam() }, fire: () => { const a = aim; if (a && go({ t: 'card', ...a })) { aim = null; render(); aimCam() } },
  collect: b => go({ t: 'collect', id: +b.dataset.id }), roll: () => go({ t: 'roll' }), buy: () => go({ t: 'buy' }), skip: () => go({ t: 'skip' }), end: () => go({ t: 'end' }), fee: () => go({ t: 'fee' }), pass: () => go({ t: 'pass' }), settle: () => { shut(); go({ t: 'settle' }) }, bid: b => go({ t: 'bid', n: +b.dataset.n }), nobid: () => go({ t: 'nobid' }),
  fold: () => open({ k: 'sure', t: 'Give up?', x: 'You\u2019re out, and whoever you owe takes your cities.', no: 'Keep trying', yes: 'Give up', a: 'fold-now' }), 'fold-now': () => { shut(); go({ t: 'fold' }) },
  build: b => go({ t: 'build', i: +b.dataset.i }), sell: b => go({ t: 'sell', i: +b.dataset.i }), mort: b => go({ t: 'mort', i: +b.dataset.i }), clear: b => go({ t: 'clear', i: +b.dataset.i }),
  park, unpark, 't-add': b => { const i = +b.dataset.i, s = D.lots[i].o === you ? picks.give : picks.get; s.lots = s.lots.includes(i) ? s.lots.filter(j => j !== i) : [...s.lots, i]; play('step'); drawPark(); drawPeek() }, trade: () => { if (parked) return unpark(); const o = D.players.filter(p => p.id !== you && !p.out); startTrade(o.length === 1 ? o[0].id : null) }, 'trade-with': b => startTrade(b.dataset.id), 'trade-for': b => startTrade(D.lots[b.dataset.i].o, +b.dataset.i), 't-who': b => { picks.to = b.dataset.id; shAt = null; openedAt = Date.now(); drawSheet() },
  't-cash': b => { const s = picks[b.dataset.k], p = b.dataset.k === 'give' ? me() : G.P(D, picks.to); s.cash = Math.max(0, Math.min(p.cash, s.cash + +b.dataset.n)); if (s.cash) picks[b.dataset.k === 'give' ? 'get' : 'give'].cash = 0; drawSheet() },
  't-lot': b => { const s = picks[b.dataset.k], i = +b.dataset.i; s.lots = s.lots.includes(i) ? s.lots.filter(j => j !== i) : [...s.lots, i]; drawSheet() }, 't-stay': b => { const s = picks[b.dataset.k].stay, g = b.dataset.g, n = +b.dataset.n || ((s[g] || 0) + 1) % (G.MAXSTAY + 1); if (n) s[g] = n; else delete s[g]; play('step'); drawSheet() }, 't-stays': b => { picks.open = picks.open === b.dataset.k ? null : b.dataset.k; drawSheet() }, 't-pass': b => { const s = picks[b.dataset.k]; s.pass = s.pass ? 0 : 1; drawSheet() },
  't-arm': b => { const s = picks[b.dataset.k || 'give'], c = b.dataset.c; if (b.dataset.on) s.cards.splice(s.cards.indexOf(c), 1); else s.cards.push(c); play('step'); drawSheet() }, 't-any': b => { const s = picks.get; s.any = (s.any + 1) % (+b.dataset.n + 1); play('step'); drawSheet() },
  't-hand': b => { const s = sheet, i = +b.dataset.i; s.sure = 0; s.pick = s.pick.includes(i) ? s.pick.filter(x => x !== i) : [...s.pick, i].slice(-b.dataset.n); play('step'); drawSheet() },
  't-send': () => send({ t: 'offer', to: picks.to, give: picks.give, get: picks.get, re: picks.re }), mine: b => open({ k: 'mine', id: +b.dataset.id }), 'take-back': b => { send({ t: 'no', id: +b.dataset.id }); shut() },
  yes: (b, e) => { // A trade can't be undone, so it takes two taps, and a second one that comes straight after the first doesn't count: that's a double tap, not an answer. A keyboard presses it once. (For one version it was a hold. The owner: "some people are having issues with the hold to trade button")
    const s = sheet, t = Date.now(); if (e && e.isTrusted && e.detail && !(s.sure && t - s.sure > 350)) { const first = !s.sure; s.sure = t; if (first) { buzz(12); play('step'); drawSheet() } return }
    send({ t: 'yes', id: +b.dataset.id, ...(s.pick && s.pick.length ? { pick: s.pick.map(i => D.hand[i]) } : {}) })
  },
  no: b => send({ t: 'no', id: +b.dataset.id }), counter: b => { const t = D.trades.find(t => t.id === +b.dataset.id); if (!t) return shut(); parked = null; picks = { to: t.from, give: { ...half(t.get), any: 0 }, get: half(t.give), re: t.id, ask: t.get.any || 0 }; picks.was = terms(t.get, t.give); open({ k: 'trade' }) } // theirs stays open until there really is a different one
}
if (__TRY__) Object.assign(A, { bench: () => open({ k: 'bench' }), 'b-news': b => { shut(); if (Bench.story(link.room, you, b.dataset.k) === false) tell('That can\u2019t happen right now.') }, 'b-card': b => { shut(); Bench.take(link.room, you, b.dataset.c) }, 'b-hit': () => { shut(); Bench.hit(link.room, you) }, 'b-deal': () => { shut(); Bench.deal(link.room, you) }, 'b-talk': () => { shut(); Bench.talk(link.room, you) }, 'b-mode': b => { const k = b.dataset.k; Bench.modes[k] = !Bench.modes[k]; play('step'); drawSheet() }, 'b-goal': b => { shut(); Bench.goal(link.room, you) }, 'b-win': () => { shut(); Bench.win(link.room, you) }, 'b-again': b => { shut(); quit(true); store.set('solo', undefined); store.set('intro', 0); testGame(b.dataset.k === 'new') } })
async function testGame(fresh) { startLocal('solo'); while (!S || S.players.length < 4) await wait(60); link.send({ t: 'a', a: { t: 'opts', o: { ...Bench.modes } } }); link.send({ t: 'a', a: { t: 'start' } }); while (!D || D.phase !== 'play' || screen !== 'game') await wait(60); if (fresh) return; Bench.setUp(link.room, you); queue = []; await wait(150); open({ k: 'bench' }) }
function openMail(id, write) { // straight to the paper when there's nothing to read yet. The keyboard may only come up right after a tap, so this has to happen at once
  const w = write || !thread(id).length; open({ k: w ? 'write' : 'read', id }); if (w) { const el = $('#wr'); el.focus({ preventScroll: true }); el.setSelectionRange(el.value.length, el.value.length) } else play('card')
}
const mypic = () => { drawSheet(); const b = $('.mypic'); if (b) { b.style.setProperty('--c', COLORS[piece.c]); b.querySelector('img').src = b.closest('.star') ? hero() : pic(piece.tk, piece.c) } }
// What a tap may not do: hit something that wasn't there a moment ago. A thumb still tapping Roll must not send a city to auction, end the turn or answer somebody
// A phone sends no click for a finger that stays down, so on the trade button a long press counts as a tap: whoever is used to holding it isn't left with a button that does nothing
let downAt = 0, clickAt = 0
app.addEventListener('pointerdown', () => { downAt = Date.now() })
app.addEventListener('pointerup', e => { const t = downAt, b = e.target.closest('[data-a=yes]'), at = b && document.elementFromPoint(e.clientX, e.clientY); if (at && b.contains(at) && !b.disabled && Date.now() - t > 300) setTimeout(() => { if (clickAt < t && b.isConnected) A.yes(b, { isTrusted: true, detail: 1 }) }, 90) })
app.addEventListener('contextmenu', e => { if (e.target.closest('[data-a=yes]')) e.preventDefault() })
app.addEventListener('click', e => { clickAt = Date.now(); wake(); if (!e.target.closest('[data-a=music]')) music.start(); const b = e.target.closest('[data-a]'); if (!b || b.disabled) return; const a = b.dataset.a, t = Date.now(); if (t - swiped < 350 || e.isTrusted && (t - openedAt < CALM && b.closest('#sh') || t - closedAt < CALM && b.closest('#dock,#card') || t - openedAt < CALM && b.closest('.holding') || t - cardAt < 260 && b.closest('#card') || t - mainAt < 260 && a === 'end')) return; if (a === 'shade') { if (e.target === b) parks(sheet) ? park() : shut(); return } if (A[a]) A[a](b, e) })
app.addEventListener('input', e => { if (e.target.id === 'tx') mine2 = e.target.value; if (e.target.id === 'wr') { drafts[e.target.dataset.to] = e.target.value; inked() } if (e.target.id === 'nm') { const v = G.cleanName(e.target.value); if (v) { name = v; store.set('name', v) } } if (e.target.id === 'cd') { e.target.value = e.target.value.toUpperCase().replace(/[^A-Z]/g, ''); codeFlaps() } })
app.addEventListener('keydown', e => { if (e.target.id === 'tx') { if (e.key === 'Enter' && !e.isComposing && e.keyCode !== 229) { e.preventDefault(); sayIt() } return } if (e.key === 'Enter' && e.target.id === 'wr' && !e.isComposing && e.keyCode !== 229) { e.preventDefault(); if (sheet.k === 'write') { const b = $('#sh [data-a=post]'); if (!b.disabled) A.post(b) } else e.target.blur() } if (e.key === 'Enter' && e.target.tagName === 'INPUT') { e.target.blur(); if (screen === 'join') A['join-go']() } })
document.addEventListener('keydown', e => { if (e.key === 'Escape' && typing) return closeChat(); if (e.key === 'Escape' && sheet) parks(sheet) ? park() : shut() })
window.clBack = () => { if (typing) { closeChat(); return true } if (sheet) { parks(sheet) ? park() : shut(); return true } if (screen === 'home') return false; if (screen === 'game' || screen === 'lobby') { A.leave(); return true } if (screen === 'lan' || (screen === 'scan' && S)) { A['lan-back'](); return true } home(); return true }
let resumed = 0; addEventListener('pointerdown', () => { resumed = 0 }, true)
window.clIdle = () => screen === 'home' && !sheet || resumed > 0 && Date.now() - resumed < 9000 // straight back in a game after a reload, but nothing touched yet: still a good moment to swap in a new version
const tapped = i => { wake(); if (screen !== 'game' || sheet || !D || Date.now() - chatShut < CALM || ($('#over').innerHTML && !$('.solo'))) return
  if (aim) { // a card in your hand, and the board to point it at
    if (i === null || i === undefined) return; const T = G.targets(D, you, aim.c), g = B[i].k === 'lot' ? B[i].g : -1
    if (aim.c === 'wreck' ? !T.includes(i) : aim.c === 'bulb' ? !T.includes(g) : aim.c === 'train' || aim.c === 'case' && !T.includes(i)) return void (aim.c === 'train' || tell(aim.c === 'wreck' ? D.lots[i] && D.lots[i].l && D.lots[i].o !== you ? G.isSafe(D, D.lots[i].o) ? 'They were just hit, so they\u2019re safe for a round.' : 'Pick the tallest one in that set.' : 'There\u2019s nothing to hit there.' : aim.c === 'bulb' ? 'That isn\u2019t somebody\u2019s full set.' : 'You\u2019re already there.'))
    if (aim.c === 'bulb') aim.g = g; else aim.i = i; play('step'); buzz(8); render(); return aimCam()
  }
  const seen = you && !acting && D.phase === 'play' && !D.auction && D.claims.find(c => c.q && c.to === you && c.i === i); if (seen) { buzz([12, 30, 12]); fx('ban big', '<span>Spotted!</span>', 1250); return go({ t: 'collect', id: seen.id }) } // no signal, or dark glasses: you saw them yourself
   if (i === null || i === undefined || i === peek) return unpeek(); peek = i; play('step'); drawPeek(); aimCam() }

if (__TRY__) store.set('in', undefined)
const mid = store.get('in'), q = new URLSearchParams(location.search).get('g'), coded = () => { const o = location.hash.length > 60 && R.read(location.hash); return o && o.k === 'o' ? o : null }, step2 = (() => { try { const g = sessionStorage.getItem('cl.go'); sessionStorage.removeItem('cl.go'); return g } catch {} })(); if (q) history.replaceState(null, '', location.pathname + location.hash)
const nx = store.get('next'), was = nx && nx.v !== G.PROTO && Date.now() - nx.at < 3e5 ? nx.code : null; if (nx && (was || Date.now() - nx.at > 3e5)) store.set('next', undefined) // a game that was waiting for this version
home(); if (!q && !was && !step2 && !coded() && mid && Date.now() - mid.at < (mid.k === 'online' && (store.get('last') || {}).day ? 5184e5 : 18e5) && name) { // the page was thrown away in the middle of a game less than half an hour ago: go straight back to it
  const g = store.get(mid.k), l = store.get('last'); resumed = Date.now(); if (mid.k === 'online') { if (l && l.v >= 3) goOnline(l.code) } else if (g && g.S && G.upgrade(g.S).v === G.PROTO && g.S.phase === 'play') mid.k === 'lan' ? lanOn(g) : startLocal(mid.k, g) }
const to = q || was; if (to && /^[A-Za-z]{4}$/.test(to)) { const c = to.toUpperCase(); if (name) goOnline(c); else joinPage(c) }
const byLink = () => { const o = coded(); if (!o) return; history.replaceState(null, '', location.pathname); if (link && S && S.phase === 'play') return tell('Leave this game first, then scan again.'); if (name) return knock(o); pending = o; screen = 'lanhome'; page('Join a game', `<label class="plate"><input id="nm" maxlength="12" placeholder="Your name" aria-label="Your name" autocomplete="off" autocapitalize="words" spellcheck="false">${icon('pen')}</label><div class="deps">${dep(['near-go', 'Join', 'next'], true)}</div>`, 'home', 'city') } // the host's code, read by the phone's own camera
byLink(); addEventListener('hashchange', byLink)
if (step2 && name && A[step2] && screen === 'home') { lanPage(); A[step2]($(`[data-a=${step2}]`)) }
Promise.race([Promise.all(['550 40px "Big Shoulders"', '400 40px "Overpass Variable"'].map(f => document.fonts.load(f))), wait(2500)]).catch(() => {}).then(() => {
  try { world = makeWorld(cv, { tap: tapped, onView }) } catch (e) { console.warn('no 3D here, using the flat board', e); world = makeFlat(cv, { tap: tapped }) }
  // the board of choices was already up while the city was being built, so only the piece is missing: it drops onto the board
  app._h = null; if (screen === 'home') { city(); $('.mypic').classList.add('drop'); $('.mypic img').src = hero(); measure(true); if (sheet) drawSheet() } else if (screen === 'lobby') { screen = 'wait'; lobby() } else if (screen === 'game') openGame(); else world.pause(true)
  requestAnimationFrame(() => requestAnimationFrame(() => cv.classList.add('on'))); if (__TRY__) testGame()
})
if (window.CL_TEST) window.__said = said, window.__tap = i => tapped(i), window.__cl = { get post() { return post }, set post(v) { post = v }, get D() { return D }, get S() { return S }, get you() { return you }, get link() { return link }, get screen() { return screen }, set(s, o = {}) { S = s; D = clone(s); acting = false; note = o.note || ''; if (world) world.sync(D, true); render(); measure(true); aimCam() }, A, G, get inv() { return inv }, get busy() { return busy }, open, get scan() { return scan }, R, get world() { return world }, get sheet() { return sheet }, step, shut }
