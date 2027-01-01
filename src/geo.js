// A small mesh builder and the one shader nearly everything solid is drawn with.
import { BufferGeometry, Float32BufferAttribute, Matrix4, Matrix3, Vector3, Quaternion, Euler, Color, ShaderMaterial, DoubleSide, Mesh, CustomBlending, OneFactor, OneMinusSrcAlphaFactor } from 'three'

export const FLAT = 0, WIN = 1, OWN = 2, GLOW = 3, SHINE = 4, SHOWN = 5, EDGE = 6, ROOF = 7, LEAF = 8, BLINK = 9, SOIL = 10, METAL = 11, LIT = 13, WOOD = 14, GLASS = 15, POLISH = 16
export const rgb = h => { const c = parseInt(h.slice(1), 16); return [(c >> 16 & 255) / 255, (c >> 8 & 255) / 255, (c & 255) / 255] }
export const M = (x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, s = 1, sy = s, sz = s) => new Matrix4().compose(new Vector3(x, y, z), new Quaternion().setFromEuler(new Euler(rx, ry, rz)), new Vector3(s, sy, sz))
const a = new Vector3(), b = new Vector3(), n = new Vector3()

export class Geo {
  constructor() { this.p = []; this.n = []; this.c = []; this.f = []; this.u = []; this.i = []; this.m = null; this.o = 0; this.grain = 1; this.gloss = 0; this.along = 1; this.thick = .16 }
  with(m, fn) { const o = this.m; const O = this.o; this.m = o ? o.clone().multiply(m) : m; this.o = (O + m.elements[12] * 3.1 + m.elements[13] * 5.3 + m.elements[14] * 7.7) % 9; this.nm = new Matrix3().getNormalMatrix(this.m); fn(); this.m = o; this.o = O; this.nm = o && new Matrix3().getNormalMatrix(o); return this }
  v(x, y, z, nx, ny, nz, c, u, w, fw, fh, k, s) {
    if (k === WOOD || k === METAL) { const q = this.grain, e = this.along; u = ((e ? x : y) + this.o) * q; w = ((e === 1 ? y : e ? z : x) + this.o * .7) * q; fw = (e === 2 ? y : z) * q; fh = 99 + this.gloss } else if (k === GLASS) fh = 99 + this.thick // glass: how big round it is there. Wood: where on its own part this is, for the grain, and how polished it is
    a.set(x, y, z); b.set(nx, ny, nz); if (this.m) { a.applyMatrix4(this.m); b.applyMatrix3(this.nm).normalize() }
    this.p.push(a.x, a.y, a.z); this.n.push(b.x, b.y, b.z); this.c.push(c[0], c[1], c[2]); this.u.push(u, w); this.f.push(fw, fh, k, s); return this.p.length / 3 - 1
  }
  quad(A, B, C, D, c, k = 0, s = 0) { // counter-clockwise from outside; A to B is the width, A to D the height
    const ab = [B[0] - A[0], B[1] - A[1], B[2] - A[2]], ad = [D[0] - A[0], D[1] - A[1], D[2] - A[2]], w = Math.hypot(...ab), h = Math.hypot(...ad)
    n.set(ab[1] * ad[2] - ab[2] * ad[1], ab[2] * ad[0] - ab[0] * ad[2], ab[0] * ad[1] - ab[1] * ad[0]).normalize(); const N = [n.x, n.y, n.z]
    const q = [this.v(...A, ...N, c, 0, 0, w, h, k, s), this.v(...B, ...N, c, w, 0, w, h, k, s), this.v(...C, ...N, c, w, h, w, h, k, s), this.v(...D, ...N, c, 0, h, w, h, k, s)]
    this.i.push(q[0], q[1], q[2], q[0], q[2], q[3])
  }
  tri(A, B, C, c, k = 0, s = 0, both) {
    n.set(B[0] - A[0], B[1] - A[1], B[2] - A[2]).cross(a.set(C[0] - A[0], C[1] - A[1], C[2] - A[2])).normalize(); const N = [n.x, n.y, n.z]
    const q = [A, B, C].map(P => this.v(...P, ...N, c, 9, 9, 99, 99, k, s)); this.i.push(...q); if (both) this.tri(A, C, B, c, k, s)
  }
  box(x, y, z, w, h, d, c, k = 0, s = 0, top = c, tk = k === WIN ? EDGE : k) { // y is the bottom
    const X = x - w / 2, Y = y, Z = z - d / 2, x1 = x + w / 2, y1 = y + h, z1 = z + d / 2
    this.quad([X, Y, z1], [x1, Y, z1], [x1, y1, z1], [X, y1, z1], c, k, s); this.quad([x1, Y, Z], [X, Y, Z], [X, y1, Z], [x1, y1, Z], c, k, s + 1)
    this.quad([x1, Y, z1], [x1, Y, Z], [x1, y1, Z], [x1, y1, z1], c, k, s + 2); this.quad([X, Y, Z], [X, Y, z1], [X, y1, z1], [X, y1, Z], c, k, s + 3)
    this.quad([X, y1, z1], [x1, y1, z1], [x1, y1, Z], [X, y1, Z], top, tk, s + 4); return this
  }
  frame(x, y, z, w, h, d, c, k, t = .03) { this.box(x, y, z + d / 2 - t / 2, w, h, t, c, k); this.box(x, y, z - d / 2 + t / 2, w, h, t, c, k); this.box(x - w / 2 + t / 2, y, z, t, h, d - t * 2, c, k); return this.box(x + w / 2 - t / 2, y, z, t, h, d - t * 2, c, k) }
  prism(x, y, z, w, h, d, c, k = 0, s = 0) { // a gable roof, ridge along z
    const X = x - w / 2, x1 = x + w / 2, Z = z - d / 2, z1 = z + d / 2, t = y + h
    this.quad([x1, y, z1], [x1, y, Z], [x, t, Z], [x, t, z1], c, k, s); this.quad([X, y, Z], [X, y, z1], [x, t, z1], [x, t, Z], c, k, s)
    this.tri([X, y, z1], [x1, y, z1], [x, t, z1], c, k, s); this.tri([x1, y, Z], [X, y, Z], [x, t, Z], c, k, s); return this
  }
  pyr(x, y, z, w, h, d, c, k = 0, s = 0) {
    const X = x - w / 2, x1 = x + w / 2, Z = z - d / 2, z1 = z + d / 2, T = [x, y + h, z]
    this.tri([X, y, z1], [x1, y, z1], T, c, k, s); this.tri([x1, y, z1], [x1, y, Z], T, c, k, s); this.tri([x1, y, Z], [X, y, Z], T, c, k, s); this.tri([X, y, Z], [X, y, z1], T, c, k, s); return this
  }
  // rings: [[y, rx, rz?, cx?, cz?]...] bottom to top. col is a colour or (i, j) => colour; flat keeps hard corners
  turn(rings, seg, col, k = 0, s = 0, flat = false, rot = 0) {
    const P = (i, j) => { const e = rings[i], y = e[0], r = e[1], q = e[2] === undefined ? r : e[2], cx = e[3] || 0, cz = e[4] || 0, t = j / seg * Math.PI * 2 + rot; return [cx + Math.sin(t) * r, y, cz + Math.cos(t) * q] }
    const nr = (i, t) => { const p = rings[Math.max(0, i - 1)], q = rings[Math.min(rings.length - 1, i + 1)], dy = q[0] - p[0], dr = q[1] - p[1], l = Math.hypot(dy, dr) || 1; return [Math.sin(t) * dy / l, -dr / l, Math.cos(t) * dy / l] }
    let h = 0
    for (let i = 0; i < rings.length - 1; i++) {
      const h1 = h + Math.hypot(rings[i + 1][0] - rings[i][0], rings[i + 1][1] - rings[i][1]), R = Math.max(rings[i][1], rings[i + 1][1])
      for (let j = 0; j < seg; j++) {
        const c = typeof col === 'function' ? col(i, j) : col, kk = Array.isArray(k) ? k[i] : typeof k === 'function' ? k(i, j) : k
        if (flat) { if (rings[i + 1][1] < 1e-4) this.tri(P(i, j), P(i, j + 1), P(i + 1, j), c, kk, s); else if (rings[i][1] < 1e-4) this.tri(P(i, j), P(i + 1, j + 1), P(i + 1, j), c, kk, s); else this.quad(P(i, j), P(i, j + 1), P(i + 1, j + 1), P(i + 1, j), c, kk, s + j); continue }
        const t0 = j / seg * Math.PI * 2 + rot, t1 = (j + 1) / seg * Math.PI * 2 + rot, u0 = t0 * R, u1 = t1 * R, U = 7 * R, H = 99
        const q = [this.v(...P(i, j), ...nr(i, t0), c, u0, h, U, H, kk, s), this.v(...P(i, j + 1), ...nr(i, t1), c, u1, h, U, H, kk, s), this.v(...P(i + 1, j + 1), ...nr(i + 1, t1), c, u1, h1, U, H, kk, s), this.v(...P(i + 1, j), ...nr(i + 1, t0), c, u0, h1, U, H, kk, s)]
        this.i.push(q[0], q[1], q[2], q[0], q[2], q[3])
      }
      h = h1
    }
    return this
  }
  ball(x, y, z, r, c, k = SHINE, seg = 14, sy = 1, sz = 1) { const R = []; for (let i = 0; i <= 9; i++) { const t = -Math.PI / 2 + i / 9 * Math.PI; R.push([Math.sin(t) * r * sy, Math.max(1e-5, Math.cos(t) * r), Math.max(1e-5, Math.cos(t) * r * sz)]) } return this.with(M(x, y, z), () => this.turn(R, seg, c, k)) }
  rod(A, B, r, c, k = SHINE, seg = 7, r2 = r) { const d = new Vector3(B[0] - A[0], B[1] - A[1], B[2] - A[2]), l = d.length(), q = new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), d.normalize()); return this.with(new Matrix4().compose(new Vector3(...A), q, new Vector3(1, 1, 1)), () => this.turn([[0, 1e-5], [0, r], [l, r2], [l, 1e-5]], seg, c, k)) }
  // a tube with changing thickness along points [[x, y, z, rx, ry]]; col can be (i, angle01) => colour
  loft(pts, seg, col, k = SHINE) {
    const V = pts.map(p => new Vector3(p[0], p[1], p[2])), base = this.p.length / 3, side = new Vector3(), up = new Vector3(), t = new Vector3()
    const ring = pts.map((p, i) => { t.copy(V[Math.min(V.length - 1, i + 1)]).sub(V[Math.max(0, i - 1)]).normalize(); side.set(1, 0, 0).addScaledVector(t, -t.x).normalize(); up.crossVectors(t, side).normalize(); return { s: side.clone(), u: up.clone() } })
    pts.forEach((p, i) => { for (let j = 0; j <= seg; j++) { const g = j / seg * Math.PI * 2, c = Math.cos(g), z = Math.sin(g), { s, u } = ring[i], rx = p[3], ry = p[4] ?? p[3], q = V[i].clone().addScaledVector(s, c * rx).addScaledVector(u, z * ry), N = s.clone().multiplyScalar(c).addScaledVector(u, z); this.v(q.x, q.y, q.z, N.x, N.y, N.z, typeof col === 'function' ? col(i, j / seg) : col, 9, 9, 99, 99, k, 0) } })
    for (let i = 0; i < pts.length - 1; i++) for (let j = 0; j < seg; j++) { const q = base + i * (seg + 1) + j, w = q + seg + 1; this.i.push(q, w, w + 1, q, w + 1, q + 1) } return this
  }
  add(g, c, k = 0, m) { // take in a three.js shape
    const go = () => { const P = g.attributes.position, N = g.attributes.normal, o = this.p.length / 3; for (let i = 0; i < P.count; i++) this.v(P.getX(i), P.getY(i), P.getZ(i), N.getX(i), N.getY(i), N.getZ(i), typeof c === 'function' ? c(P.getX(i), P.getY(i), P.getZ(i), N.getX(i), N.getY(i), N.getZ(i)) : c, 9, 9, 99, 99, k, 0); if (g.index) for (let i = 0; i < g.index.count; i++) this.i.push(o + g.index.getX(i)); else for (let i = 0; i < P.count; i++) this.i.push(o + i) }
    m ? this.with(m, go) : go(); return this
  }
  build() { const g = new BufferGeometry(), F = (n, a, s) => g.setAttribute(n, new Float32BufferAttribute(a, s)); F('position', this.p, 3); F('normal', this.n, 3); F('col', this.c, 3); F('uv', this.u, 2); F('f', this.f, 4); g.setIndex(this.i); return g }
}

