
// ================= SHARED WEAPON BITS =================
function shell(c, x, y, z, tx, tz, T, o) {
 const m = new THREE.Mesh(o.geo || rkGeo, o.mat || rkMat), fl = new THREE.Sprite(o.fl || rkFl); fl.scale.set(2.2, 2.2, 1); fl.position.set(-.6, 0, 0); m.add(fl); if (o.scale) m.scale.setScalar(o.scale); SC.add(m);
 const ty = hgt(tx, tz) + .5, r = Object.assign({x, y, z, t: T + 1.5, o: c, m}, o);
 if (o.grav) { r.vx = (tx - x) / T; r.vz = (tz - z) / T; r.vy = (ty - y + .5 * GRAV * T * T) / T } RK.push(r); return r }
function fireMissile(c, combo) {
 if (!c.alive || !G.guns || c.rk <= 0 || (c.wT || 0) > G.t) return 0; if (combo && c.rk < 3) combo = 0;
 if (combo) { c.rk -= 3; for (const s of [-.4, 0, .4]) fireRocket(c, s, 1); if (c.me) { say('SWARM', 1, 'good'); sub('Combo: three missiles') } } else fireRocket(c);
 c.wT = G.t + .35; if (c.me) buzz(15); return 1 }
function clusterBurst(r) { explode(r.x, r.y, r.z, .9, r.o, 20, null, 'total'); for (let k = 0; k < 6; k++) { const a = k / 6 * TAU + rnd(-.3, .3), d = rnd(4, 8); const tx = r.x + M.cos(a) * d, tz = r.z + M.sin(a) * d; setTimeout(() => { if (G) explode(tx, hgt(tx, tz) + .3, tz, .75, r.o, 16, null, 'total') }, 250 + k * 90) } }
function flame(c, dt, range = 14, dps = 30) {
 const f = fwd(c, _f), [[x0, z0, y0], [x1, z1]] = muzzles(c), mx = (x0 + x1) / 2, mz = (z0 + z1) / 2, my = c.y + y0;
 for (let i = 0; i < 5; i++) { const s = rnd(22, 30), a = rnd(-.22, .22), dx = f.x * M.cos(a) - f.z * M.sin(a), dz = f.x * M.sin(a) + f.z * M.cos(a); PFLM.add(mx, my, mz, dx * s + c.vx, rnd(.5, 2.5), dz * s + c.vz, rnd(.35, .5), rnd(1.2, 2), 7, 1, rnd(.5, .8), .2, .9, -1, 1.2) }
 lightAt(mx + f.x * 4, my + .6, mz + f.z * 4, 0xff7a1a, 70, .12, c); fx('flame', c.me ? .9 : .6 * dv(c.x, c.z), 1, .95);
 for (const o of G.cars) { if (o === c || !o.alive) continue; const dx = o.x - mx, dz = o.z - mz, d = M.hypot(dx, dz); if (d > range) continue; if ((dx * f.x + dz * f.z) / (d || 1) < .8) continue; hurt(o, dps * dt, c, 'total'); o.burn = M.max(o.burn || 0, 2.5); o.burnBy = c }
 }

// ================= EFFECT HELPERS =================
const ZONES = [];
const zoneGeo = new THREE.CircleGeometry(1, 24).rotateX(-M.PI / 2), oilMat = new THREE.MeshStandardMaterial({color: '#050505', roughness: .05, metalness: .8, transparent: true, opacity: .85, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4});
const ringM = new THREE.Mesh(new THREE.RingGeometry(.85, 1, 48).rotateX(-M.PI / 2), new THREE.MeshBasicMaterial({color: '#fff', transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false}));
const RINGS = [];
function ringFx(x, y, z, col, R, T = .6, face) { const m = ringM.clone(); m.material = ringM.material.clone(); m.material.color.set(col); m.position.set(x, y + .3, z); if (face !== undefined) m.rotation.set(0, face, M.PI / 2); SC.add(m); RINGS.push({m, t: 0, T, R}) }
function zoneAdd(k, x, z, r, t, by) { const col = k === 'acid' ? '#6aff2a' : k === 'strip' ? '#cfd6de' : '#ff6a1a'; const m = new THREE.Mesh(zoneGeo, k === 'oil' ? oilMat : new THREE.MeshBasicMaterial({map: glowTex, color: col, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false})); m.scale.setScalar(r); m.position.set(x, hgt(x, z) + .05, z); SC.add(m); ZONES.push({k, x, z, r, t, T: t, by, m}) }
function beamFx(x0, y0, z0, x1, y1, z1, col, w, T) { const dx = x1 - x0, dy = y1 - y0, dz = z1 - z0, len = M.hypot(dx, dy, dz) || .01, b = beamM.clone(); b.material = beamM.material.clone(); b.material.color.set(col); b.material.toneMapped = false;
 b.position.set(x0, y0, z0); _d.set(dx / len, dy / len, dz / len); _q.setFromUnitVectors(_u, _d); b.quaternion.copy(_q); b.scale.set(len, w, w); SC.add(b); RINGS.push({m: b, t: 0, T, beam: w}); return b }
function bolt(x0, y0, z0, x1, y1, z1, col) { const mx = (x0 + x1) / 2 + rnd(-1.5, 1.5), my = (y0 + y1) / 2 + rnd(.5, 2), mz = (z0 + z1) / 2 + rnd(-1.5, 1.5);
 for (const [ax, ay, az, bx, by, bz] of [[x0, y0, z0, mx, my, mz], [mx, my, mz, x1, y1, z1]]) for (let n = 0; n < 2; n++) { const dx = bx - ax, dy = by - ay, dz = bz - az, len = M.hypot(dx, dy, dz) || .01, m = new THREE.Mesh(mfGeo, boltMat.clone()); m.material.color.set(n ? '#ffffff' : col);
  m.position.set(ax, ay, az); _d.set(dx / len, dy / len, dz / len); _q.setFromUnitVectors(_u, _d); _qr.setFromAxisAngle(_u, rnd(TAU)); m.quaternion.copy(_q).multiply(_qr); const w = n ? 2.2 : 4; m.scale.set(len, w, w); SC.add(m); RINGS.push({m, t: 0, T: n ? .22 : .34, beam: w}) }
 burst(x1, y1, z1, 3.5, .7, .6, 1, .2); lightAt(x1, y1 + .5, z1, col, 80, .25) }
const enemies = c => G.cars.filter(o => o !== c && o.alive && !(o.ghost > 0) && (G.mode !== 'survival' || c.me || o.me));
function cone(c, range, cosMin, back) { const f = fwd(c, _f), s = back ? -1 : 1, out = []; for (const o of enemies(c)) { const dx = o.x - c.x, dz = o.z - c.z, d = M.hypot(dx, dz); if (d > range) continue; if ((dx * f.x + dz * f.z) * s / (d || 1) < cosMin) continue; out.push([o, d, dx / (d || 1), dz / (d || 1)]) } return out }
function throwCar(o, dx, dz, sp, up) { o.vx += dx * sp; o.vz += dz * sp; if (up) { o.vy = M.max(o.vy, up); o.air = 1; o.airT = 0; o.rollV = (o.rollV || 0) + rnd(-1, 1) * up * .5 } o.w += rnd(-3, 3) }
const bagGeo = new THREE.SphereGeometry(.42, 10, 8), bagMat = new THREE.MeshStandardMaterial({color: '#2a3a1a', roughness: .7}), crateGeo = new THREE.BoxGeometry(1.3, 1.3, 1.3), crateMat = new THREE.MeshStandardMaterial({color: '#6a7078', metalness: .8, roughness: .35});
const glob = new THREE.SphereGeometry(.38, 10, 8), acidMat = new THREE.MeshBasicMaterial({color: '#7dff3a', toneMapped: false});
const holeM = new THREE.MeshBasicMaterial({color: '#000'});

