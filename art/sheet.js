// the sample sheets: node tests/pages.mjs sheet, then open out/sheet.html?wood (or chess, metal, glass). Every piece stands as it does in the picker
import { WebGLRenderer, Scene, PerspectiveCamera, LinearSRGBColorSpace } from 'three'
import { U, body } from '../src/geo.js'
import { token, TOKEN_NAMES, SIDE } from '../src/charms.js'
import { COLORS } from '../src/faces.js'
const SHEETS = { // [piece, player's colour, turned by, name]
  wood: { t: 'Wood', s: 'Instruments', from: 1, cols: 2, h: 610, near: 1.02, at: .385, ids: [[20, 1], [17, 0], [18, 3], [19, 2], [6, 5], [5, 4, 0, 'Gramophone']] },
  chess: { t: 'Chess', s: 'White and black', from: 7, cols: 2, h: 470, near: .80, at: .37, ids: [[8, 2, 0, 'King', 30, 1], [9, 3, 0, 'Queen', 31, 5], [10, 4, 0, 'Rook', 32, 0], [11, 1, 0, 'Bishop', 33, 2], [12, 0, 0, 'Knight', 34, 3], [13, 5, 0, 'Pawn', 35, 4]] },
  metal: { t: 'Metal', s: 'Vehicles', from: 13, cols: 2, h: 510, near: 1.07, at: .315, ids: [[16, 0], [16, 0, 3.0, 'The same car from behind'], [0, 2], [2, 1], [1, 3], [15, 5]] },
  glass: { t: 'Glass', s: 'Fruit', from: 18, cols: 3, h: 470, near: 1.22, at: .37, ids: [[21, 1], [27, 4], [23, 3], [26, 2], [29, 5], [22, 0], [25, 1], [24, 2], [28, 4]] } }
SHEETS.knight = { t: 'Knight', s: 'New sculpt', gap: 6, from: 11, cols: 2, h: 700, near: 1.42, at: .375, ids: [[12, 0, .60, 'White'], [12, 0, 2.62, 'The other side'], [34, 1, 2.40, 'Black'], [34, 1, 1.02, 'From the front']] }; SHEETS.board = { t: 'On the board', s: 'Fruit and knights', shots: ['bi0.png', 'bi1.png'] }; SHEETS.chessboard = { t: 'On the board', s: 'White and black', shots: ['bg0.png', 'bg1.png'] }
const S = SHEETS[location.search.slice(1)] || SHEETS.wood, Wd = 1080, w = Wd / S.cols, D = 2
document.body.style.cssText = 'overflow:auto;background:#0b0c13;color:#e9e4da;font-family:"Overpass Variable"'; document.getElementById('c')?.remove()
const box = document.createElement('div'); box.style.cssText = `width:${Wd}px;padding:44px 0 40px;box-sizing:border-box;background:linear-gradient(#12131d,#0a0b11)`; document.body.append(box)
box.innerHTML = `<div style="padding:0 46px 14px;font:700 74px/1 'Big Shoulders'">${S.t}<span style="font-weight:400;color:#a9a6b4;margin-left:20px">${S.s}</span></div><div style="display:grid;grid-template-columns:repeat(${S.cols},1fr)"></div>`
if (S.shots) { box.lastChild.style.cssText = 'display:grid;grid-template-columns:1fr 1fr;gap:18px;padding:12px 30px 0'; await Promise.all(S.shots.map(f => new Promise(ok => { const d = document.createElement('div'), i = new Image(); d.style.cssText = 'overflow:hidden;border-radius:30px;border:2px solid #2a2c3d'; i.onload = ok; i.src = f; i.style.cssText = 'width:100%;display:block'; d.append(i); box.lastChild.append(d) }))) }
const grid = box.lastChild, gl = new WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true }); gl.outputColorSpace = LinearSRGBColorSpace; gl.setSize(w * D, S.h * D); let n = S.from
;(S.ids || []).forEach(([tk, c, by, name, two, c2]) => {
  const m = body(token(tk), { own: COLORS[c], key: .34 }), s = new Scene(); s.add(m); m.rotation.y = -.4 + SIDE[tk] * .8 + (by || 0); if (two) { m.position.set(-.350, 0, -.05); const q = body(token(two), { own: COLORS[c2], key: .34 }); q.position.set(.350, 0, .05); q.rotation.y = m.rotation.y; s.add(q) } const k = new PerspectiveCamera(24 / S.near * (S.h / w > 1 ? S.h / w : 1), w / S.h, .1, 20); k.position.set(0, 1.05, 2.45); k.lookAt(0, S.at, 0); k.updateMatrixWorld(); U.uRight.value.set(1, 0, 0); gl.render(s, k)
  const e = document.createElement('div'), v = document.createElement('canvas'); v.width = w * D; v.height = S.h * D; v.getContext('2d').drawImage(gl.domElement, 0, 0); v.style.cssText = `width:${w}px;height:${S.h}px;display:block`
  const again = name && by; e.style.cssText = `position:relative;background:radial-gradient(ellipse 46% 40% at 50% 56%,#23263a,#0000)`; e.append(v); e.insertAdjacentHTML('beforeend', `<div style="text-align:center;font:500 ${S.cols > 2 ? 31 : 36}px/1.1 'Overpass Variable';margin:${S.gap ?? (S.cols > 2 ? -34 : -30)}px 0 26px;position:relative">${again ? '' : `<b style="color:#e7b877;font-weight:700;margin-right:12px">${n++}</b>`}${name || TOKEN_NAMES[tk]}</div>`); grid.append(e) })
document.fonts.load("700 74px 'Big Shoulders'").then(() => document.fonts.load("500 36px 'Overpass Variable'")).then(() => { document.title = 'ok' })
