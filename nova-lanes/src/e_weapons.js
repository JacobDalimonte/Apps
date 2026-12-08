
// ================= weapons and hardpoints =================
// Every ship has hardpoints by size: light ships carry Guns + Launcher, medium ships add a Turret,
// heavy ships add a Utility slot. Weapons are bought once and fit any ship; each has Mk I, II and III.
const SLOT_N = { gun: 'Guns', mis: 'Launcher', tur: 'Turret', util: 'Utility' };
const SLOT_D = { gun: 'Your main guns. Fire button.', mis: 'Missile button. Lock on for homing.', tur: 'Fires on its own. Medium and heavy ships.', util: 'Works on its own. Heavy ships only.' };
const SHIP_SLOTS = { striker: 2, bob: 2, dispatcher: 2, zenith: 2, challenger: 3, spitfire: 3, executioner: 3, omen: 4, pancake: 4, insurgent: 4 };
const slotsOf = k => ['gun', 'mis', 'tur', 'util'].slice(0, SHIP_SLOTS[k] || 2);
const WPN = {
  pulse: { s: 'gun', n: 'Pulse Laser', d: 'Balanced twin lasers. Reliable at any range.', p: 0, rof: 1, dmg: 1, v: 1 },
  rapid: { s: 'gun', n: 'Rapid Blaster', d: 'Sprays fast green bolts. Weak alone, deadly in a stream.', p: 6000, rof: .5, dmg: .6, v: 1.1, col: [.4, 1.25, .5], snd: 1.35 },
  ion: { s: 'gun', n: 'Ion Cannon', d: 'Tears through shields (x2.2) but barely scratches hull.', p: 9000, rof: 1.1, dmg: 1, v: 1, col: [.45, .6, 1.6], ion: [2.2, .45], snd: .75 },
  mass: { s: 'gun', n: 'Mass Driver', d: 'Slow, heavy slugs. Huge damage and knocks ships off course.', p: 12000, rof: 2.3, dmg: 2.8, v: 1.35, col: [1.25, .85, .4], big: 1.45, knock: 1, snd: .55 },
  homing: { s: 'mis', n: 'Homing Missiles', d: 'Lock on, fire, forget.', p: 0 },
  swarm: { s: 'mis', n: 'Swarm Pod', d: 'Four mini rockets per shot that fan out and chase.', p: 9000 },
  torp: { s: 'mis', n: 'Torpedo', d: 'Slow and huge: triple damage, wide blast, double vs capital ships.', p: 14000 },
  auto: { s: 'tur', n: 'Auto-Turret', d: 'A dorsal gun that shoots the nearest hostile by itself.', p: 10000 },
  pd: { s: 'tur', n: 'Point Defense', d: 'Shoots down missiles fired at you.', p: 8000 },
  mlaser: { s: 'util', n: 'Mining Laser', d: 'Your guns hit asteroids three times as hard.', p: 5000 },
  mines: { s: 'util', n: 'Mine Layer', d: 'Drops a proximity mine when someone sits on your tail.', p: 11000 },
  flares: { s: 'util', n: 'Countermeasures', d: 'Missiles fired at you often chase a flare instead.', p: 7000 },
};
const MK = ['Mk I', 'Mk II', 'Mk III'], MK_MUL = [1, 1.3, 1.65];
const mkCost = (k, l) => M.round((WPN[k].p || 5000) * [.6, 1.1][l - 1] / 100) * 100; // price to go from Mk l to Mk l+1
function WS() {
  if (!SAVE.wpn) SAVE.wpn = { own: { pulse: 1, homing: 1 }, fit: { gun: 'pulse', mis: 'homing' } };
  return SAVE.wpn;
}
function fitted(slot) { const w = WS(), k = w.fit[slot]; return k && w.own[k] && slotsOf(SAVE.ship).includes(slot) ? k : null }
const wmk = k => MK_MUL[(WS().own[k] || 1) - 1];
function gunW() { return WPN[fitted('gun') || 'pulse'] }

