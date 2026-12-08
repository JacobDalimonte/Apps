
// ================= random events: things happen while you fly =================
// Every minute or two out in open space something turns up ahead of you:
//  distress call (a real freighter under attack, or a pirate trap), a derelict to salvage,
//  a convoy under attack, or an ion storm (scrambles radar and drains shields, but holds rich crystals).
let EV = null, evT = 45;
const EV_NAMES = ['Kestrel-7', 'Lucky Mabel', 'Orrin\'s Hope', 'Copper Wren', 'Saint Agnes', 'Big Tuesday', 'Halcyon Drift', 'Marrow Line'];
const DERELICT_MAT = new THREE.MeshStandardMaterial({ color: 0x3a3632, roughness: .85, metalness: .4 });
function evClear() {
  if (!EV) return;
  for (const s of EV.ships || []) if (s.alive && s.tag !== 'enc') { if (s.team === 1 && s.pos.distanceTo(PLAYER ? PLAYER.pos : s.pos) < 3000) s.tag = 'enc'; else removeShip(s) }
  if (EV.obj) scene.remove(EV.obj); if (EV.storm) scene.remove(EV.storm.g);
  GAME.jam = false; EV = null;
}
function evLater(ms) { const e = EV; if (e) { e.label = null; setTimeout(() => { if (EV === e) evClear() }, ms) } }
function evStart(kind) {
  evClear();
  const P = PLAYER, fw = fwdOf(P, _v4).clone(); fw.y *= .3; fw.normalize();
  const side = V3(-fw.z, 0, fw.x).multiplyScalar(rnd(-.7, .7)); const pos = P.pos.clone().addScaledVector(fw.add(side).normalize(), rnd(1700, 2500)); pos.y = P.pos.y + rnd(-120, 120);
  EV = { kind, pos, t: 0, stage: 0, ships: [] };
  if (kind === 'distress') { EV.name = pick(EV_NAMES); EV.trap = M.random() < .33; EV.label = 'Distress Signal'; banner('Distress Signal', `Freighter ${EV.name} · ${fmtD(pos.distanceTo(P.pos))}`); say('ev_distress', true) }
  if (kind === 'derelict') { EV.label = 'Derelict'; evDerelict(); banner('Derelict Detected', `Drifting wreck · ${fmtD(pos.distanceTo(P.pos))}`); say('ev_derelict', true) }
  if (kind === 'convoy') { EV.label = 'Convoy Under Attack'; banner('Convoy Under Attack', `Traders calling for help · ${fmtD(pos.distanceTo(P.pos))}`); say('ev_convoy', true) }
  if (kind === 'storm') { EV.label = 'Ion Storm'; EV.pos.addScaledVector(fwdOf(P, _v1), 400); evStorm(); banner('Ion Storm Ahead', 'Radar scrambled inside. Ion crystals inside.'); say('ev_storm', true) }
  sfx('alert', .45, .9);
}
function evDerelict() {
  const [t, tx] = pick([['pancake', 'pancake_orange'], ['omen', 'omen_orange'], ['challenger', 'challenger_green'], ['insurgent', 'insurgent_blue']]);
  const { m } = shipMesh(SHIPS[t], tx); m.traverse(o => { if (o.isMesh) o.material = DERELICT_MAT }); m.scale.multiplyScalar(1.6);
  m.position.copy(EV.pos); m.rotation.set(rnd(-.8, .8), rnd(0, TAU), rnd(-1.2, 1.2)); scene.add(m); EV.obj = m; EV.scan = 0;
}
function evStorm() {
  const g = new THREE.Group(); g.position.copy(EV.pos); scene.add(g);
  const N = 700, pos = new Float32Array(N * 3), col = new Float32Array(N * 3);
  for (let i = 0; i < N; i++) { const r = 900 * M.cbrt(M.random()), a = rnd(0, TAU), b = M.acos(rnd(-1, 1)); pos.set([r * M.sin(b) * M.cos(a), r * M.cos(b) * .45, r * M.sin(b) * M.sin(a)], i * 3); const k = M.random(); col.set([.55 + k * .5, .25 + k * .15, 1.2], i * 3) }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const cloud = new THREE.Points(geo, new THREE.PointsMaterial({ size: 120, map: volGlowTex, vertexColors: true, transparent: true, opacity: .5, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
  cloud.frustumCulled = false; g.add(cloud);
  const bolt = new THREE.Line(new THREE.BufferGeometry().setFromPoints([V3(), V3()]), new THREE.LineBasicMaterial({ color: new THREE.Color(.8, .85, 2.5), toneMapped: false, transparent: true }));
  bolt.frustumCulled = false; bolt.visible = false; g.add(bolt);
  EV.storm = { g, cloud, bolt, zap: 1, R: 900 };
  for (let i = 0; i < 9; i++) { const o = dropPod(EV.pos.clone().add(V3(rnd(-500, 500), rnd(-150, 150), rnd(-500, 500))), 'com', { k: 'ion', q: 1 + M.floor(M.random() * 2) }); o.cache = true; o.life = 1e9; o.v.set(0, 0, 0) }
}
function evReward(cash, xp, txt) {
  SAVE.cash += cash; gainXP(xp); save(); banner(txt, `+${fmt(cash)} credits`); sfx('alert', .55);
  for (let i = 0; i < 3; i++) dropPod(EV.pos, 'com', { k: pick(['parts', 'data', 'med', 'alloy']), q: 2 })
}
function updEvents(dt) {
  if (GAME.mode !== 'camp' || !PLAYER || !PLAYER.alive || GAME.dock || GAME.tut || !CUR || SYS[CUR.id].battle) return;
  const P = PLAYER;
  if (!EV) {
    if (GAME.lane || GAME.jump || P.cruise === 2) return;
    evT -= dt; if (evT > 0) return; evT = rnd(70, 130);
    if (CUR.stations.some(s => s.st.pos.distanceTo(P.pos) < 3000) || hostileNear(2500)) { evT = 15; return }
    const r = M.random(); evStart(r < .3 ? 'distress' : r < .58 ? 'derelict' : r < .8 ? 'convoy' : 'storm'); return;
  }
  EV.t += dt; const d = EV.pos.distanceTo(P.pos);
  if ((d > 7000 && EV.t > 20) || (EV.stage === 0 && EV.t > 240) || EV.t > 420) { evClear(); return }
  if (EV.kind === 'distress') {
    if (EV.stage === 0 && !EV.trap && d < 1600) { // the freighter is under attack when you arrive
      EV.stage = 1; const f = spawnShip({ type: 'pancake', tex: 'pancake_orange', fac: 'trd', team: 0, pos: EV.pos.clone(), look: P.pos, skill: .3, name: 'Freighter ' + EV.name, mul: 2 });
      f.ai = false; f.noFight = true; f.vel.set(0, 0, 0); f.tag = 'evf'; EV.ships.push(f); EV.frt = f;
      const pk = spawnPack(EV.pos.clone().add(V3(150, 40, 150)), 3, 'pir', 'evp', .55); for (const s of pk) { s.tgt = f; EV.ships.push(s) }
      say('hostile', true);
    }
    if (EV.stage === 0 && EV.trap && d < 380) { EV.stage = 2; EV.label = null; const pk = spawnPack(P.pos.clone().add(V3(rnd(-400, 400), 60, rnd(-400, 400))), 4, 'pir', 'evp', .65); EV.ships.push(...pk); banner("It's A Trap", 'The signal was bait'); say('ev_trap', true) }
    if (EV.stage === 1 && !EV.ships.some(s => s.tag === 'evp' && s.alive)) {
      if (EV.frt.alive) { evReward(M.round(rnd(1500, 2600) / 100) * 100, 150, `${EV.name} Saved`); say('ev_thanks', true); repAdd({ trd: 6, coal: 2 }) } else banner('Too Late', `The ${EV.name} is lost`);
      if (EV.frt.alive) { EV.frt.ai = true; EV.frt.state = 'trade' } EV.ships = EV.ships.filter(s => s !== EV.frt); EV.stage = 3; evLater(8000)
    }
    if (EV.stage === 2 && !EV.ships.some(s => s.tag === 'evp' && s.alive)) { EV.stage = 3; evReward(600, 120, 'Ambush Survived'); evLater(6000) }
  } else if (EV.kind === 'convoy') {
    if (EV.stage === 0 && d < 1800) {
      EV.stage = 1; const to = EV.pos.clone().addScaledVector(fwdOf(P, _v1).negate(), -3000);
      for (let i = 0; i < 2; i++) { const s = spawnShip({ type: i ? 'bob' : 'pancake', tex: i ? 'bob_orange' : 'pancake_orange', fac: 'trd', team: 0, pos: EV.pos.clone().add(V3(i * 70, 0, i * 40)), look: to, skill: .3, name: 'Trader ' + pick(EV_NAMES), mul: 1.8 }); s.noFight = true; s.wp = to.clone(); s.cap = 60; s.tag = 'evf'; EV.ships.push(s) }
      const pk = spawnPack(EV.pos.clone().add(V3(-200, 60, 200)), 3 + (M.random() < .5 ? 1 : 0), 'pir', 'evp', .55); for (const s of pk) { s.tgt = pick(EV.ships); EV.ships.push(s) }
    }
    if (EV.stage === 1) { const tr = EV.ships.filter(s => s.tag === 'evf' && s.alive); if (tr.length) EV.pos.copy(tr[0].pos)
      if (!EV.ships.some(s => s.tag === 'evp' && s.alive)) { EV.stage = 3; if (tr.length) { evReward(1200 + 700 * tr.length, 140, 'Convoy Saved'); say('ev_thanks', true); repAdd({ trd: 6, coal: 2 }) } else banner('Convoy Lost', 'Nobody made it'); evLater(8000) }
    }
  } else if (EV.kind === 'derelict') {
    if (EV.obj) EV.obj.rotation.y += dt * .05;
    if (M.random() < dt * .8 && d < 2500) sparks(EV.pos.clone().add(V3(rnd(-12, 12), rnd(-6, 6), rnd(-12, 12))), [1.2, .8, .4], 6);
    if (EV.stage === 0 && d < 180) { EV.scan += dt; EV.label = `Salvaging ${M.min(100, M.round(EV.scan / 2.5 * 100))}%`;
      if (EV.scan >= 2.5) { EV.stage = 3; EV.label = null; sfx('caphit', .5, .8); boom(EV.pos, .8, false);
        for (let i = 0; i < 4; i++) dropPod(EV.pos, 'com', { k: pick(['scrap', 'scrap', 'alloy', 'parts', 'arms', 'data']), q: 2 + M.floor(M.random() * 3) });
        dropPod(EV.pos, 'cash', { v: M.round(rnd(200, 600) / 10) * 10 }); if (M.random() < .35) dropPod(EV.pos, 'mod', rollMod(.2)); if (M.random() < .15) { const r = rollWeapon(); r && dropPod(EV.pos, 'wpn', r) }
        if (M.random() < .3) { const pk = spawnPack(EV.pos.clone().add(V3(0, 60, 0)), 2, 'pir', 'evp', .4); EV.ships.push(...pk); banner('Security Drones Active', 'The wreck had company'); say('hostile', true) }
        else banner('Salvage Recovered', 'Grab what floated out'); gainXP(60);
        evLater(30000) }
    } else if (EV.stage === 0) { EV.scan = M.max(0, EV.scan - dt); EV.label = 'Derelict' }
  } else if (EV.kind === 'storm') {
    const S = EV.storm, inside = d < S.R; GAME.jam = inside;
    S.cloud.rotation.y += dt * .03; S.bolt.material.opacity = M.max(0, S.bolt.material.opacity - dt * 4); S.bolt.visible = S.bolt.material.opacity > 0;
    if ((S.zap -= dt) <= 0 && d < S.R * 1.8) {
      S.zap = rnd(.5, 1.6); const a = V3(rnd(-1, 1), rnd(-.4, .4), rnd(-1, 1)).multiplyScalar(S.R * .8), b = a.clone().add(V3(rnd(-1, 1), rnd(-1, 1), rnd(-1, 1)).multiplyScalar(300));
      const strike = inside && M.random() < .25; if (strike) b.copy(P.pos).sub(EV.pos);
      S.bolt.geometry.setFromPoints([a, a.clone().lerp(b, .3).add(V3(rnd(-40, 40), rnd(-40, 40), rnd(-40, 40))), a.clone().lerp(b, .65).add(V3(rnd(-40, 40), rnd(-40, 40), rnd(-40, 40))), b]);
      S.bolt.material.opacity = 1; S.bolt.visible = true; flash(b.clone().add(EV.pos), [.8, .85, 2.5], 4); sfx('boom', .35 * (1 - M.min(1, d / 3000)) + .1, rnd(.4, .6));
      if (strike) { damageShip(P, 18, null, P.pos); addTrauma(.25) }
    }
    if (inside) { P.sh = M.max(0, P.sh - dt * 7); if (!EV.inSaid) { EV.inSaid = true; banner('Inside The Storm', 'Shields draining · radar scrambled') } }
    if (EV.t > 160 && !inside) evClear();
  }
}
