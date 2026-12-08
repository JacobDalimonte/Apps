
// ================= RENDERER & SCENE =================
const cv = $('cv');
let RD = null, SC, CAM, SUN, HEMI, PMREM, ENVT, W = 800, H = 600, ROT = false, DPR = 1, dprCap = 1.5, QL = 0;
const IS_TAB = M.min(screen.width, screen.height) >= 600, IS_PHONE = !IS_TAB;
// a computer: a mouse or trackpad, no touch screen. It gets the heavy graphics; phones and tablets get the light ones
const IS_PC = !('ontouchstart' in window) && !(navigator.maxTouchPoints > 0) && matchMedia('(pointer:fine)').matches;
// laptop and integrated graphics (Intel, AMD APUs, phone chips) get the light settings on Auto, only a real graphics card gets the heavy ones
let WEAK = 0;
const HI = () => S.set.q === 3 || (S.set.q === 0 && IS_PC && !WEAK);
try {
 RD = new THREE.WebGLRenderer({canvas: cv, antialias: true, powerPreference: 'high-performance'});
 RD.toneMapping = THREE.ACESFilmicToneMapping; RD.toneMappingExposure = 1.05; RD.outputColorSpace = THREE.SRGBColorSpace;
 RD.shadowMap.enabled = false; RD.shadowMap.type = IS_PHONE ? THREE.PCFShadowMap : THREE.PCFSoftShadowMap;
 cv.addEventListener('webglcontextlost', e => e.preventDefault());
 { const gl = RD.getContext(), d = gl.getExtension('WEBGL_debug_renderer_info'), n = d ? gl.getParameter(d.UNMASKED_RENDERER_WEBGL) : ''; WEAK = /intel|uhd|iris|radeon\(tm\) graphics|vega \d+ graphics|mali|adreno|powervr|apple gpu|swiftshader|llvmpipe/i.test(n) ? 1 : 0 }
} catch (e) { $('ldT').textContent = 'This game needs 3D graphics (WebGL), and this device or browser has it turned off.' }
SC = new THREE.Scene();
CAM = new THREE.PerspectiveCamera(62, 1, .3, 900);
if (RD) { PMREM = new THREE.PMREMGenerator(RD); ENVT = PMREM.fromScene(new RoomEnvironment(), .04).texture; SC.environment = ENVT }
// real sky lighting: a small HDR photo per arena (pmndrs/assets, CC0) lights the paint, chrome and glass like the sky would.
// The studio room above stays until the photo has loaded.
const ENVC = {}, EXRL = new EXRLoader(); let ENVW = '';
function envSet(name) { ENVW = name; if (!PMREM) return; if (ENVC[name]) { SC.environment = ENVC[name]; return }
 EXRL.load('assets/hdri/' + name + '.exr', t => { t.mapping = THREE.EquirectangularReflectionMapping; ENVC[name] = PMREM.fromEquirectangular(t).texture; t.dispose(); if (ENVW === name) SC.environment = ENVC[name] }, undefined, () => {}) }
