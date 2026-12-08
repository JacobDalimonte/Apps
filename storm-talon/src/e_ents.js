// ================= models =================
const SHIPMAT = {};
function shipMat(tex) {
  if (SHIPMAT[tex]) return SHIPMAT[tex];
  return SHIPMAT[tex] = new THREE.MeshStandardMaterial({ map: TEX[tex], metalness: .45, roughness: .42, envMapIntensity: 1.1 });
}
const FLASHMAT = new THREE.MeshBasicMaterial({ color: 0xffffff });
const PROTO = {};
// a ship model centred, nose along +z, length = len
function shipProto(model, len) {
  const key = model + len; if (PROTO[key]) return PROTO[key];
  const g = MODELS['ship_' + model].clone(true); const b = new THREE.Box3().setFromObject(g), c = b.getCenter(V3()), s = b.getSize(V3());
  const k = len / s.z; g.position.sub(c).multiplyScalar(k); g.scale.setScalar(k);
  const w = new THREE.Group(); w.add(g); return PROTO[key] = { g: w, w: s.x * k };
}
function shipMesh(model, len, tex) {
  const p = shipProto(model, len), m = p.g.clone(true), mat = shipMat(tex);
  m.traverse(o => { if (o.isMesh) o.material = mat });
  const inner = new THREE.Group(); inner.add(m); return inner;
}
function propProto(name, len, axis = 'z') {
  const key = name + len; if (PROTO[key]) return PROTO[key];
  const g = MODELS[name].clone(true); const b = new THREE.Box3().setFromObject(g), c = b.getCenter(V3()), s = b.getSize(V3());
  const k = len / (axis === 'z' ? M.max(s.z, s.x) : s.y); g.position.set(-c.x * k, -b.min.y * k, -c.z * k); g.scale.setScalar(k);
  const w = new THREE.Group(); w.add(g); return PROTO[key] = { g: w, s: s.multiplyScalar(k) };
}
// ground vehicles and buildings, built from shapes with shared camo materials
const GMAT = {};
function gmat(hex, metal = .2, rough = .7) { const k = hex + ':' + metal; return GMAT[k] || (GMAT[k] = new THREE.MeshStandardMaterial({ color: hex, metalness: metal, roughness: rough, envMapIntensity: .8 })) }
const CAMO = { coast: [0x4e5a32, 0x343e22], desert: [0x9a7a48, 0x6e5432], arctic: [0x8c98a4, 0x56626e] };
function box(w, h, d, mat, x = 0, y = 0, z = 0) { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(x, y + h / 2, z); return m }
function cyl(r1, r2, h, mat, x = 0, y = 0, z = 0, seg = 14) { const m = new THREE.Mesh(new THREE.CylinderGeometry(r1, r2, h, seg), mat); m.position.set(x, y + h / 2, z); return m }
function buildGround(type) {
  const [c1, c2] = CAMO[W.biome] || CAMO.coast, A = gmat(c1, .25, .65), B = gmat(c2, .25, .7), D = gmat(0x2a2c2e, .4, .6), G = gmat(0x6c6e6a, .1, .85);
  const g = new THREE.Group(); let top = null;
  if (type === 'tank') {
    g.add(box(1.9, .55, 3, A, 0, .25)); g.add(box(.55, .55, 3.3, D, -1.05, 0)); g.add(box(.55, .55, 3.3, D, 1.05, 0)); g.add(box(1.5, .12, .6, B, 0, .8, -1.1)); g.add(box(.5, .2, .5, D, .55, .8, -.5));
    top = new THREE.Group(); top.position.y = .8; top.add(cyl(.72, .82, .45, B, 0, 0, 0, 12)); const bar = new THREE.Mesh(new THREE.CylinderGeometry(.11, .13, 1.9, 8), D); bar.rotation.x = PI / 2; bar.position.set(0, .25, 1.2); top.add(bar); g.add(top);
  } else if (type === 'truck') {
    g.add(box(1.7, .35, 4.3, D, 0, 0, 0)); g.add(box(1.5, .75, 1.2, A, 0, .3, 1.35)); g.add(box(1.3, .12, .5, gmat(0x88b8d8, .8, .2), 0, .9, 1.55));
    g.add(box(1.65, 1.05, 2.8, gmat(0x8a8470, .1, .8), 0, .3, -.75)); for (let i = 0; i < 3; i++) g.add(box(1.68, .06, .12, B, 0, 1.33, -1.9 + i * 1.1));
    for (const [wx, wz] of [[-.85, 1.3], [.85, 1.3], [-.85, -.4], [.85, -.4], [-.85, -1.6], [.85, -1.6]]) g.add(cyl(.3, .3, .3, D, wx, .02, wz, 8).rotateZ(PI / 2));
  } else if (type === 'fuel') {
    g.add(cyl(1.25, 1.25, 1.8, gmat(0xb8b2a2, .5, .45))); g.add(cyl(1.27, 1.27, .25, gmat(0xb8321e, .3, .6), 0, 1.1)); g.add(cyl(.9, 1.2, .25, gmat(0x9a9488, .5, .45), 0, 1.8)); g.add(box(.18, .5, 2.6, D, 0, 1.8, 0)); g.add(box(.5, .12, .5, gmat(0xffcc33, .2, .6), 0, 2.05, 0));
  } else if (type === 'bunker') {
    g.add(box(4, 1, 3.2, G)); const r = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 2.4, 1, 4), A); r.rotation.y = PI / 4; r.position.y = 1.5; g.add(r); g.add(box(1.2, .6, .2, D, 0, .2, 1.6));
    top = new THREE.Group(); top.position.y = 2; const bar = new THREE.Mesh(new THREE.CylinderGeometry(.14, .16, 2, 8), D); bar.rotation.x = PI / 2; bar.position.z = 1; top.add(bar); g.add(top);
  } else if (type === 'radar') {
    g.add(box(2.2, .9, 2.2, G)); g.add(cyl(.18, .25, 1.4, D, 0, .9));
    top = new THREE.Group(); top.position.y = 2.3; const dish = new THREE.Mesh(new THREE.SphereGeometry(1.5, 16, 8, 0, TAU, 0, .9), gmat(0xe8ecef, .4, .35)); dish.rotation.x = PI / 2 + .5; dish.material.side = THREE.DoubleSide; top.add(dish); g.add(top);
  } else if (type === 'aa' || type === 'quad') {
    g.add(cyl(1.7, 1.9, .35, G, 0, 0, 0, 8));
    const p = propProto(type === 'aa' ? 'turret_Laser_Doble' : 'turret_Laser_Quad', type === 'aa' ? 2.6 : 3, 'y');
    top = p.g.clone(true); top.position.y = .3; g.add(top);
  } else if (type === 'boat') { const p = propProto('boat_speed', 3.6); g.add(p.g.clone(true)); }
  else if (type === 'gunboat') { const p = propProto('boat_tug', 5); g.add(p.g.clone(true)); }
  else if (type === 'cargo') { const p = propProto('ship_cargo', 10); g.add(p.g.clone(true)); }
  return { g, top };
}

