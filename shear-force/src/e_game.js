// ===== Shear Force — game: the test shootout =====
const ST = { score: 0, shots: 0, hits: 0, kills: 0, taken: 0, heads: 0, combo: 0, comboT: 0, maxCombo: 0, cars: 0 };
let PI = 0, waveI = 0, waveT = 0, waveSp = [], phase = 'intro', phaseT = 0, banner = null, tut = null, TXT = [], vignette = 0, PICKS = [], camKick = 0;
const INPUT = { down: false, sx: 0, sy: 0, id: null, mouse: false };
function addScore(n, pos, label, big) { ST.score += n; if (pos) TXT.push({ p: pos.clone(), t: 0, s: label ? label + ' +' + n : '+' + n, c: label ? '#ffd36b' : '#fff', big }) }
function say(s, c = '#ffd36b', big = 1, pos) { TXT.push({ p: pos ? pos.clone() : null, t: 0, s, c, big }) }

function startSlice() {
  clearFX(); ENEMIES.forEach(e => dispose(e.C)); ENEMIES = []; PICKS = []; TXT = [];
  buildArena(); scene.add(camera); spawnHero(); Object.assign(ST, { score: 0, shots: 0, hits: 0, kills: 0, taken: 0, heads: 0, combo: 0, maxCombo: 0, cars: 0 });
  PI = 0; HERO.x = -5; HERO.C.root.position.set(HERO.x, 0, .15); phase = 'intro'; phaseT = 0; play(HERO.C, 'run', .1);
  G.state = 'play'; music('city'); banner = { img: 'text_ready', t: 0, d: 1.3 };
}
function arrive() { phase = 'fight'; play(HERO.C, 'crouch', .15); waveI = 0; waveT = -.3; waveSp = []; banner = { img: 'text_go', t: 0, d: .9 }; sfx('confirm', .7) }
function sliceClear() {
  phase = 'clear'; phaseT = 0; HERO.up = 0; banner = { s: 'Street Clear!', t: 0, d: 2, c: '#9fffb0' }; play(HERO.C, 'win', .2); sfx('confirm', .9);
  setTimeout(showResults, 2200);
}
// ---------- enemies ----------
const _a = V3(), _b = V3();
function heroTarget(out = V3()) { return out.set(HERO.C.root.position.x + .1, 1.5, .15) }
function exposed() { return HERO.up > .5 && phase === 'fight' && G.state === 'play' }
function hiddenE(e) { return e.C.sink > e.C.T.h * .55 }
function updEnemy(e, dt) {
  e.t += dt; e.age += dt; const d = D(), C = e.C, R = C.root; updFlash(C, dt);
  if (e.dead) { e.t2 = (e.t2 || 0) + dt; if (e.t2 > .5 && C.baseY) { C.sink = Math.min(C.T.h, C.sink + dt * 3); C.model.position.y = -C.sink } if (e.t2 > 1.4) { R.position.y -= dt * 1.5; if (e.t2 > 2.4) { e.gone = true; dispose(C) } } return }
  C.model.position.y = -C.sink / C.model.scale.y * C.model.scale.y; C.model.position.y = -C.sink;
  if (e.st === 'beam') { const k = clamp(e.t / 1.3, 0, 1); R.position.y = lerp(9, 0, ease(k)); e.beamFx.material.opacity = Math.sin(Math.min(1, e.t / 1.6) * Math.PI) * .45; if (e.t > 1.6) { scene.remove(e.beamFx); e.st = 'idle'; e.t = 0; play(C, 'taunt', .1) } return }
  if (e.st === 'walkin') { R.position.x -= 1.8 * dt; if (Math.random() < dt * 3) shake(.04); if (R.position.x <= e.x) { R.position.x = e.x; e.st = 'idle'; e.t = 0; play(C, 'idle'); R.rotation.y = -Math.PI / 2 + .45; sfx('growl', .5, .7) } return }
  if (e.st === 'rise') { if (e.t > 0) { C.sink = Math.max(0, C.sink - dt * C.T.h * 4.5); if (C.sink <= 0) { e.st = 'idle'; e.t = 0; if (Math.random() < .3) play(C, 'taunt', .1) } } return }
  if (e.st === 'duck') { C.sink = Math.min(C.T.h * .95, C.sink + dt * C.T.h * 4); if (e.t > e.duckT) { e.st = 'rise'; e.t = 0 } return }
  if (e.st === 'hurt') { if (e.t > .4) { e.st = 'idle'; e.t = 0; play(C, 'idle', .15) } return }
  if (e.st === 'idle') {
    if (!isIdle(C)) { const a = C.acts[C.cur]; if (a && !a.isRunning()) play(C, 'idle', .2) }
    if (tut && tut.k === 'shoot' && e.opt.tut) return;
    if (e.t > e.next * d.fire) { e.st = 'aim'; e.t = 0; e.warn = d.warn * (e.type === 'robot' ? 1.25 : 1) * (e.opt.forceWarn ? 1.4 : 1); e.warnDur = e.warn; sfx(e.type === 'robot' ? 'poweron' : 'growl', .35, rnd(1.1, 1.4));
      if (!SAVE.tut.duck && !tut && HERO.up > .5) { tut = { k: 'duck', t: 0 }; G.tutSlow = 1 } }
    return }
  if (e.st === 'aim') {
    e.warn -= dt; if (e.warn > 0) return;
    replay(C, 'attack'); const m = muzzlePos(C, _a), tgt = heroTarget(_b);
    if (e.type === 'robot') { muzzle(m, 1.6, 0x66ccff); sfx('robotshot', .9); enemyShot(m, tgt, .95 * d.bullet, 0x66ccff, .26) }
    else { sfx('alienshot', .55, rnd(.9, 1.15)); enemyShot(m, tgt, .8 * d.bullet, 0x8dff5a);
      if (e.type === 'alien_tall') setTimeout(() => { if (!e.dead && G.state === 'play') { enemyShot(muzzlePos(C, V3()), heroTarget(V3()).add(V3(0, rnd(-.2, .2), 0)), .8 * d.bullet, 0x8dff5a); sfx('alienshot', .45, 1.2) } }, 220) }
    e.shots++; e.t = 0; e.next = rnd(1.2, 2.3);
    if (e.slot.ch > 0 && Math.random() < .45) { e.st = 'duck'; e.duckT = rnd(.9, 1.7) } else e.st = 'idle';
  }
}
function isIdle(C) { return C.cur === C.T.A.idle }
function hurtEnemy(e, dmg, head, pt) {
  e.hp -= dmg; flashChar(e.C, 1); sfx(e.type === 'robot' ? 'metalhit' : pick(['bodyhit', 'bodyhit2']), .7, rnd(.9, 1.2));
  if (e.type !== 'robot') gooSplat(pt, 0x8dff5a, .5); else sparks(pt, .9);
  if (e.hp <= 0) { killEnemy(e, head); return }
  if (e.st !== 'walkin' && e.st !== 'beam') { e.st = 'hurt'; e.t = 0; e.warn = 0; replay(e.C, 'hit') }
  TXT.push({ p: pt.clone(), t: 0, s: '-' + dmg, c: '#fff' });
}
function killEnemy(e, head, how) {
  if (e.dead) return; e.dead = true; e.warn = 0; play(e.C, 'death', .06); ST.kills++; G.hitstop = .05;
  if (G.t - ST.comboT < 1.8) ST.combo = Math.min(ST.combo + 1, 9); else ST.combo = 1; ST.comboT = G.t; ST.maxCombo = Math.max(ST.maxCombo, ST.combo);
  const hp = headPos(e.C, V3()); addScore(e.C.T.score * (head ? 2 : 1) * ST.combo, hp, head ? 'Headshot' : ST.combo > 1 ? 'Combo x' + ST.combo : '', head);
  if (head) ST.heads++;
  if (e.type === 'robot') { explosion(chestPos(e.C, V3()), 1.1); for (let i = 0; i < 8; i++) debris(null, chestPos(e.C, V3()), 0xf2c21b, rnd(.08, .18)); }
  else { sfx('splat', .8, rnd(.9, 1.2)); sfx('roar', .35, rnd(1.4, 1.7)); gooSplat(hp, e.type === 'glow' ? 0xffd23a : 0x8dff5a, 1.4) }
  if (e.type === 'glow') PICKS.push({ g: pick(['smg', 'shotgun', 'slowmo']), p: hp.clone(), t: 0 });
  if (e.st === 'beam' && e.beamFx) scene.remove(e.beamFx);
}
// ---------- cars: shoot them enough and they blow ----------
function carHit(car, pt) {
  if (!car.alive) return; car.hp--; sparks(pt, .7); sfx(pick(['metalhit', 'ricochet']), .55, rnd(.9, 1.2));
  if (car.hp === Math.floor(car.max / 2)) say('Car Is Smoking!', '#ffb347', 0, pt);
  if (car.hp <= 0) blowCar(car);
}
function blowCar(car) {
  car.alive = false; ST.cars++; const p = V3(car.x, .8, car.z); explosion(p, 1.5); sfx('glass', .7);
  car.o.position.y += .3; car.o.rotation.z += rnd(-.25, .25); car.o.traverse(m => { if (m.isMesh) { m.material = m.material.clone(); m.material.color.multiplyScalar(.22) } });
  for (const n of ['debris-door', 'debris-tire', 'debris-bumper', 'debris-plate-a', 'debris-door-window', 'debris-tire']) debris(n, p.clone().add(V3(rnd(-1, 1), .8, 0)), 0, rnd(.7, 1.1), V3(rnd(-5, 5), rnd(5, 9), rnd(-2, 4)));
  car.smoke = 6; addScore(500, p.clone().add(V3(0, 1.5, 0)), 'Car Blast', true);
  for (const e of ENEMIES) if (!e.dead && Math.hypot(e.C.root.position.x - car.x, e.C.root.position.z - car.z) < 4) killEnemy(e, false, 'boom');
}
// ---------- projection helpers ----------
const _p = V3();
function proj(v) { _p.copy(v).project(camera); return { x: (_p.x + 1) / 2 * SW, y: (1 - _p.y) / 2 * SH, z: _p.z } }
function pxRad(v, R) { return R * (SH / 2) / (Math.tan(camera.fov * Math.PI / 360) * camera.position.distanceTo(v)) }
const _box = new THREE.Box3();
function carScreenRect(car) { _box.setFromObject(car.o); const c = [], mn = _box.min, mx = _box.max; for (const x of [mn.x, mx.x]) for (const y of [mn.y, mx.y]) for (const z of [mn.z, mx.z]) c.push(proj(V3(x, y, z))); return { x0: Math.min(...c.map(p => p.x)), x1: Math.max(...c.map(p => p.x)), y0: Math.min(...c.map(p => p.y)), y1: Math.max(...c.map(p => p.y)), z: proj(V3(car.x, .8, car.z)).z } }
// ---------- hero shooting ----------
function findTarget(sx, sy, pad) {
  let best = null, bd = 1e9; const take = (o, d) => { if (d < bd) { bd = d; best = o } };
  for (const e of ENEMIES) { if (e.dead || hiddenE(e) || e.st === 'beam' && e.C.root.position.y > 3) continue;
    const h = headPos(e.C, V3()), c = chestPos(e.C, V3()), hp = proj(h), cp = proj(c), hr = pxRad(h, e.type === 'robot' ? .45 : .42), cr = pxRad(c, e.type === 'robot' ? .7 : .55);
    const dh = Math.hypot(sx - hp.x, sy - hp.y), dc = Math.hypot(sx - cp.x, sy - cp.y);
    if (dh < hr + pad * .6) take({ k: 'en', e, head: true, pt: h }, dh * .8); else if (dc < cr + pad) take({ k: 'en', e, head: false, pt: c }, dc) }
  if (!best) for (const car of WORLD.cars) { if (!car.alive) continue; const r = carScreenRect(car); if (sx > r.x0 && sx < r.x1 && sy > r.y0 && sy < r.y1) { const pt = missPoint(sx, sy, car.z + 1.2); take({ k: 'car', car, pt }, 500) } }
  return best;
}
const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
function missPoint(sx, sy, z = -6) { ndc.set(sx / SW * 2 - 1, -(sy / SH) * 2 + 1); ray.setFromCamera(ndc, camera); const out = V3(); if (!ray.ray.intersectPlane(new THREE.Plane(V3(0, 0, 1), -z), out)) out.copy(ray.ray.at(20, V3())); if (out.y < 0) ray.ray.intersectPlane(new THREE.Plane(V3(0, 1, 0), 0), out); return out }
function fire(sx, sy) {
  const g = GUNS[HERO.gun]; if (G.t - HERO.last < g.iv) return; if (HERO.up < .7) return;
  if (HERO.gun === 'pistol') { if (HERO.ammo <= 0) { if (G.t - HERO.last > .35) { sfx('click', .8); HERO.last = G.t; if (!SAVE.tut.reload) tut = { k: 'reload', t: 0 } } return } HERO.ammo-- } else HERO.gAmmo--;
  HERO.last = G.t; HERO.recoil = 1; camKick = HERO.gun === 'shotgun' ? .22 : .1; ST.shots++; buzz(8);
  const m = muzzlePos(HERO.C, V3()); muzzle(m, HERO.gun === 'shotgun' ? 1.6 : 1); shell(m.clone().add(V3(-.25, .05, 0)));
  sfx(pick(g.snd), HERO.gun === 'smg' ? .6 : .85, rnd(.94, 1.06));
  const pad = INPUT.mouse ? 10 : 26; // aim assist is stronger on touch
  const spread = HERO.gun === 'shotgun' ? [[0, 0], [-34, -18], [34, 16], [-18, 34], [20, -30]] : [[0, 0]];
  let any = false; const hitE = new Set();
  for (const [ox, oy] of spread) { const T = findTarget(sx + ox, sy + oy, pad); if (T) { if (T.k === 'en' && hitE.has(T.e)) continue; any = true; if (T.k === 'en') hitE.add(T.e); tracer(m, T.pt); if (T.k === 'en') hurtEnemy(T.e, T.head ? 2 : 1, T.head, T.pt); else carHit(T.car, T.pt) } else if (!ox) { const mp = missPoint(sx, sy); tracer(m, mp); dustHit(mp) } }
  if (any) ST.hits++;
  if (HERO.gun !== 'pistol' && HERO.gAmmo <= 0) { HERO.gun = 'pistol'; say('Back To Pistol', '#fff', 0) }
}
function playerHit() {
  if (HERO.inv > 0 || G.state !== 'play') return; HERO.hearts--; ST.taken++; HERO.inv = 1.1; vignette = 1; shake(.55); buzz(60); sfx('bodyhit', 1, .7); sfx('drop', .5);
  replay(HERO.C, 'hit', .05); HERO.hurtT = .35; ST.combo = 0;
  if (HERO.hearts <= 0) { HERO.hearts = 0; G.state = 'dying'; G.dieT = 0; play(HERO.C, 'death', .1); music(null) }
}
// ---------- update ----------
function update(dt) {
  G.t += dt; trauma = Math.max(0, trauma - dt * 1.4); vignette = Math.max(0, vignette - dt * 1.6); camKick = Math.max(0, camKick - dt * 2.5);
  if (banner) { banner.t += dt; if (banner.t > banner.d) banner = null }
  TXT.forEach(t => t.t += dt); TXT = TXT.filter(t => t.t < (t.big ? 1.4 : .8));
  HERO.inv = Math.max(0, HERO.inv - dt); HERO.recoil = Math.max(0, HERO.recoil - dt * 9); HERO.hurtT = Math.max(0, HERO.hurtT - dt);
  if (G.slowmo > 0) G.slowmo -= dt / .4;
  const C = HERO.C, R = C.root;
  if (G.state === 'dying') { G.dieT += dt; C.mixer.update(dt); if (G.dieT > 1.6) { G.state = 'cont'; showContinue() } return }
  if (phase === 'intro') { phaseT += dt; HERO.x += 4 * dt; R.position.x = HERO.x; if (HERO.x >= 0) { HERO.x = 0; R.position.x = 0; arrive() } }
  else if (phase === 'fight') {
    HERO.want = INPUT.down; const wasUp = HERO.up > .5;
    HERO.up = clamp(HERO.up + (HERO.want ? 1 : -1) * dt * 8, 0, 1);
    if (wasUp !== HERO.up > .5) sfx('whoosh', .25, rnd(1.3, 1.6));
    if (HERO.hurtT <= 0) play(C, HERO.want ? 'aim' : 'crouch', .09);
    if (!HERO.want && HERO.gun === 'pistol' && HERO.ammo < 8) { HERO.reload += dt; if (HERO.reload > .5) { HERO.ammo = 8; HERO.reload = 0; sfx('magin', .8) } } else HERO.reload = 0;
    if (INPUT.down) fire(INPUT.sx, INPUT.sy);
    if (HERO.want) { const T = missPoint(INPUT.sx, INPUT.sy); const dx = T.x - R.position.x, dz = T.z - R.position.z; R.rotation.y = lerp(R.rotation.y, Math.atan2(dx, dz) * .65 + Math.PI / 2 * .35, .35); HERO.pitch = clamp(Math.atan2(T.y - 1.4, Math.hypot(dx, dz)), -.6, .7) } else { R.rotation.y = lerp(R.rotation.y, Math.PI / 2 - .2, .2); HERO.pitch *= .8 }
    // waves
    const P = WORLD.points[0], WV = ARENA.waves; waveT += dt; const wave = WV[waveI];
    if (wave) { for (let i = 0; i < wave.length; i++) if (!waveSp[i] && waveT >= wave[i][0]) { const [, k, si, o] = wave[i]; waveSp[i] = spawnEnemy(k, P.slots[si], Object.assign({}, o || {})); if (o && o.tut === 'shoot' && !SAVE.tut.shoot) tut = { k: 'shoot', t: 0, e: waveSp[i] } }
      if (waveSp.length === wave.length && waveSp.every(x => x.dead)) { waveI++; waveT = -.6; waveSp = []; if (waveI < WV.length) { say('Wave ' + (waveI + 1), '#fff', 1); sfx('ship', .4) } } }
    else if (ENEMIES.every(e => e.dead)) sliceClear();
  } else if (phase === 'clear') phaseT += dt;
  C.mixer.update(dt); if (HERO.want && phase === 'fight') aimTorso(C, HERO.pitch * .8 + HERO.recoil * .1);
  if (tut) { tut.t += dt;
    if (tut.k === 'shoot' && ST.kills > 0) { SAVE.tut.shoot = 1; persist(); tut = null }
    else if (tut.k === 'duck' && HERO.up < .4) { SAVE.tut.duck = 1; persist(); tut = null; G.tutSlow = 0 }
    else if (tut.k === 'duck' && tut.t > 2.5) { G.tutSlow = 0; if (tut.t > 4) tut = null }
    else if (tut.k === 'reload' && HERO.ammo === 8) { SAVE.tut.reload = 1; persist(); tut = null } }
  for (const e of ENEMIES) { updEnemy(e, dt); e.C.mixer.update(dt) } ENEMIES = ENEMIES.filter(e => !e.gone);
  // enemy shots
  for (const b of EB) { b.t += dt / b.dur; b.m.position.lerpVectors(b.from, b.to, Math.min(1, b.t)); b.m.position.y += Math.sin(Math.min(1, b.t) * Math.PI) * .6; b.trail += dt; if (b.trail > .03) { b.trail = 0; flip('puff', b.m.position, .35, .25, { color: b.col, op: .6 }) }
    if (b.t >= 1) { b.done = true; scene.remove(b.m); if (exposed()) playerHit(); else { const cp = V3(HERO.C.root.position.x + 1.1, COVER_H - .1, .3); sparks(cp, .8); flip('puff', cp, .9, .4, { color: b.col }); sfx(pick(['ricochet', 'metalhit']), .5, rnd(.9, 1.2)) } } }
  EB = EB.filter(b => !b.done);
  for (const car of WORLD.cars) if (car.smoke > 0 || (car.alive && car.hp <= car.max / 2)) { if (car.smoke > 0) car.smoke -= dt; if (Math.random() < dt * 6) flip('smoke', V3(car.x + rnd(-.8, .8), 1.4, car.z), rnd(.8, 1.4), 1.3, { vy: 1.2, grow: 1, op: .6 }) }
  for (const p of PICKS) { p.t += dt; if (p.t > .7 && !p.got) { p.got = true; if (p.g === 'slowmo') { G.slowmo = 5; say('Slow-Mo!', '#9fd6ff', 1) } else { HERO.gun = p.g; HERO.gAmmo = GUNS[p.g].ammo; say(GUNS[p.g].name + '!', '#ffd36b', 1); sfx(p.g === 'shotgun' ? 'pump' : 'magin', .9) } sfx('confirm', .7) } } PICKS = PICKS.filter(p => p.t < 1.2);
  updSprites(dt); updTracers(dt); updLights(dt); updDebris(dt);
  if (WORLD.ufo) { const u = WORLD.ufo; u.g.position.y = u.y + Math.sin(G.t * 1.3) * .3; u.g.rotation.y += dt * .3; u.ring.position.y = u.g.position.y - .2 }
  // camera: side view, hero on the left fifth of the screen, tiny kick on each shot
  const CZ = 12.5, halfW = (CZ + 3) * Math.tan(camera.fov * Math.PI / 360) * camera.aspect, camX = R.position.x + halfW * (1 - 2 * .2);
  const sh = trauma * trauma * .35; camera.position.set(lerp(camera.position.x, camX, phase === 'intro' ? 1 : .1) + (Math.random() - .5) * sh, 5.4 + (Math.random() - .5) * sh, CZ + camKick);
  camera.lookAt(camera.position.x, 1.1, -4);
  sun.position.set(camera.position.x - 14, 20, 12); sun.target.position.set(camera.position.x, 0, -4);
}
