
// ================= CRATE WEAPONS: darts, mortar, flamer (homing missiles live in fireRocket) =================
function shell(c, x, y, z, tx, tz, T, o) {
 const m = new THREE.Mesh(o.geo || rkGeo, rkMat), fl = new THREE.Sprite(rkFl); fl.scale.set(1.2, 1.2, 1); fl.position.set(-.6, 0, 0); m.add(fl); SC.add(m);
 const ty = hgt(tx, tz) + .5, r = Object.assign({x, y, z, t: T + 1.5, o: c, m}, o);
 if (o.grav) { r.vx = (tx - x) / T; r.vz = (tz - z) / T; r.vy = (ty - y + .5 * GRAV * T * T) / T } RK.push(r); return r }
function fireWeapon(c, combo) {
 if (!c.alive || !G.guns) return 0; let k = c.ws; if (k === 'hm' ? c.rk <= 0 : (c.am[k] || 0) <= 0) { autoSel(c); k = c.ws; if (k === 'hm' ? c.rk <= 0 : (c.am[k] || 0) <= 0) return 0 }
 if ((c.wT || 0) > G.t) return 0; const have = k === 'hm' ? c.rk : c.am[k]; if (combo && have < 3) combo = 0;
 const tg = lockOn(c, .5, 110), f = fwd(c, _f), [[x0, z0, y0], [x1, z1]] = muzzles(c), mx = (x0 + x1) / 2, mz = (z0 + z1) / 2, my = c.y + y0 + .4;
 if (k === 'hm') { if (combo) { c.rk -= 3; for (const s of [-.35, 0, .35]) fireRocket(c, s, 1); comboSay(c, 'SWARM') } else fireRocket(c) ; c.wT = G.t + .4 }
 else if (k === 'dt') { const fan = combo ? [-.24, -.12, 0, .12, .24] : [-.04, .04]; c.am.dt -= combo ? 3 : 1;
  for (const s of fan) { const ca = M.cos(s), sa = M.sin(s), dx = f.x * ca - f.z * sa, dz = f.x * sa + f.z * ca; shell(c, mx, my, mz, 0, 0, 1, {vx: dx * 70 + c.vx, vy: 0, vz: dz * 70 + c.vz, homing: 0, vmax: 80, dmg: combo ? 24 : 28, sz: .85, how: combo ? 'total' : 'boom'}) }
  sfx.rocket(); if (combo) comboSay(c, 'FAN'); c.wT = G.t + .35 }
 else if (k === 'mo') { const tx = tg ? tg.x + tg.vx * 1.1 : c.x + f.x * 30, tz = tg ? tg.z + tg.vz * 1.1 : c.z + f.z * 30; c.am.mo -= combo ? 3 : 1;
  const pts = combo ? [[0, 0], [4, 2], [-3, -4]] : [[0, 0]]; pts.forEach(([ox, oz], n) => setTimeout(() => { if (G && c.alive) shell(c, mx, my + .6, mz, tx + ox, tz + oz, 1.1, {grav: 1, dmg: 40, sz: 1.25, how: combo ? 'total' : 'boom'}) }, n * 160));
  tone(140, .25, 'square', .07, -60); noise(.25, .2, 700, 'lowpass', 150); if (combo) comboSay(c, 'BARRAGE'); c.wT = G.t + .7 }
 else if (k === 'fl') { if (combo) { c.am.fl -= 3; fireRing(c); comboSay(c, 'FIRE RING'); c.wT = G.t + .8 } else return 0 }
 if (c.me) buzz(15); return 1 }