// ================= player =================
const P = { m: null, x: 0, z: 18, vx: 0, vz: 0, hp: 100, hpMax: 100, sh: 60, shMax: 60, shT: 0, roll: 0, rollCd: 0, rollMax: 3, rollDir: 0, od: 0, odT: 0, bombs: 3, bombMax: 3, alive: true, inv: 0, fireT: 0, secT: 0, supT: 0, drones: [], barrier: 0, barT: 0, pow: 0, st: null, bank: 0, flashT: 0, mats: null };
function calcStats() {
  const j = JETS[S.jet], up = S.jets[S.jet] || { a: 0, s: 0, e: 0, r: 0 };
  const lvOf = k => S.arms[k] || 0;
  return {
    hp: j.hp * (1 + .15 * up.a) * (1 + .08 * perk('hull')), sh: j.sh * (1 + .18 * up.s), shRate: (7 + up.s * 2.2) * (1 + .2 * perk('rech')),
    spd: 30 * j.spd * (1 + .06 * up.e) * (1 + .05 * perk('aft')), rof: (1 + .06 * up.r) * (1 + .06 * perk('rof')),
    pdmg: (j.priK || 1) * (1 + .06 * perk('dmg')), sdmg: (j.secK || 1) * (1 + .15 * perk('war')), crit: perk('crit') ? .12 : 0,
    roll: 3.2 * (j.rollK || 1) * (1 - .12 * perk('eva')), odK: (j.odK || 1), graze: perk('graze'), ghost: perk('ghost'),
    cr: (1 + .08 * perk('salv')) * (S.eq.u === 'magnet' ? 1.1 + .02 * lvOf('magnet') : 1),
    bombs: j.bombs + perk('pay'),
    p: S.eq.p, pl: lvOf(S.eq.p), s: S.eq.s, sl: S.eq.s ? lvOf(S.eq.s) : 0, u: S.eq.u, ul: S.eq.u ? lvOf(S.eq.u) : 0,
  };
}
function jetMesh(key) { const j = JETS[key]; return shipMesh(j.model, j.len, j.tex) }
function spawnPlayer() {
  if (P.m) scene.remove(P.m);
  P.st = calcStats(); const st = P.st;
  P.m = new THREE.Group(); const body = jetMesh(S.jet); body.rotation.y = PI; P.m.add(body); P.body = body; scene.add(P.m);
  P.mats = []; body.traverse(o => { if (o.isMesh) P.mats.push([o, o.material]) });
  P.x = 0; P.z = FIELD.hz * .55; P.vx = P.vz = 0; P.hpMax = P.hp = st.hp; P.shMax = P.sh = st.sh; P.shT = 0; P.roll = 0; P.rollCd = 0; P.rollMax = st.roll; P.od = 0; P.odT = 0;
  P.bombMax = st.bombs; P.bombs = M.min(S.bombs, st.bombs); P.alive = true; P.inv = 1.5; P.fireT = P.secT = 0; P.pow = 0; P.barrier = 0; P.barT = 3; P.bank = 0; P.flashT = 0;
  for (const d of P.drones) scene.remove(d.m); P.drones = [];
  if (st.u === 'drones') for (const s of [-1, 1]) { const m = shipMesh('Dispatcher', 1.9, 'dispatcher_purple'); m.rotation.y = PI; scene.add(m); P.drones.push({ m, s, x: P.x + s * 3, z: P.z + 1.5, t: 0 }) }
  P.m.position.set(P.x, AIR, P.z);
}
function playerFlash(on) { if (!P.mats) return; for (const [o, m] of P.mats) o.material = on ? FLASHMAT : m }

