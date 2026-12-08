// ===== Shear Force — actors: commando hero, aliens, robot =====
const TYPES = {
  hero: { src: 'hero', h: 1.8, A: { idle: 'Idle', aim: 'Shoot_OneHanded', crouch: 'Crouch', hit: 'RecieveHit', death: 'Death', run: 'Run', win: 'Victory' } },
  alien: { src: 'alien', h: 1.6, hp: 1, score: 100, A: { idle: 'Idle', attack: 'Bite_InPlace', hit: 'HitRecieve', death: 'Death', walk: 'Walk', taunt: 'Yes', jump: 'Jump' } },
  alien_tall: { src: 'alien_tall', h: 1.95, hp: 2, score: 200, A: { idle: 'Idle', attack: 'Bite_InPlace', hit: 'HitRecieve', death: 'Death', walk: 'Walk', taunt: 'No', jump: 'Jump' } },
  glow: { src: 'alien', h: 1.6, hp: 1, score: 150, glow: 0xffd23a, A: { idle: 'Idle', attack: 'Bite_InPlace', hit: 'HitRecieve', death: 'Death', walk: 'Walk', taunt: 'Yes', jump: 'Jump' } },
  robot: { src: 'robot', h: 2.9, hp: 10, score: 600, A: { idle: 'Robot_Idle', attack: 'Robot_Punch', hit: 'Robot_No', death: 'Robot_Death', walk: 'Robot_Walking', taunt: 'Robot_ThumbsUp' } },
};
const srcSize = {};
function makeChar(type) {
  const T = TYPES[type], base = CHARS[T.src];
  if (!srcSize[T.src]) { const b = new THREE.Box3().setFromObject(base.scene); srcSize[T.src] = b.getSize(V3()).y }
  const o = SkeletonUtils.clone(base.scene); const mats = [];
  o.traverse(c => { if (c.isMesh) { c.material = Array.isArray(c.material) ? c.material.map(m => m.clone()) : c.material.clone(); (Array.isArray(c.material) ? c.material : [c.material]).forEach(m => { mats.push(m); if (m.map) { m.emissiveMap = m.map; m.emissive = new THREE.Color(T.glow || 0xffffff); m.emissiveIntensity = T.glow ? .6 : .32 } else { m.emissive = new THREE.Color(T.glow || 0); m.emissiveIntensity = T.glow ? .35 : 1 } m.userData.em0 = m.emissiveIntensity; m.userData.ec0 = m.emissive.clone() }); c.castShadow = true } });
  const s = T.h / srcSize[T.src]; const wrap = new THREE.Group(); wrap.add(o); o.scale.setScalar(s);
  const mixer = new THREE.AnimationMixer(o); const acts = {};
  for (const clip of base.animations) acts[clip.name] = mixer.clipAction(clip);
  for (const k of ['death', 'hit', 'attack']) { const a = acts[T.A[k]]; if (a) { a.setLoop(THREE.LoopOnce); a.clampWhenFinished = true } }
  const bones = {}; o.traverse(c => { if (c.isBone) bones[c.name] = c });
  scene.add(wrap);
  const C = { type, T, root: wrap, model: o, mixer, acts, bones, mats, cur: null, flash: 0, sink: 0 };
  play(C, 'idle', 0); return C;
}
function play(C, key, fade = .18, speed = 1) {
  const name = C.T.A[key] || key, a = C.acts[name]; if (!a || C.cur === name) return; const prev = C.acts[C.cur];
  a.reset(); a.timeScale = speed; a.enabled = true; a.setEffectiveWeight(1); a.play(); if (prev) prev.crossFadeTo(a, fade, false); C.cur = name;
}
function replay(C, key, fade = .08) { const name = C.T.A[key]; const a = C.acts[name]; if (!a) return; if (C.cur === name) { a.reset(); a.play() } else play(C, key, fade) }
// hit flash: white emissive pulse that fades out
function flashChar(C, amt = 1) { C.flash = amt }
const _wc = new THREE.Color(1, 1, 1), _gc = new THREE.Color();
function updFlash(C, dt) {
  if (C.flash <= 0 && !C.flashOn) return; C.flash = Math.max(0, C.flash - dt * 7); C.flashOn = C.flash > 0;
  for (const m of C.mats) { if (m.emissiveMap) { m.emissive.copy(m.userData.ec0); m.emissiveIntensity = m.userData.em0 + C.flash * 1.5 } else { m.emissive.copy(m.userData.ec0).lerp(_wc, C.flash); m.emissiveIntensity = C.flash > 0 ? 1 : m.userData.em0 } }
}
const _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion();
function boneWorld(C, name, out = V3()) { const b = C.bones[name]; if (!b) return null; return b.getWorldPosition(out) }
function headPos(C, out = V3()) {
  if (C.type === 'hero') { boneWorld(C, 'Head', out); out.y += .32; return out }
  out.copy(C.root.position); out.y += C.T.h * (C.type === 'robot' ? .84 : .64) - C.sink; return out;
}
function chestPos(C, out = V3()) { if (C.type === 'hero') return boneWorld(C, 'Torso', out); out.copy(C.root.position); out.y += C.T.h * (C.type === 'robot' ? .5 : .34) - C.sink; return out }
const _m1 = V3();
function muzzlePos(C, out = V3()) {
  if (C.type === 'hero') { boneWorld(C, 'FistR', out); boneWorld(C, 'LowerArmR', _m1); _m1.subVectors(out, _m1).normalize(); return out.addScaledVector(_m1, .55).add(V3(0, .1, 0)) }
  if (C.type === 'robot') { if (boneWorld(C, 'HandR', out) || boneWorld(C, 'HandL', out)) return out; return chestPos(C, out).add(V3(-.6, .2, 0)) }
  return headPos(C, out).add(V3(-.3, -.28, .25)); // aliens spit goo from the mouth
}
function aimTorso(C, pitch) { const t = C.bones.Torso; if (!t) return; t.parent.getWorldQuaternion(_q); _q2.setFromAxisAngle(V3(0, 0, 1), pitch); t.quaternion.premultiply(_q.clone().invert().multiply(_q2).multiply(_q)) }
function dispose(C) { scene.remove(C.root); C.mixer.stopAllAction() }

