// ===== Shear Force — game: flow, AI, shooting, HUD =====
const glowTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'); const g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.3, 'rgba(255,220,120,.8)'); g.addColorStop(1, 'rgba(255,120,20,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); const t = new THREE.CanvasTexture(c); return t })();
const ST = { score: 0, shots: 0, hits: 0, kills: 0, taken: 0, heads: 0, combo: 0, comboT: 0, maxCombo: 0, saved: 0, stage0: 0 };
let SI = 0, PI = 0, waveI = 0, waveT = 0, waveSp = [], phase = 'run', phaseT = 0, banner = null, tut = null, TXT = [], vignette = 0, BOSS = null, PICKS = [];
const INPUT = { down: false, sx: 0, sy: 0, id: null, mouse: false };
function addScore(n, pos, label) { ST.score += n; if (pos) TXT.push({ p: pos.clone(), t: 0, s: label ? label + ' ' + n : '+' + n, c: label ? '#ffd36b' : '#fff' }) }
function say(s, c = '#ffd36b', big = 1, pos) { TXT.push({ p: pos ? pos.clone() : null, t: 0, s, c, big }) }

// ---------- flow ----------
function startStage(si) {
  SI = si; clearFX(); ENEMIES.forEach(e => dispose(e.C)); HOSTAGES.forEach(h => dispose(h.C)); ENEMIES = []; HOSTAGES = []; PICKS = []; BOSS = null; TXT = [];
  buildStage(si); scene.add(camera); spawnHero();
  if (si === 0) ST.score = 0; Object.assign(ST, { shots: 0, hits: 0, kills: 0, taken: 0, heads: 0, combo: 0, maxCombo: 0, saved: 0, stage0: ST.score });
  PI = 0; HERO.x = WORLD.points[0].cx - 9; HERO.C.root.position.set(HERO.x, 0, .15); phase = 'run'; phaseT = 0; HERO.run = true; play(HERO.C, 'Run', .1);
  G.state = 'play'; music('music_stage'); banner = { img: 'text_ready', t: 0, d: 1.4 };
}
function arrive() { phase = 'fight'; HERO.run = false; play(HERO.C, 'Crouch', .2); waveI = 0; waveT = -.4; waveSp = []; const P = WORLD.points[PI];
  if (P.def.boss) { spawnBoss(P); music('music_boss'); sfx('howl', .9) } else if (PI > 0 || !banner) banner = { img: 'text_go', t: 0, d: 1 } }