// ================= shots =================
const PCOL = { vulcan: [1, .85, .35], laser: [.4, .9, 1], scatter: [1, .55, .25], plasma: [.75, .45, 1], drone: [.6, 1, .6], rocket: [1, .6, .3], homing: [1, .9, .7] };
function pShot(x, z, ang, spd, dmg, o = {}) {
  const c = PCOL[o.w] || PCOL.vulcan, s = o.s || 1;
  const vx = M.sin(ang) * spd, vz = -M.cos(ang) * spd;
  return PSH.add({ x, y: AIR + .3, z, vx, vz, rot: M.atan2(vx, -vz), life: o.life || 1.4, s0: (o.len || 1.6) * s, s1: (o.len || 1.6) * s, sx: o.sx || .28, f0: o.f ?? 1, r: c[0], g: c[1], b: c[2], a0: 1, a1: 1, dmg, pierce: o.pierce || 0, splash: o.splash || 0, sdmg: o.sdmg || 0, hr: o.hr || .7, kind: o.kind || 'gun', hit: null, tgt: null, turn: o.turn || 0, acc: o.acc || 0, bomb: o.bomb || 0 });
}
function fireWeapons(dt) {
  const st = P.st, od = P.odT > 0, rofK = st.rof * (od ? 2 : 1), dK = st.pdmg * (od ? 1.3 : 1);
  const L = M.min(6, st.pl + (P.pow > 0 ? 1 : 0)), x = P.x, z = P.z - 1.8;
  P.fireT -= dt;
  if (P.fireT <= 0) {
    let snd = 'laser';
    if (st.p === 'vulcan') {
      P.fireT += .085 / rofK; snd = 'cannon';
      const lanes = [[[-.45, 0], [.45, 0]], [[-.6, 0], [0, 0], [.6, 0]], [[-.4, 0], [.4, 0], [-1, -.04], [1, .04]], [[-.4, 0], [.4, 0], [0, 0], [-1.1, -.07], [1.1, .07]], [[-.4, 0], [.4, 0], [-1, -.04], [1, .04], [-1.4, -.13], [1.4, .13]], [[-.4, 0], [.4, 0], [0, 0], [-1, -.04], [1, .04], [-1.4, -.13], [1.4, .13]]][L - 1];
      for (const [ox, a] of lanes) pShot(x + ox, z, a + rnd(-.012, .012), 70, 3.4 * dK, { w: 'vulcan', len: 2.2, sx: .3 });
    } else if (st.p === 'laser') {
      P.fireT += .3 / rofK;
      const n = L >= 5 ? 3 : L >= 3 ? 2 : 1, w = .32 + L * .05;
      for (let i = 0; i < n; i++) pShot(x + (i - (n - 1) / 2) * .9, z, 0, 90, (12 + L * 2.5) * dK, { w: 'laser', len: 4, sx: w, pierce: 1 + M.floor(L / 2), hr: 1 });
    } else if (st.p === 'scatter') {
      P.fireT += .26 / rofK; snd = 'cannon';
      const n = 4 + L, spr = .5 + L * .05;
      for (let i = 0; i < n; i++) { const a = -spr / 2 + spr * i / (n - 1); pShot(x + a * 2, z, a + rnd(-.03, .03), rnd(48, 56), 3.2 * dK, { w: 'scatter', len: 1, sx: .45, f: 0, life: .7 }) }
    } else if (st.p === 'plasma') {
      P.fireT += .44 / rofK; snd = 'elaser';
      const n = L >= 5 ? 3 : L >= 3 ? 2 : 1;
      for (let i = 0; i < n; i++) { const a = (i - (n - 1) / 2) * .12; pShot(x + a * 4, z, a, 44, (16 + L * 3) * dK, { w: 'plasma', len: 1.7 + L * .12, sx: 1, f: 5, splash: 3 + L * .3, sdmg: (7 + L * 2) * dK, hr: 1.2 }) }
    }
    sfx(snd, st.p === 'vulcan' ? .22 : .35, st.p === 'plasma' ? .7 : 1.1, .06);
    flash(x, AIR + .4, z - .4, 1.6, 1, .8, .45, .06);
  }
  // secondary
  if (st.s) {
    P.secT -= dt;
    if (P.secT <= 0) {
      const sl = st.sl, sk = st.sdmg * (od ? 1.3 : 1);
      if (st.s === 'homing') { P.secT += (1.25 - sl * .1) / st.rof; const n = sl >= 5 ? 4 : sl >= 3 ? 3 : 2; for (let i = 0; i < n; i++) { const side = i % 2 ? 1 : -1; pShot(x + side * 1.4, z + 1, side * (.5 + i * .15), 16, (10 + sl * 2.5) * sk, { w: 'homing', kind: 'mis', len: 1.3, sx: .4, life: 3, turn: 5 + sl * .5, acc: 40, hr: .9 }) } sfx('missile', .25, 1.2, .1) }
      else if (st.s === 'rockets') { P.secT += (1.45 - sl * .1) / st.rof; const n = 2 + M.floor(sl / 2); for (let i = 0; i < n; i++) pShot(x + (i - (n - 1) / 2) * 1.1, z + .5, 0, 26, (8 + sl * 2) * sk, { w: 'rocket', kind: 'rkt', len: 1.4, sx: .42, life: 1.8, acc: 30, splash: 2.6 + sl * .2, sdmg: (7 + sl * 2) * sk }); sfx('missile', .22, 1, .1) }
      else if (st.s === 'bombs') { P.secT += (1.3 - sl * .09) / st.rof; const n = sl >= 4 ? 2 : 1; for (let i = 0; i < n; i++) pShot(x + (n > 1 ? (i ? .8 : -.8) : 0), z + .5, 0, 9, (30 + sl * 8) * sk, { w: 'rocket', kind: 'bomb', f: 5, len: .9, sx: 1, life: .85, bomb: 1, splash: 3.4 + sl * .3, sdmg: (30 + sl * 8) * sk }) }
    }
  }
  // drones
  for (const d of P.drones) { d.t -= dt; if (d.t <= 0) { d.t = .28 / st.rof; pShot(d.x, d.z - 1, 0, 70, (2.4 + st.ul * .8) * st.pdmg, { w: 'drone', len: 1.2, sx: .2 }) } }
}
function updatePlayer(dt) {
  const st = P.st; if (!P.alive) return;
  // movement: finger delta (relative) or keys/stick
  let tx = P.x + IN.dx, tz = P.z + IN.dz; IN.dx = IN.dz = 0;
  if (IN.kx || IN.kz) { tx += IN.kx * st.spd * dt; tz += IN.kz * st.spd * dt }
  if (P.roll > 0) tx += P.rollDir * 26 * dt;
  const maxStep = st.spd * 2.6 * dt; let dx = tx - P.x, dz = tz - P.z; const dl = M.hypot(dx, dz); if (dl > maxStep) { dx *= maxStep / dl; dz *= maxStep / dl }
  const ox = P.x; P.x = clamp(P.x + dx, -FIELD.hx + 1.6, FIELD.hx - 1.6); P.z = clamp(P.z + dz, -FIELD.hz + 4, FIELD.hz - 2.5);
  P.vx = (P.x - ox) / M.max(dt, 1e-3);
  P.bank = lerp(P.bank, clamp(-P.vx / 30, -.7, .7), M.min(1, dt * 10));
  // roll (dodge)
  P.rollCd = M.max(0, P.rollCd - dt);
  if (IN.roll) { IN.roll = false; if (P.rollCd <= 0 && P.roll <= 0) { P.roll = .55; P.rollCd = P.rollMax; P.rollDir = M.abs(P.vx) > 2 ? M.sign(P.vx) : (P.x > 0 ? -1 : 1); sfx('uiswoosh', .5, 1.3); buzz(1); if (st.ghost) clearShots(P.x, P.z, 6, false) } }
  if (P.roll > 0) P.roll -= dt;
  const spin = P.roll > 0 ? (1 - P.roll / .55) * TAU * P.rollDir : 0;
  P.m.position.set(P.x, AIR, P.z); P.body.rotation.z = -(P.bank + spin);
  P.inv = M.max(0, P.inv - dt); P.flashT -= dt; if (P.flashT <= 0 && P.flashing) { P.flashing = false; playerFlash(false) }
  P.m.visible = !(P.inv > 0 && P.roll <= 0 && M.floor(P.inv * 14) % 2);
  // shield recharge, nanites
  P.shT -= dt; if (P.shT <= 0 && P.sh < P.shMax) P.sh = M.min(P.shMax, P.sh + st.shRate * dt);
  if (st.u === 'nanites' && P.hp < P.hpMax) P.hp = M.min(P.hpMax, P.hp + (.45 + st.ul * .3) * dt);
  // barrier bubble
  if (st.u === 'barrier') { if (P.barrier <= 0) { P.barT -= dt; if (P.barT <= 0) { P.barrier = 1 + M.floor(st.ul / 2); P.barT = 11 - st.ul } } else FXA.once({ x: P.x, y: AIR + .5, z: P.z, s: 6.5, f: 6, r: .4, g: .8, b: 1, a: .7 }) }
  // overdrive
  if (P.odT > 0) { P.odT -= dt; if (P.odT <= 0) { P.od = 0; MUS.duck(false) } }
  if (IN.od) { IN.od = false; if (P.od >= 100 && P.odT <= 0) { P.odT = 6; sfx('boost', .6); buzz(2); msg('DRIVE', 'Double fire rate', 1.2); shockwave(P.x, AIR, P.z, 14, .8, .4, 1) } }
  if (IN.bomb) { IN.bomb = false; megaBomb() }
  if (P.pow > 0) P.pow -= dt;
  // engine glow and shadow
  const ex = P.x, ez = P.z + 2.2, od = P.odT > 0;
  FXA.once({ x: ex - .5, y: AIR + .2, z: ez, s: 1.4 + rnd(.3), f: 0, r: od ? 1 : .5, g: od ? .4 : .8, b: 1, a: .9 });
  FXA.once({ x: ex + .5, y: AIR + .2, z: ez, s: 1.4 + rnd(.3), f: 0, r: od ? 1 : .5, g: od ? .4 : .8, b: 1, a: .9 });
  if (od && M.random() < .5) FXA.add({ x: P.x + rnd(-1, 1), y: AIR, z: P.z + 1, vz: 16, life: .35, s0: 1.4, s1: .2, f0: 0, r: 1, g: .3, b: 1, a0: .7, a1: 0 });
  shadowOf(P.x, P.z, 3.2);
  // drones follow in formation
  for (const d of P.drones) { d.x = lerp(d.x, P.x + d.s * 3.2, M.min(1, dt * 7)); d.z = lerp(d.z, P.z + 1.4, M.min(1, dt * 7)); d.m.position.set(d.x, AIR, d.z); d.m.rotation.z = -P.bank * .8; FXA.once({ x: d.x, y: AIR, z: d.z + .9, s: .9, f: 0, r: .6, g: 1, b: .6, a: .8 }) }
  fireWeapons(dt);
}
// air units' shadows on the ground, offset by the sun
function shadowOf(x, z, s) { const k = 1 / FIELD.k; SOFT.once({ x: (x + SUN_OFF.x * 3) * k, y: .2, z: (z + SUN_OFF.z * 3) * k, s: s * 1.15, sx: .8, f: 0, r: 0, g: 0, b: 0, a: .38 }) }