export const U = { uMist: { value: 0 }, uDrift: { value: null }, uTime: { value: 0 }, uRight: { value: new Vector3(1, 0, 0) }, uNight: { value: 1 } } // shared by everything
const VS = `
attribute vec3 col; attribute vec4 f; uniform float uGrow; varying vec3 vC,vN,vW; varying vec4 vF; varying vec2 vU; varying float vY;
void main(){ vec3 p=position; p.y*=uGrow; vY=p.y; vec4 w=modelMatrix*vec4(p,1.); vW=w.xyz; vN=mat3(modelMatrix)*normal; vC=col; vF=f; vU=uv; if(abs(normal.y)<.5&&f.y<90.){ vU.y*=uGrow; vF.y*=uGrow; } gl_Position=projectionMatrix*viewMatrix*w; }`
// Fog, for as long as it's in the news. One bank of it lies over the whole table: thick in the middle and between the buildings, thinner over the spaces. From there `spill` in world.js pours it over the edge, and SEAFOG carries it on across the water into the night (version 41, the owner: "Looks like it suddenly cuts off, make it either wisp out or make it effect the whole environment").
// Worked out where each point of the board is seen from: how much of the fog the eye looks through to get there, in five steps. Nothing extra is drawn, and it costs nothing when there is none
export const MIST = `uniform float uMist; uniform sampler2D uDrift;
float thick(vec3 p){ vec2 q=p.xz; float n=texture2D(uDrift,q*.060+vec2(uTime*.0080,uTime*.0030)+p.y*.040).r*.62+texture2D(uDrift,q*.150-vec2(uTime*.0130,-uTime*.0060)-p.y*.070).g*.38; float r=max(abs(p.x),abs(p.z));
  return (.22+2.3*smoothstep(.39,.61,n))*exp(-max(p.y,0.)*1.5)*mix(.92,1.,smoothstep(5.0,3.9,r))*mix(.62,1.,smoothstep(.7,1.5,length(q))); }
vec3 mist(vec3 o,vec3 w){ if(uMist<.004) return o; vec3 d=w-cameraPosition; float L=length(d); d/=L; float t0=clamp((1.9-cameraPosition.y)/min(d.y,-.02),0.,L), dt=(L-t0)/5.; if(dt<.0004) return o;
  float j=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))), T=1.; vec3 A=vec3(0.);
  for(int i=0;i<5;i++){ vec3 p=cameraPosition+d*(t0+(float(i)+j)*dt); float a=1.-exp(-thick(p)*uMist*dt); vec3 f=mix(vec3(.262,.232,.236),vec3(.232,.244,.318),smoothstep(0.,.8,p.y)); A+=T*a*f; T*=1.-a; }
  return o*T+A+o*(1.-T)*.30; }
`
// The fog on the water: two sheets of it that drift past each other, one a little above the other, over a haze that grows with the distance. Big banks with darker water between them, so it never looks like a grey floor
export const HAZE = 'vec3(.112,.106,.142)'
export const SEAFOG = `uniform float uMist; uniform sampler2D uDrift;
float bank(vec2 q,float h){ return texture2D(uDrift,q*.021+vec2(uTime*.0022+h,uTime*.0011)).r*.60+texture2D(uDrift,q*.070-vec2(uTime*.0060,-uTime*.0030)+h*.7).g*.40; }
vec3 seafog(vec3 c,vec3 w,float bd){ if(uMist<.004) return c; float m=min(uMist,1.); vec3 v=w-cameraPosition; float L=length(v); vec2 up=v.xz/max(-v.y,.6); float near=exp(-max(bd,0.)*.11);
  float a=smoothstep(.36,.66,bank(w.xz,0.)), b=smoothstep(.40,.68,bank(w.xz-up*.55,.37)); float d=1.-(1.-a*mix(.44,.78,near))*(1.-b*mix(.30,.46,near)); d=max(d,mix(.16,.34,near));
  c=mix(c,mix(vec3(.150,.143,.186),vec3(.335,.322,.392),(a*.6+b*.4)*mix(.45,1.,near)),d*m); return mix(c,${HAZE},(1.-exp(-L*.0105))*.92*m); }
`
const FS = `
precision highp float; uniform vec3 uOwn,uRight; uniform mat4 modelMatrix; uniform float uLit,uTime,uFade,uCity,uPop,uDeep,uHush,uKey,uPane; varying vec3 vC,vN,vW; varying vec4 vF; varying vec2 vU; varying float vY;
${MIST}vec3 sky(vec3 R){ // the night around a piece: warm streets below, the last ember on the left, the moon on the right, and one big soft lamp overhead, a little in front
  vec3 Z=vec3(-uRight.z,0.,uRight.x); float x=dot(R,uRight), y=R.y, z=dot(R,Z);
  vec3 e=mix(vec3(.150,.140,.145),vec3(.155,.170,.225),smoothstep(-.35,.45,y)); e+=vec3(.235,.240,.265)*max(z,0.); e+=vec3(.50,.41,.39)*exp(-pow((y-.22)*2.7,2.))*smoothstep(.25,-.9,z)*.62;
  e+=vec3(1.0,.64,.44)*smoothstep(.30,.98,-x)*exp(-pow(y-.10,2.)*5.)*.72;
  e+=vec3(.44,.60,1.0)*smoothstep(.20,.95,x)*exp(-pow(y-.15,2.)*5.)*.80;
  float lamp=smoothstep(.45,.88,dot(R,normalize(uRight*-.18+vec3(0.,.86,0.)+Z*.50))); e+=vec3(1.0,.965,.91)*lamp*1.02;
  e+=vec3(.95,.97,1.)*smoothstep(.075,.02,abs(x-.52))*smoothstep(-.05,.35,y)*smoothstep(.95,.6,y)*.75; // the edge of a tall window
  return e+vec3(.52,.36,.26)*smoothstep(-.10,-.85,y)*.42; }
float n3(vec3 p){ vec3 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); float a=dot(i,vec3(1.,57.,113.)); vec4 h=fract(sin(vec4(a,a+1.,a+57.,a+58.))*43758.5453), g=fract(sin(vec4(a+113.,a+114.,a+170.,a+171.))*43758.5453), m=mix(h,g,f.z); vec2 q=mix(m.xz,m.yw,f.x); return mix(q.x,q.y,f.y); }
float h1(vec2 p){ return fract(sin(dot(p,vec2(41.31,289.17)))*43758.5453); }
void main(){
  int k=int(vF.z+.5); vec3 N=normalize(vN); if(!gl_FrontFacing||uPane>1.5) N=-N; float A=uFade; float s=dot(N,uRight), up=max(N.y,0.);
  vec3 V=normalize(cameraPosition-vW), c=vC, o; if(k==2||k==5||k==13) c=uOwn;
  // the last light: a little ember from the left, a cool moon from the right, a dim sky above
  vec3 L=vec3(.30,.31,.37)+vec3(.60,.38,.28)*max(-s,0.)*.60+vec3(.27,.34,.48)*max(s,0.)*.55+vec3(.46,.47,.55)*up*.68;
  if(k==2){ o=mix(c*.07+vec3(.03,.03,.045),c*(.30+.16*up+.08*abs(s)),uLit); }
  else if(k==3){ o=c*.86; }
  else if(k==10){ // the land a property stands on: the colour of its space, whoever owns it, and a line round it. The number says which edges have no line
    int m=int(vF.w+.5); vec4 D=vec4(vU,vF.xy-vU); float d=9.; if((m&1)==0) d=min(d,D.x); if((m&2)==0) d=min(d,D.z); if((m&4)==0) d=min(d,D.y); if((m&8)==0) d=min(d,D.w); float a=fwidth(d)+1e-5;
    o=c; if(m<15) o=mix(o,c*1.35+.012,1.-smoothstep(.014,.014+a,d)); }
  else if(k==9){ o=c*(.22+.78*pow(.5+.5*sin(uTime*1.5+vW.x*7.+vW.z*5.),3.)); }
  else if(k==11){ // cast metal: it shows the night around it
    float ao=clamp(1.-vF.w,0.,1.), nv=max(dot(N,V),0.); vec3 e=sky(reflect(-V,N));
    float fr=pow(1.-nv,4.); vec3 f0=c; o=e*mix(f0,vec3(.95),fr*.55)+f0*L*.30+f0*uKey*vec3(1.,.96,.90)*(.12+.40*nv*nv);
    o=mix(o*vec3(.26,.23,.22),o,smoothstep(.10,.95,ao)); o/=1.+max(o-.76,0.)*.75; }
  else if(k==14){ // varnished wood. The grain runs along each part: the rings of a trunk a little to one side, bent by a slow wobble, and fine fibres
    vec3 p=vec3(vU,vF.x); float ao=clamp(1.-vF.w,0.,1.), nv=max(dot(N,V),0.); vec2 q=p.xz+vec2(.13,.21)+p.y*vec2(.12,-.08);
    float r=length(q)*36.+n3(vec3(p.x*6.,p.y*1.7,p.z*6.))*1.5, a=fwidth(r), f=fract(r), late=mix(smoothstep(.48,.86,f)*(1.-smoothstep(.93,1.,f)),.22,smoothstep(.35,1.1,a)), fine=mix(n3(vec3(p.x*130.,p.y*8.,p.z*130.)),.5,smoothstep(.10,.45,a));
    vec3 b=mix(c*1.08,c*vec3(.66,.52,.43),late*mix(.50,.34,clamp(vF.y-99.,0.,1.)))*(.86+.20*fine+.08*n3(vec3(p.x*17.,p.y*3.1,p.z*17.)));
    o=b*(L*1.05+uKey*vec3(1.,.95,.87)*(.46+.92*nv)); o*=mix(vec3(.24,.19,.17),vec3(1.),smoothstep(.05,.95,ao)); float gl=clamp(vF.y-99.,0.,1.); o+=sky(reflect(-V,N))*(mix(.050,.150,gl)+mix(.70,.80,gl)*pow(1.-nv,4.))*mix(.2,1.,ao); o/=1.+max(o-.80,0.)*.7; }
  else if(k==15){ // coloured glass, in two layers: the far wall, and the near one that lets part of what's behind it through. Deeper in colour where it's thicker, light gathered at the far side, and hard bright spots
    float ao=clamp(1.-vF.w,0.,1.), nv=max(dot(N,V),0.), pale=min(c.r,min(c.g,c.b)); vec3 Z=vec3(-uRight.z,0.,uRight.x), R=reflect(-V,N), lamp=normalize(uRight*-.18+vec3(0.,.86,0.)+Z*.50), moon=normalize(uRight*.80+vec3(0.,.42,0.)+Z*.45);
    if(uPane>1.5){ // the far wall. Behind it, the base it stands on and the lit ring carry on through the glass, bent only a little
      mat3 Q=mat3(modelMatrix); vec3 b=normalize(normalize(-V+(N-V*nv)*.10)*Q), q=(vW-modelMatrix[3].xyz)*Q/dot(Q[0],Q[0]); float r=length(q.xz+b.xz*max(q.y-.083,0.)/max(-b.y,.02)), g=smoothstep(.0,1.,dot(N,lamp));
      vec3 G=mix(vec3(.215,.220,.275),vec3(.085,.080,.120),smoothstep(.300,.318,r)); G=mix(G,uOwn*1.60+.12,smoothstep(.244,.252,r)*(1.-smoothstep(.282,.290,r))); G=mix(vec3(.085,.080,.120),G,smoothstep(-.01,-.05,b.y));
      o=G*mix(c,vec3(1.),.55)*1.40+c*(.25+uKey*.42+pale*.40+g*(.52+uKey*.48))+g*g*.10; o*=mix(.55+.40*pale,1.,smoothstep(.0,.9,ao)); o+=c*(sky(R)*.22+pow(1.-nv,2.)*.34); }
    else {
      vec3 T=refract(-V,N,.68); float d=max(-2.*dot(T,N),0.); vec3 M=normalize(N+T*d), B=refract(T,-M,1.47); if(dot(B,B)<.01) B=reflect(T,-M); vec3 deep=pow(c,vec3(.50+1.05*d)); float g=smoothstep(.10,1.,dot(B,normalize(uRight*.25+vec3(0.,.80,0.)-Z*.55)));
      o=deep*(sky(B)*.90+.44+uKey*.62)+c*(g*(.55+uKey*.50)+.13)+g*g*.14; o*=mix(.42+.42*pale,1.,smoothstep(.0,.9,ao)); o+=c*pow(1.-nv,2.5)*.34; if(uPane>.5){ A=mix(.47,.94,pow(1.-nv,1.5)); o*=A; }
      vec3 e=sky(R)*(.055+.80*pow(1.-nv,5.)); e+=vec3(1.,.98,.94)*(smoothstep(.945,.985,dot(R,lamp))*.80+smoothstep(.80,.97,dot(R,lamp))*.12)+vec3(.72,.85,1.)*smoothstep(.972,.994,dot(R,moon))*.55; o+=e; }
    o*=1.-.20*pale; o/=1.+max(o-.62,0.)*.74; }
  else if(k==16){ // polished white or black, like a good chess set: soft shade and a little warmth in the creases of the white, and a clear shine that has to carry the shape of the black
    float ao=clamp(1.-vF.w,0.,1.), nv=max(dot(N,V),0.), dk=1.-smoothstep(.12,.45,max(c.r,max(c.g,c.b))), fr=pow(1.-nv,4.); vec3 R=reflect(-V,N), Z=vec3(-uRight.z,0.,uRight.x), H=normalize(uRight*-.30+vec3(0.,.80,0.)+Z*.52); float w=.5+.5*dot(N,H), ld=dot(R,normalize(uRight*-.18+vec3(0.,.86,0.)+Z*.50));
    vec3 l=vec3(.285,.290,.320)+vec3(1.,.985,.955)*w*w*(.50+uKey*.62)+vec3(.60,.40,.30)*max(-s,0.)*.12+vec3(.28,.38,.58)*max(s,0.)*.16; o=c*l*mix(mix(vec3(.56,.49,.47),vec3(.25),dk),vec3(1.),smoothstep(.05,.92,ao));
    vec3 e=sky(R); e=mix(e,vec3(dot(e,vec3(.3,.5,.2))),dk*.55); o+=e*(mix(.050,.200,dk)+mix(.36,.62,dk)*fr)*mix(.22,1.,ao); o+=vec3(1.,.99,.97)*(smoothstep(.915,.975,ld)*mix(.20,.62,dk)+smoothstep(.55,.95,ld)*mix(.04,.09,dk))*mix(.3,1.,ao); o/=1.+max(o-.88,0.)*.80; }
  else if(k==13){ // the player's colour, as a little lamp behind coloured glass
    float nv=max(dot(N,V),0.); o=c*(.70+.50*nv)+(c*.55+.45)*pow(nv,4.)*.26+.03; o*=mix(.72,1.,clamp(1.-vF.w,0.,1.)); }
  else if(k==4||k==5){
    vec3 L2=vec3(.36,.36,.47)+vec3(.72,.44,.34)*max(-s,0.)*.55+vec3(.24,.36,.62)*max(s,0.)*.50+vec3(.44,.45,.56)*up*.74;
    if(uKey>0.){ L2+=uKey*vec3(1.,.95,.88)*(.30+.70*max(dot(N,V),0.)); L2/=1.+max(L2-.70,0.)*.80; } // a piece carries its own lamp, held where you are, but never glares
    o=c*L2; vec3 H=normalize(normalize(-uRight*.45+vec3(0.,1.,0.)+V*.35)+V); o+=vec3(1.,.95,.90)*pow(max(dot(N,H),0.),40.)*.34*(1.-.85*smoothstep(.78,.96,V.y));
    o+=mix(vec3(.62,.36,.28),vec3(.24,.40,.72),s*.5+.5)*pow(1.-max(dot(N,V),0.),3.)*.30;
  } else {
    // a building somebody owns keeps its own dark stone; the owner shows in a breath of colour and a thin line round the roof
    vec3 w=c, own=mix(vec3(dot(uOwn,vec3(.35,.45,.20))),uOwn,.82); float mine=uLit*uCity; if(k==7) w=mix(c,own*.40,mine*.46); else if(k!=8) w=mix(c,own*.32,mine*.22);
    o=w*L*mix(1.42,1.02,step(.9,uDeep))*(1.+.06*min(uHush,1.))*mix(1.,.62,step(1.5,uHush)); o*=mix(.42,1.,smoothstep(0.,uDeep,vY)); o+=w*vec3(1.9,1.15,.62)*exp(-vY*2.5/uDeep)*.62*(1.-up);
    vec2 e=min(vU,vF.xy-vU); float d=min(e.x,e.y), a=fwidth(d)+1e-5;
    if(k==1){
      float sd=floor(vF.w*4.+.5)*.25, st=fract(sd*.6180), ch=h1(vec2(sd,3.7)); vec2 z=st<.32?vec2(.050,.048):st<.52?vec2(.165,.044):st<.76?vec2(.034,.060):vec2(.042,.038);
      vec2 g=vU/z, id=floor(g), q=fract(g), fw=fwidth(g), lo=clamp(vec2(1.7,1.75)-fw*vec2(1.8,2.6),0.,1.); float lod=min(lo.x,lo.y);
      // some towers are nearly dark, some stretches of floors are busy, and now and then a whole floor is on
      float pt=h1(vec2(floor(id.y/6.),sd+2.3)), den=clamp(mix(.12,.66,ch*.45+pt*.55)+step(.91,h1(vec2(id.y,sd)))*.34,0.,.92), on=step(1.-den,h1(id+sd*7.13));
      vec2 m=smoothstep(vec2(.16,.24),vec2(.16,.24)+fw,q)*(1.-smoothstep(vec2(.84,.78)-fw,vec2(.84,.78),q)); float in1=step(.012,e.x)*step(.012,e.y), mm=m.x*m.y; vec2 jd=lo.y>.02?id:vec2(id.x,3.); float run=den*mix(.10,.92,h1(vec2(id.x+sd*3.1,9.7)))*m.x; // from high up the floors are too close together to tell apart, and each column of windows runs together into a streak of light
      o=mix(o,o*.55,mm*in1*lod);
      vec3 warm=mix(vec3(.96,.64,.34),vec3(.93,.77,.55),h1(jd*1.7+sd)); warm=mix(warm,vec3(.46,.61,.78),step(.89,h1(jd*2.3+sd)));
      o=mix(o,warm*(.46+.50*h1(jd+5.1))*max(0.,1.-.22*uHush)*(1.+.75*smoothstep(.12,.50,max(fw.x,fw.y))),mix(mix(den*.32,run,lo.x),on*mm,lod)*in1); // small and far away, the lights carry a little further
    }
    if(k!=8){ float l=1.-smoothstep(.006,.006+max(a,.004),d); vec3 r=o*1.45+.014; if(k==7){ l=max(l,(1.-smoothstep(.011,.011+a,d))*mine); r=mix(r,own*.66,mine*.9); } o=mix(o,r,l*.75); }
  }
  if(uKey<=0.) o=mist(o,vW); // never a piece
  o+=(uOwn*.45+.18)*uPop;
  gl_FragColor=vec4(o,A);
}`
export const solid = (o = {}) => new ShaderMaterial({ vertexShader: VS, fragmentShader: FS, side: o.both ? DoubleSide : 0, transparent: !!o.clear, ...(o.pane === 1 ? { blending: CustomBlending, blendSrc: OneFactor, blendDst: OneMinusSrcAlphaFactor } : {}), uniforms: { ...U, uPane: { value: o.pane || 0 }, uOwn: { value: new Color(...rgb(o.own || '#8f7bff')) }, uLit: { value: o.lit ?? 1 }, uFade: { value: 1 }, uGrow: { value: 1 }, uCity: { value: o.city ?? 1 }, uPop: { value: 0 }, uDeep: { value: o.deep ?? .42 }, uHush: { value: 0 }, uKey: { value: o.key ?? 0 } } })
// A piece, ready to stand somewhere. What's made of glass is drawn in two layers: the far wall, then the near one over it, so what's inside and behind shows through. (The owner: "make the fruits slightly more transparent".) Leaves are thin enough to be left as they are
export const body = (g, o = {}) => {
  if (g.userData.wall === undefined) { const f = g.attributes.f, I = g.index.array, rest = [], near = [], part = L => { const q = new BufferGeometry(); for (const n in g.attributes) q.setAttribute(n, g.attributes[n]); q.setIndex(L); return q }
    for (let i = 0; i < I.length; i += 3) (f.getZ(I[i]) === GLASS && f.getY(I[i]) > 99.01 ? near : rest).push(I[i], I[i + 1], I[i + 2])
    g.userData.wall = near.length ? { rest: part(rest), near: part(near), far: part(near.map((_, i) => near[i - i % 3 + [0, 2, 1][i % 3]])) } : null }
  const w = g.userData.wall, m = new Mesh(w ? w.rest : g, solid({ ...o, both: true })); m.walls = w ? [new Mesh(w.far, solid({ ...o, both: false, pane: 2 })), new Mesh(w.near, solid({ ...o, both: false, pane: 1 }))] : []
  for (const q of m.walls) { q.material.uniforms = { ...m.material.uniforms, uPane: q.material.uniforms.uPane }; m.add(q) } m.at = n => { m.renderOrder = n; m.walls.forEach((q, i) => { q.renderOrder = n + .3 * (i + 1) }); return m }; return m.at(0) }
