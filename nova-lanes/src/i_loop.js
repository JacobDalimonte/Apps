
// ================= music follows the action =================
function updMood(dt) {
  if (!Music.ready) return;
  let want = 'calm';
  if (GAME.mode === 'title') want = 'calm';
  else if (GAME.docked) want = GAME.hangar ? 'hangar' : 'calm';
  else {
    const P = PLAYER;
    let fight = false;
    if (P && P.alive) {
      for (const s of SHIPS_LIVE) if (s.team === 1 && (s.pos.distanceTo(P.pos) < 2300 || s.tgt === P)) { fight = true; break }
      if (MISSILES.some(k => k.tgt === P)) fight = true;
      const B = GAME.battle; if (B && !B.won && !B.quiet && P.pos.length() < 5500) fight = true;
    } else if (GAME.deadT > 0) fight = true;
    if (fight) GAME.combatT = 7; else GAME.combatT -= dt;
    GAME.moodHold = M.max(0, (GAME.moodHold || 0) - dt);
    if (GAME.lane || GAME.jump) want = 'epic';
    else if (GAME.combatT > 0) want = 'combat';
    else if (GAME.moodHold > 0) want = 'epic';
  }
  if (want !== GAME.mood || Music.mood !== want) { GAME.mood = want; Music.set(want) }
}

// ================= random encounters and pirate nests =================
function updEncounters(dt) {
  if (GAME.mode !== 'camp' || !PLAYER || !PLAYER.alive || GAME.lane || GAME.jump || GAME.dock || GAME.tut) return;
  const S = SYS[CUR.id]; if (S.battle) return;
  const nearSt = CUR.stations.some(s => s.st.pos.distanceTo(PLAYER.pos) < 3200);
  GAME.encT -= dt;
  if (GAME.encT <= 0) {
    GAME.encT = rnd(55, 95);
    if (!nearSt && M.random() < S.hostile && SHIPS_LIVE.filter(s => s.team === 1).length < 3) {
      const fw = fwdOf(PLAYER, _v4); const c = PLAYER.pos.clone().addScaledVector(fw, 1700).add(V3(rnd(-500, 500), rnd(-150, 150), rnd(-500, 500)));
      spawnPack(c, 2 + (M.random() < S.hostile * .6 ? 1 : 0), S.ghosts ? 'dom' : 'pir', 'enc'); say('hostile'); banner('Pirates Inbound', 'They want your cargo');
    }
  }
  for (const F of CUR.fields) {
    const f = F.f; if (!f.pirates || GAME.fieldsDone.has(f.name)) continue;
    if (PLAYER.pos.distanceTo(f.pos) < f.r + 1200) { GAME.fieldsDone.add(f.name); const n = 2 + (M.random() < S.hostile ? 1 : 0); const pk = spawnPack(f.pos.clone().add(V3(rnd(-f.r, f.r) * .4, 0, rnd(-f.r, f.r) * .4)), n, 'pir', 'nest'); for (const s of pk) { s.state = 'patrol'; s.tgt = null; s.wp = f.pos.clone() } }
  }
  // tidy up far-away stragglers
  for (const s of [...SHIPS_LIVE]) if (s.team === 1 && s.tag !== 'mis' && s.pos.distanceTo(PLAYER.pos) > 9000) removeShip(s);
}
function updTurrets(dt) {
  if (!CUR) return;
  for (const st of CUR.stations) for (const t of st.tur) {
    t.cd -= dt; if (t.cd > 0) continue; t.obj.getWorldPosition(t.wpos);
    let best = null, bd = t.range * t.range;
    for (const s of SHIPS_LIVE) { if (s.team !== 1) continue; const d = s.pos.distanceToSquared(t.wpos); if (d < bd) { bd = d; best = s } }
    if (!best) { t.cd = .6; continue }
    t.cd = rnd(.45, .8); const tof = M.sqrt(bd) / 800;
    _v1.copy(best.pos).addScaledVector(best.vel, tof * .8).add(_v2.set(rnd(-1, 1), rnd(-1, 1), rnd(-1, 1)).multiplyScalar(10));
    _v2.copy(_v1).sub(t.wpos).normalize(); fireBolt(_v3.copy(t.wpos).addScaledVector(_v2, 14), _v2, 800, 0, t.dmg, null, [.35, 1, .55], 1.6);
    sfx('cannon', .3, 1.2, t.wpos, .12);
  }
}