// load a sky ahead of time so the first match in that arena doesn't wait for it
function envPre(name) { return new Promise(res => { if (!PMREM || ENVC[name]) return res(); EXRL.load('assets/hdri/' + name + '.exr', t => { t.mapping = THREE.EquirectangularReflectionMapping; ENVC[name] = ENVC[name] || PMREM.fromEquirectangular(t).texture; t.dispose(); res() }, undefined, () => res()) }) }
const ENVOF = {junk: 'sunset', lot: 'night', ice: 'sunrise', lava: 'sunset', neon: 'warehouse'};
SUN = new THREE.DirectionalLight(0xffffff, 2.4); SUN.castShadow = false; SUN.shadow.mapSize.set(IS_PHONE ? 512 : IS_PC ? 2048 : 1024, IS_PHONE ? 512 : IS_PC ? 2048 : 1024); SUN.shadow.bias = -.0008; SUN.shadow.normalBias = .03;
Object.assign(SUN.shadow.camera, {left: -34, right: 34, top: 34, bottom: -34, near: 1, far: 160}); SC.add(SUN); SC.add(SUN.target);
HEMI = new THREE.HemisphereLight(0xcfe0ff, 0x6a5236, 1); SC.add(HEMI);
const TL = new THREE.TextureLoader(), TEX = {};
function tex(n, rep) { const k = n + rep; if (TEX[k]) return TEX[k]; const t = TL.load('assets/tex/' + n + '.webp'); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep, rep); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return TEX[k] = t }
function texN(n, rep) { const k = n + '_n' + rep; if (TEX[k]) return TEX[k]; const t = TL.load('assets/tex/' + n + '_n.webp'); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep, rep); return TEX[k] = t }
function cvTex(w, h, draw, rep) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep[0], rep[1]) } return t }
const glowTex = cvTex(64, 64, (g, w) => { const r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, '#fff'); r.addColorStop(.25, '#ffffffcc'); r.addColorStop(1, '#fff0'); g.fillStyle = r; g.fillRect(0, 0, 64, 64) });
const SPONSORS = ['GRAVY-TEK', 'TURBO DINGUS', 'BIG SAUCE DYNAMICS', 'HONK SYSTEMS', 'CRUNCHO 2099', 'NAP KING', 'MEAT TORNADO', 'SOGGY TOAST', 'BUMPER BOYS', 'CHAIR WAX CORP', 'SCRAP DOME', 'DENT CITY'];

// ================= ARENA SHAPE: signed distance (positive inside) and height =================
let AR = ARENAS[0];
function sdf(x, z) {
 if (AR.shape === 'city') return citySdf(x, z);
 if (AR.shape === 'circle') return AR.R - M.hypot(x, z);
 const qx = M.abs(x) - (AR.hx - AR.r), qz = M.abs(z) - (AR.hz - AR.r), ox = M.max(qx, 0), oz = M.max(qz, 0);
 return -(M.hypot(ox, oz) + M.min(M.max(qx, qz), 0) - AR.r) }
function sdfN(x, z, o) { const e = .05, a = sdf(x + e, z) - sdf(x - e, z), b = sdf(x, z + e) - sdf(x, z - e), l = M.hypot(a, b) || 1; o.x = a / l; o.z = b / l; return o }   // points inward
function hBase(x, z) { if (!AR.bank) return 0; const d = sdf(x, z); if (d >= AR.bank) return 0; const t = 1 - M.max(0, d) / AR.bank; return AR.bh * M.pow(t, 1.75) }   // a ramp edge: flat in the bowl, rising steadily to a steep lip at the wall
function hRamp(x, z) {
 let h = 0;
 for (const r of AR.ramps) { const dx = x - r[0], dz = z - r[1], ca = M.cos(r[2]), sa = M.sin(r[2]), u = dx * ca - dz * sa, v = dx * sa + dz * ca, w = r[3] / 2, l = r[4] / 2;
  if (u < -l || u > l || M.abs(v) > w) continue; const up = l * .5, t = u < up ? (u + l) / (up + l) : 1 - (u - up) / (l - up); const e = clamp((w - M.abs(v)) / .5, 0, 1); h = M.max(h, r[5] * t * e) }
 return h }
const hgt = (x, z) => (AR.shape === 'city' ? cityH(x, z) : hBase(x, z)) + hRamp(x, z);
function inLava(x, z) { for (const l of AR.lava) if ((x - l[0]) ** 2 + (z - l[1]) ** 2 < l[2] * l[2]) return 1; return 0 }
function perimeter(step, off = 0) {
 const out = [];
 if (AR.shape === 'circle') { const R = AR.R + off, n = M.max(12, M.round(TAU * R / step)); for (let i = 0; i < n; i++) { const a = i / n * TAU; out.push({x: M.cos(a) * R, z: M.sin(a) * R, nx: M.cos(a), nz: M.sin(a)}) } return out }
 const hx = AR.hx - AR.r, hz = AR.hz - AR.r, r = AR.r + off, segs = [];
 const corner = (cx, cz, a0) => { const n = M.max(3, M.round(r * M.PI / 2 / step)); for (let i = 0; i < n; i++) { const a = a0 + i / n * M.PI / 2; out.push({x: cx + M.cos(a) * r, z: cz + M.sin(a) * r, nx: M.cos(a), nz: M.sin(a)}) } };
 const side = (x0, z0, x1, z1, nx, nz) => { const L = M.hypot(x1 - x0, z1 - z0), n = M.max(1, M.round(L / step)); for (let i = 0; i < n; i++) out.push({x: lerp(x0, x1, i / n), z: lerp(z0, z1, i / n), nx, nz}) };
 corner(hx, hz, 0); side(hx, hz + r, -hx, hz + r, 0, 1); corner(-hx, hz, M.PI / 2); side(-hx - r, hz, -hx - r, -hz, -1, 0); corner(-hx, -hz, M.PI); side(-hx, -hz - r, hx, -hz - r, 0, -1); corner(hx, -hz, M.PI * 1.5); side(hx + r, -hz, hx + r, hz, 1, 0);
 return out }