// ---------- the hero ----------
const HERO = { C: null, up: 0, want: false, ammo: 8, gun: 'pistol', gAmmo: 0, last: 0, reload: 0, hearts: 5, inv: 0, x: 0, pitch: 0, recoil: 0, hurtT: 0 };
const GUNS = { pistol: { iv: .2, clip: 8, name: 'Pistol', snd: ['pistol', 'pistol2'] }, smg: { iv: .08, ammo: 60, name: 'SMG', snd: ['smg'] }, shotgun: { iv: .5, ammo: 12, name: 'Shotgun', snd: ['shotgun'] } };
function spawnHero() {
  if (HERO.C) dispose(HERO.C); HERO.C = makeChar('hero'); HERO.C.root.rotation.y = Math.PI / 2; play(HERO.C, 'crouch', 0);
  Object.assign(HERO, { hearts: D().hearts, ammo: 8, gun: 'pistol', up: 0, inv: 0, hurtT: 0 });
}
let ENEMIES = [];
function R0(C) { C.root.position.y = C.baseY || 0 }
function spawnEnemy(type, slot, opt = {}) {
  const C = makeChar(type), T = TYPES[type];
  const e = { C, type, slot, hp: T.hp, st: 'enter', t: 0, age: 0, warn: 0, warnDur: 0, next: rnd(.8, 1.6), opt, dead: false, shots: 0, x: slot.x, z: slot.z };
  C.root.position.set(slot.x, 0, slot.z); C.root.rotation.y = -Math.PI / 2 + .45;
  if (slot.walk) { e.fromX = slot.x + 16; C.root.position.x = e.fromX; C.root.rotation.y = -Math.PI / 2; play(C, 'walk', 0); e.st = 'walkin'; sfx('poweron', .8) }
  else if (slot.beam) { e.st = 'beam'; C.root.position.y = 9; e.beamFx = beamFx(slot.x, slot.z); sfx('ship', .5) }
  else if (slot.ch > 0) { C.baseY = Math.max(0, slot.ch - T.h * .45); R0(C); C.sink = T.h * .95; e.st = 'rise'; e.t = -rnd(0, .35) }
  else e.st = 'idle';
  ENEMIES.push(e); return e;
}
