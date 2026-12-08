
// ================= game state =================
const GAME = { mode: 'title', lane: null, jump: null, dock: null, ap: null, wp: null, combatT: 0, mood: 'calm', god: false, aggro: 1, misRate: 1, leash: null, capPartsFor: null, capAvoid, frontWon: 0, encT: 40, battle: null, paused: false, frozen: false, spawnT: 0, deadT: 0, lastSt: null, tut: 0 };
const HUDS = { misWarn: 0, dmgFlash: 0, hitMark: 0, shielded: 0 };
let camPos = V3(), camVel = V3(), camQ = new THREE.Quaternion(), camFov = 68;

function playerStats() {
  const d = SHIPS[SAVE.ship], u = SAVE.upg;
  return { sh: d.sh * (1 + u.shd * .15 + modPct('shd')), hp: d.hp * (1 + u.hull * .15 + modPct('hull')), mis: d.mis + (u.mis >= 3 ? 1 : 0) + (u.mis >= 5 ? 1 : 0) };
}
function spawnPlayer(pos, look, spd) {
  if (PLAYER && PLAYER.alive) removeShip(PLAYER);
  const st = playerStats();
  PLAYER = spawnShip({ type: SAVE.ship, player: true, ai: false, team: 0, fac: 'coal', pos, look, name: SAVE.name });
  PLAYER.shMax = PLAYER.sh = st.sh; PLAYER.hpMax = PLAYER.hp = st.hp; PLAYER.misN = PLAYER.misMax = st.mis; PLAYER.thr = .75;
  PLAYER.spd = spd || 40; PLAYER.vel.copy(FWD).applyQuaternion(PLAYER.q).multiplyScalar(PLAYER.spd);
  PLAYER.cruise = 0; PLAYER.cruiseSpd = 0; PLAYER.cruiseCh = 0; PLAYER.misRe = 0;
  GAME.tgt = null; GAME.launchT = 25; snapCam();
  $('shipNm').textContent = SHIPS[SAVE.ship].name; if (GAME.mode === 'camp') rankHud();
  return PLAYER;
}
function snapCam() { if (!PLAYER) return; camQ.copy(PLAYER.q); camPos.copy(_v1.set(0, PLAYER.h * 1.2 + 3, -(PLAYER.l * 1.9 + 8)).applyQuaternion(PLAYER.q).add(PLAYER.pos)); camVel.set(0, 0, 0) }

function clearShips() { clearPods(); clearMines(); for (const s of [...SHIPS_LIVE]) removeShip(s); for (const m of MISSILES) scene.remove(m.m); MISSILES.length = 0; BOLTS.length = 0; clearCaps(); PLAYER = null }

// ================= systems: enter, spawn life =================
function enterSystem(id, how) {
  evClear(); evT = 40;
  clearShips();
  buildSystem(id);
  SAVE.sys = id; save();
  GAME.leash = null; GAME.capPartsFor = null; GAME.battle = null; GAME.encT = rnd(35, 60); GAME.fieldsDone = new Set();
  const sys = SYS[id];
  $('sysNm').textContent = sys.name;
  if (sys.battle) startBattle(false);
  // traders and patrols bring the lanes to life
  if (!sys.battle) {
    spawnCaches(id);
    const pts = [...CUR.stations.map(s => s.dock), ...CUR.lanes.flatMap(l => [l.ln.a, l.ln.b]), ...CUR.gates.map(g => g.exit)];
    for (let i = 0; i < 3; i++) { const [t, tx] = pick(FAC.trd.ships); const s = spawnShip({ type: t, tex: tx, fac: 'trd', pos: pick(pts).clone().add(V3(rnd(-300, 300), rnd(-60, 60), rnd(-300, 300))), skill: .3 }); s.route = { pts: pts.slice().sort(() => M.random() - .5), i: 0 }; s.wp = s.route.pts[0]; s.cap = 70 }
    if (id === 'haven' || id === 'veil') for (let i = 0; i < 2; i++) { const [t, tx] = pick(FAC.coal.ships); const c = CUR.stations[0].st.pos; const s = spawnShip({ type: t, tex: tx, fac: 'coal', pos: c.clone().add(V3(rnd(-900, 900), rnd(-100, 100), rnd(-900, 900))), home: c, skill: .55, name: 'Coalition Patrol' }); s.wp = c.clone().add(V3(600, 0, 600)) }
  }
  return CUR;
}
function aiMul(fac) { return (fac === 'pir' ? .55 : fac === 'dom' ? .7 : .8) * [.8, 1, 1.15][SAVE.set.diff] }
function spawnPack(center, n, fac, tag, skill) {
  const out = [];
  for (let i = 0; i < n; i++) {
    const [t, tx] = pick(FAC[fac].ships);
    const s = spawnShip({ mul: aiMul(fac), type: t, tex: tx, fac, pos: center.clone().add(V3(rnd(-250, 250), rnd(-80, 80), rnd(-250, 250))), look: PLAYER ? PLAYER.pos : center, skill: skill ?? rnd(.35, .7), tag, bounty: fac === 'pir' ? 200 : 300, name: FAC[fac].name + ' ' + SHIPS[t].cls });
    s.home = center.clone(); s.state = 'attack'; out.push(s);
  }
  return out;
}