// ================= ARENA BUILD =================
let ARG = null;   // the arena's scene group
const STAT = [];  // static round colliders {x,z,r,h}
let LAVAT = null;
function sky(A) {
 const g = new THREE.SphereGeometry(500, 24, 16), c0 = new THREE.Color(A.sky[0]), c1 = new THREE.Color(A.sky[1]), c2 = new THREE.Color(A.sky[2]);
 const m = new THREE.ShaderMaterial({side: THREE.BackSide, depthWrite: false, fog: false, uniforms: {a: {value: c0}, b: {value: c1}, c: {value: c2}, st: {value: A.night ? 1 : 0}},
  vertexShader: 'varying vec3 vp;void main(){vp=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader: 'uniform vec3 a,b,c;uniform float st;varying vec3 vp;float h(vec3 p){return fract(sin(dot(p,vec3(12.9898,78.233,45.164)))*43758.5453);}void main(){float y=vp.y;vec3 col=y>.12?mix(b,a,smoothstep(.12,.7,y)):mix(c,b,smoothstep(-.05,.12,y));if(st>.5&&y>.15){vec3 q=floor(vp*260.);float s=h(q);col+=vec3(step(.9965,s))*(.5+.5*h(q+1.));}gl_FragColor=vec4(col,1.);}'});
 const s = new THREE.Mesh(g, m); s.renderOrder = -1; return s }
function crowdTex(night) {
 return cvTex(512, 256, (g, w, h) => { g.fillStyle = night ? '#0c0d12' : '#2a2c30'; g.fillRect(0, 0, w, h);
  for (let r = 0; r < 16; r++) { g.fillStyle = r % 2 ? '#1b1d22' : '#23262b'; g.fillRect(0, r * 16 + 12, w, 4);
   for (let x = 2; x < w; x += 7 + M.random() * 3) { if (M.random() < .12) continue; const cs = ['#e3261b','#ffd23f','#f2f2f2','#2f7ff0','#3fae4a','#ff7a1a','#8e44d9','#c9a27a','#6a4a30','#e8c4a0'];
    g.fillStyle = pick(cs); g.fillRect(x, r * 16 + 5, 5, 7); g.fillStyle = pick(['#e8c4a0','#c9946a','#8a5a3a','#5a3a24','#f0d0b0']); g.beginPath(); g.arc(x + 2.5, r * 16 + 3.5, 2.6, 0, 7); g.fill() } } }, [8, 1]) }
function bannerTex(A) {
 return cvTex(1024, 64, (g, w, h) => { g.fillStyle = A.wall2; g.fillRect(0, 0, w, h); g.font = 'italic 900 38px "Russo One",Impact,sans-serif'; g.textBaseline = 'middle'; let x = 10;
  for (let i = 0; i < 5; i++) { const t = SPONSORS[(i * 3 + A.id.length) % SPONSORS.length]; g.fillStyle = i % 2 ? A.wall : '#ffffff'; if (A.wall2 === '#ffffff' || A.wall2 === '#e9e2d2') g.fillStyle = i % 2 ? A.wall : '#16181b'; g.fillText(t, x, h / 2 + 2); x += g.measureText(t).width + 40 } }, [1, 1]) }
function barrierTex(A) {
 return cvTex(256, 128, (g, w, h) => { g.fillStyle = '#b9b6ae'; g.fillRect(0, 0, w, h); for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(${M.random() < .5 ? '0,0,0' : '255,255,255'},${rnd(.03, .08)})`; g.fillRect(rnd(w), rnd(h), rnd(1, 4), rnd(1, 4)) }
  g.fillStyle = A.wall; for (let i = -2; i < 6; i++) { g.beginPath(); g.moveTo(i * 64, 128); g.lineTo(i * 64 + 32, 128); g.lineTo(i * 64 + 96, 64); g.lineTo(i * 64 + 64, 64); g.fill() }
  g.fillStyle = '#0006'; g.fillRect(0, 0, w, 6); g.fillStyle = '#5a4a3a55'; g.fillRect(0, 120, w, 8) }, [1, 1]) }
function hazTex() { return cvTex(128, 128, (g, w, h) => { g.fillStyle = '#9a968e'; g.fillRect(0, 0, w, h); for (let i = 0; i < 400; i++) { g.fillStyle = `rgba(0,0,0,${rnd(.04, .1)})`; g.fillRect(rnd(w), rnd(h), 2, 2) } g.fillStyle = '#16181b'; for (let i = -2; i < 6; i++) { g.beginPath(); g.moveTo(i * 32, 0); g.lineTo(i * 32 + 16, 0); g.lineTo(i * 32 + 16 + 20, 18); g.lineTo(i * 32 + 20, 18); g.fill() } g.fillStyle = '#ffd23f'; g.globalCompositeOperation = 'destination-over'; g.fillRect(0, 0, w, 18) }, [1, 1]) }
function gridTex() { return cvTex(512, 512, (g, w, h) => { g.fillStyle = '#0b0e18'; g.fillRect(0, 0, w, h); g.strokeStyle = '#2fd0ff'; g.shadowColor = '#2fd0ff'; g.shadowBlur = 10; g.lineWidth = 3; g.strokeRect(1.5, 1.5, w - 3, h - 3); g.lineWidth = 1; g.strokeStyle = '#2fd0ff66'; g.shadowBlur = 0; for (let i = 1; i < 4; i++) { g.beginPath(); g.moveTo(i * 128, 0); g.lineTo(i * 128, h); g.moveTo(0, i * 128); g.lineTo(w, i * 128); g.stroke() } }, [14, 14]) }
function lavaTex() { return cvTex(256, 256, (g, w, h) => { g.fillStyle = '#ff5a10'; g.fillRect(0, 0, w, h); for (let i = 0; i < 70; i++) { const r = rnd(8, 34); const gr = g.createRadialGradient(0, 0, 0, 0, 0, r); gr.addColorStop(0, pick(['#ffe07a','#ffb020','#ff7a1a'])); gr.addColorStop(1, '#ff5a1000'); g.save(); g.translate(rnd(w), rnd(h)); g.fillStyle = gr; g.fillRect(-r, -r, r * 2, r * 2); g.restore() }
 for (let i = 0; i < 26; i++) { g.fillStyle = '#3a0e06aa'; g.beginPath(); g.ellipse(rnd(w), rnd(h), rnd(6, 26), rnd(4, 14), rnd(3), 0, 7); g.fill() } }, [2, 2]) }
function lineTex(A) { // painted parking bays over the asphalt
 return cvTex(1024, 1024, (g, w, h) => { g.clearRect(0, 0, w, h); g.strokeStyle = '#f2f2f2cc'; g.lineWidth = 5; const sx = w / (AR.hx * 2), sz = h / (AR.hz * 2);
  for (const row of [-26, -8, 8, 26]) for (let x = -44; x <= 44; x += 4) { g.beginPath(); g.moveTo((x + AR.hx) * sx, (row - 2.5 + AR.hz) * sz); g.lineTo((x + AR.hx) * sx, (row + 2.5 + AR.hz) * sz); g.stroke() }
  g.strokeStyle = '#f2c230cc'; g.lineWidth = 7; g.strokeRect(6 * sx, 6 * sz, w - 12 * sx, h - 12 * sz) }) }

function buildArena(A) {
 AR = A; if (ARG) { SC.remove(ARG); ARG.traverse(o => { if (o.geometry) o.geometry.dispose() }) }
 ARG = new THREE.Group(); SC.add(ARG); STAT.length = 0; LAVAT = null;
 SC.background = null; ARG.add(sky(A)); SC.fog = new THREE.Fog(A.fog, 70, 300);
 SUN.color.set(A.sunC); SUN.intensity = A.sunI; HEMI.color.set(A.hemi[0]); HEMI.groundColor.set(A.hemi[1]); HEMI.intensity = A.hemi[2];
 SC.environmentIntensity = A.night ? .45 : .85; RD && (RD.toneMappingExposure = A.night ? 1.15 : 1.0);
 envSet(A.shape === 'city' ? (A.night ? 'night' : A.tod === 1 ? 'sunset' : 'city') : (ENVOF[A.id] || 'warehouse'));
 if (A.shape === 'city') { cityBuild(A); MINIB = null; return }
 const ext = (A.shape === 'circle' ? A.R : M.max(A.hx, A.hz)) + 40;
 // ground: one displaced grid, the bank rising at the walls
 const N = IS_PHONE ? 110 : 140, gg = new THREE.PlaneGeometry(ext * 2, ext * 2, N, N); gg.rotateX(-M.PI / 2);
 const P = gg.attributes.position, col = new Float32Array(P.count * 3), base = new THREE.Color(A.tint);
 for (let i = 0; i < P.count; i++) { const x = P.getX(i), z = P.getZ(i), d = sdf(x, z); P.setY(i, d < 0 ? A.bh : hBase(x, z)); const n = .86 + .14 * M.sin(x * .11 + M.cos(z * .07) * 2) * M.cos(z * .13), e = A.bank && d < A.bank ? 1 - .12 * (1 - M.max(0, d) / A.bank) : 1; col[i * 3] = n * e; col[i * 3 + 1] = n * e; col[i * 3 + 2] = n * e }
 gg.setAttribute('color', new THREE.BufferAttribute(col, 3)); gg.computeVertexNormals();
 const gm = A.grid ? new THREE.MeshStandardMaterial({map: gridTex(), emissive: '#ffffff', emissiveMap: null, color: '#ffffff', roughness: .35, metalness: .3, vertexColors: true})
  : new THREE.MeshStandardMaterial({map: tex(A.tex, A.rep), color: A.tint, roughness: A.ice ? .18 : .95, metalness: A.ice ? .15 : 0, vertexColors: true});
 if (A.grid) { gm.emissiveMap = gm.map; gm.emissiveIntensity = .55 }
 const gmesh = new THREE.Mesh(gg, gm); gmesh.receiveShadow = true; ARG.add(gmesh);
 if (A.lines) { const lm = new THREE.Mesh(new THREE.PlaneGeometry(A.hx * 2, A.hz * 2).rotateX(-M.PI / 2), new THREE.MeshStandardMaterial({map: lineTex(A), transparent: true, roughness: .8, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2})); lm.position.y = .02; lm.receiveShadow = true; ARG.add(lm) }
 if (A.ice) { const im = new THREE.Mesh(new THREE.CircleGeometry(A.R - A.bank, 64).rotateX(-M.PI / 2), new THREE.MeshPhysicalMaterial({color: '#bfe2ff', roughness: .05, metalness: .1, transparent: true, opacity: .35, clearcoat: 1})); im.position.y = .03; im.receiveShadow = true; ARG.add(im) }
 // lava pools
 if (A.lava.length) { LAVAT = lavaTex(); const lmM = new THREE.MeshBasicMaterial({map: LAVAT, color: '#ffffff', fog: false}); for (const l of A.lava) { const m = new THREE.Mesh(new THREE.CircleGeometry(l[2], 40).rotateX(-M.PI / 2), lmM); m.position.set(l[0], .04, l[1]); ARG.add(m);
   const rim = new THREE.Mesh(new THREE.RingGeometry(l[2], l[2] + 1.3, 40).rotateX(-M.PI / 2), new THREE.MeshBasicMaterial({map: glowTex, color: '#ff6a1a', transparent: true, blending: THREE.AdditiveBlending, depthWrite: false})); rim.position.set(l[0], .06, l[1]); ARG.add(rim) } }
 // ramps: concrete kickers with hazard stripes, shaped exactly like the height function
 const rampM = new THREE.MeshStandardMaterial({side: THREE.DoubleSide, map: hazTex(), color: A.grid ? '#5a6a8a' : '#ffffff', roughness: .8, emissive: A.grid ? '#2fd0ff' : '#000', emissiveIntensity: A.grid ? .15 : 0});
 for (const r of A.ramps) {
  const w = r[3] / 2, l = r[4] / 2, up = l * .5, hh = r[5], pts = [[-l, 0], [up, hh], [l, 0]], pos = [], uv = [], idx = [];
  const v0 = (u, y, v, uu, vv) => { pos.push(u, y, v); uv.push(uu, vv); return pos.length / 3 - 1 };
  const a = v0(-l, .01, -w, 0, 0), b = v0(up, hh, -w, 1, 0), c = v0(-l, .01, w, 0, 2), d = v0(up, hh, w, 1, 2); idx.push(a, c, b, b, c, d);
  const e = v0(up, hh, -w, 0, 0), f = v0(l, .01, -w, .5, 0), g2 = v0(up, hh, w, 0, 2), h2 = v0(l, .01, w, .5, 2); idx.push(e, g2, f, f, g2, h2);
  for (const s of [-1, 1]) { const p0 = v0(-l, 0, s * w, 0, 0), p1 = v0(up, hh, s * w, .5, .3), p2 = v0(l, 0, s * w, 1, 0); if (s < 0) idx.push(p0, p1, p2); else idx.push(p0, p2, p1) }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setIndex(idx); geo.computeVertexNormals();
  const m = new THREE.Mesh(geo, rampM); m.position.set(r[0], hBase(r[0], r[1]), r[1]); m.rotation.y = r[2]; m.castShadow = m.receiveShadow = true; ARG.add(m) }
 // walls: concrete barriers all the way round, painted with the arena colours, a sponsor band and a catch fence above
 const per = perimeter(2.4, .55), bar = new THREE.InstancedMesh(new THREE.BoxGeometry(2.5, 1.5, 1.1), new THREE.MeshStandardMaterial({map: barrierTex(A), roughness: .85, emissive: A.grid ? A.wall : '#000', emissiveIntensity: A.grid ? .25 : 0}), per.length);
 const dm = new THREE.Object3D();
 per.forEach((p, i) => { dm.position.set(p.x, A.bh + .75, p.z); dm.rotation.set(0, M.atan2(-p.nz, p.nx) + M.PI / 2, 0); dm.updateMatrix(); bar.setMatrixAt(i, dm.matrix) }); bar.castShadow = bar.receiveShadow = true; ARG.add(bar);
 const ring = (off, y0, y1, mat, step = 2.4) => { const pp = perimeter(step, off), pos = [], uv = [], idx = []; let acc = 0;
  for (let i = 0; i <= pp.length; i++) { const p = pp[i % pp.length]; if (i) acc += M.hypot(p.x - pp[i - 1].x, p.z - pp[i - 1].z); pos.push(p.x, y0, p.z, p.x, y1, p.z); uv.push(acc / 40, 0, acc / 40, 1); if (i) { const k = i * 2; idx.push(k - 2, k, k - 1, k - 1, k, k + 1) } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); const m = new THREE.Mesh(g, mat); ARG.add(m); return m };
 const bt = bannerTex(A); bt.wrapS = THREE.RepeatWrapping; ring(1.15, A.bh + 1.5, A.bh + 2.3, new THREE.MeshStandardMaterial({map: bt, side: THREE.DoubleSide, roughness: .6, emissive: A.night ? '#ffffff' : '#000', emissiveMap: A.night ? bt : null, emissiveIntensity: A.night ? .55 : 0}));
 const fence = cvTex(64, 64, (g, w, h) => { g.strokeStyle = '#c9ccd0'; g.lineWidth = 2.2; for (let i = -64; i < 128; i += 16) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i + 64, 64); g.moveTo(i + 64, 0); g.lineTo(i, 64); g.stroke() } }, [1, 1]); fence.wrapS = fence.wrapT = THREE.RepeatWrapping; fence.repeat.set(1, 3);
 const fm = ring(1.2, A.bh + 2.3, A.bh + 6, new THREE.MeshStandardMaterial({map: fence, transparent: true, alphaTest: .4, side: THREE.DoubleSide, roughness: .5, metalness: .6}));
 fm.material.map.repeat.set(1, 4); fm.geometry.attributes.uv.array.forEach((v, i, a) => { if (i % 2 === 0) a[i] = v * 8 });
 // grandstands: sloped rows of fans, a back wall and roof lights
 const pS = perimeter(4, 4), crowd = crowdTex(A.night), pos = [], uv = [], idx = []; let acc = 0;
 for (let i = 0; i <= pS.length; i++) { const p = pS[i % pS.length]; if (i) acc += 4; for (let k = 0; k <= 1; k++) { const o = k ? 18 : 0; pos.push(p.x + p.nx * o, A.bh + 1.2 + k * 11, p.z + p.nz * o); uv.push(acc / 26, k) } if (i) { const q = i * 2; idx.push(q - 2, q - 1, q, q, q - 1, q + 1) } }
 const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); sg.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); sg.setIndex(idx); sg.computeVertexNormals();
 crowd.repeat.set(1, 1); crowd.wrapS = THREE.RepeatWrapping; const stands = new THREE.Mesh(sg, new THREE.MeshStandardMaterial({map: crowd, side: THREE.DoubleSide, roughness: .9, emissive: A.night ? '#ffffff' : '#000', emissiveMap: A.night ? crowd : null, emissiveIntensity: A.night ? .25 : 0})); ARG.add(stands);
 ring(22.2, A.bh + 12, A.bh + 18, new THREE.MeshStandardMaterial({color: '#23262b', roughness: .9, side: THREE.DoubleSide}), 6);
 // floodlight towers with glowing lamp banks
 const nT = A.shape === 'circle' ? 6 : 8, lampM = new THREE.MeshBasicMaterial({color: '#fff6dc', fog: false}), poleM = new THREE.MeshStandardMaterial({color: '#3a3f46', metalness: .7, roughness: .5});
 const tp = perimeter(1, 24); for (let i = 0; i < nT; i++) { const p = tp[M.floor(i / nT * tp.length + tp.length / (nT * 2)) % tp.length], tw = new THREE.Group();
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(.45, .7, 30, 8), poleM); pole.position.y = 15; tw.add(pole);
  const head = new THREE.Mesh(new THREE.BoxGeometry(6, 3.2, .8), poleM); head.position.set(0, 30, 0); tw.add(head);
  const lamp = new THREE.Mesh(new THREE.PlaneGeometry(5.4, 2.6), lampM); lamp.position.set(0, 30, -.41); lamp.rotation.y = M.PI; tw.add(lamp);
  const gl = new THREE.Sprite(new THREE.SpriteMaterial({map: glowTex, color: A.night ? '#fff2d0' : '#fff8ee', transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, opacity: A.night ? .9 : .45})); gl.scale.set(18, 12, 1); gl.position.set(0, 30, -1.2); tw.add(gl);
  tw.position.set(p.x, A.bh, p.z); tw.lookAt(0, A.bh, 0); tw.rotateY(M.PI); tw.rotation.x = 0; head.rotation.x = -.35; lamp.rotation.x = .35; lamp.position.z = -.5; ARG.add(tw) }
 // static obstacles in the bowl
 const obsM = {tires: new THREE.MeshStandardMaterial({color: '#1a1a1c', roughness: .9}), pillar: new THREE.MeshStandardMaterial({map: barrierTex(A), roughness: .85}), rock: new THREE.MeshStandardMaterial({map: tex('rock_ground', 1), color: '#5a4038', roughness: 1, flatShading: true}),
  ice: new THREE.MeshPhysicalMaterial({color: '#cfeaff', roughness: .08, metalness: 0, transmission: .4, transparent: true, opacity: .9, thickness: 1}), pylon: new THREE.MeshStandardMaterial({color: '#0b0e18', emissive: '#2fd0ff', emissiveIntensity: 1.2, metalness: .6, roughness: .3})};
 for (const o of A.obs) { const [x, z, r, k] = o, y = hBase(x, z); let m;
  if (k === 'tires') { m = new THREE.Group(); const tg = new THREE.TorusGeometry(.55, .26, 8, 16).rotateX(M.PI / 2); for (let i = 0; i < 9; i++) { const a = i / 9 * TAU, rr = i < 6 ? r - .7 : 1.1; for (let s = 0; s < 3; s++) { const t = new THREE.Mesh(tg, obsM.tires); t.position.set(M.cos(a) * rr * (i < 6 ? 1 : 0) + (i >= 6 ? M.cos(a * 2) * .9 : 0), .26 + s * .52, M.sin(a) * rr * (i < 6 ? 1 : 0) + (i >= 6 ? M.sin(a * 2) * .9 : 0)); t.castShadow = true; m.add(t) } } }
  else if (k === 'pillar') { m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 7, 16), obsM.pillar); m.position.y = 3.5 }
  else if (k === 'rock') { m = new THREE.Mesh(new THREE.DodecahedronGeometry(r * 1.15, 1), obsM.rock); m.scale.set(1, 1.3, 1); m.position.y = r * .9 }
  else if (k === 'ice') { m = new THREE.Mesh(new THREE.OctahedronGeometry(r * 1.2, 1), obsM.ice); m.scale.set(1, 1.4, 1.1); m.position.y = r * .9 }
  else { m = new THREE.Mesh(new THREE.CylinderGeometry(r * .7, r, 9, 6), obsM.pylon); m.position.y = 4.5 }
  const g = new THREE.Group(); g.add(m); g.position.set(x, y, z); g.traverse(n => { if (n.isMesh) { n.castShadow = true; n.receiveShadow = true } }); ARG.add(g); STAT.push({x, z, r, h: 6}) }
 // sky glow for night and lava arenas
 if (A.night) { const amb = new THREE.Sprite(new THREE.SpriteMaterial({map: glowTex, color: A.wall, transparent: true, opacity: .12, blending: THREE.AdditiveBlending, depthWrite: false, fog: false})); amb.scale.set(400, 120, 1); amb.position.set(0, 30, 0); ARG.add(amb) }
 drawMiniBase();
}
// minimap base drawing (arena outline, lava, obstacles)
let MINIB = null;
function drawMiniBase() {
 const c = document.createElement('canvas'); c.width = c.height = 124; const g = c.getContext('2d'), ext = (AR.shape === 'circle' ? AR.R : M.max(AR.hx, AR.hz)) + 3, s = 58 / ext;
 g.translate(62, 62); g.fillStyle = '#ffffff18'; g.strokeStyle = '#ffffff88'; g.lineWidth = 2; g.beginPath(); const pp = perimeter(3); pp.forEach((p, i) => i ? g.lineTo(p.x * s, p.z * s) : g.moveTo(p.x * s, p.z * s)); g.closePath(); g.fill(); g.stroke();
 g.fillStyle = '#ff6a1a88'; for (const l of AR.lava) { g.beginPath(); g.arc(l[0] * s, l[1] * s, l[2] * s, 0, 7); g.fill() }
 g.fillStyle = '#ffffff55'; for (const o of STAT) { g.beginPath(); g.arc(o.x * s, o.z * s, M.max(2, o.r * s), 0, 7); g.fill() }
 g.fillStyle = '#ffd23f66'; for (const r of AR.ramps) { g.save(); g.translate(r[0] * s, r[1] * s); g.rotate(-r[2]); g.fillRect(-r[4] / 2 * s, -r[3] / 2 * s, r[4] * s, r[3] * s); g.restore() }
 MINIB = {c, s} }