function damagePlayer(d, x, z) {
  if (!P.alive || P.inv > 0 || P.roll > 0 || DBG.god) return false;
  if (P.barrier > 0) { P.barrier--; shockwave(P.x, AIR, P.z, 7, .4, .8, 1); sfx('shield', .5, 1.3); if (P.barrier <= 0) P.barT = 11 - P.st.ul; return true }
  d *= [0, .6, 1, 1.45][S.set.diff] || 1;
  P.shT = 2.6;
  if (P.sh > 0) { const a = M.min(P.sh, d); P.sh -= a; d -= a; sfx('shield', .45); shockwave(P.x, AIR, P.z, 5, .3, .7, 1) }
  if (d > 0) { P.hp -= d; sfx('hull', .6); addTrauma(.35); buzz(2); hitVignette(); sparks(P.x, AIR, P.z, 8, 14) }
  P.flashing = true; P.flashT = .06; playerFlash(true);
  G.tookDmg = true; P.inv = .25;
  if (P.hp <= 0) killPlayer();
  return true;
}
function killPlayer() {
  P.alive = false; P.hp = 0; boom(P.x, AIR, P.z, 2); boom(P.x + 1, AIR, P.z - 1, 1.4); shockwave(P.x, AIR, P.z, 18); addTrauma(1); sfx('bigboom', .9); buzz(3);
  P.m.visible = false; for (const d of P.drones) d.m.visible = false;
  G.failT = 2.2;
}
function clearShots(x, z, r, all) {
  let n = 0;
  for (const p of ESH.list) { if (all || (p.x - x) ** 2 + (p.z - z) ** 2 < r * r) { p.dead = true; n++; FXA.add({ x: p.x, y: AIR + 1, z: p.z, life: .3, s0: 1, s1: .1, f0: 4, r: 1, g: .9, b: .4, a0: 1, a1: 0 }) } }
  return n;
}
function megaBomb() {
  if (P.bombs <= 0 || !P.alive) { if (P.bombs <= 0) sfx('beep', .4, .7); return }
  P.bombs--; S.bombs = P.bombs;
  const n = clearShots(0, 0, 0, true); G.score += n * 10;
  shockwave(P.x, AIR, P.z, 70, 1, .85, .5); shockwave(P.x, AIR, P.z, 45, 1, .5, .2); addTrauma(.8); sfx('bigboom', .9, .8); buzz(3);
  for (const e of ENEMIES) if (e.alive && onScreen(e)) hitEnemy(e, e.boss ? 0 : 70, e.sx, e.sz, true);
  if (G.boss) for (const pt of G.boss.parts) if (pt.alive) hitPart(G.boss, pt, pt.hpMax * .12);
  if (G.boss && G.boss.core.alive) hitPart(G.boss, G.boss.core, G.boss.core.hpMax * .05);
}