// ================= THE 25 SPECIALS =================
function special(c) {
 if (!c.alive || !G.guns || c.spCD > 0) return 0; const sp = spOf(c.i), k = sp[0], f = fwd(c, _f), col = sp[4];
 c.spCD = c.spMax; if (c.me) { say(sp[1].toUpperCase(), 1.1, 'good'); buzz(40) }
 const tg = lockOn(c, .55, 90), [[x0, z0, y0], [x1, z1]] = muzzles(c), mx = (x0 + x1) / 2, mz = (z0 + z1) / 2, my = c.y + y0 + .3;
 const aim = () => { if (tg) { const l = M.hypot(tg.x - c.x, tg.z - c.z) || 1; return [(tg.x - c.x) / l, (tg.z - c.z) / l] } return [f.x, f.z] };
 const tgtPt = (d = 28, lead = 1) => tg ? [tg.x + tg.vx * lead, tg.z + tg.vz * lead] : [c.x + f.x * d, c.z + f.z * d];
 lightAt(c.x, c.y + 1.6, c.z, col, 90, .35); fx(SPS[k], c.me ? 1 : .85 * dv(c.x, c.z), 1, .1); ringFx(c.x, c.y, c.z, col, 3.5, .3);
 if (k === 'oil') { for (let n = 0; n < 4; n++) { const [x, z] = toWorld(c, -c.L - 1.5 - n * 2.2, rnd(-1.5, 1.5)); zoneAdd('oil', x, z, rnd(2.3, 3.1), 22, c) } }
 else if (k === 'blink') { let d = 18; while (d > 4 && sdf(c.x + f.x * d, c.z + f.z * d) < 3) d -= 1; const nx = c.x + f.x * d, nz = c.z + f.z * d;
  for (const o of enemies(c)) if (segObb(o, c.x, c.z, nx, nz) !== null) { hurt(o, 34, c, 'total'); const sd = side(c, _s), sg = M.sign((o.x - c.x) * sd.x + (o.z - c.z) * sd.z) || 1; throwCar(o, sd.x * sg, sd.z * sg, 14, 5) }
  for (let s = 0; s < d; s += .7) PADD.add(c.x + f.x * s, c.y + 1, c.z + f.z * s, 0, rnd(1), 0, rnd(.3, .6), 1.8, -1, 1, .25, .2, .9);
  ringFx(c.x, c.y, c.z, col, 5, .35); c.x = nx; c.z = nz; c.y = hgt(nx, nz); ringFx(nx, c.y, nz, col, 6, .45); }
 else if (k === 'freeze') { for (let i = 0; i < 70; i++) { const a = rnd(-.35, .35), s = rnd(14, 26), dx = f.x * M.cos(a) - f.z * M.sin(a), dz = f.x * M.sin(a) + f.z * M.cos(a); PADD.add(mx, my, mz, dx * s + c.vx, rnd(-.5, 2), dz * s + c.vz, rnd(.4, .7), rnd(.6, 1.3), 2.5, .6, .9, 1, .9, 0, 1.5) }
  for (const [o] of cone(c, 16, .8)) { hurt(o, 12, c, 'total'); o.frz = 3.5 } }
 else if (k === 'hornet') { for (const s of [-.3, -.18, -.06, .06, .18, .3]) { const ca = M.cos(s), sa = M.sin(s), dx = f.x * ca - f.z * sa, dz = f.x * sa + f.z * ca; shell(c, mx, my, mz, 0, 0, 1, {vx: dx * 72 + c.vx, vy: 0, vz: dz * 72 + c.vz, homing: 0, vmax: 80, dmg: 22, sz: .8, how: 'total'}) } }
 else if (k === 'cluster') { const [tx, tz] = tgtPt(28); shell(c, mx, my + .5, mz, tx, tz, 1.1, {grav: 1, cluster: 1, geo: bagGeo, mat: new THREE.MeshStandardMaterial({color: '#ffd23f', roughness: .5})}); }
 else if (k === 'sticky') { const [tx, tz] = tgtPt(26, .5); shell(c, mx, my + .4, mz, tx, tz, .55, {grav: 1, stick: tg, dmg: 55, sz: 1.3, how: 'total', geo: glob, mat: new THREE.MeshBasicMaterial({color: '#ffd23f', toneMapped: false})}); }
 else if (k === 'crate') { const [ax, az] = aim(); shell(c, mx, my, mz, 0, 0, 1, {vx: ax * 55 + c.vx, vy: 1, vz: az * 55 + c.vz, homing: 0, vmax: 60, dmg: 46, sz: 1.1, how: 'total', geo: crateGeo, mat: crateMat}); }
 else if (k === 'buck') { const [bx, bz] = toWorld(c, -c.L - 1, 0); ringFx(bx, c.y, bz, col, 9, .4); dust(bx, c.y, bz, 24, 1.8); for (const [o, d, dx, dz] of cone(c, 13, .45, 1)) { const q = 1 - d / 14; hurt(o, 16 + 26 * q, c, 'total'); throwCar(o, dx, dz, 24 * q + 6, 6 * q + 2) } shake(c.me ? .5 : .1) }
 else if (k === 'tow') { const [ax, az] = aim(); let hit = null, ht = 1; for (const o of enemies(c)) { const t = segObb(o, mx, mz, mx + ax * 42, mz + az * 42); if (t !== null && t < ht) { ht = t; hit = o } }
  const ex = hit ? hit.x : mx + ax * 42, ez = hit ? hit.z : mz + az * 42; beamFx(mx, my, mz, ex, (hit ? hit.y + 1 : my), ez, '#e8eef4', .35, .6);
  if (hit) { const dx = c.x - hit.x, dz = c.z - hit.z, l = M.hypot(dx, dz) || 1; hurt(hit, 14, c, 'total'); throwCar(hit, dx / l, dz / l, 26, 3); sparks(hit.x, hit.y + 1, hit.z, 16, -ax, -az) } }
 else if (k === 'ram') { c.ramT = 4; c.shield = 4; c.tank = c.ph.tank; ringFx(c.x, c.y, c.z, col, 6, .4); }
 else if (k === 'sand') { c.cloak = 5; c.tank = c.ph.tank; for (let i = 0; i < 40; i++) PSMK.add(c.x + rnd(-6, 6), c.y + rnd(2), c.z + rnd(-6, 6), rnd(-4, 4), rnd(1, 3), rnd(-4, 4), rnd(2, 3.5), rnd(2.5, 4), 2, .78, .66, .45, .55, -.3, .5); }
 else if (k === 'spin') { c.spinT = 1.4; if (!c.spinG) { c.spinG = new THREE.Mesh(flatGeo, addMat('slash_02', '#ffffff')); const g2 = new THREE.Mesh(flatGeo, addMat('slash_02', '#ffe9b0')); g2.rotation.y = M.PI; c.spinG.add(g2); SC.add(c.spinG) } c.spinG.visible = true; c.spinG.scale.setScalar(c.L * 2 + 6.5); }
 else if (k === 'venom') { const [tx, tz] = tgtPt(22); for (let n = 0; n < 3; n++) setTimeout(() => { if (G && c.alive) shell(c, mx, my + .3, mz, tx + rnd(-3, 3), tz + rnd(-3, 3), .8, {grav: 1, acid: 1, geo: glob, mat: acidMat, fl: new THREE.SpriteMaterial({map: glowTex, color: '#7dff3a', blending: THREE.AdditiveBlending, depthWrite: false})}) }, n * 140); }
 else if (k === 'ghost') { c.ghost = 3; ghostMats(c, 1); }
 else if (k === 'rail') { const [ax, az] = aim(); let len = 90; for (let s = 1; s < 90; s += 1) if (sdf(mx + ax * s, mz + az * s) < 0) { len = s; break }
  for (const o of enemies(c)) { const t = segObb(o, mx, mz, mx + ax * len, mz + az * len); if (t !== null) { hurt(o, 55, c, 'total'); throwCar(o, ax, az, 10, 2); sparks(o.x, o.y + 1, o.z, 24, ax, az) } }
  beamFx(mx, my, mz, mx + ax * len, my, mz + az * len, col, 3.2, .5); bolt(mx, my, mz, mx + ax * len, my, mz + az * len, col); lightAt(mx + ax * len * .3, my + 1, mz + az * len * .3, col, 110, .4); beamFx(mx, my, mz, mx + ax * len, my, mz + az * len, '#ffffff', 1.1, .35);
  for (let s = 0; s < len; s += 1.2) PADD.add(mx + ax * s, my, mz + az * s, rnd(-.5, .5), rnd(.5, 1.5), rnd(-.5, .5), rnd(.3, .6), .7, 0, .6, .9, 1, .9); shake(c.me ? .4 : .1) }
 else if (k === 'fireworks') { const es = enemies(c); for (let n = 0; n < 8; n++) setTimeout(() => { if (!G || !c.alive) return; const t = es.length ? es[n % es.length] : null, a = (n / 8 - .5) * 1.6, ca = M.cos(a), sa = M.sin(a), dx = f.x * ca - f.z * sa, dz = f.x * sa + f.z * ca, hue = pick(['#ff3a6a', '#3aff8a', '#3a9aff', '#ffd23f', '#ff6aff', '#ffffff']);
  shell(c, mx, my + .6, mz, 0, 0, 1, {vx: dx * 26 + c.vx, vy: 9, vz: dz * 26 + c.vz, tg: t, dmg: 13, sz: .65, how: 'total', fw: hue, vmax: 46, fl: new THREE.SpriteMaterial({map: glowTex, color: hue, blending: THREE.AdditiveBlending, depthWrite: false})}) }, n * 90); }
 else if (k === 'shock') { ringFx(c.x, c.y, c.z, col, 14); dust(c.x, c.y, c.z, 30, 2); shake(c.me ? .9 : .3); 
  for (const o of enemies(c)) { const dx = o.x - c.x, dz = o.z - c.z, d = M.hypot(dx, dz); if (d > 13) continue; const q = 1 - d / 13; hurt(o, 12 + 30 * q, c, 'total'); throwCar(o, dx / (d || 1), dz / (d || 1), 22 * q, 7 * q + 2) }
  for (const p of PROPS) { const d = M.hypot(p.x - c.x, p.z - c.z); if (d < 14 && p.on) { p.vx += (p.x - c.x) / d * 16; p.vz += (p.z - c.z) / d * 16; p.vy = 7; p.air = 1; if (p.k === 'barrel') { p.lit = .3; p.by = c } } } }
 else if (k === 'trash') { for (let n = 0; n < 5; n++) { const [tx, tz] = toWorld(c, -c.L - rnd(6, 15), rnd(-6, 6)); shell(c, c.x, c.y + 1.4, c.z, tx, tz, rnd(.6, .9), {grav: 1, dmg: 26, sz: .9, how: 'total', geo: bagGeo, mat: bagMat}) } }
 else if (k === 'honk') { for (let n = 0; n < 4; n++) setTimeout(() => { if (G) { const [hx, hz] = toWorld(c, c.L + 2 + n * 3, 0); ringFx(hx, c.y + 1, hz, col, 3 + n * 2.2, .45, c.h) } }, n * 70);
  for (const [o, d, dx, dz] of cone(c, 24, .7)) { const q = 1 - d / 26; hurt(o, 10 + 18 * q, c, 'total'); throwCar(o, dx, dz, 30 * q + 6, 4 * q + 1.5) }
  shake(c.me ? .35 : .1) }
 else if (k === 'hellmouth') { c.flameT = 3 }
 else if (k === 'tesla') { const hit = []; let from = c; for (let n = 0; n < 4; n++) { let best = null, bd = n ? 20 : 28; for (const o of enemies(c)) { if (hit.includes(o)) continue; const d = M.hypot(o.x - from.x, o.z - from.z); if (d < bd) { bd = d; best = o } } if (!best) break;
   bolt(from.x, from.y + 1.4, from.z, best.x, best.y + 1, best.z, col); hurt(best, [30, 24, 18, 14][n], c, 'total'); best.emp = M.max(best.emp || 0, .9); hit.push(best); from = best }
  if (!hit.length) bolt(mx, my, mz, mx + f.x * 14, my + rnd(-1, 2), mz + f.z * 14, col); }
 else if (k === 'orbital') { const [px, pz] = tgtPt(26, 0), r = new THREE.Mesh(flatGeo, addMat('magic_03', '#ff3a2a')); SC.add(r); ORB.push({t: 1.15, tg: tg, x: px, z: pz, by: c, m: r}); 0 }
 else if (k === 'artillery') { const [tx, tz] = tgtPt(30, 1.1); [[0, 0], [4, 2], [-3, -4], [2, -5]].forEach(([ox, oz], n) => setTimeout(() => { if (G && c.alive) shell(c, mx, my + .8, mz, tx + ox, tz + oz, 1.15, {grav: 1, dmg: 34, sz: 1.2, how: 'total'}) }, n * 170)); }
 else if (k === 'burner') { c.napT = 3.5; c.burnT = 3.5; c.tank = c.ph.tank; }
 else if (k === 'hole') { const [px, pz] = tgtPt(18, .6), m = new THREE.Mesh(new THREE.SphereGeometry(1.6, 20, 14), holeM), r = new THREE.Mesh(flatGeo, addMat('twirl_01', col)); r.scale.setScalar(13); m.add(r); r.position.y = -.2; const r2 = new THREE.Mesh(flatGeo, addMat('twirl_01', '#ffffff')); r2.scale.setScalar(.55); r2.rotation.y = 2; r.add(r2); m.position.set(px, hgt(px, pz) + 1.8, pz); SC.add(m); HOLES.push({x: px, z: pz, t: 3.2, by: c, m, r}); }
 return 1 }
const ORB = [], HOLES = [];
const SPS = {oil: 'splat', blink: 'blink', freeze: 'freeze', hornet: 'salvo', cluster: 'toomp', sticky: 'toomp', crate: 'thunk', buck: 'pound', tow: 'tow', ram: 'roar', sand: 'wind', spin: 'spin', venom: 'spit', ghost: 'ghost', rail: 'rail', fireworks: 'salvo', shock: 'pound', trash: 'toomp', honk: 'horn', hellmouth: 'flame', tesla: 'zap', orbital: 'lock', artillery: 'toomp', burner: 'jet', hole: 'hole'};
const flatGeo = new THREE.PlaneGeometry(1, 1).rotateX(-M.PI / 2), addMat = (n, col) => new THREE.MeshBasicMaterial({map: FXT(n), color: col, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false, fog: false});
const boltMat = addMat('spark_06', '#ffffff');
function ghostMats(c, on) { for (const m of c.mats) { if (on) { m.userData.g0 = [m.transparent, m.opacity]; m.transparent = true; m.opacity = .22; m.needsUpdate = true } else if (m.userData.g0) { m.transparent = m.userData.g0[0]; m.opacity = m.userData.g0[1]; m.needsUpdate = true } } }
const AIK = {oil: [0, 18, 'r'], blink: [6, 18, 'f'], freeze: [0, 14, 'f'], hornet: [8, 50, 'f'], cluster: [10, 34, 'f'], sticky: [6, 26, 'f'], crate: [6, 40, 'f'], buck: [0, 12, 'r'], tow: [8, 40, 'f'], ram: [8, 30, 'f'], sand: [0, 30, 'a'], spin: [0, 6, 'a'], venom: [8, 26, 'f'],
 ghost: [0, 10, 'a'], rail: [6, 80, 'f'], fireworks: [10, 55, 'f'], shock: [0, 10, 'a'], trash: [0, 16, 'r'], honk: [0, 20, 'f'], hellmouth: [0, 12, 'f'], tesla: [0, 26, 'a'], orbital: [10, 70, 'f'], artillery: [12, 40, 'f'], burner: [0, 30, 'f'], hole: [8, 22, 'f']};

