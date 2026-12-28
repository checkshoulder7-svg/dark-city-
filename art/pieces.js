// every piece from four sides: node tests/pages.mjs pieces, then open out/pieces.html?16,17 (their numbers). Add &z=800 for bigger pictures, &v=2 for one side only, &near=1.6 to go closer, &at=.6 to look higher up
import { WebGLRenderer, Scene, PerspectiveCamera, LinearSRGBColorSpace } from 'three'
import { U, body } from '../src/geo.js'
import { token } from '../src/charms.js'
import { COLORS } from '../src/faces.js'
const [ids, ...more] = (location.search.slice(1) || '0').split('&'), O = Object.fromEntries(more.map(s => s.split('='))), Z = +O.z || 420, near = +O.near || 1, at = O.at ? +O.at : .39, L = ids.split(',').map(Number)
const all = [[-.75, 1.05, 2.45], [.6, 1.05, 2.45], [2.6, 1.05, 2.0], [-.75, 2.3, 1.3], [0, .55, 2.6], [1.5708, .55, 2.6], [3.1416, .55, 2.6], [0, 2.7, .02]], V = (O.v || '0,1,2,3').split(',').map(i => all[i])
const gl = new WebGLRenderer({ antialias: true, preserveDrawingBuffer: true })
gl.outputColorSpace = LinearSRGBColorSpace; gl.setSize(Z * V.length, Z * L.length); document.body.style.overflow = 'auto'; document.body.append(gl.domElement); gl.setClearColor('#14151d'); gl.setScissorTest(true)
L.forEach((tk, r) => { const g = token(tk), s = new Scene(), m = body(g, { own: COLORS[r % 6], key: +O.key || .34 }); s.add(m); console.log(tk, 'corners', g.attributes.position.count, 'triangles', g.index.count / 3); V.forEach(([w, y, z], c) => { m.rotation.y = w; const k = new PerspectiveCamera(24 / near, 1, .1, 20); k.position.set(0, y, z); k.lookAt(0, at, 0); k.updateMatrixWorld(); U.uRight.value.set(1, 0, 0); const Y = (L.length - 1 - r) * Z; gl.setViewport(c * Z, Y, Z, Z); gl.setScissor(c * Z, Y, Z, Z); gl.render(s, k) }) })
document.title = 'ok'