// ================= enemies (air and ground) =================
const ENEMIES = [];
function onScreen(e) { return e.sz > -FIELD.hz - 2 && e.sz < FIELD.hz + 2 && M.abs(e.sx) < FIELD.vw / 2 }
function spawnAir(type, x, z, path, o = {}) {
  const f = FOES[type], dK = G.diff;
  const m = shipMesh(f.model, f.len, f.tex); scene.add(m);
  const mats = []; m.traverse(c => { if (c.isMesh) mats.push([c, c.material]) });
  const hp = f.hp * (.75 + dK * .35) * (o.hpK || 1);
  const e = { air: true, type, f, m, mats, x, z, y: AIR + .4, sx: x, sz: z, vx: 0, vz: 0, hp, hpMax: hp, r: f.r, t: 0, fireT: rnd(.6, 1.6) / M.sqrt(dK), alive: true, path, o, bank: 0, flashT: 0, val: f.val, xp: f.xp, ph: 0, ang: 0 };
  m.position.set(x, e.y, z); ENEMIES.push(e); G.spawned++; return e;
}
function spawnGround(type, x, tz, o = {}) {
  const gd = GROUNDS[type], b = buildGround(type), m = b.g; scene.add(m);
  const mats = []; m.traverse(c => { if (c.isMesh) mats.push([c, c.material]) });
  const hp = gd.hp * (.8 + G.diff * .3);
  const e = { air: false, type, f: gd, m, top: b.top, mats, x, tz, y: groundY(x, tz), z: W.s - tz, sx: 0, sz: 0, hp, hpMax: hp, r: gd.r, t: 0, fireT: rnd(1, 2.5), alive: true, o, flashT: 0, val: gd.val, xp: gd.xp, mv: o.mv || 0, dir: o.dir || 0, water: type === 'boat' || type === 'gunboat' || type === 'cargo' };
  if (e.water) e.y = 0; if (type === 'truck' || type === 'tank') e.m.rotation.y = e.dir;
  m.position.set(x, e.y, e.z); ENEMIES.push(e); G.spawned++; return e;
}
function removeEnemy(e) { e.alive = false; scene.remove(e.m) }
function clearEnemies() { for (const e of ENEMIES) scene.remove(e.m); ENEMIES.length = 0 }
function eShot(x, z, ang, spd, f = 0, s = 1.1, o = {}) {
  const vx = M.sin(ang) * spd, vz = M.cos(ang) * spd; spd *= G.bspd;
  return ESH.add({ x, y: AIR + .6, z, vx: M.sin(ang) * spd, vz: M.cos(ang) * spd, rot: M.atan2(vx, -vz) + PI, life: o.life || 9, s0: s * 1.6, s1: s * 1.6, f0: f, sx: 1, a0: 1, a1: 1, hr: s * .26, dmg: o.dmg || 10, gr: 0, acc: o.acc || 0 });
}
const aimAt = (x, z) => M.atan2(P.x - x, P.z - z);
function fan(x, z, n, spread, spd, f, s, base) { const a0 = base ?? aimAt(x, z); for (let i = 0; i < n; i++) eShot(x, z, a0 + (n > 1 ? -spread / 2 + spread * i / (n - 1) : 0), spd, f, s) }
function ring(x, z, n, spd, f, s, off = 0) { for (let i = 0; i < n; i++) eShot(x, z, off + TAU * i / n, spd, f, s) }
function updateAir(e, dt) {
  const dK = G.diff, o = e.o; e.t += dt; const t = e.t; const ox = e.x, oz = e.z;
  switch (e.path) {
    case 'line': e.z += (o.v || 11) * dt; break;
    case 'sine': e.z += (o.v || 10) * dt; e.x = o.x0 + M.sin(t * (o.w || 1.6) + (o.ph || 0)) * (o.amp || 8); break;
    case 'swoop': { const k = M.min(1, t / 2.6); e.x = lerp(o.x0, o.x1, ease(k)); e.z += (o.v || 12) * dt * (1 - k * .5); break }
    case 'dive': if (t < .7) e.z += 8 * dt; else { if (!o.locked) { o.locked = 1; o.ax = clamp((P.x - e.x) / 1.2, -14, 14) } e.x += o.ax * dt; e.z += (20 + dK * 4) * dt } break;
    case 'hover': { const y0 = o.stop ?? -FIELD.hz * .45; if (!o.leave) { e.z = lerp(e.z, y0, M.min(1, dt * 1.4)); e.x = lerp(e.x, o.x0 + M.sin(t * .7) * (o.amp ?? 4), M.min(1, dt * 1.2)); if (t > (o.stay || 6)) o.leave = 1 } else { e.z += 13 * dt; e.x += (e.x > 0 ? 1 : -1) * 4 * dt } break }
    case 'strafe': { const y0 = o.stop ?? -FIELD.hz * .35; e.z = t < (o.stay || 7) ? lerp(e.z, y0, M.min(1, dt * 1.5)) : e.z + 16 * dt; e.x = M.sin(t * .9 + (o.ph || 0)) * (FIELD.hx - 4); break }
  }
  e.vx = (e.x - ox) / M.max(dt, 1e-3);
  e.bank = lerp(e.bank, clamp(e.vx / 25, -.6, .6), M.min(1, dt * 6));
  e.sx = e.x; e.sz = e.z; e.m.position.set(e.x, e.y, e.z); e.m.rotation.z = e.bank;
  if (e.type === 'disc') e.m.rotation.y += dt * 1.6;
  shadowOf(e.x, e.z, e.r * 1.6);
  // shooting: only while on screen and not too close to the bottom
  if (e.z > -FIELD.hz + 2 && e.z < FIELD.hz * .55 && P.alive) {
    e.fireT -= dt * (.65 + dK * .35);
    if (e.fireT <= 0) {
      const x = e.x, z = e.z + e.r * .6;
      switch (e.type) {
        case 'drone': if (M.random() < .45 + dK * .1) fan(x, z, 1, 0, 13, 0, 1.1); e.fireT = rnd(2.4, 3.6); break;
        case 'dart': e.fireT = 99; if (dK > 1.5) fan(x, z, 2, .3, 15, 4, 1.2); break;
        case 'gunship': fan(x, z, dK > 2 ? 5 : 3, .6, 14, 1, 1.15); e.fireT = rnd(1.5, 2.1); break;
        case 'bomber': ring(x, e.z, 12 + M.round(dK * 3), 10, 2, 1.25, e.t); e.fireT = 2.4; break;
        case 'disc': e.ph++; for (let i = 0; i < 3; i++) eShot(x, e.z, e.ph * .42 + i * TAU / 3, 12, 1, 1.1); e.fireT = .16; if (e.ph % 22 === 0) e.fireT = 1.6; break;
        case 'ace': { const a = aimAt(x, z); for (let i = 0; i < 3; i++) setTimeoutG(() => { if (e.alive) eShot(e.x, e.z + 1, a, 20, 4, 1.25) }, i * .09); e.fireT = rnd(1.2, 1.8); break }
        case 'heavy': { e.ph++; const k = e.ph % 3; if (k === 0) fan(x, z, 7, 1, 13, 1, 1.2); else if (k === 1) ring(x, e.z, 18, 9, 6, 1.4, e.t); else for (let i = 0; i < 4; i++) setTimeoutG(() => { if (e.alive) fan(e.x, e.z + 2, 3, .25, 18, 4, 1.2) }, i * .14); e.fireT = 1.3; break }
      }
    }
  }
  if (e.z > FIELD.hz + 10 || M.abs(e.x) > FIELD.vw / 2 + 20 || (e.t > 2 && e.z < -FIELD.hz - 30)) { removeEnemy(e); G.escaped++ }
}
function updateGround(e, dt) {
  e.t += dt;
  if (e.mv) { e.tz += M.cos(e.dir) * e.mv * dt * -1; e.x += M.sin(e.dir) * e.mv * dt; if (e.type !== 'boat' && e.type !== 'gunboat' && e.type !== 'cargo') e.y = groundY(e.x, e.tz) }
  e.z = W.s - e.tz;
  const k = FIELD.d / (FIELD.d + AIR - e.y); e.sx = e.x * k; e.sz = e.z * k;
  e.m.position.set(e.x, e.y, e.z);
  if (e.water) { e.m.rotation.y = PI - e.dir; e.m.position.y = M.sin(e.t * 2 + e.x) * .08; if (e.mv && M.random() < .4) SOFT.add({ x: e.x + rnd(-.5, .5), y: .1, z: e.z + 1.5, life: 1.2, s0: 1, s1: 2.6, f0: 7, r: .9, g: .95, b: 1, a0: .5, a1: 0, gs: 1 }) }
  if (e.top && P.alive) { if (e.type === 'radar') e.top.rotation.y += dt * 1.5; else { const a = M.atan2(P.x / FIELD.k - e.x, P.z / FIELD.k - e.z); const cur = e.top.rotation.y - e.m.rotation.y; e.top.rotation.y = e.m.rotation.y * 0 + a - e.m.rotation.y } }
  if (e.z > FIELD.vh / 2 / FIELD.k + 12) { removeEnemy(e); return }
  if (e.sz > -FIELD.hz + 1 && e.sz < FIELD.hz * .6 && M.abs(e.sx) < FIELD.hx && P.alive) {
    e.fireT -= dt * (.6 + G.diff * .4);
    if (e.fireT <= 0) {
      const x = e.sx, z = e.sz;
      switch (e.type) {
        case 'aa': fan(x, z, 2, .12, 13, 0, 1.1); e.fireT = rnd(1.8, 2.6); flash(x, AIR, z, 2); break;
        case 'quad': ring(x, z, 4 + (G.diff > 2 ? 4 : 0), 10, 3, 1.1, e.t * .7); e.fireT = 2.4; break;
        case 'tank': if (M.random() < .6) fan(x, z, 1, 0, 12, 0, 1.15); e.fireT = rnd(2.4, 3.4); break;
        case 'bunker': fan(x, z, 3, .5, 12, 0, 1.2); e.fireT = 2.6; break;
        case 'boat': if (M.random() < .5) fan(x, z, 1, 0, 12, 2, 1.1); e.fireT = rnd(2.2, 3.2); break;
        case 'gunboat': fan(x, z, 3, .4, 12, 2, 1.15); e.fireT = 2.2; break;
        default: e.fireT = 99;
      }
    }
  }
}
// small timer list that pauses with the game
const TIMERS = [];
function setTimeoutG(f, t) { TIMERS.push({ f, t }) }
function updateTimers(dt) { for (let i = TIMERS.length - 1; i >= 0; i--) { TIMERS[i].t -= dt; if (TIMERS[i].t <= 0) { const f = TIMERS[i].f; TIMERS.splice(i, 1); f() } } }