// ================= step =================
let gateT = 0;
function step(dt) {
  gateT += dt; updPorts(gateT); if (CUR) for (const g of CUR.gates) g.disc.material.uniforms.t.value = gateT;
  if (GAME.mode !== 'title') updPlayer(dt);
  for (let i = SHIPS_LIVE.length - 1; i >= 0; i--) { const s = SHIPS_LIVE[i]; if (!s.player && s.ai) { aiThink(s, dt); if (GAME.battle) capCollide(s) } s.hitT && (s.hitT = M.max(0, s.hitT - dt)); if (!s.player && s.shT !== undefined) { s.shT -= dt; if (s.shT <= 0 && s.sh < s.shMax) s.sh = M.min(s.shMax, s.sh + s.shMax * .08 * dt) } }
  flameBegin(); for (const s of SHIPS_LIVE) { engineFx(s, dt); damageFx(s, dt) } flameEnd(dt); trailsDraw();
  updBattle(dt); updCaps(dt); updTurrets(dt);
  updBolts(dt); updMissiles(dt); updWeapons(dt); updBases(dt); updFx(dt); updPods(dt); updRocks(dt);
  if (GAME.mode === 'camp') { updMission(dt); updMission2(dt); updEncounters(dt); updEvents(dt) }
  if (GAME.mode !== 'title') updWaypoint(dt); else beacon.visible = false;
  if (GAME.jump) updJump(dt);
  // tutorial raid
  if (GAME.tut === 1 && !SHIPS_LIVE.some(s => s.tag === 'tut')) { GAME.tut = 2; SAVE.cash += 1000; save(); banner('Raid Repelled', '+1,000 credits. Now dock at Haven Station'); say('raid_win', true); GAME.wp = { sys: CUR.id, pos: CUR.stations[0].dock.clone(), label: 'Haven Station', kind: 'st' }; setObj() }
  // death
  if (GAME.deadT > 0) { GAME.deadT -= dt; if (GAME.deadT <= 0) afterDeath() }
  if (GAME.mode === 'title') { updDemoCam(dt); if (COCK) COCK.visible = false } else if (GAME.dock && PLAYER && PLAYER.alive) { updDockCam(dt); if (COCK) COCK.visible = false } else if (PLAYER && PLAYER.alive) { if (cockpitOn()) updCockpit(dt); else { updCockpit(dt); updCam(dt) } }
  updDust(PLAYER && PLAYER.alive ? PLAYER.vel : (demoS ? demoS.vel : _v1.set(0, 0, 0)), dt);
  if (GAME.mode !== 'title' && PLAYER) { updHud(dt); drawRadar() }
  updMood(dt); denTick(dt);
  flybys();
  if (PLAYER && PLAYER.alive) engineHum(GAME.mode !== 'title' && !GAME.docked, PLAYER.spd / 200, PLAYER.boosting || !!GAME.lane); else engineHum(false, 0, false);
}

// ================= main loop =================
let last = performance.now(), slowT = 0, frameAvg = 16, frames = 0, frozenDrawn = false;
function frame(now) {
  requestAnimationFrame(frame);
  let dt = (now - last) / 1000; last = now; if (dt > .25) dt = 1 / 60; dt = M.min(dt, 1 / 24);
  frameAvg = frameAvg * .95 + dt * 1000 * .05;
  const station = !$('station').classList.contains('hide');
  const paused = GAME.paused || !$('map').classList.contains('hide') || !$('dlg').classList.contains('hide') && GAME.mode !== 'title';
  if (PRESS.has('pause') && GAME.mode !== 'title') { GAME.paused ? closePause() : (!anyPanel() && openPause()) }
  if (PRESS.has('map') && GAME.mode !== 'title' && !GAME.docked) { $('map').classList.contains('hide') ? (!anyPanel() && openMap()) : show('map', false) }
  if (station && !GAME.hangar) {
    if (!frozenDrawn) { draw(); frozenDrawn = true } // render once behind the station menu
    PRESS.clear(); return;
  }
  frozenDrawn = false;
  if (!paused) step(dt);
  if (GAME.hangar) hangarTick(dt); // the hangar keeps moving while its panels are open
  PRESS.clear();
  // keep it smooth: lower the resolution if frames run slow (before drawing, so a resize never shows a blank frame)
  if (frameAvg > 26) { slowT += dt; if (slowT > 2.5) { slowT = 0; if (SAVE.set.glow && !GAME.autoGlowOff) { GAME.autoGlowOff = true } else if (dprScale > .8) { dprScale = M.max(.8, dprScale * .9); resize() } } } else slowT = 0;
  if (!paused || !frames || GAME.hangar) draw();
  if (!paused) drawOverlay();
  frames++;
}
function draw() {
  if (GAME.hangar && HG) { hangarDraw(); return }
  if (SAVE.set.glow && !GAME.autoGlowOff) composer.render(); else renderer.render(scene, cam);
}

