
// ================= PARTICLES =================
const smokeTex = cvTex(64, 64, (g) => { for (let i = 0; i < 9; i++) { const x = 32 + rnd(-10, 10), y = 32 + rnd(-10, 10), r = rnd(12, 22), gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, 'rgba(255,255,255,.55)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64) } });
class PS {
 constructor(n, add, map) {
  this.n = n; this.i = 0; const g = new THREE.BufferGeometry(); this.p = new Float32Array(n * 3); this.c = new Float32Array(n * 4); this.s = new Float32Array(n); this.v = new Float32Array(n * 3); this.l = new Float32Array(n); this.L = new Float32Array(n); this.gr = new Float32Array(n); this.a0 = new Float32Array(n); this.gv = new Float32Array(n); this.dr = new Float32Array(n);
  g.setAttribute('position', new THREE.BufferAttribute(this.p, 3)); g.setAttribute('color', new THREE.BufferAttribute(this.c, 4)); g.setAttribute('size', new THREE.BufferAttribute(this.s, 1)); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e4);
  this.u = {map: {value: map}, scale: {value: 400}};
  const m = new THREE.ShaderMaterial({uniforms: this.u, transparent: true, depthWrite: false, blending: add ? THREE.AdditiveBlending : THREE.NormalBlending,
   vertexShader: 'attribute float size;attribute vec4 color;varying vec4 vC;uniform float scale;void main(){vec4 mv=modelViewMatrix*vec4(position,1.);gl_PointSize=min(400.,size*scale/max(.5,-mv.z));gl_Position=projectionMatrix*mv;vC=color;vC.a*=smoothstep(1.2,4.5,-mv.z);}',
   fragmentShader: 'uniform sampler2D map;varying vec4 vC;void main(){vec4 t=texture2D(map,gl_PointCoord);float a=vC.a*t.a;if(a<.004)discard;gl_FragColor=vec4(vC.rgb*t.rgb,a);}'});
  this.pts = new THREE.Points(g, m); this.pts.frustumCulled = false; this.pts.renderOrder = add ? 3 : 2; SC.add(this.pts) }
 add(x, y, z, vx, vy, vz, life, size, grow, r, g, b, a, grav = 0, drag = 0) { const i = this.i; this.i = (i + 1) % this.n; const k = i * 3, q = i * 4;
  this.p[k] = x; this.p[k + 1] = y; this.p[k + 2] = z; this.v[k] = vx; this.v[k + 1] = vy; this.v[k + 2] = vz; this.l[i] = this.L[i] = life; this.s[i] = size; this.gr[i] = grow; this.c[q] = r; this.c[q + 1] = g; this.c[q + 2] = b; this.c[q + 3] = a; this.a0[i] = a; this.gv[i] = grav; this.dr[i] = drag }
 update(dt) { const p = this.p, v = this.v; for (let i = 0; i < this.n; i++) { if (this.l[i] <= 0) { this.c[i * 4 + 3] = 0; continue } this.l[i] -= dt; const k = i * 3, d = 1 - this.dr[i] * dt;
   v[k] *= d; v[k + 1] = v[k + 1] * d - this.gv[i] * dt; v[k + 2] *= d; p[k] += v[k] * dt; p[k + 1] += v[k + 1] * dt; p[k + 2] += v[k + 2] * dt; this.s[i] += this.gr[i] * dt;
   const t = this.l[i] / this.L[i]; this.c[i * 4 + 3] = this.a0[i] * (t > .8 ? (1 - t) * 5 : 1) * M.min(1, t * 1.6) }
  const g = this.pts.geometry; g.attributes.position.needsUpdate = g.attributes.color.needsUpdate = g.attributes.size.needsUpdate = true;
  this.u.scale.value = (H * DPR) / (2 * M.tan(CAM.fov * M.PI / 360)) }
 clear() { this.l.fill(0) } }
const PK2 = IS_PC ? 2 : 1, PADD = new PS(1400 * PK2, 1, glowTex), PSMK = new PS(900 * PK2, 0, smokeTex), PFX = new PS(260 * PK2, 1, glowTex), PFLM = new PS(520 * PK2, 1, glowTex);
// Kenney Particle Pack textures (CC0) swap in as they load
const FXT = (n, done) => { const t = TL.load('fx/' + n + '.webp', done); t.colorSpace = THREE.SRGBColorSpace; return t };
FXT('smoke_04', t => PSMK.u.map.value = t); FXT('scorch_01', t => PFX.u.map.value = t); FXT('flame_04', t => PFLM.u.map.value = t);
function sparks(x, y, z, n, nx, nz) { for (let i = 0; i < n; i++) { const s = rnd(4, 14); PADD.add(x, y, z, (-nx + rnd(-.9, .9)) * s, rnd(1, 7), (-nz + rnd(-.9, .9)) * s, rnd(.2, .55), rnd(.08, .2), -.1, 1, rnd(.6, .9), .3, 1, 16, 1.5) } }
function dust(x, y, z, n, s = 1) { const c = AR.ice ? [.9, .95, 1] : AR.grid ? [.3, .5, .8] : [.62, .52, .4]; for (let i = 0; i < n; i++) PSMK.add(x + rnd(-1, 1), y + .2, z + rnd(-1, 1), rnd(-3, 3) * s, rnd(.5, 2.5) * s, rnd(-3, 3) * s, rnd(.8, 1.6), rnd(.8, 1.6) * s, 1.6, c[0], c[1], c[2], .35, -.3, 1.2) }
function smoke(x, y, z, dark, sz = 1) { const k = dark ? rnd(.08, .16) : rnd(.55, .7); PSMK.add(x, y, z, rnd(-.6, .6), rnd(1.5, 3), rnd(-.6, .6), rnd(1.2, 2.4), rnd(.6, 1.1) * sz, 1.6 * sz, k, k, k * .95, dark ? .55 : .3, -.4, .6) }
function fire(x, y, z, s = 1) { PFLM.add(x + rnd(-.3, .3) * s, y, z + rnd(-.3, .3) * s, rnd(-.5, .5), rnd(2, 4) * s, rnd(-.5, .5), rnd(.3, .6), rnd(1.3, 2.2) * s, -1, 1, rnd(.5, .75), .22, .9, -1, .5) }
// a hot burst where something lands: bullets, shells, anything
function burst(x, y, z, sz, r = 1, g = .8, b = .45, life = .1) { PFX.add(x, y, z, 0, 0, 0, life, sz, sz * 6, r, g, b, 1) }

// ================= DEBRIS =================
// debris: small bent metal shards (a squashed, jagged low-poly lump), mostly dark scrap with a few paint chips; they shrink away after a few seconds
const shardGeo = (() => { const g = new THREE.IcosahedronGeometry(.5, 0), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const k = .7 + ((i * 7919) % 13) / 13 * .6; p.setXYZ(i, p.getX(i) * k, p.getY(i) * k * .45, p.getZ(i) * k) } g.computeVertexNormals(); return g })();
const DEB = [], DEBN = IS_PHONE ? 80 : 140, debM = new THREE.InstancedMesh(shardGeo, new THREE.MeshStandardMaterial({roughness: .75, metalness: .35, flatShading: true}), DEBN);
debM.instanceMatrix.setUsage(THREE.DynamicDrawUsage); debM.frustumCulled = false; SC.add(debM); let debI = 0;
for (let i = 0; i < DEBN; i++) { DEB.push({t: 0}); debM.setColorAt(i, new THREE.Color('#333')) }
const _o3 = new THREE.Object3D(), _c3 = new THREE.Color();
function debris(c, x, y, z, n, col, sz) { for (let k = 0; k < n; k++) { const i = debI; debI = (debI + 1) % DEBN; const d = DEB[i]; const s = sz || rnd(.07, .22);
  Object.assign(d, {t: rnd(2.5, 4), x, y, z, vx: (c ? c.vx * .5 : 0) + rnd(-6, 6), vy: rnd(3, 9), vz: (c ? c.vz * .5 : 0) + rnd(-6, 6), ax: rnd(3), ay: rnd(3), wx: rnd(-12, 12), wy: rnd(-12, 12), sx: s * rnd(.8, 1.6), sy: s * rnd(.6, 1.1), sz: s * rnd(.7, 1.3)});
  if (col) _c3.set(col); else if (M.random() < .3 && c) _c3.set((S.cos[c.i] && c.me ? S.cos[c.i].paint : c.col) || '#5a5f66').multiplyScalar(.7); else _c3.set(pick(['#2a2d33','#4a4f56','#1a1a1c','#6a7078','#3a3026'])); debM.setColorAt(i, _c3) } debM.instanceColor.needsUpdate = true }
function debStep(dt) { let any = 0; for (let i = 0; i < DEBN; i++) { const d = DEB[i]; if (d.t <= 0) { if (d.on) { d.on = 0; _o3.scale.set(0, 0, 0); _o3.updateMatrix(); debM.setMatrixAt(i, _o3.matrix); any = 1 } continue } d.on = 1; any = 1; d.t -= dt;
  d.vy -= GRAV * dt; d.x += d.vx * dt; d.y += d.vy * dt; d.z += d.vz * dt; d.ax += d.wx * dt; d.ay += d.wy * dt; const gh = hgt(d.x, d.z);
  if (d.y < gh + d.sy / 2) { d.y = gh + d.sy / 2; d.vy *= -.3; d.vx *= .7; d.vz *= .7; d.wx *= .6; d.wy *= .6 } if (sdf(d.x, d.z) < 0) { sdfN(d.x, d.z, _n); d.x += _n.x * .3; d.z += _n.z * .3; d.vx *= -.4; d.vz *= -.4 }
  const sk = d.t < .8 ? d.t / .8 : 1; _o3.position.set(d.x, d.y, d.z); _o3.rotation.set(d.ax, d.ay, 0); _o3.scale.set(d.sx * sk, d.sy * sk, d.sz * sk); _o3.updateMatrix(); debM.setMatrixAt(i, _o3.matrix) } if (any) debM.instanceMatrix.needsUpdate = true }

// ================= SKID MARKS =================
const SKN = 1800, skP = new Float32Array(SKN * 12), skA = new Float32Array(SKN * 4), skI = []; for (let i = 0; i < SKN; i++) skI.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4 + 2, i * 4 + 1, i * 4 + 3);
const skG = new THREE.BufferGeometry(); skG.setAttribute('position', new THREE.BufferAttribute(skP, 3)); skG.setAttribute('alpha', new THREE.BufferAttribute(skA, 1)); skG.setIndex(skI); skG.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e4);
const skMesh = new THREE.Mesh(skG, new THREE.ShaderMaterial({transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, uniforms: {col: {value: new THREE.Color('#0d0c0b')}},
 vertexShader: 'attribute float alpha;varying float va;void main(){va=alpha;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'uniform vec3 col;varying float va;void main(){gl_FragColor=vec4(col,va);}'})); skMesh.frustumCulled = false; skMesh.renderOrder = 1; SC.add(skMesh); let skN = 0, skDirty = 0;
function skid(c, a) { for (const w of c.md.wheels) { if (w.front && !c.hb) continue; const [x, z] = toWorld(c, w.x, w.z), k = w.k || (w.k = {}); if (k.x !== undefined && a > .02 && (x - k.x) ** 2 + (z - k.z) ** 2 < 4) {
   const i = skN; skN = (skN + 1) % SKN; const dx = x - k.x, dz = z - k.z, l = M.hypot(dx, dz) || 1, px = -dz / l * .16, pz = dx / l * .16, y0 = hgt(k.x, k.z) + .03, y1 = hgt(x, z) + .03, q = i * 12;
   skP.set([k.x + px, y0, k.z + pz, k.x - px, y0, k.z - pz, x + px, y1, z + pz, x - px, y1, z - pz], q); skA.fill(a, i * 4, i * 4 + 4); skDirty = 1 } k.x = x; k.z = z; if (a <= .02) k.x = undefined } }
function skFade(dt) { if (!skDirty) return; skG.attributes.position.needsUpdate = true; skG.attributes.alpha.needsUpdate = true; skDirty = 0 }
function skClear() { skA.fill(0); skP.fill(0); skDirty = 1 }

// ================= FLASH LIGHTS (pooled) =================
const LN = IS_PHONE ? 2 : IS_PC && !WEAK ? 4 : 3, LP = []; for (let i = 0; i < LN; i++) { const l = new THREE.PointLight(0xff8a3a, 0, 26, 1.7); SC.add(l); LP.push({l, t: 0, T: 1, k: 0, key: null}) }
const _lc = new THREE.Color();
function lightAt(x, y, z, col, power, life, key) {
 let s = key ? LP.find(q => q.key === key && q.t > 0) : null; if (!s) { s = LP.reduce((a, b) => a.k * a.t / a.T <= b.k * b.t / b.T ? a : b); if (s.t > 0 && s.k * s.t / s.T > power) return }
 s.l.position.set(x, y, z); s.l.color.set(col); s.t = s.T = life; s.k = power; s.key = key || null; s.l.intensity = power }
function flashLight(x, y, z, k, col = 0xff8a3a) { lightAt(x, y + 1.5, z, col, k * 75, .35) }
function flStep(dt) { for (const f of LP) { if (f.t <= 0) continue; f.t = M.max(0, f.t - dt); f.l.intensity = f.k * f.t / f.T } }

// ================= EXPLOSIONS =================
let QUIET = 0;
function explode(x, y, z, sz = 1, by = null, dmg = 30, skip = null, how = 'boom') {
 kBoom(x, y, z, sz); for (let i = 0; i < 10 * sz; i++) { const a = rnd(TAU), s = rnd(2, 9) * sz; PADD.add(x, y + rnd(.3), z, M.cos(a) * s, rnd(2, 8) * sz, M.sin(a) * s, rnd(.35, .8), rnd(1.4, 2.6) * sz, 1.5, 1, rnd(.4, .75), .15, 1, -2, 2.5) }
 PADD.add(x, y + .5, z, 0, 0, 0, .22, 9 * sz, 10, 1, .9, .6, 1); for (let i = 0; i < 3 * sz; i++) fire(x + rnd(-1.5, 1.5) * sz, y + rnd(.2, 1.2), z + rnd(-1.5, 1.5) * sz, 1.6 * sz);
 for (let i = 0; i < 4 * sz; i++) PSMK.add(x + rnd(-1.5, 1.5), y + rnd(1.5), z + rnd(-1.5, 1.5), rnd(-2, 2), rnd(2, 5), rnd(-2, 2), rnd(1.8, 3.4), rnd(1.6, 2.8) * sz, 1.8, .12, .1, .09, .7, -.5, .8);
 sparks(x, y + .5, z, 26 * sz, 0, 0); debris(null, x, y + .5, z, 6 * sz | 0); flashLight(x, y, z, sz); if (sz >= .9) ringFx(x, y - .4, z, '#ffb060', 7 * sz, .45);
 const d2 = camDist2(x, z); if (!QUIET) sfx.boom(clamp(1.2 - M.sqrt(d2) / 70, .3, 1) * M.min(1, sz)); if (d2 < 900) shake(clamp(.9 - M.sqrt(d2) / 34, .15, .9) * M.min(1.2, sz));
 if (!G) return; const R0 = 5.5 * sz;
 for (const c of G.cars) { if (c === skip) continue; const dx = c.x - x, dz = c.z - z, d = M.hypot(dx, dz); if (d > R0 || M.abs(c.y - y) > 4) continue; const k = 1 - d / R0;
  if (c.alive) hurt(c, dmg * k * (c.me && by && by.me ? .4 : 1), by, how); const p = 9000 * k * sz / c.m * 1000 / 1000; c.vx += dx / (d || 1) * p; c.vz += dz / (d || 1) * p; if (!c.air) { c.air = 1; c.airT = 0; c.vy = M.max(c.vy, 4 * k * sz * (2200 / M.max(1500, c.m))) } c.w += rnd(-2, 2) * k }
 for (const p of PROPS) { if (!p.on) continue; const dx = p.x - x, dz = p.z - z, d = M.hypot(dx, dz); if (d > R0 * 1.2) continue; const k = 1 - d / (R0 * 1.2);
  if (p.sm === 'parked') { p.hp -= dmg * k * 1.6 + 10 * k; if (!p.by || by) p.by = by } if (p.k === 'barrel' && !p.lit) { p.lit = .15 + rnd(.15); p.by = by } else { p.vx += dx / (d || 1) * 14 * k; p.vz += dz / (d || 1) * 14 * k; p.vy += 8 * k; p.air = 1 } }
}

// ================= CARTOON FX: flat 2D shapes drawn into the 3D world, animated on stepped frames so they snap =================
const KTX = (() => { const mk = (s, draw) => { const t = cvTex(s, s, (g) => draw(g, s / 2)); t.colorSpace = THREE.SRGBColorSpace; return t };
 const spiky = (g, r, n, r0, r1, col, seed) => { let sd = seed; const sr = () => (sd = (sd * 16807) % 2147483647) / 2147483647; g.beginPath(); for (let i = 0; i <= n * 2; i++) { const a = i / (n * 2) * TAU, rr = i % 2 ? r0 * (.8 + sr() * .3) : r1 * (.75 + sr() * .25); g.lineTo(r + M.cos(a) * rr * r, r + M.sin(a) * rr * r) } g.fillStyle = col; g.fill() };
 return {
  star: mk(256, (g, r) => { spiky(g, r, 11, .46, .98, '#ff3d12', 7); spiky(g, r, 11, .38, .8, '#ff9a12', 13); spiky(g, r, 9, .3, .58, '#ffe23a', 29); g.fillStyle = '#fffbe0'; g.beginPath(); g.arc(r, r, r * .26, 0, TAU); g.fill() }),
  flash: mk(128, (g, r) => { const gr = g.createRadialGradient(r, r, 0, r, r, r * .5); gr.addColorStop(0, '#ffffff'); gr.addColorStop(.35, '#fff3c0'); gr.addColorStop(1, 'rgba(255,200,80,0)'); g.fillStyle = gr; g.fillRect(0, 0, r * 2, r * 2); g.fillStyle = '#ffffff';
   for (const [a, l, w] of [[0, .98, .09], [M.PI / 2, .98, .09], [M.PI / 4, .55, .06], [-M.PI / 4, .55, .06]]) { g.save(); g.translate(r, r); g.rotate(a); g.beginPath(); g.moveTo(-l * r, 0); g.lineTo(0, -w * r); g.lineTo(l * r, 0); g.lineTo(0, w * r); g.closePath(); g.fill(); g.restore() } }),
  puff: mk(128, (g, r) => { const C = [[0, 0, .5], [-.38, .12, .34], [.36, .14, .36], [-.12, -.32, .34], [.2, -.3, .3]]; g.lineJoin = 'round';
   g.fillStyle = '#1a1614'; for (const [x, y, s] of C) { g.beginPath(); g.arc(r + x * r, r + y * r, s * r + 5, 0, TAU); g.fill() }
   g.fillStyle = '#b9b2aa'; for (const [x, y, s] of C) { g.beginPath(); g.arc(r + x * r, r + y * r, s * r, 0, TAU); g.fill() }
   g.fillStyle = '#ffffff'; for (const [x, y, s] of C) { g.beginPath(); g.arc(r + x * r - s * r * .22, r + y * r - s * r * .25, s * r * .72, 0, TAU); g.fill() } }),
  ring: mk(128, (g, r) => { g.strokeStyle = '#ffffff'; g.lineWidth = r * .16; g.beginPath(); g.arc(r, r, r * .8, 0, TAU); g.stroke() })} })();
const KAT = {regular: FXT('kx_regular'), sonic: FXT('kx_sonic'), fire: FXT('kx_fire'), flash: FXT('kx_flash'), smoke: FXT('kx_smoke'), puff: FXT('kx_puff')}, KFB = {regular: 1, sonic: 1};
const KN = IS_PHONE ? 90 : 160, KF = [];
for (let i = 0; i < KN; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({transparent: true, depthWrite: false, toneMapped: false, fog: false})); s.visible = false; s.renderOrder = 6; SC.add(s); const tx = {}; for (const k in KAT) { tx[k] = KAT[k].clone(); tx[k].repeat.set(1 / 3, 1 / 3) } KF.push({s, t: 0, tx}) }
let kfI = 0;
function kfx(tx, x, y, z, s0, s1, life, col, o = {}) { const k = KF[kfI]; kfI = (kfI + 1) % KN; const m = k.s.material; k.at = KAT[tx] ? tx : null; k.cell = o.cell ?? (M.random() * 9 | 0); m.map = k.at ? k.tx[tx] : KTX[tx]; if (k.at) k.tx[tx].offset.set((k.cell % 3) / 3, 1 - ((k.cell / 3 | 0) + 1) / 3); m.color.set(col); m.blending = o.add ? THREE.AdditiveBlending : THREE.NormalBlending; m.depthTest = o.over ? false : true; m.rotation = o.rot ?? rnd(TAU);
 Object.assign(k, {x, y, z, s0, s1, t: life, T: life, vx: o.vx || 0, vy: o.vy || 0, vz: o.vz || 0, rv: o.rv || 0, drag: o.drag ?? 2, pop: o.pop ?? .3, hold: o.hold ?? .55, fps: o.fps || 30, a0: o.a ?? 1, dl: o.delay || 0, col2: o.col2 ? new THREE.Color(o.col2) : null, c0: o.col2 ? new THREE.Color(col) : null}); k.s.visible = false }
function kfxStep(dt) { for (const k of KF) { if (k.t <= 0) continue; if (k.dl > 0) { k.dl -= dt; continue } k.t -= dt; if (k.t <= 0) { k.s.visible = false; continue }
  const d = M.exp(-k.drag * dt); k.vx *= d; k.vy *= d; k.vz *= d; k.x += k.vx * dt; k.y += k.vy * dt; k.z += k.vz * dt;
  const age = M.floor((k.T - k.t) * k.fps) / k.fps, u = M.min(1, age / k.T), p = M.min(1, u / k.pop), e = 1 + 2.2 * (p - 1) ** 3 + 1.2 * (p - 1) ** 2;   // ease out, a little overshoot
  const sc = k.s0 + (k.s1 - k.s0) * e * (u > k.hold ? 1 - (u - k.hold) / (1 - k.hold) * .45 : 1); k.s.scale.set(sc, sc, 1); k.s.position.set(k.x, k.y, k.z); k.s.material.rotation += k.rv * dt;
  if (k.at && KFB[k.at]) { const f = M.min(8, M.floor(u * 9)); k.tx[k.at].offset.set((f % 3) / 3, 1 - ((f / 3 | 0) + 1) / 3) }
  k.s.material.opacity = k.a0 * (u < k.hold ? 1 : M.max(0, 1 - (u - k.hold) / (1 - k.hold))); if (k.col2) k.s.material.color.copy(k.c0).lerp(k.col2, M.min(1, u * 1.6)); k.s.visible = true } }
function kfxClear() { for (const k of KF) { k.t = 0; k.s.visible = false } }
// one explosion, comic-book style: a white pop, a spiky starburst, a burst of flat orange puffs that cool to black smoke
function kBoom(x, y, z, sz = 1) {
 kfx('flash', x, y + .4, z, 3 * sz, 15 * sz, .12, '#ffffff', {add: 1, pop: .3, hold: .3, fps: 30});
 kfx('regular', x, y + .8 * sz, z, 4 * sz, 12 * sz, .55, '#ffffff', {pop: .2, hold: .85, fps: 18, rot: rnd(-.3, .3), a: 1});
 kfx('star', x, y + .5, z, 1.5 * sz, 8 * sz, .2, '#ffffff', {pop: .4, hold: .4, rv: rnd(-3, 3), fps: 24});
 const n = M.round(6 * M.min(1.6, sz)); for (let i = 0; i < n; i++) { const a = i / n * TAU + rnd(-.3, .3), v = rnd(4, 8) * sz;
  kfx('fire', x + M.cos(a) * sz, y + .8, z + M.sin(a) * sz, 1 * sz, rnd(3, 4.2) * sz, rnd(.5, .8), '#ffffff', {vx: M.cos(a) * v, vy: rnd(2, 5) * sz, vz: M.sin(a) * v, drag: 4, pop: .25, hold: .5, col2: '#5a3a2a', fps: 20, delay: .02 + rnd(.06)}) }
 for (let i = 0; i < 4; i++) kfx('smoke', x + rnd(-1, 1) * sz, y + 1.2 + i * .7 * sz, z + rnd(-1, 1) * sz, 1.4 * sz, rnd(4, 5.5) * sz, rnd(1.6, 2.3), '#ffffff', {vy: rnd(2, 3.5), drag: .9, pop: .3, hold: .45, fps: 15, delay: .15 + i * .07, a: .95}) }
// a bullet strike: a hard four-point flash and a little star, gone in a few frames
function kHit(x, y, z, big) { kfx('flash', x, y, z, .6, big ? 2.6 : 2, .075, '#fff6d8', {add: 1, pop: .25, hold: .2, fps: 40}); if (M.random() < .35) kfx('puff', x, y, z, .3, big ? 1.4 : 1, .35, '#d8d0c4', {vy: .8, drag: 2, pop: .3, hold: .3, fps: 20, a: .7});
 if (M.random() < .6) kfx('star', x, y, z, .3, big ? 1.3 : 1, .1, '#ffffff', {pop: .3, hold: .3, fps: 30}) }
// a rolling fireball that climbs off a wreck, with a black smoke column after it
function fireball(c) { const x = c.x, y = c.y + 1, z = c.z; kBoom(x, y, z, 1.6); for (let i = 0; i < 5; i++) kfx(i < 2 ? 'fire' : 'smoke', x + rnd(-1, 1), y + 1.5 + i * 1.1, z + rnd(-1, 1), 1.5, rnd(4.5, 6), 2.4, '#ffffff', {vy: rnd(3, 5), drag: .8, pop: .2, hold: .5, fps: 12, delay: .2 + i * .12}); for (let i = 0; i < 26; i++) { const a = rnd(TAU), r = rnd(.2, 1.6); PFLM.add(x + M.cos(a) * r, y + rnd(.5), z + M.sin(a) * r, M.cos(a) * rnd(1, 3), rnd(4, 9), M.sin(a) * rnd(1, 3), rnd(.6, 1.1), rnd(2.4, 4), 2.2, 1, rnd(.45, .7), .18, 1, -2, 1.2) }
 for (let i = 0; i < 14; i++) PSMK.add(x + rnd(-1, 1), y + rnd(1, 3), z + rnd(-1, 1), rnd(-1, 1), rnd(4, 7), rnd(-1, 1), rnd(2.5, 4.5), rnd(2, 3.4), 2.2, .07, .06, .06, .8, -.6, .5); lightAt(x, y + 2, z, 0xff7a20, 160, .6) }
// ================= WEAPONS =================
const BUL = [], TRN = 420;
const trGeo = (() => { const mk = r => { const g = new THREE.PlaneGeometry(1, 1).translate(-.5, 0, 0), p = g.attributes.position, u = g.attributes.uv; for (let i = 0; i < p.count; i++) u.setXY(i, p.getY(i) + .5, p.getX(i) + 1); if (r) g.rotateX(M.PI / 2); return g }; return mergeGeometries([mk(0), mk(1)]) })();
const trM = new THREE.InstancedMesh(trGeo, new THREE.MeshBasicMaterial({map: FXT('trace_05'), color: '#ffffff', transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, side: THREE.DoubleSide, toneMapped: false}), TRN);
trM.instanceMatrix.setUsage(THREE.DynamicDrawUsage); trM.frustumCulled = false; trM.renderOrder = 4; trM.count = 0; SC.add(trM); for (let i = 0; i < TRN; i++) trM.setColorAt(i, _c3.setRGB(1, .78, .4));
const _q = new THREE.Quaternion(), _u = new THREE.Vector3(1, 0, 0), _d = new THREE.Vector3();
// what the guns aim at: the nearest enemy inside a cone in front
const AIM_ARC = M.PI / 6, GUN_RANGE = 46;   // metres: guns lock on and reach this far   // auto-aim: the guns swing up to 30 degrees either side of straight ahead
function lockOn(c, cone, range) { let best = null, bs = 1e9; const f = fwd(c, _f); for (const o of G.cars) { if (o === c || !o.alive || o.ghost > 0 || o.cloak > 0 || (G.mode === 'survival' && !c.me && !o.me)) continue; const dx = o.x - c.x, dz = o.z - c.z, d = M.hypot(dx, dz); if (d > range || d < 1) continue;
  const a = M.acos(clamp((dx * f.x + dz * f.z) / d, -1, 1)); if (a > cone) continue; const s = d * (1 + a * 2.5); if (s < bs && clearLine(c.x, c.z, o.x, o.z, d)) { bs = s; best = o } } return best }
// line of sight: no lock-on through buildings, walls or pillars
function clearLine(x0, z0, x1, z1, d) { const n = M.ceil(d / 1.8); for (let i = 1; i < n; i++) { const t = i / n; if (sdf(x0 + (x1 - x0) * t, z0 + (z1 - z0) * t) < -.2) return false } return true }
function muzzles(c) { const mz = c.md.muz; if (mz && mz.length >= 2) return mz.map(m => { const [x, z] = toWorld(c, m[0], m[2]); return [x, z, m[1]] });
 const m = c.md.root.userData.meta, hx = (m.L || 2.5) * .62, hy = M.max(.9, (m.yb || .3) + (m.H || .7) * .9), wz = (m.W || .95) * .5; return [toWorld(c, hx, -wz).concat(hy), toWorld(c, hx, wz).concat(hy)] }
function fireGuns(c, dt) {
 const g = c.gun; if (!g || !c.alive) return;
 const tgt = lockOn(c, c.me ? (S.set.aim ? AIM_ARC : .18) : .2, GUN_RANGE); if (c.me) G.lock = tgt;
 const f = fwd(c, _f); let ax = f.x, az = f.z, ay = 0; const sp0 = g.sp || 150;
 if (tgt) { const d = M.hypot(tgt.x - c.x, tgt.z - c.z), tl = d / g.sp; const tx = tgt.x + tgt.vx * tl - c.x, tz = tgt.z + tgt.vz * tl - c.z, l = M.hypot(tx, tz); ax = tx / l; az = tz / l; ay = clamp((tgt.y + .7 - (c.y + 1)) / d, -.3, .3) }
 if (g.t && g.t !== 'bul') { hoodSpecial(c, g, dt, ax, ay, az, tgt); return }
 c.spin2 = M.min(1, (c.spin2 || 0) + dt * (g.spin ? 3 : 30)); c.gunT -= dt; if (c.gunT > 0) return;
 c.gunT += g.rate * (c.od > 0 ? .55 : 1) / (.35 + .65 * c.spin2); if (c.gunT < -g.rate) c.gunT = 0; const mz = muzzles(c), near = camDist2(c.x, c.z) < 3000; wst(c, g); c.bar = ((c.bar || 0) + 1) % 2;
 // you fire both Gatlings every tick; rivals alternate barrels with heavier rounds, same damage, half the bullets to draw
 for (let k = 0; k < 2; k++) { if (!c.me && k !== c.bar) continue; const [mx, mzz, my] = mz[k]; for (let pq = 0; pq < (g.pellets || 1); pq++) { const sp = rnd(-1, 1) * g.spread, ca = M.cos(sp), sa = M.sin(sp), dx = ax * ca - az * sa, dz = ax * sa + az * ca, dy = ay + rnd(-1, 1) * g.spread * .3, y0 = c.y + my;
  BUL.push({x: mx + dx * .2, y: y0, z: mzz + dz * .2, vx: dx * g.sp + c.vx, vy: dy * g.sp, vz: dz * g.sp + c.vz, t: (g.range || GUN_RANGE) / g.sp * (g.pellets ? rnd(.75, 1) : 1), dmg: g.dmg * c.ph.gun * (c.me ? 1.45 : 1.35), o: c, g, hit: null, tr: c.me || g.w > 2.5 ? 0 : c.bar, col: g.colC || (g.colC = new THREE.Color(g.col || '#ffd040')), w: g.w || 2});
  if (near && pq === 0) { MFL.push({x: mx, y: y0, z: mzz, dx, dy, dz, t: .07, s: rnd(1, 1.45) * (c.me ? 1.35 : 1), r: rnd(TAU)}); PADD.add(mx + dx * .35, y0, mzz + dz * .35, c.vx, 0, c.vz, .06, c.me ? 3.2 : 2.2, 6, 1, .8, .4, .95); if (c.me || M.random() < .4) PSMK.add(mx + dx * .5, y0 + .05, mzz + dz * .5, c.vx * .7 + dx * 3 + rnd(-.4, .4), rnd(.5, 1.2), c.vz * .7 + dz * 3 + rnd(-.4, .4), rnd(.4, .7), rnd(.25, .4), 1.8, .62, .6, .58, .22, -.3, 2.2); if (c.me) for (let e = 0; e < 2; e++) PADD.add(mx + dx * .4, y0, mzz + dz * .4, c.vx + (dx + rnd(-.5, .5)) * rnd(8, 16), rnd(-1, 2), c.vz + (dz + rnd(-.5, .5)) * rnd(8, 16), rnd(.08, .16), .18, 0, 1, .75, .35, 1, 6, 1) } c.rec = 1; } }
 if (c.me) { const [mx, mzz, my] = mz[0], [nx, nz] = mz[1]; lightAt((mx + nx) / 2 + ax * 1.2, c.y + my + .5, (mzz + nz) / 2 + az * 1.2, g.col || 0xffa030, 55, .09, c);
  c.shellT = (c.shellT || 0) + 1; if (c.shellT % 2 === 0) { const [ex, ez] = toWorld(c, c.md.muz && c.md.muz[0] ? c.md.muz[0][0] - .5 : c.L * .35, (c.shellT % 4 ? 1 : -1) * c.Wd * .6); debris(c, ex, c.y + my, ez, 1, '#d9a83a', .032) } if (c.shellT % 3 === 0) shake(.07) }
 else if (near && M.random() < .5) lightAt(mz[c.bar][0] + ax, c.y + mz[c.bar][2] + .5, mz[c.bar][1] + az, 0xffa030, 30, .08, c);
 if (near) { if (g.snd === 0) fx('zap', c.me ? .35 : .18 * dv(c.x, c.z), 2.4, .05); else { sfx.gun((c.me ? 1 : .5 * dv(c.x, c.z)) * (g.snd || 1)); if (g.snd && g.snd < 1 && c.me) shake(.12) } }
}
// muzzle flashes: a crossed flame at each barrel for a frame or two

const mfGeo = (() => { const mk = r => { const g = new THREE.PlaneGeometry(1, 1).translate(+.5, 0, 0), p = g.attributes.position, u = g.attributes.uv; for (let i = 0; i < p.count; i++) u.setXY(i, p.getY(i) + .5, p.getX(i)); if (r) g.rotateX(M.PI / 2); return g }; return mergeGeometries([mk(0), mk(1)]) })();
const MFL = [], MFN = 28, mfM = new THREE.InstancedMesh(mfGeo, new THREE.MeshBasicMaterial({map: FXT('muzzle_04'), color: '#ffc27a', transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, side: THREE.DoubleSide, toneMapped: false}), MFN);
mfM.instanceMatrix.setUsage(THREE.DynamicDrawUsage); mfM.frustumCulled = false; mfM.renderOrder = 5; mfM.count = 0; SC.add(mfM);
const _qr = new THREE.Quaternion();
function mfDraw(dt) { let n = 0; for (let i = MFL.length - 1; i >= 0; i--) { const m = MFL[i]; m.t -= dt; if (m.t <= 0) { MFL.splice(i, 1); continue } if (n >= MFN) continue;
  _d.set(m.dx, m.dy, m.dz).normalize(); _q.setFromUnitVectors(_u, _d); _qr.setFromAxisAngle(_u, m.r); _q.multiply(_qr); _o3.position.set(m.x, m.y, m.z); _o3.quaternion.copy(_q); const k = m.s * (.7 + m.t * 8); _o3.scale.set(1.9 * k, 1.05 * k, 1.05 * k); _o3.updateMatrix(); mfM.setMatrixAt(n++, _o3.matrix) }
 mfM.count = n; mfM.instanceMatrix.needsUpdate = true }
const beamM = new THREE.Mesh(new THREE.CylinderGeometry(.09, .09, 1, 8, 1, true).rotateZ(M.PI / 2).translate(.5, 0, 0), new THREE.MeshBasicMaterial({color: '#ff2e4e', transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false}));
const BEAMS = [];
function beam(c, ax, ay, az, dt, tgt) {
 const [[x0, z0, y0], [x1, z1]] = muzzles(c), mx = (x0 + x1) / 2, mz = (z0 + z1) / 2, my = c.y + y0, R0 = c.gun.range;
 let len = R0, hit = null; for (const o of G.cars) { if (o === c || !o.alive) continue; const t = segObb(o, mx, mz, mx + ax * R0, mz + az * R0); if (t !== null && t * R0 < len) { len = t * R0; hit = o } }
 for (let s = 1; s < len; s += 1.5) if (sdf(mx + ax * s, mz + az * s) < 0) { len = s; break }
 if (hit) { hurt(hit, c.gun.dps * c.ph.gun * dt, c, 'gun'); if (M.random() < .5) sparks(mx + ax * len, my + ay * len, mz + az * len, 2, ax, az) }
 let b = c.beamMesh; if (!b) { b = c.beamMesh = beamM.clone(); b.material = beamM.material.clone(); SC.add(b); BEAMS.push(c) }
 b.visible = true; b.position.set(mx, my, mz); _d.set(ax, ay, az).normalize(); _q.setFromUnitVectors(_u, _d); b.quaternion.copy(_q); b.scale.set(len, 1 + rnd(.5), 1 + rnd(.5)); c.beamOn = .06;
 if (M.random() < .4) PADD.add(mx + ax * len, my + ay * len, mz + az * len, 0, 1, 0, .15, 1.2, 0, 1, .3, .4, 1)
}
function segObb(c, x0, z0, x1, z1) {   // where along the segment it enters the car's box, 0..1, or null
 const [u0, v0] = toLocal(c, x0, z0), [u1, v1] = toLocal(c, x1, z1); let t0 = 0, t1 = 1; const du = u1 - u0, dv = v1 - v0;
 for (const [p, d, e] of [[u0, du, c.L], [v0, dv, c.Wd]]) { if (M.abs(d) < 1e-9) { if (p < -e || p > e) return null; continue } let a = (-e - p) / d, b = (e - p) / d; if (a > b) [a, b] = [b, a]; t0 = M.max(t0, a); t1 = M.min(t1, b); if (t0 > t1) return null } return t0 }
// where a round lands: a hot white core, an orange bloom, sparks thrown back, chips and a puff of smoke, and light on the surroundings
function impact(x, y, z, dx, dz, k, chip, wall) { kHit(x - dx * .2, y, z - dz * .2, k >= 1); sparks(x, y, z, wall ? 5 : 8, dx, dz);
 for (let i = 0; i < 3; i++) PADD.add(x, y, z, (-dx + rnd(-.5, .5)) * rnd(3, 7), rnd(1, 4), (-dz + rnd(-.5, .5)) * rnd(3, 7), rnd(.12, .22), rnd(.5, .9) * k, 2, 1, .7, .3, 1, 0, 3);
 PSMK.add(x, y, z, -dx * 1.2 + rnd(-.4, .4), rnd(.6, 1.4), -dz * 1.2 + rnd(-.4, .4), rnd(.5, .9), rnd(.35, .6) * k, 1.6, wall ? .55 : .2, wall ? .52 : .19, wall ? .48 : .18, .45, -.2, 1.2);
 if (M.random() < .3) debris(null, x, y, z, 1, chip, rnd(.05, .12)); if (G.t - (G.hitL || 0) > .035) { G.hitL = G.t; lightAt(x - dx * .4, y + .5, z - dz * .4, 0xffa040, 46 * k, .09) } }
function bulStep(dt) {
 for (let i = BUL.length - 1; i >= 0; i--) { const b = BUL[i]; b.t -= dt; const x1 = b.x + b.vx * dt, y1 = b.y + b.vy * dt, z1 = b.z + b.vz * dt; let done = b.t <= 0;
  if (!done) for (const c of G.cars) { if (c === b.o || c === b.hit) continue; const t = segObb(c, b.x, b.z, x1, z1); if (t === null) continue; const hy = b.y + (y1 - b.y) * t; if (hy < c.y - .2 || hy > c.y + c.Hh + .3) continue;
   const hx = b.x + (x1 - b.x) * t, hz = b.z + (z1 - b.z) * t;
   if (c.alive) { hurt(c, b.dmg, b.o, 'gun'); if (b.g.push) { c.vx += b.vx / b.g.sp * b.g.push / c.m * 3; c.vz += b.vz / b.g.sp * b.g.push / c.m * 3 } }
   const nearH = camDist2(hx, hz) < 3000; if (nearH) impact(hx, hy, hz, b.vx / b.g.sp, b.vz / b.g.sp, b.o.me ? 1.25 : 1, c.alive ? c.col : '#2a2420'); if (nearH) sfx.hit((b.o.me ? 1 : .6) * dv(hx, hz)); if (M.random() < .05) dent(c, hx, hz, hy, b.vx / b.g.sp, b.vz / b.g.sp, 4);
   if (c.alive && b.o.me) { c.vx += b.vx / b.g.sp * 380 / c.m; c.vz += b.vz / b.g.sp * 380 / c.m }
   if (b.g.boom) { QUIET = 1; explode(hx, hy, hz, b.g.boom, b.o, 6, c, 'gun'); QUIET = 0; if (c.alive && b.g.push) throwCar(c, b.vx / b.g.sp, b.vz / b.g.sp, 4, 0) }
   if (b.g.pierce && !b.hit) { b.hit = c; continue } done = 1; break }
  if (!done) { if (sdf(x1, z1) < 0) { if (camDist2(x1, z1) < 3000) { impact(x1, y1, z1, b.vx / b.g.sp, b.vz / b.g.sp, .8, '#a8a49c', 1); if (b.g.boom) { QUIET = 1; explode(x1, y1, z1, b.g.boom, b.o, 4, null, 'gun'); QUIET = 0 } } done = 1 } else if (y1 < hgt(x1, z1)) { if (camDist2(x1, z1) < 3000) { dust(x1, y1, z1, 2, .7); impact(x1, y1 + .1, z1, b.vx / b.g.sp, b.vz / b.g.sp, .6, '#6a5a48', 1) } done = 1 }
   else { for (const o of STAT) if ((x1 - o.x) ** 2 + (z1 - o.z) ** 2 < o.r * o.r) { sparks(x1, y1, z1, 3, 0, 0); done = 1; break }
    for (const p of PROPS) if (p.on && propNear(p, x1, z1, p.r * 1.2) && M.abs(y1 - p.y - .5) < 1) { p.hp -= b.dmg; p.by = b.o; p.vx += b.vx * .02; p.vz += b.vz * .02; sparks(x1, y1, z1, 3, 0, 0); if (p.k === 'barrel' && p.hp <= 0 && !p.lit) { p.lit = .05; p.by = b.o } done = 1; break } } }
  b.x = x1; b.y = y1; b.z = z1; if (done) BUL.splice(i, 1) }
}
const hdP = new Float32Array(TRN * 3), hdC = new Float32Array(TRN * 3), hdG = new THREE.BufferGeometry(); hdG.setAttribute('position', new THREE.BufferAttribute(hdP, 3)); hdG.setAttribute('color', new THREE.BufferAttribute(hdC, 3)); hdG.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e4); hdG.setDrawRange(0, 0);
const heads = new THREE.Points(hdG, new THREE.PointsMaterial({map: glowTex, color: '#ffffff', vertexColors: true, size: .8, sizeAttenuation: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false})); heads.frustumCulled = false; heads.renderOrder = 5; SC.add(heads);
function trDraw(dt) { let n = 0; for (const b of BUL) { if (n >= TRN) break; if (b.tr) continue; const sp = M.hypot(b.vx, b.vy, b.vz), age = .7 - b.t, len = M.min(4.2, .8 + age * sp * .6); _d.set(b.vx / sp, b.vy / sp, b.vz / sp); _q.setFromUnitVectors(_u, _d);
  _o3.position.set(b.x, b.y, b.z); _o3.quaternion.copy(_q); const w = (b.w || 2) * (b.o.me ? 1.1 : .9); _o3.scale.set(len * M.min(1.6, w / 2.2), w, w); _o3.updateMatrix(); trM.setMatrixAt(n, _o3.matrix); if (b.col) trM.setColorAt(n, b.col); else trM.setColorAt(n, _c3.setRGB(1, .78, .4)); hdC[n * 3] = b.col ? b.col.r : 1; hdC[n * 3 + 1] = b.col ? b.col.g : .82; hdC[n * 3 + 2] = b.col ? b.col.b : .48; hdP[n * 3] = b.x; hdP[n * 3 + 1] = b.y; hdP[n * 3 + 2] = b.z; n++ }
 trM.count = n; trM.instanceMatrix.needsUpdate = true; if (trM.instanceColor) trM.instanceColor.needsUpdate = true; hdG.attributes.color.needsUpdate = true; hdG.setDrawRange(0, n); hdG.attributes.position.needsUpdate = true; mfDraw(dt);
 for (const c of BEAMS) { c.beamOn -= 1 / 60; if (c.beamOn <= 0 && c.beamMesh) c.beamMesh.visible = false } }

// rockets: homing, a smoke trail, a big bang
const RK = [], rkGeo = (() => { const b = new THREE.CylinderGeometry(.09, .09, .9, 8).rotateZ(M.PI / 2), n = new THREE.ConeGeometry(.09, .25, 8).rotateZ(-M.PI / 2).translate(.57, 0, 0); return mergeGeometries([b.toNonIndexed(), n.toNonIndexed()]) })();
const rkMat = new THREE.MeshStandardMaterial({color: '#e8ebf0', metalness: .6, roughness: .3, emissive: '#ff5a1a', emissiveIntensity: .15}), rkFl = new THREE.SpriteMaterial({map: glowTex, color: '#ffc070', blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, toneMapped: false});
function fireRocket(c, spread = 0, free = 0) {
 if (!c.alive || (!free && (c.rk <= 0 || (c.rkT || 0) > G.t))) return 0; if (!free) { c.rk--; c.rkT = G.t + .45 } const tgt = lockOn(c, .6, 120), [[x0, z0, y0], [x1, z1]] = muzzles(c), f = fwd(c, _f);
 const m = new THREE.Mesh(rkGeo, rkMat), fl = new THREE.Sprite(rkFl); fl.scale.set(2.6, 2.6, 1); fl.position.set(-.6, 0, 0); m.add(fl); m.scale.setScalar(1.6); SC.add(m);
 const ca = M.cos(spread), sa = M.sin(spread), fx = f.x * ca - f.z * sa, fz = f.x * sa + f.z * ca;
 RK.push({x: (x0 + x1) / 2, y: c.y + y0 + .5, z: (z0 + z1) / 2, vx: fx * 30 + c.vx, vy: 2 + M.abs(spread) * 6, vz: fz * 30 + c.vz, t: 4, o: c, tg: tgt, m, how: free ? 'total' : 'boom'}); sfx.rocket(); if (c.me) buzz(20); return 1 }
function rkStep(dt) {
 for (let i = RK.length - 1; i >= 0; i--) { const r = RK[i]; r.t -= dt; let sp = M.hypot(r.vx, r.vy, r.vz); if (!r.grav) sp = M.min(r.vmax || 58, sp + 40 * dt);
  if (r.grav) { r.vy -= GRAV * dt; sp = M.hypot(r.vx, r.vy, r.vz) }
  else if (r.tg && r.tg.alive && r.homing !== 0) { const dx = r.tg.x - r.x, dy = r.tg.y + .7 - r.y, dz = r.tg.z - r.z, l = M.hypot(dx, dy, dz) || 1, k = M.min(1, 3.4 * dt); r.vx = lerp(r.vx / sp, dx / l, k); r.vy = lerp(r.vy / sp, dy / l, k); r.vz = lerp(r.vz / sp, dz / l, k); const n = M.hypot(r.vx, r.vy, r.vz); r.vx *= sp / n; r.vy *= sp / n; r.vz *= sp / n }
  else if (!r.grav) { const n = M.hypot(r.vx, r.vy, r.vz); r.vx *= sp / n; r.vy = r.vy * sp / n - (r.homing === 0 ? .4 : 2) * dt; r.vz *= sp / n }
  r.x += r.vx * dt; r.y += r.vy * dt; r.z += r.vz * dt; smoke(r.x, r.y, r.z, r.grav ? 1 : 0, .8); PADD.add(r.x, r.y, r.z, rnd(-1, 1), rnd(-1, 1), rnd(-1, 1), .22, 1.5, -3, 1, .55, .15, 1);
  _d.set(r.vx, r.vy, r.vz).normalize(); _q.setFromUnitVectors(_u, _d); r.m.quaternion.copy(_q); r.m.position.set(r.x, r.y, r.z);
  if (r.fuse !== undefined) r.fuse -= dt;
  let boom = r.t <= 0 || (r.fuse !== undefined && r.fuse <= 0) || sdf(r.x, r.z) < .3 || r.y < hgt(r.x, r.z) + .1; if (!boom) for (const c of G.cars) { if (c === r.o && r.t > 3.6) continue; if (c === r.o) continue; const [u, v] = toLocal(c, r.x, r.z); if (M.abs(u) < c.L + .4 && M.abs(v) < c.Wd + .4 && r.y > c.y - .3 && r.y < c.y + c.Hh + .4) { boom = 1; break } }
  if (!boom) for (const o of STAT) if ((r.x - o.x) ** 2 + (r.z - o.z) ** 2 < o.r * o.r) { boom = 1; break }
  if (boom) { if (r.cluster) clusterBurst(r);
   else if (r.acid) { zoneAdd('acid', r.x, r.z, 2.7, 6, r.o); for (let n = 0; n < 20; n++) PADD.add(r.x, r.y, r.z, rnd(-5, 5), rnd(2, 6), rnd(-5, 5), .5, .6, 0, .5, 1, .2, 1, 9, 1) }
   else if (r.stick && r.stick.alive && M.hypot(r.stick.x - r.x, r.stick.z - r.z) < 5.5) { r.stick.stuck = 1.6; r.stick.stuckBy = r.o; if (r.stick.me) say('BOMB ON YOU!', 1, 'bad') }
   else { QUIET = r.fw ? 1 : 0; explode(r.x, r.y, r.z, r.sz || 1, r.o, r.dmg || 34, null, r.how || 'boom'); QUIET = 0; if (r.fw) { fx('fwpop', dv(r.x, r.z), rnd(.85, 1.2), .04); lightAt(r.x, r.y + 1, r.z, r.fw, 90, .3); const c3 = new THREE.Color(r.fw); for (let n = 0; n < 40; n++) { const a = rnd(TAU), b = rnd(-1, 1), s = rnd(6, 12); PADD.add(r.x, r.y + 1, r.z, M.cos(a) * s * M.sqrt(1 - b * b), b * s + 3, M.sin(a) * s * M.sqrt(1 - b * b), rnd(.6, 1), .5, 0, c3.r, c3.g, c3.b, 1, 5, 1.5) } } }
   SC.remove(r.m); RK.splice(i, 1) } }
}
// mines: drop out the back, arm, wait
const MN = [], mnGeo = new THREE.CylinderGeometry(.42, .5, .2, 14), mnMat = new THREE.MeshStandardMaterial({color: '#3a4228', metalness: .6, roughness: .5}), mnLed = new THREE.MeshBasicMaterial({color: '#ff2a1a'});
function dropMine(c, launch) {
 if (!c.alive || c.mn <= 0 || (c.mnT || 0) > G.t) return 0; if (launch && c.mn < 2) launch = 0; c.mn -= launch ? 2 : 1; c.mnT = G.t + .6; const [x, z] = launch ? toWorld(c, c.L + 1, 0) : toWorld(c, -c.L - .7, 0), m = new THREE.Mesh(mnGeo, mnMat), led = new THREE.Mesh(new THREE.SphereGeometry(.07, 8, 6), mnLed); led.position.y = .14; m.add(led); m.castShadow = true;
 m.position.set(x, hgt(x, z) + .1, z); SC.add(m); const n0 = {x, z, y: hgt(x, z), t: 30, arm: .8, o: c, m, led}; if (launch) { const tg = lockOn(c, .5, 60), f = fwd(c, _f), tx = tg ? tg.x + tg.vx * .9 : c.x + f.x * 26, tz = tg ? tg.z + tg.vz * .9 : c.z + f.z * 26; Object.assign(n0, {fly: .9, vx: (tx - x) / .9, vz: (tz - z) / .9, vy: GRAV * .45 + 1, y: c.y + 1.4, arm: .2, how: 'total'}) } MN.push(n0); sfx.drop(); return 1 }
function mnStep(dt) {
 for (let i = MN.length - 1; i >= 0; i--) { const n = MN[i]; if (n.fly > 0) { n.fly -= dt; n.x += n.vx * dt; n.z += n.vz * dt; n.vy -= GRAV * dt; n.y += n.vy * dt; const gh = hgt(n.x, n.z); if (n.y <= gh || n.fly <= 0) { n.y = gh; n.fly = 0 } n.m.position.set(n.x, n.y + .1, n.z); n.m.rotation.x += dt * 9; if (n.fly > 0) continue; n.m.rotation.x = 0 } n.t -= dt; n.arm -= dt; n.led.visible = n.arm > 0 ? true : (G.t * 3 % 1) < .5; let go = n.t <= 0;
  if (n.arm <= 0) for (const c of G.cars) { if (c === n.o && n.arm > -1.5) continue; if ((c.x - n.x) ** 2 + (c.z - n.z) ** 2 < (c.Wd + 1.4) ** 2 && c.y < n.y + 1.5) { go = 1; break } }
  if (go) { explode(n.x, n.y + .2, n.z, 1.05, n.o, 36, null, n.how || 'mine'); for (const c of G.cars) if ((c.x - n.x) ** 2 + (c.z - n.z) ** 2 < 9) { c.vy = M.max(c.vy, 7.5 * 1800 / M.max(1500, c.m)); c.air = 1; c.w += rnd(-4, 4) } SC.remove(n.m); MN.splice(i, 1) } }
}
function wClear() { for (const r of RK) SC.remove(r.m); for (const n of MN) SC.remove(n.m); RK.length = MN.length = BUL.length = 0; for (const c of BEAMS) if (c.beamMesh) SC.remove(c.beamMesh); BEAMS.length = 0; trM.count = 0; hdG.setDrawRange(0, 0); MFL.length = 0; mfM.count = 0 }

// ================= PROPS: barrels, tire stacks, crates and cones you can smash =================
const PROPS = [], PK = {
 barrel: {r: .45, m: 70, hp: 8, h: 1.1, geo: new THREE.CylinderGeometry(.42, .42, 1.1, 14).translate(0, .55, 0), mat: new THREE.MeshStandardMaterial({color: '#c41c12', metalness: .5, roughness: .45})},
 tires: {r: .62, m: 90, hp: 99, h: 1.4, geo: (() => { const t = new THREE.TorusGeometry(.42, .2, 8, 14).rotateX(M.PI / 2); return mergeGeometries([0, 1, 2].map(k => t.clone().translate(0, .2 + k * .42, 0))) })(), mat: new THREE.MeshStandardMaterial({color: '#1a1a1c', roughness: .9})},
 crate: {r: .7, m: 55, hp: 6, h: 1.2, geo: new THREE.BoxGeometry(1.2, 1.2, 1.2).translate(0, .6, 0), mat: null},
 cone: {r: .28, m: 4, hp: 99, h: .7, geo: new THREE.ConeGeometry(.26, .7, 12).translate(0, .35, 0), mat: new THREE.MeshStandardMaterial({color: '#ff6a10', roughness: .6})}};
PK.crate.mat = new THREE.MeshStandardMaterial({map: cvTex(128, 128, (g, w, h) => { g.fillStyle = '#9a6a3a'; g.fillRect(0, 0, w, h); for (let i = 0; i < 6; i++) { g.fillStyle = i % 2 ? '#8a5a2e' : '#a8784a'; g.fillRect(0, i * 22, w, 20) } g.strokeStyle = '#5a3a1e'; g.lineWidth = 10; g.strokeRect(5, 5, w - 10, h - 10); g.beginPath(); g.moveTo(5, 5); g.lineTo(w - 5, h - 5); g.stroke() }), roughness: .85});
{ const bt = cvTex(128, 64, (g, w, h) => { g.fillStyle = '#c41c12'; g.fillRect(0, 0, w, h); g.fillStyle = '#ffd23f'; g.fillRect(0, 26, w, 12); g.fillStyle = '#111'; g.font = '900 12px Arial'; g.fillText('DANGER', 40, 36); g.fillStyle = '#0003'; g.fillRect(0, 0, w, 4); g.fillRect(0, 60, w, 4) }); PK.barrel.mat.map = bt; PK.barrel.mat.color.set('#ffffff') }
const PIM = {};
function buildProps(A) {
 for (const k in PIM) { SC.remove(PIM[k]); } PROPS.length = 0;
 const free = (x, z, r) => sdf(x, z) > r + 3 && !inLava(x, z) && hRamp(x, z) === 0 && STAT.every(o => (o.x - x) ** 2 + (o.z - z) ** 2 > (o.r + r + 2) ** 2) && PROPS.every(p => (p.x - x) ** 2 + (p.z - z) ** 2 > 2.2) && x * x + z * z > 140;
 for (const k in A.props) { const n = A.props[k], d = PK[k]; if (!n) continue; const im = new THREE.InstancedMesh(d.geo, d.mat, n); im.castShadow = true; im.receiveShadow = true; im.instanceMatrix.setUsage(THREE.DynamicDrawUsage); PIM[k] = im; SC.add(im);
  let ix = 0, tries = 0; while (ix < n && tries++ < 600) { let x, z; const ext = (A.shape === 'circle' ? A.R : M.min(A.hx, A.hz)) - 4;
   if (k === 'cone' && A.lines) { x = rnd(-A.hx + 8, A.hx - 8); z = pick([-17, 17]) + rnd(-1, 1) } else if (k === 'tires' || (k === 'barrel' && M.random() < .5)) { const a = rnd(TAU), rr = ext - (A.bank || 0) - rnd(1, 4); x = M.cos(a) * rr; z = M.sin(a) * rr * (A.shape === 'rect' ? A.hz / A.hx : 1) } else { x = rnd(-ext, ext); z = rnd(-ext, ext) }
   if (!free(x, z, d.r)) continue; PROPS.push({k, ix: ix++, x, z, y: hgt(x, z), vx: 0, vz: 0, vy: 0, a: rnd(TAU), w: 0, tx: 0, tz: 0, r: d.r, m: d.m, hp: d.hp, on: 1, air: 0, lit: 0, moved: 1}) } im.count = ix }
 propDraw(1) }
function propStep(dt) {
 for (const p of PROPS) { if (!p.on) continue;
  if (p.lit) { p.lit -= dt; if (M.random() < .5) fire(p.x, p.y + 1.1, p.z, .6); if (p.lit <= 0) { p.on = 0; p.moved = 1; explode(p.x, p.y + .6, p.z, 1.1, p.by || null, 30, null, 'boom'); continue } }
  const sp = p.vx * p.vx + p.vz * p.vz + p.vy * p.vy; if (sp < .0004 && !p.air) continue; p.moved = 1;
  p.x += p.vx * dt; p.z += p.vz * dt; p.a += p.w * dt; const gh = hgt(p.x, p.z);
  if (p.air || p.y > gh + .01) { p.vy -= GRAV * dt; p.y += p.vy * dt; p.tx += p.w * dt * .7; if (p.y <= gh) { p.y = gh; p.vy = M.abs(p.vy) > 3 ? -p.vy * .3 : 0; p.air = p.vy > 0 ? 1 : 0; if (!p.air) { p.tx = p.k === 'meter' || p.k === 'sign' || p.k === 'hydrant' || p.k === 'bin' ? M.PI / 2 : p.k === 'cone' || p.k === 'barrel' ? (M.random() < .5 ? M.PI / 2 : 0) : 0 } } }
  else { p.y = gh; const f = 1 - M.min(1, 3.2 * dt); p.vx *= f; p.vz *= f; p.w *= f }
  const d = sdf(p.x, p.z); if (d < p.r) { sdfN(p.x, p.z, _n); p.x += _n.x * (p.r - d); p.z += _n.z * (p.r - d); const vn = p.vx * _n.x + p.vz * _n.z; if (vn < 0) { p.vx -= 1.4 * vn * _n.x; p.vz -= 1.4 * vn * _n.z } }
  if (p.k !== 'cone' && inLava(p.x, p.z) && p.k === 'barrel' && !p.lit) p.lit = .4 }
 for (const p of PROPS) if (p.sm === 'parked' && p.on) { if (p.burnt) { if (p.fireT > 0) { p.fireT -= dt; if (M.random() < .35 && camDist2(p.x, p.z) < 2500) { fire(p.x + rnd(-1, 1), p.y + 1, p.z + rnd(-1, 1), 1.1); if (M.random() < .3) smoke(p.x, p.y + 1.8, p.z, 1, 1.2) } } }
   else if (p.hp <= 0) { if (p.fuse === undefined) p.fuse = rnd(.08, .28); if ((p.fuse -= dt) <= 0) parkedBoom(p) } }
 // cars against props: the car barely notices, the prop goes flying
 for (const c of G.cars) for (const p of PROPS) for (let sg = -(p.seg ? 1 : 0); sg <= (p.seg ? 1 : 0); sg++) { if (!p.on) continue; const ox = p.x + M.cos(p.a) * (p.seg || 0) * sg, oz = p.z - M.sin(p.a) * (p.seg || 0) * sg, rr = c.L + p.r + .3; if ((c.x - ox) ** 2 + (c.z - oz) ** 2 > rr * rr || p.y > c.y + c.Hh) continue;
  const [u, v] = toLocal(c, ox, oz), cu = clamp(u, -c.L, c.L), cvv = clamp(v, -c.Wd, c.Wd), du = u - cu, dv = v - cvv, dd = M.hypot(du, dv); if (dd >= p.r) continue;
  const ca = M.cos(c.h), sa = M.sin(c.h); let nu = dd > 1e-4 ? du / dd : M.sign(u) || 1, nv = dd > 1e-4 ? dv / dd : 0; const nx = nu * ca + nv * sa, nz = -nu * sa + nv * ca, pen = p.r - dd;
  p.x += nx * pen; p.z += nz * pen; const [px, pz] = toWorld(c, cu, cvv), rx = px - c.x, rz = pz - c.z, cvx = c.vx + c.w * rz, cvz = c.vz - c.w * rx, vn = (p.vx - cvx) * nx + (p.vz - cvz) * nz;
  if (vn < 0) { const j = -(1.3) * vn / (1 / p.m + 1 / c.m); p.vx += j * nx / p.m; p.vz += j * nz / p.m; if (sg) p.w += sg * (nx * -M.sin(p.a) - nz * M.cos(p.a)) * j / p.m * .35; c.vx -= j * nx / c.m; c.vz -= j * nz / c.m; const hit = j / p.m;
   if (hit > (p.seg ? 14 : 4)) { p.vy = M.min(p.seg ? 5 : 9, hit * (p.k === 'cone' ? .6 : p.seg ? .2 : .35)); p.air = 1; p.w = p.seg ? p.w + rnd(-2, 2) : rnd(-8, 8); p.moved = 1; G.props++; if (c.me && G.props % 12 === 0) announce('smashing') }
   if (p.sm === 'parked' && !p.burnt && hit > 2.5) { p.hp -= hit * 3.2; p.by = c } if (c.me && hit > 2.5 && G.mode === 'city') citySmash(p, hit);
   if (p.k === 'tires' && hit > 3) sfx.thud(M.min(1, hit / 12)); if (p.k === 'barrel' && hit > 9 && !p.lit) { p.lit = .25; p.by = c } if (p.k === 'crate' && hit > 5) { p.on = 0; p.moved = 1; debris(null, p.x, p.y + .6, p.z, 8, '#9a6a3a'); sfx.thud(.8); if (c.me) G.cashProp = (G.cashProp || 0) + 20 } if (p.k === 'barrel' && hit > 3) sfx.thud(.5) } }
 propDraw(0) }
function propNear(p, x, z, r) { if (!p.seg) return (x - p.x) ** 2 + (z - p.z) ** 2 < r * r; const ca = M.cos(p.a), sa = M.sin(p.a), u = clamp((x - p.x) * ca - (z - p.z) * sa, -p.seg, p.seg); return (x - p.x - ca * u) ** 2 + (z - p.z + sa * u) ** 2 < r * r }
// a parked car that has taken enough blows: a fuel-tank blast, the shell flips, burns and turns black, and the blast can set off the next one
function parkedBoom(p) { p.burnt = 1; p.fireT = 9; explode(p.x, .9, p.z, 1.6, p.by || null, 32, null, 'boom'); fireball({x: p.x, y: 0, z: p.z}); p.vy = 6 + rnd(3); p.air = 1; p.w += rnd(-3, 3); p.tx = rnd(-.4, .4); p.moved = 1; parkTint(p);
 if (G.mode === 'city' && p.by && p.by.me) { cityCombo(180, 'CAR BOMB'); dropSalvage({x: p.x, y: .5, z: p.z}, 1) } }
function parkTint(p) { const im = PIM[p.k]; if (!im || p.ix < 0) return; const a = im.geometry.attributes.itint; if (p.burnt) a.setXYZ(p.ix, .09, .08, .075); else a.setXYZ(p.ix, p.col[0], p.col[1], p.col[2]); a.needsUpdate = true }
// blob shadows: a soft dark patch under each car (and each parked car) instead of a real shadow map; one draw call for all of them
const BLOBN = 96, blobM = (() => { const c = document.createElement('canvas'); c.width = 64; c.height = 64; const g = c.getContext('2d'), gr = g.createRadialGradient(32, 32, 4, 32, 32, 32); gr.addColorStop(0, 'rgba(0,0,0,.72)'); gr.addColorStop(.6, 'rgba(0,0,0,.5)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
 const m = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).rotateX(-M.PI / 2), new THREE.MeshBasicMaterial({map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, fog: true}), BLOBN);
 m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.frustumCulled = false; m.renderOrder = 1; m.count = 0; SC.add(m); return m })();