function flashEnemy(e) { if (e.flashT > 0) return; e.flashT = .05; for (const [o] of e.mats) o.material = FLASHMAT }
function unflash(e, dt) { if (e.flashT > 0) { e.flashT -= dt; if (e.flashT <= 0) for (const [o, m] of e.mats) o.material = m } }
function hitEnemy(e, d, x, z, noFx) {
  if (!e.alive) return;
  if (P.st.crit && M.random() < P.st.crit) d *= 2;
  e.hp -= d; flashEnemy(e);
  if (!noFx) sparks(x, AIR + .5, z, 2, 10, 1, .85, .5);
  if (e.hp <= 0) killEnemy(e);
}
function killEnemy(e) {
  if (!e.alive) return; removeEnemy(e);
  const big = e.air ? (e.r > 2.5 ? 1.8 : e.r > 1.8 ? 1.2 : .9) : (e.r > 2.4 ? 1.6 : 1.05);
  if (e.air) { boom(e.x, AIR + 1, e.z, big); smoke(e.x, AIR, e.z, 2, 2) }
  else { boom(e.x, e.y + .5, e.z, big, 1); smoke(e.x, e.y + .5, e.z, 3, 2.4, 1); if (e.water) for (let i = 0; i < 8; i++) SOFT.add({ x: e.x + rnd(-2, 2), y: .2, z: e.z + rnd(-2, 2), vz: 0, life: 1.4, s0: 1, s1: 4, f0: 7, r: .9, g: .95, b: 1, a0: .7, a1: 0, gs: 1 }) }
  sfx(big > 1.4 ? 'bigboom' : 'boom', big > 1.4 ? .7 : .45, rnd(.9, 1.15), .05); addTrauma(big > 1.4 ? .3 : .08); if (big > 1.4) buzz(2);
  if (e.type === 'fuel') { const k = FIELD.k; shockwave(e.x, e.y, e.z, 10, 1, .6, .2); for (const o of ENEMIES) if (o.alive && !o.air && o !== e && (o.x - e.x) ** 2 + (o.z - e.z) ** 2 < 36) setTimeoutG(() => hitEnemy(o, 40, o.sx, o.sz), .15) }
  onKill(e);
}
// a player shot hits anything it touches: air units at the air plane, ground units where the camera sees them
function shotsVsEnemies() {
  for (const p of PSH.list) {
    if (p.dead || p.kind === 'bomb') continue;
    if (p.kind === 'mis' && p.t > .25) steerMissile(p);
    if (p.acc) { const sp = M.hypot(p.vx, p.vz), ns = M.min(sp + p.acc * (1 / 60), 60); p.vx *= ns / sp; p.vz *= ns / sp; if (p.kind !== 'gun') SOFT.add({ x: p.x, y: AIR, z: p.z + .6, life: .5, s0: .6, s1: 1.4, f0: 7, r: .85, g: .85, b: .85, a0: .45, a1: 0 }) }
    if (p.z < -FIELD.hz - 4 || p.z > FIELD.hz + 4 || M.abs(p.x) > FIELD.vw / 2) { p.dead = true; continue }
    for (const e of ENEMIES) {
      if (!e.alive || (p.hit && p.hit.includes(e))) continue;
      const r = e.r + p.hr; if ((e.sx - p.x) ** 2 + (e.sz - p.z) ** 2 > r * r) continue;
      hitEnemy(e, p.dmg, p.x, p.z); G.hits++;
      if (p.splash) splash(p.x, p.z, p.splash, p.sdmg, e);
      if (p.pierce > 0) { p.pierce--; (p.hit || (p.hit = [])).push(e) } else { p.dead = true; break }
    }
    if (!p.dead && G.boss) bossShotTest(p);
  }
  // bombs land where they fall
  for (const p of PSH.list) if (p.kind === 'bomb' && !p.dead && p.t > p.life - .04) { p.dead = true; groundBlast(p.x, p.z, p.splash, p.sdmg) }
}
function steerMissile(p) {
  if (!p.tgt || !p.tgt.alive) { let best = null, bd = 1e9; for (const e of ENEMIES) { if (!e.alive || !onScreen(e) || e.sz > p.z + 4) continue; const d = (e.sx - p.x) ** 2 + (e.sz - p.z) ** 2; if (d < bd) { bd = d; best = e } } if (!best && G.boss) best = bossTarget(); p.tgt = best }
  if (!p.tgt) return;
  const sp = M.hypot(p.vx, p.vz), a = M.atan2(p.vx, -p.vz), want = M.atan2(p.tgt.sx - p.x, -(p.tgt.sz - p.z));
  let da = want - a; while (da > PI) da -= TAU; while (da < -PI) da += TAU; const na = a + clamp(da, -p.turn / 60, p.turn / 60);
  p.vx = M.sin(na) * sp; p.vz = -M.cos(na) * sp; p.rot = na;
}
function splash(x, z, r, d, skip) {
  flash(x, AIR, z, r * 2, 1, .6, .9, .2); shockwave(x, AIR, z, r * 2.2, 1, .6, .9);
  for (const e of ENEMIES) if (e.alive && e !== skip && (e.sx - x) ** 2 + (e.sz - z) ** 2 < (r + e.r) ** 2) hitEnemy(e, d, e.sx, e.sz, true);
}
function groundBlast(x, z, r, d) {
  const k = FIELD.k; boom(x / k, .5, z / k, .9, 1); sfx('boom', .35, 1.2, .05); addTrauma(.06);
  for (const e of ENEMIES) if (e.alive && !e.air && (e.sx - x) ** 2 + (e.sz - z) ** 2 < (r + e.r) ** 2) hitEnemy(e, d, e.sx, e.sz, true);
  if (G.boss && G.boss.ground) for (const pt of [...G.boss.parts, G.boss.core]) if (pt.alive && pt.on && (pt.sx - x) ** 2 + (pt.sz - z) ** 2 < (r + pt.r) ** 2) hitPart(G.boss, pt, d * .6);
}
// enemy shots vs the player (tiny hitbox), with graze
function shotsVsPlayer() {
  if (!P.alive) return;
  const gz = P.st.graze;
  for (const p of ESH.list) {
    if (p.dead) continue;
    if (p.z > FIELD.hz + 3 || p.z < -FIELD.hz - 6 || M.abs(p.x) > FIELD.vw / 2 + 3) { p.dead = true; continue }
    const d2 = (p.x - P.x) ** 2 + (p.z - P.z) ** 2, hr = .55 + p.hr;
    if (d2 < hr * hr) { if (damagePlayer(p.dmg * (G.dmgK || 1))) { p.dead = true; boom(p.x, AIR + .6, p.z, .35) } continue }
    if (gz && !p.gr && d2 < 6.5 && P.roll <= 0) { p.gr = 1; P.od = M.min(100, P.od + 1.4 * gz); FXA.add({ x: p.x, y: AIR + 1, z: p.z, life: .25, s0: .9, s1: .1, f0: 4, r: .8, g: .5, b: 1, a0: 1, a1: 0 }) }
  }
  // ramming air units hurts
  for (const e of ENEMIES) if (e.alive && e.air && (e.x - P.x) ** 2 + (e.z - P.z) ** 2 < (e.r * .8 + .8) ** 2) { if (damagePlayer(22)) hitEnemy(e, 40, e.x, e.z) }
}

