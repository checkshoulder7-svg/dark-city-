// makes out/spin/index.html, one file with everything in it: node art/spin.mjs
import fs from 'fs'; import { build } from 'esbuild'
const F = [['Big Shoulders', '@fontsource-variable/big-shoulders/files/big-shoulders-latin-standard-normal.woff2'], ['Overpass Variable', '@fontsource-variable/overpass/files/overpass-latin-wght-normal.woff2']]
const css = F.map(([n, f]) => `@font-face{font-family:'${n}';font-weight:100 900;font-display:swap;src:url(data:font/woff2;base64,${fs.readFileSync('node_modules/' + f).toString('base64')}) format('woff2')}`).join('')
const r = await build({ entryPoints: ['art/spin.js'], bundle: true, minify: true, format: 'esm', target: 'es2020', write: false, logLevel: 'warning' }), js = r.outputFiles[0].text.replace(/<\/script/g, '<\\/script')
fs.mkdirSync('out/spin', { recursive: true }); fs.writeFileSync('out/spin/index.html', fs.readFileSync('art/spin.html', 'utf8').replace('/*FONTS*/', () => css).replace('/*CODE*/', () => js)); console.log((fs.statSync('out/spin/index.html').size / 1024).toFixed(0) + ' KB')