// ---- turret, point defense, mines, flares (player only) ----
const MINES = [];
let turT = 0, mineT = 0;
const mineGeo = new THREE.IcosahedronGeometry(1.6, 0), mineMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(1, .35, .2).multiplyScalar(2.5), toneMapped: false });
function updWeapons(dt) {
  const P = PLAYER;
  for (let i = MINES.length - 1; i >= 0; i--) {
    const mn = MINES[i]; mn.life -= dt; mn.m.rotation.x += dt * 2; mn.m.rotation.y += dt * 1.5; mn.m.scale.setScalar(1 + .25 * M.sin(mn.life * 8));
    let hit = mn.life <= 0;
    for (const s of SHIPS_LIVE) if (s.alive && s.team === 1 && s.pos.distanceTo(mn.m.position) < 45 + s.r) { hit = true; break }
    if (hit) {
      scene.remove(mn.m); MINES.splice(i, 1);
      if (mn.life > 0) { boom(mn.m.position, 1.8, true); for (const s of [...SHIPS_LIVE]) if (s.alive && s.team === 1) { const d = s.pos.distanceTo(mn.m.position); if (d < 110) damageShip(s, mn.dmg * (1 - d / 140), P, s.pos) } rockSplash(mn.m.position, 80, mn.dmg, P) }
    }
  }
  if (!P || !P.alive || GAME.dock) return;
  const tur = fitted('tur'), util = fitted('util');
  if (tur === 'auto' && (turT -= dt) <= 0) {
    let best = null, bd = 800; for (const s of SHIPS_LIVE) if (s.alive && s.team === 1) { const d = s.pos.distanceTo(P.pos); if (d < bd) { bd = d; best = s } }
    if (best) {
      turT = .42 / (1 + (WS().own.auto - 1) * .2);
      const from = _v1.copy(UP).applyQuaternion(P.q).multiplyScalar(P.h * .6).add(P.pos);
      const tof = bd / BOLT_V, aim = _v2.copy(best.pos).addScaledVector(best.vel, tof); const dir = _v3.copy(aim).sub(from).normalize();
      dir.x += rnd(-.015, .015); dir.y += rnd(-.015, .015); dir.normalize();
      fireBolt(from, dir, BOLT_V, P.team, 6 * wmk('auto') * (1 + SAVE.upg.gun * .1), P, [2, 1.3, .4], .9); sfx('laser', .2, 1.45, null, .05);
    } else turT = .3;
  }
  if (tur === 'pd' && (turT -= dt) <= 0) {
    turT = .25;
    const k = MISSILES.find(k => k.tgt === P && k.m.position.distanceTo(P.pos) < 330 + 60 * WS().own.pd);
    if (k) { turT = .6 / (1 + (WS().own.pd - 1) * .25); boom(k.m.position, .7, false); sparks(k.m.position, [2, 1.3, .4], 10); flash(k.m.position, [2, 1.3, .4], 2); k.life = 0; sfx('laser', .3, 1.6); feed('<b>Missile</b> shot down') }
  }
  if (util === 'mines' && (mineT -= dt) <= 0) {
    const bk = fwdOf(P, _v4).negate();
    const tail = SHIPS_LIVE.find(s => s.alive && s.team === 1 && s.pos.distanceTo(P.pos) < 300 && _v1.copy(s.pos).sub(P.pos).normalize().dot(bk) > .7);
    if (tail) { mineT = 7 / (1 + (WS().own.mines - 1) * .25); const m = new THREE.Mesh(mineGeo, mineMat); m.position.copy(P.pos).addScaledVector(bk, P.l * .8 + 6); scene.add(m); MINES.push({ m, life: 25, dmg: 130 * wmk('mines') }); sfx('click', .5, .6); feed('<b>Mine</b> dropped') } else mineT = .4;
  }
}
function clearMines() { for (const mn of MINES) scene.remove(mn.m); MINES.length = 0 }
// flares: called when a missile is fired at the player
function flareCheck(k) {
  if (fitted('util') !== 'flares' || M.random() > .35 + .12 * WS().own.flares) return;
  setTimeout(() => { if (k.life > 0 && PLAYER) { k.lost = true; for (let i = 0; i < 6; i++) { _v2.set(rnd(-1, 1), rnd(-.2, .6), rnd(-1, 1)).normalize().multiplyScalar(rnd(20, 50)); emit(PLAYER.pos, _v2, rnd(1, 1.6), rnd(2, 3), 1, [2.5, 1.6, .6], 1, .4) } sfx('whoosh', .35, 1.6); feed('<b>Flares</b> decoyed a missile') } }, 450);
}

// ---- loot: weapon crates from aces, capital ships and the odd salvage cache ----
function rollWeapon() {
  const ks = Object.keys(WPN).filter(k => WPN[k].p > 0); const w = WS();
  const up = ks.filter(k => w.own[k] && w.own[k] < 3);
  if (up.length && M.random() < .4) return { k: pick(up), up: true };
  const fresh = ks.filter(k => !w.own[k]); return fresh.length ? { k: pick(fresh) } : (up.length ? { k: pick(up), up: true } : null);
}
function collectWeapon(d) {
  const w = WS(), cur = w.own[d.k] || 0;
  if (cur >= 3) { const v = 1500; SAVE.cash += v; feed(`<b>+${v} cr</b> Sold spare ${WPN[d.k].n}`); return }
  w.own[d.k] = cur + 1; save();
  banner(`${WPN[d.k].n} ${MK[cur]}`, cur ? 'Weapon upgraded. Fit it in the Workshop.' : `New weapon! Fit it in the Workshop (${SLOT_N[WPN[d.k].s]}).`); sfx('alert', .6); say('mod');
}