// ================= PER-FRAME UPKEEP =================
function v8Step(dt) {
 for (let i = RINGS.length - 1; i >= 0; i--) { const r = RINGS[i]; r.t += dt; const k = r.t / r.T; if (r.beam) { r.m.material.opacity = 1 - k; r.m.scale.y = r.m.scale.z = r.beam * (1 - k * .8) } else { r.m.scale.setScalar(.5 + r.R * k); r.m.material.opacity = 1 - k } if (k >= 1) { SC.remove(r.m); RINGS.splice(i, 1) } }
 for (let i = ZONES.length - 1; i >= 0; i--) { const z = ZONES[i]; z.t -= dt; if (z.k === 'fire' && M.random() < .35) fire(z.x + rnd(-z.r, z.r) * .6, hgt(z.x, z.z) + .2, z.z + rnd(-z.r, z.r) * .6, .9);
  if (z.k === 'strip' && M.random() < .25) PADD.add(z.x + rnd(-z.r, z.r) * .7, hgt(z.x, z.z) + .15, z.z + rnd(-z.r, z.r) * .7, 0, .3, 0, .25, .35, 0, .9, .95, 1, .8);
  if (z.k === 'acid' && M.random() < .3) PADD.add(z.x + rnd(-z.r, z.r) * .6, hgt(z.x, z.z) + .2, z.z + rnd(-z.r, z.r) * .6, 0, rnd(1, 2), 0, .6, .6, .5, .5, 1, .2, .7);
  z.m.material.opacity = (z.k === 'oil' ? .85 : .6) * M.min(1, z.t / (z.k === 'oil' ? 3 : 1));
  for (const c of G.cars) { if (!c.alive || c.air || c.hover > 0 || c.ghost > 0) continue; if ((c.x - z.x) ** 2 + (c.z - z.z) ** 2 > (z.r + .6) ** 2) continue;
   if (z.k === 'strip') { if (c !== z.by) { const k = M.max(0, 1 - 2.6 * dt); c.vx *= k; c.vz *= k; c.w += rnd(-2, 2) * dt; if (M.random() < .3) sparks(c.x, c.y + .3, c.z, 3, 0, 0); hurt(c, 6 * dt, z.by, 'total') } } else if (z.k === 'oil') { if (c !== z.by) { c.slick = .9; c.lastHit = {by: z.by, t: G.t, how: 'total'} } } else if (c !== z.by) { hurt(c, (z.k === 'acid' ? 14 : 16) * dt, z.by, 'total'); if (z.k === 'fire') { c.burn = M.max(c.burn || 0, 1.5); c.burnBy = z.by } } }
  if (z.t <= 0) { SC.remove(z.m); ZONES.splice(i, 1) } }
 for (let i = ORB.length - 1; i >= 0; i--) { const o = ORB[i]; o.t -= dt; if (o.tg && o.tg.alive && o.t > .25) { o.x = o.tg.x; o.z = o.tg.z } o.m.position.set(o.x, hgt(o.x, o.z) + .2, o.z); o.m.scale.setScalar(9 - 3 * (1 - o.t / 1.15) + M.sin(G.t * 20) * .3); o.m.rotation.y += dt * 4; o.m.material.opacity = .95; if (o.lk === undefined || o.t < o.lk) { o.lk = o.t - .28; lightAt(o.x, hgt(o.x, o.z) + 2, o.z, 0xff3a2a, 40, .2) }
  if (o.t <= 0) { SC.remove(o.m); ORB.splice(i, 1); const y = hgt(o.x, o.z); beamFx(o.x, y + 70, o.z, o.x, y, o.z, '#2fd0ff', 6, .7); beamFx(o.x, y + 70, o.z, o.x, y, o.z, '#ffffff', 2.4, .5); QUIET = 1; explode(o.x, y + .5, o.z, 1.9, o.by, 62, null, 'total'); QUIET = 0; fx('strike', dv(o.x, o.z, 110), 1, .1); ringFx(o.x, y, o.z, '#2fd0ff', 16, .7); burst(o.x, y + 2, o.z, 16, .5, .85, 1, .35); lightAt(o.x, y + 4, o.z, 0x7fe0ff, 260, .6) } }
 for (let i = HOLES.length - 1; i >= 0; i--) { const h = HOLES[i]; h.t -= dt; h.r.rotation.y += dt * 7; if (M.random() < .1) lightAt(h.x, h.m.position.y, h.z, 0xc04bff, 50, .3, h); h.m.scale.setScalar(1 + M.sin(G.t * 9) * .1);
  for (let k = 0; k < 4; k++) { const a = rnd(TAU), d = rnd(6, 14); PADD.add(h.x + M.cos(a) * d, h.m.position.y + rnd(-1, 1), h.z + M.sin(a) * d, -M.cos(a) * d * 1.6, 0, -M.sin(a) * d * 1.6, .5, .7, -1, .75, .3, 1, .9) }
  for (const c of G.cars) { if (c === h.by || !c.alive) continue; const dx = h.x - c.x, dz = h.z - c.z, d = M.hypot(dx, dz); if (d > 17 || d < .5) continue; const q = 1 - d / 17; c.vx += dx / d * 24 * q * dt; c.vz += dz / d * 24 * q * dt; if (d < 4) hurt(c, 10 * dt, h.by, 'total') }
  if (h.t <= 0) { SC.remove(h.m); HOLES.splice(i, 1); QUIET = 1; explode(h.x, h.m.position.y, h.z, 1.7, h.by, 44, null, 'total'); QUIET = 0; fx('implode', dv(h.x, h.z, 100), 1, .1); ringFx(h.x, hgt(h.x, h.z), h.z, '#c04bff', 15, .6); lightAt(h.x, h.m.position.y, h.z, 0xc04bff, 220, .5) } }
 for (const c of G.cars) {
  if (c.spCD > 0) c.spCD -= dt;
  if (c.napT > 0) { c.napT -= dt; c.napD = (c.napD || 0) - dt; if (c.napD <= 0) { c.napD = .12; const [x, z] = toWorld(c, -c.L - .8, 0); zoneAdd('fire', x, z, 1.5, 5, c) } }
  if (c.burnT > 0) c.burnT -= dt;
  if (c.flameT > 0 && c.alive) { c.flameT -= dt; flame(c, dt) }
  if (c.ramT > 0) { c.ramT -= dt; if (M.random() < .7) { const [x, z] = toWorld(c, c.L + .3, rnd(-c.Wd, c.Wd)); PADD.add(x, c.y + .7, z, c.vx, 0, c.vz, .15, 1.1, 0, 1, .25, .15, .9) } }
  if (c.cloak > 0) { c.cloak -= dt; if (M.random() < .5) PSMK.add(c.x + rnd(-4, 4), c.y + rnd(.5, 2), c.z + rnd(-4, 4), rnd(-2, 2), rnd(.5, 1.5), rnd(-2, 2), rnd(1.5, 2.5), rnd(2, 3.5), 1.5, .78, .66, .45, .45, -.2, .5) }
  if (c.spinG && c.spinG.visible) { c.spinG.position.set(c.x, c.y + .7, c.z); c.spinG.rotation.y -= dt * 24; if (!(c.spinT > 0) || !c.alive) c.spinG.visible = false }
  if (c.spinT > 0 && c.alive) { c.spinT -= dt; c.w = 15; for (const o of enemies(c)) { const d = M.hypot(o.x - c.x, o.z - c.z); if (d < c.L + 3.2) { hurt(o, 45 * dt, c, 'total'); if (M.random() < .4) sparks(o.x, o.y + .8, o.z, 4, (o.x - c.x) / d, (o.z - c.z) / d) } } if (M.random() < .6) { const a = rnd(TAU); PADD.add(c.x + M.cos(a) * (c.L + 1), c.y + .6, c.z + M.sin(a) * (c.L + 1), M.cos(a) * 6, 1, M.sin(a) * 6, .2, .5, 0, 1, 1, 1, 1) } }
  if (c.ghost > 0) { c.ghost -= dt; if (c.ghost <= 0) { ghostMats(c, 0); ringFx(c.x, c.y, c.z, '#b08cff', 11, .6); for (const o of enemies(c)) { const d = M.hypot(o.x - c.x, o.z - c.z); if (d < 11) { hurt(o, 32 * (1 - d / 13), c, 'total'); throwCar(o, (o.x - c.x) / (d || 1), (o.z - c.z) / (d || 1), 14, 4) } } fx('wail', dv(c.x, c.z), 1, .1); flashLight(c.x, c.y, c.z, 1, 0xb08cff) } }
  if (c.frz > 0) { c.frz -= dt; if (M.random() < .4) PADD.add(c.x + rnd(-1.5, 1.5), c.y + rnd(.3, 1.6), c.z + rnd(-1.5, 1.5), 0, rnd(.3, 1), 0, .5, .5, 0, .6, .9, 1, .8) }
  if (c.stuck > 0) { c.stuck -= dt; c.stuckL = (c.stuckL || 0) - dt; if (c.stuckL <= 0) { c.stuckL = M.max(.12, c.stuck / 6); PADD.add(c.x, c.y + c.Hh + .4, c.z, 0, 0, 0, .1, 1.4, 0, 1, .2, .1, 1); fx('thud', .5 * dv(c.x, c.z), 1.7, .05) } if (c.stuck <= 0) explode(c.x, c.y + 1, c.z, 1.4, c.stuckBy, 55, null, 'total') }
  if (c.burn > 0 && c.alive) { c.burn -= dt; hurt(c, 6 * dt, c.burnBy || null, 'fire'); if (M.random() < .5) fire(c.x + rnd(-1, 1), c.y + c.Hh * .6, c.z + rnd(-1, 1), .7) }
  if (c.slick > 0) c.slick -= dt;
  if (c.hover > 0) { c.hover -= dt; if (c.hover <= 0 && c.me) say('HOVER GONE', .8, 'bad') }
  if (c.tread > 0) { c.tread -= dt; if (c.tread <= 0 && c.me) say('TREADS GONE', .8, 'bad') }
  hoverVis(c, dt); treadVis(c, dt); shieldVis(c) }
 salvStep(dt); puAnim(dt); partStep(dt); healStep(dt); pullStep(dt);
}
const shGeo = new THREE.SphereGeometry(1, 28, 18), shMat = new THREE.MeshBasicMaterial({color: '#2fe0ff', transparent: true, opacity: .22, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false});
function shieldVis(c) { const on = (c.shield > 0 || c.frz > 0) && c.alive; if (!on && !c.shG) return; if (!c.shG) { c.shG = new THREE.Mesh(shGeo, shMat.clone()); c.shG.scale.set(c.L * 1.25, c.Hh * 1.05, c.Wd * 1.8); c.shG.position.y = c.Hh * .45; c.mesh.add(c.shG) }
 c.shG.visible = on; if (on) { const k = c.shield < 1.5 ? (G.t * 8 % 1 < .5 ? .5 : 1) : 1; c.shG.material.opacity = (.18 + .08 * M.sin(G.t * 6)) * k; c.shG.material.color.set(c.ramT > 0 ? '#ff4a3a' : c.shield > 0 ? '#2fe0ff' : '#dff4ff'); if (!(c.shield > 0)) c.shG.material.opacity = .34 } }
