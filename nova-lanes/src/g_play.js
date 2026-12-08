
// ================= player control =================
let apHold = 0, fireCd = 0, evadeSide = 1;
function updPlayer(dt) {
  const P = PLAYER; if (!P || !P.alive) return;
  P.hitT = M.max(0, P.hitT - dt);
  // shields recharge after a pause
  P.shT -= dt; if (P.shT <= 0 && P.sh < P.shMax) P.sh = M.min(P.shMax, P.sh + P.shMax * .13 * DIFF().regen * dt);
  // missiles recharge (Battlefront-style cooldown)
  if (P.misN < P.misMax) { P.misRe += dt; if (P.misRe > 7) { P.misRe = 0; P.misN++ } } else P.misRe = 0;
  P.evadeT -= dt; P.evadeCd -= dt;
  if (GAME.lane) { updLane(dt); return }
  if (GAME.jump) return;
  if (GAME.dock) { updDock(dt); return }
  gatherInput(dt);
  const manual = M.abs(IN.pitch) + M.abs(IN.yaw) + M.abs(IN.roll) > .3;
  straightT = M.abs(IN.pitch) + M.abs(IN.yaw) < .15 && !IN.fire ? straightT + dt : 0; if (GAME.launchT > 0) GAME.launchT -= dt;
  // throttle
  if (IN.thrUp) P.thr = M.min(1, P.thr + dt * .8); if (IN.thrDn) P.thr = M.max(.15, P.thr - dt * .8);
  let thr = IN.slow ? .1 : P.thr;
  // autopilot
  let pitch = IN.pitch, yaw = IN.yaw;
  if (window.__bot && GAME.tgt) { steer(PLAYER, leadPoint(GAME.tgt), ST); pitch = ST.pitch; yaw = ST.yaw; IN.fire = ST.dot > .97 && ST.dist < 1500; if (ST.dist < 150) { pitch = 1 } }
  if (GAME.ap) {
    if (manual) { apHold += dt; if (apHold > .35) { GAME.ap = null; banner('Autopilot Off', ''); P.cruise = 0 } } else apHold = 0;
    if (GAME.ap) {
      const n = apNext();
      if (!n) GAME.ap = null; else {
        steer(P, n.pos, ST); pitch = ST.pitch; yaw = ST.yaw; thr = 1;
        GAME.apLabel = n.label;
        if (!n.gate && !n.lane && n.pos.distanceTo(P.pos) < (GAME.wp.kind === 'st' ? 500 : 350)) { GAME.ap = null; P.cruise = 0; banner('Arrived', GAME.wp.label); if (GAME.wp.kind === 'st') { const s = nearStation(); s && (GAME.ctxHint = 1) } }
        else if (ST.dist > 2500 && ST.dot > .9 && !P.cruise && !hostileNear(1500)) startCruise();
        if (n.lane && ST.dist < 600) P.cruise = 0;
      }
    }
  }
  // cruise engine (Freelancer): charges, then 450+ m/s until you fight
  if (PRESS.has('cruise')) { if (P.cruise) { P.cruise = 0; banner('Cruise Off', '') } else startCruise() }
  if (P.cruise === 1) { P.cruiseCh += dt; if (P.cruiseCh > 1.4) { P.cruise = 2; say('cruise'); P.cruiseSpd = 480 + SAVE.upg.eng * 25; sfx('whoosh', .55, .8) } }
  if (P.cruise && (IN.fire || P.hitT > 0 || IN.boost)) { P.cruise = 0; if (P.hitT > 0) banner('Cruise Disrupted', '') }
  P.cruiseSpdUse = P.cruise === 2;
  // aim help: when the target's lead point is near the crosshair, the nose drifts onto it and slows a little (sticky aim)
  if (SAVE.set.aim && GAME.tgt && !GAME.ap && !window.__bot && !GAME.tgt.isRock && P.cruise !== 2) {
    const lp = leadPoint(GAME.tgt); _v1.copy(lp).sub(P.pos); const d = _v1.length();
    if (d < 1700) {
      _v1.divideScalar(d); const ang = M.acos(M.min(1, fwdOf(P, _v4).dot(_v1)));
      if (ang < .2) {
        _v2.copy(_v1).applyQuaternion(_q1.copy(P.q).invert());
        const k = (DEV === 'mouse' ? .55 : 1) * (1 - ang / .2) * 2.2, sticky = 1 - .25 * (1 - ang / .2);
        pitch = clamp(pitch * sticky + _v2.y * k * 3, -1, 1); yaw = clamp(yaw * sticky - _v2.x * k * 3, -1, 1);
      }
    }
  }
  // flight assist (subtle): eases off the throttle when something is about to fill the windscreen,
  // nudges the nose around an obstacle you're about to clip, and stops you overshooting a close target
  P.assistT = 0;
  if (SAVE.set.assist !== 0 && !GAME.ap && !GAME.lane && P.cruise !== 2 && !IN.boost) {
    const fw = fwdOf(P, _v4), look = P.spd * 1.3 + 60; let danger = 0, from = null;
    for (const o of OBST) {
      if (!o.r || o.ring || o.gate) continue; _v1.copy(o.pos).sub(P.pos); const along = _v1.dot(fw); if (along < 0 || along > look + o.r) continue;
      const side = _v1.addScaledVector(fw, -along).length(), clear = o.r + P.r + 18;
      if (side < clear) { const dgr = (1 - M.max(0, along - o.r) / look) * (1 - side / clear * .5); if (dgr > danger) { danger = dgr; from = o } }
    }
    if (danger > 0) {
      thr = M.min(thr, 1 - .7 * danger); P.assistT = danger;
      if (M.abs(pitch) + M.abs(yaw) < .6) { // only steer when you aren't already steering hard
        _v2.copy(P.pos).sub(from.pos); _v2.addScaledVector(fw, -_v2.dot(fw)); if (_v2.lengthSq() < 1) _v2.set(0, 1, 0);
        _v2.normalize().applyQuaternion(_q1.copy(P.q).invert());
        pitch = clamp(pitch - _v2.y * .55 * danger, -1, 1); yaw = clamp(yaw + _v2.x * .55 * danger, -1, 1);
      }
    }
    const tg = GAME.tgt;
    if (tg && tg.alive !== false && !tg.isRock && tg.pos) {
      _v1.copy(tg.pos).sub(P.pos); const d = _v1.length(), ahead = _v1.dot(fw) / (d || 1);
      if (d < 260 && ahead > .6) { const tv = tg.spd || (tg.vel ? tg.vel.length() : 0), top = P.def.spd * PACE.spd; thr = M.min(thr, clamp(tv / top + .12 + (d - 120) / 400, .25, 1)); P.assistT = M.max(P.assistT, .3) }
    }
  }
  const saved = P.cruise; if (P.cruise !== 2) P.cruise = 0;
  fly(P, pitch, yaw, IN.roll, thr, IN.boost && !P.cruiseSpdUse, dt);
  P.cruise = saved;
  if (IN.boost && P.boosting && !P.wasBoost) sfx('boost', .5); P.wasBoost = P.boosting;
  // targeting
  if (PRESS.has('tgt')) cycleTarget();
  if (GAME.tgt && (GAME.tgt.alive === false || (GAME.tgt.pos || GAME.tgt.wpos).distanceTo(P.pos) > 5000)) GAME.tgt = null;
  if (!GAME.tgt || (GAME.tgtAuto && !GAME.tgt.isRock)) autoTarget();
  // tap to target
  if (tapAt) { let best = null, bd = 70; for (const t of targetables(true)) { const [x, y, on] = proj(t.pos || t.wpos); if (!on) continue; const d = M.hypot(x - tapAt[0], y - tapAt[1]); if (d < bd) { bd = d; best = t } } if (best) { GAME.tgt = best; GAME.tgtAuto = false; sfx('click', .45) } tapAt = null }
  // auto fire: guns open up whenever the target sits in your sights
  P.autoF = false;
  if (SAVE.set.auto && GAME.tgt && !IN.fire) { const lp = leadPoint(GAME.tgt); _v1.copy(lp).sub(P.pos); const d = _v1.length(); if (d < 1450 && fwdOf(P, _v4).dot(_v1.divideScalar(d)) > M.cos(.11)) { IN.fire = true; P.autoF = true } }
  // auto-fire also chews through asteroids sitting in the crosshair (never while cruising, in a lane or on autopilot)
  if (SAVE.set.auto && !IN.fire && !P.cruise && !GAME.lane && !GAME.ap && (CUR.fields.length || CHUNKS.length) && rockInSights(P, 900)) { IN.fire = true; P.autoF = true }
  // guns
  fireCd -= dt;
  if (IN.fire && fireCd <= 0 && !GAME.dock) {
    fireCd = P.def.rof * gunW().rof; let aim = null;
    const t = GAME.tgt;
    if (t && SAVE.set.aim) { const lp = leadPoint(t); const fw = fwdOf(P, _v4); _v1.copy(lp).sub(P.pos); const d = _v1.length(); _v1.divideScalar(d); if (fw.dot(_v1) > M.cos(.2) && d < 1800) aim = lp }
    shoot(P, aim);
  }
  // missiles: lock on by keeping the target near the crosshair
  const t = GAME.tgt; let lockable = false;
  if (t && P.misN > 0) { const tp = t.pos || t.wpos; _v1.copy(tp).sub(P.pos); const d = _v1.length(); if (d < 2100 && fwdOf(P, _v4).dot(_v1.divideScalar(d)) > M.cos(.36)) lockable = true }
  if (lockable) { const was = P.lockT; P.lockT = M.min(1.5, P.lockT + dt * 2.4); P.lockGr = .6; if (was < 1 && P.lockT >= 1) { say('lock'); sfx('click', .5) } } else if ((P.lockGr = (P.lockGr || 0) - dt) <= 0 || !t) P.lockT = 0;
  if (PRESS.has('mis')) {
    if (P.misN > 0) { P.misN--; fireMissile(P, P.lockT >= 1 ? t : null); P.lockT = 0 } else sfx('click', .4);
  }
  if (PRESS.has('evade') && P.evadeCd <= 0) { P.evadeT = 1; P.evadeCd = 7; P.evadeDir = evadeSide = -evadeSide; P.boost = M.min(1, P.boost + .2); sfx('whoosh', .6, 1.3); for (const k of MISSILES) if (k.tgt === P) k.lost = true }
  if (PRESS.has('rep')) useRepair();
  if (PRESS.has('hero')) heroCall();
  if (PRESS.has('view')) toggleView();
  // context: dock / exit lane
  const st = nearStation();
  GAME.ctx = st && !GAME.dock && !hostileNear(1500) ? 'dock' : null;
  if (PRESS.has('ctx') && GAME.ctx === 'dock') startDock(st);
  laneCheck(); gateCheck();
  // collisions with stations and rocks
  for (const o of OBST) {
    const rr = o.r + P.r; if (M.abs(o.pos.x - P.pos.x) > rr + 300 || M.abs(o.pos.z - P.pos.z) > rr + 300) continue;
    if (o.ring) { // the station ring is a torus: collide with the tube
      _v1.copy(P.pos).sub(o.pos); const flat = M.hypot(_v1.x, _v1.z); if (flat < 1) continue; _v2.set(_v1.x / flat * 300, 0, _v1.z / flat * 300).add(o.pos);
      const d = P.pos.distanceTo(_v2); if (d < 26 + P.r) bump(P, _v2, 26 + P.r, d); continue;
    }
    if (o.gate || (o.rock && o.rock.gone)) continue;
    const d = P.pos.distanceTo(o.pos); if (d < rr) bump(P, o.pos, rr, d);
  }
  capCollide(P);
}
function bump(P, c, rr, d) {
  _v1.copy(P.pos).sub(c).divideScalar(d || 1); P.pos.copy(c).addScaledVector(_v1, rr);
  const vn = P.vel.dot(_v1); if (vn < 0) { P.vel.addScaledVector(_v1, -vn * 1.7); P.spd *= .5; if (-vn > 30) { damageShip(P, M.min(50, -vn * .3), null, P.pos); sfx('crash', .5, 1.2, null, .5); addTrauma(.4) } }
  P.cruise = 0;
}
function startCruise() { const P = PLAYER; if (hostileNear(1200)) { banner('Cruise Blocked', 'Hostiles nearby'); return } P.cruise = 1; P.cruiseCh = 0; sfx('cruiseon', .6) }
function hostileNear(r) { for (const s of SHIPS_LIVE) if (s.team === 1 && s.pos.distanceTo(PLAYER.pos) < r) return true; return false }
function useRepair() {
  const P = PLAYER;
  if (SAVE.nano > 0 && P.hp < P.hpMax * .85) { SAVE.nano--; P.hp = M.min(P.hpMax, P.hp + P.hpMax * .5); say('repair'); banner('Nanobots', 'Hull repaired'); save() }
  else if (SAVE.bat > 0 && P.sh < P.shMax * .7) { SAVE.bat--; P.sh = P.shMax; sfx('shield', .7, .7); banner('Shield Battery', 'Shields restored'); save() }
  else sfx('click', .4);
}
function rockInSights(P, range) {
  const fw = fwdOf(P, _v4);
  for (const o of OBST) {
    const rk = o.rock; if (!rk || rk.gone) continue;
    _v1.copy(o.pos).sub(P.pos); const along = _v1.dot(fw); if (along < 0 || along > range + rk.s) continue;
    const off2 = _v1.lengthSq() - along * along, rr = rk.s * .8 + 4; if (off2 < rr * rr) return true;
  }
  return false;
}
function leadPoint(t) {
  const tp = t.pos || t.wpos, tv = t.vel || _v3.set(0, 0, 0), d = tp.distanceTo(PLAYER.pos), tof = d / (BOLT_V + PLAYER.spd);
  return _v2.copy(tp).addScaledVector(tv, tof).clone();
}
function targetables(rocks) {
  const out = SHIPS_LIVE.filter(s => s.team === 1 && s.alive);
  if (rocks && CUR) for (const F of CUR.fields) { for (const rk of F.rocks) if ((rk.rich || rk.vol) && !rk.gone && rk.p.distanceToSquared(PLAYER.pos) < 1600 * 1600) out.push(rk); }
  if (rocks) for (const rk of CHUNKS) if (!rk.gone && rk.p.distanceToSquared(PLAYER.pos) < 1200 * 1200) out.push(rk);
  baseTargets(out);
  for (const c of CAPS) if (c.team === 1 && c.alive && !c.dying) for (const p of c.parts) if (p.alive && !(p.kind === 'reactor' && capShieldsUp(c))) { capWorld(c, p.off, p.wpos); out.push(p) }
  return out;
}
function cycleTarget() {
  const fw = fwdOf(PLAYER, _v4).clone(), list = targetables(true).map(t => { const tp = t.pos || t.wpos; _v1.copy(tp).sub(PLAYER.pos); const d = _v1.length(); return { t, a: M.acos(clamp(fw.dot(_v1.divideScalar(d)), -1, 1)) + d / 8000 } }).sort((a, b) => a.a - b.a);
  if (!list.length) { GAME.tgt = null; return }
  const i = list.findIndex(o => o.t === GAME.tgt); GAME.tgt = list[(i + 1) % list.length].t; GAME.tgtAuto = false; sfx('click', .45);
}
function autoTarget() {
  const fw = fwdOf(PLAYER, _v4); let best = null, ba = .45;
  for (const t of targetables()) { const tp = t.pos || t.wpos; _v1.copy(tp).sub(PLAYER.pos); const d = _v1.length(); if (d > 2400) continue; const a = M.acos(clamp(fw.dot(_v1.divideScalar(d)), -1, 1)) + d / 12000; if (a < ba) { ba = a; best = t } }
  if (best && best !== GAME.tgt) { GAME.tgt = best; GAME.tgtAuto = true }
}

