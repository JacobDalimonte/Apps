// ===== Shear Force — actors: hero sheep, wolves, lambs, boss =====
const WOLF_LOOK = {
  grunt: { hat: 'Hat_Helmet', main: 0x3f5a24, dark: 0x24331a, fur: 0x6c7180 },
  red: { hat: 'Hat_Beret', main: 0x1e1e24, dark: 0x111116, fur: 0x5d6170 },
  armor: { hat: 'Hat_Helmet', main: 0x4a505c, dark: 0x2b2f36, fur: 0x8a8f9c, hatC: 0x3a3f49, hp: 3, scale: 1.1 },
  supply: { hat: 'Hat_Band', main: 0xf2c21b, dark: 0x3f5a24, fur: 0x837a6e },
  grenadier: { hat: 'Hat_Band', main: 0x8a7046, dark: 0x5c4a2c, fur: 0x6f6a64, bandC: 0xb3322a },
  boss: { hat: 'Hat_Helmet', main: 0x2c3820, dark: 0x1b2214, fur: 0x55505c, hatC: 0x1f2618, hp: 1, scale: 1.75 },
};
const matCache = {};
function lookMats(kind, src) { // per-type material set, made once
  const key = kind; if (matCache[key]) return matCache[key];
  const L = WOLF_LOOK[kind] || {}, m = {};
  src.traverse(o => { if (o.isMesh) { const arr = Array.isArray(o.material) ? o.material : [o.material]; arr.forEach(mt => { if (!m[mt.name]) { const c = mt.clone(); m[mt.name] = c } }) } });
  if (kind === 'sheep') { m.Main && m.Main.color.set(0x5d7a32); m.DarkGreen && m.DarkGreen.color.set(0x3a4d1f); }
  else if (kind === 'lamb') { ['Main', 'DarkGreen', 'Skin'].forEach(n => m[n] && m[n].color.set(n === 'Skin' ? 0x2a2626 : n === 'Main' ? 0xf3c6d8 : 0xe9e2d6)); m.Headband && m.Headband.color.set(0xff6fa8) }
  else { m.Main && m.Main.color.set(L.main); m.DarkGreen && m.DarkGreen.color.set(L.dark); m.Fur && m.Fur.color.set(L.fur); if (L.hatC && m.Hat) m.Hat.color.set(L.hatC); if (L.bandC && m.Bandana) m.Bandana.color.set(L.bandC) }
  for (const k in m) { m[k].flatShading = true; m[k].needsUpdate = true }
  return matCache[key] = m;
}
function makeChar(kind) {
  const base = kind === 'sheep' || kind === 'lamb' ? CHARS.sheep : CHARS.wolf;
  const o = SkeletonUtils.clone(base.scene); const mats = lookMats(kind, base.scene);
  o.traverse(c => { if (c.isMesh) { c.material = Array.isArray(c.material) ? c.material.map(mt => mats[mt.name] || mt) : (mats[c.material.name] || c.material); c.castShadow = true } });
  const L = WOLF_LOOK[kind];
  if (base === CHARS.wolf) o.traverse(c => { if (c.name.startsWith('Hat_')) c.visible = L && (c.name === L.hat || (L.hat === 'Hat_Helmet' && c.name === 'Hat_HelmetBrim')) });
  if (kind === 'lamb') o.traverse(c => { if (c.name === 'Gun') c.visible = false });
  const wrap = new THREE.Group(); wrap.add(o); o.scale.setScalar(CHAR_S * ((L && L.scale) || 1) * (kind === 'lamb' ? .72 : 1));
  const mixer = new THREE.AnimationMixer(o); const acts = {};
  for (const clip of base.animations) { acts[clip.name] = mixer.clipAction(clip) }
  ['Death', 'RecieveHit', 'Roll', 'Jump'].forEach(n => { if (acts[n]) { acts[n].setLoop(THREE.LoopOnce); acts[n].clampWhenFinished = true } });
  const bones = {}; o.traverse(c => { if (c.isBone) bones[c.name] = c });
  const gun = o.getObjectByName('Gun');
  scene.add(wrap);
  const C = { kind, root: wrap, model: o, mixer, acts, bones, gun, cur: null, flash: 0 };
  play(C, 'Idle'); return C;
}
function play(C, name, fade = .18, speed = 1) {
  const a = C.acts[name]; if (!a || C.cur === name) return; const prev = C.acts[C.cur];
  a.reset(); a.timeScale = speed; a.enabled = true; a.setEffectiveWeight(1); a.play(); if (prev) prev.crossFadeTo(a, fade, false); C.cur = name;
}
const _v = V3(), _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _e = new THREE.Euler();
function boneWorld(C, name, out = V3()) { const b = C.bones[name]; if (!b) return C.root.getWorldPosition(out); return b.getWorldPosition(out) }
function headPos(C, out = V3()) { boneWorld(C, 'Head', out); out.y += .38 * (C.root.children[0].scale.x / CHAR_S); return out }
function chestPos(C, out = V3()) { boneWorld(C, 'Torso', out); return out }
const _m1 = V3();
function muzzlePos(C, out = V3()) { boneWorld(C, 'FistR', out); boneWorld(C, 'LowerArmR', _m1); const k = C.root.children[0].scale.x / CHAR_S; _m1.subVectors(out, _m1).normalize(); return out.addScaledVector(_m1, .55 * k).add(V3(0, .1 * k, 0)) }
// lean the torso to aim up/down (side view: rotate about the world Z axis)
function aimTorso(C, pitch) {
  const t = C.bones.Torso; if (!t) return; t.parent.getWorldQuaternion(_q); _q2.setFromAxisAngle(V3(0, 0, 1), pitch);
  const loc = _q.clone().invert().multiply(_q2).multiply(_q); t.quaternion.premultiply(loc);
}
function dispose(C) { scene.remove(C.root); C.mixer.stopAllAction() }