function comboSay(c, t) { if (c.me) { say(t, 1, 'good'); sub('Combo attack') } }
function autoSel(c) { if (c.ws !== 'hm' ? (c.am[c.ws] || 0) > 0 : c.rk > 0) return; for (const k of WORD) if (k === 'hm' ? c.rk > 0 : c.am[k] > 0) { c.ws = k; return } }
function cycleW(c) { const i = WORD.indexOf(c.ws); for (let n = 1; n <= 4; n++) { const k = WORD[(i + n) % 4]; if (k === 'hm' ? c.rk > 0 : c.am[k] > 0) { c.ws = k; return } } }
// the flamer: hold the weapon button, short and nasty, sets cars alight
function flame(c, dt) {
 if (!c.alive || c.ws !== 'fl' || c.am.fl <= 0) return; c.am.fl = M.max(0, c.am.fl - dt); const f = fwd(c, _f), [[x0, z0, y0], [x1, z1]] = muzzles(c), mx = (x0 + x1) / 2, mz = (z0 + z1) / 2, my = c.y + y0;
 for (let i = 0; i < 3; i++) { const s = rnd(18, 24), a = rnd(-.2, .2), dx = f.x * M.cos(a) - f.z * M.sin(a), dz = f.x * M.sin(a) + f.z * M.cos(a); PADD.add(mx, my, mz, dx * s + c.vx, rnd(.5, 2), dz * s + c.vz, rnd(.3, .45), rnd(.5, .9), 3.2, 1, rnd(.4, .7), .12, .85, -1, 1.2) }
 for (const o of G.cars) { if (o === c || !o.alive) continue; const dx = o.x - mx, dz = o.z - mz, d = M.hypot(dx, dz); if (d > 10) continue; if ((dx * f.x + dz * f.z) / (d || 1) < .82) continue; hurt(o, 20 * dt, c, 'gun'); o.burn = M.max(o.burn || 0, 2.5); o.burnBy = c }
 if (M.random() < .3 && camDist2(c.x, c.z) < 1600) noise(.12, c.me ? .05 : .02, 900, 'bandpass') }
function fireRing(c) { for (let i = 0; i < 60; i++) { const a = i / 60 * TAU; PADD.add(c.x + M.cos(a) * 2, c.y + .6, c.z + M.sin(a) * 2, M.cos(a) * 14, rnd(1, 3), M.sin(a) * 14, .55, 1.3, 3, 1, .5, .12, .9, -1, 1.6) }
 for (const o of G.cars) { if (o === c || !o.alive) continue; const d = M.hypot(o.x - c.x, o.z - c.z); if (d < 9) { hurt(o, 22 * (1 - d / 12), c, 'total'); o.burn = 4; o.burnBy = c } } sfx.boom(.6); flashLight(c.x, c.y, c.z, 1, 0xff7a1a) }
// cluster bomb: the special for the little cars
function clusterBurst(r) { explode(r.x, r.y, r.z, .9, r.o, 22, null, 'total'); for (let k = 0; k < 6; k++) { const a = k / 6 * TAU + rnd(-.3, .3), d = rnd(4, 8); const tx = r.x + M.cos(a) * d, tz = r.z + M.sin(a) * d; setTimeout(() => { if (G) explode(tx, hgt(tx, tz) + .3, tz, .75, r.o, 18, null, 'total') }, 250 + k * 90) } }