// ================= camera =================
function updCam(dt) {
  const P = PLAYER; if (!P) return;
  const lane = !!GAME.lane, sp = P.vel.length();
  const back = P.l * 1.25 + 6 + (lane ? 12 : 0) + clamp(sp / 400, 0, 1) * 4, upO = P.h * .95 + 2.4;
  camQ.slerp(P.q, 1 - M.exp(-dt * (lane ? 2.5 : 3.8)));
  _v1.set(0, upO, -back).applyQuaternion(camQ).add(P.pos);
  // critically damped spring
  const k = 28, dmp = 2 * M.sqrt(k);
  _v2.copy(_v1).sub(camPos).multiplyScalar(k * dt); camVel.add(_v2).multiplyScalar(M.max(0, 1 - dmp * dt));
  camPos.addScaledVector(camVel, dt); camPos.addScaledVector(P.vel, dt);
  // never let the camera lag too far behind at lane speeds
  if (lane || GAME.jump || camPos.distanceTo(_v1) > back * 1.6) { camPos.copy(_v1); camVel.set(0, 0, 0) }
  cam.position.copy(camPos);
  _v3.set(0, upO * .55, 30).applyQuaternion(camQ).add(P.pos);
  cam.up.copy(UP).applyQuaternion(camQ); cam.lookAt(_v3);
  const fovT = 68 + (P.boosting ? 9 : 0) + (lane ? 18 : 0) + (P.cruise === 2 ? 8 : 0) + (GAME.jump ? M.min(30, GAME.jump.t * 20) : 0);
  camFov += (fovT - camFov) * (1 - M.exp(-dt * 2.2)); cam.fov = camFov; cam.updateProjectionMatrix();
  if (lane) addTrauma(dt * .2);
  shakeCam(dt);
}
// title / demo camera: follows an allied fighter in the battle
let demoT = 0, demoS = null;
function updDemoCam(dt) {
  demoT -= dt;
  if (!demoS || !demoS.alive || demoT <= 0) { const c = SHIPS_LIVE.filter(s => s.alive && s.team !== 2 && !s.player); demoS = pick(c) || null; demoT = rnd(7, 11); if (demoS) { camPos.copy(demoS.pos).add(V3(rnd(-60, 60), 25, rnd(-60, 60))); camQ.copy(demoS.q) } }
  if (!demoS) { cam.position.set(0, 400, -3800); cam.lookAt(0, 0, 0); return }
  camQ.slerp(demoS.q, 1 - M.exp(-dt * 2));
  _v1.set(18, demoS.h * 1.5 + 6, -(demoS.l * 2.6 + 18)).applyQuaternion(camQ).add(demoS.pos);
  camPos.lerp(_v1, 1 - M.exp(-dt * 3)); cam.position.copy(camPos);
  _v3.set(0, 0, 60).applyQuaternion(camQ).add(demoS.pos); cam.up.copy(UP).applyQuaternion(camQ); cam.lookAt(_v3);
  cam.fov = 62; cam.updateProjectionMatrix();
}