// ---------- the hero ----------
const HERO = { C: null, up: 0, want: false, ammo: 8, clip: 8, gun: 'pistol', gAmmo: 0, last: 0, reload: 0, hearts: 5, inv: 0, x: 0, run: false, aimX: 0, aimY: 1.4, aimZ: -4, pitch: 0, recoil: 0 };
const GUNS = { pistol: { iv: .17, clip: 8, name: 'PISTOL' }, smg: { iv: .075, ammo: 70, name: 'SMG' }, shotgun: { iv: .45, ammo: 14, name: 'SHOTGUN' }, rifle: { iv: .11, ammo: 50, name: 'RIFLE' } };
function spawnHero() {
  if (HERO.C) dispose(HERO.C);
  HERO.C = makeChar('sheep'); HERO.C.root.rotation.y = Math.PI / 2; play(HERO.C, 'Crouch', 0);
  HERO.hearts = D().hearts; HERO.ammo = 8; HERO.gun = 'pistol'; HERO.up = 0; HERO.inv = 0;
}
// ---------- wolves ----------
let ENEMIES = [], HOSTAGES = [];
function spawnWolf(kind, slot, opt = {}) {
  const C = makeChar(kind === 'boss' ? 'boss' : kind); const L = WOLF_LOOK[kind] || {};
  const e = { C, kind, slot, hp: L.hp || 1, st: 'enter', t: 0, age: 0, warn: 0, warnDur: 0, next: rnd(.7, 1.5), opt, dead: false, shots: 0, crouch: slot && slot.ch > 0, x: slot.x, z: slot.z, y: slot.y || 0 };
  C.root.position.set(slot.x, e.y, slot.z); C.root.rotation.y = -Math.PI / 2 + .35;
  if (opt.run) { e.fromX = slot.x + rnd(14, 20); C.root.position.x = e.fromX; play(C, 'Run'); e.st = 'run' }
  else if (slot.win && slot.win.door) { e.st = 'door'; C.root.position.z = slot.z - 2.2; play(C, 'Walk') }
  else if (slot.ch > 0) { play(C, 'Crouch', 0); e.st = 'rise'; e.t = -rnd(0, .3) }
  else { play(C, 'Idle', 0); e.st = 'idle' }
  ENEMIES.push(e); return e;
}
function spawnLamb(slot) {
  const C = makeChar('lamb'); C.root.position.set(slot.x - .4, slot.y || 0, slot.z + .3); C.root.rotation.y = -.2; play(C, 'Victory');
  const h = { C, slot, st: 'held', t: 0, dead: false, kind: 'lamb' }; HOSTAGES.push(h); return h;
}