function hoverVis(c, dt) { const on = c.hover > 0; c.hk = clamp((c.hk || 0) + (on ? dt : -dt) * 3, 0, 1); if (!c.hk && !c.hoverG) return;
 if (!c.hoverG) { const g = new THREE.Sprite(new THREE.SpriteMaterial({map: glowTex, color: '#2fd0ff', blending: THREE.AdditiveBlending, depthWrite: false, transparent: true})); g.scale.set(c.L * 2.6, c.Wd * 3, 1); c.mesh.add(g); c.hoverG = g }
 c.hoverG.visible = c.hk > 0; c.hoverG.material.opacity = c.hk * (.6 + .3 * M.sin(G.t * 20)); for (const w of c.md.wheels) if (!w.gone) w.piv.rotation.x = (w.bend || 0) + (w.z > 0 ? 1 : -1) * c.hk * M.PI / 2;
 c.md.body.position.y = c.hk * (.45 + M.sin(G.t * 4 + c.i) * .08) }
function treadVis(c, dt) { const on = c.tread > 0; c.tk = clamp((c.tk || 0) + (on ? dt : -dt) * 3, 0, 1); if (c.tk === c.tk0) return; c.tk0 = c.tk; const k = 1 + .32 * c.tk * (1 + .15 * M.sin(c.tk * M.PI)); for (const w of c.md.wheels) w.spin.scale.setScalar(k); c.md.body.position.y = M.max(c.md.body.position.y, .12 * c.tk) }


// ================= HEALING: a holy-light repair, like a healer's spell =================
// a glowing rune circle under the car, a column of light, twin spirals of sparkles winding up the car, rising crosses and a bright flash
const runeTex = cvTex(256, 256, (g, w) => { g.translate(128, 128); g.strokeStyle = '#ffffff'; g.fillStyle = '#ffffff'; g.shadowColor = '#fff'; g.shadowBlur = 8;
 g.lineWidth = 5; g.beginPath(); g.arc(0, 0, 118, 0, TAU); g.stroke(); g.lineWidth = 2.5; g.beginPath(); g.arc(0, 0, 100, 0, TAU); g.stroke(); g.beginPath(); g.arc(0, 0, 58, 0, TAU); g.stroke();
 g.lineWidth = 3; g.beginPath(); for (let i = 0; i <= 6; i++) { const a = i / 6 * TAU * 2 - M.PI / 2; g.lineTo(M.cos(a) * 100, M.sin(a) * 100) } g.stroke();
 g.beginPath(); for (let i = 0; i <= 6; i++) { const a = (i / 6 * TAU * 2) + M.PI / 2; g.lineTo(M.cos(a) * 100, M.sin(a) * 100) } g.stroke();
 g.font = '700 15px serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; const R = 'ᚠᚢᚦᚨᚱᚲᚷᚹᚺᚾᛁᛃᛇᛈᛉᛊᛏᛒᛖᛗᛚᛜᛞᛟ'; for (let i = 0; i < 24; i++) { g.save(); g.rotate(i / 24 * TAU); g.fillText(R[i % R.length], 0, -109); g.restore() }
 g.lineWidth = 4; g.beginPath(); g.moveTo(0, -22); g.lineTo(0, 22); g.moveTo(-22, 0); g.lineTo(22, 0); g.stroke() });
const crossTex = cvTex(64, 64, (g) => { g.translate(32, 32); g.shadowColor = '#fff'; g.shadowBlur = 10; g.fillStyle = '#ffffff'; g.fillRect(-6, -22, 12, 44); g.fillRect(-22, -6, 44, 12) });
const runeM = new THREE.MeshBasicMaterial({map: runeTex, color: '#8dffb0', transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -4});
const runeGeo = new THREE.PlaneGeometry(1, 1).rotateX(-M.PI / 2), healColGeo = new THREE.CylinderGeometry(1, 1.15, 1, 24, 1, true).translate(0, .5, 0);
const HEALS = [];
function healFx(c) { if (!G || camDist2(c.x, c.z) > 90 * 90) return; const R = M.max(2.2, c.L * 1.15);
 const rune = new THREE.Mesh(runeGeo, runeM.clone()), rune2 = new THREE.Mesh(runeGeo, runeM.clone()); rune2.material.color.set('#ffe27a');
 const col = new THREE.Mesh(healColGeo, new THREE.MeshBasicMaterial({map: beamTex, color: '#9dffbf', transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, side: THREE.DoubleSide}));
 const g = new THREE.Group(); g.add(rune, rune2, col); SC.add(g); const crosses = [];
 for (let i = 0; i < 6; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({map: crossTex, color: i % 2 ? '#ffe27a' : '#7dffa0', transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false})); s.scale.setScalar(.6); g.add(s); crosses.push({s, a: i / 6 * TAU + rnd(-.3, .3), r: rnd(.6, 1) * R * .7, d: .2 + i * .12}) }
 HEALS.push({c, g, rune, rune2, col, crosses, t: 0, T: 2.1, R});
 if (c.me) { tone(523, .5, 'sine', .07); tone(659, .55, 'sine', .06, 0, .09); tone(784, .6, 'sine', .06, 0, .18); tone(1047, .9, 'triangle', .05, 0, .3); tone(1568, 1, 'sine', .03, 0, .42) }
 lightAt(c.x, c.y + 2, c.z, '#7dffa0', 110, 1.2) }
function healStep(dt) { for (let i = HEALS.length - 1; i >= 0; i--) { const h = HEALS[i], c = h.c; h.t += dt; const u = h.t / h.T; if (u >= 1) { SC.remove(h.g); h.rune.material.dispose(); h.rune2.material.dispose(); h.col.material.dispose(); for (const q of h.crosses) q.s.material.dispose(); HEALS.splice(i, 1); continue }
  const gy = hgt(c.x, c.z); h.g.position.set(c.x, gy + .06, c.z);
  const grow = M.min(1, h.t / .28), fade = u > .7 ? 1 - (u - .7) / .3 : 1, s = h.R * 2.1 * (.6 + .4 * (1 - (1 - grow) ** 3));
  h.rune.scale.set(s, 1, s); h.rune.rotation.y = h.t * .9; h.rune.material.opacity = .95 * fade * grow; h.rune2.scale.set(s * .7, 1, s * .7); h.rune2.position.y = .02; h.rune2.rotation.y = -h.t * 1.6; h.rune2.material.opacity = .7 * fade * grow;
  h.col.scale.set(h.R * .78, 5.5 * M.min(1, h.t / .35), h.R * .78); h.col.material.opacity = .42 * fade * M.min(1, h.t / .2); h.col.rotation.y = h.t;
  // twin spirals of sparkles winding up around the car
  if (h.t < 1.5 && camDist2(c.x, c.z) < 3600) for (let k = 0; k < 2; k++) for (let n = 0; n < 2; n++) { const tt = h.t - n * dt * .5, a = tt * 8 + k * M.PI, y = .2 + tt * 2.3, r = h.R * (.95 - tt * .3), gold = (k + n) % 2;
   PADD.add(c.x + M.cos(a) * r, gy + y, c.z + M.sin(a) * r, c.vx * .8 - M.sin(a) * 1.2, 1.4 + rnd(.5), c.vz * .8 + M.cos(a) * 1.2, rnd(.5, .85), rnd(.22, .36), -.2, gold ? 1 : .55, gold ? .9 : 1, gold ? .45 : .65, 1, -1.5, .6) }
  if (h.t < 1.2 && M.random() < dt * 30) { const a = rnd(TAU), r = rnd(h.R * .9); PADD.add(c.x + M.cos(a) * r, gy + .1, c.z + M.sin(a) * r, 0, rnd(2.5, 4.5), 0, rnd(.6, 1), .16, 0, .8, 1, .85, 1, -.5, .4) }
  for (const q of h.crosses) { const v = (h.t - q.d) / 1.1; if (v <= 0 || v >= 1) { q.s.material.opacity = 0; continue } q.s.position.set(M.cos(q.a + h.t) * q.r, .6 + v * 3, M.sin(q.a + h.t) * q.r); q.s.material.opacity = v < .2 ? v * 5 : 1 - (v - .2) / .8; q.s.scale.setScalar(.45 + v * .35) }
  if (!h.burst && h.t > 1.05) { h.burst = 1; ringFx(c.x, gy + .2, c.z, '#7dffa0', h.R * 2.4, .5); ringFx(c.x, gy + 1.2, c.z, '#ffe27a', h.R * 1.6, .4); for (let n = 0; n < 26; n++) { const a = rnd(TAU), v = rnd(2, 5); PADD.add(c.x, gy + 1, c.z, M.cos(a) * v + c.vx, rnd(1, 4), M.sin(a) * v + c.vz, rnd(.4, .7), .3, -.2, 1, 1, .7, 1, 2, 1.5) } lightAt(c.x, c.y + 2, c.z, '#c8ffd8', 160, .4) } } }

// ================= SALVAGE =================
const salvTex = cvTex(64, 64, (g) => { g.translate(32, 32); g.fillStyle = '#c9ccd0'; for (let i = 0; i < 8; i++) { g.rotate(TAU / 8); g.fillRect(-5, -26, 10, 12) } g.beginPath(); g.arc(0, 0, 17, 0, 7); g.fill(); g.fillStyle = '#ffd23f'; g.beginPath(); g.arc(0, 0, 11, 0, 7); g.fill(); g.fillStyle = '#5a4a1a'; g.beginPath(); g.arc(0, 0, 5, 0, 7); g.fill() });
const SALV = [], salvMat = new THREE.SpriteMaterial({map: salvTex, depthWrite: false, transparent: true});
function dropSalvage(c, n) { for (let k = 0; k < n; k++) { const ty = M.random() * 4 | 0, s = salvModel(ty); SC.add(s); const a = rnd(TAU), v = rnd(3, 7); SALV.push({x: c.x, z: c.z, y: c.y + 1.5, vx: M.cos(a) * v, vz: M.sin(a) * v, vy: rnd(5, 9), t: 25, s, ty}) } }
function salvStep(dt) {
 for (let i = SALV.length - 1; i >= 0; i--) { const p = SALV[i]; p.t -= dt; p.vy -= GRAV * dt; p.x += p.vx * dt; p.z += p.vz * dt; p.y += p.vy * dt; const gh = hgt(p.x, p.z) + 1.25; if (p.y < gh) { p.y = gh; p.vy = M.abs(p.vy) > 2 ? -p.vy * .4 : 0; p.vx *= .6; p.vz *= .6 } if (sdf(p.x, p.z) < 1) { sdfN(p.x, p.z, _n); p.x += _n.x; p.z += _n.z; p.vx = p.vz = 0 }
  p.s.position.set(p.x, p.y + M.sin(G.t * 4 + i) * .12, p.z); p.s.rotation.y = G.t * 2.4 + i; let got = null;
  if (p.vy === 0 || p.t < 24) for (const c of G.cars) if (c.alive && (c.x - p.x) ** 2 + (c.z - p.z) ** 2 < 7) { got = c; break }
  if (got || p.t <= 0) { SC.remove(p.s); SALV.splice(i, 1); if (got) salvGet(got, p.ty) } } }