// ================= pickups =================
const PICK = { cr: { f: 4, c: [1, .82, .25], s: 1.4 }, shield: { f: 2, c: [.35, .8, 1], s: 2.2 }, power: { f: 5, c: [.8, .45, 1], s: 2.4 }, bomb: { f: 4, c: [1, .45, .2], s: 2.4 }, hull: { f: 2, c: [.45, 1, .55], s: 2.2 } };
const PICKS = [];
function dropPick(type, x, z, v = 0) {
  if (PICKS.length > 90) return;
  const a = rnd(TAU), s = type === 'cr' ? rnd(4, 9) : 3;
  PICKS.push({ type, x, z, vx: M.sin(a) * s, vz: M.cos(a) * s - 4, v, t: 0 });
}
function updatePicks(dt) {
  const mr = P.st && P.st.u === 'magnet' ? 10 + P.st.ul * 2.5 : 4.5;
  for (let i = PICKS.length - 1; i >= 0; i--) {
    const k = PICKS[i]; k.t += dt; const dx = P.x - k.x, dz = P.z - k.z, d = M.hypot(dx, dz);
    if (P.alive && (d < mr || G.ending)) { const sp = 28 + k.t * 6; k.vx = dx / d * sp; k.vz = dz / d * sp }
    else { k.vx *= M.max(0, 1 - 2.5 * dt); k.vz = lerp(k.vz, W.spd * .8, M.min(1, dt * 2)) }
    k.x += k.vx * dt; k.z += k.vz * dt;
    if (P.alive && d < 1.6) { collect(k); PICKS.splice(i, 1); continue }
    if (k.z > FIELD.hz + 3 || k.t > 14) { PICKS.splice(i, 1); continue }
    const d0 = PICK[k.type], pulse = 1 + M.sin(k.t * 8) * .12;
    FXT.once({ x: k.x, y: AIR + 1.2, z: k.z, s: d0.s * pulse, f: d0.f, r: d0.c[0], g: d0.c[1], b: d0.c[2], a: 1, rot: k.t * 2 });
    if (k.type !== 'cr') FXT.once({ x: k.x, y: AIR + 1.2, z: k.z, s: d0.s * .55, f: 0, r: 1, g: 1, b: 1, a: .9 });
  }
}
function collect(k) {
  if (k.type === 'cr') { G.cr += k.v; sfx('pickup', .25, 1.6, .04) }
  else if (k.type === 'shield') { P.sh = P.shMax; sfx('shield', .6, 1.2); hint('Shield Restored') }
  else if (k.type === 'hull') { P.hp = M.min(P.hpMax, P.hp + P.hpMax * .3); sfx('pickup', .6, .8); hint('Hull Repaired') }
  else if (k.type === 'power') { P.pow = 14; sfx('boost', .5, 1.2); hint('Weapon Overcharged') }
  else if (k.type === 'bomb') { if (P.bombs < P.bombMax) { P.bombs++; S.bombs = P.bombs } else G.cr += 150; sfx('pickup', .6, 1); hint('Mega Bomb') }
  FXA.add({ x: k.x, y: AIR + 1, z: k.z, life: .25, s0: 1, s1: 3, f0: 2, r: 1, g: .9, b: .5, a0: 1, a1: 0 });
}