// ================= boot =================
async function boot() {
  const bar = $('ldBar').firstElementChild, T = $('ldT');
  let prog = 0; const setP = p => { prog = M.max(prog, p); bar.style.width = (prog * 100) + '%' };
  try {
    T.textContent = 'Loading hull textures…';
    const tex = ['striker_blue', 'bob_orange', 'dispatcher_purple', 'challenger_green', 'spitfire_red', 'executioner_blue', 'omen_orange', 'pancake_orange', 'zenith_red', 'insurgent_blue', 'insurgent_red', 'imperial_red', 'imperial_orange'];
    let n = 0; await Promise.all(tex.map(k => loadTex(k).then(t => { t.flipY = false; t.needsUpdate = true; setP(.05 + ++n / tex.length * .3) })));
    await Promise.all([loadTex('plates_c', true, true), loadTex('plates_n', false, true), loadTex('plates_r', false, true), loadTex('metal_c', true, true), loadTex('metal_n', false, true)]);
    for (const k of ['plates_c', 'plates_n', 'plates_r']) TEX[k].repeat.set(6, 3);
    T.textContent = 'Loading ships…';
    const mods = ['Striker', 'Bob', 'Dispatcher', 'Challenger', 'Spitfire', 'Executioner', 'Omen', 'Pancake', 'Zenith', 'Insurgent', 'Imperial'].map(k => 'ship_' + k).concat(['turret_Laser_Quad', 'turret_Laser_Doble', 'hangar_kit']);
    n = 0; await Promise.all(mods.map(k => loadModel(k).then(g => { MODELS[k] = g.scene; setP(.35 + ++n / mods.length * .3) })));
    for (const k of ['turret_Laser_Quad', 'turret_Laser_Doble']) MODELS[k].traverse(o => { if (o.isMesh) { o.material = o.material.clone(); o.material.metalness = .7; o.material.roughness = .4 } });
    T.textContent = 'Loading sound…';
    RAW = await loadSfx(p => setP(.65 + p * .2)); denLoad();
    if (AC) for (const k in RAW) AC.decodeAudioData(RAW[k].slice(0)).then(b => BUF[k] = b).catch(() => { });
    makeMats();
    T.textContent = 'Detailing hulls…'; for (const k of tex) { shipMat(k); await new Promise(r => setTimeout(r, 0)) }
    T.textContent = 'Building the sector…';
    await new Promise(r => setTimeout(r, 30));
    enterSystem('front'); startBattle(true); GAME.battle.demo = true; GAME.mode = 'title';
    for (let i = 0; i < 30; i++) step(1 / 60);
    // warm up effect shaders so the first hit and kill don't hitch
    for (const e of SHB) { e.m.visible = true; e.m.position.copy(cam.position).add(V3(0, 0, -50)); e.m.scale.setScalar(.01) } shockwave(cam.position.clone().add(V3(0, 0, -60)), .01, [1, 1, 1]);
    renderer.compile(scene, cam); for (const e of SHB) e.m.visible = false;
    try { // hangar image-based lighting: the CC0 'warehouse' HDRI (pmndrs/assets)
      const ej = await (await fetch('models/env_warehouse.json')).json(), eb = Uint8Array.from(atob(ej.exr), c => c.charCodeAt(0));
      const et = await new EXRLoader().loadAsync(URL.createObjectURL(new Blob([eb]))); et.mapping = THREE.EquirectangularReflectionMapping; HG_ENV = pmrem.fromEquirectangular(et).texture; et.dispose();
    } catch (e) { console.warn('hangar env', e) }
    try { buildHangar(); hgSetShip(SAVE.ship); HG.S.environment = HG_ENV || scene.environment; renderer.compile(HG.S, HG.C) } catch (e) { console.warn(e) }
    setP(1);
  } catch (e) { console.error(e); T.textContent = 'Something failed to load. Check your connection and reload. (' + (e && e.message || e) + ')'; return }
  requestAnimationFrame(t => { last = t; frame(t) });
  setTimeout(() => { $('load').classList.add('off'); show('title', true); show('credits', true); $('tCamp').textContent = SAVE.started ? 'Continue Campaign' : 'Campaign' }, 250);
  if (QS.has('auto')) setTimeout(() => startMode(QS.get('auto')), 600);
}
// test hook
window.__nl = { GAME, SAVE, SHIPS_LIVE, CAPS, P: () => PLAYER, step, startMode, enterSystem, spawnPack, renderer, scene, cam, KEY, PRESS, IN, CUR: () => CUR, openMap, openStation, toTitle, save, hitPart, TB, killShip, startJump, OBST, CHUNKS, baseHit, SYS, jumpNow: k => { const from = CUR.id; enterSystem(k); const g = CUR.gates.find(x => x.gt.to === from) || CUR.gates[0]; spawnPlayer(g.gt.pos.clone().addScaledVector(g.n, 160), g.gt.pos.clone().addScaledVector(g.n, 2000), 100) }, evStart, EV: () => EV, PODS, BOLTS, MINES, MISSILES, WS, HG: () => HG, startDock, openStation, rockHit, fireMissile, say, info: () => ({ calls: renderer.info.render.calls, tris: renderer.info.render.triangles, progs: renderer.info.programs.length }) };
Object.assign(window, { extraMissions, acceptMission, rankOf });
boot();