function salvGet(c, ty) { c.salv = (c.salv || 0) + 8; if (!c.me) { c.hp = M.min(c.hpMax, c.hp + c.hpMax * .04); return }
 const sv = S.sv[c.i], was = sv[ty], l0 = svLv(was); sv[ty] = M.min(100, was + 8); save(); sfx.pick(); popTxt(c, SVK[ty][0].toUpperCase() + ' ' + sv[ty] + '/100', SVK[ty][1]);
 if (was < 100) { c.ph = Object.assign({}, c.ph, phys(c.i, c.up0, sv), {gun: c.ph.gun, ram: c.ph.ram}); const r = c.ph.hp / c.hpMax; c.hpMax = c.ph.hp; c.hp *= r }
 if (svLv(sv[ty]) > l0) { say('NEW PART', 1.6, 'good'); sub(SVPART[ty][svLv(sv[ty]) - 1] + ' fitted. It shows on the car next match'); sfx.rank(); c.hp = M.min(c.hpMax, c.hp + c.hpMax * .2); ringFx(c.x, c.y, c.z, SVK[ty][1], 7, .5) }
 if (!S.ff[c.i] && sv.every(v => v >= 100)) { S.ff[c.i] = 1; save(); G.ffNew = 1; say('FINAL FORM', 2.4, 'good'); sub(CARS[c.i].name + ' is fully salvaged'); announce('demolition'); for (let k = 0; k < 4; k++) ringFx(c.x, c.y, c.z, spOf(c.i)[4], 6 + k * 5, .5 + k * .15); lightAt(c.x, c.y + 2, c.z, spOf(c.i)[4], 200, .8) } }

// ================= LOOSE PARTS: wheels and panels torn off in the crash =================
const PARTS = [];
function tearWheel(c, w) {
 if (w.gone) return; w.gone = 1; w.piv.updateMatrixWorld(true); const p = new THREE.Vector3(); w.piv.getWorldPosition(p); const q = new THREE.Quaternion(); w.spin.getWorldQuaternion(q);
 const m = w.spin.children[0].clone(true); m.position.copy(p); m.quaternion.copy(q); SC.add(m); w.piv.visible = false;
 const [u, v] = [w.x, w.z], s = M.sign(v) || 1, sd = side(c, _s);
 PARTS.push({m, x: p.x, y: p.y, z: p.z, vx: c.vx * .6 + sd.x * s * rnd(5, 9), vy: rnd(5, 9), vz: c.vz * .6 + sd.z * s * rnd(5, 9), wx: rnd(-14, 14), wy: rnd(-6, 6), t: 12, r: .4, wheel: 1});
 c.lost = (c.lost || 0) + 1; c.lean2 = clamp((c.lean2 || 0) + (v > 0 ? 1 : -1) * .035, -.05, .05); c.pitch2 = clamp((c.pitch2 || 0) + (u > 0 ? -1 : 1) * .02, -.03, .03); c.pull = (c.pull || 0) + (v > 0 ? -1 : 1) * .18;
 sparks(p.x, p.y, p.z, 20, -sd.x * s, -sd.z * s); fire(p.x, p.y, p.z, .8); fx('wheel', dv(c.x, c.z), rnd(.9, 1.1), .1);
 if (c.me && c.alive) { say('LOST A WHEEL', 1.2, 'bad'); sub('It pulls to one side now') } else if (G.me && camDist2(c.x, c.z) < 900) popTxt(c, 'WHEEL OFF!', '#ffd23f') }
const panelGeo = new THREE.BoxGeometry(1.5, .07, 1.5);
function tearPanel(c, front) {
 const k = front ? 'hood' : 'trunk'; if (c[k]) return; c[k] = 1; const [x, z] = toWorld(c, (front ? .62 : -.7) * c.L, 0), col = c.me ? S.cos[c.i].paint : c.col;
 const m = new THREE.Mesh(panelGeo, new THREE.MeshStandardMaterial({color: col, metalness: .5, roughness: .4})); m.scale.set(c.L * .45, 1, c.Wd * 1.6); m.castShadow = true; m.position.set(x, c.y + c.Hh * .65, z); m.rotation.y = c.h; SC.add(m);
 PARTS.push({m, x, y: c.y + c.Hh * .65, z, vx: c.vx * .5 + rnd(-4, 4), vy: rnd(8, 13), vz: c.vz * .5 + rnd(-4, 4), wx: rnd(-10, 10), wy: rnd(-8, 8), t: 12, r: .1});
 if (G.me && camDist2(c.x, c.z) < 900) popTxt(c, (front ? 'HOOD' : 'TRUNK') + ' GONE', '#fff') }
function partStep(dt) { for (let i = PARTS.length - 1; i >= 0; i--) { const p = PARTS[i]; p.t -= dt; p.vy -= GRAV * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; const gh = hgt(p.x, p.z) + p.r;
  if (p.y < gh) { p.y = gh; if (M.abs(p.vy) > 2) { p.vy = -p.vy * (p.wheel ? .5 : .25); if (camDist2(p.x, p.z) < 900) sfx.thud(.4) } else p.vy = 0; p.vx *= p.wheel ? .9 : .6; p.vz *= p.wheel ? .9 : .6; p.wx *= .8; p.wy *= .7 }
  if (sdf(p.x, p.z) < .5) { sdfN(p.x, p.z, _n); p.x += _n.x * .6; p.z += _n.z * .6; const vn = p.vx * _n.x + p.vz * _n.z; if (vn < 0) { p.vx -= 1.6 * vn * _n.x; p.vz -= 1.6 * vn * _n.z } }
  for (const c of G.cars) { if ((c.x - p.x) ** 2 + (c.z - p.z) ** 2 < (c.L * .8) ** 2 && p.y < c.y + c.Hh) { p.vx += c.vx * .08; p.vz += c.vz * .08; if (M.hypot(c.vx, c.vz) > 6) p.vy = M.max(p.vy, 3) } }
  p.m.position.set(p.x, p.y, p.z); p.m.rotation.x += p.wx * dt; p.m.rotation.y += p.wy * dt; if (p.t < 1) p.m.scale.multiplyScalar(.97);
  if (p.t <= 0) { SC.remove(p.m); PARTS.splice(i, 1) } } }