// ================= SIGNATURE SPECIALS =================
const ZONES = [];   // fire patches and oil slicks on the ground
const zoneGeo = new THREE.CircleGeometry(1, 20).rotateX(-M.PI / 2), oilMat = new THREE.MeshStandardMaterial({color: '#050505', roughness: .05, metalness: .8, transparent: true, opacity: .85, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4});
const ringM = new THREE.Mesh(new THREE.RingGeometry(.85, 1, 48).rotateX(-M.PI / 2), new THREE.MeshBasicMaterial({color: '#fff', transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide}));
const RINGS = [];
function ringFx(x, y, z, col, R, T = .6) { const m = ringM.clone(); m.material = ringM.material.clone(); m.material.color.set(col); m.position.set(x, y + .3, z); SC.add(m); RINGS.push({m, t: 0, T, R}) }
function special(c) {
 if (!c.alive || !G.guns || c.spN <= 0 || (c.spT || 0) > G.t) return 0; c.spN--; c.spT = G.t + 1.2; const k = c.spK, f = fwd(c, _f);
 if (c.me) { say(SPX[k][0].toUpperCase(), 1.2, 'good'); buzz(40) }
 if (k === 'shock') { ringFx(c.x, c.y, c.z, '#ffd23f', 14); dust(c.x, c.y, c.z, 30, 2); shake(c.me ? .9 : .3); sfx.boom(.9); flashLight(c.x, c.y, c.z, 1, 0xffd080);
  for (const o of G.cars) { if (o === c) continue; const dx = o.x - c.x, dz = o.z - c.z, d = M.hypot(dx, dz); if (d > 13) continue; const k2 = 1 - d / 13; if (o.alive) hurt(o, 12 + 30 * k2, c, 'total'); o.vx += dx / (d || 1) * 22 * k2; o.vz += dz / (d || 1) * 22 * k2; o.vy = 7 * k2 + 2; o.air = 1; o.airT = 0; o.w += rnd(-4, 4) * k2 }
  for (const p of PROPS) { const d = M.hypot(p.x - c.x, p.z - c.z); if (d < 14 && p.on) { p.vx += (p.x - c.x) / d * 16; p.vz += (p.z - c.z) / d * 16; p.vy = 7; p.air = 1; if (p.k === 'barrel') { p.lit = .3; p.by = c } } } }
 else if (k === 'emp') { ringFx(c.x, c.y, c.z, '#2fd0ff', 24, .8); flashLight(c.x, c.y, c.z, 1.2, 0x2fd0ff); if (!smp('emp', .8)) tone(900, .4, 'sawtooth', .06, -800);
  for (const o of G.cars) { if (o === c || !o.alive) continue; if (M.hypot(o.x - c.x, o.z - c.z) < 24) { o.emp = 3; hurt(o, 12, c, 'total'); for (let i = 0; i < 12; i++) PADD.add(o.x + rnd(-1, 1), o.y + rnd(.5, 1.5), o.z + rnd(-1, 1), rnd(-3, 3), rnd(1, 3), rnd(-3, 3), .4, .3, 0, .4, .8, 1, 1) } } }
 else if (k === 'rail') { const [[x0, z0, y0], [x1, z1]] = muzzles(c), mx = (x0 + x1) / 2, mz = (z0 + z1) / 2, my = c.y + y0, tg = lockOn(c, .25, 90); let ax = f.x, az = f.z; if (tg) { const l = M.hypot(tg.x - c.x, tg.z - c.z); ax = (tg.x - c.x) / l; az = (tg.z - c.z) / l }
  let len = 90; for (let s = 1; s < 90; s += 1) if (sdf(mx + ax * s, mz + az * s) < 0) { len = s; break }
  for (const o of G.cars) { if (o === c || !o.alive) continue; const t = segObb(o, mx, mz, mx + ax * len, mz + az * len); if (t !== null) { hurt(o, 55, c, 'total'); o.vx += ax * 9; o.vz += az * 9; sparks(o.x, o.y + 1, o.z, 20, ax, az) } }
  const b = beamM.clone(); b.material = beamM.material.clone(); b.material.color.set('#c8f4ff'); b.position.set(mx, my, mz); _d.set(ax, 0, az); _q.setFromUnitVectors(_u, _d); b.quaternion.copy(_q); b.scale.set(len, 3, 3); SC.add(b); RINGS.push({m: b, t: 0, T: .45, beam: 1});
  for (let s = 0; s < len; s += 1.5) PADD.add(mx + ax * s, my, mz + az * s, rnd(-.5, .5), rnd(.5, 1.5), rnd(-.5, .5), rnd(.3, .6), .5, 0, .6, .9, 1, .8); flashLight(mx + ax * 6, my, mz + az * 6, 1, 0x9fe8ff); if (!smp('las2', .8, .6)) tone(300, .5, 'sawtooth', .08, 900); shake(c.me ? .4 : .1) }
 else if (k === 'ram') { c.ramT = 4; c.shield = 4; c.tank = c.ph.tank; ringFx(c.x, c.y, c.z, '#ff4a3a', 6, .4); sfx.turbo() }
 else if (k === 'napalm') { c.napT = 3.2 }
 else if (k === 'oil') { for (let n = 0; n < 4; n++) { const [x, z] = toWorld(c, -c.L - 1.5 - n * 2.2, rnd(-1.5, 1.5)); zoneAdd('oil', x, z, rnd(2.2, 3), 22, c) } sfx.drop() }
 else if (k === 'cluster') { const tg = lockOn(c, .6, 70), tx = tg ? tg.x + tg.vx : c.x + f.x * 28, tz = tg ? tg.z + tg.vz : c.z + f.z * 28; const [[x0, z0, y0]] = muzzles(c); shell(c, x0, c.y + y0 + .8, z0, tx, tz, 1.2, {grav: 1, cluster: 1, dmg: 22}); tone(160, .25, 'square', .07, -60) }
 return 1 }
