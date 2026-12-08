// W3: Blender-built 3D cars for the menus. Loads three.js lazily, keeps one
// renderer, builds a dressed car (paint, decals, upgrades, weapons) per look
// and draws it into any 2D canvas. window.W3 is the public API.
import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js';

const W3 = window.W3 = window.W3 || {};
const base = W3.base || 'models/';
const ld = new GLTFLoader(); ld.setMeshoptDecoder(MeshoptDecoder);
const files = {}, cars = {}, parts = {};
const tops = {};
let R = null, scene, cam, turn, key, glowL, shadowPlane;
// a failed start or a draw error is not final: try again every few seconds, a handful of times
let w3tries = 0; setInterval(() => { if (W3.fail && w3tries < 8) { w3tries++; W3.fail = 0 } }, 4000);

function boot() {
  if (R) return true;
  try {
    const cv = document.createElement('canvas');
    R = new THREE.WebGLRenderer({canvas: cv, antialias: true, alpha: true, preserveDrawingBuffer: true});
  } catch (e) { R = null; W3.fail = 1; return false }
  // if the browser drops the 3D context (too many tabs, GPU reset), keep the page alive and let it come back
  R.domElement.addEventListener('webglcontextlost', ev => { ev.preventDefault(); W3.lost = 1 }, false);
  R.domElement.addEventListener('webglcontextrestored', () => { W3.lost = 0; for (const k in tops) delete tops[k] }, false);
  R.toneMapping = THREE.NeutralToneMapping; R.toneMappingExposure = 1.06;
  R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFSoftShadowMap;
  R.setClearColor(0x000000, 0);
  scene = new THREE.Scene();
  scene.environment = new THREE.PMREMGenerator(R).fromScene(new RoomEnvironment(), .04).texture;
  scene.environmentIntensity = 1.0;
  cam = new THREE.PerspectiveCamera(26, 1, .1, 100);
  key = new THREE.DirectionalLight(0xffffff, 2.7); key.position.set(4, 8, 5); key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024); Object.assign(key.shadow.camera, {left: -5, right: 5, top: 5, bottom: -5});
  key.shadow.radius = 5; key.shadow.bias = -.0006; scene.add(key);
  const rim = new THREE.DirectionalLight(0x9db8ff, 1.3); rim.position.set(-6, 3, -5); scene.add(rim);
  const fill = new THREE.DirectionalLight(0xffe2cc, 1.1); fill.position.set(-3, 3, 6); scene.add(fill);
  scene.add(new THREE.HemisphereLight(0xc8d6ea, 0x2a2a2a, .8));
  const sh = shadowPlane = new THREE.Mesh(new THREE.CircleGeometry(7, 48), new THREE.ShadowMaterial({opacity: .55}));
  sh.rotation.x = -Math.PI / 2; sh.position.y = .002; sh.receiveShadow = true; scene.add(sh);
  turn = new THREE.Group(); scene.add(turn);
  glowL = new THREE.PointLight(0x2f9bff, 0, 6, 1.5); glowL.position.set(0, .15, 0); turn.add(glowL);
  W3.ok = 1; return true;
}

function load(path) {
  // fetch with revalidation so an updated model always replaces the browser's saved copy (no query strings: the host may not serve them)
  if (!files[path]) files[path] = (async () => {
    let r;
    try { r = await fetch(base + path, {cache: 'no-cache'}) } catch (e) { r = null }
    if (!r || !r.ok) r = await fetch(base + path);
    if (!r.ok) throw new Error('model ' + path + ' ' + r.status);
    const txt = await r.text();
    return await new Promise((res, rej) => ld.parse(txt, base, g => res(g.scene), rej));
  })();
  return files[path];
}
W3.slug = n => n.toLowerCase().replace(/[^a-z0-9]+/g, '-');
// Quaternius CC0 parts (Sci-Fi Modular Gun Pack, Cyberpunk Game Kit): weapon bodies, barrels and turrets that snap together at one origin
const QP = ['Body_SMG_1', 'Barrel_Single', 'Body_AR_1', 'Barrel_AR_1', 'Body_Grenade_1', 'Body_Grenade_2', 'Body_Grenade_3', 'Barrel_Grenade_1', 'Body_AR_5', 'Barrel_AR_3', 'Body_SMG_2', 'Sight_1', 'Body_Sniper_1', 'Body_Front_Sniper_1', 'Barrel_Sniper_1', 'Body_Sniper_3', 'Body_Front_Sniper_3', 'Barrel_Sniper_2', 'Scope_2', 'Body_Pistol_1', 'Barrel_Pistol_1', 'Cylinder_Pistol_1', 'Turret_Gun', 'Turret_GunDouble', 'Turret_Cannon'];
const PARTS = ['gun_mg', 'gun_mg2', 'gun_hmg', 'gun_mini', 'gun_shred', 'gun_laser', 'gun_beam', 'rockets', 'mines', 'turbo', 'blower', 'hub_spike', ...QP.map(n => 'q_' + n)];
// weapon finishes: [name, dark metal, light metal, metalness, roughness]
const WFIN = W3.WFIN = {gun: ['Gunmetal', '#2e3238', '#7a8089', .85, .4], blk: ['Black Chrome', '#0e0f12', '#3c4048', 1, .17], stl: ['Brushed Steel', '#5e646c', '#b4bac2', .95, .3], brz: ['Bronze', '#4a2e14', '#a8743a', .9, .33], ti: ['Titanium Blue', '#1c2a40', '#6683ab', .9, .28], gld: ['Gold', '#6a4c0c', '#dcae44', 1, .22], tan: ['Desert', '#5c4e34', '#b29c72', .45, .62], red: ['Candy Red', '#3e0a0a', '#b82a24', .8, .26]};
// one set of metal textures for every weapon: brushed grain, fine scratches and worn edges, used for colour, roughness and bump
let MTX = null;
function metalTex() { if (MTX) return MTX; const N = 256, mk = () => { const c = document.createElement('canvas'); c.width = c.height = N; return c };
  const a = mk(), g = a.getContext('2d'), r = mk(), q = r.getContext('2d'); let sd = 7; const rn = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
  g.fillStyle = '#d4d4d4'; g.fillRect(0, 0, N, N); q.fillStyle = '#8a8a8a'; q.fillRect(0, 0, N, N);
  for (let i = 0; i < 900; i++) { const y = rn() * N, l = 20 + rn() * 140, x = rn() * N, v = 175 + rn() * 70 | 0; g.fillStyle = `rgba(${v},${v},${v},.18)`; g.fillRect(x, y, l, 2); q.fillStyle = `rgba(${v - 40},${v - 40},${v - 40},.25)`; q.fillRect(x, y, l, 1) }
  for (let i = 0; i < 70; i++) { const x = rn() * N, y = rn() * N, l = 6 + rn() * 30, an = rn() * Math.PI; g.strokeStyle = `rgba(255,255,255,${.25 + rn() * .35})`; g.lineWidth = .6; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(an) * l, y + Math.sin(an) * l); g.stroke(); q.strokeStyle = 'rgba(40,40,40,.7)'; q.lineWidth = .8; q.beginPath(); q.moveTo(x, y); q.lineTo(x + Math.cos(an) * l, y + Math.sin(an) * l); q.stroke() }
  for (let i = 0; i < 120; i++) { const x = rn() * N, y = rn() * N, s = rn() * 2.2; g.fillStyle = `rgba(30,30,30,${rn() * .25})`; g.fillRect(x, y, s, s); q.fillStyle = `rgba(220,220,220,${rn() * .3})`; q.fillRect(x, y, s, s) }
  const T = c => { const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; return t };
  const map = T(a); map.colorSpace = THREE.SRGBColorSpace; return MTX = {map, rough: T(r), bump: T(a)} }
const FMC = {};
W3.finMat = finMat;
function finMat(fin, part, acc) { const k = fin + part + (part === 'acc' ? acc : ''); if (FMC[k]) return FMC[k]; const F = WFIN[fin] || WFIN.gun, t = metalTex();
  const col = part === 'dark' ? F[1] : part === 'light' ? F[2] : part === 'mid' ? '#' + new THREE.Color(F[1]).lerp(new THREE.Color(F[2]), .5).getHexString() : acc || '#ff7a1a';
  const m = new THREE.MeshStandardMaterial({color: col, metalness: part === 'acc' ? .55 : F[3], roughness: part === 'acc' ? .32 : F[4], map: t.map, roughnessMap: t.rough, bumpMap: t.bump, bumpScale: part === 'acc' ? .15 : .35});
  if (part === 'acc') { m.emissive = new THREE.Color(acc || '#ff7a1a'); m.emissiveIntensity = .12 } return FMC[k] = m }
// the models have no texture coordinates: project them on the box axis each face points along
const UVD = new WeakSet();
function boxUV(geo, k) { if (UVD.has(geo)) return; UVD.add(geo); const p = geo.attributes.position, n = geo.attributes.normal, uv = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) { const x = p.getX(i) * k, y = p.getY(i) * k, z = p.getZ(i) * k, ax = n ? Math.abs(n.getX(i)) : 0, ay = n ? Math.abs(n.getY(i)) : 1, az = n ? Math.abs(n.getZ(i)) : 0;
    if (ax >= ay && ax >= az) { uv[i * 2] = z; uv[i * 2 + 1] = y } else if (ay >= az) { uv[i * 2] = x; uv[i * 2 + 1] = z } else { uv[i * 2] = x; uv[i * 2 + 1] = y } }
  geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2)) }
const QMAP = {Black: 'dark', Grey: 'mid', White: 'light', LightGrey: 'light', Main: 'acc', Orange: 'acc'};
// clone some Quaternius parts, reskin them in the chosen finish, and return them in one group pointing +x
function qBuild(names, fin, acc) { const g = new THREE.Group();
  for (const n of names) { const p = have('p_q_' + n + '.json'); if (!p) return null; const c = p.clone(true);
    c.traverse(m => { if (!m.isMesh) return; boxUV(m.geometry, 45); const swap = mt => finMat(fin, QMAP[mt && mt.name] || 'dark', acc); m.material = Array.isArray(m.material) ? m.material.map(swap) : swap(m.material); m.castShadow = true; m.userData.keep = 1 }); g.add(c) }
  return g }
// fit a built group to a length along x, sitting on y = 0, centred on x and z
function qFit(g, len) { const b = new THREE.Box3().setFromObject(g), s = len / Math.max(.001, b.max.x - b.min.x); g.scale.setScalar(s); g.updateMatrixWorld(true); const b2 = new THREE.Box3().setFromObject(g), c = b2.getCenter(new THREE.Vector3()); g.position.set(-c.x, -b2.min.y, -c.z); const w = new THREE.Group(); w.add(g); return w }
const QH = {gat: ['Body_SMG_1', 'Barrel_Single'], mini: ['Body_AR_1', 'Barrel_AR_1'], hmg: ['Body_Grenade_1', 'Barrel_Grenade_1'], shred: ['Body_AR_5', 'Barrel_AR_3'], laser: ['Body_SMG_2', 'Barrel_Single', 'Sight_1'], beam: ['Body_Sniper_1', 'Body_Front_Sniper_1', 'Barrel_Sniper_1'], rail: ['Body_Sniper_3', 'Body_Front_Sniper_3', 'Barrel_Sniper_2', 'Scope_2'], flame: ['Body_Grenade_2', 'Barrel_Grenade_1'], tesla: ['Body_Pistol_1', 'Barrel_Pistol_1', 'Cylinder_Pistol_1'], acid: ['Body_Grenade_3', 'Barrel_Grenade_1']};
const QHL = {gat: .7, mini: .8, hmg: .78, shred: .74, laser: .7, beam: .9, rail: .98, flame: .74, tesla: .62, acid: .74};
const QTY = Math.PI / 2;   // the Quaternius turret guns point along +z: turn them to face +x
const WCOL = {gat: '#ffb020', mini: '#ffa020', hmg: '#e8e8e8', shred: '#ff7a3a', laser: '#ff2a4a', beam: '#c04bff', rail: '#2fd0ff', flame: '#ff6a1a', tesla: '#7fd8ff', acid: '#7dff3a', tgun: '#5fff7a', lturret: '#2fe0ff', flak: '#ffd23f', mortar: '#ffb020', rkpod: '#ff5a2a', swarm: '#ff7a1a', fworks: '#ff5ad0', tcoil: '#9fe8ff', rgun: '#ffd040', rmsl: '#ff5a2a'};
const loadDone = path => { const p = load(path); return p.then(v => (p.done = v)) };   // marked done so have() sees it at once
W3.loadCar = n => loadDone('car_' + W3.slug(n) + '.json');
W3.loadParts = () => Promise.allSettled(PARTS.map(p => loadDone('p_' + p + '.json')));
W3.drop = n => { delete files['car_' + W3.slug(n) + '.json'] };   // forget a parsed model (it reloads from the browser's cache when needed)
W3.preload = names => { for (const n of names) load('car_' + W3.slug(n) + '.json').catch(() => {}); for (const p of PARTS) load('p_' + p + '.json').catch(() => {}) };
function have(path) { const p = files[path]; if (!p) { load(path).catch(() => {}); return null } return p.done || (p.then(v => p.done = v), null) }

