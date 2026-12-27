// Phone to phone with no server at all. The hosting phone shows one code, and whoever scans it is in.
//
// How one scan can be enough: two phones only talk once each knows the other's certificate (its fingerprint) and the two short names of its connection. The code tells the friend all that about the host.
// The other way round, a phone keeps the same certificate for a year and everybody it has played with knows it (`crew` in room.js), and its names for this connection are agreed: both sides work them out from the code and that fingerprint (`agreed`).
// Behind one code there are several doors, connections that all go by the names in the code but each listen on a port of their own, because people in one room all scan at the same moment. A door waits for one friend each, or takes turns when there are more friends than doors.
// A phone the host has never met shows a code of its own to be scanned back, as it always was, and next time one scan is enough. The same goes for a browser that won't let a page choose the names:
// Chrome has announced that it will stop allowing that one day ("modification of ufrag and passwd attributes is going away"). When it does, or already has, there is one door and it takes the second scan.
const b64 = b => btoa(String.fromCharCode(...b)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=/g, '')
const un64 = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0))
const hex = s => b64(Uint8Array.from(s.split(':').map(h => parseInt(h, 16)))), unhex = s => [...un64(s)].map(b => b.toString(16).padStart(2, '0').toUpperCase()).join(':')
const wait = ms => new Promise(r => setTimeout(r, ms)), HOME = 'https://corner-lot.shoulder-check.workers.dev/'

let mine
export const who = () => mine ||= (async () => { // this phone's own certificate. kept: it will still be this phone's next time
  const db = await new Promise((r, j) => { const q = indexedDB.open('nightopoly', 1); q.onupgradeneeded = () => q.result.createObjectStore('k'); q.onsuccess = () => r(q.result); q.onerror = () => j(q.error) }).catch(() => null)
  const at = (mode, f) => new Promise((r, j) => { const t = db.transaction('k', mode), q = f(t.objectStore('k')); t.oncomplete = () => r(q.result); t.onerror = t.onabort = () => j(t.error) })
  let cert = db && await at('readonly', s => s.get('cert')).catch(() => null), kept = !!cert
  if (!cert || cert.expires < Date.now() + 14 * 864e5) { cert = await RTCPeerConnection.generateCertificate({ name: 'ECDSA', namedCurve: 'P-256', expires: 365 * 864e5 }); kept = !!db && await at('readwrite', s => s.put(cert, 'cert')).then(() => true, () => false) }
  let fp = cert.getFingerprints && cert.getFingerprints().find(f => f.algorithm === 'sha-256'); fp = fp && fp.value
  if (!fp) { const pc = new RTCPeerConnection({ certificates: [cert] }); pc.createDataChannel('t'); fp = (await pc.createOffer()).sdp.match(/^a=fingerprint:sha-256 (\S+)/im)[1]; pc.close() }
  return { cert, fp: hex(fp), kept }
})().catch(e => { mine = null; throw e })

const parts = sdp => { const g = r => (sdp.match(r) || [])[1]; return { u: g(/^a=ice-ufrag:(\S+)/m), w: g(/^a=ice-pwd:(\S+)/m), fp: hex(g(/^a=fingerprint:sha-256 (\S+)/im)), c: [...sdp.matchAll(/^a=candidate:\S+ 1 udp \d+ (\S+) (\d+) typ host/gim)].map(m => [m[1], +m[2]]) } }
const V4 = /^\d+\.\d+\.\d+\.\d+$/, best = c => { // which of its addresses a phone tells: the plain ones first, a home network before a phone company's, and one of the long ones as well if there is one
  const rank = a => /^192\.168\./.test(a) ? 0 : /^172\.(1[6-9]|2\d|3[01])\./.test(a) ? 1 : /^10\./.test(a) ? 2 : 3, v4 = c.filter(x => V4.test(x[0]) && !x[0].startsWith('127.')).sort((a, b) => rank(a[0]) - rank(b[0])), md = c.filter(x => /\.local$/.test(x[0])), v6 = c.filter(x => x[0].includes(':') && !/^(fe80|::1$)/i.test(x[0]))
  return v4.length ? [...v4.slice(0, 3), ...v6.slice(0, 1)] : [...md, ...v6].slice(0, 4)
}
export const plain = c => c.some(x => V4.test(x[0])) // an address the other phone can really use
const line = c => c.map(x => x[0].replace(/\.local$/, '~').replace(/:/g, '_') + '*' + x[1]).join(',')
const unline = s => s.split(',').filter(x => /^[\w.~-]+\*\d+$/.test(x)).map(x => { const [h, p] = x.split('*'); return [h.replace('~', '.local').replace(/_/g, ':'), +p] })
const answer = p => ['v=0', 'o=- 1 2 IN IP4 127.0.0.1', 's=-', 't=0 0', 'a=group:BUNDLE 0', 'm=application 9 UDP/DTLS/SCTP webrtc-datachannel', 'c=IN IP4 0.0.0.0', ...(p.c || []).map(([h, port], i) => `a=candidate:${i + 1} 1 udp ${2130706431 - i * 256} ${h} ${port} typ host`), 'a=ice-ufrag:' + p.u, 'a=ice-pwd:' + p.w, 'a=fingerprint:sha-256 ' + unhex(p.fp), 'a=setup:' + (!p.host ? 'passive' : p.one ? 'active' : 'actpass'), /* the host says hello first. When everybody knocked and said hello at once, one friend's hello got into the other's and neither came in */ 'a=mid:0', 'a=sctp-port:5000', 'a=max-message-size:262144', ''].join('\r\n')

