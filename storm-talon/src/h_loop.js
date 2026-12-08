// ================= quality =================
let perfAvg = 16, perfN = 0;
function applyQuality() {
  const dpr = window.devicePixelRatio || 1, q = S.set.q;
  PR_CAP = q === 'high' ? M.min(dpr, 2) : q === 'low' ? M.min(dpr, 1) : M.min(dpr, 1.6);
  PR = PR_CAP; resize();
}
function adaptQuality(dt) {
  if (S.set.q !== 'auto') return;
  perfAvg = lerp(perfAvg, dt * 1000, .05); if (++perfN < 90) return; perfN = 0;
  if (perfAvg > 21 && PR > .75) { PR = M.max(.75, PR - .15); resize() }
  else if (perfAvg < 15 && PR < PR_CAP) { PR = M.min(PR_CAP, PR + .1); resize() }
}

// ================= title backdrop =================
function titleScene() {
  G.on = false; clearEnemies(); clearFx(); PICKS.length = 0; TIMERS.length = 0;
  if (G.bossObj) { scene.remove(G.bossObj); G.bossObj = null } G.boss = null; $('boss').style.display = 'none';
  W.spd = 7; W.seaT = 1e9; W.bias = 0; resetWorld(['coast', 'desert', 'arctic'][M.min(2, M.max(0, ...Object.keys(S.prog).map(Number).filter(k => unlockedSec(k))))] || 'coast', 5, 0);
  spawnPlayer(); P.z = FIELD.hz * .62; P.inv = 0;
}
function idle(dt) {
  updateWorld(dt);
  if (P.m) { const t = performance.now() / 1000; P.x = M.sin(t * .5) * 4; P.bank = -M.cos(t * .5) * .25; P.m.position.set(P.x, AIR, P.z); P.body.rotation.z = -P.bank; P.m.visible = true;
    FXA.once({ x: P.x - .5, y: AIR + .2, z: P.z + 2.2, s: 1.5, f: 0, r: .5, g: .8, b: 1, a: .9 }); FXA.once({ x: P.x + .5, y: AIR + .2, z: P.z + 2.2, s: 1.5, f: 0, r: .5, g: .8, b: 1, a: .9 }); shadowOf(P.x, P.z, 3.2) }
  updateFx(dt);
}

// ================= one game step =================
function step(dt) {
  G.t += dt; updateTimers(dt); updateWorld(dt); waveDirector(dt);
  if (G.ending) { G.endT += dt; IN.dx = IN.dz = 0 }
  if (G.ending && G.endT > 1.2) { P.z -= (G.endT - 1.2) * 45 * dt; P.m.position.z = P.z; P.body.rotation.z = lerp(P.body.rotation.z, 0, dt * 4); FXA.once({ x: P.x, y: AIR, z: P.z + 2.2, s: 3, f: 0, r: .6, g: .8, b: 1, a: 1 }) }
  else updatePlayer(dt);
  for (const e of ENEMIES) if (e.alive) { e.air ? updateAir(e, dt) : updateGround(e, dt); unflash(e, dt) }
  let j = 0; for (let i = 0; i < ENEMIES.length; i++) if (ENEMIES[i].alive) ENEMIES[j++] = ENEMIES[i]; ENEMIES.length = j;
  updateBoss(dt); updatePicks(dt); updateCombo(dt);
  updateFx(dt);
  shotsVsEnemies(); shotsVsPlayer();
  updateHud();
  if (G.failT > 0) { G.failT -= dt; if (G.failT <= 0) showResult(false) }
}

// ================= main loop =================
let lastT = performance.now(), opsDrawn = 0;
function frame(now) {
  requestAnimationFrame(frame);
  const dt = M.min(.05, M.max(0, (now - lastT) / 1000)); lastT = now;
  pollInput();
  if (IN.pause) { IN.pause = false; if (G.on && SCREEN === 'hud') pauseGame(!G.paused) }
  if (hgOn) { renderHangar3D(); return }
  if (SCREEN === 'ops' && !G.on) { if (opsDrawn++ > 2) return } else opsDrawn = 0; // menu covers the world: stop drawing it
  if (G.on && !G.paused && !G.hold) step(dt);
  else if (!G.on && SCREEN !== 'load') idle(dt);
  if (!G.paused) applyShake(dt);
  renderer.render(scene, camera);
  adaptQuality(dt);
}
document.addEventListener('visibilitychange', () => { if (document.hidden && G.on && !G.paused && SCREEN === 'hud') pauseGame(true) });

// ================= boot =================
async function boot() {
  applyQuality();
  const bar = $('ldBar'), setP = p => bar.style.width = (p * 100) + '%';
  $('ldTip').textContent = pick(TIPS);
  const ships = ['Striker', 'Bob', 'Spitfire', 'Zenith', 'Dispatcher', 'Challenger', 'Omen', 'Pancake', 'Insurgent', 'Imperial'];
  const texs = ['striker_blue', 'bob_orange', 'spitfire_red', 'zenith_red', 'dispatcher_purple', 'challenger_green', 'omen_orange', 'pancake_orange', 'insurgent_red', 'imperial_red', 'imperial_orange'];
  const jobs = [
    ...texs.map(t => () => loadTex(t)),
    ...ships.map(k => () => loadShip('ship_' + k).then(g => MODELS['ship_' + k] = g)),
    ...['turret_Laser_Doble', 'turret_Laser_Quad'].map(k => () => loadShip(k).then(g => MODELS[k] = g)),
    () => loadGlb('models/water/boat-speed-a.glb').then(g => MODELS.boat_speed = g),
    () => loadGlb('models/water/boat-tug-a.glb').then(g => MODELS.boat_tug = g),
    () => loadGlb('models/water/ship-cargo-a.glb').then(g => MODELS.ship_cargo = g),
    () => loadGlb('models/water/ship-large.glb').then(g => MODELS.ship_large = g),
    ...['click', 'cannon', 'laser', 'boom', 'bigboom', 'pickup', 'shield', 'hull', 'missile', 'elaser', 'uiswoosh', 'boost', 'alarm', 'alert', 'beep'].map(n => () => loadSfx(n)),
  ];
  let n = 0; await Promise.all(jobs.map(j => j().then(() => setP(.05 + ++n / jobs.length * .85))));
  for (const k of ['turret_Laser_Doble', 'turret_Laser_Quad']) MODELS[k].traverse(o => { if (o.isMesh) { o.material = o.material.clone(); o.material.metalness = .6; o.material.roughness = .45 } });
  prepProps(); initFx(); initClouds();
  titleScene(); setHangarJet(S.jet);
  renderer.compile(scene, camera); for (let i = 0; i < 3; i++) { updateWorld(1 / 60); renderer.render(scene, camera); await new Promise(r => requestAnimationFrame(r)) }
  setP(1);
  await new Promise(r => setTimeout(r, 250));
  $('load').classList.add('off'); setTimeout(() => { $('load').classList.remove('on') }, 420);
  show('title');
  if (!S.name) setTimeout(() => $('namer').classList.add('on'), 400);
  lastT = performance.now(); requestAnimationFrame(frame);
}
window.onField = () => { if (P.m && !G.on) P.z = FIELD.hz * .62 };
// test hook
window.__st = { G, P, get S() { return S }, W, ENEMIES, FIELD, DBG, startMission, show, launch, showResult, spawnAir, spawnBoss, megaBomb, renderer, sim(n, dt = 1 / 60) { for (let i = 0; i < n; i++) step(dt) } };
boot().catch(e => { $('ldTip').textContent = 'Could not load: ' + e.message; console.error(e) });