// ---------------------------------------------------------------- decals
const SPONSORS = ['GRAVY-TEK', 'TURBO DINGUS', 'BIG SAUCE DYNAMICS', 'HONK SYSTEMS', 'CRUNCHO 2099', 'NAP KING', 'MEAT TORNADO', 'SOGGY TOAST', 'BUMPER BOYS', 'CHAIR WAX CORP'];
function cvs(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c }
function lum(h) { const c = new THREE.Color(h); return c.r * .3 + c.g * .59 + c.b * .11 }
function flames(g, w, h, col, dir) {
  const cs = col === 'rainbow' ? ['#ff3b3b', '#ffb020', '#ffe14a'] : col ? [col, '#ffffff', col] : ['#ffb020', '#ff3b1a', '#ffe14a'];
  for (let k = 0; k < 7; k++) {
    g.fillStyle = cs[k % 3]; g.beginPath(); const y0 = h * (.18 + k * .1), len = w * (.45 + .4 * Math.sin(k * 2.3) ** 2);
    g.moveTo(0, y0 - h * .07); g.bezierCurveTo(len * .4, y0 - h * .2, len * .7, y0 + h * .02, len, y0 - h * .05);
    g.bezierCurveTo(len * .7, y0 + h * .12, len * .4, y0 + h * .08, 0, y0 + h * .08); g.fill();
  }
}
function decalTex(kind, where, lk, idx, xt) {
  const k = [kind, where, lk.col, lk.cos.sc, lk.cos.flame, idx, xt, JSON.stringify(decalTex.meta || {})].join('|');
  if (decalTex.c[k]) return decalTex.c[k];
  const hood = where === 'H', da = Math.max(2, Math.min(6, (decalTex.meta || {}).da || 4)), ha = Math.max(.5, Math.min(2, (decalTex.meta || {}).ha || 1));
  const w = hood ? 512 : 1024, h = hood ? Math.round(512 / ha) : Math.round(1024 / da), c = cvs(w, h), g = c.getContext('2d');
  const sc = lk.cos.sc || '#f4f4f4', dark = lum(lk.col) > .55, ink = dark ? '#111317' : '#ffffff', acc = '#ffd23f';
  const num = String((idx % 99) + 1);
  const roundel = (x, y, r) => { g.fillStyle = '#f4f4f4'; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.lineWidth = r * .1; g.strokeStyle = '#111317'; g.stroke();
    g.fillStyle = '#111317'; g.font = `italic 900 ${r * 1.25}px system-ui,Arial Black,sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(num, x, y + r * .06) };
  if (xt === 'taxi' && !hood) {
    for (let i = 0; i < 24; i++) for (let j = 0; j < 2; j++) { g.fillStyle = (i + j) % 2 ? '#111317' : '#f4f4f4'; g.fillRect(i * w / 24, h * .42 + j * h * .08, w / 24, h * .08) }
  }
  if (kind === 'flames') { if (hood) { g.save(); g.translate(w, 0); g.rotate(Math.PI / 2); flames(g, h, w, lk.cos.flame, 1); g.restore() } else { g.save(); flames(g, w, h, lk.cos.flame, 1); g.restore() } }
  else if (kind === 'check') {
    const n = hood ? 8 : 16, s = w / n;
    for (let i = 0; i < n; i++) for (let j = 0; j < (hood ? 8 : 2); j++) { g.fillStyle = (i + j) % 2 ? '#111317' : '#f4f4f4'; g.fillRect(i * s, (hood ? 0 : h * .38) + j * s, s, s) }
  } else if (kind === 'bolt') {
    g.fillStyle = acc; g.strokeStyle = '#111317'; g.lineWidth = 10; g.beginPath();
    if (hood) { g.moveTo(w * .55, 0); g.lineTo(w * .3, h * .55); g.lineTo(w * .5, h * .5); g.lineTo(w * .4, h); g.lineTo(w * .72, h * .38); g.lineTo(w * .52, h * .42); g.lineTo(w * .7, 0) }
    else { g.moveTo(0, h * .45); g.lineTo(w * .45, h * .3); g.lineTo(w * .42, h * .5); g.lineTo(w, h * .35); g.lineTo(w * .5, h * .72); g.lineTo(w * .53, h * .55); g.lineTo(0, h * .62) }
    g.closePath(); g.stroke(); g.fill();
  } else if (kind === 'num') {
    if (hood) roundel(w / 2, h / 2, Math.min(w, h) * .36); else roundel(w * .5, h * .5, h * .42);
  } else if (!hood && (decalTex.meta || {}).tier < .03) {
    // hand-painted number on the junker
    g.fillStyle = '#f4f4f4'; g.globalAlpha = .9; g.font = `900 ${h * .7}px 'Comic Sans MS',system-ui,sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.save(); g.translate(w * .72, h * .52); g.rotate(-.12); g.fillText(num, 0, 0); g.restore();
  } else if (!hood && xt !== 'taxi') {
    // default arcade-racer livery: two speed slashes, a sponsor and a small number
    g.fillStyle = sc; g.globalAlpha = .9;
    for (let s = 0; s < 2; s++) { g.beginPath(); const x0 = w * (.08 + s * .09); g.moveTo(x0, h); g.lineTo(x0 + w * .05, h); g.lineTo(x0 + w * .2, 0); g.lineTo(x0 + w * .15, 0); g.fill() }
    g.globalAlpha = 1; g.fillStyle = ink; g.font = `italic 900 ${h * .24}px system-ui,Arial Black,sans-serif`; g.textBaseline = 'middle';
    g.fillText(SPONSORS[idx % SPONSORS.length], w * .36, h * .4);
    g.font = `italic 800 ${h * .13}px system-ui,Arial,sans-serif`; g.fillStyle = acc; g.fillText('RACING TEAM', w * .37, h * .66);
    roundel(w * .88, h * .5, h * .3);
  } else if (hood && xt !== 'taxi') {
    g.fillStyle = ink; g.globalAlpha = .85; g.font = `italic 900 ${w * .1}px system-ui,Arial Black,sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.save(); g.translate(w * .5, h * .78); g.rotate(-Math.PI / 2); g.restore();
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  if (hood) { t.repeat.set(1, -1); t.offset.set(0, 1) } else { t.repeat.set(-1, -1); t.offset.set(1, 1) }
  return decalTex.c[k] = t;
}
decalTex.c = {};

// ---------------------------------------------------------------- dressing
const FIN = {'': [.25, .3, 1, .06], metal: [.75, .28, 1, .1], pearl: [.35, .25, 1, .05], matte: [.05, .7, 0, 1], chrome: [1, .05, 1, .02]};
function paintMat(col, fin) {
  const f = FIN[fin] || FIN[''];
  const m = new THREE.MeshPhysicalMaterial({color: new THREE.Color(fin === 'chrome' ? '#e9edf2' : col), metalness: f[0], roughness: f[1], clearcoat: f[2], clearcoatRoughness: f[3]});
  if (fin === 'pearl') { m.iridescence = .7; m.iridescenceIOR = 1.6; m.sheen = .5; m.sheenColor = new THREE.Color('#ffffff') }
  return m;
}
// ---------- per-car accessory profiles: each car wears its own style of intake, armour, rims and spikes ----------
const HOODC = {};
const KIND = {armored: {eng: 'stack', arm: 'heavy', whl: 'bead'}, pickup: {eng: 'stack', arm: 'heavy', whl: 'bead'}, bus: {eng: 'stack', arm: 'heavy', whl: 'bead'}, van: {eng: 'stack', arm: 'scrap', whl: 'lip'},
  sedan: {eng: 'scoop', arm: 'plate', whl: 'lip'}, hatch: {eng: 'scoop', arm: 'plate', whl: 'lip'}, coupe: {eng: 'scoop', arm: 'skirt', whl: 'lip'}, muscle: {eng: 'blower', arm: 'plate', whl: 'lip'},
  super: {eng: 'vent', arm: 'skirt', whl: 'neon'}, hyper: {eng: 'vent', arm: 'skirt', whl: 'neon'}};
const CARP = {'Rustbucket': {eng: 'blower', arm: 'scrap'}, 'Gnat': {eng: 'trumpets', arm: 'scrap'}, 'Scoop': {arm: 'scrap'}, 'Stinger': {acc: '#f4f4f4'}, 'Soccer Mom': {}, 'Cabbie': {arm: 'plate'},
  'Brick': {}, 'Mule': {arm: 'scrap'}, 'Hook': {arm: 'plate'}, 'Bulldog': {eng: 'blower'}, 'Dune Bug': {eng: 'trumpets', arm: 'skirt', whl: 'bead', acc: '#ffffff'}, 'Switchblade': {acc: '#e8e8e8'},
  'Rattler': {}, 'Hearse': {eng: 'trumpets', acc: '#b14bff'}, 'Fang': {acc: '#ffb020'}, 'Whiplash': {acc: '#e3261b', whl: 'lip'}, 'Deuce': {eng: 'none', arm: 'skirt', acc: '#d8b040', whl: 'lip'}, 'Garbage King': {}, 'Blackjack': {acc: '#e3261b'},
  'Hellfire': {eng: 'vent', acc: '#ff8a2a', whl: 'lip'}, 'Voidrunner': {acc: '#2fe0ff'}, 'Comet': {acc: '#2f9bff'}, 'Warhorse': {}, 'Rocket Sled': {eng: 'trumpets', arm: 'skirt', acc: '#ffd23f'}, 'Phantom': {acc: '#ff2fd0'}, 
  // second wave
  'Pipsqueak': {eng: 'trumpets', arm: 'plate', acc: '#ffffff'}, 'Hatchet': {eng: 'scoop', arm: 'plate', acc: '#7dff3a'}, 'Landlord': {eng: 'blower', arm: 'plate'}, 'Carpool': {eng: 'scoop', arm: 'plate'},
  'Goat': {eng: 'trumpets', arm: 'scrap', whl: 'bead'}, 'Nomad': {eng: 'scoop', arm: 'scrap'}, 'Mullet': {arm: 'plate', acc: '#ffd23f'}, 'Boulder': {eng: 'blower', arm: 'scrap', whl: 'bead'},
  'Neon': {eng: 'trumpets', arm: 'skirt', whl: 'neon', acc: '#ff2fd0'}, 'Popup': {eng: 'scoop', arm: 'skirt', acc: '#ffb020'}, 'Boss': {eng: 'blower', arm: 'plate', acc: '#c9a44a'},
  'Zipper': {eng: 'trumpets', arm: 'skirt', acc: '#ff7a1a'}, 'Wedge': {eng: 'scoop', arm: 'skirt', acc: '#ffd23f'}, 'Stallion': {acc: '#ffffff'}, 'Pest Control': {eng: 'blower', arm: 'heavy', acc: '#7dff3a'},
  'Jukebox': {eng: 'trumpets', arm: 'skirt', acc: '#5ec9c0'}, 'Rooster': {eng: 'scoop', arm: 'skirt', acc: '#e3261b'}, 'Juggernaut': {acc: '#ffb020'}, 'Deadlift': {acc: '#ffd23f'}, 'Wrecker': {acc: '#ffb020'},
  'Scalpel': {acc: '#ffd23f'}, 'Guillotine': {acc: '#e3261b'}, 'Stopwatch': {acc: '#ffd23f'}, 'Vault': {acc: '#ffd23f'}};
function profOf(name, meta) { return Object.assign({}, KIND[meta.kind] || KIND.sedan, CARP[name] || {}) }
function dress(src, o) {
  const g = src.clone(true), lk = o.look, cs = lk.cos || {}, u0 = o.up || {}, vis = o.vis || {};
  const up = {engine: u0.engine ?? u0.e ?? 0, tires: u0.tires ?? u0.t ?? 0, armor: u0.armor ?? u0.a ?? 0, exhaust: u0.exhaust ?? u0.x ?? 0, guns: u0.guns ?? u0.g ?? 0, susp: u0.susp ?? u0.s ?? 0};
  const pm = paintMat(lk.col, cs.fin || ''), sc = cs.sc || '#f4f4f4';
  const p2 = pm.clone(); p2.color = new THREE.Color(lk.col).multiplyScalar(cs.fin === 'chrome' ? .7 : .38);
  const stripe = (on) => { if (!on) return pm; const m = paintMat(sc, cs.fin === 'chrome' ? '' : cs.fin || ''); return m };
  const st = +cs.stripe || 0, neon = st === 4;
  const sC = neon ? new THREE.MeshStandardMaterial({color: '#19c7d4', emissive: '#19c7d4', emissiveIntensity: 1.6}) : stripe(st === 1);
  const sT = stripe(st === 2), sS = stripe(st === 3);
  const meta = JSON.parse((g.getObjectByName('car_body') || {userData: {}}).userData.meta || '{}');
  const PF = profOf(o.name, meta);
  const KITS = {plate: {p: '#5f656d', a: '#ffd84a', r: '#b9bdc2'}, heavy: {p: '#3b4047', a: '#f2c230', r: '#1f2226'}, scrap: {p: '#6e4a33', a: '#b5651d', r: '#5a4636'}, skirt: {p: '#14161a', a: PF.acc || '#e8e8e8', r: '#14161a'}};
  const kit = o.kit || KITS[PF.arm] || KITS.plate;
  const kp = new THREE.MeshStandardMaterial({color: kit.p, metalness: .7, roughness: .45}), ka = new THREE.MeshStandardMaterial({color: kit.a, metalness: .1, roughness: .45}), kr = new THREE.MeshStandardMaterial({color: kit.r, metalness: .9, roughness: .3});
  const rimCol = cs.rim === 'neon' ? null : cs.rim || '#a9afb8';
  const rimM = cs.rim === 'neon' ? new THREE.MeshStandardMaterial({color: '#19c7d4', emissive: '#19c7d4', emissiveIntensity: 1.4}) : new THREE.MeshStandardMaterial({color: rimCol, metalness: cs.rim ? .3 : 1, roughness: cs.rim ? .35 : .2});
  const glow = cs.glow;
  const decal = cs.decal || '';
  const replace = {paint: pm, paint2: p2, stripeC: sC, stripeT: sT, stripeS: sS, kitP: kp, kitA: ka, kitR: kr, rim: rimM, livery: st ? (neon ? sC : stripe(true)) : p2};
  g.traverse(m => {
    if (!m.isMesh) return; m.castShadow = true; m.receiveShadow = true; if (m.userData.mn === undefined) { const m0 = Array.isArray(m.material) ? m.material[0] : m.material; m.userData.mn = (m0 && m0.name) || '' }
    const swap = mt => {
      if (!mt) return mt; const n = mt.name;
      const nb = n.split('.')[0];
      if (nb === 'paintT') { const m2 = pm.clone(); m2.map = mt.map || null; if (mt.normalMap) m2.normalMap = mt.normalMap; return m2 }
      if (nb === 'glassX') return glassFor(meta.glass);
      if (replace[n]) return replace[n];
      if (n === 'glass') return glassFor(meta.glass, meta.seen);
      if (n === 'accent' && glow && glow !== 'rainbow') { const a = mt.clone(); a.color.set(glow); a.emissive.set(glow); return a }
      if (n === 'glowU') return new THREE.MeshStandardMaterial({color: '#000', emissive: glow === 'rainbow' ? '#ff3bd0' : glow || '#000', emissiveIntensity: 3, transparent: true, opacity: .9});
      if (n.startsWith('decal')) {
        const where = n.slice(5);
        decalTex.meta = meta; const t = decalTex(decal, where, lk, o.idx || 0, meta.xt);
        return new THREE.MeshStandardMaterial({map: t, transparent: true, roughness: .35, metalness: .1, polygonOffset: true, polygonOffsetFactor: -2, depthWrite: false, side: THREE.DoubleSide});   // two-sided: some bodies come out with the patches facing inward
      }
      return mt;
    };
    m.material = Array.isArray(m.material) ? m.material.map(swap) : swap(m.material);
  });
  // keep lamps and neon saturated instead of blowing out to white
  const EI = {headlight: 1.5, taillight: 1.0, accent: 1.25, led: 1.3, glowfire: 1.15, amber: 1.1, glowcyan: 1.2, glowpurple: 1.2, taxisign: 1.1};
  g.traverse(m => { if (m.isMesh) for (const mt of (Array.isArray(m.material) ? m.material : [m.material])) if (mt && EI[mt.name] && !mt.userData.ei) { mt.emissiveIntensity = EI[mt.name]; mt.userData.ei = 1 } });
  // ---------- upgrades: every level adds its own visible part, each one bigger than the last ----------
  const show = new Set();
  // a roof turret clears the roof: only a rear wing may stay
  const roof = o.lo && o.lo.roof && cs.roof && cs.roof !== 'wing' ? null : {wing: 'opt_wing', bar: 'opt_bar', rack: 'opt_rack', scoop: 'opt_rscoop', jet: 'opt_jet'}[cs.roof]; if (roof) show.add(roof);
  const front = {bull: 'opt_bull', plow: 'opt_plow'}[cs.front]; if (front && meta.xt !== 'plow') show.add(front);
  const e = up.engine || 0, a = up.armor || 0, xl = up.exhaust || 0, tl = up.tires || 0, sl = up.susp || 0;
  const rkl = +vis.rk || 0, mnl = +vis.mn || 0, tbl = +vis.tb || 0, spl = +vis.spk || 0;
  if ((e === 1 || e === 2) && (PF.eng === 'blower' || PF.eng === 'scoop')) show.add('opt_scoop');
  if (a >= 1 && PF.arm !== 'skirt') { show.add('opt_armorL'); show.add('opt_armorR') } /* no window bars: the kit's cage poked through the glass at odd angles */
  if (front === 'opt_bull' && a >= 3) show.delete('opt_bull');
  g.traverse(n => { if (n.name.startsWith('opt_')) n.visible = show.has(n.name) });
  // tires: bigger and wider every level, the body rides up on them
  const TK = 1 + (([1, 1.035, 1.07, 1.1, 1.13][tl] || 1) - 1) * (PF.tk ?? 1), TW = 1 + (([1, 1.2, 1.4, 1.6, 1.8][tl] || 1) - 1) * (PF.tk ?? 1);
  g.traverse(n => { if (n.name.startsWith('wheel_')) { const s0 = n.userData.s0 || (n.userData.s0 = n.scale.clone()); n.scale.set(s0.x * TK, s0.y * TK, s0.z * TW); const p0 = n.userData.p0 || (n.userData.p0 = n.position.clone()); n.position.z = p0.z + Math.sign(p0.z || 1) * ((meta.ww || .25) * (TW - 1) * .5 - [0, .02, .04, .06][sl]) } });
  // a bigger tyre lifts the body twice as far as the hub, so the tyre top never pokes up through the fender
  // suspension lowers the body down over the wheels (a slammed stance) and tucks the wheels in toward the body
  const grow = (meta.wr || .35) * (TK - 1), lift = grow, drop = [0, .035, .065, .095][sl];
  // part builders
  const A = {}; g.traverse(n => { if (n.name.startsWith('A_')) A[n.name] = n.position.clone() });
  const add = (name, at, dx = 0, dy = 0, dz = 0, s = 1, ry = 0, rx = 0) => {
    const p = have('p_' + name + '.json'); if (!p || !at) return 0;
    const c = p.clone(true); c.traverse(m => { if (m.isMesh) { m.castShadow = true; if (m.material && m.material.name === 'armor') m.material = kp } });
    c.position.set(at.x + dx, at.y + dy, at.z + dz); c.scale.setScalar(s); c.rotation.set(rx, ry, 0, 'YXZ'); g.add(c); return 1;
  };
  const mesh = (geo, mat, x, y, z, rx = 0, ry = 0, rz = 0, par = g) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.rotation.set(rx, ry, rz); m.castShadow = true; par.add(m); return m };
  const cylX = (r, len, mat, x, y, z, r2) => mesh(new THREE.CylinderGeometry(r2 ?? r, r, len, 18), mat, x, y, z, 0, 0, Math.PI / 2);
  const cylY = (r, len, mat, x, y, z, r2) => mesh(new THREE.CylinderGeometry(r2 ?? r, r, len, 18), mat, x, y, z);
  const boxM = (w, h, d, mat, x, y, z) => mesh(new THREE.BoxGeometry(w, h, d), mat, x, y, z);
  const accM = c => UPM['a' + c] || (UPM['a' + c] = new THREE.MeshStandardMaterial({color: c, roughness: .35, metalness: .1}));
  // which side of a wheel faces out of the car (+1 or -1 along its own axle), so sidewall trim goes on the outside only
  const outF = n => { g.updateMatrixWorld(true); const c0 = g.worldToLocal(n.getWorldPosition(new THREE.Vector3())), c1 = g.worldToLocal(n.localToWorld(new THREE.Vector3(0, 0, 1))); return ((c1.z - c0.z) * (c0.z || 1)) >= 0 ? 1 : -1 };
  const glowM = (c, k = 2.4) => UPM['g' + c + k] || (UPM['g' + c + k] = new THREE.MeshStandardMaterial({color: c, emissive: c, emissiveIntensity: k}));
  const CH = upMat('chrome'), GM = upMat('gun'), BL = upMat('nos'), RD = upMat('coilR'), YL = upMat('coilY'), HZ = upMat('hz');
  let ok = 1;
  const low = P => P && P.y < (meta.gz || 9) - .3;
  const hoodOK = low(A.A_hood), deckFree = low(A.A_deck);
  const roofBusy = !!roof && roof !== 'opt_wing';
  const W = meta.W || .9, L = meta.L || 2.4, yb = meta.yb || .4, wr = meta.wr || .35, ww = meta.ww || .25;
  const R0 = A.A_rear || new THREE.Vector3(-L, yb + .2, 0);
  // where the hood really is: cast down the centre line, back to the windshield and forward to the nose
  // and takes off whatever the car carries up there from the factory (cargo box, rails, taxi sign, light bar), so the turret sits on the roof itself
  if (o.lo && o.lo.roof && A.A_roof) { g.updateMatrixWorld(true); const cut = A.A_roof.y - .08, xr = meta.gx ?? A.A_roof.x, cl = ((meta.fit && meta.fit.cabin_length) || 1.4) / 2 + .45;
    // the painted roof skin: anything above it, over the cabin, is roof gear
    const skin = []; g.traverse(n => { if (!n.isMesh || !/paint|livery/i.test(n.userData.mn || '')) return; for (let p = n; p; p = p.parent) if (!p.visible || (p.name || '').startsWith('opt_')) return; skin.push(n) }); const rc = new THREE.Raycaster(new THREE.Vector3(xr, 20, 0), new THREE.Vector3(0, -1, 0)), hit = rc.intersectObjects(skin, false)[0], top = hit ? hit.point.y : A.A_roof.y;
    g.traverse(n => { if (!n.isMesh || !n.visible) return; for (let p = n; p; p = p.parent) if (p.name.startsWith('opt_') || p.name.startsWith('wheel_') || p.name.startsWith('decal')) return; const b = new THREE.Box3().setFromObject(n); if (b.min.y > cut && b.max.x - b.min.x < L * 1.6) { n.visible = false; return }
      // gear merged into a bigger mesh (light bars, racks, rails, signs): drop just its triangles above the roof skin, over the cabin
      if (/paint|stripe|livery|^glassX|^glass$/i.test(n.userData.mn || '') || b.max.y < top + .05) return;
      const geo = n.geometry.clone(), P = geo.attributes.position, v = new THREE.Vector3(), wy = new Float32Array(P.count), wx = new Float32Array(P.count); for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i).applyMatrix4(n.matrixWorld); wy[i] = v.y; wx[i] = v.x }
      const I = geo.index ? geo.index.array : Array.from({length: P.count}, (_, i) => i), keep = []; for (let t = 0; t < I.length; t += 3) { const a0 = I[t], a1 = I[t + 1], a2 = I[t + 2]; if (Math.min(wy[a0], wy[a1], wy[a2]) > top + .02 && Math.abs((wx[a0] + wx[a1] + wx[a2]) / 3 - xr) < cl) continue; keep.push(a0, a1, a2) }
      if (keep.length < I.length) { geo.setIndex(keep); n.geometry = geo } }) }
  const bodyMs = []; g.updateMatrixWorld(true);
  g.traverse(n => { if (!n.isMesh || !n.visible) return; for (let p = n; p; p = p.parent) if (p.name.startsWith('opt_') || p.name.startsWith('wheel_')) return; bodyMs.push(n) });
  const RC = new THREE.Raycaster(), DN = new THREE.Vector3(0, -1, 0), RO = new THREE.Vector3();
  const topAt = (x, z = 0) => { RC.set(RO.set(x, 12, z), DN); const h = RC.intersectObjects(bodyMs, false)[0]; if (!h) return null; const m = Array.isArray(h.object.material) ? h.object.material[h.face.materialIndex] : h.object.material; return {y: h.point.y, glass: /glass/i.test((m && m.name) || '')} };
  const topY = (x, z = 0, d = yb + .3) => { const t = topAt(x, z); return t ? t.y : d };
  let HS = HOODC[o.name];
  if (HS === undefined) { HS = null;
    if (hoodOK) { const h0 = topAt(A.A_hood.x) || topAt(A.A_hood.x, .15);
      if (h0) { let xw = A.A_hood.x, xf = A.A_hood.x;
        for (let x = A.A_hood.x; x > A.A_hood.x - 1.6; x -= .04) { const t = topAt(x) ; if (!t || t.glass || t.y > h0.y + .12) break; xw = x }
        for (let x = A.A_hood.x; x < L + .1; x += .04) { const t = topAt(x); if (!t || t.y < h0.y - .2) break; xf = x }
        HS = {xw, xf} } }
    HOODC[o.name] = HS }
  const hoodLen = HS ? HS.xf - HS.xw : 0, hoodCx = HS ? HS.xw + hoodLen * .5 : 0;
  const cabR = (meta.gx || 0) - ((meta.fit && meta.fit.cabin_length) || 1.4) / 2, cabF = (meta.gx || 0) + ((meta.fit && meta.fit.cabin_length) || 1.4) / 2;
  const bolt = (x, y, z, s = .022, rx = 0) => mesh(new THREE.CylinderGeometry(s, s, .02, 6), kr, x, y, z, rx, 0, 0);
  // main guns: a pair on the hood corners (or the front bumper on cab-over shapes)
  if (o.gun) {
    const LO = o.lo || null, HM = {gat: 'gun_mg2', mini: 'gun_mini', hmg: 'gun_hmg', shred: 'gun_shred', laser: 'gun_laser', beam: 'gun_beam', rail: 'gun_laser'};
    const hk = LO ? LO.hood || 'gat' : '', proc = hk === 'flame' || hk === 'tesla' || hk === 'acid';
    const gk = LO ? (HM[hk] || 'gun_mg2') : o.gun === 'mg' && (up.guns || 0) >= 2 ? 'gun_mg2' : 'gun_' + o.gun, glv = up.guns || 0;
    const base = hoodOK ? A.A_hood : A.A_front, hx = hoodOK ? base.x - .05 : base.x - .3, hy = hoodOK ? base.y - .04 : base.y + .12;
    for (const sd of [-1, 1]) {
      const at = new THREE.Vector3(hx, hy, sd * W * (hoodOK ? .52 : .62));
      const n0 = g.children.length; let qg = null;
      if (LO && QH[hk]) { const raw = qBuild(QH[hk], LO.fin || 'gun', WCOL[hk]); if (!raw) ok = 0; else { qg = qFit(raw, QHL[hk] * (W > .95 ? 1.12 : 1)); qg.position.set(at.x + .02, at.y - .04, at.z); qHoodExtra(qg, hk, glowM, LO.fin || 'gun'); g.add(qg) } }
      else if (proc) g.add(procGun(hk, at, upMat, glowM, kp)); else ok &= add(gk, at, 0, 0, 0, .62);
      const gun = g.children.length > n0 ? g.children[g.children.length - 1] : null;
      if (gun && !qg && hk === 'rail') { gun.scale.x *= 1.5; const rl = new THREE.Mesh(new THREE.BoxGeometry(.9, .03, .03), glowM('#2fd0ff', 1.6)); rl.position.set(.25, .22, 0); gun.add(rl) }
      if (gun) { if (!proc && !qg) { gun.scale.x *= 1.24; gun.position.y -= .07 } gun.traverse(n => { if (n.isMesh && !proc && !n.userData.keep) { const ms = (Array.isArray(n.material) ? n.material : [n.material]).map(m => { const k = m.clone(); k.color.set('#0a0b0d'); k.metalness = .85; k.roughness = .36; if (k.emissive) k.emissiveIntensity = 0; return k }); n.material = Array.isArray(n.material) ? ms : ms[0] } });
        gun.name = 'sd_gun'; gun.updateMatrixWorld(true); const gb = new THREE.Box3().setFromObject(gun); gun.userData.muz = [gb.max.x, gb.min.y + (gb.max.y - gb.min.y) * .58, (gb.min.z + gb.max.z) / 2]; if (!proc && !qg) gunLayers(gun, glv, sd, o.gun); if (LO && LO.vl && LO.vl.hood) mkDeco(gun, lbox(gun), LO.vl.hood, WCOL[hk], LO.fin || 'gun', glowM); }
    }
  }
  // engine, in the style that suits the car, always clear of the windshield
  //  blower: scoop then a supercharger sized to the hood · scoop: low cowl intakes · trumpets: velocity stacks
  //  stack: tall diesel stacks behind the cab · vent: glowing engine-cover louvres on the rear deck
  const EK = [0, .78, .9, 1, 1.12][e] || 0;
  let scB = null; if (show.has('opt_scoop')) g.traverse(n => { if (n.name !== 'opt_scoop') return; n.updateMatrixWorld(true); let sb = new THREE.Box3().setFromObject(n);
    // slide the stock scoop forward if it sits on the glass, shrink it if the hood is short
    if (HS) { const len = sb.max.x - sb.min.x, room = hoodLen - .16, k = Math.min(1, room / len); if (k < 1) n.scale.multiplyScalar(Math.max(.45, k)); const need = HS.xw + .1 - (sb.getCenter(new THREE.Vector3()).x - len * Math.min(1, k) / 2); if (need > 0) n.position.x += need; n.position.y += topY(n.position.x) - topY(n.position.x - Math.max(0, need)); n.updateMatrixWorld(true); sb = new THREE.Box3().setFromObject(n) }
    scB = sb });
  if (e === 2 && scB && !scB.isEmpty()) { const c = scB.getCenter(new THREE.Vector3()); for (const sz of [-1, 1]) { cylX(.07, .14, CH, scB.max.x + .02, c.y + .02, sz * .13, .08); mesh(new THREE.CircleGeometry(.06, 16), upMat('gun'), scB.max.x + .095, c.y + .02, sz * .13, 0, Math.PI / 2) } }
  if (e && PF.eng === 'blower' && e >= 3) {
    if (HS) { const s = Math.min(e >= 4 ? 1.1 : .9, (hoodLen - .2) / .53), bx = Math.max(HS.xw + .12 + .25 * s, Math.min(hoodCx, HS.xf - .3 * s)), by = topY(bx) - .03; const at = new THREE.Vector3(bx, by, 0);
      ok &= add('blower', at, 0, 0, 0, s);
      if (e >= 4) for (const sx of [-1, 1]) for (const sz of [-1, 1]) { cylY(.045 * s, .22 * s, CH, bx + sx * .1 * s, by + .42 * s, sz * .1 * s); cylY(.035 * s, .02, glowM('#ff8a2a'), bx + sx * .1 * s, by + .535 * s, sz * .1 * s) } }
    else if (deckFree) ok &= add('blower', A.A_deck, .02, -.03, 0, e >= 4 ? 1.1 : .9);
  }
  if (e && PF.eng === 'scoop' && e >= 3 && HS) { const w = Math.min(.62, hoodLen * .55), bx = Math.max(HS.xw + .1 + w / 2, hoodCx - .05), by = topY(bx), hh = e >= 4 ? .13 : .1;
    for (const sz of [-1, 1]) { boxM(w, hh, .2, pm, bx, by + hh / 2 - .01, sz * .14); boxM(.02, hh * .7, .16, upMat('gun'), bx + w / 2 + .001, by + hh / 2, sz * .14);
      if (e >= 4) boxM(.022, .018, .15, glowM('#ff8a2a', 1.6), bx + w / 2 + .004, by + hh / 2, sz * .14) }
    boxM(w * .9, .025, .5, upMat('gun'), bx - .02, by + .005, 0) }
  if (e && PF.eng === 'trumpets' && HS) { const n = e >= 3 ? 4 : e >= 2 ? 3 : 2, sp = Math.min(.15, (hoodLen - .3) / n), bx0 = Math.max(HS.xw + .16, hoodCx - sp * (n - 1) / 2), hh = .1 + e * .035;
    boxM(sp * n + .06, .05, .36, upMat('gun'), bx0 + sp * (n - 1) / 2, topY(bx0 + sp * (n - 1) / 2) + .015, 0);
    for (let k = 0; k < n; k++) for (const sz of [-1, 1]) { const x = bx0 + k * sp, y = topY(x) + .03; cylY(.03, hh, CH, x, y + hh / 2, sz * .1, .05); if (e >= 4) cylY(.036, .012, glowM('#ff8a2a', 1.6), x, y + hh - .02, sz * .1) } }
  if (e && PF.eng === 'stack') { const two = e >= 2, r = .05 + e * .008, top = (meta.gz || 1.6) + .1 + e * .09, by = yb + .15, sx = PF.stx != null ? PF.stx : cabR - .12, zz = PF.stz != null ? PF.stz : W + r + .01;
    for (const sz of two ? [-1, 1] : [1]) { cylY(r, top - by, CH, sx, (top + by) / 2, sz * zz); mesh(new THREE.CylinderGeometry(r * 1.25, r * 1.25, (top - by) * .34, 14, 1, true), upMat('gun'), sx, by + (top - by) * .52, sz * zz);
      const tip = mesh(new THREE.CylinderGeometry(r * 1.02, r * 1.02, .16, 14), CH, sx - .04, top + .03, sz * zz, 0, 0, -.5); tip.castShadow = false;
      boxM(.05, .03, .1, upMat('gun'), sx, by + (top - by) * .3, sz * (zz - r - .02)); boxM(.05, .03, .1, upMat('gun'), sx, by + (top - by) * .72, sz * (zz - r - .02));
      if (e >= 3) for (let k = 0; k < 3; k++) mesh(new THREE.TorusGeometry(r * 1.3, .012, 6, 16), CH, sx, by + (top - by) * (.4 + k * .12), sz * zz, Math.PI / 2);
      if (e >= 4) cylY(r * .8, .02, glowM('#ff8a2a', 1.8), sx - .07, top + .1, sz * zz) } }
  if (e && PF.eng === 'vent') { const w = .34 + e * .05, vx = Math.max(PF.vx != null ? PF.vx : cabR - .45, -L * .5 + w / 2 + .3), n = 2 + e, col = PF.acc || '#19c7d4', dk = topAt(vx, 0);
    // no rear deck under it (wing, open bed or a gap in the model): leave the vent off rather than float it
    if (dk && dk.y > yb + .25) { const vy = dk.y; boxM(w + .1, .04, .62, upMat('gun'), vx, vy + .012, 0);
    for (let k = 0; k < n; k++) { const x = vx - w / 2 + (k + .5) * w / n; const sl = boxM(.035, .05, .54, upMat('gun'), x, vy + .05, 0); sl.rotation.z = .5; if (e >= 3 || k % 2 === 0) boxM(.012, .012, .5, glowM(col, e >= 4 ? 2 : 1.3), x - .02, vy + .034, 0) }
    if (e >= 3) for (const sz of [-1, 1]) { cylX(.07, .24, CH, vx - w / 2 - .16, vy + .09, sz * .2, .05); mesh(new THREE.CircleGeometry(.045, 14), upMat('gun'), vx - w / 2 - .281, vy + .09, sz * .2, 0, -Math.PI / 2) } } }
  // exhaust: 1 chrome tail tips, 2 side pipes, 3 afterburner tips with glowing rings and heat shields
  if (xl >= 1) for (const sz of [-1, 1]) {
    const r = xl >= 3 ? .085 : .06; cylX(r, .2, CH, R0.x + .02, yb + .12, sz * W * .45, r * .9);
    if (xl >= 3) { mesh(new THREE.TorusGeometry(r * .8, .018, 8, 20), CH, R0.x - .085, yb + .12, sz * W * .45, 0, Math.PI / 2) }
  }
  // armour extras by style
  if (a && PF.arm === 'heavy') {
    // thicker, taller side slabs with a hazard edge and bolt rows, plus fender plates over every wheel
    for (const nm of ['opt_armorL', 'opt_armorR']) g.traverse(n => { if (n.name !== nm) return; n.updateMatrixWorld(true); const b = new THREE.Box3().setFromObject(n), c = b.getCenter(new THREE.Vector3()), sd = c.z < 0 ? -1 : 1, hh = (b.max.y - b.min.y), ll = b.max.x - b.min.x;
      const th = .05 + a * .02; boxM(ll * 1.06, hh * 1.18, th, kp, c.x, c.y + hh * .04, sd * (Math.abs(c.z) + th / 2 + .02)); boxM(ll * 1.06, .045, th + .012, HZ, c.x, c.y + hh * .63, sd * (Math.abs(c.z) + th / 2 + .02));
      for (let k = 0; k < 6; k++) for (const v of [-.42, .42]) bolt(c.x - ll * .46 + k * ll * .184, c.y + hh * v, sd * (Math.abs(c.z) + th + .025), .028, Math.PI / 2);
      if (a >= 2) for (const v of [-.3, .3]) boxM(.07, hh * 1.3, th + .03, upMat('gun'), c.x + ll * v, c.y + hh * .04, sd * (Math.abs(c.z) + th / 2 + .03)) });
    if (a >= 2) g.traverse(n => { if (!n.name.startsWith('wheel_') || n.userData.fend) return; n.userData.fend = 1; const sd = n.position.z < 0 ? -1 : 1, R = wr * TK, fw = R * 1.5, zc = sd * (W + .05);
      const y = Math.max(n.position.y + R * .9, yb + .25); boxM(fw, .06, .1 + ww * .2, kp, n.position.x, y + .12, zc); for (const fx of [-1, 1]) { const m = boxM(fw * .42, .06, .1 + ww * .2, kp, n.position.x + fx * fw * .62, y + .02, zc); m.rotation.z = -fx * .6 } for (const fx of [-.4, 0, .4]) bolt(n.position.x + fx * fw, y + .155, zc, .024) });
    // no front ram slab: it stuck out past the bumper like a row of teeth
  }
  if (a && PF.arm === 'scrap') {
    // mismatched junkyard panels: an off-colour patch plate and a welded strap on each side
    for (const nm of ['opt_armorL', 'opt_armorR']) g.traverse(n => { if (n.name !== nm) return; n.updateMatrixWorld(true); const b = new THREE.Box3().setFromObject(n), c = b.getCenter(new THREE.Vector3()), sd = c.z < 0 ? -1 : 1, hh = b.max.y - b.min.y, ll = b.max.x - b.min.x;
      const p = boxM(ll * .34, hh * .8, .03, lmat('patch'), c.x + ll * .22 * sd, c.y + hh * .1, sd * (Math.abs(c.z) + .05)); p.rotation.z = .07 * sd; if (a >= 2) { const q = boxM(ll * .2, hh * .5, .03, lmat('patch2'), c.x - ll * .3 * sd, c.y - hh * .1, sd * (Math.abs(c.z) + .055)); q.rotation.z = -.1 } if (a >= 3) boxM(ll * 1.02, .05, .02, lmat('patch2'), c.x, c.y - hh * .35, sd * (Math.abs(c.z) + .07)) }) }
  if (a && PF.arm === 'skirt') {
    // low carbon sill blades with an accent line; splitter and canards instead of bull bars
    // sill blades run only between the wheel arches, so nothing passes through a tyre; no splitter or canards
    const col = glowM(PF.acc || '#19c7d4', .9), wx = []; g.traverse(n => { if (n.name.startsWith('wheel_')) wx.push(n.position.x) });
    const R = wr * TK * 1.15, x0 = (wx.length ? Math.min(...wx) : -L * .5) + R, x1 = (wx.length ? Math.max(...wx) : L * .5) - R, sl = x1 - x0;
    if (sl > .3) for (const sd of [-1, 1]) { boxM(sl, .07 + a * .012, .06, kp, (x0 + x1) / 2, yb + .05, sd * (W + .02)) }
  }
  // armour 4: armoured roof plate with glowing seams
  if (a >= 4 && !(o.lo && o.lo.roof)) { const rz = (meta.gz || 1.4) + .02, rw = (meta.roofw || .6); boxM(.9, .04, rw * 1.5, GM, meta.gx || 0, rz, 0); for (const sz of [-1, 1]) boxM(.9, .02, .025, glowM('#19c7d4'), meta.gx || 0, rz + .025, sz * rw * .7) }
  // suspension: coilovers inside each wheel, red then yellow then glowing cyan
  if (sl >= 1) g.traverse(n => { if (!n.name.startsWith('wheel_') || n.userData.coil) return; n.userData.coil = 1;
    const side = n.position.z < 0 ? -1 : 1, mat = sl >= 3 ? accM('#19c7d4') : sl >= 2 ? YL : RD;
    // coilover tucked just inside the tire, under the fender, never outside the body
    const zo = n.position.z - side * (ww * TW * .5 + .06), h = wr * TK * .95 - drop * .5, cm = mat;
    cylY(.022, h, CH, n.position.x, n.position.y + h / 2, zo);
    for (let k = 0; k < 6; k++) mesh(new THREE.TorusGeometry(.05, .014, 6, 14), cm, n.position.x, n.position.y + h * (.28 + k * .1), zo, Math.PI / 2, 0, 0);
    cylY(.045, .05, GM, n.position.x, n.position.y + h, zo) });
  // tires 3+: a rim finish that suits the car. beadlock rings on trucks, chrome lip and redline on road cars, one thin light ring on the hypercars
  if (tl >= 3) g.traverse(n => { if (!n.name.startsWith('wheel_')) return; const s0 = n.userData.s0 || n.scale;
    for (const f of [outF(n)]) { const zf = f * ww * .5 / s0.z;
      if (PF.whl === 'neon') { const t = mesh(new THREE.TorusGeometry(wr * .6 / s0.x, .014 / s0.x, 8, 32), glowM(PF.acc || '#19c7d4', tl >= 4 ? 1.5 : 1), 0, 0, zf, 0, 0, 0, n); t.castShadow = false }
      else if (PF.whl === 'bead') { const t = mesh(new THREE.TorusGeometry(wr * .62 / s0.x, .028 / s0.x, 8, 28), upMat('gun'), 0, 0, zf, 0, 0, 0, n); t.castShadow = false; const nb = tl >= 4 ? 12 : 8; for (let k = 0; k < nb; k++) { const an = k / nb * 6.283; const bm = mesh(new THREE.CylinderGeometry(.022 / s0.x, .022 / s0.x, .03 / s0.z, 6), CH, Math.cos(an) * wr * .62 / s0.x, Math.sin(an) * wr * .62 / s0.x, zf + f * .012 / s0.z, Math.PI / 2, 0, 0, n); bm.castShadow = false } }
      else { const t = mesh(new THREE.TorusGeometry(wr * .58 / s0.x, .016 / s0.x, 8, 30), CH, 0, 0, zf, 0, 0, 0, n); t.castShadow = false; if (tl >= 4) { const r2 = mesh(new THREE.TorusGeometry(wr * .8 / s0.x, .009 / s0.x, 6, 36), RD, 0, 0, zf * .96, 0, 0, 0, n); r2.castShadow = false } } } });
  // rockets: 1 one pod a side, 2 bigger pods, 3 double-stacked pods with glowing warheads
  if (rkl && !o.lo) { const s = rkl >= 2 ? .66 : .5; for (const sd of [-1, 1]) { ok &= add('rockets', A.A_roof, roofBusy ? -.3 : 0, -.02, sd * (meta.roofw || .6) * .5, s);
    if (rkl >= 3) { ok &= add('rockets', A.A_roof, roofBusy ? -.3 : 0, .17, sd * (meta.roofw || .6) * .5, s); boxM(.06, .06, .06, glowM('#ff3b2f'), (A.A_roof.x + (roofBusy ? -.3 : 0)) + .32, A.A_roof.y + .3, sd * (meta.roofw || .6) * .5) } } }
  // nitro: no bottles on show. The tail pipes get a blue-hot ring that grows with the level
  if (tbl) for (const sz of [-1, 1]) { const r = .05 + tbl * .008; cylX(r, .12, CH, R0.x + .0, yb + .12, sz * W * .45, r * .9); mesh(new THREE.TorusGeometry(r * .85, .014, 8, 20), glowM('#2f9bff', 1.2 + tbl * .3), R0.x - .065, yb + .12, sz * W * .45, 0, Math.PI / 2) }
  // mines: 1 small dispenser, 2 bigger, 3 twin dispensers, 4 twin with hazard beacon
  if (mnl && !o.lo) { const s = mnl >= 2 ? .72 : .58; if (mnl >= 3) for (const sz of [-1, 1]) ok &= add('mines', R0, -.02, -.12, sz * W * .4, s, Math.PI / 2, 0); else ok &= add('mines', R0, -.02, -.12, 0, s, Math.PI / 2, 0);
    if (mnl >= 4) { cylY(.05, .08, HZ, R0.x - .05, yb + .55, 0); cylY(.04, .05, glowM('#ffb020'), R0.x - .05, yb + .62, 0) } }
  // no bumper spikes: they read as random teeth sticking out of the front
  // ---- loadout mounts: roof turret, rear weapon, bumper ----
  if (o.lo) { const LO = o.lo, G2 = upMat('gun'), dark = upMat('gun'), F0 = LO.fin || 'gun', dkF = finMat(F0, 'dark'), ltF = finMat(F0, 'light');
    const addIn = (par, name, x, y, z, s2, ry = 0, rx = 0) => { const p = have('p_' + name + '.json'); if (!p) { ok = 0; return null } const c = p.clone(true); c.traverse(m => { if (m.isMesh) { m.castShadow = true; if (m.material && m.material.name === 'armor') m.material = kp } }); c.position.set(x, y, z); c.scale.setScalar(s2); c.rotation.set(rx, ry, 0, 'YXZ'); par.add(c); return c };
    const pm2 = (par, geo, mat, x, y, z, rx = 0, ry = 0, rz = 0) => mesh(geo, mat, x, y, z, rx, ry, rz, par);
    if (LO.roof && A.A_roof) { const roofW = Math.min(.7, (meta.roofw || .6) * 1.05), R = A.A_roof, cx = meta.gx ?? R.x, ya = topY(R.x, 0, R.y), yc = topY(cx, 0, R.y), onCab = yc > ya + .15, rx = (onCab ? cx : R.x) + (roofBusy && !onCab ? -.3 : 0), ry = topY(rx, 0, R.y) - .01, t = new THREE.Group(); t.name = 'sd_turret'; t.position.set(rx, ry, 0); g.add(t);
      const fin = LO.fin || 'gun', k = LO.roof, acc = WCOL[k], dk = finMat(fin, 'dark'), lt = finMat(fin, 'light'), ac = finMat(fin, 'acc', acc), TQ = {tgun: 'Turret_Gun', lturret: 'Turret_GunDouble', flak: 'Turret_Cannon', mortar: 'Turret_Cannon'}[k];
      const raw = qBuild([TQ || 'Turret_Gun'], fin, acc); if (!raw) ok = 0; else {
        raw.traverse(n => { if (n.name && /_Top$/.test(n.name)) { if (!TQ) n.visible = false; else if (k === 'mortar') n.rotation.x -= .6 } });
        const tw = qFit(raw, roofW * .95); tw.rotation.y = QTY; t.add(tw); tw.updateMatrixWorld(true); const vb = new THREE.Box3(); tw.traverse(n => { if (!n.isMesh) return; for (let p = n; p && p !== t; p = p.parent) if (!p.visible) return; vb.expandByObject(n) }); const hb = (vb.isEmpty() ? .1 : vb.max.y) * (TQ ? .45 : 1);
        const tube = (len, x, y, z, pitch) => { const q2 = qBuild(['Body_Grenade_1', 'Barrel_Grenade_1'], fin, acc); if (!q2) { ok = 0; return } const w2 = qFit(q2, len); w2.position.set(x, y, z); w2.rotation.z = pitch; t.add(w2) };
        if (k === 'rkpod') { for (const z of [-.13, .13]) tube(.55, -.02, hb - .02, z, .22) }
        else if (k === 'swarm') { for (const z of [-.15, -.05, .05, .15]) tube(.42, -.02, hb - .02 + (Math.abs(z) < .1 ? .1 : 0), z, .3) }
        else if (k === 'fworks') { pm2(t, new THREE.BoxGeometry(.44, .2, .4), dk, 0, hb + .08, 0); pm2(t, new THREE.BoxGeometry(.46, .03, .42), lt, 0, hb + .19, 0); const cs = ['#ff3a6a', '#3aff8a', '#3a9aff', '#ffd23f', '#ff6aff', '#ffffff']; for (let i = 0; i < 6; i++) { const x = (i % 3 - 1) * .13, z = (i < 3 ? -1 : 1) * .1; pm2(t, new THREE.CylinderGeometry(.045, .045, .24, 10), lt, x + .04, hb + .3, z, 0, 0, -.35); pm2(t, new THREE.SphereGeometry(.043, 10, 8), glowM(cs[i], 1.2), x + .08, hb + .41, z) } }
        else if (k === 'tcoil') { pm2(t, new THREE.CylinderGeometry(.05, .08, .55, 10), lt, 0, hb + .27, 0); for (let i = 0; i < 4; i++) pm2(t, new THREE.TorusGeometry(.13 - i * .016, .024, 8, 20), new THREE.MeshStandardMaterial({color: '#b87333', metalness: .9, roughness: .28}), 0, hb + .14 + i * .09, 0, Math.PI / 2); pm2(t, new THREE.SphereGeometry(.1, 14, 10), glowM('#9fe8ff', 1.8), 0, hb + .6, 0) } }  if (LO.vl && LO.vl.roof) { const tb = lbox(t), L2 = tb.max.x - tb.min.x, H2 = tb.max.y - tb.min.y, cz2 = (tb.min.z + tb.max.z) / 2, hz = (tb.max.z - tb.min.z) * .26; tb.min.y += H2 * .5; tb.min.x += L2 * .2; tb.max.x -= L2 * .02; tb.min.z = cz2 - hz; tb.max.z = cz2 + hz; mkDeco(t, tb, LO.vl.roof, acc, fin, glowM) } }
    if (LO.rear) { const k = LO.rear, rx = R0.x - .02, ry = Math.max(yb + .16, R0.y - .08);
      if (k === 'mines') ok &= add('mines', R0, -.02, -.12, 0, .62, Math.PI / 2, 0);
      else if (k === 'rgun') { const q2 = qBuild(['Body_SMG_1', 'Barrel_Single'], F0, WCOL.rgun); if (!q2) ok = 0; else { const w2 = qFit(q2, .6); w2.rotation.y = Math.PI; w2.position.set(rx + .12, ry + .02, 0); g.add(w2); if (LO.vl && LO.vl.rear) mkDeco(w2, lbox(w2), LO.vl.rear, WCOL.rgun, F0, glowM) } }
      else if (k === 'rmsl') { for (const z of [-W * .3, W * .3]) { const q2 = qBuild(['Body_Grenade_1', 'Barrel_Grenade_1'], F0, WCOL.rmsl); if (!q2) { ok = 0; break } const w2 = qFit(q2, .5); w2.rotation.y = Math.PI; w2.position.set(rx + .15, ry, z); if (LO.vl && LO.vl.rear) mkDeco(w2, lbox(w2), LO.vl.rear, WCOL.rmsl, F0, glowM); g.add(w2) } }
      else if (k === 'oil') { mesh(new THREE.CylinderGeometry(.16, .16, .62, 16), dkF, rx - .05, ry + .08, 0, Math.PI / 2); mesh(new THREE.CylinderGeometry(.04, .05, .14, 10), ltF, rx - .18, ry, 0, 0, 0, Math.PI / 2); boxM(.03, .3, .66, HZ, rx + .04, ry + .08, 0) }
      else if (k === 'smoke') { for (const z of [-.22, 0, .22]) { mesh(new THREE.CylinderGeometry(.08, .08, .34, 12), ltF, rx - .02, ry + .14, z); mesh(new THREE.CylinderGeometry(.06, .06, .04, 12), dkF, rx - .02, ry + .33, z) } }
      else if (k === 'napalm') { mesh(new THREE.CylinderGeometry(.15, .15, .5, 16), accM('#b81e12'), rx - .02, ry + .1, 0, Math.PI / 2); for (const z of [-.12, .12]) mesh(new THREE.CylinderGeometry(.035, .05, .16, 10), ltF, rx - .16, ry - .02, z, 0, 0, Math.PI / 2); boxM(.02, .04, .52, HZ, rx + .14, ry + .26, 0) }
      else if (k === 'strip') { boxM(.24, .2, .7, dkF, rx - .02, ry + .1, 0); boxM(.25, .05, .72, HZ, rx - .02, ry + .23, 0); for (let i = -3; i <= 3; i++) mesh(new THREE.ConeGeometry(.03, .08, 4), ltF, rx - .16, ry + .02, i * .09, 0, 0, Math.PI / 2) }
      else if (k === 'junk') { boxM(.32, .22, .6, dkF, rx - .02, ry + .12, 0); for (const z of [-.15, .05, .2]) mesh(new THREE.SphereGeometry(.09, 10, 8), bagMat2, rx - .02, ry + .27, z) } }
    const nB0 = g.children.length;
    if (LO.bump) { const F = A.A_front || new THREE.Vector3(L * .5, yb + .2, 0), k = LO.bump, fx = F.x + .06, fy = Math.max(yb + .12, F.y - .1);
      if (k === 'plow') { const w = W * 1.95, py = Math.max(yb * .7, .28) + .2, pl = boxM(.07, .52, w, ltF, fx + .2, py, 0); pl.rotation.z = -.4; for (let i = -3; i <= 3; i++) { const st = boxM(.075, .5, .1, HZ, fx + .2, py, i * w / 7); st.rotation.z = -.4; st.rotation.x = .5 } for (const z of [-w * .3, w * .3]) boxM(.3, .07, .07, dkF, fx + .02, py, z) }
      else if (k === 'saws') { for (const sd of [-1, 1]) { const sp = new THREE.Group(); sp.name = 'sd_spin'; sp.position.set(fx + .2, fy + .1, sd * W * .3); sp.scale.setScalar(.85); g.add(sp); const blade = new THREE.Mesh(sawGeo, CH); blade.castShadow = true; sp.add(blade); const hub = new THREE.Mesh(new THREE.CylinderGeometry(.06, .06, .06, 10).rotateX(Math.PI / 2), HZ); sp.add(hub); boxM(.24, .05, .05, dkF, fx + .06, fy + .1, sd * W * .3) } }
      else if (k === 'prongs') { for (const sd of [-1, 1]) { mesh(new THREE.CylinderGeometry(.03, .03, .42, 10), ltF, fx + .18, fy, sd * W * .4, 0, 0, Math.PI / 2); mesh(new THREE.SphereGeometry(.06, 12, 10), glowM('#7fd8ff', 2), fx + .4, fy, sd * W * .4); mesh(new THREE.CylinderGeometry(.06, .06, .08, 12), accM('#e3b23c'), fx, fy, sd * W * .4, 0, 0, Math.PI / 2) } }
      else if (k === 'flamer') { for (const sd of [-1, 1]) { mesh(new THREE.CylinderGeometry(.05, .07, .3, 12), ltF, fx + .12, fy, sd * W * .45, 0, 0, Math.PI / 2); mesh(new THREE.TorusGeometry(.055, .015, 6, 14), accM('#ff7a1a'), fx + .27, fy, sd * W * .45, 0, Math.PI / 2, 0) } mesh(new THREE.CylinderGeometry(.1, .1, W * 1.2, 14), accM('#b81e12'), fx, fy + .02, 0, Math.PI / 2) }
      else if (k === 'magnet') { const mg = mesh(new THREE.TorusGeometry(.26, .08, 10, 24, Math.PI), accM('#d8261b'), fx + .1, fy + .02, 0, 0, Math.PI / 2, 0); mg.rotation.set(0, Math.PI / 2, Math.PI / 2); for (const sd of [-1, 1]) mesh(new THREE.BoxGeometry(.16, .17, .17), ltF, fx + .06, fy + .02, sd * .26) } }
    if (LO.bump && LO.vl && LO.vl.bump && g.children.length > nB0) { const bb = new THREE.Box3(); for (let i = nB0; i < g.children.length; i++) { const c2 = g.children[i]; if (c2.name === 'sd_spin') continue; c2.updateMatrixWorld(true); bb.expandByObject(c2) } g.updateMatrixWorld(true); bb.applyMatrix4(g.matrixWorld.clone().invert()); mkDeco(g, bb, LO.vl.bump, WCOL[LO.bump] || '#ff8a2a', F0, glowM, 1) }
  }
  // the body rides up on bigger tires and lifted suspension
  if (lift || drop) for (const ch of g.children) ch.position.y += lift + (ch.name.startsWith('wheel_') ? 0 : grow - drop);
  // fender flares: once the tyres grow, a body-coloured arch hugs each one so the wider tread is covered
  const flM = pm.clone(); flM.side = THREE.DoubleSide; const flT = new THREE.MeshStandardMaterial({color: '#1d1f22', roughness: .85, metalness: .1, side: THREE.DoubleSide});
  const WH = []; g.traverse(n => { if (n.name.startsWith('wheel_')) WH.push(n) });
  // widened arches: where the bigger tyre sticks out past the body, a paint-coloured fender shell covers the top of the tread
  if (tl >= 1 || sl >= 1) WH.forEach(n => { if (n.userData.flare) return; n.userData.flare = 1; g.updateMatrixWorld(true); const P = g.worldToLocal(n.getWorldPosition(new THREE.Vector3())), sd = P.z < 0 ? -1 : 1;
    const trk = PF.whl === 'bead', R = wr * TK + (trk ? .11 : .05), out = Math.abs(P.z) + ww * TW * .5 + .035, inn = Math.min(W - .1, Math.abs(P.z) - ww * TW * .25), wd = out - inn; if (wd < .05) return;
    const fl = mesh(new THREE.CylinderGeometry(R, R, wd, 28, 1, true, Math.PI * (trk ? .6 : .5), Math.PI * (trk ? .8 : 1)), trk ? flT : flM, P.x, P.y, sd * (inn + wd / 2), Math.PI / 2, 0, 0); fl.castShadow = true;
    const a0 = trk ? .1 : 0, lip = mesh(new THREE.TorusGeometry(R, trk ? .03 : .022, 6, 28, Math.PI * (1 - 2 * a0)), trk ? flT : flM, P.x, P.y, sd * out); lip.rotation.set(0, 0, Math.PI * a0) });
  // cooler tyres: 1 white-letter style sidewall band, 2 accent pinstripe, 3+ chunky tread lugs on trucks and off-roaders, slick shoulder ring on road cars
  if (tl >= 1) WH.forEach(n => { if (n.userData.tyre) return; n.userData.tyre = 1; const s0 = n.userData.s0 || n.scale, rr = wr / s0.x;
    for (const f of [outF(n)]) { const zf = f * ww * .5 / s0.z * 1.01;
      const band = mesh(new THREE.TorusGeometry(rr * .84, .018 / s0.x, 6, 36), lmat('tyreband'), 0, 0, zf, 0, 0, 0, n); band.castShadow = false;
      if (tl >= 2) { const pin = mesh(new THREE.TorusGeometry(rr * .93, .007 / s0.x, 4, 40), accM(PF.acc || '#ffd23f'), 0, 0, zf, 0, 0, 0, n); pin.castShadow = false } }
    if (tl >= 3 && PF.whl === 'bead') { const nl = 18; for (let k = 0; k < nl; k++) { const an = k / nl * Math.PI * 2; for (const f of [-1, 1]) { const lug = mesh(new THREE.BoxGeometry(.09 / s0.x, .05 / s0.x, ww * .42 / s0.z), lmat('tyre'), Math.cos(an) * rr * 1.0, Math.sin(an) * rr * 1.0, f * ww * .22 / s0.z, 0, 0, an + f * .25, n); lug.castShadow = false } } }
    // top tyre: a deep directional chevron tread all the way round, and a raised shoulder block on each edge
    if (tl >= 4) { const nl = 28, d = .045 / s0.x; for (let k = 0; k < nl; k++) { const an = (k + .5) / nl * Math.PI * 2, cx = Math.cos(an) * rr * 1.005, cy = Math.sin(an) * rr * 1.005; for (const f of [-1, 1]) { const b2 = mesh(new THREE.BoxGeometry(.055 / s0.x, d, ww * .3 / s0.z), lmat('tyre'), cx, cy, f * ww * .17 / s0.z, 0, 0, an + Math.PI / 2, n); b2.rotation.order = 'ZYX'; b2.rotation.y = f * .55; b2.castShadow = false; if (k % 2) { const sh = mesh(new THREE.BoxGeometry(.07 / s0.x, d * .8, ww * .1 / s0.z), lmat('tyre'), cx, cy, f * ww * .44 / s0.z, 0, 0, an + Math.PI / 2, n); sh.castShadow = false } } } } });
  g.userData.ok = ok; g.userData.meta = meta; g.userData.glow = glow; g.userData.dull = dullOf(g);
  return g;
}

// visible gun damage levels, stacked onto each hood gun: ammo box, shield, cooling fins, barrel shroud, glowing muzzle
const GUNCOL = {mg: '#ffae20', mini: '#ffd24a', hmg: '#ff6a2a', shred: '#ffe58a', laser: '#2fd0ff', beam: '#ff2e4e'};
const LM = {};
function lmat(k) { if (LM[k]) return LM[k]; const d = {ammo: ['#4d5a2c', .2, .7], plate: ['#3a3f46', .8, .4], fin: ['#9aa3ad', .9, .25], shroud: ['#24272c', .7, .35], hz: ['#f2c230', .1, .5], patch: ['#8a8f96', .6, .6], patch2: ['#4a3a2e', .4, .8], tyreband: ['#e8e4da', 0, .7], tyre: ['#1b1c1e', 0, .95]}[k]; return LM[k] = new THREE.MeshStandardMaterial({color: d[0], metalness: d[1], roughness: d[2]}) }
// small extras that tell the hood weapons apart: fuel tank, coils, canister, glowing lenses
// weapon upgrade hardware: Mk II bolts on a muzzle brake, an ammo drum and a sight rail; Mk III adds armour plates with glowing vents and a heat shroud
function lbox(o) { o.updateMatrixWorld(true); const inv = o.matrixWorld.clone().invert(), b = new THREE.Box3(), t = new THREE.Box3(), m4 = new THREE.Matrix4();
 o.traverse(n => { if (!n.isMesh || !n.geometry) return; for (let p = n; p && p !== o; p = p.parent) if (!p.visible) return; if (!n.geometry.boundingBox) n.geometry.computeBoundingBox(); t.copy(n.geometry.boundingBox).applyMatrix4(m4.multiplyMatrices(inv, n.matrixWorld)); b.union(t) }); return b }
function mkDeco(par, b, lv, acc, fin, glowM, bump) { if (!lv || b.isEmpty()) return; const dk = finMat(fin, 'dark'), lt = finMat(fin, 'light'), L = b.max.x - b.min.x, H = b.max.y - b.min.y, Wd = b.max.z - b.min.z, cz = (b.min.z + b.max.z) / 2, cy = b.min.y + H * .55, gl = glowM(acc || '#ff8a2a', 1.8);
 const add = (geo, mat, x, y, z, rx = 0, ry = 0, rz = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.rotation.set(rx, ry, rz); m.castShadow = true; par.add(m); return m };
 if (bump) { const n = Math.max(3, Math.round(Wd / .16)); for (let i = 0; i < n; i++) add(new THREE.ConeGeometry(.04, .16, 5), lt, b.max.x + .05, b.min.y + H * (lv > 1 ? .7 : .5), b.min.z + Wd * (i + .5) / n, 0, 0, -Math.PI / 2);
  if (lv > 1) { for (let i = 0; i < n; i++) add(new THREE.ConeGeometry(.035, .13, 5), lt, b.max.x + .04, b.min.y + H * .3, b.min.z + Wd * (i + .5) / n, 0, 0, -Math.PI / 2); add(new THREE.BoxGeometry(.03, .03, Wd * .9), gl, b.max.x - .02, b.min.y + H * .5, cz) } return }
 const r = Math.max(.035, Math.min(H, Wd) * .3), o = b.max.z > -b.min.z ? 1 : -1, zo = o > 0 ? b.max.z : b.min.z;
 // Mk II: chunky muzzle brake, a big ammo drum on the outside, a sight rail with a scope
 add(new THREE.CylinderGeometry(r * 1.5, r * 1.5, L * .14, 12), dk, b.max.x + L * .05, cy, cz, 0, 0, Math.PI / 2);
 for (const k of [-1, 1]) add(new THREE.BoxGeometry(L * .03, r * .5, r * 3.6), lt, b.max.x + L * .05 + k * L * .035, cy, cz);
 add(new THREE.CylinderGeometry(H * .52, H * .52, Math.max(.07, Wd * .45), 16), lt, b.min.x + L * .36, b.min.y + H * .45, zo + o * H * .2, Math.PI / 2);
 add(new THREE.CylinderGeometry(H * .2, H * .2, Math.max(.075, Wd * .47), 10), gl, b.min.x + L * .36, b.min.y + H * .45, zo + o * H * .2, Math.PI / 2);
 add(new THREE.BoxGeometry(L * .5, H * .1, Math.max(.04, Wd * .25)), dk, b.min.x + L * .45, b.max.y + H * .05, cz);
 add(new THREE.CylinderGeometry(H * .14, H * .14, L * .3, 10), lt, b.min.x + L * .45, b.max.y + H * .24, cz, 0, 0, Math.PI / 2);
 add(new THREE.CircleGeometry(H * .12, 10), gl, b.min.x + L * .6 + .001, b.max.y + H * .24, cz, 0, Math.PI / 2, 0);
 // Mk III: armour plates down both sides with three glowing vents each, a vented heat shroud and a glowing muzzle ring
 if (lv > 1) { for (const sd of [-1, 1]) { const z = sd > 0 ? b.max.z + .02 : b.min.z - .02; add(new THREE.BoxGeometry(L * .6, H * .9, .035), dk, b.min.x + L * .45, b.min.y + H * .5, z); for (let i = 0; i < 3; i++) add(new THREE.BoxGeometry(L * .09, H * .14, .012), gl, b.min.x + L * (.25 + i * .14), b.min.y + H * .66, z + sd * .022) }
  add(new THREE.CylinderGeometry(r * 1.9, r * 1.9, L * .3, 14, 1, true), dk, b.max.x - L * .16, cy, cz, 0, 0, Math.PI / 2);
  for (let i = 0; i < 3; i++) add(new THREE.TorusGeometry(r * 1.92, r * .14, 6, 16), gl, b.max.x - L * (.26 - i * .09), cy, cz, 0, Math.PI / 2, 0);
  add(new THREE.TorusGeometry(r * 1.55, r * .28, 8, 18), gl, b.max.x + L * .13, cy, cz, 0, Math.PI / 2, 0) } }
function qHoodExtra(w, k, glowM, fin) { const p0 = w.position.clone(); w.position.set(0, 0, 0); w.updateMatrixWorld(true); const b = new THREE.Box3().setFromObject(w); w.position.copy(p0);
  const L = b.max.x - b.min.x, H = b.max.y - b.min.y, fx = b.max.x, add = (geo, mat, x, y, z, rx = 0, ry = 0, rz = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.rotation.set(rx, ry, rz); m.castShadow = true; m.userData.keep = 1; w.add(m); return m };
  const dk = finMat(fin, 'dark'), lt = finMat(fin, 'light');
  if (k === 'flame') { add(new THREE.CylinderGeometry(H * .32, H * .32, L * .5, 16), finMat(fin, 'acc', '#a81c12'), -L * .05, H * .3, -H * .55, 0, 0, Math.PI / 2); add(new THREE.TorusGeometry(H * .2, H * .05, 8, 16), glowM('#ff7a1a', 1.6), fx, H * .55, 0, 0, Math.PI / 2, 0) }
  else if (k === 'tesla') { for (let i = 0; i < 3; i++) add(new THREE.TorusGeometry(H * .32, H * .07, 8, 18), new THREE.MeshStandardMaterial({color: '#b87333', metalness: .9, roughness: .28}), fx - L * (.12 + i * .09), H * .55, 0, 0, Math.PI / 2, 0); add(new THREE.SphereGeometry(H * .2, 14, 10), glowM('#7fd8ff', 2), fx + H * .1, H * .55, 0) }
  else if (k === 'acid') { add(new THREE.CylinderGeometry(H * .26, H * .26, L * .32, 14), glowM('#5fe02a', .9), -L * .12, H * 1.02, 0, 0, 0, Math.PI / 2); for (const x of [-L * .27, L * .03]) add(new THREE.TorusGeometry(H * .27, H * .04, 6, 14), dk, x, H * 1.02, 0, 0, Math.PI / 2, 0) }
  else if (k === 'beam') add(new THREE.SphereGeometry(H * .16, 12, 10), glowM('#c04bff', 2), fx, H * .62, 0);
  else if (k === 'laser') add(new THREE.SphereGeometry(H * .13, 12, 10), glowM('#ff2a4a', 2), fx, H * .6, 0);
  else if (k === 'rail') add(new THREE.BoxGeometry(L * .55, H * .06, H * .06), glowM('#2fd0ff', 1.6), fx - L * .35, H * .78, 0);
  else if (k === 'hmg') add(new THREE.CylinderGeometry(H * .3, H * .3, L * .08, 12), lt, fx - L * .04, H * .5, 0, 0, 0, Math.PI / 2) }
// hood weapons with no ready-made part: built from simple shapes, pointing forward (+x), with a muzzle point
const sawGeo = (() => { const sh = new THREE.Shape(), n = 18, r = .3; for (let i = 0; i <= n * 2; i++) { const a = i / (n * 2) * Math.PI * 2, rr = i % 2 ? r : r * .82; if (i === 0) sh.moveTo(Math.cos(a) * rr, Math.sin(a) * rr); else sh.lineTo(Math.cos(a) * rr, Math.sin(a) * rr) } const g = new THREE.ExtrudeGeometry(sh, {depth: .025, bevelEnabled: false}); g.translate(0, 0, -.0125); return g })();
const bagMat2 = new THREE.MeshStandardMaterial({color: '#2a3a1a', roughness: .8});
function procGun(k, at, upMat, glowM, kp) { const g = new THREE.Group(); g.position.copy(at); g.position.y += .02;
  const m = (geo, mat, x, y, z, rx = 0, ry = 0, rz = 0) => { const o = new THREE.Mesh(geo, mat); o.position.set(x, y, z); o.rotation.set(rx, ry, rz); o.castShadow = true; o.userData.keep = 1; g.add(o); return o };
  const dark = upMat('gun'), ch = upMat('chrome');
  if (k === 'flame') { m(new THREE.CylinderGeometry(.08, .08, .34, 14), new THREE.MeshStandardMaterial({color: '#b81e12', metalness: .3, roughness: .4}), -.08, .09, 0, 0, 0, Math.PI / 2); m(new THREE.CylinderGeometry(.03, .045, .32, 10), ch, .2, .1, 0, 0, 0, Math.PI / 2); m(new THREE.TorusGeometry(.04, .012, 6, 12), new THREE.MeshStandardMaterial({color: '#ff7a1a'}), .36, .1, 0, 0, Math.PI / 2, 0) }
  else if (k === 'tesla') { m(new THREE.BoxGeometry(.3, .1, .16), dark, -.02, .06, 0); for (let i = 0; i < 4; i++) m(new THREE.TorusGeometry(.06, .016, 6, 14), new THREE.MeshStandardMaterial({color: '#b87333', metalness: .8, roughness: .3}), .04 + i * .06, .14, 0, 0, Math.PI / 2, 0); m(new THREE.SphereGeometry(.055, 12, 10), glowM('#7fd8ff', 2), .3, .14, 0) }
  else if (k === 'acid') { m(new THREE.SphereGeometry(.11, 14, 10), new THREE.MeshStandardMaterial({color: '#3f8a1f', metalness: .2, roughness: .3}), -.06, .12, 0); m(new THREE.CylinderGeometry(.03, .04, .3, 10), ch, .16, .1, 0, 0, 0, Math.PI / 2); m(new THREE.SphereGeometry(.035, 10, 8), glowM('#7dff3a', 1.6), .32, .1, 0) }
  g.name = 'sd_gun'; return g }
function gunLayers(gun, lv, sd, gk) {
  if (!lv) return;
  gun.updateMatrixWorld(true); const bb = new THREE.Box3().setFromObject(gun), inv = gun.matrixWorld.clone().invert();
  const lo = bb.min.clone().applyMatrix4(inv), hi = bb.max.clone().applyMatrix4(inv);
  const x0 = Math.min(lo.x, hi.x), x1 = Math.max(lo.x, hi.x), y0 = Math.min(lo.y, hi.y), y1 = Math.max(lo.y, hi.y), z0 = Math.min(lo.z, hi.z), z1 = Math.max(lo.z, hi.z);
  const L = x1 - x0, H = y1 - y0, Wd = z1 - z0, cz = (z0 + z1) / 2, out = sd > 0 ? z1 : z0;
  const box = (w, h, d, x, y, z, m) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); b.castShadow = true; gun.add(b); return b };
  // 1: ammo box on the outer side
  box(L * .16, H * .22, Wd * .22, x0 + L * .32, y0 + H * .55, out + sd * Wd * .1, lmat('ammo'));
  box(L * .165, H * .04, Wd * .225, x0 + L * .32, y0 + H * .67, out + sd * Wd * .1, lmat('hz'));
  // 2: armour shield in front of the gunner box
  if (lv >= 2) { box(L * .03, H * .38, Wd * .75, x0 + L * .6, y0 + H * .62, cz, lmat('plate')); box(L * .035, H * .05, Wd * .76, x0 + L * .6, y0 + H * .82, cz, lmat('hz')) }
  // 3: cooling fins on top
  if (lv >= 3) for (let k = 0; k < 3; k++) box(L * .02, H * .12, Wd * .4, x0 + L * (.3 + k * .06), y1 + H * .04, cz, lmat('fin'));
  // 4: barrel shroud
  if (lv >= 4) { const c = new THREE.Mesh(new THREE.CylinderGeometry(H * .11, H * .12, L * .3, 14), lmat('shroud')); c.rotation.z = Math.PI / 2; c.position.set(x1 - L * .22, y0 + H * .55, cz); c.castShadow = true; gun.add(c) }
  // 5: glowing muzzle ring
  if (lv >= 5) { const col = GUNCOL[gk] || '#ffae20'; const r = new THREE.Mesh(new THREE.TorusGeometry(H * .11, H * .035, 8, 18), new THREE.MeshStandardMaterial({color: col, emissive: col, emissiveIntensity: 2.2})); r.rotation.y = Math.PI / 2; r.position.set(x1 + L * .01, y0 + H * .55, cz); gun.add(r) }
}

const UPM = {};
function upMat(k) { if (UPM[k]) return UPM[k]; const d = {chrome: ['#e8ebef', 1, .18], gun: ['#2a2d33', .8, .4], nos: ['#1f6fe0', .4, .3], coilR: ['#d8261b', .3, .4], coilY: ['#f2c230', .3, .4], hz: ['#f2c230', .1, .5]}[k]; return UPM[k] = new THREE.MeshStandardMaterial({color: d[0], metalness: d[1], roughness: d[2]}) }
const glassC = {};
function glassFor(hex, seen) { hex = hex || '#0a1626'; const k = hex + (seen ? 's' : ''); return glassC[k] || (glassC[k] = new THREE.MeshPhysicalMaterial({color: hex, metalness: .55, roughness: .05, clearcoat: 1,  name: 'glassT'})) }
function glows(m) { return m && m.emissive && m.emissiveIntensity > .2 && (m.emissive.r + m.emissive.g + m.emissive.b) > .15 }
function dullOf(g) { const set = new Set(); g.traverse(n => { if (n.isMesh) for (const m of (Array.isArray(n.material) ? n.material : [n.material])) if (!glows(m)) set.add(m) }); return [...set] }

function keyOf(o) { return [o.name, o.look.col, JSON.stringify(o.look.cos), JSON.stringify(o.up || {}), JSON.stringify(o.vis || {}), o.gun || '', JSON.stringify(o.lo || {}), JSON.stringify(o.kit || {}), o.idx].join('|') }
function carFor(o) {
  const k = keyOf(o); let c = cars[k];
  if (c && c.userData.ok) return c;
  const src = have('car_' + W3.slug(o.name) + '.json'); if (!src) return c || null;
  c = dress(src, o); cars[k] = c;
  const ks = Object.keys(cars); if (ks.length > 40) delete cars[ks[0]];
  return c;
}
W3.ready = o => { if (!boot()) return false; return !!carFor(o) };

// draw the car into a 2D context; o: {name, look, up, vis, gun, kit, idx}, view: {yaw, t, zoom, lift}
W3.draw = (g2, W, H, o, view) => {
  if (W3.lost || !boot()) return false;
  const c = carFor(o); if (!c) return false;
  const dpr = 1;
  if (R.domElement.width !== W || R.domElement.height !== H) { R.setSize(W, H, false); cam.aspect = W / H; cam.updateProjectionMatrix() }
  turn.clear(); turn.add(glowL); turn.add(c);
  const m = c.userData.meta || {L: 2.4};
  glowL.intensity = c.userData.glow ? 3 : 0;
  if (c.userData.glow) glowL.color.set(c.userData.glow === 'rainbow' ? new THREE.Color().setHSL((view.t || 0) * .2 % 1, 1, .55) : c.userData.glow);
  turn.rotation.y = view.yaw || 0;
  // frame by the car's real size: long cars by length, tall trucks by height
  if (!c.userData.ext) { const bb = new THREE.Box3(); c.traverse(n => { if (n.isMesh && n.visible && !n.name.startsWith('opt_glow')) bb.expandByObject(n) }); c.userData.ext = bb.isEmpty() ? null : [Math.max(-bb.min.x, bb.max.x), Math.max(-bb.min.z, bb.max.z), bb.max.y] }
  const ext = c.userData.ext, Lh = Math.max(m.L || 2.4, ext ? ext[0] : 0), Wh = Math.max(m.W || 1, ext ? ext[1] : 0), top = Math.max((m.gz || 1.4) + .25, ext ? ext[2] : 0);
  const reach = Math.hypot(Lh, Wh) * 2 + .3;
  const span = (view.fit ? reach : Math.max(5.6, reach)) * (view.zoom || 1), tn = Math.tan(cam.fov * Math.PI / 360), asp = W / H;
  const pit = view.pit || .34;
  const tall = (top * Math.cos(pit) + reach * .5 * Math.sin(pit)) * 1.25 * (view.zoom || 1);
  const d = Math.max(span / (2 * tn * asp), span * .62 / (2 * tn), tall / (2 * tn));
  const lift = view.lift == null ? top * .36 : Math.max(view.lift, top * .33);
  cam.position.set(0, lift + Math.sin(pit) * d, Math.cos(pit) * d); cam.lookAt(0, lift, 0);
  R.render(scene, cam);
  g2.drawImage(R.domElement, 0, 0, W, H);
  if (view.bloom !== false) bloom(g2, W, H, c, 0, 0);
  return true;
};
const halves = [];
function bloom(g2, W, H, car, x0, y0, k = 1) {
  const dull = car.userData.dull || [];
  for (const m of dull) m.colorWrite = false;
  shadowPlane.visible = false;
  R.render(scene, cam2 || cam);
  for (const m of dull) m.colorWrite = true;
  shadowPlane.visible = true;
  // halve step by step so thin neon lines blur instead of sparkling
  let src = R.domElement, sw = W, shh = H; const lv = [];
  for (let i = 0; i < 4; i++) { const cvn = halves[i] || (halves[i] = cvs(8, 8)); sw = Math.max(4, sw >> 1); shh = Math.max(4, shh >> 1); cvn.width = sw; cvn.height = shh; const gx = cvn.getContext('2d'); gx.imageSmoothingEnabled = true; gx.drawImage(src, 0, 0, sw, shh); src = cvn; lv.push(cvn) }
  g2.save(); g2.globalCompositeOperation = 'lighter'; g2.imageSmoothingEnabled = true; g2.imageSmoothingQuality = 'high';
  g2.globalAlpha = .34 * k; g2.drawImage(lv[1], x0, y0, W, H); g2.globalAlpha = .3 * k; g2.drawImage(lv[2], x0, y0, W, H); g2.globalAlpha = .26 * k; g2.drawImage(lv[3], x0, y0, W, H); g2.restore();
}
let cam2 = null;
W3.snap = (o, W, H, view) => { const c = cvs(W, H); return W3.draw(c.getContext('2d'), W, H, o, view || {yaw: -2.3}) ? c : null };


// Scrap Dome: hand the dressing and loading to the 3D arena game
W3.load = load; W3.dress = dress; W3.have = have; W3.PARTS = PARTS; W3.keyOf = keyOf;
W3.parts = () => Promise.all(PARTS.map(p => load('p_' + p + '.json')));
W3.car = async (name) => load('car_' + W3.slug(name) + '.json');
W3.loaded = 1;