function pointClear() {
  phase = 'clear'; phaseT = 0; HERO.up = 0;
  for (const h of HOSTAGES) if (h.st === 'held') { h.st = 'free'; h.t = 0; play(h.C, 'Run'); h.C.root.rotation.y = -Math.PI / 2; HERO.hearts = Math.min(D().hearts, HERO.hearts + 1); ST.saved++; say('LAMB SAVED +♥', '#9fffb0', 1); sfx('baa', .9, 1.25) }
  if (PI === WORLD.points.length - 1) { setTimeout(stageClear, 1600); return }
  banner = { s: 'AREA CLEAR', t: 0, d: 1.3, c: '#9fffb0' };
}
// ---------- enemies ----------
const _a = V3(), _b = V3(), _c = V3();
function heroTarget(out = V3()) { return out.set(HERO.C.root.position.x + .1, 1.55, .15) }
function exposed() { return HERO.up > .5 && phase !== 'run' && G.state === 'play' }
function updEnemy(e, dt) {
  e.t += dt; e.age += dt; const d = D(), C = e.C;
  if (e.dead) { e.t2 = (e.t2 || 0) + dt; if (e.t2 > 1.6) { C.root.position.y -= dt * 1.2; if (e.t2 > 2.6) { e.gone = true; dispose(C) } } return }
  if (e.st === 'run') { const dir = Math.sign(e.x - C.root.position.x); C.root.position.x += dir * 6 * dt; C.root.rotation.y = -Math.PI / 2; if (Math.sign(e.x - C.root.position.x) !== dir) { C.root.position.x = e.x; e.st = 'idle'; e.t = 0; play(C, 'Idle'); C.root.rotation.y = -Math.PI / 2 + .35 } return }
  if (e.st === 'door') { C.root.position.z = Math.min(e.z, C.root.position.z + dt * 2.2); if (C.root.position.z >= e.z) { e.st = 'idle'; e.t = 0; play(C, 'Idle') } return }
  if (e.st === 'rise') { if (e.t > 0) { play(C, 'Idle', .15); e.st = 'idle'; e.t = 0 } return }
  if (e.st === 'duck') { if (e.t > e.duckT) { play(C, 'Idle', .15); e.st = 'idle'; e.t = 0 } return }
  if (e.st === 'hurt') { if (e.t > .45) { play(C, 'Idle', .15); e.st = 'idle'; e.t = 0 } return }
  if (e.st === 'idle') {
    if (tut && tut.k === 'shoot' && e.opt.tut) return;
    if (e.t > e.next * d.fire) { e.st = 'aim'; e.t = 0; play(C, 'Shoot_OneHanded', .12); e.warn = d.warn * (e.kind === 'red' ? .8 : 1) * (e.opt.forceWarn ? 1.3 : 1); e.warnDur = e.warn; sfx('alert', .45, 1, (C.root.position.x - camera.position.x) / 12);
      if (!SAVE.tut.duck && SI === 0 && !tut && HERO.up > .5) { tut = { k: 'duck', t: 0 }; G.tutSlow = 1 } }
    return }
  if (e.st === 'aim') {
    e.warn -= dt; if (e.warn > 0) return;
    if (e.kind === 'grenadier') { throwNade(chestPos(C, _a).add(V3(-.3, .4, 0)), heroTarget(_b).add(V3(rnd(.2, .6), -1.2, 0)), 1.5 * d.bullet); sfx('woosh', .7) }
    else { const m = muzzlePos(C, _a); muzzle(m, .7); sfx('eshot', .55, rnd(.95, 1.1), (C.root.position.x - camera.position.x) / 12); enemyBullet(m, heroTarget(_b), .55 * d.bullet * (1 + Math.abs(C.root.position.z) * .03)) }
    e.shots++; e.t = 0; e.next = rnd(1.1, 2.2);
    if (e.slot.ch > 0 && Math.random() < .45) { e.st = 'duck'; e.duckT = rnd(.9, 1.7); play(C, 'Crouch', .15) } else { e.st = 'idle'; play(C, 'Idle', .2) }
  }
}
function hidden(e) { return e.C.cur === 'Crouch' && e.slot.ch > 0 && (e.st === 'duck' || e.st === 'rise') }
function killEnemy(e, head, how) {
  if (e.dead) return; e.dead = true; e.warn = 0; play(e.C, 'Death', .08); ST.kills++;
  const base = { grunt: 100, red: 200, armor: 300, supply: 150, grenadier: 200 }[e.kind] || 100;
  if (G.t - ST.comboT < 1.8) ST.combo = Math.min(ST.combo + 1, 9); else ST.combo = 1; ST.comboT = G.t; ST.maxCombo = Math.max(ST.maxCombo, ST.combo);
  const hp = headPos(e.C, V3()); addScore(base * (head ? 2 : 1) * ST.combo, hp, head ? 'HEADSHOT' : ST.combo > 1 ? 'x' + ST.combo : '');
  if (head) ST.heads++; sfx(pick(['yelp1', 'yelp2', 'yelp3']), .8, rnd(.9, 1.15)); flip('puff', hp, 1.1, .5, { grow: .8 });
  if (e.kind === 'supply') { const g = pick(['smg', 'shotgun', 'rifle', 'slowmo']); PICKS.push({ g, p: hp.clone(), t: 0 }) }
}
// ---------- boss: Sergeant Snarl, riot shield ----------
function spawnBoss(P) {
  const C = makeChar('boss'); C.root.position.set(P.cx + 13, 0, -4); C.root.rotation.y = -Math.PI / 2 + .3;
  const sh = prop('metal-panel-screws', 0, 0, { h: 3 }); tint(sh, 0x3a4250, .5); const hp = [.75, 1, 1.25][SAVE.diff] * 40 | 0;
  BOSS = { C, sh, hp, max: hp, st: 'walk', t: 0, tx: P.cx + 10, shield: 1, shots: 0, dead: false, name: 'SERGEANT SNARL', intro: 2.4 }; play(C, 'Walk', 0, .8);
}
function updBoss(b, dt) {
  const C = b.C, d = D(); b.t += dt;
  const sp = C.root.position; b.sh.position.set(sp.x - 1.25 * (b.shield) - .2, lerp(-.6, .25, b.shield), sp.z + .9); b.sh.rotation.set(0, Math.PI / 2 - .25, lerp(-.9, 0, b.shield));
  if (b.dead) { b.dt = (b.dt || 0) + dt; if (Math.random() < dt * 8) explosion(sp.clone().add(V3(rnd(-1, 1), rnd(.5, 3), 0)), .6); if (b.dt > 2.2 && !b.done) { b.done = true; pointClear() } return }
  if (b.intro > 0) { b.intro -= dt; return }
  if (b.st === 'walk') { b.shield = Math.min(1, b.shield + dt * 3); const dir = Math.sign(b.tx - sp.x); sp.x += dir * 1.6 * dt; C.root.rotation.y = dir > 0 ? Math.PI / 2 : -Math.PI / 2 + .3; play(C, 'Walk', .2, .8);
    if (Math.abs(b.tx - sp.x) < .1) { b.st = Math.random() < .65 ? 'lower' : 'throw'; b.t = 0; C.root.rotation.y = -Math.PI / 2 + .3; play(C, 'Idle', .2) } }
  else if (b.st === 'lower') { b.shield = Math.max(0, b.shield - dt * 3.5); if (b.t > .4) { b.st = 'volley'; b.t = 0; b.shots = 0; b.warn = 0 } }
  else if (b.st === 'volley') {
    if (b.warn > 0) { b.warn -= dt; if (b.warn <= 0) { const m = muzzlePos(C, _a); muzzle(m, 1.2); sfx('eshot', .9, .8); enemyBullet(m, heroTarget(_b), .5 * d.bullet); b.shots++; b.t = 0 } }
    else if (b.t > .35) { if (b.shots < 3) { play(C, 'Shoot_OneHanded', .1); b.warn = d.warn * .9; b.warnDur = b.warn; sfx('alert', .6) } else { b.st = 'walk'; b.tx = WORLD.points[PI].cx + rnd(7, 14); play(C, 'Walk', .2, .8) } } }
  else if (b.st === 'throw') { b.shield = Math.max(.4, b.shield - dt * 3); if (b.t > .5) { throwNade(chestPos(C, _a).add(V3(0, 1, 0)), heroTarget(_b).add(V3(rnd(.2, .6), -1.2, 0)), 1.6 * d.bullet); sfx('woosh', .7); b.st = 'walk'; b.tx = WORLD.points[PI].cx + rnd(7, 14) } }
}
function bossHitTest(sx, sy) {
  const b = BOSS; if (!b || b.dead || b.intro > 0) return null;
  const h = proj(headPos(b.C, _a)), c = proj(chestPos(b.C, _b)); const r = pxRad(_b, .9);
  const shieldUp = b.shield > .5;
  if (Math.hypot(sx - h.x, sy - h.y) < r * .8) return { k: 'boss', head: true, shield: shieldUp, pt: _a.clone(), z: h.z };
  if (Math.hypot(sx - c.x, sy - c.y) < r * 1.2) return { k: 'boss', head: false, shield: shieldUp, pt: _b.clone(), z: c.z };
  return null;
}
// ---------- projection helpers ----------
const _p = V3();
function proj(v) { _p.copy(v).project(camera); return { x: (_p.x + 1) / 2 * SW, y: (1 - _p.y) / 2 * SH, z: _p.z } }
function pxRad(v, R) { const d = camera.position.distanceTo(v); return R * (SH / 2) / (Math.tan(camera.fov * Math.PI / 360) * d) }
// ---------- player shooting ----------
function findTarget(sx, sy, pad = 0) {
  let best = null, bd = 1e9; const consider = (o, dist, z) => { const s = dist + z * 40; if (s < bd) { bd = s; best = o } };
  for (const n of NADES) { if (n.dead) continue; const p = proj(n.m.position); const r = pxRad(n.m.position, .5) + 14 + pad; const dd = Math.hypot(sx - p.x, sy - p.y); if (dd < r) consider({ k: 'nade', n, pt: n.m.position.clone() }, dd - 30, 0) }
  for (const e of ENEMIES) {
    if (e.dead || hidden(e)) continue; const h = headPos(e.C, V3()), c = chestPos(e.C, V3()), hp = proj(h), cp = proj(c);
    const rh = pxRad(h, .36) + pad * .5, rc = pxRad(c, .5) + pad;
    const dh = Math.hypot(sx - hp.x, sy - hp.y), dc = Math.hypot(sx - cp.x, (sy - cp.y) * .75);
    if (dh < rh) consider({ k: 'en', e, head: true, pt: h }, dh, hp.z); else if (dc < rc) consider({ k: 'en', e, head: false, pt: c }, dc + 4, cp.z);
  }
  for (const h of HOSTAGES) { if (h.st !== 'held') continue; const c = chestPos(h.C, V3()), cp = proj(c); const dd = Math.hypot(sx - cp.x, sy - cp.y); if (dd < pxRad(c, .55)) consider({ k: 'lamb', h, pt: c }, dd, cp.z) }
  const bt = bossHitTest(sx, sy); if (bt) consider(bt, 0, bt.z);
  for (const p of WORLD.props) { if (!p.alive) continue; const c = V3(p.x, .6, p.z), cp = proj(c); const dd = Math.hypot(sx - cp.x, sy - cp.y); if (dd < pxRad(c, .55)) consider({ k: 'barrel', p, pt: c }, dd + 10, cp.z) }
  return best;
}
const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), plane = new THREE.Plane(V3(0, 0, 1), 6);
function missPoint(sx, sy) { ndc.set(sx / SW * 2 - 1, -(sy / SH) * 2 + 1); ray.setFromCamera(ndc, camera); const out = V3(); if (!ray.ray.intersectPlane(plane, out)) out.copy(ray.ray.at(20, V3())); if (out.y < 0) { ray.ray.intersectPlane(new THREE.Plane(V3(0, 1, 0), 0), out) } return out }
function fire(sx, sy) {
  const g = GUNS[HERO.gun]; if (G.t - HERO.last < g.iv) return; if (HERO.up < .6) return;
  if (HERO.gun === 'pistol') { if (HERO.ammo <= 0) { if (G.t - HERO.last > .3) { sfx('empty', .7); HERO.last = G.t; if (!SAVE.tut.reload && SI === 0) tut = { k: 'reload', t: 0 } } return } HERO.ammo-- } else HERO.gAmmo--;
  HERO.last = G.t; HERO.recoil = 1; ST.shots++; buzz(7);
  const m = muzzlePos(HERO.C, V3()); muzzle(m, HERO.gun === 'shotgun' ? 1.5 : 1);
  sfx(HERO.gun === 'shotgun' ? 'shotgun' : HERO.gun === 'pistol' ? 'shot' : 'mg', HERO.gun === 'pistol' ? .85 : .7, rnd(.95, 1.05));
  const shots = HERO.gun === 'shotgun' ? [[0, 0], [-30, -16], [30, 14], [-16, 30], [18, -28]] : [[0, 0]];
  let any = false;
  for (const [ox, oy] of shots) { const T = findTarget(sx + ox, sy + oy, HERO.gun === 'shotgun' ? 10 : 6); if (T) { any = true; applyHit(T, m) } else if (!ox) { const mp = missPoint(sx, sy); tracer(m, mp); dustHit(mp) } }
  if (any) ST.hits++;
  if (HERO.gun !== 'pistol' && HERO.gAmmo <= 0) { HERO.gun = 'pistol'; say('BACK TO PISTOL', '#fff', 0) }
}
function applyHit(T, m) {
  tracer(m, T.pt);
  if (T.k === 'nade') { T.n.dead = true; scene.remove(T.n.m); explosion(T.pt, .7); addScore(150, T.pt, 'GRENADE') }
  else if (T.k === 'en') { const e = T.e; e.hp -= T.head ? 2 : 1; sparks(T.pt, .6); if (e.hp <= 0) killEnemy(e, T.head); else { sfx('ric2', .6, 1.4); say('ARMOR', '#9fd6ff', 0, T.pt); e.st = 'hurt'; e.t = 0; e.warn = 0; play(e.C, 'RecieveHit', .05) } }
  else if (T.k === 'lamb') { const h = T.h; h.st = 'flee'; h.t = 0; play(h.C, 'Run'); h.C.root.rotation.y = Math.PI / 2; sfx('baa', 1, 1.4); say("DON'T SHOOT LAMBS!", '#ff6fa8', 1); HERO.inv = 0; playerHit() }
  else if (T.k === 'barrel') { T.p.alive = false; scene.remove(T.p.o); blast(T.pt, 3.4); addScore(50, T.pt) }
  else if (T.k === 'boss') { const b = BOSS; if (T.shield) { sparks(T.pt, .8); sfx(pick(['ric1', 'ric2']), .6, 1.3); say('BLOCKED', '#9fd6ff', 0, T.pt); return }
    b.hp -= T.head ? 2 : 1; sparks(T.pt, .7); addScore(T.head ? 20 : 10, T.pt); if (b.hp <= 0) { b.dead = true; play(b.C, 'Death', .1); ST.kills++; addScore(5000, T.pt, 'BOSS DOWN'); sfx('howl', .8, 1.3); music(null); ENEMIES.forEach(e => killEnemy(e, false)); G.hitstop = .12 } }
}
function blast(pos, r) {
  explosion(pos, 1.1);
  for (const e of ENEMIES) { if (e.dead) continue; const c = e.C.root.position; if (Math.hypot(c.x - pos.x, c.z - pos.z) < r) killEnemy(e, false, 'boom') }
  for (const p of WORLD.props) if (p.alive && Math.hypot(p.x - pos.x, p.z - pos.z) < r * .9) { p.alive = false; setTimeout(() => { scene.remove(p.o); blast(V3(p.x, .6, p.z), r) }, 150) }
  if (BOSS && !BOSS.dead && Math.hypot(BOSS.C.root.position.x - pos.x, BOSS.C.root.position.z - pos.z) < r + 1) { BOSS.hp -= 5; if (BOSS.hp <= 0) { BOSS.dead = true; play(BOSS.C, 'Death') } }
}
function playerHit() {
  if (HERO.inv > 0 || G.state !== 'play') return; HERO.hearts--; ST.taken++; HERO.inv = 1.2; vignette = 1; shake(.6); buzz(60); sfx('baa_hurt', 1); ST.combo = 0;
  play(HERO.C, 'RecieveHit', .05); HERO.hurtT = .35;
  if (HERO.hearts <= 0) { HERO.hearts = 0; G.state = 'dying'; G.dieT = 0; play(HERO.C, 'Death', .1); sfx('baa_down', 1); music(null) }
}
// ---------- update ----------
function update(dt) {
  G.t += dt; trauma = Math.max(0, trauma - dt * 1.3); vignette = Math.max(0, vignette - dt * 1.6);
  if (banner) { banner.t += dt; if (banner.t > banner.d) banner = null }
  TXT.forEach(t => t.t += dt); TXT = TXT.filter(t => t.t < (t.big ? 1.5 : .9));
  HERO.inv = Math.max(0, HERO.inv - dt); HERO.recoil = Math.max(0, HERO.recoil - dt * 10); HERO.hurtT = Math.max(0, (HERO.hurtT || 0) - dt);
  if (G.slowmo > 0) G.slowmo -= dt / .4;
  // hero
  const C = HERO.C, R = C.root;
  if (G.state === 'dying') { G.dieT += dt; C.mixer.update(dt); if (G.dieT > 1.6) { G.state = 'cont'; showContinue() } return }
  if (phase === 'run') { HERO.x += 6.5 * dt; R.position.x = HERO.x; R.rotation.y = Math.PI / 2; const tx = WORLD.points[PI].cx; if (HERO.x >= tx) { HERO.x = tx; R.position.x = tx; arrive() } }
  else if (phase === 'clear') { phaseT += dt; if (phaseT > 1.4 && PI < WORLD.points.length - 1) { PI++; phase = 'run'; HERO.run = true; play(C, 'Run', .15) } }
  else {
    HERO.want = INPUT.down && !(HERO.gun === 'pistol' && HERO.ammo <= 0 && false);
    HERO.up = clamp(HERO.up + (HERO.want ? 1 : -1) * dt * 7, 0, 1);
    if (HERO.hurtT <= 0) play(C, HERO.want ? 'Shoot_OneHanded' : 'Crouch', .1);
    if (!HERO.want && HERO.gun === 'pistol' && HERO.ammo < 8) { HERO.reload += dt; if (HERO.reload > .45) { HERO.ammo = 8; HERO.reload = 0; sfx('reload', .8) } } else HERO.reload = 0;
    if (INPUT.down && HERO.up > .6) fire(INPUT.sx, INPUT.sy);
    // face the target, a bit toward camera
    if (HERO.want) { const T = missPoint(INPUT.sx, INPUT.sy); const dx = T.x - R.position.x, dz = T.z - R.position.z; R.rotation.y = lerp(R.rotation.y, Math.atan2(dx, dz) * .6 + Math.PI / 2 * .4, .3); HERO.pitch = clamp(Math.atan2(T.y - 1.5, Math.hypot(dx, dz)), -.6, .7) } else { R.rotation.y = lerp(R.rotation.y, Math.PI / 2 - .25, .2); HERO.pitch *= .8 }
  }
  C.mixer.update(dt); if (HERO.want && phase !== 'run') aimTorso(C, HERO.pitch * .8 + HERO.recoil * .08);
  // tutorial
  if (tut) { tut.t += dt;
    if (tut.k === 'shoot' && ST.kills > 0) { SAVE.tut.shoot = 1; persist(); tut = null }
    else if (tut.k === 'duck' && HERO.up < .4) { SAVE.tut.duck = 1; persist(); tut = null; G.tutSlow = 0 }
    else if (tut.k === 'duck' && tut.t > 3) { G.tutSlow = 0; if (tut.t > 4.5) tut = null }
    else if (tut.k === 'reload' && HERO.ammo === 8) { SAVE.tut.reload = 1; persist(); tut = null } }
  // waves
  if (phase === 'fight') {
    const P = WORLD.points[PI], WV = P.def.waves; waveT += dt; const wave = WV[waveI];
    if (wave) {
      for (let i = 0; i < wave.length; i++) if (!waveSp[i] && waveT >= wave[i][0]) {
        const [, k, si, o] = wave[i]; const slot = P.slots[si]; if (!slot) { waveSp[i] = { gone: true }; continue }
        if (k === 'lamb') waveSp[i] = Object.assign(spawnLamb(slot), { lamb: true }); else waveSp[i] = spawnWolf(k, slot, Object.assign({}, o || {}));
        if (o && o.tut === 'shoot' && !SAVE.tut.shoot) tut = { k: 'shoot', t: 0, e: waveSp[i] };
      }
      if (waveSp.length === wave.length && waveSp.every(x => x && (x.dead || x.gone || x.lamb))) { waveI++; waveT = -.3; waveSp = []; if (BOSS && waveI >= WV.length) { waveI = 0; waveT = -3 } }
    } else if (!BOSS && ENEMIES.every(e => e.dead)) pointClear();
  }
  for (const e of ENEMIES) { updEnemy(e, dt); e.C.mixer.update(dt) } ENEMIES = ENEMIES.filter(e => !e.gone);
  for (const h of HOSTAGES) { h.t += dt; h.C.mixer.update(dt); if (h.st !== 'held') { h.C.root.position.x += (h.st === 'free' ? -6 : 6) * dt; if (h.t > 3) { h.gone = true; dispose(h.C) } } } HOSTAGES = HOSTAGES.filter(h => !h.gone);
  if (BOSS) { updBoss(BOSS, dt); BOSS.C.mixer.update(dt) }
  // enemy bullets
  for (const b of EB) { b.t += dt / b.dur; b.m.position.lerpVectors(b.from, b.to, Math.min(1, b.t)); if (b.t >= 1) { b.done = true; scene.remove(b.m); if (exposed()) playerHit(); else { const cp = V3(HERO.x + 1.1, COVER_H, .2); sparks(cp, .7); sfx(pick(['ric1', 'ric2']), .5) } } } EB = EB.filter(b => !b.done);
  for (const n of NADES) { if (n.dead) continue; n.t += dt / n.dur; const k = Math.min(1, n.t); n.m.position.lerpVectors(n.from, n.to, k); n.m.position.y += Math.sin(k * Math.PI) * 4; n.m.rotation.x += dt * 9; if (k >= 1) { n.dead = true; scene.remove(n.m); explosion(n.to.clone().add(V3(0, .3, 0)), .9); playerHit() } } NADES = NADES.filter(n => !n.dead);
  // pickups fly to hero
  for (const p of PICKS) { p.t += dt; if (p.t > .8 && !p.got) { p.got = true; if (p.g === 'slowmo') { G.slowmo = 5; say('SLOW-MO!', '#9fd6ff', 1) } else { HERO.gun = p.g; HERO.gAmmo = GUNS[p.g].ammo; say(GUNS[p.g].name + '!', '#ffd36b', 1) } sfx('power', .8) } } PICKS = PICKS.filter(p => p.t < 1.2);
  updSprites(dt); updTracers(dt); updLights(dt);
  // camera
  const CZ = 11, halfW = CZ * Math.tan(camera.fov * Math.PI / 360) * camera.aspect;
  const camX = R.position.x + halfW * (1 - 2 * .17);
  camera.position.x = lerp(camera.position.x, camX, phase === 'run' ? 1 : .12); camera.position.y = 2.9; camera.position.z = CZ;
  const sh = trauma * trauma * .35; camera.position.x += (Math.random() - .5) * sh; camera.position.y += (Math.random() - .5) * sh;
  camera.lookAt(camera.position.x, 1.45, -2);
  sun.position.set(camera.position.x - 12, 22, 14); sun.target.position.set(camera.position.x, 0, -4);
}