function zoneAdd(k, x, z, r, t, by) { const m = new THREE.Mesh(zoneGeo, k === 'oil' ? oilMat : new THREE.MeshBasicMaterial({map: glowTex, color: '#ff6a1a', transparent: true, blending: THREE.AdditiveBlending, depthWrite: false})); m.scale.setScalar(r); m.position.set(x, hgt(x, z) + .05, z); SC.add(m); ZONES.push({k, x, z, r, t, T: t, by, m}) }
function v8Step(dt) {
 for (let i = RINGS.length - 1; i >= 0; i--) { const r = RINGS[i]; r.t += dt; const k = r.t / r.T; if (r.beam) { r.m.material.opacity = 1 - k; r.m.scale.y = r.m.scale.z = 3 * (1 - k) + .2 } else { r.m.scale.setScalar(.5 + r.R * k); r.m.material.opacity = 1 - k } if (k >= 1) { SC.remove(r.m); RINGS.splice(i, 1) } }
 for (let i = ZONES.length - 1; i >= 0; i--) { const z = ZONES[i]; z.t -= dt; if (z.k === 'fire' && M.random() < .35) fire(z.x + rnd(-z.r, z.r) * .6, hgt(z.x, z.z) + .2, z.z + rnd(-z.r, z.r) * .6, .9);
  if (z.k === 'oil') z.m.material.opacity = .85 * M.min(1, z.t / 3); else z.m.material.opacity = .5 * M.min(1, z.t);
  for (const c of G.cars) { if (!c.alive || c.air || c.hover > 0) continue; if ((c.x - z.x) ** 2 + (c.z - z.z) ** 2 > (z.r + .6) ** 2) continue;
   if (z.k === 'oil') { if (c !== z.by || G.t - (c.spT || 0) > .4) { c.slick = .9; c.lastHit = c !== z.by ? {by: z.by, t: G.t, how: 'total'} : c.lastHit } } else if (c !== z.by) { hurt(c, 16 * dt, z.by, 'total'); c.burn = M.max(c.burn || 0, 1.5); c.burnBy = z.by } }
  if (z.t <= 0) { SC.remove(z.m); ZONES.splice(i, 1) } }
 for (const c of G.cars) {
  if (c.napT > 0) { c.napT -= dt; c.napD = (c.napD || 0) - dt; if (c.napD <= 0) { c.napD = .12; const [x, z] = toWorld(c, -c.L - .8, 0); zoneAdd('fire', x, z, 1.4, 5, c) } }
  if (c.ramT > 0) { c.ramT -= dt; if (M.random() < .6) { const [x, z] = toWorld(c, c.L + .3, rnd(-c.Wd, c.Wd)); PADD.add(x, c.y + .7, z, c.vx, 0, c.vz, .15, .9, 0, 1, .25, .15, .9) } }
  if (c.burn > 0 && c.alive) { c.burn -= dt; hurt(c, 6 * dt, c.burnBy || null, 'fire'); if (M.random() < .5) fire(c.x + rnd(-1, 1), c.y + c.Hh * .6, c.z + rnd(-1, 1), .7) }
  if (c.slick > 0) c.slick -= dt;
  if (c.hover > 0) { c.hover -= dt; if (c.hover <= 0 && c.me) say('HOVER GONE', .8, 'bad') }
  if (c.tread > 0) { c.tread -= dt; if (c.tread <= 0 && c.me) say('TREADS GONE', .8, 'bad') }
  hoverVis(c, dt) }
 salvStep(dt);
}
// hover: wheels fold flat, a blue cushion underneath, lava does nothing
function hoverVis(c, dt) { const on = c.hover > 0; c.hk = clamp((c.hk || 0) + (on ? dt : -dt) * 3, 0, 1); if (!c.hk && !c.hoverG) return;
 if (!c.hoverG) { const g = new THREE.Sprite(new THREE.SpriteMaterial({map: glowTex, color: '#2fd0ff', blending: THREE.AdditiveBlending, depthWrite: false, transparent: true})); g.scale.set(c.L * 2.6, c.Wd * 3, 1); c.mesh.add(g); c.hoverG = g }
 c.hoverG.visible = c.hk > 0; c.hoverG.material.opacity = c.hk * (.6 + .3 * M.sin(G.t * 20)); for (const w of c.md.wheels) w.piv.rotation.x = (w.bend || 0) + (w.z > 0 ? 1 : -1) * c.hk * M.PI / 2;
 c.md.body.position.y = c.hk * (.45 + M.sin(G.t * 4 + c.i) * .08) }

