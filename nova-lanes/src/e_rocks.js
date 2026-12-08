
// ================= asteroid demolition =================
// Rocks take a beating before they go: each hit chips them and makes them flinch. Big rocks crack into
// tumbling chunks you can keep shooting. Red-hot volatile rocks blow up and set off everything nearby.
const CHUNK_MAX = 160, CHUNKS = [], ROCK_PEND = [], ROCK_FLINCH = new Set();
let CHUNK_IM = null, chunkFree = [], rockCombo = 0, rockComboT = 0, rockComboCash = 0, chainN = 0, chainT = 0;
const VOLC = [2.6, .75, .3];
const volGlowTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'); const g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,200,120,1)'); g.addColorStop(.35, 'rgba(255,110,40,.55)'); g.addColorStop(1, 'rgba(255,60,20,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c) })();
const volGlowMat = new THREE.SpriteMaterial({ map: volGlowTex, color: 0xffffff, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });

function chunkIM() {
  if (CHUNK_IM) return CHUNK_IM;
  rockAssets();
  CHUNK_IM = new THREE.InstancedMesh(ROCK_GEOS[1], ROCK_MAT, CHUNK_MAX); CHUNK_IM.instanceMatrix.setUsage(THREE.DynamicDrawUsage); CHUNK_IM.frustumCulled = false;
  _m1.compose(_v1.set(0, 0, 0), _q1.identity(), _v2.set(0, 0, 0));
  for (let i = 0; i < CHUNK_MAX; i++) { CHUNK_IM.setMatrixAt(i, _m1); CHUNK_IM.setColorAt(i, new THREE.Color(1, 1, 1)) }
  scene.add(CHUNK_IM); chunkFree = [...Array(CHUNK_MAX).keys()].reverse();
  return CHUNK_IM;
}
function clearChunks() {
  for (const rk of CHUNKS) { if (rk.glow) scene.remove(rk.glow); freeChunkSlot(rk) }
  CHUNKS.length = 0; ROCK_PEND.length = 0; ROCK_FLINCH.clear(); rockCombo = 0; chainN = 0;
}
function freeChunkSlot(rk) { if (rk.slotFree) return; rk.slotFree = true; _m1.compose(rk.p, rk.q, _v1.set(0, 0, 0)); rk.im.setMatrixAt(rk.i, _m1); rk.im.instanceMatrix.needsUpdate = true; chunkFree.push(rk.i) }
function spawnChunk(p, vel, s, src) {
  const im = chunkIM();
  if (!chunkFree.length) { const old = CHUNKS.shift(); if (old) { old.gone = true; old.alive = false; old.o.r = 0; freeChunkSlot(old); const j = OBST.indexOf(old.o); if (j >= 0) OBST.splice(j, 1); if (old === GAME.tgt) GAME.tgt = null } }
  const i = chunkFree.pop();
  const rk = { im, i, p: p.clone(), s, q: new THREE.Quaternion().setFromEuler(_e1.set(rnd(0, TAU), rnd(0, TAU), rnd(0, TAU))), v: vel.clone(), w: V3(rnd(-1, 1), rnd(-1, 1), rnd(-1, 1)).multiplyScalar(rnd(.6, 2.2)), chunk: true, life: rnd(45, 60), field: src.field, rich: src.rich && M.random() < .6, richC: src.richC, alive: true, isRock: true };
  rk.pos = rk.p; rk.r = s; rk.name = rk.rich ? 'Ore Chunk' : 'Asteroid Chunk';
  im.setColorAt(i, rk.rich ? new THREE.Color(rk.richC[0] * 1.6 + .4, rk.richC[1] * 1.6 + .4, rk.richC[2] * 1.6 + .4) : new THREE.Color(.92, .9, .88)); im.instanceColor.needsUpdate = true;
  rk.o = { pos: rk.p, r: s * .95, rock: rk }; OBST.push(rk.o); CHUNKS.push(rk);
  return rk;
}
function markVolatile(F) { // a few clusters of rocks in each field run red-hot: shoot one and the whole cluster goes up
  const seeds = F.rocks.filter(rk => !rk.rich && rk.s < 90).sort(() => M.random() - .5).slice(0, 5 + (F.f.n > 120 ? 3 : 0));
  const mk = rk => { if (rk.vol || rk.rich) return; rk.vol = true; rk.name = 'Volatile Asteroid'; if (rk.s < 30) { rk.s = rnd(30, 45); _m1.compose(rk.p, rk.q, _v1.set(rk.s, rk.s * .9, rk.s)); rk.im.setMatrixAt(rk.i, _m1); rk.im.instanceMatrix.needsUpdate = true } rk.im.setColorAt(rk.i, new THREE.Color(VOLC[0], VOLC[1], VOLC[2])); const g = new THREE.Sprite(volGlowMat); g.position.copy(rk.p); g.scale.setScalar(rk.s * 3.2); WORLD.add(g); rk.glow = g };
  for (const sd of seeds) { mk(sd); for (const rk of F.rocks) if (rk !== sd && rk.s < 90 && rk.p.distanceTo(sd.p) < 420 && M.random() < .45) mk(rk) }
  for (const rk of F.rocks) if (rk.im.instanceColor) rk.im.instanceColor.needsUpdate = true;
}
function rockHP(rk) { return rk.vol ? rk.s * .5 : rk.chunk ? rk.s * 1.3 : rk.s * (rk.rich ? 2.1 : 1.4) }

function rockHit(o, dmg, by, at, splash) {
  const rk = o.rock; if (!rk || rk.gone) return;
  if (!splash) { microBoom(at, rk.vol ? [1.3, .5, .15] : rk.rich ? rk.richC : [1, .55, .2]); for (let i = 0; i < 2; i++) { _v2.copy(at).sub(rk.p).normalize().multiplyScalar(rnd(14, 34)).add(_v3.set(rnd(-8, 8), rnd(-8, 8), rnd(-8, 8))); emit(at, _v2, rnd(.5, .9), rnd(1, 2), rnd(1.5, 2.5), [.42, .36, .3], .9, .4) } }
  if (!splash && (!by || !by.player)) return;
  rk.hp = (rk.hp ?? rockHP(rk)) - dmg;
  if (rk.hp > 0) { if (!splash && M.random() < .3) sfx('hull', .32, rnd(.5, .65), at, .1); return }
  shatterRock(rk, o, by, at);
}

function shatterRock(rk, o, by, at) {
  rk.gone = true; rk.alive = false; o.r = 0; ROCK_FLINCH.delete(rk);
  if (rk.glow) { rk.glow.parent && rk.glow.parent.remove(rk.glow); rk.glow = null }
  if (rk.chunk) freeChunkSlot(rk); else { _m1.compose(rk.p, rk.q, _v1.set(0, 0, 0)); rk.im.setMatrixAt(rk.i, _m1); rk.im.instanceMatrix.needsUpdate = true }
  const sz = rk.s / 30, d = rk.p.distanceTo(cam.position);
  // dust cloud, chips and a ring of grit
  for (let i = 0; i < 18 + 10 * M.min(3, sz); i++) { _v2.set(rnd(-1, 1), rnd(-1, 1), rnd(-1, 1)).normalize().multiplyScalar(rnd(8, 36) * M.sqrt(sz)); emit(rk.p, _v2, rnd(.7, 1.5), rnd(4, 9) * sz, rnd(12, 22) * sz, [.42, .36, .3], .5, 1.1) }
  for (let i = 0; i < 14 + 8 * M.min(3, sz); i++) { _v2.set(rnd(-1, 1), rnd(-1, 1), rnd(-1, 1)).normalize().multiplyScalar(rnd(40, 140)); emit(rk.p, _v2, rnd(.6, 1.4), rnd(1.4, 3) * M.min(2, sz), 1, [.5, .44, .38], 1, .3) }
  // a quick fiery crack at the core, then the pieces fly
  boom(rk.p, clamp(.25 + sz * .35, .25, 1.6), false);
  sparks(rk.p, rk.rich ? rk.richC : [1, .8, .5], 16);
  if (rk.rich) for (let i = 0; i < 14; i++) { _v2.set(rnd(-1, 1), rnd(-1, 1), rnd(-1, 1)).normalize().multiplyScalar(rnd(20, 70)); emit(rk.p, _v2, rnd(1, 2), rnd(1.5, 3), .4, [rk.richC[0] * 2, rk.richC[1] * 2, rk.richC[2] * 2], 1, .5) }
  if (sz > .9) shockwave(rk.p, sz * .45, [.55, .48, .4]);
  if (sz > .5) { const L = BLIGHTS[bli = (bli + 1) % BLIGHTS.length]; L.l.position.copy(rk.p); L.l.color.set(0xffc890); L.l.intensity = 1800 * M.min(4, sz); L.l.distance = 400 * sz + 300; L.t = .5 }
  sfx('crash', clamp(.4 + sz * .12, .4, .85), clamp(1.15 - sz * .12, .55, 1.15), rk.p); if (sz > 2.5) sfx('boom', .55, .6, rk.p);
  if (d < 500 + rk.s * 4) addTrauma(clamp((500 + rk.s * 4 - d) / (500 + rk.s * 4) * .18 * M.min(3, sz), 0, .45));
  // big rocks crack into chunks that tumble away from the hit
  const push = _v4.copy(rk.p).sub(at || rk.p); if (push.lengthSq() < 1) push.set(rnd(-1, 1), rnd(-1, 1), rnd(-1, 1)); push.normalize();
  if (rk.s > 24) {
    const n = clamp(M.round(rk.s / 24), 2, 5);
    for (let i = 0; i < n; i++) {
      const dir = _v2.set(rnd(-1, 1), rnd(-1, 1), rnd(-1, 1)).normalize(); const cs = rk.s * rnd(.28, .42);
      spawnChunk(_v3.copy(rk.p).addScaledVector(dir, rk.s * .45), dir.multiplyScalar(rnd(24, 60)).addScaledVector(push, rnd(14, 34)), cs, rk);
    }
  }
  // loot: chunks carry the rest, so the first crack pays a little and the pieces pay the rest
  const tbl = ORE[rk.field] || ['iron'];
  const n = rk.chunk ? (M.random() < (rk.rich ? 1 : .55) ? 1 + (rk.rich && M.random() < .5 ? 1 : 0) : 0) : M.max(1, M.round(rk.s / 40)) + (rk.rich ? 1 : 0);
  for (let i = 0; i < n; i++) { const k = rk.rich && M.random() < .6 ? tbl[tbl.length - 1] : pick(tbl); dropPod(rk.p, 'com', { k, q: 1 + M.floor(M.random() * (rk.rich ? 3 : 2)) }) }
  if (rk.rich && !rk.chunk && M.random() < .12) dropPod(rk.p, 'mod', rollMod(.1));
  if (rk === GAME.tgt) GAME.tgt = null;
  // combo: keep breaking rocks for a bonus
  if (by && by.player) {
    rockCombo++; rockComboT = 3; const bonus = rockCombo >= 3 ? M.min(60, rockCombo * 4) : 0; rockComboCash += bonus; SAVE.cash += bonus;
    if (rockCombo >= 3) feed(`<b>Rock Breaker x${rockCombo}</b> +${bonus} cr`);
    gainXP(rk.vol ? 25 : rk.chunk ? 5 : rk.rich ? 25 : 12);
    if (!rk.vol && (rockCombo === 1 || rockCombo % 6 === 0) && !rk.chunk) say('mine');
  }
  if (rk.vol) volatileBlast(rk, by);
}

function volatileBlast(rk, by) {
  const R = 340 + rk.s * 3.5, p = rk.p;
  boom(p, 2.2 + rk.s / 30, true); shockwave(p, 1.2 + rk.s / 40, [1.2, .55, .2]); shockwave(p, .7 + rk.s / 60, [1.4, .9, .4]);
  const L = BLIGHTS[bli = (bli + 1) % BLIGHTS.length]; L.l.color.set(0xff7a30); L.l.intensity = 14000; L.l.distance = R * 3; L.t = 1;
  sfx('bigboom', .8, rnd(.85, 1), p);
  addTrauma(clamp(1 - p.distanceTo(cam.position) / (R * 3), 0, .7));
  for (const s of [...SHIPS_LIVE]) {
    if (!s.alive) continue; const d = s.pos.distanceTo(p); if (d > R) continue;
    const f = 1 - d / R; let dmg = 40 + 260 * f; if (s.player) dmg *= .35; if (s.team === 2 && !s.player) dmg *= .3;
    damageShip(s, dmg, by && by.player && !s.player ? by : null, s.pos);
    s.vel.addScaledVector(_v1.copy(s.pos).sub(p).normalize(), 90 * f);
  }
  if (GAME.mode !== 'battle') { chainN++; chainT = 2.5; if (chainN >= 2) { banner(`Chain Reaction x${chainN}`, ''); if (chainN === 2) say('chain') } else say('volatile') }
  // set off rocks nearby, nearest first, a beat apart so it ripples outward
  for (const o of OBST) { const r2 = o.rock; if (!r2 || r2.gone || r2 === rk) continue; const d = o.pos.distanceTo(p) - r2.s; if (d < R * (r2.vol ? 1.3 : .9)) ROCK_PEND.push({ o, t: .08 + M.max(0, d) / 700 + rnd(0, .08), by }) }
}

// missiles and blasts break rocks too
function rockSplash(p, R, dmg, by) {
  for (const o of OBST) { const rk = o.rock; if (!rk || rk.gone) continue; const d = o.pos.distanceTo(p) - rk.s; if (d < R) rockHit(o, dmg * (1 - M.max(0, d) / R * .6), by, p, true) }
}
function missileRock(k) { // a missile that hits a rock blows on contact
  const mp = k.m.position;
  for (const o of OBST) { const rk = o.rock; if (!rk || rk.gone) continue; if (M.abs(o.pos.x - mp.x) > rk.s + 10 || M.abs(o.pos.z - mp.z) > rk.s + 10) continue; if (o.pos.distanceTo(mp) < rk.s * .9 + 3) return true }
  return false;
}

function updRocks(dt) {
  volGlowMat.opacity = .75 + .25 * M.sin(performance.now() / 260);
  if (rockComboT > 0 && (rockComboT -= dt) <= 0) { if (rockCombo >= 5) feed(`<b>Rock run over</b> ${rockCombo} broken, +${rockComboCash} cr bonus`); rockCombo = 0; rockComboCash = 0 }
  if (chainT > 0 && (chainT -= dt) <= 0) chainN = 0;
  for (let i = ROCK_PEND.length - 1; i >= 0; i--) { const e = ROCK_PEND[i]; e.t -= dt; if (e.t <= 0) { ROCK_PEND.splice(i, 1); if (!e.o.rock.gone) rockHit(e.o, 9999, e.by, e.o.pos, true) } }
  // flinch: a hit rock jolts a touch bigger and settles back
  for (const rk of ROCK_FLINCH) {
    rk.flinch -= dt; const k = M.max(0, rk.flinch) / .14;
    if (!rk.chunk) { const s = rk.s * (1 + .07 * k); _m1.compose(rk.p, rk.q, _v1.set(s, s * .9, s)); rk.im.setMatrixAt(rk.i, _m1); rk.im.instanceMatrix.needsUpdate = true }
    if (rk.flinch <= 0) ROCK_FLINCH.delete(rk);
  }
  if (!CHUNKS.length) return;
  for (let i = CHUNKS.length - 1; i >= 0; i--) {
    const rk = CHUNKS[i];
    if (rk.gone) { CHUNKS.splice(i, 1); const j = OBST.indexOf(rk.o); if (j >= 0) OBST.splice(j, 1); continue }
    rk.life -= dt;
    rk.p.addScaledVector(rk.v, dt); rk.v.multiplyScalar(M.exp(-dt * .35));
    _q1.setFromEuler(_e1.set(rk.w.x * dt, rk.w.y * dt, rk.w.z * dt)); rk.q.multiply(_q1);
    const fade = rk.life < 2 ? M.max(0, rk.life / 2) : 1, s = rk.s * fade * (1 + .1 * M.max(0, rk.flinch || 0) / .14);
    _m1.compose(rk.p, rk.q, _v1.set(s, s * .85, s)); rk.im.setMatrixAt(rk.i, _m1);
    if (rk.life <= 0) { rk.gone = true; rk.alive = false; rk.o.r = 0; freeChunkSlot(rk); CHUNKS.splice(i, 1); const j = OBST.indexOf(rk.o); if (j >= 0) OBST.splice(j, 1); if (rk === GAME.tgt) GAME.tgt = null }
  }
  CHUNK_IM.instanceMatrix.needsUpdate = true;
}