// ================= POWER-UPS: real 3D objects on glowing pads =================
const PU = [], PUK = {fix: ['#3fdc6a', 'Repair'], wpn: ['#ff9a2a', 'Overdrive'], shield: ['#2fe0ff', 'Shield'], sp: ['#c04bff', 'Special Charge'], hover: ['#2fd0ff', 'Hover'], tread: ['#ff5ad0', 'Snow Treads'], boost: ['#4a8fff', 'Nitro'], cash: ['#ffd23f', 'Cash']};
const em = (c, k = 1.2, o = {}) => new THREE.MeshStandardMaterial(Object.assign({color: c, emissive: c, emissiveIntensity: k, metalness: .3, roughness: .35}, o));
const beamTex = cvTex(8, 128, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(.7, 'rgba(255,255,255,.35)'); gr.addColorStop(1, 'rgba(255,255,255,.9)'); g.fillStyle = gr; g.fillRect(0, 0, w, h) });
const coinTex = cvTex(128, 128, (g) => { g.fillStyle = '#ffcc33'; g.beginPath(); g.arc(64, 64, 62, 0, 7); g.fill(); g.strokeStyle = '#b8860b'; g.lineWidth = 8; g.beginPath(); g.arc(64, 64, 50, 0, 7); g.stroke(); g.fillStyle = '#8a5a00'; g.font = '900 80px Arial Black,Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('$', 64, 70) });
function puIcon(g, k, bg) {
 g.fillStyle = '#ffffff'; g.strokeStyle = '#ffffff'; g.lineCap = g.lineJoin = 'round';
 if (k === 'fix') { g.rotate(-M.PI / 4); g.fillStyle = '#eef2f6'; g.fillRect(-15, -30, 30, 104); g.beginPath(); g.arc(0, -52, 40, 0, TAU); g.fill(); g.beginPath(); g.arc(0, 78, 24, 0, TAU); g.fill(); g.fillStyle = bg; g.fillRect(-15, -100, 30, 50); g.beginPath(); g.arc(0, 78, 10, 0, TAU); g.fill() }
 else if (k === 'wpn') { g.rotate(M.PI / 4); g.fillRect(-17, -46, 34, 88); g.beginPath(); g.moveTo(0, -92); g.lineTo(17, -46); g.lineTo(-17, -46); g.fill(); g.beginPath(); g.moveTo(-17, 10); g.lineTo(-42, 46); g.lineTo(-17, 42); g.fill(); g.beginPath(); g.moveTo(17, 10); g.lineTo(42, 46); g.lineTo(17, 42); g.fill(); g.fillStyle = '#ffe07a'; g.beginPath(); g.moveTo(-12, 48); g.lineTo(0, 86); g.lineTo(12, 48); g.fill() }
 else if (k === 'shield') { g.beginPath(); g.moveTo(-62, -66); g.lineTo(62, -66); g.lineTo(62, -6); g.quadraticCurveTo(54, 56, 0, 84); g.quadraticCurveTo(-54, 56, -62, -6); g.closePath(); g.fill(); g.fillStyle = bg; g.beginPath(); g.moveTo(0, -42); g.lineTo(38, -42); g.lineTo(38, -8); g.quadraticCurveTo(32, 34, 0, 54); g.closePath(); g.fill() }
 else if (k === 'sp') { g.beginPath(); for (let i = 0; i < 10; i++) { const a = -M.PI / 2 + i * M.PI / 5, r = i % 2 ? 36 : 86; g.lineTo(M.cos(a) * r, M.sin(a) * r) } g.closePath(); g.fill() }
 else if (k === 'boost') { g.beginPath(); g.moveTo(18, -90); g.lineTo(-50, 12); g.lineTo(-6, 12); g.lineTo(-22, 90); g.lineTo(52, -18); g.lineTo(6, -18); g.closePath(); g.fill() }
 else if (k === 'hover') { g.beginPath(); g.ellipse(0, -22, 78, 26, 0, 0, TAU); g.fill(); g.beginPath(); g.ellipse(0, -44, 36, 24, 0, M.PI, TAU); g.fill(); g.lineWidth = 12; for (const x of [-44, 0, 44]) { g.beginPath(); g.moveTo(x, 22); g.lineTo(x * 1.25, 78); g.stroke() } }
 else if (k === 'tread') { g.lineWidth = 14; for (let i = 0; i < 3; i++) { g.save(); g.rotate(i * M.PI / 3); g.beginPath(); g.moveTo(0, -84); g.lineTo(0, 84); g.stroke(); for (const s2 of [-1, 1]) { g.beginPath(); g.moveTo(-22, s2 * 68); g.lineTo(0, s2 * 46); g.lineTo(22, s2 * 68); g.stroke() } g.restore() } }
 else if (k === 'cash') { g.font = '900 170px "Russo One",Arial Black,Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('$', 0, 10) } }
const puFace = {};
function puTexOf(k) { if (puFace[k]) return puFace[k]; const col = PUK[k][0]; return puFace[k] = cvTex(256, 256, (g) => { const c = new THREE.Color(col), bg = '#' + c.clone().multiplyScalar(.62).getHexString();
  g.fillStyle = '#101216'; g.fillRect(0, 0, 256, 256); g.fillStyle = bg; g.fillRect(14, 14, 228, 228); g.strokeStyle = col; g.lineWidth = 10; g.strokeRect(14, 14, 228, 228);
  g.fillStyle = '#101216'; for (const [x, y] of [[26, 26], [230, 26], [26, 230], [230, 230]]) { g.beginPath(); g.arc(x, y, 7, 0, TAU); g.fill() }
  g.translate(128, 128); g.shadowColor = '#000a'; g.shadowBlur = 10; g.shadowOffsetY = 4; puIcon(g, k, bg) }) }
const crateGeo2 = new THREE.BoxGeometry(1.45, 1.45, 1.45);
// ================= HOLOGRAM PICKUPS: big see-through neon emblems that show what they are =================
const HSH = (() => { const V = (x, y) => new THREE.Vector2(x, y), poly = (pts, s = 1, ox = 0, oy = 0) => new THREE.Shape(pts.map(([x, y]) => V(x * s + ox, y * s + oy)));
 const rect = (cx, cy, w, h, a) => { const c = M.cos(a), s = M.sin(a); return poly([[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]].map(([x, y]) => [cx + x * c - y * s, cy + x * s + y * c])) };
 const circ = (cx, cy, r, hole) => { const s = new THREE.Shape(); s.absarc(cx, cy, r, 0, TAU, false); if (hole) { const h = new THREE.Path(); h.absarc(cx, cy, hole, 0, TAU, true); s.holes.push(h) } return s };
 const shieldPts = (s) => { const sh = new THREE.Shape(); sh.moveTo(-.69 * s, .73 * s); sh.lineTo(.69 * s, .73 * s); sh.lineTo(.69 * s, .07 * s); sh.quadraticCurveTo(.6 * s, -.62 * s, 0, -.93 * s); sh.quadraticCurveTo(-.6 * s, -.62 * s, -.69 * s, .07 * s); sh.closePath(); return sh };
 const shield = (s = 1) => { const o = shieldPts(s), h = shieldPts(s * .72); const hp = new THREE.Path(h.getPoints(24).reverse()); o.holes.push(hp); return [o, shieldPts(s * .5)] };
 const star = (s = 1) => [poly(Array.from({length: 10}, (_, i) => { const a = M.PI / 2 + i * M.PI / 5, r = i % 2 ? .4 : .98; return [M.cos(a) * r, M.sin(a) * r] }), s)];
 const bolt = (s = 1) => [poly([[.2, 1], [-.56, -.13], [-.07, -.13], [-.24, -1], [.58, .2], [.07, .2]], s)];
 const chev = (s = 1) => [-.38, .38].map(y => poly([[0, y + .45], [.85, y - .3], [.85, y - .68], [0, y + .06], [-.85, y - .68], [-.85, y - .3]], s));
 const flake = (s = 1) => { const o = []; for (let i = 0; i < 3; i++) { const a = i * M.PI / 3; o.push(rect(0, 0, .16 * s, 2 * s, a)); for (const d of [-.62, .62]) for (const b of [-1, 1]) { const cx = -M.sin(a) * d * s, cy = M.cos(a) * d * s, ba = a + b * .75 + (d < 0 ? M.PI : 0); o.push(rect(cx - M.sin(ba) * .17 * s, cy + M.cos(ba) * .17 * s, .12 * s, .42 * s, ba)) } } return o };
 const wrench = () => { const r = .44, a0 = M.acos(.13 / r), head = new THREE.Shape(); head.moveTo(.13, .56 + M.sin(a0) * r); head.absarc(0, .56, r, a0, a0 - TAU + 2 * (M.PI / 2 - a0) + 0, true); head.lineTo(-.13, .5); head.lineTo(.13, .5); head.closePath();
  return [head, rect(0, -.25, .34, 1.15, 0), circ(0, -.86, .25, .11)].map(s => { const g = new THREE.Shape(s.getPoints(20).map(p => V(p.x * .7071 + p.y * .7071, -p.x * .7071 + p.y * .7071))); for (const h of s.holes) g.holes.push(new THREE.Path(h.getPoints(16).map(p => V(p.x * .7071 + p.y * .7071, -p.x * .7071 + p.y * .7071)))); return g }) };
 const gear = (sym) => { const g = new THREE.Shape(), n = 9; for (let i = 0; i < n * 4; i++) { const a = i / (n * 4) * TAU, r = (i % 4 === 1 || i % 4 === 2) ? .78 : .6; i ? g.lineTo(M.cos(a) * r, M.sin(a) * r) : g.moveTo(M.cos(a) * r, M.sin(a) * r) } g.closePath(); const h = new THREE.Path(); h.absarc(0, 0, .42, 0, TAU, true); g.holes.push(h); return [g, ...sym] };
 return {shield, star, bolt, chev, flake, wrench, gear, circ, poly} })();
const ext3 = (shapes, d = .34) => { const g = new THREE.ExtrudeGeometry(shapes, {depth: d, bevelEnabled: true, bevelThickness: .07, bevelSize: .05, bevelSegments: 2, curveSegments: 14}); g.center(); return g };
const scanTex = cvTex(4, 32, (g, w, h) => { for (let y = 0; y < h; y++) { g.fillStyle = y % 4 < 2 ? '#ffffff' : '#8a8a8a'; g.fillRect(0, y, w, 1) } }); scanTex.wrapS = scanTex.wrapT = THREE.RepeatWrapping; scanTex.repeat.set(1, 3);
const HGEO = {};
function holoGeo(k) { if (HGEO[k]) return HGEO[k]; const S = HSH; let g;
 if (k === 'fix') g = ext3(S.wrench()); else if (k === 'wpn') g = ext3(S.chev()); else if (k === 'shield') g = ext3(S.shield()); else if (k === 'sp') g = ext3(S.star()); else if (k === 'boost') g = ext3(S.bolt()); else if (k === 'tread') g = ext3(S.flake(), .22);
 else if (k === 'hover') { g = new THREE.LatheGeometry([[0, .42], [.28, .4], [.42, .14], [1, .02], [.96, -.1], [.42, -.2], [0, -.24]].map(([x, y]) => new THREE.Vector2(x, y)), 36) }
 else g = new THREE.CylinderGeometry(.88, .88, .2, 40).rotateX(M.PI / 2);
 return HGEO[k] = g }
function holoMat(col, a = .58) { return new THREE.MeshStandardMaterial({color: col, emissive: col, emissiveIntensity: 1.25, emissiveMap: scanTex, map: scanTex, metalness: .35, roughness: .18, transparent: true, opacity: a, depthWrite: false, side: THREE.DoubleSide}) }
function holoEdge(geo, col) { const c = new THREE.Color(col).lerp(new THREE.Color('#ffffff'), .45); return new THREE.LineSegments(new THREE.EdgesGeometry(geo, 28), new THREE.LineBasicMaterial({color: c, transparent: true, opacity: .95, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false})) }
const hexGeo = new THREE.TorusGeometry(1.55, .045, 4, 6);
function puModel(k) { const g = new THREE.Group(), col = PUK[k][0], geo = holoGeo(k), mats = k === 'cash' ? [holoMat(col, .7), new THREE.MeshStandardMaterial({map: coinTex, emissive: '#ffcc33', emissiveMap: coinTex, emissiveIntensity: .9, transparent: true, opacity: .82, depthWrite: false}), new THREE.MeshStandardMaterial({map: coinTex, emissive: '#ffcc33', emissiveMap: coinTex, emissiveIntensity: .9, transparent: true, opacity: .82, depthWrite: false})] : holoMat(col);
 const m = new THREE.Mesh(geo, mats); m.renderOrder = 2; g.add(m); g.add(holoEdge(geo, col));
 const hx = new THREE.Mesh(hexGeo, new THREE.MeshBasicMaterial({color: col, transparent: true, opacity: .75, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false})); hx.rotation.x = M.PI / 2; hx.position.y = -1.15; g.add(hx); g.userData.hx = hx;
 g.scale.setScalar(1.15); return g }
// salvage: a big see-through neon coin in the track's colour, its symbol standing out on both faces
const SVSYM = [() => HSH.chev(.42), () => HSH.shield(.5), () => HSH.bolt(.5), () => HSH.star(.52)], SVB = [], coinGeo = new THREE.CylinderGeometry(1, 1, .2, 48).rotateX(M.PI / 2);
function salvBits(ty) { if (SVB[ty]) return SVB[ty]; const col = SVK[ty][1], lit = new THREE.Color(col).lerp(new THREE.Color('#ffffff'), .35);
 const sym = ext3(SVSYM[ty](), .3), rim = new THREE.TorusGeometry(.98, .075, 8, 48).toNonIndexed(), rim2 = new THREE.TorusGeometry(.72, .03, 6, 40).toNonIndexed(); for (const gg of [sym, rim, rim2]) gg.deleteAttribute('uv');
 return SVB[ty] = [new THREE.MeshStandardMaterial({color: col, emissive: col, emissiveIntensity: .9, emissiveMap: scanTex, metalness: .3, roughness: .15, transparent: true, opacity: .42, depthWrite: false, side: THREE.DoubleSide}),
  mergeGeometries([sym, rim, rim2]), new THREE.MeshBasicMaterial({color: lit, transparent: true, opacity: .95, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false}),
  new THREE.SpriteMaterial({map: glowTex, color: col, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: .55, toneMapped: false})] }
function salvModel(ty) { const [cm, ng, nm, hm] = salvBits(ty), g = new THREE.Group(), c = new THREE.Mesh(coinGeo, cm), n = new THREE.Mesh(ng, nm); c.renderOrder = 2; n.renderOrder = 3; g.add(c); g.add(n); const h = new THREE.Sprite(hm); h.scale.set(3.4, 3.4, 1); g.add(h); return g }

function buildPickups(guns) {
 for (const p of PU) SC.remove(p.g); PU.length = 0; for (const s of SALV) SC.remove(s.s); SALV.length = 0; for (const z of ZONES) SC.remove(z.m); ZONES.length = 0; for (const r of RINGS) SC.remove(r.m); RINGS.length = 0; for (const o of ORB) SC.remove(o.m); ORB.length = 0; for (const h of HOLES) SC.remove(h.m); HOLES.length = 0; for (const p of PARTS) SC.remove(p.m); PARTS.length = 0;
 const ks = guns ? ['fix', 'fix', 'wpn', 'wpn', 'wpn', 'wpn', 'shield', 'shield', 'sp', 'boost', 'cash', AR.lava.length ? 'hover' : AR.ice ? 'tread' : pick(['hover', 'tread']), 'hover'] : ['fix', 'fix', 'shield', 'boost', 'boost', 'cash', AR.lava.length || M.random() < .5 ? 'hover' : 'tread'];
 if (AR.shape === 'city') return cityPickups();
 ks.forEach((k, i) => { let x, z, t = 0; do { const a = i / ks.length * TAU + rnd(-.3, .3), r = rnd(.25, .65) * (ext() - (AR.bank || 0)); x = M.cos(a) * r; z = M.sin(a) * r } while ((inLava(x, z) || STAT.some(o => (o.x - x) ** 2 + (o.z - z) ** 2 < (o.r + 2) ** 2) || hRamp(x, z) > 0) && t++ < 40);
  puMake(k, x, z) }) }
function puMake(k, x, z) {
  const col = PUK[k][0], g = new THREE.Group(), obj = puModel(k); obj.position.y = 1.5; g.add(obj);
  const pad = new THREE.Mesh(new THREE.CylinderGeometry(1.25, 1.4, .16, 32), new THREE.MeshStandardMaterial({color: '#1c1f23', metalness: .8, roughness: .35})); pad.position.y = .08; pad.receiveShadow = true; g.add(pad);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(1.3, .06, 8, 40).rotateX(M.PI / 2), em(col, 2.4)); rim.position.y = .17; g.add(rim);
  const disc = new THREE.Mesh(new THREE.CircleGeometry(1.1, 32).rotateX(-M.PI / 2), new THREE.MeshBasicMaterial({map: glowTex, color: col, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false})); disc.position.y = .18; g.add(disc);
  const col2 = new THREE.Mesh(new THREE.CylinderGeometry(.9, 1.1, 7, 20, 1, true), new THREE.MeshBasicMaterial({map: beamTex, color: col, transparent: true, opacity: .5, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false})); col2.position.y = 3.6; g.add(col2);
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({map: glowTex, color: col, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: .55, toneMapped: false})); halo.scale.set(5.2, 5.2, 1); halo.position.y = 1.9; g.add(halo);
  g.position.set(x, hgt(x, z), z); SC.add(g); PU.push({k, x, z, g, obj, beam: col2, halo, t: 0}) }
function puAnim(dt) { scanTex.offset.y -= dt * .35; for (const p of PU) { if (p.t > 0) { if (p.pop > 0) { p.pop -= dt; p.g.visible = true; p.obj.scale.setScalar(M.max(.01, p.pop * 3)); p.halo.material.opacity = p.pop * 2 } else p.g.visible = false; continue }
  p.g.visible = true; const s = p.grow !== undefined ? (p.grow = M.min(1, p.grow + dt * 2.5)) : 1; if (!p.mag) p.obj.scale.setScalar(M.max(.01, s) * 1.5);
  if (camDist2(p.x, p.z) < 55 * 55 && (p.lt = (p.lt || rnd(.3)) - dt) <= 0) { p.lt = .3; lightAt(p.mag ? p.mx : p.x, 2.2, p.mag ? p.mz : p.z, PUK[p.k][0], 26 + 10 * M.sin(G.t * 6 + p.x), .34, 'pu' + PU.indexOf(p)) } p.obj.position.y = 2.25 + M.sin(G.t * 2.6 + p.x) * .28; p.obj.rotation.y += dt * (p.k === 'cash' ? 3.8 : 1.8); if (p.obj.userData.hx) p.obj.userData.hx.rotation.z -= dt * 3.4;
  p.beam.material.opacity = .32 + .14 * M.sin(G.t * 4 + p.z); p.halo.material.opacity = .45 + .15 * M.sin(G.t * 5 + p.x) } }
// SHOCKWAVE: every car has one. A ring of force that throws everything near you away, hurts it, and lifts it off the ground
const AOE_CD = 5, AOE_R = 18;
const SPR = [], sprGeo = (() => { const pts = [], n = 160, coils = 7; for (let i = 0; i <= n; i++) { const t = i / n, a = t * coils * TAU; pts.push(new THREE.Vector3(t, M.cos(a) * .13, M.sin(a) * .13)) } return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 220, .022, 5, false) })();
const sprM = new THREE.MeshStandardMaterial({color: '#d8dde4', metalness: .95, roughness: .22, emissive: '#5fe0ff', emissiveIntensity: .25}), padM = new THREE.MeshStandardMaterial({color: '#ffd23f', metalness: .4, roughness: .4});
// shockwave heads: what flies out on the end of each spring (picked in the garage Loadout tab)
const SPH = ['mace', 'star', 'saw', 'axe', 'lance', 'pad'], SPHN = {mace: 'Spiked Mace', star: 'Ninja Star', saw: 'Saw Blade', axe: 'Battle Axe', lance: 'Lance', pad: 'Bumper Pad'};
const steelM = new THREE.MeshStandardMaterial({color: '#c3c9d1', metalness: .95, roughness: .2}), ironM = new THREE.MeshStandardMaterial({color: '#2c2f34', metalness: .85, roughness: .35}), hotM = new THREE.MeshStandardMaterial({color: '#ff3a2a', emissive: '#ff2a10', emissiveIntensity: 1.4, metalness: .5, roughness: .3});
const SPHG = {};
function sprHeadGeo(k) { if (SPHG[k]) return SPHG[k]; const ni = g => g.index ? g.toNonIndexed() : g, mg = a => mergeGeometries(a.map(g => { g = ni(g); if (g.attributes.uv) g.deleteAttribute('uv'); return g })); let r;
 if (k === 'mace') { const core = new THREE.IcosahedronGeometry(.27, 1), sp = []; const ico = new THREE.IcosahedronGeometry(1, 0), pa = ico.attributes.position, seen = new Set(), v = new THREE.Vector3();
  for (let i = 0; i < pa.count; i++) { v.fromBufferAttribute(pa, i).normalize(); const key = v.toArray().map(x => x.toFixed(2)).join(); if (seen.has(key)) continue; seen.add(key); const c = new THREE.ConeGeometry(.075, .3, 6).translate(0, .38, 0); c.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), v)); sp.push(c) }
  r = [mg([core]), mg(sp)] }
 else if (k === 'star') { const sh = new THREE.Shape(); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU, rr = i % 2 ? .12 : .5; i ? sh.lineTo(M.cos(a) * rr, M.sin(a) * rr) : sh.moveTo(rr, 0) } sh.closePath(); const h = new THREE.Path(); h.absarc(0, 0, .06, 0, TAU, true); sh.holes.push(h);
  const g = new THREE.ExtrudeGeometry(sh, {depth: .04, bevelEnabled: true, bevelThickness: .02, bevelSize: .03, bevelSegments: 1}); g.center(); g.rotateY(M.PI / 2); r = [mg([g]), mg([new THREE.TorusGeometry(.085, .018, 6, 16).rotateY(M.PI / 2)])] }
 else if (k === 'saw') { const sh = new THREE.Shape(), n = 16; for (let i = 0; i < n * 2; i++) { const a = i / (n * 2) * TAU, rr = i % 2 ? .4 : .5, a2 = a + (i % 2 ? 0 : .12); i ? sh.lineTo(M.cos(a2) * rr, M.sin(a2) * rr) : sh.moveTo(rr, 0) } sh.closePath(); const h = new THREE.Path(); h.absarc(0, 0, .08, 0, TAU, true); sh.holes.push(h);
  const g = new THREE.ExtrudeGeometry(sh, {depth: .03, bevelEnabled: false}); g.center(); g.rotateX(M.PI / 2); r = [mg([g]), mg([new THREE.CylinderGeometry(.11, .11, .09, 12)])] }
 else if (k === 'axe') { const bl = s2 => { const sh = new THREE.Shape(); sh.moveTo(.02, .08 * s2); sh.quadraticCurveTo(.2, .1 * s2, .3, .48 * s2); sh.quadraticCurveTo(.12, .36 * s2, -.04, .42 * s2); sh.quadraticCurveTo(-.02, .2 * s2, -.08, .08 * s2); sh.closePath(); return sh };
  const g = new THREE.ExtrudeGeometry([bl(1), bl(-1)], {depth: .05, bevelEnabled: true, bevelThickness: .015, bevelSize: .02, bevelSegments: 1}); g.translate(0, 0, -.025); r = [mg([g]), mg([new THREE.BoxGeometry(.2, .22, .12), new THREE.ConeGeometry(.04, .2, 6).rotateZ(-M.PI / 2).translate(.18, 0, 0)])] }
 else if (k === 'lance') { r = [mg([new THREE.ConeGeometry(.12, .9, 8).rotateZ(-M.PI / 2).translate(.45, 0, 0)]), mg([new THREE.CylinderGeometry(.2, .2, .06, 16).rotateZ(M.PI / 2)])] }
 else r = [mg([new THREE.CylinderGeometry(.42, .42, .14, 16).rotateZ(M.PI / 2)]), null];
 return SPHG[k] = r }