// ================= SALVAGE =================
const salvTex = cvTex(64, 64, (g) => { g.translate(32, 32); g.fillStyle = '#c9ccd0'; for (let i = 0; i < 8; i++) { g.rotate(TAU / 8); g.fillRect(-5, -26, 10, 12) } g.beginPath(); g.arc(0, 0, 17, 0, 7); g.fill(); g.fillStyle = '#ffd23f'; g.beginPath(); g.arc(0, 0, 11, 0, 7); g.fill(); g.fillStyle = '#5a4a1a'; g.beginPath(); g.arc(0, 0, 5, 0, 7); g.fill() });
const SALV = [], salvMat = new THREE.SpriteMaterial({map: salvTex, depthWrite: false, transparent: true});
function dropSalvage(c, n) { for (let k = 0; k < n; k++) { const s = new THREE.Sprite(salvMat); s.scale.set(1.1, 1.1, 1); SC.add(s); const a = rnd(TAU), v = rnd(3, 7); SALV.push({x: c.x, z: c.z, y: c.y + 1.5, vx: M.cos(a) * v, vz: M.sin(a) * v, vy: rnd(5, 9), t: 25, s, big: n > 1}) } }
function salvStep(dt) {
 for (let i = SALV.length - 1; i >= 0; i--) { const p = SALV[i]; p.t -= dt; p.vy -= GRAV * dt; p.x += p.vx * dt; p.z += p.vz * dt; p.y += p.vy * dt; const gh = hgt(p.x, p.z) + .8; if (p.y < gh) { p.y = gh; p.vy = M.abs(p.vy) > 2 ? -p.vy * .4 : 0; p.vx *= .6; p.vz *= .6 } if (sdf(p.x, p.z) < 1) { sdfN(p.x, p.z, _n); p.x += _n.x; p.z += _n.z; p.vx = p.vz = 0 }
  p.s.position.set(p.x, p.y + M.sin(G.t * 4 + i) * .12, p.z); p.s.material.rotation = G.t * 2; let got = null;
  if (p.vy === 0 || p.t < 24) for (const c of G.cars) if (c.alive && (c.x - p.x) ** 2 + (c.z - p.z) ** 2 < 7) { got = c; break }
  if (got || p.t <= 0) { SC.remove(p.s); SALV.splice(i, 1); if (got) salvGet(got) } } }