// ================= fleet battle (Battlefront style) =================
function startBattle(solo) {
  const B = GAME.battle = { solo, phase: 0, ally: null, foe: null, kills: 0, deaths: 0, score: 0, won: false, t: 0, waveT: 0 };
  if (!solo && GAME.frontWon && performance.now() - GAME.frontWon < 600000) { B.won = true; B.quiet = true; B.ally = buildCap({ team: 0, pos: V3(0, 0, -2600), look: V3(0, 0, 0), name: 'Resolute' }); return }
  B.ally = buildCap({ team: 0, pos: V3(-300, -150, -2700), look: V3(0, -150, 2700), name: 'CNS Resolute' });
  B.foe = buildCap({ team: 1, pos: V3(300, 150, 2700), look: V3(-300, 150, -2700), name: 'Dominion Warship Tyrant' });
  GAME.leash = { c: V3(0, 0, 0), r: 4800 };
  for (let i = 0; i < 6; i++) spawnFighter(0); for (let i = 0; i < 8; i++) spawnFighter(1);
  GAME.onShieldsDown = c => { if (c.team === 1) { B.phase = 1; banner('Shields Down', 'Hit the reactor at the stern'); say('shields_down', true); setObj() } };
  GAME.onCapDie = (c, by) => {
    if (c.team === 1) {
      B.won = true; GAME.frontWon = performance.now(); setObj();
      banner('Tyrant Destroyed', 'The Dominion fleet is falling back'); sfx('bigboom', 1); say('cruiser_kill', true);
      for (const s of SHIPS_LIVE) if (s.fac === 'dom') { s.tgt = null; s.wp = c.pos.clone().add(V3(0, 0, 8000)); s.cap = 160 }
      setTimeout(() => { for (const s of [...SHIPS_LIVE]) if (s.fac === 'dom') killShip(s, null) }, 7000);
      const pay = B.solo ? 0 : 15000; if (pay) { SAVE.cash += pay; feed(`<b>+${fmt(pay)} cr</b> Fleet victory`) }
      if (SAVE.mission && SAVE.mission.kind === 'assault') completeMission();
      save();
      if (B.solo) setTimeout(() => battleResults(true), 7000);
    }
  };
}
function spawnFighter(team) {
  const B = GAME.battle, cap = team === 0 ? B.ally : B.foe; if (!cap || !cap.alive || cap.dying) return;
  const fac = team === 0 ? 'coal' : 'dom', [t, tx] = pick(FAC[fac].ships);
  capWorld(cap, cap.hangar, _v1);
  const s = spawnShip({ mul: aiMul(fac), type: t, tex: tx, fac, pos: _v1.clone().add(V3(rnd(-40, 40), -20, rnd(-40, 40))), look: V3(rnd(-500, 500), rnd(-300, 300), 0), skill: team === 1 ? rnd(.4, .8) : rnd(.45, .75), bounty: team === 1 ? 250 : 0, name: FAC[fac].name + ' ' + SHIPS[t].cls });
  s.state = 'attack'; s.spd = 80;
  return s;
}
function updBattle(dt) {
  const B = GAME.battle; if (!B || B.quiet) return;
  B.t += dt; B.waveT -= dt;
  if (B.waveT <= 0) {
    B.waveT = 3.5;
    const a = SHIPS_LIVE.filter(s => s.team === 0 && !s.player).length, f = SHIPS_LIVE.filter(s => s.fac === 'dom').length;
    if (a < 6) spawnFighter(0); if (f < (B.won ? 0 : 8 + SAVE.set.diff)) spawnFighter(1);
  }
}
function battleResults(won) {
  const B = GAME.battle;
  dialog(won ? 'Victory' : 'Battle Over', `<div class="kv"><span>Fighters destroyed</span><b>${B.kills}</b></div><div class="kv"><span>Ship parts destroyed</span><b>${B.parts || 0}</b></div><div class="kv"><span>Times shot down</span><b>${B.deaths}</b></div><div class="kv"><span>Score</span><b class="am">${fmt(B.score)}</b></div>`,
    [['Fight Again', 'am', () => startMode('battle')], ['Title', 'alt', () => toTitle()]]);
}

