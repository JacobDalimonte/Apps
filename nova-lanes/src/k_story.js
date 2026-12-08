
// ================= pilot rank (everything you do earns XP) =================
const RANKS = ['Cadet', 'Ensign', 'Pilot', 'Flight Officer', 'Lieutenant', 'Wing Leader', 'Captain', 'Squadron Leader', 'Commander', 'Ace', 'Ace II', 'Ace III', 'Veteran', 'Veteran II', 'Veteran III', 'Elite', 'Elite II', 'Elite III', 'Hero', 'Legend'];
const xpFor = r => r <= 1 ? 0 : M.round(300 * (r - 1) ** 1.6);
if (SAVE.xp === undefined) SAVE.xp = 0; if (SAVE.story === undefined) SAVE.story = 0;
const rankOf = () => { let r = 1; while (r < 20 && SAVE.xp >= xpFor(r + 1)) r++; return r };
const SHIP_RANK = { striker: 1, bob: 2, dispatcher: 3, challenger: 4, spitfire: 5, executioner: 6, omen: 7, pancake: 8, zenith: 10, insurgent: 12 };
function gainXP(n) {
  if (GAME.mode !== 'camp' || !n) return; const r0 = rankOf(); SAVE.xp += M.round(n); const r1 = rankOf();
  if (r1 > r0) { setTimeout(() => { banner(`Rank Up: ${RANKS[r1 - 1]}`, `Rank ${r1}${Object.entries(SHIP_RANK).filter(([, v]) => v === r1).map(([k]) => ` · ${SHIPS[k].name} unlocked`).join('')}`); sfx('alert', .7); say('upgrade', true) }, 600) }
  rankHud();
}
function rankHud() { const el = $('shipNm'); if (el && PLAYER) el.textContent = `${SHIPS[SAVE.ship].name} · R${rankOf()}` }

// ================= story: The Ash Accord =================
const STORY = [
  { t: 'Cold Trail', rank: 1, brief: 'Haven Command: the raid on the station was no accident. Those pirates came out of the Kessler Belt. Sweep three nav points there and see what\'s hiding in the rocks.', m: { kind: 'patrol', sys: 'haven', pts: [{ x: 8800, y: 0, z: 8200 }, { x: 11200, y: 150, z: 9800 }, { x: 10200, y: -100, z: 11600 }], n: 3, fac: 'pir', reward: 3000 } },
  { t: 'Convoy Duty', rank: 2, brief: 'A medical convoy is leaving Haven Station for the belt colonies. The same pirates have been hitting every shipment. Fly escort and keep at least one freighter alive.', m: { kind: 'escort', sys: 'haven', from: { x: 300, y: 0, z: 700 }, to: { x: 5200, y: 0, z: 7400 }, reward: 4500 } },
  { t: 'Red Fang', rank: 3, brief: 'The raids lead back to one pilot: Vex Marrow of the Red Fang, hiding in Cinder\'s Ember Field. She flies a tuned interceptor and never fights alone. Bring her down.', m: { kind: 'ace', sys: 'cinder', pos: { x: 6500, y: 0, z: 2500 }, name: 'Vex Marrow', fac: 'pir', reward: 7000 } },
  { t: 'Freeport Run', rank: 4, brief: 'Vex was carrying a Dominion data core. Our analysts can\'t crack it, but the brokers at Freeport Cinder can. Carry it there, and don\'t get shot on the way.', m: { kind: 'deliver', to: 'freeport', reward: 5000 } },
  { t: 'Hold The Line', rank: 5, brief: 'The core was a Dominion supply list. Every pirate gang in the sector is on their payroll, and now they know we know. They\'re coming for Freeport. Hold the station through three waves.', m: { kind: 'defend', sys: 'cinder', pos: { x: 2500, y: 0, z: -2080 }, waves: 3, reward: 9000 } },
  { t: 'Ghosts In The Veil', rank: 6, brief: 'Dominion scouts are mapping the Veil for an invasion route. They\'re cloaked in the Shroud Rocks. Find them and make sure no report gets home.', m: { kind: 'bounty', sys: 'veil', pos: { x: -7500, y: -200, z: 2500 }, n: 4, fac: 'dom', reward: 10000 } },
  { t: 'The Tyrant', rank: 7, brief: 'This is it. The Dominion warship Tyrant is the hub of the whole operation. The Resolute is moving in. Take down its shields, hit the reactor, end this.', m: { kind: 'assault', sys: 'front', reward: 25000 } },
];
function storyMission() {
  const i = SAVE.story; if (i >= STORY.length) return null; const c = STORY[i];
  return Object.assign({ id: 'story' + i, story: i, title: `Story ${i + 1}: ${c.t}`, desc: c.brief, risk: ['Low', 'Medium', 'High', 'Medium', 'High', 'High', 'Extreme'][i] }, JSON.parse(JSON.stringify(c.m)), { rank: c.rank });
}

