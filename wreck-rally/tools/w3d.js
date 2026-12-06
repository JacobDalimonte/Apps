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
let R = null, scene, cam, turn, key, glowL;

function boot() {
  if (R) return true;
  try {
    const cv = document.createElement('canvas');
    R = new THREE.WebGLRenderer({canvas: cv, antialias: true, alpha: true, preserveDrawingBuffer: true});
  } catch (e) { W3.fail = 1; return false }
  R.toneMapping = THREE.NeutralToneMapping; R.toneMappingExposure = 1.0;
  R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFSoftShadowMap;
  R.setClearColor(0x000000, 0);
  scene = new THREE.Scene();
  scene.environment = new THREE.PMREMGenerator(R).fromScene(new RoomEnvironment(), .04).texture;
  scene.environmentIntensity = .95;
  cam = new THREE.PerspectiveCamera(26, 1, .1, 100);
  key = new THREE.DirectionalLight(0xffffff, 2.3); key.position.set(4, 8, 5); key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024); Object.assign(key.shadow.camera, {left: -5, right: 5, top: 5, bottom: -5});
  key.shadow.radius = 5; key.shadow.bias = -.0006; scene.add(key);
  const rim = new THREE.DirectionalLight(0x9db8ff, 1.3); rim.position.set(-6, 3, -5); scene.add(rim);
  const fill = new THREE.DirectionalLight(0xffd0b0, .5); fill.position.set(-3, 2, 6); scene.add(fill);
  scene.add(new THREE.HemisphereLight(0xa8bcd8, 0x1a1a1a, .45));
  const sh = new THREE.Mesh(new THREE.CircleGeometry(5, 48), new THREE.ShadowMaterial({opacity: .55}));
  sh.rotation.x = -Math.PI / 2; sh.position.y = .002; sh.receiveShadow = true; scene.add(sh);
  turn = new THREE.Group(); scene.add(turn);
  glowL = new THREE.PointLight(0x2f9bff, 0, 6, 1.5); glowL.position.set(0, .15, 0); turn.add(glowL);
  W3.ok = 1; return true;
}

function load(path) {
  if (!files[path]) files[path] = new Promise((res, rej) => ld.load(base + path, g => res(g.scene), undefined, rej));
  return files[path];
}
W3.slug = n => n.toLowerCase().replace(/[^a-z0-9]+/g, '-');
const PARTS = ['gun_mg', 'gun_mg2', 'gun_hmg', 'gun_mini', 'gun_shred', 'gun_laser', 'gun_beam', 'rockets', 'mines', 'turbo', 'blower', 'hub_spike'];
W3.preload = names => { for (const n of names) load('car_' + W3.slug(n) + '.json').catch(() => {}); for (const p of PARTS) load('p_' + p + '.json').catch(() => {}) };
function have(path) { const p = files[path]; if (!p) { load(path).catch(() => {}); return null } return p.done || (p.then(v => p.done = v), null) }