// ================= kills and rewards =================
function onKill(s) {
  const B = GAME.battle; let pay = s.bounty || 150;
  if (GAME.mode === 'battle') { pay = 0; B.kills++; B.score += 100 }
  else if (B) { B.kills++ }
  SAVE.kills++;
  if (pay) { SAVE.cash += pay; feed(`<b>+${pay} cr</b> ${s.name} destroyed`) } else feed(`<b>+100</b> ${s.name} destroyed`);
  repKill(s); heroPts(s.isAce ? 250 : 100);
  denKill(); gainXP(s.isAce ? 150 : s.fac === 'dom' ? 40 : 25);
  if (s.tag === 'mis') checkMission();
  if (GAME.tgt === s) GAME.tgt = null;
  save();
}
function onPartKill(pt) {
  const B = GAME.battle; const nm = { turret: 'Turret', shield: 'Shield Generator', reactor: 'Reactor' }[pt.kind];
  const pts = pt.kind === 'reactor' ? 2000 : pt.kind === 'shield' ? 600 : 300;
  if (B) { B.parts = (B.parts || 0) + 1; B.score += pts; heroPts(pts / 2) } gainXP(pts / 5);
  if (GAME.mode === 'camp') { SAVE.cash += pts; feed(`<b>+${pts} cr</b> ${nm} destroyed`) } else feed(`<b>+${pts}</b> ${nm} destroyed`);
  setObj();
}
function playerDied(by) {
  boom(PLAYER.pos, 3, true); addTrauma(1); buzz(60);
  GAME.deadT = 2.4; HUDS.dmgFlash = 1; say('death', true);
  if (GAME.battle) GAME.battle.deaths++;
  PLAYER.cruise = 0; GAME.lane = null; GAME.ap = null;
}
function afterDeath() {
  if (GAME.mode === 'battle') {
    if (GAME.battle && GAME.battle.won) return;
    const c = GAME.battle.ally; capWorld(c, c.hangar, _v1);
    spawnPlayer(_v1.clone().add(V3(0, -40, 60)), V3(0, -100, 2000), 60); banner('Back In The Fight', 'Launching from the Resolute'); setTimeout(() => say('respawn', true), 800); return;
  }
  const lost = SAVE.set.diff === 0 ? 0 : M.round(SAVE.cash * .05);
  dialog('Ship Destroyed', `<p>Your escape pod made it back to <b>${stationName(SAVE.st)}</b>.</p>${lost ? `<p class="mut">Ship recovery fee: <span class="am">${fmt(lost)} cr</span></p>` : '<p class="mut">Easy mode: no recovery fee.</p>'}`,
    [['Respawn', 'am', () => { SAVE.cash -= lost; save(); respawnAtStation() }]]);
}
function stationName(id) { for (const k in SYS) for (const s of SYS[k].stations) if (s.id === id) return s.name; return 'Haven Station' }
function stationSys(id) { for (const k in SYS) for (const s of SYS[k].stations) if (s.id === id) return k; return 'haven' }
function respawnAtStation() {
  const sid = SAVE.st, sys = stationSys(sid);
  veilDo(() => { enterSystem(sys); openStation(CUR.stations.find(s => s.st.id === sid) || CUR.stations[0]) });
}