function salvGet(c) { c.salv = (c.salv || 0) + 10; if (c.me) { G.salv = c.salv; sfx.pick(); popTxt(c, 'SALVAGE +10', '#ffd23f') }
 if (c.salv >= (c.salvLv || 0) * 50 + 50) { c.salvLv = (c.salvLv || 0) + 1; c.hpMax *= 1.12; c.hp = M.min(c.hpMax, c.hp + c.hpMax * .2); c.ph = Object.assign({}, c.ph, {gun: c.ph.gun * 1.1, ram: c.ph.ram * 1.1});
  if (c.me) { say('SALVAGE UPGRADE ' + c.salvLv, 1.6, 'good'); sub('Tougher, harder hitting, partly repaired'); sfx.rank() } } }

// ================= PICKUPS: repair, mystery crates, special crates, hover, treads, nitro, cash =================
const PU = [], PUK = {fix: ['#3fdc6a', '+', 'Repair'], wpn: ['#c98a3a', '?', 'Weapon Crate'], sp: ['#5aa83a', 'S', 'Special'], hover: ['#2fd0ff', 'H', 'Hover'], tread: ['#c04bff', 'T', 'Snow Treads'], boost: ['#4a8fff', 'N', 'Nitro'], cash: ['#ffd23f', '$', 'Cash']};
const puTex = {}; for (const k in PUK) puTex[k] = cvTex(128, 128, (g) => { const c = PUK[k][0], crate = k === 'wpn' || k === 'sp';
 if (crate) { g.fillStyle = k === 'wpn' ? '#6a4520' : '#2f5a1e'; g.fillRect(14, 14, 100, 100); g.strokeStyle = c; g.lineWidth = 8; g.strokeRect(18, 18, 92, 92); g.beginPath(); g.moveTo(18, 18); g.lineTo(110, 110); g.moveTo(110, 18); g.lineTo(18, 110); g.lineWidth = 5; g.globalAlpha = .4; g.stroke(); g.globalAlpha = 1 }
 else { g.fillStyle = '#0b0c0e'; g.beginPath(); g.arc(64, 64, 52, 0, 7); g.fill(); g.lineWidth = 9; g.strokeStyle = c; g.stroke() }
 g.fillStyle = crate ? '#fff' : c; g.font = '900 60px "Russo One",Arial Black'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = 6; g.strokeStyle = '#000'; if (crate) g.strokeText(PUK[k][1], 64, 68); g.fillText(PUK[k][1], 64, 68) });
function buildPickups(guns) {
 for (const p of PU) SC.remove(p.g); PU.length = 0; for (const s of SALV) SC.remove(s.s); SALV.length = 0; for (const z of ZONES) SC.remove(z.m); ZONES.length = 0; for (const r of RINGS) SC.remove(r.m); RINGS.length = 0;
 const ks = guns ? ['fix', 'fix', 'wpn', 'wpn', 'wpn', 'wpn', 'sp', 'boost', 'cash', AR.lava.length ? 'hover' : AR.ice ? 'tread' : pick(['hover', 'tread']), 'hover'] : ['fix', 'fix', 'boost', 'boost', 'cash', 'cash', AR.lava.length || M.random() < .5 ? 'hover' : 'tread'];
 ks.forEach((k, i) => { let x, z, t = 0; do { const a = i / ks.length * TAU + rnd(-.3, .3), r = rnd(.25, .65) * (ext() - (AR.bank || 0)); x = M.cos(a) * r; z = M.sin(a) * r } while ((inLava(x, z) || STAT.some(o => (o.x - x) ** 2 + (o.z - z) ** 2 < (o.r + 2) ** 2) || hRamp(x, z) > 0) && t++ < 40);
  const g = new THREE.Group(), s = new THREE.Sprite(new THREE.SpriteMaterial({map: puTex[k], depthWrite: false, transparent: true})); s.scale.set(1.6, 1.6, 1); s.position.y = 1.4; g.add(s);
  const gl = new THREE.Sprite(new THREE.SpriteMaterial({map: glowTex, color: PUK[k][0], blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: .7})); gl.scale.set(3.6, 3.6, 1); gl.position.y = 1.4; g.add(gl);
  const ring = new THREE.Mesh(new THREE.RingGeometry(.9, 1.15, 32).rotateX(-M.PI / 2), new THREE.MeshBasicMaterial({color: PUK[k][0], transparent: true, opacity: .8, blending: THREE.AdditiveBlending, depthWrite: false})); ring.position.y = .06; g.add(ring);
  g.position.set(x, hgt(x, z), z); SC.add(g); PU.push({k, x, z, g, s, t: 0}) }) }