// ---------------------------------------------------------------- decals
const SPONSORS = ['GRAVY BOAT', 'TURBO DINGUS', 'BIG SAUCE OIL', 'HONK!', 'CRUNCHO', 'NAP KING', 'MEAT TORNADO', 'SOGGY TOAST', 'BUMPER BOYS', 'CHAIR WAX'];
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
function dress(src, o) {
  const g = src.clone(true), lk = o.look, cs = lk.cos || {}, up = o.up || {}, vis = o.vis || {};
  const pm = paintMat(lk.col, cs.fin || ''), sc = cs.sc || '#f4f4f4';
  const p2 = pm.clone(); p2.color = new THREE.Color(lk.col).multiplyScalar(cs.fin === 'chrome' ? .7 : .38);
  const stripe = (on) => { if (!on) return pm; const m = paintMat(sc, cs.fin === 'chrome' ? '' : cs.fin || ''); return m };
  const st = +cs.stripe || 0, neon = st === 4;
  const sC = neon ? new THREE.MeshStandardMaterial({color: '#19c7d4', emissive: '#19c7d4', emissiveIntensity: 1.6}) : stripe(st === 1);
  const sT = stripe(st === 2), sS = stripe(st === 3);
  const kit = o.kit || {p: '#5f656d', a: '#ffd84a', r: '#c9ccd0'};
  const kp = new THREE.MeshStandardMaterial({color: kit.p, metalness: .7, roughness: .45}), ka = new THREE.MeshStandardMaterial({color: kit.a, metalness: .1, roughness: .45}), kr = new THREE.MeshStandardMaterial({color: kit.r, metalness: .9, roughness: .3});
  const rimCol = cs.rim === 'neon' ? null : cs.rim || '#a9afb8';
  const rimM = cs.rim === 'neon' ? new THREE.MeshStandardMaterial({color: '#19c7d4', emissive: '#19c7d4', emissiveIntensity: 1.4}) : new THREE.MeshStandardMaterial({color: rimCol, metalness: cs.rim ? .3 : 1, roughness: cs.rim ? .35 : .2});
  const glow = cs.glow;
  const decal = cs.decal || '';
  const meta = JSON.parse((g.getObjectByName('car_body') || {userData: {}}).userData.meta || '{}');
  const replace = {paint: pm, paint2: p2, stripeC: sC, stripeT: sT, stripeS: sS, kitP: kp, kitA: ka, kitR: kr, rim: rimM};
  g.traverse(m => {
    if (!m.isMesh) return; m.castShadow = true; m.receiveShadow = true;
    const swap = mt => {
      if (!mt) return mt; const n = mt.name;
      if (replace[n]) return replace[n];
      if (n === 'glass') return glassM;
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
  // optional parts
  const show = new Set();
  const roof = {wing: 'opt_wing', bar: 'opt_bar', rack: 'opt_rack', scoop: 'opt_rscoop', jet: 'opt_jet'}[cs.roof]; if (roof) show.add(roof);
  const front = {bull: 'opt_bull', plow: 'opt_plow', jaw: 'opt_jaw'}[cs.front]; if (front && meta.xt !== 'plow') show.add(front);
  if (glow) show.add('opt_glow');
  const e = up.engine || 0; if (e === 1 || e === 2) show.add('opt_scoop');
  const a = up.armor || 0; if (a >= 1) { show.add('opt_armorL'); show.add('opt_armorR') } if (a >= 3) show.add('opt_cage'); if (a >= 4) show.add('opt_rubber');
  if ((up.exhaust || 0) >= 2) { show.add('opt_pipeL'); show.add('opt_pipeR') }
  g.traverse(n => { if (n.name.startsWith('opt_')) n.visible = show.has(n.name) });
  // tires grow with the tire upgrade, suspension lifts the body a touch
  const tl = up.tires || 0;
  g.traverse(n => { if (n.name.startsWith('wheel_')) { const s0 = n.userData.s0 || (n.userData.s0 = n.scale.clone()); n.scale.set(s0.x * (1 + tl * .025), s0.y * (1 + tl * .025), s0.z * (1 + tl * .07)) } });
  // bolt-on parts
  const A = {}; g.traverse(n => { if (n.name.startsWith('A_')) A[n.name] = n.position.clone() });
  const add = (name, at, dx = 0, dy = 0, dz = 0, s = 1, ry = 0, rx = 0) => {
    const p = have('p_' + name + '.json'); if (!p || !at) return 0;
    const c = p.clone(true); c.traverse(m => { if (m.isMesh) { m.castShadow = true; if (m.material && m.material.name === 'armor') m.material = kp } });
    c.position.set(at.x + dx, at.y + dy, at.z + dz); c.scale.setScalar(s); c.rotation.set(rx, ry, 0, 'YXZ'); g.add(c); return 1;
  };
  let ok = 1;
  const roofLift = meta.xt === 'cone' ? 0 : ['rack', 'bar', 'scoop'].includes(cs.roof) || ['rack', 'taxi', 'tow', 'bin'].includes(meta.xt) ? .18 : 0;
  if (o.gun) {
    const gk = o.gun === 'mg' && (up.guns || 0) >= 2 ? 'gun_mg2' : 'gun_' + o.gun;
    const roofAt = meta.xt === 'cone' ? A.A_hood : A.A_roof;
    ok &= add(gk, roofAt, meta.xt === 'cone' ? .1 : 0, roofLift - .02, 0, .95);
  }
  if (vis.rk) for (const s of [-1, 1]) ok &= add('rockets', A.A_roof, -.35, roofLift + .02, s * (meta.roofw + .05), .55);
  if (vis.tb) ok &= add('turbo', A.A_deck, .05, .02, 0, .8, Math.PI / 2);
  if (vis.mn) ok &= add('mines', A.A_rear, -.12, .02, 0, .85, Math.PI / 2, -Math.PI / 2);
  if (e >= 3) ok &= add('blower', A.A_hood, .02, -.03, 0, e >= 4 ? 1.05 : .9);
  if (vis.spk) g.traverse(n => { if (n.name.startsWith('wheel_')) { const side = n.position.z < 0 ? -1 : 1; ok &= add('hub_spike', n.position, 0, 0, side * (meta.ww * .55), 1, side < 0 ? 0 : Math.PI) } });
  g.userData.ok = ok; g.userData.meta = meta; g.userData.glow = glow;
  return g;
}
const glassM = new THREE.MeshPhysicalMaterial({color: 0x0a1626, metalness: .3, roughness: .04, clearcoat: 1, name: 'glass'});

function keyOf(o) { return [o.name, o.look.col, JSON.stringify(o.look.cos), JSON.stringify(o.up || {}), JSON.stringify(o.vis || {}), o.gun || '', JSON.stringify(o.kit || {}), o.idx].join('|') }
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
  if (!boot()) return false;
  const c = carFor(o); if (!c) return false;
  const dpr = 1;
  if (R.domElement.width !== W || R.domElement.height !== H) { R.setSize(W, H, false); cam.aspect = W / H; cam.updateProjectionMatrix() }
  turn.clear(); turn.add(glowL); turn.add(c);
  const m = c.userData.meta || {L: 2.4};
  glowL.intensity = c.userData.glow ? 3 : 0;
  if (c.userData.glow) glowL.color.set(c.userData.glow === 'rainbow' ? new THREE.Color().setHSL((view.t || 0) * .2 % 1, 1, .55) : c.userData.glow);
  turn.rotation.y = view.yaw || 0;
  const span = (view.fit ? (m.L || 2.4) * 2 + .5 : Math.max(5.6, (m.L || 2.4) * 2 + .4)) * (view.zoom || 1), tn = Math.tan(cam.fov * Math.PI / 360), asp = W / H;
  const d = Math.max(span / (2 * tn * asp), span * .62 / (2 * tn));
  const pit = view.pit || .34;
  cam.position.set(0, Math.sin(pit) * d, Math.cos(pit) * d); cam.lookAt(0, view.lift == null ? .5 : view.lift, 0);
  R.render(scene, cam);
  g2.drawImage(R.domElement, 0, 0, W, H);
  return true;
};
W3.snap = (o, W, H, view) => { const c = cvs(W, H); return W3.draw(c.getContext('2d'), W, H, o, view || {yaw: -2.3}) ? c : null };
W3.loaded = 1;
dispatchEvent(new Event('w3ready'));