// ================= missions =================
function genMissions(stId) {
  const sys = stationSys(stId), list = [];
  const near = [sys, ...SYS[sys].gates.map(g => g.to)].filter(k => !SYS[k].battle);
  const seed = (SAVE.done * 7 + stId.length) | 0;
  const r = (i) => { const x = M.sin(seed * 12.9898 + i * 78.233) * 43758.5453; return x - M.floor(x) };
  for (let i = 0; i < 2; i++) {
    const k = near[M.floor(r(i) * near.length)], S = SYS[k], f = S.fields.length && r(i + 5) < .6 ? S.fields[M.floor(r(i + 9) * S.fields.length)] : null;
    const pos = f ? f.pos.clone().add(V3(f.r * .6, 0, 0)) : V3((r(i + 2) - .5) * 18000, (r(i + 3) - .5) * 1200, (r(i + 4) - .5) * 18000);
    const n = 2 + M.floor(r(i + 7) * 3) + (SAVE.done > 4 ? 1 : 0), risk = n <= 2 ? 'Low' : n <= 3 ? 'Medium' : 'High';
    const who = pick(['Red Fang', 'Ash Riders', 'Void Jackals', 'Black Comet Gang', 'The Rust Kings']);
    list.push({ id: 'b' + SAVE.done + i, kind: 'bounty', sys: k, pos: { x: pos.x, y: pos.y, z: pos.z }, n, reward: 1200 + n * 700 + (k !== sys ? 1500 : 0), risk, title: `Bounty: ${who}`, desc: `${n} ${who} fighters are hiding ${f ? 'in the ' + f.name : 'in deep space'} of the ${S.name} system. Wipe them out.` });
  }
  const story = storyMission(); const extra = extraMissions(stId, r);
  list.length = 1; // keep one bounty
  list.push({ id: 'pat' + SAVE.done, kind: 'patrol', sys, pts: [0, 1, 2].map(i => { const a = r(i + 20) * TAU, d = 4000 + r(i + 30) * 6000; return { x: M.cos(a) * d, y: (r(i + 40) - .5) * 600, z: M.sin(a) * d } }), n: 3, reward: 2600, risk: 'Medium', title: 'Patrol Run', desc: `Fly three nav points in the ${SYS[sys].name} system and deal with anything waiting there.` });
  list.push({ id: 'as' + SAVE.done, kind: 'assault', sys: 'front', reward: 15000, risk: 'Extreme', title: 'Fleet Assault: Tyrant', desc: 'Join the battle in the Frontline system. Destroy the Tyrant\'s two shield generators, then its reactor.' });
  const pool = [...list.slice(1), ...extra].sort((a, b) => r(a.id.length + b.reward) - .5); const out = [list[0], ...pool.slice(0, 4)];
  return story ? [story, ...out] : out;
}
function missionPos(m) { const q = mpos(m); if (q) return q; if (m.kind === 'patrol') { const p = m.pts[M.min(m.step || 0, 2)]; return V3(p.x, p.y, p.z) } if (m.kind === 'assault') return V3(0, 150, 2400); return V3(m.pos.x, m.pos.y, m.pos.z) }
function acceptMission(m) { SAVE.mission = Object.assign({}, m, { step: 0, spawned: false }); if (m.kind === 'deliver') banner('Package Loaded', 'Deliver it by docking at ' + stationName(m.to)); save(); setObj(); sfx('alert', .5); say('mission', true) }
function checkMission() {
  const m = SAVE.mission; if (!m) return;
  if (m.kind === 'bounty' || (m.kind === 'patrol' && m.step >= 2)) { if (!SHIPS_LIVE.some(s => s.tag === 'mis')) completeMission() }
}
function completeMission() {
  const m = SAVE.mission; if (!m) return; repAdd(m.kind === 'escort' || m.kind === 'deliver' ? { trd: 6, coal: 2 } : { coal: 5, trd: 1 }); SAVE.cash += m.reward; SAVE.done++; SAVE.mission = null; gainXP(m.reward / 8);
  if (m.story !== undefined && m.story === SAVE.story) { SAVE.story++; setTimeout(() => banner(SAVE.story >= STORY.length ? 'Campaign Complete' : `Chapter ${m.story + 1} Complete`, SAVE.story >= STORY.length ? 'The Ash Accord is broken. Free flight continues.' : `Next: ${STORY[SAVE.story].t}`), 3200) }
  save();
  banner('Mission Complete', `+${fmt(m.reward)} credits`); sfx('alert', .6); setObj(); say('mission_done', true);
  GAME.ap = null; if (GAME.wp && GAME.wp.kind === 'mis') GAME.wp = null;
}
function updMission(dt) {
  const m = SAVE.mission; if (!m || !PLAYER || !PLAYER.alive || m.sys !== CUR.id) return;
  const p = missionPos(m), d = p.distanceTo(PLAYER.pos);
  if (m.kind === 'bounty' && !m.spawned && d < 2600) { m.spawned = true; spawnPack(p, m.n, m.fac || 'pir', 'mis'); say('hostile', true); banner('Targets Located', m.title.replace('Bounty: ', '')) }
  if (m.kind === 'bounty' && m.spawned && !SHIPS_LIVE.some(s => s.tag === 'mis')) completeMission();
  if (m.kind === 'patrol' && d < 800) {
    if (m.step < 2) { m.step++; sfx('click', .5); banner('Nav Point Clear', `Nav point ${m.step + 1} of 3`); setObj(); say('nav') }
    else if (!m.spawned) { m.spawned = true; spawnPack(p.clone().add(V3(500, 0, 500)), m.n, m.fac || 'pir', 'mis'); say('ambush', true); banner('Ambush!', 'Clear the area') }
  }
}

