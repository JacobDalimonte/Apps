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
const PARTS = ['gun_mg', 'gun_mg2', 'gun_hmg', 'gun_mini', 'gun_shred', 'gun_laser', 'gun_beam', 'rockets', 'mines', 'turbo', 'blower', 'hub_spike'];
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
  'Hellfire': {eng: 'vent', acc: '#ff8a2a', whl: 'lip'}, 'Voidrunner': {acc: '#2fe0ff'}, 'Comet': {acc: '#2f9bff'}, 'Warhorse': {}, 'Rocket Sled': {eng: 'trumpets', arm: 'skirt', acc: '#ffd23f'}, 'Phantom': {acc: '#ff2fd0'}};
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
    if (!m.isMesh) return; m.castShadow = true; m.receiveShadow = true;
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
        return new THREE.MeshStandardMaterial({map: t, transparent: true, roughness: .35, metalness: .1, polygonOffset: true, polygonOffsetFactor: -2, depthWrite: false});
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
  const roof = {wing: 'opt_wing', bar: 'opt_bar', rack: 'opt_rack', scoop: 'opt_rscoop', jet: 'opt_jet'}[cs.roof]; if (roof) show.add(roof);
  const front = {bull: 'opt_bull', plow: 'opt_plow'}[cs.front]; if (front && meta.xt !== 'plow') show.add(front);
  const e = up.engine || 0, a = up.armor || 0, xl = up.exhaust || 0, tl = up.tires || 0, sl = up.susp || 0;
  const rkl = +vis.rk || 0, mnl = +vis.mn || 0, tbl = +vis.tb || 0, spl = +vis.spk || 0;
  if ((e === 1 || e === 2) && (PF.eng === 'blower' || PF.eng === 'scoop')) show.add('opt_scoop');
  if (a >= 1 && PF.arm !== 'skirt') { show.add('opt_armorL'); show.add('opt_armorR') } /* no window bars: the kit's cage poked through the glass at odd angles */
  if (front === 'opt_bull' && a >= 3) show.delete('opt_bull');
  g.traverse(n => { if (n.name.startsWith('opt_')) n.visible = show.has(n.name) });
  // tires: bigger and wider every level, the body rides up on them
  const TK = 1 + (([1, 1.07, 1.14, 1.21, 1.28][tl] || 1) - 1) * (PF.tk ?? 1), TW = 1 + (([1, 1.14, 1.26, 1.38, 1.5][tl] || 1) - 1) * (PF.tk ?? 1);
  g.traverse(n => { if (n.name.startsWith('wheel_')) { const s0 = n.userData.s0 || (n.userData.s0 = n.scale.clone()); n.scale.set(s0.x * TK, s0.y * TK, s0.z * TW); const p0 = n.userData.p0 || (n.userData.p0 = n.position.clone()); n.position.z = p0.z + Math.sign(p0.z || 1) * (meta.ww || .25) * (TW - 1) * .5 } });
  // a bigger tyre lifts the body twice as far as the hub, so the tyre top never pokes up through the fender
  const grow = (meta.wr || .35) * (TK - 1), lift = grow + [0, .06, .12, .2][sl];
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
      const n0 = g.children.length; if (proc) g.add(procGun(hk, at, upMat, glowM, kp)); else ok &= add(gk, at, 0, 0, 0, .62);
      const gun = g.children.length > n0 ? g.children[g.children.length - 1] : null;
      if (gun && hk === 'rail') { gun.scale.x *= 1.5; const rl = new THREE.Mesh(new THREE.BoxGeometry(.9, .03, .03), glowM('#2fd0ff', 1.6)); rl.position.set(.25, .22, 0); gun.add(rl) }
      if (gun) { if (!proc) { gun.scale.x *= 1.24; gun.position.y -= .07 } gun.traverse(n => { if (n.isMesh && !proc && !n.userData.keep) { const ms = (Array.isArray(n.material) ? n.material : [n.material]).map(m => { const k = m.clone(); k.color.set('#0a0b0d'); k.metalness = .85; k.roughness = .36; if (k.emissive) k.emissiveIntensity = 0; return k }); n.material = Array.isArray(n.material) ? ms : ms[0] } });
        gun.name = 'sd_gun'; gun.updateMatrixWorld(true); const gb = new THREE.Box3().setFromObject(gun); gun.userData.muz = [gb.max.x, gb.min.y + (gb.max.y - gb.min.y) * .58, (gb.min.z + gb.max.z) / 2]; if (!proc) gunLayers(gun, glv, sd, o.gun); }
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
  if (e && PF.eng === 'vent') { const vx = PF.vx != null ? PF.vx : cabR - .45, w = .34 + e * .05, n = 2 + e, col = PF.acc || '#19c7d4';
    const vy = topY(vx, 0, yb + .5); boxM(w + .1, .04, .62, upMat('gun'), vx, vy + .012, 0);
    for (let k = 0; k < n; k++) { const x = vx - w / 2 + (k + .5) * w / n; const sl = boxM(.035, .05, .54, upMat('gun'), x, vy + .05, 0); sl.rotation.z = .5; if (e >= 3 || k % 2 === 0) boxM(.012, .012, .5, glowM(col, e >= 4 ? 2 : 1.3), x - .02, vy + .034, 0) }
    if (e >= 3) for (const sz of [-1, 1]) { cylX(.07, .24, CH, vx - w / 2 - .16, vy + .09, sz * .2, .05); mesh(new THREE.CircleGeometry(.045, 14), upMat('gun'), vx - w / 2 - .281, vy + .09, sz * .2, 0, -Math.PI / 2) } }
  // exhaust: 1 chrome tail tips, 2 side pipes, 3 afterburner tips with glowing rings and heat shields
  if (xl >= 1) for (const sz of [-1, 1]) {
    const r = xl >= 3 ? .085 : .06; cylX(r, .2, CH, R0.x + .02, yb + .12, sz * W * .45, r * .9);
    if (xl >= 3) { mesh(new THREE.TorusGeometry(r * .8, .018, 8, 20), glowM('#ff6a1a'), R0.x - .085, yb + .12, sz * W * .45, 0, Math.PI / 2) }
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
    if (sl > .3) for (const sd of [-1, 1]) { boxM(sl, .07 + a * .012, .06, kp, (x0 + x1) / 2, yb + .05, sd * (W + .02)); boxM(sl * .96, .012, .012, col, (x0 + x1) / 2, yb + .095 + a * .006, sd * (W + .052)) }
  }
  // armour 4: armoured roof plate with glowing seams
  if (a >= 4) { const rz = (meta.gz || 1.4) + .02, rw = (meta.roofw || .6); boxM(.9, .04, rw * 1.5, GM, meta.gx || 0, rz, 0); for (const sz of [-1, 1]) boxM(.9, .02, .025, glowM('#19c7d4'), meta.gx || 0, rz + .025, sz * rw * .7) }
  // suspension: coilovers inside each wheel, red then yellow then glowing cyan
  if (sl >= 1) g.traverse(n => { if (!n.name.startsWith('wheel_') || n.userData.coil) return; n.userData.coil = 1;
    const side = n.position.z < 0 ? -1 : 1, mat = sl >= 3 ? accM('#19c7d4') : sl >= 2 ? YL : RD;
    // coilover tucked just inside the tire, under the fender, never outside the body
    const zo = n.position.z - side * (ww * TW * .5 + .06), h = wr * TK * .95 + [0, .06, .12, .2][sl], cm = mat;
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
  if (o.lo) { const LO = o.lo, G2 = upMat('gun'), dark = upMat('gun');
    const addIn = (par, name, x, y, z, s2, ry = 0, rx = 0) => { const p = have('p_' + name + '.json'); if (!p) { ok = 0; return null } const c = p.clone(true); c.traverse(m => { if (m.isMesh) { m.castShadow = true; if (m.material && m.material.name === 'armor') m.material = kp } }); c.position.set(x, y, z); c.scale.setScalar(s2); c.rotation.set(rx, ry, 0, 'YXZ'); par.add(c); return c };
    const pm2 = (par, geo, mat, x, y, z, rx = 0, ry = 0, rz = 0) => mesh(geo, mat, x, y, z, rx, ry, rz, par);
    if (LO.roof && A.A_roof) { const R = A.A_roof, cx = meta.gx ?? R.x, ya = topY(R.x, 0, R.y), yc = topY(cx, 0, R.y), onCab = yc > ya + .15, rx = (onCab ? cx : R.x) + (roofBusy && !onCab ? -.3 : 0), ry = topY(rx, 0, R.y) - .01, t = new THREE.Group(); t.name = 'sd_turret'; t.position.set(rx, ry, 0); g.add(t);
      pm2(t, new THREE.CylinderGeometry(.3, .34, .07, 20), G2, 0, .035, 0); pm2(t, new THREE.CylinderGeometry(.18, .22, .12, 16), kp, 0, .12, 0); const k = LO.roof;
      if (k === 'rkpod') addIn(t, 'rockets', -.05, .14, 0, .62);
      else if (k === 'swarm') { addIn(t, 'rockets', -.05, .14, -.16, .48); addIn(t, 'rockets', -.05, .14, .16, .48) }
      else if (k === 'tgun') { addIn(t, 'gun_mg', -.1, .16, 0, .55); pm2(t, new THREE.BoxGeometry(.12, .16, .3), dark, -.12, .22, 0) }
      else if (k === 'lturret') { addIn(t, 'gun_laser', -.1, .16, 0, .55); pm2(t, new THREE.SphereGeometry(.05, 10, 8), glowM('#2fe0ff', 1.6), .3, .26, 0) }
      else if (k === 'mortar') { const tb = pm2(t, new THREE.CylinderGeometry(.11, .13, .55, 16), G2, .05, .36, 0, 0, 0, -.75); pm2(t, new THREE.TorusGeometry(.12, .025, 6, 16), CH, .23, .55, 0, 0, Math.PI / 2, -.75 + Math.PI / 2); pm2(t, new THREE.BoxGeometry(.3, .06, .3), kp, -.05, .17, 0) }
      else if (k === 'fworks') { pm2(t, new THREE.BoxGeometry(.42, .2, .4), kp, 0, .24, 0); const cs = ['#ff3a6a', '#3aff8a', '#3a9aff', '#ffd23f', '#ff6aff', '#ffffff']; for (let i = 0; i < 6; i++) { const x = (i % 3 - 1) * .12, z = (i < 3 ? -1 : 1) * .09; pm2(t, new THREE.CylinderGeometry(.045, .045, .22, 10), accM(cs[i]), x + .03, .4, z, 0, 0, -.35) } }
      else if (k === 'tcoil') { pm2(t, new THREE.CylinderGeometry(.05, .07, .5, 10), CH, 0, .4, 0); for (let i = 0; i < 4; i++) pm2(t, new THREE.TorusGeometry(.12 - i * .015, .02, 6, 18), accM('#b87333'), 0, .26 + i * .08, 0, Math.PI / 2); pm2(t, new THREE.SphereGeometry(.1, 14, 10), glowM('#9fe8ff', 1.8), 0, .7, 0) }
      else if (k === 'flak') { for (const z of [-.08, .08]) pm2(t, new THREE.CylinderGeometry(.05, .06, .62, 12), G2, .18, .28, z, 0, 0, -1.3); pm2(t, new THREE.BoxGeometry(.32, .16, .32), kp, -.04, .22, 0) } }
    if (LO.rear) { const k = LO.rear, rx = R0.x - .02, ry = Math.max(yb + .16, R0.y - .08);
      if (k === 'mines') ok &= add('mines', R0, -.02, -.12, 0, .62, Math.PI / 2, 0);
      else if (k === 'rgun') { const gg = addIn(g, 'gun_mg', rx + .05, ry + .1, 0, .5, Math.PI); }
      else if (k === 'rmsl') { addIn(g, 'rockets', rx + .1, ry + .05, -W * .3, .42, Math.PI); addIn(g, 'rockets', rx + .1, ry + .05, W * .3, .42, Math.PI) }
      else if (k === 'oil') { mesh(new THREE.CylinderGeometry(.16, .16, .62, 16), upMat('gun'), rx - .05, ry + .08, 0, Math.PI / 2); mesh(new THREE.CylinderGeometry(.04, .05, .14, 10), CH, rx - .18, ry, 0, 0, 0, Math.PI / 2); boxM(.03, .3, .66, HZ, rx + .04, ry + .08, 0) }
      else if (k === 'smoke') { for (const z of [-.22, 0, .22]) { mesh(new THREE.CylinderGeometry(.08, .08, .34, 12), accM('#c8ccd2'), rx - .02, ry + .14, z); mesh(new THREE.CylinderGeometry(.06, .06, .04, 12), upMat('gun'), rx - .02, ry + .33, z) } }
      else if (k === 'napalm') { mesh(new THREE.CylinderGeometry(.15, .15, .5, 16), accM('#b81e12'), rx - .02, ry + .1, 0, Math.PI / 2); for (const z of [-.12, .12]) mesh(new THREE.CylinderGeometry(.035, .05, .16, 10), CH, rx - .16, ry - .02, z, 0, 0, Math.PI / 2); boxM(.02, .04, .52, HZ, rx + .14, ry + .26, 0) }
      else if (k === 'strip') { boxM(.24, .2, .7, upMat('gun'), rx - .02, ry + .1, 0); boxM(.25, .05, .72, HZ, rx - .02, ry + .23, 0); for (let i = -3; i <= 3; i++) mesh(new THREE.ConeGeometry(.03, .08, 4), CH, rx - .16, ry + .02, i * .09, 0, 0, Math.PI / 2) }
      else if (k === 'junk') { boxM(.32, .22, .6, accM('#6a5a3a'), rx - .02, ry + .12, 0); for (const z of [-.15, .05, .2]) mesh(new THREE.SphereGeometry(.09, 10, 8), bagMat2, rx - .02, ry + .27, z) } }
    if (LO.bump) { const F = A.A_front || new THREE.Vector3(L * .5, yb + .2, 0), k = LO.bump, fx = F.x + .06, fy = Math.max(yb + .12, F.y - .1);
      if (k === 'plow') { const w = W * 1.95, py = Math.max(yb * .7, .28) + .2, pl = boxM(.07, .52, w, accM('#8a929c'), fx + .2, py, 0); pl.rotation.z = -.4; for (let i = -3; i <= 3; i++) { const st = boxM(.075, .5, .1, HZ, fx + .2, py, i * w / 7); st.rotation.z = -.4; st.rotation.x = .5 } for (const z of [-w * .3, w * .3]) boxM(.3, .07, .07, upMat('gun'), fx + .02, py, z) }
      else if (k === 'saws') { for (const sd of [-1, 1]) { const sp = new THREE.Group(); sp.name = 'sd_spin'; sp.position.set(fx + .2, fy + .1, sd * W * .3); sp.scale.setScalar(.85); g.add(sp); const blade = new THREE.Mesh(sawGeo, CH); blade.castShadow = true; sp.add(blade); const hub = new THREE.Mesh(new THREE.CylinderGeometry(.06, .06, .06, 10).rotateX(Math.PI / 2), HZ); sp.add(hub); boxM(.24, .05, .05, upMat('gun'), fx + .06, fy + .1, sd * W * .3) } }
      else if (k === 'prongs') { for (const sd of [-1, 1]) { mesh(new THREE.CylinderGeometry(.03, .03, .42, 10), CH, fx + .18, fy, sd * W * .4, 0, 0, Math.PI / 2); mesh(new THREE.SphereGeometry(.06, 12, 10), glowM('#7fd8ff', 2), fx + .4, fy, sd * W * .4); mesh(new THREE.CylinderGeometry(.06, .06, .08, 12), accM('#e3b23c'), fx, fy, sd * W * .4, 0, 0, Math.PI / 2) } }
      else if (k === 'flamer') { for (const sd of [-1, 1]) { mesh(new THREE.CylinderGeometry(.05, .07, .3, 12), CH, fx + .12, fy, sd * W * .45, 0, 0, Math.PI / 2); mesh(new THREE.TorusGeometry(.055, .015, 6, 14), accM('#ff7a1a'), fx + .27, fy, sd * W * .45, 0, Math.PI / 2, 0) } mesh(new THREE.CylinderGeometry(.1, .1, W * 1.2, 14), accM('#b81e12'), fx, fy + .02, 0, Math.PI / 2) }
      else if (k === 'magnet') { const mg = mesh(new THREE.TorusGeometry(.26, .08, 10, 24, Math.PI), accM('#d8261b'), fx + .1, fy + .02, 0, 0, Math.PI / 2, 0); mg.rotation.set(0, Math.PI / 2, Math.PI / 2); for (const sd of [-1, 1]) mesh(new THREE.BoxGeometry(.16, .17, .17), CH, fx + .06, fy + .02, sd * .26) } }
  }
  // the body rides up on bigger tires and lifted suspension
  if (lift) for (const ch of g.children) ch.position.y += lift + (ch.name.startsWith('wheel_') ? 0 : grow);
  // fender flares: once the tyres grow, a body-coloured arch hugs each one so the wider tread is covered
  const flM = pm.clone(); flM.side = THREE.DoubleSide; const flT = new THREE.MeshStandardMaterial({color: '#1d1f22', roughness: .85, metalness: .1, side: THREE.DoubleSide});
  const WH = []; g.traverse(n => { if (n.name.startsWith('wheel_')) WH.push(n) });
  // widened arches: where the bigger tyre sticks out past the body, a paint-coloured fender shell covers the top of the tread
  if (tl >= 1) WH.forEach(n => { if (n.userData.flare) return; n.userData.flare = 1; g.updateMatrixWorld(true); const P = g.worldToLocal(n.getWorldPosition(new THREE.Vector3())), sd = P.z < 0 ? -1 : 1;
    const trk = PF.whl === 'bead', R = wr * TK + (trk ? .11 : .05), out = Math.abs(P.z) + ww * TW * .5 + .035, inn = Math.min(W - .1, Math.abs(P.z) - ww * TW * .25), wd = out - inn; if (wd < .05) return;
    const fl = mesh(new THREE.CylinderGeometry(R, R, wd, 28, 1, true, Math.PI * (trk ? .6 : .5), Math.PI * (trk ? .8 : 1)), trk ? flT : flM, P.x, P.y, sd * (inn + wd / 2), Math.PI / 2, 0, 0); fl.castShadow = true;
    const a0 = trk ? .1 : 0, lip = mesh(new THREE.TorusGeometry(R, trk ? .03 : .022, 6, 28, Math.PI * (1 - 2 * a0)), trk ? flT : flM, P.x, P.y, sd * out); lip.rotation.set(0, 0, Math.PI * a0) });
  // cooler tyres: 1 white-letter style sidewall band, 2 accent pinstripe, 3+ chunky tread lugs on trucks and off-roaders, slick shoulder ring on road cars
  if (tl >= 1) WH.forEach(n => { if (n.userData.tyre) return; n.userData.tyre = 1; const s0 = n.userData.s0 || n.scale, rr = wr / s0.x;
    for (const f of [outF(n)]) { const zf = f * ww * .5 / s0.z * 1.01;
      const band = mesh(new THREE.TorusGeometry(rr * .84, .018 / s0.x, 6, 36), lmat('tyreband'), 0, 0, zf, 0, 0, 0, n); band.castShadow = false;
      if (tl >= 2) { const pin = mesh(new THREE.TorusGeometry(rr * .93, .007 / s0.x, 4, 40), accM(PF.acc || '#ffd23f'), 0, 0, zf, 0, 0, 0, n); pin.castShadow = false } }
    if (tl >= 3 && PF.whl === 'bead') { const nl = 18; for (let k = 0; k < nl; k++) { const an = k / nl * Math.PI * 2; for (const f of [-1, 1]) { const lug = mesh(new THREE.BoxGeometry(.09 / s0.x, .05 / s0.x, ww * .42 / s0.z), lmat('tyre'), Math.cos(an) * rr * 1.0, Math.sin(an) * rr * 1.0, f * ww * .22 / s0.z, 0, 0, an + f * .25, n); lug.castShadow = false } } } });
  g.userData.ok = ok; g.userData.meta = meta; g.userData.glow = glow; g.userData.dull = dullOf(g);
  return g;
}

// visible gun damage levels, stacked onto each hood gun: ammo box, shield, cooling fins, barrel shroud, glowing muzzle
const GUNCOL = {mg: '#ffae20', mini: '#ffd24a', hmg: '#ff6a2a', shred: '#ffe58a', laser: '#2fd0ff', beam: '#ff2e4e'};
const LM = {};
function lmat(k) { if (LM[k]) return LM[k]; const d = {ammo: ['#4d5a2c', .2, .7], plate: ['#3a3f46', .8, .4], fin: ['#9aa3ad', .9, .25], shroud: ['#24272c', .7, .35], hz: ['#f2c230', .1, .5], patch: ['#8a8f96', .6, .6], patch2: ['#4a3a2e', .4, .8], tyreband: ['#e8e4da', 0, .7], tyre: ['#1b1c1e', 0, .95]}[k]; return LM[k] = new THREE.MeshStandardMaterial({color: d[0], metalness: d[1], roughness: d[2]}) }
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
