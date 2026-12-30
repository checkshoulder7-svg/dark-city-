// The arsenal's cards, as old travel tickets (the owner picked "Ticket" out of six looks), and the little engravings that the newspaper prints.
// Everything on a ticket is measured against its own width: --q is one hundredth of it.
import wreck from '../art/cards/wreck.webp'
import train from '../art/cards/train.webp'
import bulb from '../art/cards/bulb.webp'
import umbrella from '../art/cards/umbrella.webp'
import letter from '../art/cards/letter.webp'
import bag from '../art/cards/case.webp'
import shades from '../art/cards/shades.webp'
import seal from '../art/cards/seal.webp'
import lamp from '../art/cards/lamp.webp'
import gavel from '../art/cards/gavel.webp'
import lock from '../art/cards/lock.webp'
import phone from '../art/cards/phone.webp'
import crane from '../art/cards/crane.webp'
import mirror from '../art/cards/mirror.webp'
import { arm } from './engine.js'

const ART = { wreck, train, bulb, umbrella, letter, case: bag, shades }
export const INK = { fog: lamp, rush: gavel, open: lock, mute: phone, cheap: crane, party: mirror }
export const KIND = { hit: 'Attack', block: 'Defend', self: 'Help yourself' }
export const ink = k => INK[k] ? `<i class="ink" style="-webkit-mask-image:url(${INK[k]});mask-image:url(${INK[k]})"></i>` : ''
export const ticket = (k, w, x = '') => { const c = arm(k); return `<div class="tk ${c.kind} t-${k}${w < 132 ? ' sm' : ''} ${x}" style="--q:${(w / 100).toFixed(3)}px;--k:${Math.min(1, 13.8 / c.t.length).toFixed(3)}" role="img" aria-label="${c.t}: ${c.x}"><div class="sp"></div><div class="pf"></div><b class="kd">${KIND[c.kind]}</b><div class="br"></div><div class="fr"><span>${c.who}</span><span>${c.when}</span></div><img class="at" src="${ART[k]}" alt="" draggable="false"><div class="tx"><h3>${c.t}</h3><p>${c.x}</p></div></div>` }
export const back = (w, x = '') => `<div class="tk bk ${x}" style="--q:${(w / 100).toFixed(3)}px"><div class="sp"></div><div class="pf"></div><i class="sl0" style="-webkit-mask-image:url(${seal});mask-image:url(${seal})"></i><div class="br"></div></div>` // the same for every card, so nobody can tell what you're holding
export const stub = (k, i = 0, n = 1) => `<i class="stub ${arm(k).kind}" style="--a:${i - (n - 1) / 2};--i:${i}"><img src="${ART[k]}" alt="" draggable="false"></i>` // the smallest a ticket gets: beside your money