function blobStep() { if (!G) { blobM.count = 0; return } let n = 0; const put = (x, z, a, l, w, y, air) => { if (n >= BLOBN) return; const k = M.max(.35, 1 - air * .12); _o3.position.set(x, y + .04, z); _o3.rotation.set(0, a, 0); _o3.scale.set(l * k, 1, w * k); _o3.updateMatrix(); blobM.setMatrixAt(n++, _o3.matrix) };
 for (const c of G.cars) { if (!c.mesh || !c.mesh.parent) continue; const gy = hgt(c.x, c.z); put(c.x, c.z, c.h, c.L * 2.3, c.Wd * 2.7, gy, M.max(0, c.y - gy)) }
 if (G.mode === 'city') for (const p of PROPS) { if (p.sm !== 'parked' || p.ix < 0 || !p.on) continue; const d = PK[p.k]; if ((p.x - cam.x) ** 2 + (p.z - cam.z) ** 2 > 3600) continue; put(p.x, p.z, p.a, (d.L || 4.6) * 1.12, (d.W || 1.9) * 1.35, p.y, 0) }
 blobM.count = n; blobM.instanceMatrix.needsUpdate = true }
function propDraw(all) { const dirty = {}; for (const p of PROPS) { if ((!p.moved && !all) || p.ix < 0) continue; p.moved = 0; dirty[p.k] = 1; const im = PIM[p.k]; if (!p.on) { _o3.scale.set(0, 0, 0) } else { _o3.position.set(p.x, p.y, p.z); _o3.rotation.set(p.tx, p.a, 0); _o3.scale.set(1, 1, 1) } _o3.updateMatrix(); im.setMatrixAt(p.ix, _o3.matrix) } for (const k in dirty) PIM[k].instanceMatrix.needsUpdate = true }