// The host's code is a link, so any phone's own camera can open it too. The friend's (only ever scanned by the game) and those of version 28 and before are a row of words
const p3 = n => b64(Uint8Array.of(0, n >> 8, n & 255)).slice(1), un3 = s => { const [, a, b] = un64('A' + s); return a << 8 | b } // a port in three letters
export const link = (p, more = []) => HOME + '#w1.' + [p.u, p.w].map(s => s.replace(/\+/g, '-').replace(/\//g, '_')).join('.') + '.' + p.fp + '.' + line(p.c) + (more.length ? '!' + more.map(p3).join('') : '') // more: the ports of the other doors, all at the first address
const words = (p, to) => ['CL1a', p.u, p.w, p.fp, line(p.c), ...(to ? [to] : [])].join(' ') // to: which code of the host's this answers. A host of version 28 doesn't expect that word
export function read(s) { // what's on a code: { k: 'o' } the host's, { k: 'a' } a friend's, { k: 'g' } a game on the server, or nothing of ours
  s = String(s).trim(); let m, p
  if (m = s.match(/[?&]g=([A-Za-z]{4})\b/)) return { k: 'g', code: m[1].toUpperCase() }
  if (m = s.match(/(?:^|#)w1\.([\w-]{4,64})\.([\w-]{16,128})\.([\w-]{43})\.([\w.~*,-]+)(?:!((?:[\w-]{3})+))?$/)) { const f = x => x.replace(/-/g, '+').replace(/_/g, '/'), c = unline(m[4]); p = { k: 'o', u: f(m[1]), w: f(m[2]), fp: m[3], c: [...c, ...(c[0] && m[5] ? m[5].match(/.{3}/g).map(x => [c[0][0], un3(x)]) : [])], one: true } }
  else if (m = s.match(/^CL1([oa]) ([\w+/]{4,64}) ([\w+/]{16,128}) ([\w-]{43}) ?(\S*)(?: ([\w+/]{4,64}))?$/)) p = { k: m[1], u: m[2], w: m[3], fp: m[4], c: unline(m[5]), to: m[6] }
  return p || null
}
const agreed = async (o, fp) => { const h = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(`${o.u} ${o.w} ${fp}`))), s = btoa(String.fromCharCode(...h)); return { u: s.slice(0, 8), w: s.slice(8, 40), fp } } // both sides get the same two names
const ready = pc => new Promise(r => { if (pc.iceGatheringState === 'complete') return r(); pc.onicegatheringstatechange = () => pc.iceGatheringState === 'complete' && r(); setTimeout(r, 2500) })
const through = pc => ['connected', 'completed'].includes(pc.iceConnectionState)
const stats = async (pc, f) => { try { return [...(await pc.getStats()).values()].filter(f) } catch { return [] } }
export let used = 0 // how many connections this page has made. Chrome only looks at which networks there are when the first one is made, so after a change of Wi-Fi the page has to start fresh (`again` in main.js)

// The hosting phone. known: the fingerprints of everybody it has played with. say('knock'): somebody has scanned the code. say('stranger'): and it's nobody this phone knows. took(door): somebody is in, with the line to them
const DOORS = 5, rename = (sdp, n) => sdp.replace(/^a=ice-ufrag:.*$/m, 'a=ice-ufrag:' + n.u).replace(/^a=ice-pwd:.*$/m, 'a=ice-pwd:' + n.w)
export async function invite(known = [], say = () => {}, took = () => {}) {
  const { cert } = await who(), doors = [], callers = new Map(); let me, over = false, last = 0, turns = 0 // callers: who has knocked, by the port they knock from, which is the same at every door
  const make = async names => {
    const pc = new RTCPeerConnection({ certificates: [cert] }), ch = pc.createDataChannel('t'), d = { pc, ch, list: [], fp: '', busy: false, row: Promise.resolve(), end() { try { pc.close() } catch {} } }; used++; ch.pc = pc
    const o = await pc.createOffer(); try { await pc.setLocalDescription(names ? { type: 'offer', sdp: rename(o.sdp, names) } : o) } catch (e) { d.end(); if (names) return null; throw e }
    await ready(pc); d.me = parts(pc.localDescription.sdp); d.me.c = best(d.me.c); if (names && d.me.u !== names.u) { d.end(); return null }
    ch.addEventListener('open', () => { claim(d); last = Date.now(); took(d); mark(d) }, { once: true }); return d
  }
  const take = (d, p) => d.row = d.row.then(async () => { if (over && !d.busy || d.ch.readyState !== 'connecting') return; d.fp = p.fp; if (d.pc.signalingState === 'stable') await d.pc.setLocalDescription(await d.pc.createOffer()); await d.pc.setRemoteDescription({ type: 'answer', sdp: answer(p) }) }).catch(() => {})
  const free = () => doors.filter(d => !d.busy), claim = d => { if (d.busy) return; d.busy = true; const L = d.list.filter(f => f !== d.fp), F = free(); d.list = []; L.forEach((f, i) => F.length && F[i % F.length].list.push(f)) } // this door has found its friend, so the others it was there for go to the next doors
  const pairs = async d => { const S = await stats(d.pc, s => s.type === 'candidate-pair' || s.type === 'remote-candidate'), P = {}; for (const s of S) if (s.type === 'remote-candidate') P[s.id] = s.port; return S.filter(s => s.type === 'candidate-pair').map(s => ({ port: P[s.remoteCandidateId], n: s.requestsReceived || 0, ours: s.requestsSent > 0 })) }
  const fits = async d => through(d.pc) || (await pairs(d)).some(q => q.ours) // a browser only starts to answer a knock once the names fit, so that's how it shows
  const mark = async d => { for (const t of [120, 500]) { await wait(t); for (const q of await pairs(d)) if (q.ours) (callers.get(q.port) || callers.set(q.port, { first: Date.now(), n: 0 }).get(q.port)).in = true } } // whoever is behind this door isn't waiting any more. (A browser's figures can be a moment old, so it looks twice)
  const waiting = () => [...callers.values()].filter(c => c.told && !c.in && Date.now() - c.at < 9000).length // strangers who are still standing there
  const listen = async () => {
    while (!over) {
      await wait(200); const F = free(), now = Date.now(); if (!F.length) continue
      for (const q of await pairs(F[0])) { let c = callers.get(q.port); if (!c) { callers.set(q.port, c = { first: now, at: now, n: q.n }); turns = 3; if (!waiting()) say('knock') } else if (q.n !== c.n) { c.n = q.n; c.at = now } }
      if ([...callers.values()].some(c => !c.in && now - c.at < 9000)) for (const d of F) if (await fits(d)) { claim(d); mark(d) }
      if (turns && F.some(d => !d.busy && d.list.length > 1)) { turns--; await Promise.all(F.map(async d => { for (const f of d.list.length > 1 ? d.list.slice() : []) { if (over || d.busy) return; await take(d, await agreed(me, f)); for (let q = 0; q < 3 && !d.busy; q++) { await wait(55); if (await fits(d)) { claim(d); mark(d) } } } })) }
      for (const c of callers.values()) if (!c.in && !c.told && Date.now() - c.first > 900 && (c.first > last || c.at > last + 1200)) { c.told = true; say('stranger') } // everybody has had a go, and it's none of them
    }
  }
  me = (doors[0] = await make()).me; for (const d of await Promise.all(Array.from({ length: DOORS - 1 }, () => make(me)))) if (d && d.me.c[0] && me.c[0] && d.me.c[0][0] === me.c[0][0]) doors.push(d); else if (d) d.end()
  known.forEach((f, i) => doors[i % doors.length].list.push(f)); await Promise.all(doors.map(async d => d.list.length && take(d, await agreed(me, d.list[0])))); listen()
  return {
    code: link(me, doors.slice(1).map(d => d.me.c[0][1])), me, waiting,
    async answer(p) { // a stranger's code, scanned back
      let d = free().sort((a, b) => a.list.length - b.list.length)[0]; if (!d) { d = await make(me); if (!d) return null; doors.push(d) }
      claim(d); for (const x of p.c) (callers.get(x[1]) || callers.set(x[1], { first: Date.now(), n: 0 }).get(x[1])).in = true; await take(d, p); return d
    },
    about: () => `${doors.length} doors, ${callers.size} knocked, lines ${doors.map(d => d.pc.iceConnectionState).join(' ')}`,
    end() { over = true; for (const d of doors) if (d.ch.readyState !== 'open') d.end() }
  }
}

// The friend's phone. names: this host should know it, so one scan may be enough. Otherwise, or when the browser won't have the names, r.code is there for the host to scan back
export async function knock(o, names) {
  const { cert, fp } = await who(), pc = new RTCPeerConnection({ certificates: [cert] }); used++; let one = false
  const ch = new Promise(r => { pc.ondatachannel = e => { const c = e.channel; c.pc = pc; c.readyState === 'open' ? r(c) : c.addEventListener('open', () => r(c), { once: true }) } })
  await pc.setRemoteDescription({ type: 'offer', sdp: answer({ ...o, host: true }) }); const a = await pc.createAnswer()
  if (names && o.one) { names = await agreed(o, fp); try { await pc.setLocalDescription({ type: 'answer', sdp: rename(a.sdp, names) }); one = true } catch {} }
  if (!one) await pc.setLocalDescription(a); await ready(pc); const me = parts(pc.localDescription.sdp); me.c = best(me.c); if (me.u !== names.u) one = false // a browser may also just go on with its own
  return {
    code: words(me, o.one && o.u), me, one, host: o, ch, pc, end() { try { pc.close() } catch {} },
    async heard() { let asked = 0, back = 0; for (const s of await stats(pc, s => s.type === 'candidate-pair')) { asked += s.requestsSent || 0; back += (s.responsesReceived || 0) + (s.requestsReceived || 0) } return { asked, back: back || +through(pc) } } // does anything come back from the other phone at all?
  }
}
// Joins a finished connection to the table on the hosting phone
export function attach(link, inv) {
  const { ch, pc } = inv; let g, heard = Date.now(), last = heard, beat, over = false, hello
  const end = () => { if (over) return; over = true; clearInterval(beat); g && g.gone(); inv.end() }
  const sit = () => { g = link.guest(m => { if (ch.readyState === 'open') ch.send(JSON.stringify(m)) }, () => setTimeout(end, 200)) }
  const go = () => {
    heard = last = Date.now(); sit()
    // A phone that goes quiet has usually just been switched to another app. It is marked away, but the line stays open: it comes back to life by itself, even minutes later. (Hanging up here meant scanning the codes again after every text message.)
    beat = setInterval(() => { const n = Date.now(); if (n - last > 9000) heard = n; last = n; if (g && n - heard > 14000) { g.gone(); g = null } if (n - heard > 36e5) return end(); if (ch.readyState === 'open') try { ch.send('{"t":"ping"}') } catch {} }, 4000)
  }
  ch.onmessage = e => { heard = Date.now(); if (over || e.data.length > 4000) return; let m; try { m = JSON.parse(e.data) } catch { return } if (m.t === 'hi') hello = m; if (!g) { if (!hello) return; sit(); if (m.t !== 'hi') g.msg(hello) } if (m.t !== 'ping') g.msg(m) }
  ch.onclose = end; ch.readyState === 'open' ? go() : ch.addEventListener('open', go, { once: true })
  return end
}

// What this phone can say about why nothing gets through. A page isn't told about most of it, so this is what's known, not what's wrong
export async function phone() {
  const n = navigator, d = n.userAgentData, v = d && d.getHighEntropyValues ? await d.getHighEntropyValues(['platformVersion', 'fullVersionList']).catch(() => ({})) : {}, ua = n.userAgent, brand = s => (d && d.brands || []).some(b => b.brand.includes(s))
  const android = /Android/.test(ua) ? parseInt(v.platformVersion) || +(ua.match(/Android (\d+)/) || [])[1] || 1 : 0, app = /CornerLotApp/.test(ua) ? '' : n.brave ? 'Brave' : brand('Samsung') || /SamsungBrowser/.test(ua) ? 'Samsung Internet' : brand('Edge') || /EdgA/.test(ua) ? 'Edge' : /Firefox/.test(ua) ? 'Firefox' : /OPR/.test(ua) ? 'Opera' : android ? 'Chrome' : ''
  let local = ''; for (const name of ['local-network', 'local-network-access']) try { local = (await n.permissions.query({ name })).state; break } catch {}
  return { android, app, local, mobile: !!(n.connection && n.connection.type === 'cellular'), net: n.connection && n.connection.type || '', build: (v.fullVersionList || []).map(b => b.brand + ' ' + b.version).filter(b => !/Not.?A/i.test(b)).join(', ') || ua }
}
export const apart = (a, b) => { const net = c => c.filter(x => V4.test(x[0])).map(x => x[0].split('.').slice(0, 3).join('.')); const A = net(a), B = net(b); return !!A.length && !!B.length && !A.some(x => B.includes(x)) } // their addresses don't belong together, so most likely it isn't the same Wi-Fi