function sprHead(k) { const g = new THREE.Group(), [a, b] = sprHeadGeo(k); g.add(new THREE.Mesh(a, k === 'pad' ? padM : k === 'mace' ? ironM : steelM)); if (b) g.add(new THREE.Mesh(b, k === 'mace' ? steelM : k === 'lance' ? ironM : hotM)); if (k !== 'pad') g.scale.setScalar(1.4); return g }
function springs(c, n = 8) { for (let i = 0; i < n; i++) { const hk = c.me && SPH.includes(S.set.sprH) ? S.set.sprH : c.me ? 'mace' : SPH[c.i % 5], a = c.h + i / n * TAU, g = new THREE.Group(), s = new THREE.Mesh(sprGeo, sprM), pad = sprHead(hk); g.add(s); g.add(pad);
  g.position.set(c.x, c.y + .75, c.z); g.rotation.y = a; SC.add(g); SPR.push({g, s, pad, hk, t: 0, T: .62, L: AOE_R * .5 + rnd(-.8, .8), a, c}) } }
function sprStep(dt) { for (let i = SPR.length - 1; i >= 0; i--) { const p = SPR[i]; p.t += dt; const u = p.t / p.T; if (u >= 1) { SC.remove(p.g); SPR.splice(i, 1); continue }
  const ext = u < .3 ? 1 - (1 - u / .3) ** 3 : u < .55 ? 1 + M.sin((u - .3) / .25 * M.PI * 3) * .08 * (1 - (u - .3) / .25) : 1 - ((u - .55) / .45) ** 2, L = M.max(.05, p.L * ext);
  p.g.position.set(p.c.x, p.c.y + .75, p.c.z); p.s.scale.set(L, 1, 1); p.pad.position.x = L + (p.hk === 'pad' ? .07 : p.hk === 'mace' ? .42 : p.hk === 'star' ? .63 : p.hk === 'saw' ? .67 : .07); if (p.hk === 'star') p.pad.rotation.x += dt * 40; else if (p.hk === 'saw') p.pad.rotation.y += dt * 45; else if (p.hk === 'mace') p.pad.rotation.x += dt * 12 } }
// blast types: Springs (the shockwave), EMP Pulse, Gravity Well, Flame Nova, Frost Nova. Picked in the garage Loadout tab
const BLK = ['spring', 'emp', 'grav', 'flame', 'frost'], BLN = {spring: 'Spring Shockwave', emp: 'EMP Pulse', grav: 'Gravity Well', flame: 'Flame Nova', frost: 'Frost Nova'}, BLI = {spring: '✹', emp: '⚡', grav: '🌀', flame: '🔥', frost: '❄'};
const PULLS = [];
function blastDmg() { return G.mode === 'city' ? 46 : G.guns ? 20 : 8 }
function blastOther(c, t) { const x = c.x, y = c.y, z = c.z, R = AOE_R * (t === 'grav' ? 1.25 : 1), col = {emp: '#7fd0ff', grav: '#b36bff', flame: '#ff7a1a', frost: '#bfefff'}[t];
 const hit = []; for (const o of G.cars) { if (o === c || !o.alive) continue; const dx = o.x - x, dz = o.z - z, d = M.hypot(dx, dz); if (d > R) continue; hit.push([o, dx, dz, d, 1 - d / R]) }
 const shove = (o, dx, dz, d, k) => { const push = (22 + 18 * k) * M.min(1.5, 2400 / M.max(1500, o.m)); o.vx += dx / (d || 1) * push; o.vz += dz / (d || 1) * push; if (!o.air) { o.air = 1; o.airT = 0 } o.vy = M.max(o.vy, 5 + 6 * k); o.w += rnd(-3, 3) * k; o.rollV += rnd(-2, 2) * k };
 for (const [o, dx, dz, d, k] of hit) { o.lastHit = {by: c, t: G.t, how: 'boom'}; if (o.ai) { o.ai.rev = 0; o.ai.st = 0 } if (t !== 'grav') shove(o, dx, dz, d, k);
  if (t === 'emp') { o.emp = M.max(o.emp || 0, 2.2 + 1.3 * k); o.spCD = M.max(o.spCD || 0, 3); hurt(o, o.civ ? 999 : blastDmg() * .45 * (.4 + .6 * k), c, 'total'); if (typeof bolt === 'function') bolt(x, y + 1.2, z, o.x, o.y + 1, o.z, '#9fe0ff'); sparks(o.x, o.y + 1, o.z, 12, 0, 0) }
  else if (t === 'grav') { hurt(o, o.civ ? 999 : blastDmg() * .35 * (.4 + .6 * k), c, 'total') }
  else if (t === 'flame') { o.burn = M.max(o.burn || 0, 2.5 + 1.5 * k); o.burnBy = c; hurt(o, o.civ ? 999 : blastDmg() * .4 * (.4 + .6 * k), c, 'fire') }
  else if (t === 'frost') { o.frz = M.max(o.frz || 0, 3 + 1.5 * k); hurt(o, o.civ ? 999 : blastDmg() * .4 * (.4 + .6 * k), c, 'total') } }
 if (t === 'grav') PULLS.push({c, t: 0, T: .9, R, x, z});
 ringFx(x, y, z, col, R, .5); ringFx(x, y, z, '#ffffff', R * .5, .3); kfx('flash', x, y + 1, z, 3, 12, .14, col, {add: 1, pop: .3, hold: .3});
 const n = t === 'grav' ? 0 : 40; for (let i = 0; i < n; i++) { const a = i / n * TAU, v = rnd(16, 26), cc = new THREE.Color(col); PADD.add(x + M.cos(a), y + .6, z + M.sin(a), M.cos(a) * v, rnd(.5, 2), M.sin(a) * v, rnd(.4, .7), t === 'frost' ? .5 : .7, 1, cc.r, cc.g, cc.b, 1, 0, 2.5) }
 if (t === 'flame') for (let i = 0; i < 24; i++) { const a = i / 24 * TAU; fire(x + M.cos(a) * R * .55, y + .4, z + M.sin(a) * R * .55, 1) }
 lightAt(x, y + 2, z, col, 150, .35); shake(c.me ? .8 : .35); fx(t === 'emp' ? 'zap' : t === 'flame' ? 'flame' : t === 'frost' ? 'freeze' : 'pound', dv(x, z));
 if (c.me) popTxt(c, BLN[t].toUpperCase(), col) }