// ================= more contract types =================
const ACE_NAMES = ['Dax "Grin" Holloway', 'Moira Slate', 'The Tinman', 'Kessler Jack', 'Nyx Varga', 'Old Bruno', 'Sable Six', 'Rook Delacroix'];
function extraMissions(stId, r) {
  const sys = stationSys(stId), out = [], rk = rankOf();
  const st = SYS[sys].stations.find(s => s.id === stId), dock = st.pos.clone().add(V3(0, 0, 420));
  // escort: a convoy leaves this station for a lane end
  const L = CUR.lanes[0];
  if (L) out.push({ id: 'esc' + SAVE.done, kind: 'escort', sys, from: { x: dock.x + 200, y: dock.y, z: dock.z + 300 }, to: (() => { const p = L.ln.a.clone().lerp(L.ln.b, .45); return { x: p.x, y: p.y, z: p.z } })(), reward: 3500 + rk * 300, risk: 'Medium', title: 'Escort: Supply Convoy', desc: `Two freighters are leaving ${st.name}. Pirates are waiting along the route. Keep at least one alive.` });
  // defend this station
  out.push({ id: 'def' + SAVE.done, kind: 'defend', sys, pos: { x: dock.x, y: dock.y, z: dock.z + 200 }, waves: 2 + (rk > 4 ? 1 : 0), fac: SYS[sys].hostile > .6 ? 'dom' : 'pir', reward: 4000 + rk * 400, risk: 'High', title: `Defend ${st.name}`, desc: `Raiders are inbound to ${st.name}. Hold them off wave after wave. Station turrets will help.` });
  // ace bounty
  if (rk >= 3) { const f = SYS[sys].fields[0] || null, p = f ? f.pos.clone().add(V3(f.r * .4, 0, -f.r * .3)) : V3(6000, 0, -6000); out.push({ id: 'ace' + SAVE.done, kind: 'ace', sys, pos: { x: p.x, y: p.y, z: p.z }, name: ACE_NAMES[(SAVE.done + stId.length) % ACE_NAMES.length], fac: rk > 6 ? 'dom' : 'pir', reward: 6000 + rk * 600, risk: 'Extreme', title: 'Ace Bounty', desc: `A named ace has been picking off traders${f ? ' near the ' + f.name : ''}. Tougher than a whole squadron, and never alone.` }) }
  // raid: hit a pirate base in this or a neighbouring system
  if (rk >= 2) { const near = [sys, ...SYS[sys].gates.filter(g => !g.hole).map(g => g.to)]; for (const k of near) for (const b of SYS[k].bases || []) if (!baseDead(b.id) && !out.some(o => o.kind === 'raid')) out.push({ id: 'raid' + b.id + SAVE.done, kind: 'raid', sys: k, base: b.id, pos: { x: b.pos.x, y: b.pos.y, z: b.pos.z }, reward: b.big ? 12000 : 6000, risk: b.big ? 'Extreme' : 'High', rank: b.big ? 6 : 2, title: `Raid: ${b.name}`, desc: `Knock out the shield generators of ${b.name} in ${SYS[k].name}, then destroy the core. Bring torpedoes if you have them.` }) }
  // courier: carry a sealed package to another station
  const others = []; for (const k in SYS) for (const s of SYS[k].stations) if (s.id !== stId) others.push(s);
  const to = others[(SAVE.done + 1) % others.length];
  if (to) out.push({ id: 'del' + SAVE.done, kind: 'deliver', to: to.id, reward: 2200 + (stationSys(to.id) !== sys ? 1800 : 0), risk: 'Low', title: `Courier: ${to.name}`, desc: `Carry a sealed package to ${to.name}. No questions asked. Pirates may come asking.` });
  // mining contract
  const want = { haven_st: 'nio', freeport: 'gold', veil_obs: 'crys' }[stId] || 'iron', q = 6 + rk;
  out.push({ id: 'min' + SAVE.done, kind: 'mine', st: stId, k: want, q, reward: M.round(COM[want].p * q * 1.6), risk: 'Low', title: `Mining Contract: ${COM[want].n}`, desc: `Bring ${q} ${COM[want].n} to ${st.name}. Shoot glowing ore-rich asteroids to find it. Pays well above market.` });
  return out;
}