// ================= lanes and gates =================
function laneCheck() {
  const p = PLAYER.pos, fw = fwdOf(PLAYER, _v4);
  for (const L of CUR.lanes) {
    for (const dir of [1, -1]) {
      const n = L.rings.length;
      for (let i = 0; i < n - 1; i++) {
        const ring = dir > 0 ? L.rings[i] : L.rings[n - 1 - i];
        if (p.distanceToSquared(ring) > 60 * 60) continue;
        const ld = _v2.copy(L.dir).multiplyScalar(dir); if (fw.dot(ld) < .4) continue;
        const along = dir > 0 ? i / (n - 1) * L.len : (1 - (n - 1 - i) / (n - 1)) * L.len;
        GAME.lane = { L, dir, s: dir > 0 ? along : L.len - along, v: PLAYER.spd, t: 0 };
        sfx('lane', .9); say('lane'); Music.set('epic'); GAME.mood = 'epic'; addTrauma(.35); buzz(25);
        PLAYER.cruise = 0; banner(L.ln.name, 'Trade lane engaged'); return;
      }
    }
  }
}
function updLane(dt) {
  const G = GAME.lane, L = G.L, P = PLAYER;
  G.t += dt; G.v = M.min(2600, G.v + dt * 1500); G.s += G.v * dt;
  const ld = _v2.copy(L.dir).multiplyScalar(G.dir), start = G.dir > 0 ? L.ln.a : L.ln.b;
  P.pos.copy(start).addScaledVector(ld, G.s);
  _q1.setFromUnitVectors(FWD, ld); P.q.slerp(_q1, 1 - M.exp(-dt * 4));
  P.vel.copy(ld).multiplyScalar(G.v); P.spd = G.v;
  if (PRESS.has('ctx') || G.s > L.len - 200) exitLane(G.s > L.len - 200);
}
function exitLane(end) {
  const P = PLAYER, ld = _v2.copy(GAME.lane.L.dir).multiplyScalar(GAME.lane.dir);
  P.spd = P.def.spd; P.vel.copy(ld).multiplyScalar(P.spd); GAME.lane = null; GAME.moodHold = 3;
  sfx('whoosh', .6); banner(end ? 'Lane Exit' : 'Lane Disengaged', ''); addTrauma(.2); say('lane_exit');
}
function gateCheck() {
  for (const G of CUR.gates) {
    if (G.gt.hole && !holeFound(G.gt) && PLAYER.pos.distanceTo(G.gt.pos) < 1800) { SAVE.found = SAVE.found || {}; SAVE.found[G.gt.from + '>' + G.gt.to] = 1; save(); banner('Jump Hole Discovered', `It leads to ${SYS[G.gt.to].hidden && !SAVE.found[G.gt.to] ? 'somewhere uncharted' : SYS[G.gt.to].name}`); say('ev_hole', true); sfx('vortex', .5, 1.4) }
    if (PLAYER.pos.distanceToSquared(G.gt.pos) < 140 * 140) {
      const v = _v1.copy(PLAYER.vel).normalize(); if (M.abs(v.dot(G.n)) < .3) continue;
      startJump(G.gt.to, G.gt.name); return;
    }
  }
}
function startJump(to, name) {
  SAVE.found = SAVE.found || {}; SAVE.found[to] = 1; const back = SYS[to].gates.find(g => g.to === CUR.id); if (back && back.hole) SAVE.found[to + '>' + CUR.id] = 1; const fw = SYS[CUR.id].gates.find(g => g.to === to); if (fw && fw.hole) SAVE.found[CUR.id + '>' + to] = 1;
  GAME.jump = { to, t: 0, built: false }; GAME.ap && GAME.ap.sys === CUR.id && (GAME.ap = null);
  sfx('vortex', 1); Music.set('epic'); GAME.mood = 'epic'; buzz(40); say('jump', true);
  $('hyS').textContent = 'Jumping To'; $('hyB').textContent = SYS[to].name;
}
function updJump(dt) {
  const J = GAME.jump; J.t += dt; const P = PLAYER;
  tunnel.visible = true; tunnel.material.uniforms.a.value = M.min(1, J.t / 1.2) * (J.built ? M.max(0, 1 - (J.t - 2.2) / 1.4) : 1);
  tunnel.material.uniforms.t.value += dt * (2 + J.t * 2);
  if (!J.built) { P.spd += dt * 900; P.vel.copy(fwdOf(P, _v1)).multiplyScalar(P.spd); P.pos.addScaledVector(P.vel, dt); $('hyper').classList.toggle('on', J.t > .6) }
  if (!J.built && J.t > 1.4) {
    $('veil').classList.add('on');
    if (J.t > 1.8) {
      const from = CUR.id; enterSystem(J.to); const g = CUR.gates.find(x => x.gt.to === from) || CUR.gates[0];
      spawnPlayer(g.gt.pos.clone().addScaledVector(g.n, 160), g.gt.pos.clone().addScaledVector(g.n, 2000), 420);
      renderer.compile(scene, cam);
      J.built = true; J.t = 2.2; $('veil').classList.remove('on');
      if (SYS[J.to].battle && !GAME.battle.quiet) { setTimeout(() => say('hostile', true), 1800) }
      setObj();
    }
  }
  if (J.built) { P.spd = M.max(P.def.spd, P.spd - dt * 200); P.vel.copy(fwdOf(P, _v1)).multiplyScalar(P.spd); P.pos.addScaledVector(P.vel, dt) }
  if (J.built && J.t > 3.6) { GAME.jump = null; tunnel.visible = false; $('hyper').classList.remove('on'); GAME.moodHold = 6; banner(SYS[CUR.id].name + ' System', SYS[CUR.id].desc.split('.')[0]) }
}
// hyperspace tunnel around the camera
const tunnel = new THREE.Mesh(new THREE.CylinderGeometry(30, 30, 1600, 32, 1, true), new THREE.ShaderMaterial({
  side: THREE.BackSide, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false,
  uniforms: { t: { value: 0 }, a: { value: 0 } },
  vertexShader: `varying vec2 vU;void main(){vU=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader: `varying vec2 vU;uniform float t,a;float h(float x){return fract(sin(x*91.3)*437.5);}void main(){float c=floor(vU.x*220.);float fx=fract(vU.x*220.);float sp=.6+h(c)*1.6;float y=fract(vU.y*2.+t*sp+h(c+3.));float s=smoothstep(.0,.04,y)*smoothstep(.22,.02,y)*step(.55,h(c+7.))*smoothstep(.5,.1,abs(fx-.5));vec3 col=mix(vec3(.35,.65,1.),vec3(1.,.7,.35),h(c+11.))*s*2.6+vec3(.04,.08,.2)*.5;gl_FragColor=vec4(col*a,a*.55*s+a*.08);}`,
}));
tunnel.rotation.x = M.PI / 2; tunnel.visible = false; tunnel.frustumCulled = false; cam.add(tunnel);

// ================= docking =================
function nearStation() { if (!CUR) return null; let best = null, bd = 1100; for (const s of CUR.stations) { const d = s.dock.distanceTo(PLAYER.pos); if (d < bd) { bd = d; best = s } } return best }
function startDock(st) {
  if (repDockBlocked(st)) { say('denied', true); banner('Docking Refused', 'The Coalition Navy has marked you Hostile'); return }
  if (SHIPS_LIVE.some(s => s.team === 1 && s.pos.distanceTo(PLAYER.pos) < 1500)) { say('denied', true); banner('Docking Denied', 'Clear the hostiles first'); return }
  GAME.dock = { st, t: 0, stage: 0 }; GAME.ap = null; PLAYER.cruise = 0; sfx('click', .5); banner('Docking', st.st.name);
}
const DOCK_Q = new THREE.Quaternion().setFromUnitVectors(V3(0, 0, 1), V3(0, 0, -1));
function updDock(dt) {
  const D = GAME.dock, P = PLAYER, st = D.st; D.t += dt;
  if (D.stage === 0) { // quick cut: fade, then you're lined up on the runway with the tractor beam locked
    if (!D.cut) { D.cut = true; $('veil').classList.add('on'); setTimeout(() => {
      P.pos.copy(st.st.pos).add(V3(0, 80, 430)); P.q.copy(DOCK_Q); P.m.position.copy(P.pos); P.m.quaternion.copy(P.q); P.vel.set(0, 0, -110);
      D.stage = 2; D.v = 110; D.snap = true; st.beam.visible = true; sfx('tractor', .55, .8); sfx('cruiseon', .3, .6);
      $('veil').classList.remove('on') }, 260) }
  } else { // tractor beam: glides you down the centre line and into the tunnel
    const lz0 = P.pos.z - st.st.pos.z; D.v += (clamp((lz0 - 110) * .45, 40, 120) - D.v) * (1 - M.exp(-dt * 2.5));
    P.q.slerp(DOCK_Q, 1 - M.exp(-dt * 2.2)); // turn to face straight down the tunnel (-z)
    P.pos.x += (st.st.pos.x - P.pos.x) * (1 - M.exp(-dt * 1.6)); P.pos.y += (st.axisY - P.pos.y) * (1 - M.exp(-dt * 1.6));
    P.pos.z -= D.v * dt; P.vel.set(0, 0, -D.v); P.spd = D.v;
    P.m.position.copy(P.pos); P.m.quaternion.copy(P.q);
    // beam stretches from the mouth to the ship
    const lz = P.pos.z - st.st.pos.z, mz = 180; const len = M.max(1, lz - mz);
    st.beam.scale.set(1, len, 1); st.beam.position.set(0, 80, mz + len / 2); st.beam.material.uniforms.uT.value = D.t; st.beam.material.uniforms.uA.value = .38 + .06 * M.sin(D.t * 5);
    if (lz < 150) { if (!D.inT) { D.inT = true; sfx('whoosh', .45, .6) } }
    if (lz < 150 && !D.closing) { D.closing = true; $('veil').classList.add('on'); setTimeout(() => { st.beam.visible = false; GAME.dock = null; openStation(st, true); $('veil').classList.remove('on') }, 450) }
  }
}
// docking port lights: chevrons chase inward, runway beacons ripple toward the mouth
function updPorts(t) {
  if (!CUR) return;
  for (const st of CUR.stations) {
    if (!st.chase || st.dock.distanceToSquared(cam.position) > 6000 * 6000) continue;
    const n = st.chase.length / 2;
    for (let i = 0; i < st.chase.length; i++) { const k = M.floor(i / 2), on = ((n - k + M.floor(t * 8)) % 6) === 0; st.chase[i].material.color.setRGB(on ? 2.6 : .5, on ? 1.9 : .35, on ? .6 : .1) }
    for (const r of st.runway) { const on = ((7 - r.i + M.floor(t * 6)) % 8) < 2; r.m.material.color.setRGB(on ? .6 : .1, on ? 2.4 : .4, on ? 2.8 : .5) }
  }
}
// docking cinematic: letterbox, a camera parked off the bay watches you come in, then rides in behind you
function updDockCam(dt) {
  const D = GAME.dock, P = PLAYER, st = D.st;
  if (!D.cam) { D.cam = st.st.pos.clone().add(V3(190, 150, 520)); D.look = P.pos.clone(); cineBars(true); show('hud', false); $('ctl').classList.add('off'); banner('Docking Clearance Granted', st.st.name) }
  if (D.stage < 2) return; // the screen is fading; keep the last frame
  const cp = D.stage < 2 ? D.cam : _v1.set(P.w * .35, P.h * .9 + 4, -(P.l * 1.6 + 14)).applyQuaternion(P.q).add(P.pos);
  if (D.snap) { D.snap = false; cam.position.copy(cp); D.look.copy(st.bayPos) } else cam.position.lerp(cp, 1 - M.exp(-dt * 5));
  D.look.lerp(D.stage === 2 ? _v2.copy(st.bayPos) : P.pos, 1 - M.exp(-dt * 4)); cam.up.set(0, 1, 0); cam.lookAt(D.look);
  cam.fov += ((D.stage === 2 ? 62 : 46) - cam.fov) * (1 - M.exp(-dt * 2)); cam.updateProjectionMatrix();
}
// ================= autopilot (Freelancer "Goto") =================
function sysPath(from, to) { // BFS over gates
  const prev = { [from]: null }, q = [from];
  while (q.length) { const k = q.shift(); if (k === to) break; for (const g of SYS[k].gates) if (!(g.to in prev) && (!g.hole || holeFound(g))) { prev[g.to] = k; q.push(g.to) } }
  if (!(to in prev)) return null; const path = []; let k = to; while (k) { path.unshift(k); k = prev[k] } return path;
}
function apNext() {
  const A = GAME.wp; if (!A) return null;
  if (A.sys !== CUR.id) { const path = sysPath(CUR.id, A.sys); if (!path) return null; const g = CUR.gates.find(x => x.gt.to === path[1]); return { pos: g.gt.pos, gate: g, label: g.gt.name } }
  const dest = A.pos, direct = PLAYER.pos.distanceTo(dest);
  if (direct > 4500) {
    let best = null, bc = direct;
    for (const L of CUR.lanes) for (const dir of [1, -1]) {
      const en = dir > 0 ? L.rings[0] : L.rings[L.rings.length - 1], ex = dir > 0 ? L.rings[L.rings.length - 1] : L.rings[0];
      const c = PLAYER.pos.distanceTo(en) + ex.distanceTo(dest) * 1 + L.len * .08;
      if (c < bc - 2500) { bc = c; best = { L, dir, en } }
    }
    if (best) { const ld = _v2.copy(best.L.dir).multiplyScalar(best.dir); const pre = best.en.clone().addScaledVector(ld, -260); const dPre = PLAYER.pos.distanceTo(pre); return { pos: dPre > 120 && PLAYER.pos.distanceTo(best.en) > 200 ? pre : best.en.clone().addScaledVector(ld, 100), lane: best, label: best.L.ln.name } }
  }
  return { pos: dest, label: A.label };
}

// ================= banners, feed, objective =================
let msgT = 0;
function banner(t, s) { const m = $('msg'); m.innerHTML = `${t}${s ? `<small>${s}</small>` : ''}`; m.classList.add('on'); msgT = 1.9 }
function feed(html) { const f = $('feed'), d = document.createElement('div'); d.innerHTML = html; f.prepend(d); while (f.children.length > 5) f.lastChild.remove(); setTimeout(() => d.remove(), 4200) }
function setObj() {
  const t = $('objT'), s = $('objS'), B = GAME.battle;
  if (GAME.mode === 'battle' || (B && !B.quiet && CUR && CUR.id === 'front')) {
    if (B.won) { t.textContent = 'Victory'; s.textContent = 'The Tyrant is destroyed' }
    else if (B.phase === 0) { const n = B.foe.parts.filter(p => p.kind === 'shield' && p.alive).length; t.textContent = 'Fleet Assault'; s.textContent = `Destroy the shield generators (${n} left)` }
    else { t.textContent = 'Fleet Assault'; s.textContent = 'Destroy the reactor at the stern' }
    return;
  }
  const m = SAVE.mission;
  if (GAME.tut === 1) { t.textContent = 'Station Under Attack'; s.textContent = 'Shoot down the pirate raiders'; return }
  if (GAME.tut === 2) { t.textContent = 'Head Inside'; s.textContent = 'Fly to Haven Station and dock'; return }
  if (m) { const ms = mineSys(m); t.textContent = m.title; s.textContent = ms !== CUR.id ? `Travel to the ${SYS[ms].name} system` : m.kind === 'patrol' ? `Nav point ${M.min(3, (m.step || 0) + 1)} of 3` : m.kind === 'assault' ? 'Destroy the Tyrant' : m.kind === 'escort' ? (m.spawned ? 'Protect the convoy' : 'Meet the convoy') : m.kind === 'defend' ? (m.spawned ? `Hold out: wave ${m.wave || 1} of ${m.waves}` : 'Get to the station') : m.kind === 'ace' ? `Hunt down ${m.name}` : m.kind === 'deliver' ? 'Dock to deliver the package' : m.kind === 'mine' ? ((SAVE.cargo[m.k] || 0) >= m.q ? 'Dock to deliver the ore' : `Mine ${COM[m.k].n}: ${SAVE.cargo[m.k] || 0} of ${m.q}`) : 'Destroy the targets'; return }
  t.textContent = SYS[CUR.id].name + ' System'; s.textContent = 'Free flight. Open the map to set a course.';
}
// nav beacon: a glowing ring and light pillar at the current waypoint
const beacon = new THREE.Group();
{ const ring = new THREE.Mesh(new THREE.TorusGeometry(60, 2.4, 8, 64), new THREE.MeshBasicMaterial({ color: new THREE.Color(0xffbf3c).multiplyScalar(1.15), toneMapped: false, transparent: true, opacity: .75 })); beacon.add(ring);
  const ring2 = new THREE.Mesh(new THREE.TorusGeometry(44, 1.2, 6, 48), ring.material); beacon.add(ring2);
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(3, 3, 900, 8, 1, true), new THREE.MeshBasicMaterial({ color: new THREE.Color(0xffbf3c).multiplyScalar(1.4), transparent: true, opacity: .22, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false })); beacon.add(beam);
  beacon.userData = { ring, ring2, beam }; beacon.visible = false; scene.add(beacon) }
function updWaypoint(dt) {
  const m = SAVE.mission;
  if (m && GAME.mode === 'camp' && (!GAME.wp || GAME.wp.kind === 'mis')) { const p = missionPos(m); if (!GAME.wp) GAME.wp = { sys: mineSys(m), pos: p, label: m.title, kind: 'mis' }; else { GAME.wp.pos.copy(p); GAME.wp.sys = mineSys(m); GAME.wp.label = m.kind === 'patrol' ? `Nav Point ${M.min(3, (m.step || 0) + 1)}` : m.title } }
  const w = GAME.wp, P = PLAYER;
  beacon.visible = !!(w && CUR && w.sys === CUR.id && P && P.alive && !GAME.jump && w.kind !== 'st' && w.kind !== 'gate' && w.kind !== 'lane');
  if (beacon.visible) {
    beacon.position.copy(w.pos); beacon.lookAt(P.pos);
    const t = performance.now() / 1000, u = beacon.userData; u.ring.rotation.z = t * .6; u.ring2.rotation.z = -t * .9; u.beam.rotation.x = 0; u.beam.quaternion.copy(beacon.quaternion).invert();
    const d = w.pos.distanceTo(P.pos); beacon.scale.setScalar(clamp(d / 3000, .6, 5));
  }
  if (w && P && P.alive && CUR && w.sys === CUR.id && w.kind !== 'mis' && !GAME.ap && w.pos.distanceTo(P.pos) < 380) { banner('Waypoint Reached', w.label); sfx('click', .5); GAME.wp = null }
}
function setWaypointToMission() { const m = SAVE.mission; if (!m) return; GAME.wp = { sys: mineSys(m), pos: missionPos(m), label: m.title, kind: 'mis' } }