// ================= HUD =================
const elSh = $('shB').firstElementChild, elHp = $('hpB').firstElementChild, elBs = $('bsB').firstElementChild;
let hudT = 0;
function updHud(dt) {
  heroHud();
  const P = PLAYER; if (!P) return;
  hudT -= dt; msgT -= dt; if (msgT <= 0) $('msg').classList.remove('on');
  HUDS.misWarn = MISSILES.some(k => k.tgt === P && !k.lost) ? 1 : 0;
  $('lock').classList.toggle('hide', !HUDS.misWarn);
  elSh.style.transform = `scaleX(${P.sh / P.shMax})`; elHp.style.transform = `scaleX(${M.max(0, P.hp) / P.hpMax})`; elBs.style.transform = `scaleX(${P.boost})`;
  const lowHp = P.hp < P.hpMax * .3; $('hpB').classList.toggle('low', lowHp); $('hpB').parentNode.classList.toggle('low', lowHp);
  $('shV').textContent = M.round(100 * P.sh / P.shMax); $('hpV').textContent = M.max(0, M.round(100 * P.hp / P.hpMax));
  if (hudT <= 0) {
    hudT = .15;
    $('cash').textContent = fmt(SAVE.cash) + ' cr';
    $('kMis').textContent = P.misN; $('kCar').textContent = cargoUsed() + '/' + cargoCap(); $('kNano').textContent = SAVE.nano; $('kBat').textContent = SAVE.bat;
    $('bMisN').textContent = P.misN; $('bRepN').textContent = SAVE.nano + SAVE.bat;
    const sp = $('spd'); sp.innerHTML = `${M.round(P.vel.length())}<small>M/S${GAME.lane ? ' · LANE' : P.cruise === 2 ? ' · CRUISE' : P.cruise === 1 ? ' · CHARGING' : ''}</small>`; sp.classList.toggle('cruise', P.cruise > 0 || !!GAME.lane);
    $('bCruise').classList.toggle('on', P.cruise > 0); $('bEvade').classList.toggle('cd', P.evadeCd > 0); $('bMis').classList.toggle('cd', P.misN <= 0); $('bMis').classList.toggle('lock', P.lockT >= 1); $('afire').classList.toggle('on', !!P.autoF);
    const cb = $('ctxB'), h = $('hint');
    if (GAME.lane) { cb.textContent = 'Exit Lane'; cb.classList.remove('hide') } else if (GAME.ctx === 'dock') { cb.textContent = 'Dock'; cb.classList.remove('hide') } else cb.classList.add('hide');
    const [hint, pulse] = hintFor(P); h.innerHTML = hint; h.classList.toggle('hide', !hint || !!GAME.jump); h.classList.toggle('pulse', !!pulse);
  }
  HUDS.dmgFlash = M.max(0, HUDS.dmgFlash - dt * 2); HUDS.hitMark = M.max(0, HUDS.hitMark - dt); HUDS.shielded = M.max(0, HUDS.shielded - dt);
}
$('ctxB').addEventListener('click', () => PRESS.add('ctx'));
// button hints along the bottom, in the words of whatever you're holding
const GLY = {
  pad: { fire: 'RT', mis: 'RB', boost: 'LT', cruise: 'L3', evade: 'B', rep: 'X', tgt: 'LB', ctx: 'A', view: 'R3', map: 'Y' },
  mouse: { fire: 'Click', mis: 'Right Click', boost: 'Shift', cruise: 'Z', evade: 'X', rep: 'R', tgt: 'T', ctx: 'F', view: 'V', map: 'M' },
  keys: { fire: 'Space', mis: 'E', boost: 'Shift', cruise: 'Z', evade: 'X', rep: 'R', tgt: 'T', ctx: 'F', view: 'V', map: 'M' },
  touch: { fire: 'Auto', mis: 'Missile', boost: 'Boost', cruise: 'Cruise', evade: 'Evade', rep: 'Repair', tgt: 'Tap', ctx: 'Dock', view: 'Eye', map: 'Map' },
};
const chip = (a, t, am) => `<span class="hk${am ? ' am' : ''}"><b>${GLY[DEV][a]}</b>${t}</span>`;
let straightT = 0;
function hintFor(P) {
  if (GAME.jump) return ['', 0];
  if (GAME.lane) return [chip('ctx', 'Exit Lane'), 0];
  if (GAME.ctx === 'dock') return [DEV === 'touch' ? '' : chip('ctx', 'Dock', 1), 0];
  if (GAME.ap) return [`<span class="tx">Autopilot: ${GAME.apLabel || ''}</span>${P.cruise === 0 && !hostileNear(1500) ? chip('cruise', 'Cruise') : ''}<span class="tx">Steer to take over</span>`, 0];
  if (HUDS.shielded > 0) return ['<span class="tx">The reactor is shielded. Take out the shield generators first.</span>', 0];
  if (P.lockT >= 1 && P.misN > 0) return [chip('mis', 'Fire Missile', 1), 0];
  if (P.cruise === 1) return [`<span class="tx">Cruise engine charging…</span>${chip('cruise', 'Cancel')}`, 0];
  if (P.cruise === 2) return [`<span class="tx">Cruising</span>${chip('cruise', 'Stop')}`, 0];
  const hostile = hostileNear(2200) || (GAME.battle && !GAME.battle.won && !GAME.battle.quiet && P.pos.length() < 5500);
  if (!hostile) { const far = GAME.wp && GAME.wp.sys === CUR.id && GAME.wp.pos.distanceTo(P.pos) > 2500; if (far || straightT > 5) return [chip('cruise', 'Cruise Engine', 1) + '<span class="tx">Travel 4× faster</span>', 1] }
  if ((GAME.launchT || 0) > 0 && DEV !== 'touch') return [chip('fire', 'Fire') + chip('mis', 'Missile') + chip('boost', 'Boost') + chip('evade', 'Evade') + chip('cruise', 'Cruise') + chip('tgt', 'Target'), 0];
  return ['', 0];
}