function pullStep(dt) { for (let i = PULLS.length - 1; i >= 0; i--) { const P = PULLS[i]; P.t += dt; const c = P.c, x = c.x, z = c.z;
  for (const o of G.cars) { if (o === c || !o.alive) continue; const dx = x - o.x, dz = z - o.z, d = M.hypot(dx, dz); if (d > P.R || d < c.L * 1.4) continue; const f = 34 * dt * (1 - d / P.R * .5); o.vx += dx / d * f; o.vz += dz / d * f }
  for (let n = 0; n < 6; n++) { const a = rnd(TAU), r = P.R * rnd(.5, 1); PADD.add(x + M.cos(a) * r, c.y + rnd(.3, 2), z + M.sin(a) * r, -M.cos(a) * r * 2.2 - M.sin(a) * 8, 0, -M.sin(a) * r * 2.2 + M.cos(a) * 8, .4, .35, -.3, .7, .42, 1, 1, 0, 0) }
  if (P.t >= P.T) { ringFx(x, c.y, z, '#e0b8ff', P.R * .7, .35); for (const o of G.cars) { if (o === c || !o.alive) continue; const dx = o.x - x, dz = o.z - z, d = M.hypot(dx, dz); if (d < P.R) { const k = 1 - d / P.R, push = (22 + 18 * k) * M.min(1.5, 2400 / M.max(1500, o.m)); o.vx += dx / (d || 1) * push; o.vz += dz / (d || 1) * push; o.vy = M.max(o.vy, 5 + 6 * k); if (!o.air) { o.air = 1; o.airT = 0 } o.w += rnd(-3, 3) * k; o.lastHit = {by: c, t: G.t, how: 'boom'} } } PULLS.splice(i, 1) } } }
function shockwave(c) { if (!c.alive || (c.aoeCD || 0) > 0 || G.state !== 'run') return false; c.aoeCD = AOE_CD * (c.boss ? 1.8 : 1); const bt = c.me ? (BLK.includes(S.set.blast) ? S.set.blast : 'spring') : c.boss ? 'spring' : 'spring'; if (bt !== 'spring') { blastOther(c, bt); return true } const x = c.x, y = c.y, z = c.z; springs(c); fx('boing', 1);
 for (const o of G.cars) { if (o === c || !o.alive) continue; const dx = o.x - x, dz = o.z - z, d = M.hypot(dx, dz); if (d > AOE_R) continue; const k = 1 - d / AOE_R, push = (22 + 18 * k) * M.min(1.5, 2400 / M.max(1500, o.m));
  o.vx += dx / (d || 1) * push; o.vz += dz / (d || 1) * push; if (!o.air) { o.air = 1; o.airT = 0 } o.vy = M.max(o.vy, 5 + 6 * k); o.w += rnd(-3, 3) * k; o.rollV += rnd(-2, 2) * k;
  hurt(o, o.civ ? 999 : blastDmg() * (.4 + .6 * k), c, 'total'); o.lastHit = {by: c, t: G.t, how: 'boom'}; if (o.ai) { o.ai.rev = 0; o.ai.st = 0 } }
 for (const p of PROPS) { if (!p.on) continue; const dx = p.x - x, dz = p.z - z, d = M.hypot(dx, dz); if (d > AOE_R) continue; const k = 1 - d / AOE_R; p.vx += dx / (d || 1) * 18 * k * (p.seg ? .5 : 1); p.vz += dz / (d || 1) * 18 * k * (p.seg ? .5 : 1); p.vy += 6 * k; p.air = 1; p.moved = 1; if (p.sm === 'parked') { p.hp -= 30 * k; p.by = c } if (p.k === 'barrel' && !p.lit) { p.lit = .2; p.by = c } }
 ringFx(x, y, z, '#5fe0ff', AOE_R, .45); ringFx(x, y, z, '#ffffff', AOE_R * .6, .3);
 kfx('flash', x, y + 1, z, 3, 14, .14, '#bff4ff', {add: 1, pop: .3, hold: .3}); kfx('ring', x, y + 1, z, 2, AOE_R * 2.2, .35, '#7fe8ff', {add: 1, pop: .9, hold: .4, rot: 0, fps: 30, delay: .08});
 for (let i = 0; i < 14; i++) { const a = i / 14 * TAU; kfx('puff', x + M.cos(a) * 2, y + .4, z + M.sin(a) * 2, 1, rnd(2.2, 3), .7, '#e8e0d4', {vx: M.cos(a) * 22, vz: M.sin(a) * 22, vy: 1, drag: 3, pop: .2, hold: .5, fps: 20, a: .8}) }
 lightAt(x, y + 2, z, 0x7fe8ff, 140, .3); shake(c.me ? .9 : .4); if (G.hitStop !== undefined) G.hitStop = M.max(G.hitStop || 0, .08); fx('pound', dv(x, z)); setTimeout(() => fx('boom3', .6 * dv(x, z)), 40);
 if (c.me) { popTxt(c, 'SHOCKWAVE', '#7fe8ff'); if (G.mode === 'city') cityCombo(60, '') } return true }
function puWant(c, k) { return k === 'fix' ? c.hp < c.hpMax * .98 : k === 'sp' ? c.spCD > 0 : true }
function puHome(p) { p.mag = 0; p.g.position.set(p.x, hgt(p.x, p.z), p.z); p.obj.scale.setScalar(1.5); for (const ch of p.g.children) ch.visible = true }
function puStep(dt) {
 for (const p of PU) { if (p.t > 0) { p.t -= dt; if (p.t <= 0) { p.grow = 0; ringFx(p.x, hgt(p.x, p.z), p.z, PUK[p.k][0], 3, .5) } continue }
  // pick-ups home in on the player once you are close, like XP orbs
  const me = G.me; if (me && me.alive && !p.mag && !G.demo && (me.x - p.x) ** 2 + (me.z - p.z) ** 2 < 13 * 13 && puWant(me, p.k)) { p.mag = 1; p.mx = p.x; p.mz = p.z; p.my = 0; p.mv = 3; for (const ch of p.g.children) ch.visible = ch === p.obj }
  if (p.mag) { if (!me || !me.alive) { puHome(p); continue } p.mv += dt * 55; const dx = me.x - p.mx, dz = me.z - p.mz, dy = me.y - p.my, d = M.hypot(dx, dz, dy) || 1, st = M.min(d, p.mv * dt); p.mx += dx / d * st; p.mz += dz / d * st; p.my += dy / d * st; p.g.position.set(p.mx, p.my, p.mz); p.obj.scale.setScalar(M.max(.35, M.min(1, d / 6)) * 1.5) }
  for (const c of G.cars) { const px = p.mag ? p.mx : p.x, pz = p.mag ? p.mz : p.z; if (p.mag && c !== me) continue; if (!c.alive || (c.x - px) ** 2 + (c.z - pz) ** 2 > (p.mag ? 4 : 10)) continue; if (c.ai && p.k === 'cash') continue; let ok = 1, txt = PUK[p.k][1];
   if (p.k === 'fix') { if (c.hp >= c.hpMax * .98) ok = 0; else { c.hp = M.min(c.hpMax, c.hp + c.hpMax * .3); healFx(c) } }
   else if (p.k === 'wpn') { c.od = 8; c.rearCD = 0; txt = 'Overdrive: weapons fire faster' }
   else if (p.k === 'shield') { c.shield = M.max(c.shield, 8); if (c.me) fx('shield', .8) }
   else if (p.k === 'sp') { if (c.spCD <= 0) ok = 0; else { c.spCD = 0; txt = spOf(c.i)[1] + ' ready' } }
   else if (p.k === 'hover') c.hover = 20; else if (p.k === 'tread') c.tread = 25; else if (p.k === 'boost') c.tank = c.ph.tank; else if (p.k === 'cash') G.cashPick = (G.cashPick || 0) + 250;
   if (!ok) continue; const cx = c.x, cz = c.z; if (p.mag) puHome(p); p.t = p.k === 'hover' || p.k === 'tread' ? 26 : 14; p.pop = .3; const col = PUK[p.k][0], c3 = new THREE.Color(col); lightAt(cx, c.y + 2, cz, col, 90, .35);
   ringFx(cx, c.y, cz, col, 5, .45); for (let n = 0; n < 24; n++) { const a = rnd(TAU); PADD.add(cx, c.y + 1.2, cz, M.cos(a) * rnd(3, 7), rnd(1, 6), M.sin(a) * rnd(3, 7), rnd(.3, .6), rnd(.3, .6), 0, c3.r, c3.g, c3.b, 1, 6, 1) }
   if (c.me) { sfx.pick(); popTxt(c, txt.toUpperCase() + (p.k === 'cash' ? ' +$250' : p.k === 'fix' ? ' +30%' : ''), col) } break } }
}
function aiWeapons(c, ai, t, d, ang) {
 if (!G.guns || !t) return;
 if (c.rearW && (c.rearCD || 0) <= 0 && G.t > (ai.wpT || 0)) { const behind = G.cars.some(o => { if (o === c || !o.alive) return false; const [u, v] = toLocal(c, o.x, o.z); return u < -2 && u > -22 && M.abs(v) < 6 }); if (behind || M.random() < .2) { rearFire(c); ai.wpT = G.t + rnd(2, 5) / ai.aggr } }
 if (!c.roofW && c.spCD <= 0 && G.t > ai.spT) { const q = AIK[spOf(c.i)[0]], back = M.abs(ang) > 2.4, ahead = M.abs(ang) < .3;
  const behind = () => G.cars.some(o => { if (o === c || !o.alive) return false; const [u, v] = toLocal(c, o.x, o.z); return u < -2 && u > -q[1] && M.abs(v) < 4 });
  if (d >= q[0] && d <= q[1] && (q[2] === 'a' || (q[2] === 'f' && ahead) || (q[2] === 'r' && (back || behind())))) { special(c); ai.spT = G.t + rnd(1, 4) / ai.aggr } }
 if (c.hp < c.hpMax * .35 && !ai.fixGo) { let best = null, bd = 45; for (const p of PU) if (p.k === 'fix' && p.t <= 0) { const dd = M.hypot(p.x - c.x, p.z - c.z); if (dd < bd) { bd = dd; best = p } } if (best) { ai.fixGo = best; ai.fixT = 6 } }
}
