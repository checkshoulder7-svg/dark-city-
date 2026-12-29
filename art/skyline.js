// the city at night without any words on it, for the top of a page. skyline.html?W,H,left,top,right,bottom
import { makeWorld } from '../src/world.js'
import * as G from '../src/engine.js'
window.CL_STILL = 1; const [W, H, l, t, r, b] = location.search.slice(1).split(',').map(Number), cv = document.createElement('canvas'); cv.style.cssText = `position:fixed;left:0;top:0;width:${W}px;height:${H}px`; document.body.append(cv)
const w = makeWorld(cv, {}), S = G.create(5); S.phase = 'demo'; for (const i of G.owns) if (i % 4) S.lots[i] = { o: '-', l: G.BOARD[i].k === 'lot' ? [2, 1, 3, 1, 2, 4, 1][i % 7] : 0, m: false }
w.W.dpr = 3; w.resize(); w.insets(l, t, r, b, true); w.mode('home', true); w.sync(S, true); for (let i = 0; i < 90; i++) w.step(1 / 30); w.draw(); window.pic = cv.toDataURL('image/png'); document.title = 'ok'