function puStep(dt) {
 for (const p of PU) { if (p.t > 0) { p.t -= dt; p.g.visible = p.t <= 0; continue } p.s.position.y = 1.4 + M.sin(G.t * 3 + p.x) * .18;
  for (const c of G.cars) { if (!c.alive || (c.x - p.x) ** 2 + (c.z - p.z) ** 2 > 5.5) continue; if (c.ai && p.k === 'cash') continue; let ok = 1, txt = PUK[p.k][2];
   if (p.k === 'fix') { if (c.hp >= c.hpMax * .98) ok = 0; else c.hp = M.min(c.hpMax, c.hp + c.hpMax * .3) }
   else if (p.k === 'wpn') { const r = M.random(), k = r < .3 ? 'hm' : r < .55 ? 'dt' : r < .78 ? 'mo' : r < .92 ? 'fl' : 'mn'; if (k === 'hm') c.rk += 3; else if (k === 'mn') c.mn += 3; else c.am[k] = (c.am[k] || 0) + WPN[k].a; if (k !== 'mn') c.ws = k; txt = k === 'mn' ? 'MINES +3' : WPN[k].n.toUpperCase() + ' +' + (k === 'hm' ? 3 : WPN[k].a) }
   else if (p.k === 'sp') { if (c.spN >= 3) ok = 0; else { c.spN = 3; txt = SPX[c.spK][0] + ' x3' } }
   else if (p.k === 'hover') c.hover = 20; else if (p.k === 'tread') c.tread = 25; else if (p.k === 'boost') c.tank = c.ph.tank; else if (p.k === 'cash') G.cashPick = (G.cashPick || 0) + 250;
   if (!ok) continue; p.t = p.k === 'hover' || p.k === 'tread' ? 26 : 14; p.g.visible = false; if (c.me) { sfx.pick(); popTxt(c, txt.toUpperCase() + (p.k === 'cash' ? ' +$250' : p.k === 'fix' ? ' +30%' : ''), PUK[p.k][0]) } break } }
}
// AI drivers use the arsenal too
function aiWeapons(c, ai, t, d, ang) {
 if (!G.guns || !t) return;
 if (G.t > (ai.wpT || 0) && M.abs(ang) < .45 && d < 60 && d > 7) { autoSel(c); const have = c.ws === 'hm' ? c.rk : c.am[c.ws] || 0;
  if (have > 0) { if (c.ws === 'fl') { if (d < 10) ai.flame = .8 } else fireWeapon(c, have >= 4 && M.random() < .3 * ai.skill); ai.wpT = G.t + rnd(3, 7) / ai.aggr } }
 if (ai.flame > 0) { ai.flame -= 1 / 60; flame(c, 1 / 60) }
 if (c.spN > 0 && G.t > ai.spT) { const k = c.spK, near = d < (k === 'shock' ? 11 : k === 'emp' ? 20 : k === 'rail' ? 70 : 40);
  const ok = k === 'rail' || k === 'cluster' ? M.abs(ang) < .15 : k === 'oil' || k === 'napalm' ? M.abs(ang) > 2.4 && d < 18 : k === 'ram' ? M.abs(ang) < .2 && d < 30 : near;
  if (ok && near) { special(c); ai.spT = G.t + rnd(8, 16) / ai.aggr } }
 // low on health: go for a repair
 if (c.hp < c.hpMax * .35 && !ai.fixGo) { let best = null, bd = 45; for (const p of PU) if (p.k === 'fix' && p.t <= 0) { const dd = M.hypot(p.x - c.x, p.z - c.z); if (dd < bd) { bd = dd; best = p } } if (best) { ai.fixGo = best; ai.fixT = 6 } }
}