// projection helper: returns [x,y,onScreen,behind]
const _pj = V3();
function proj(p) { _pj.copy(p).project(cam); const behind = _pj.z > 1; let x = (_pj.x * .5 + .5) * W, y = (-_pj.y * .5 + .5) * H; if (behind) { x = W - x; y = H - y } return [x, y, !behind && x > 0 && x < W && y > 0 && y < H, behind] }
function edgeArrow(x, y, behind, col, label, sz = 1, al = 1) {
  const cx = W / 2, cy = H / 2; let dx = x - cx, dy = y - cy; if (behind && M.abs(dx) + M.abs(dy) < 1) dy = 1;
  // arrows ride an ellipse inside the screen so they stay clear of the corner HUD (status, radar, buttons)
  const pad = 40 + 6 * sz, a = M.atan2(dy, dx), mx = W / 2 - pad, my = H / 2 - pad - H * .04;
  const ex = cx + M.cos(a) * mx * .94, ey = cy + M.sin(a) * my * .9;
  oc.globalAlpha = al; oc.save(); oc.translate(ex, ey); oc.rotate(a); oc.scale(sz, sz); oc.fillStyle = col; oc.beginPath(); oc.moveTo(14, 0); oc.lineTo(-6, -9); oc.lineTo(-2, 0); oc.lineTo(-6, 9); oc.closePath(); oc.fill(); oc.strokeStyle = '#000a'; oc.lineWidth = 1.2 / sz; oc.stroke(); oc.restore();
  if (label) { oc.fillStyle = col; oc.font = '600 13px "Exo 2"'; oc.textAlign = 'center'; const lx = ex - M.cos(a) * (22 + 8 * sz), ly = ey - M.sin(a) * (22 + 8 * sz) + 4; if (labFree(label, lx, ly)) { oc.shadowColor = '#000d'; oc.shadowBlur = 4; oc.fillText(label, lx, ly); oc.shadowColor = 'transparent'; oc.shadowBlur = 0 } }
  oc.globalAlpha = 1; return a;
}
const arrowAngs = [], LABS = [];
function labFree(txt, x, y) { const w = txt.length * 3.4 + 4; for (const [a, b, c] of LABS) if (M.abs(a - x) < w + c && M.abs(b - y) < 14) return false; LABS.push([x, y, w]); return true }
function arrowFree(x, y, behind, min) { const a = M.atan2((behind && M.abs(x - W / 2) + M.abs(y - H / 2) < 1) ? 1 : y - H / 2, x - W / 2); for (const b of arrowAngs) { let d = M.abs(a - b); if (d > M.PI) d = TAU - d; if (d < min) return false } arrowAngs.push(a); return true }
function tagText(txt, x, y, col, al = 1) { if (!labFree(txt, x, y)) return; oc.globalAlpha = al; oc.shadowColor = '#000d'; oc.shadowBlur = 4; oc.shadowOffsetY = 1; oc.fillStyle = col; oc.fillText(txt, x, y); oc.shadowColor = 'transparent'; oc.shadowBlur = 0; oc.shadowOffsetY = 0; oc.globalAlpha = 1 }
// labels only show for things near the crosshair (or close by), so the screen stays clear
const inFocus = (x, y) => M.hypot(x - W / 2, y - H / 2) < M.min(W, H) * .2;
function podLabel(o) { return o.kind === 'wpn' ? WPN[o.data.k].n : o.kind === 'cash' ? `${o.data.v} cr` : o.kind === 'mod' ? o.data.name : COM[o.data.k].n }
// points of interest, loot and rocks worth shooting
function drawMarks(P) {
  oc.font = '600 13px "Exo 2"'; oc.textAlign = 'center';
  if (EV && EV.label && EV.kind !== 'storm' || (EV && EV.kind === 'storm' && EV.pos.distanceTo(P.pos) > EV.storm.R)) { // random event marker: always labelled
    const d = EV.pos.distanceTo(P.pos), [x, y, on, bh] = proj(EV.pos), lab = `${EV.label || 'Signal'} · ${fmtD(d)}`, pul = .6 + .4 * M.sin(performance.now() / 200);
    if (on) { oc.strokeStyle = '#ffbf3c'; oc.lineWidth = 2; oc.globalAlpha = pul; oc.beginPath(); oc.moveTo(x, y - 11); oc.lineTo(x + 11, y); oc.lineTo(x, y + 11); oc.lineTo(x - 11, y); oc.closePath(); oc.stroke(); oc.globalAlpha = 1; tagText(lab, x, y - 17, '#ffbf3c') }
    else { arrowAngs.push(M.atan2(y - H / 2, x - W / 2)); edgeArrow(x, y, bh, '#ffbf3c', lab, .8) }
  }
  const wp = GAME.wp && GAME.wp.sys === CUR.id ? GAME.wp.pos : null;
  // stations, gates, lane entries, fields
  const pois = [];
  for (const st of CUR.stations) pois.push([st.st.pos, st.st.name, 'st']);
  for (const g of CUR.gates) if (!g.gt.hole || holeFound(g.gt)) pois.push([g.gt.pos, g.gt.name, 'gate']);
  for (const L of CUR.lanes) { pois.push([L.ln.a, L.ln.name, 'lane']); pois.push([L.ln.b, L.ln.name, 'lane']) }
  for (const F of CUR.fields) pois.push([F.f.pos, F.f.name, 'field']);
  let nearLane = null, nl = 1e9; for (const p of pois) if (p[2] === 'lane') { const d = p[0].distanceTo(P.pos); if (d < nl) { nl = d; nearLane = p } }
  for (const [pos, name, kind] of pois) {
    if (wp && pos.distanceTo(wp) < 400) continue; const d = pos.distanceTo(P.pos); if (d < (kind === 'field' ? 2600 : 350)) continue;
    const [x, y, on, bh] = proj(pos); const col = kind === 'field' ? '#c9b48a' : '#7fd8ff';
    if (on) {
      oc.strokeStyle = col; oc.globalAlpha = .7; oc.lineWidth = 1.4;
      if (kind === 'st') { oc.strokeRect(x - 6, y - 6, 12, 12) } else if (kind === 'gate') { oc.beginPath(); oc.arc(x, y, 7, 0, TAU); oc.stroke() } else if (kind === 'lane') { oc.beginPath(); oc.moveTo(x - 7, y + 4); oc.lineTo(x, y - 5); oc.lineTo(x + 7, y + 4); oc.stroke() } else { oc.setLineDash([3, 3]); oc.beginPath(); oc.arc(x, y, 9, 0, TAU); oc.stroke(); oc.setLineDash([]) }
      if (inFocus(x, y) || (kind === 'st' && d < 2500)) tagText(`${name} · ${fmtD(d)}`, x, y - 12, col, .85);
    } else if ((kind === 'st' || kind === 'gate' || (kind === 'lane' && nearLane && pos === nearLane[0])) && d < 9000 && arrowFree(x, y, bh, .14)) edgeArrow(x, y, bh, col, null, .55, .55);
  }
  // pirate bases
  if (CUR.bases) for (const B of CUR.bases) { if (!B.alive) continue; const d = B.b.pos.distanceTo(P.pos); if (d > 12000 || d < B.R * 3) continue; const [x, y, on, bh] = proj(B.b.pos);
    if (on) { oc.strokeStyle = '#ff5a4a'; oc.lineWidth = 2; oc.strokeRect(x - 9, y - 9, 18, 18); oc.beginPath(); oc.moveTo(x - 5, y - 5); oc.lineTo(x + 5, y + 5); oc.moveTo(x + 5, y - 5); oc.lineTo(x - 5, y + 5); oc.stroke(); tagText(`${B.b.name} · ${fmtD(d)}`, x, y - 15, '#ff7a6a') }
    else if (d < 7000 && arrowFree(x, y, bh, .12)) edgeArrow(x, y, bh, '#ff5a4a', B.b.big ? 'Fortress' : 'Outpost', .7) }
  // salvage and loot pods
  let nearPod = null, np = 1e9, nearC = null, nc = 1e9; const labs = [];
  for (const o of PODS) {
    const pp = o.m.position, d = pp.distanceTo(P.pos); if (d > (o.cache ? 6000 : 1600)) continue;
    const col = o.kind === 'wpn' ? '#ffbf3c' : o.kind === 'mod' ? RAR[o.data.tier].c : o.kind === 'cash' ? '#ffd34a' : '#9ff2c0';
    const [x, y, on, bh] = proj(pp);
    if (on) {
      const r = o.kind === 'mod' ? 8 : 6; oc.strokeStyle = col; oc.lineWidth = 1.8; oc.globalAlpha = .95;
      oc.beginPath(); oc.moveTo(x, y - r); oc.lineTo(x + r, y); oc.lineTo(x, y + r); oc.lineTo(x - r, y); oc.closePath(); oc.stroke(); oc.globalAlpha = 1;
      if ((d < 350 || inFocus(x, y)) && !labs.some(([a, b]) => M.abs(a - x) < 70 && M.abs(b - y) < 16) && labs.push([x, y])) tagText(d < 500 ? podLabel(o) : `${o.cache ? 'Salvage' : o.kind === 'mod' ? podLabel(o) : 'Loot'} · ${fmtD(d)}`, x, y - r - 6, col, .9);
    } else if (o.cache) { if (d < nc && d < 4500) { nc = d; nearC = [x, y, bh] } } else if (d < np) { np = d; nearPod = [x, y, bh, col, o] }
  }
  if (nearC && !nearPod && arrowFree(nearC[0], nearC[1], nearC[2], .12)) edgeArrow(nearC[0], nearC[1], nearC[2], '#9ff2c0', null, .55, .65);
  if (nearPod && arrowFree(nearPod[0], nearPod[1], nearPod[2], .12)) edgeArrow(nearPod[0], nearPod[1], nearPod[2], nearPod[3], null, .6);
  // ore-rich, volatile and broken rocks nearby
  if (CUR.fields.length || CHUNKS.length) {
    const check = rk => {
      if (rk.gone || !(rk.rich || rk.vol)) return; const d = rk.p.distanceTo(P.pos); if (d > 1300 || rk === GAME.tgt) return;
      const [x, y, on] = proj(rk.p); if (!on) return;
      const col = rk.vol ? '#ff8a3a' : `rgb(${rk.richC.map(v => M.min(255, v * 255 + 60) | 0)})`, r = clamp(2400 / d * rk.s * .5, 10, 46);
      oc.strokeStyle = col; oc.lineWidth = 1.5; oc.globalAlpha = .8; oc.setLineDash(rk.vol ? [] : [4, 4]);
      oc.beginPath(); oc.arc(x, y, r, 0, TAU); oc.stroke(); oc.setLineDash([]); oc.globalAlpha = 1;
      if (d < 800 && inFocus(x, y)) tagText(rk.vol ? 'Volatile' : 'Ore', x, y - r - 5, col, .9);
    };
    for (const F of CUR.fields) { if (F.f.pos.distanceTo(P.pos) > F.f.r + 1500) continue; for (const rk of F.rocks) check(rk) }
    for (const rk of CHUNKS) check(rk);
  }
}
function drawOverlay() {
  oc.clearRect(0, 0, W, H);
  const P = PLAYER; if (!P || GAME.mode === 'title') return;
  if (HUDS.dmgFlash > 0) { const g = oc.createRadialGradient(W / 2, H / 2, H * .3, W / 2, H / 2, H * .8); g.addColorStop(0, 'rgba(255,40,30,0)'); g.addColorStop(1, `rgba(255,40,30,${HUDS.dmgFlash * .45})`); oc.fillStyle = g; oc.fillRect(0, 0, W, H) }
  if (!P.alive || GAME.jump || GAME.dock) return;
  oc.lineWidth = 1.6; oc.font = '600 12px "Exo 2"'; oc.textAlign = 'center';
  arrowAngs.length = 0; LABS.length = 0;
  drawMarks(P);
  // other ships; hostiles off screen get edge arrows, nearest one labelled
  let offN = 0, nearOff = null, no = 1e9;
  for (const s of SHIPS_LIVE) if (s.team === 1 && s.alive && s !== GAME.tgt) { const d = s.pos.distanceTo(P.pos); if (d < no && d < 3000 && !proj(s.pos)[2]) { no = d; nearOff = s } }
  for (const s of SHIPS_LIVE) {
    if (s.player || !s.alive) continue; const d = s.pos.distanceTo(P.pos); if (d > 3500) continue;
    const [x, y, on, bh] = proj(s.pos);
    if (!on) { if (s.team === 1 && s !== GAME.tgt && d < 3000) { if (offN < 10 && (s === nearOff || arrowFree(x, y, bh, .09))) { offN++; edgeArrow(x, y, bh, '#ff5a4a', s === nearOff ? fmtD(d) : null, s === nearOff ? .75 : .55, .9) } } else if (s.tag === 'convoy' && s !== GAME.tgt) edgeArrow(x, y, bh, '#5fe0ff', 'Convoy', .7); continue }
    const col = s.team === 1 ? '#ff5a4a' : s.team === 2 ? '#d8dee6' : '#5fe0ff';
    const r = clamp(2400 / d * s.r * .5, 6, 40);
    oc.strokeStyle = col; oc.globalAlpha = .85;
    if (s.team === 1) { oc.beginPath(); oc.moveTo(x, y - r - 4); oc.lineTo(x + 5, y - r - 11); oc.lineTo(x - 5, y - r - 11); oc.closePath(); oc.fillStyle = col; oc.fill() }
    else { oc.beginPath(); oc.arc(x, y - r - 7, 3, 0, TAU); oc.stroke() }
    oc.globalAlpha = 1;
  }
  // capital ship objective markers
  const arrowed = new Set();
  for (const c of CAPS) {
    if (!c.alive || c.dying) continue;
    for (const p of c.parts) {
      if (!p.alive || p.kind === 'turret' && c.team === 0) continue; capWorld(c, p.off, p.wpos);
      const [x, y, on, bh] = proj(p.wpos); const d = p.wpos.distanceTo(P.pos);
      const col = c.team === 1 ? (p.kind === 'reactor' ? (capShieldsUp(c) ? '#7fd8ff' : '#ffbf3c') : p.kind === 'shield' ? '#ffbf3c' : '#ff7a6a') : '#5fe0ff';
      if (!on) { if (c.team === 1 && p.kind !== 'turret' && !(p.kind === 'reactor' && capShieldsUp(c)) && !arrowed.has(p.kind) && arrowed.add(p.kind)) edgeArrow(x, y, bh, col, p.kind === 'shield' ? 'Shield Gen' : 'Reactor'); continue }
      if (d > 6000) continue;
      oc.strokeStyle = col; oc.fillStyle = col;
      const s = p.kind === 'turret' ? 7 : 11;
      oc.beginPath(); oc.moveTo(x, y - s); oc.lineTo(x + s, y); oc.lineTo(x, y + s); oc.lineTo(x - s, y); oc.closePath(); oc.stroke();
      if (p.kind !== 'turret' || d < 1600) { oc.fillStyle = '#0008'; oc.fillRect(x - 18, y + s + 4, 36, 4); oc.fillStyle = col; oc.fillRect(x - 18, y + s + 4, 36 * p.hp / p.hpMax, 4) }
      if (p.kind !== 'turret' && d < 3200 && p !== GAME.tgt) { oc.fillStyle = col; oc.fillText((p.kind === 'shield' ? 'Shield Gen' : capShieldsUp(c) ? 'Reactor (Shielded)' : 'Reactor') + ' · ' + fmtD(d), x, y - s - 6) }
    }
  }
  // waypoint
  const W8 = GAME.wp;
  if (W8) {
    const n = apNext() || { pos: W8.pos, label: W8.label };
    const [x, y, on, bh] = proj(n.pos); const d = n.pos.distanceTo(P.pos);
    const col = '#ffbf3c';
    if (on) { oc.strokeStyle = col; oc.beginPath(); oc.moveTo(x, y - 9); oc.lineTo(x + 9, y); oc.lineTo(x, y + 9); oc.lineTo(x - 9, y); oc.closePath(); oc.stroke(); oc.fillStyle = col; oc.fillText(`${n.label} · ${fmtD(d)}`, x, y - 14) }
    else edgeArrow(x, y, bh, col, fmtD(d));
  }
  // target
  const t = GAME.tgt;
  if (t) {
    const tp = t.pos || t.wpos, d = tp.distanceTo(P.pos);
    const [x, y, on, bh] = proj(tp);
    const col = '#ff5a4a';
    if (on) {
      const r = clamp(2600 / d * (t.r || 10) * .6, 14, 70);
      oc.strokeStyle = col; oc.lineWidth = 2;
      for (const [sx, sy] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { oc.beginPath(); oc.moveTo(x + sx * r, y + sy * (r - 7)); oc.lineTo(x + sx * r, y + sy * r); oc.lineTo(x + sx * (r - 7), y + sy * r); oc.stroke() }
      // lock ring
      if (P.lockT > 0) { const lk = M.min(1, P.lockT); oc.strokeStyle = lk >= 1 ? '#ff2a2a' : '#ffbf3c'; oc.beginPath(); oc.arc(x, y, r + 26 * (1 - lk) + 6, 0, TAU); oc.stroke(); if (lk >= 1) { oc.fillStyle = '#ff2a2a'; oc.font = '400 12px Orbitron'; oc.fillText('LOCKED', x, y + r + 34) } }
      // name and bars
      oc.font = '600 12px "Exo 2"'; oc.fillStyle = '#fff';
      const nm = t.isRock ? t.name : t.pos ? t.name : t.kind === 'turret' ? 'Turret' : t.kind === 'shield' ? 'Shield Generator' : 'Reactor';
      oc.fillText(`${nm} · ${fmtD(d)}`, x, y - r - 18);
      if (t.shMax) { oc.fillStyle = '#0009'; oc.fillRect(x - 30, y - r - 13, 60, 7); oc.fillStyle = '#5fe0ff'; oc.fillRect(x - 30, y - r - 13, 60 * t.sh / t.shMax, 3); oc.fillStyle = '#8ff0b0'; oc.fillRect(x - 30, y - r - 9, 60 * M.max(0, t.hp) / t.hpMax, 3) }
      // lead pip: aim here
      const lp = leadPoint(t), [lx, ly, lon] = proj(lp);
      if (lon && d < 2200) { oc.strokeStyle = '#ffbf3c'; oc.lineWidth = 1.6; oc.beginPath(); oc.arc(lx, ly, 7, 0, TAU); oc.moveTo(lx - 11, ly); oc.lineTo(lx - 4, ly); oc.moveTo(lx + 4, ly); oc.lineTo(lx + 11, ly); oc.stroke(); oc.setLineDash([3, 4]); oc.beginPath(); oc.moveTo(x, y); oc.lineTo(lx, ly); oc.stroke(); oc.setLineDash([]) }
    } else edgeArrow(x, y, bh, col, fmtD(d));
  }
  // crosshair: where your guns point
  const fp = _v1.copy(fwdOf(P, _v4)).multiplyScalar(500).add(P.pos), [cx, cy] = proj(fp);
  const onT = t && (() => { const tp = t.pos || t.wpos; _v2.copy(leadPoint(t)).sub(P.pos).normalize(); return fwdOf(P, _v4).dot(_v2) > M.cos(.06) })();
  oc.strokeStyle = onT ? '#ff5a4a' : '#bff0ff'; oc.lineWidth = 1.8; oc.globalAlpha = .9;
  oc.beginPath(); oc.arc(cx, cy, 13, 0, TAU); oc.stroke();
  for (const a of [0, M.PI / 2, M.PI, M.PI * 1.5]) { oc.beginPath(); oc.moveTo(cx + M.cos(a) * 17, cy + M.sin(a) * 17); oc.lineTo(cx + M.cos(a) * 25, cy + M.sin(a) * 25); oc.stroke() }
  oc.fillStyle = oc.strokeStyle; oc.beginPath(); oc.arc(cx, cy, 1.8, 0, TAU); oc.fill();
  if (HUDS.killMark > 0) { oc.strokeStyle = '#ff5a4a'; oc.lineWidth = 3; const k = 10 + (1 - HUDS.killMark * 2) * 6; for (const [sx, sy] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { oc.beginPath(); oc.moveTo(cx + sx * k, cy + sy * k); oc.lineTo(cx + sx * (k + 10), cy + sy * (k + 10)); oc.stroke() } HUDS.killMark -= 1 / 60 }
  if (HUDS.hitMark > 0) { oc.strokeStyle = '#fff'; oc.lineWidth = 2.4; for (const [sx, sy] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { oc.beginPath(); oc.moveTo(cx + sx * 7, cy + sy * 7); oc.lineTo(cx + sx * 14, cy + sy * 14); oc.stroke() } }
  // mouse flight cursor
  if (DEV === 'mouse' && mouseOn && !GAME.ap) { const mx = W / 2 + IN.mx * MR(), my = H / 2 + IN.my * MR(); oc.strokeStyle = '#ffffff99'; oc.lineWidth = 1.4; oc.beginPath(); oc.arc(mx, my, 6, 0, TAU); oc.stroke(); oc.globalAlpha = .25; oc.beginPath(); oc.arc(W / 2, H / 2, MR() * .04, 0, TAU); oc.stroke(); oc.beginPath(); oc.arc(W / 2, H / 2, MR(), 0, TAU); oc.globalAlpha = .07; oc.stroke() }
  oc.globalAlpha = 1;
}

// ================= radar =================
const rc = $('radar'), rx = rc.getContext('2d');
function drawRadar() {
  const P = PLAYER; if (!P) return;
  const s = rc.clientWidth, pr = M.min(3, window.devicePixelRatio || 1); if (s < 20) return; if (rc.width !== s * pr) { rc.width = rc.height = s * pr } rx.setTransform(pr, 0, 0, pr, 0, 0);
  const R = s / 2, RANGE = 3000;
  rx.clearRect(0, 0, s, s);
  rx.fillStyle = 'rgba(6,12,24,.72)'; rx.beginPath(); rx.arc(R, R, R - 1, 0, TAU); rx.fill();
  rx.strokeStyle = 'rgba(127,216,255,.35)'; rx.lineWidth = 1; rx.beginPath(); rx.arc(R, R, R - 1, 0, TAU); rx.stroke(); rx.beginPath(); rx.arc(R, R, R * .5, 0, TAU); rx.stroke();
  rx.beginPath(); rx.moveTo(R, R - 8); rx.lineTo(R + 5, R + 5); rx.lineTo(R - 5, R + 5); rx.closePath(); rx.fillStyle = '#bff0ff'; rx.fill();
  if (GAME.jam) { // ion storm: radar shows static
    for (let i = 0; i < 60; i++) { rx.fillStyle = `rgba(160,180,255,${M.random() * .5})`; const a = M.random() * TAU, r = M.sqrt(M.random()) * (R - 4); rx.fillRect(R + M.cos(a) * r, R + M.sin(a) * r, 2, 2) }
    rx.fillStyle = '#9fb4ff'; rx.font = '600 11px "Exo 2"'; rx.textAlign = 'center'; rx.fillText('NO SIGNAL', R, R + 22); return;
  }
  _q2.copy(P.q).invert();
  const dot = (p, col, sz) => {
    _v1.copy(p).sub(P.pos).applyQuaternion(_q2); const d = _v1.length(); let k = d / RANGE; if (k > 1) { _v1.multiplyScalar(1 / k); k = 1 }
    const x = R - _v1.x / RANGE * (R - 6), y = R - _v1.z / RANGE * (R - 6);
    rx.fillStyle = col; rx.globalAlpha = _v1.y > 40 ? 1 : _v1.y < -40 ? .55 : .85;
    rx.beginPath(); if (_v1.y > 40) { rx.moveTo(x, y - sz - 1); rx.lineTo(x + sz, y + sz); rx.lineTo(x - sz, y + sz) } else rx.arc(x, y, sz, 0, TAU); rx.fill(); rx.globalAlpha = 1;
  };
  for (const st of CUR.stations) dot(st.st.pos, '#ffbf3c', 4);
  for (const g of CUR.gates) if (!g.gt.hole || holeFound(g.gt)) dot(g.gt.pos, g.gt.hole ? '#c08cff' : '#ffbf3c', 3);
  for (const c of CAPS) if (c.alive) dot(c.pos, c.team === 1 ? '#ff5a4a' : '#5fe0ff', 6);
  for (const s of SHIPS_LIVE) if (!s.player) dot(s.pos, s.team === 1 ? '#ff5a4a' : s.team === 2 ? '#d8dee6' : '#5fe0ff', s === GAME.tgt ? 3.6 : 2.4);
  for (const k of MISSILES) if (k.tgt === P) dot(k.m.position, '#ffffff', 2);
}

// ================= cockpit view =================
let COCK = null, cockCtx = null, cockTex = null, cockT = 0;
function buildCockpit() {
  const g = new THREE.Group();
  const dark = new THREE.MeshStandardMaterial({ color: 0x232c3a, metalness: .65, roughness: .5, normalMap: TEX.metal_n, normalScale: new THREE.Vector2(.4, .4) });
  const trim = new THREE.MeshStandardMaterial({ color: 0x4a5870, metalness: .85, roughness: .3 });
  const glowC = new THREE.MeshBasicMaterial({ color: new THREE.Color(0x47d7ff).multiplyScalar(1.6), toneMapped: false });
  const glowA = new THREE.MeshBasicMaterial({ color: new THREE.Color(0xffbf3c).multiplyScalar(1.4), toneMapped: false });
  // dashboard
  const dash = new THREE.Mesh(new THREE.BoxGeometry(3.8, .6, 1.2), dark); dash.position.set(0, -1.12, -1.55); dash.rotation.x = -.32; g.add(dash);
  const lip = new THREE.Mesh(new THREE.BoxGeometry(3.8, .05, .05), glowC); lip.position.set(0, -.83, -1.0); g.add(lip);
  // the main screen shows shields, hull, speed and the target
  const c = document.createElement('canvas'); c.width = 768; c.height = 192; cockCtx = c.getContext('2d');
  cockTex = new THREE.CanvasTexture(c); cockTex.colorSpace = THREE.SRGBColorSpace;
  const scr = new THREE.Mesh(new THREE.PlaneGeometry(1.7, .425), new THREE.MeshBasicMaterial({ map: cockTex, toneMapped: false })); scr.position.set(0, -.86, -1.38); scr.rotation.x = -.5; g.add(scr);
  const bez = new THREE.Mesh(new THREE.BoxGeometry(1.82, .5, .04), trim); bez.position.set(0, -.875, -1.4); bez.rotation.x = -.5; g.add(bez);
  // side panels with buttons
  for (const s of [-1, 1]) {
    const sp = new THREE.Mesh(new THREE.BoxGeometry(.9, .5, .9), dark); sp.position.set(s * 1.55, -.95, -1.15); sp.rotation.set(-.3, -s * .35, 0); g.add(sp);
    for (let i = 0; i < 6; i++) { const b = new THREE.Mesh(new THREE.BoxGeometry(.08, .02, .05), i % 3 === 0 ? glowA : glowC); b.position.set(s * (1.38 + (i % 3) * .13), -.69, -1.05 - M.floor(i / 3) * .14); b.rotation.copy(sp.rotation); g.add(b) }
    // canopy pillars
    const p = new THREE.Mesh(new THREE.BoxGeometry(.1, 2.9, .14), trim); p.position.set(s * 1.62, .15, -1.95); p.rotation.set(-.22, 0, s * .36); g.add(p);
    const sill = new THREE.Mesh(new THREE.BoxGeometry(.45, .3, 3.2), dark); sill.position.set(s * 2.05, -.98, -.8); g.add(sill);
  }
  // canopy arch and spine
  const arc = new THREE.Mesh(new THREE.TorusGeometry(2.1, .065, 6, 48, M.PI * .64), trim); arc.position.set(0, -.6, -2.1); arc.rotation.z = M.PI * .18; g.add(arc);
  const spine = new THREE.Mesh(new THREE.BoxGeometry(.07, .07, 2.3), trim); spine.position.set(0, 1.5, -.95); g.add(spine);
  // a faint reflection on the glass
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(4.4, 3.2), new THREE.MeshBasicMaterial({ color: 0x9fd8ff, transparent: true, opacity: .035, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false })); glass.position.set(0, .3, -2.12); g.add(glass);
  g.traverse(o => { if (o.isMesh) { o.renderOrder = 10; o.frustumCulled = false } });
  g.visible = false; cam.add(g); COCK = g;
}
function drawCockScreen() {
  const x = cockCtx, P = PLAYER; if (!x || !P) return;
  x.fillStyle = '#04101c'; x.fillRect(0, 0, 768, 192);
  x.strokeStyle = '#47d7ff55'; x.lineWidth = 2; x.strokeRect(6, 6, 756, 180);
  const bar = (y, lbl, v, col) => { x.fillStyle = '#8ea3bd'; x.font = '600 22px "Exo 2"'; x.fillText(lbl, 24, y + 18); x.fillStyle = '#ffffff18'; x.fillRect(120, y, 220, 20); x.fillStyle = col; x.fillRect(120, y, 220 * clamp(v, 0, 1), 20) };
  bar(34, 'SHIELD', P.sh / P.shMax, '#47d7ff'); bar(74, 'HULL', P.hp / P.hpMax, P.hp < P.hpMax * .3 ? '#ff5a4a' : '#6ff0a0'); bar(114, 'BOOST', P.boost, '#ffbf3c');
  x.fillStyle = '#47d7ff'; x.font = '400 54px Orbitron'; x.textAlign = 'center'; x.fillText(M.round(P.vel.length()), 450, 100); x.font = '600 20px "Exo 2"'; x.fillStyle = '#8ea3bd'; x.fillText('M/S', 450, 128);
  const t = GAME.tgt; x.textAlign = 'left';
  if (t) { const nm = t.pos ? t.name : t.kind === 'shield' ? 'Shield Generator' : t.kind === 'reactor' ? 'Reactor' : 'Turret'; x.fillStyle = '#ff7a6a'; x.font = '400 22px Orbitron'; x.fillText('TARGET', 560, 48); x.font = '600 20px "Exo 2"'; x.fillStyle = '#fff'; x.fillText(nm.slice(0, 18), 560, 78); x.fillStyle = '#8ea3bd'; x.fillText(fmtD((t.pos || t.wpos).distanceTo(P.pos)), 560, 104); if (P.lockT >= 1) { x.fillStyle = '#ff3a2a'; x.font = '400 22px Orbitron'; x.fillText('LOCKED', 560, 140) } }
  else { x.fillStyle = '#4a5a70'; x.font = '600 20px "Exo 2"'; x.fillText('NO TARGET', 560, 90) }
  x.fillStyle = '#8ea3bd'; x.font = '600 18px "Exo 2"'; x.fillText(`MSL ${P.misN}`, 24, 172);
  cockTex.needsUpdate = true;
}
function cockpitOn() { return SAVE.set.view === 1 && GAME.mode !== 'title' && PLAYER && PLAYER.alive && !GAME.dock }
function updCockpit(dt) {
  const on = cockpitOn();
  if (on && !COCK) buildCockpit();
  if (COCK) COCK.visible = on;
  if (PLAYER) PLAYER.m.visible = !on;
  if (!on) return;
  const P = PLAYER;
  // the head lags the ship a touch for a fluid feel
  camQ.slerp(P.q, 1 - M.exp(-dt * 9));
  cam.position.copy(_v1.set(0, P.h * .32, P.l * .12).applyQuaternion(P.q).add(P.pos));
  _v3.set(0, 0, 100).applyQuaternion(camQ).add(cam.position); cam.up.copy(UP).applyQuaternion(camQ); cam.lookAt(_v3);
  camPos.copy(cam.position); camVel.set(0, 0, 0);
  const fovT = 74 + (P.boosting ? 8 : 0) + (GAME.lane ? 16 : 0) + (GAME.jump ? M.min(30, GAME.jump.t * 20) : 0);
  camFov += (fovT - camFov) * (1 - M.exp(-dt * 2.2)); cam.fov = camFov; cam.updateProjectionMatrix();
  shakeCam(dt);
  cockT -= dt; if (cockT <= 0) { cockT = .12; drawCockScreen() }
}
function toggleView() { SAVE.set.view = SAVE.set.view === 1 ? 0 : 1; save(); sfx('click', .5); banner(SAVE.set.view ? 'Cockpit View' : 'Chase View', ''); if (!SAVE.set.view) snapCam() }
