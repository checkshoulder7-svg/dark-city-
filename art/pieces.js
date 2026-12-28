// every piece from four sides: node tests/pages.mjs pieces, then open out/pieces.html?16,17 (their numbers)
import { WebGLRenderer, Scene, PerspectiveCamera, Mesh, LinearSRGBColorSpace } from 'three'
import { U, solid } from '../src/geo.js'
import { token } from '../src/charms.js'
import { COLORS } from '../src/faces.js'
const L = (location.search.slice(1) || '0').split(',').map(Number), Z = 420, gl = new WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }), V = [[-.75, 1.05, 2.45], [.6, 1.05, 2.45], [2.6, 1.05, 2.0], [-.75, 2.3, 1.3]]
gl.outputColorSpace = LinearSRGBColorSpace; gl.setSize(Z * V.length, Z * L.length); document.body.style.overflow = 'auto'; document.body.append(gl.domElement); gl.setClearColor('#14151d'); gl.setScissorTest(true)
L.forEach((tk, r) => { const g = token(tk), s = new Scene(), m = new Mesh(g, solid({ own: COLORS[r % 6], both: true, key: .34 })); s.add(m); console.log(tk, 'corners', g.attributes.position.count, 'triangles', g.index.count / 3); V.forEach(([w, y, z], c) => { m.rotation.y = w; const k = new PerspectiveCamera(24, 1, .1, 20); k.position.set(0, y, z * (c === 3 ? 1 : 1)); k.lookAt(0, .39, 0); k.updateMatrixWorld(); U.uRight.value.set(1, 0, 0); const Y = (L.length - 1 - r) * Z; gl.setViewport(c * Z, Y, Z, Z); gl.setScissor(c * Z, Y, Z, Z); gl.render(s, k) }) })
document.title = 'ok'