// ----- running the new kinds -----
function mpos(m) {
  if (m.kind === 'escort') { const cv = SHIPS_LIVE.filter(s => s.tag === 'convoy'); if (cv.length) return cv[0].pos.clone(); return V3(m.from.x, m.from.y, m.from.z) }
  if (m.kind === 'deliver') { const s = stationSys(m.to), st = SYS[s].stations.find(x => x.id === m.to); return st.pos.clone().add(V3(0, 0, 420)) }
  if (m.kind === 'mine') { const have = SAVE.cargo[m.k] || 0; if (have >= m.q) { const st = SYS[stationSys(m.st)].stations.find(x => x.id === m.st); return st.pos.clone().add(V3(0, 0, 420)) } const f = mineField(m.k); return f ? f.f.pos.clone() : V3() }
  return null;
}
function mineSys(m) { if (m.kind === 'deliver') return stationSys(m.to); if (m.kind === 'mine') { if ((SAVE.cargo[m.k] || 0) >= m.q) return stationSys(m.st); const f = mineField(m.k); return f ? f.sys : stationSys(m.st) } return m.sys }
function mineField(k) { for (const s in SYS) for (const f of SYS[s].fields) if ((ORE[f.name] || []).includes(k)) return { sys: s, f }; return null }
function failMission(why) { const m = SAVE.mission; if (!m) return; SAVE.mission = null; save(); banner('Mission Failed', why); say('death', true); setObj(); for (const s of [...SHIPS_LIVE]) if (s.tag === 'convoy') { s.tag = null } }
function updMission2(dt) {
  const m = SAVE.mission, P = PLAYER; if (!m || !P || !P.alive) return;
  if (m.kind === 'deliver' || m.kind === 'mine') return; // finished on docking
  if (m.sys !== CUR.id) return;
  if (m.kind === 'escort') {
    const from = V3(m.from.x, m.from.y, m.from.z), to = V3(m.to.x, m.to.y, m.to.z);
    if (!m.spawned && P.pos.distanceTo(from) < 1400) {
      m.spawned = true; m.wave = 0; banner('Convoy Launching', 'Stay close to the freighters');
      for (let i = 0; i < 2; i++) { const s = spawnShip({ type: 'pancake', tex: 'pancake_orange', fac: 'trd', team: 0, pos: from.clone().add(V3(i * 60 - 30, 0, i * 40)), look: to, skill: .3, name: 'Convoy Freighter', mul: 2.2 }); s.tag = 'convoy'; s.noFight = true; s.wp = to.clone(); s.cap = 85; s.home = null }
      return;
    }
    if (!m.spawned) return;
    const cv = SHIPS_LIVE.filter(s => s.tag === 'convoy');
    if (!cv.length) { failMission('The convoy was destroyed'); return }
    for (const s of cv) { s.wp = to; s.tgt = null }
    const prog = 1 - cv[0].pos.distanceTo(to) / from.distanceTo(to);
    if ((m.wave === 0 && prog > .2) || (m.wave === 1 && prog > .6)) { m.wave++; const ahead = cv[0].pos.clone().add(_v1.copy(to).sub(cv[0].pos).normalize().multiplyScalar(1500)); const pk = spawnPack(ahead, 2 + m.wave, 'pir', 'mis'); for (const s of pk) s.tgt = pick(cv); say('ambush', true); banner('Pirates On The Convoy', `Wave ${m.wave} of 2`) }
    if (cv.some(s => s.pos.distanceTo(to) < 350)) { for (const s of cv) { s.tag = null; s.cap = 70; s.wp = to.clone().add(V3(0, 0, 4000)) } completeMission() }
  }
  if (m.kind === 'defend') {
    const p = V3(m.pos.x, m.pos.y, m.pos.z);
    if (!m.spawned && P.pos.distanceTo(p) < 2200) { m.spawned = true; m.wave = 0; m.gap = 2 }
    if (!m.spawned) return;
    const left = SHIPS_LIVE.some(s => s.tag === 'mis');
    if (!left) {
      m.gap -= dt;
      if (m.gap <= 0) {
        if (m.wave >= m.waves) { completeMission(); return }
        m.wave++; m.gap = 4; const a = rnd(0, TAU); const c = p.clone().add(V3(M.cos(a) * 2200, rnd(-200, 200), M.sin(a) * 2200));
        const pk = spawnPack(c, 2 + m.wave + (SAVE.set.diff > 1 ? 1 : 0), m.wave === m.waves && m.fac !== 'pir' ? 'dom' : (m.fac || 'pir'), 'mis'); for (const s of pk) { s.home = p.clone(); s.wp = p.clone() }
        banner(`Wave ${m.wave} of ${m.waves}`, 'Raiders inbound'); say(m.wave === 1 ? 'hostile' : 'combat', true); setObj();
      }
    }
  }
  if (m.kind === 'ace') {
    const p = V3(m.pos.x, m.pos.y, m.pos.z);
    if (!m.spawned && P.pos.distanceTo(p) < 2800) {
      m.spawned = true; const fac = m.fac || 'pir'; setTimeout(() => say('ace', true), 1200);
      const ace = spawnShip({ type: fac === 'dom' ? 'insurgent' : 'zenith', tex: fac === 'dom' ? 'insurgent_red' : 'zenith_red', fac, pos: p.clone(), look: P.pos, skill: 1, mul: 2.6 * [.8, 1, 1.15][SAVE.set.diff], name: m.name, bounty: 0 });
      ace.tag = 'ace'; ace.misN = 8; ace.state = 'attack'; ace.tgt = P; ace.isAce = true;
      spawnPack(p.clone().add(V3(200, 0, 0)), 2, fac, 'mis', .7);
      banner(m.name, 'Ace pilot engaged'); say('hostile', true);
    }
    if (m.spawned && !SHIPS_LIVE.some(s => s.tag === 'ace')) { if (!m.aceDown) { m.aceDown = true; banner(`${m.name} Down`, 'Bounty claimed'); gainXP(300) } if (!SHIPS_LIVE.some(s => s.tag === 'mis')) completeMission() }
  }
}
// docking completes courier and mining jobs
function dockMission(stId) {
  const m = SAVE.mission; if (!m) return;
  if (m.kind === 'deliver' && m.to === stId) { setTimeout(() => completeMission(), 900) }
  if (m.kind === 'mine' && m.st === stId && (SAVE.cargo[m.k] || 0) >= m.q) { SAVE.cargo[m.k] -= m.q; if (!SAVE.cargo[m.k]) delete SAVE.cargo[m.k]; setTimeout(() => completeMission(), 900) }
}
