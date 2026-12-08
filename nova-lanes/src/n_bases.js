
// ================= pirate bases: raid them =================
// Shield generators protect the core; turrets shoot back; hangars launch fighters while they stand.
// Knock out the generators, then crack the core for a big payout. Bases rebuild after a while.
const BASE_RESPAWN = 25 * 60 * 1000;
const baseDead = id => SAVE.bases && SAVE.bases[id] && Date.now() - SAVE.bases[id] < BASE_RESPAWN;
const shellMat = (c, a) => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.FrontSide, toneMapped: false, uniforms: { t: { value: 0 }, c: { value: new THREE.Color(c) }, a: { value: a } },
  vertexShader: 'varying vec3 vN,vV;void main(){vec4 w=modelViewMatrix*vec4(position,1.);vN=normalize(normalMatrix*normal);vV=normalize(-w.xyz);gl_Position=projectionMatrix*w;}',
  fragmentShader: 'varying vec3 vN,vV;uniform float t,a;uniform vec3 c;void main(){float f=pow(1.-abs(dot(vN,vV)),2.5);float s=.6+.4*sin(t*2.+vN.y*12.);gl_FragColor=vec4(c*f*s*a,f*a);}' });
function buildBase(b) {
  const big = b.big, R = big ? 110 : 70, g = new THREE.Group(); g.position.copy(b.pos); WORLD.add(g);
  const B = { b, g, R, parts: [], spawnT: 8, aware: false, dying: 0, alive: true, shield: null };
  const body = new THREE.Mesh(new THREE.IcosahedronGeometry(R * .8, 1), MAT.hullDark); body.material = MAT.hullDark; g.add(body);
  for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; const p = new THREE.Mesh(new THREE.BoxGeometry(R * .5, R * .3, R * .18), MAT.hull); p.position.set(M.cos(a) * R * .72, (i % 2 ? 1 : -1) * R * .2, M.sin(a) * R * .72); p.lookAt(0, p.position.y, 0); g.add(p) }
  const ring = new THREE.Mesh(new THREE.TorusGeometry(R * 1.3, R * .07, 8, 48), MAT.hullDark); ring.rotation.x = M.PI / 2; g.add(ring); B.ring = ring;
  const winR = new THREE.Mesh(new THREE.TorusGeometry(R * .82, R * .025, 6, 48), MAT.glowR); winR.rotation.x = M.PI / 2; g.add(winR);
  for (let i = 0; i < 6; i++) { const sp = new THREE.Mesh(new THREE.ConeGeometry(R * .08, R * .7, 6), MAT.hullDark); const a = i / 6 * TAU; sp.position.set(M.cos(a) * R * .95, R * .45, M.sin(a) * R * .95); sp.lookAt(sp.position.clone().multiplyScalar(2)); sp.rotateX(M.PI / 2); g.add(sp) }
  const mast = new THREE.Mesh(new THREE.CylinderGeometry(3, 5, R * 1.2, 8), MAT.hullDark); mast.position.y = R * 1.1; g.add(mast);
  const lamp = new THREE.Mesh(new THREE.SphereGeometry(5, 8, 6), MAT.glowR); lamp.position.y = R * 1.75; g.add(lamp); B.lamp = lamp;
  const eye = new THREE.Mesh(new THREE.SphereGeometry(R * .22, 16, 12), MAT.glowR); eye.position.set(0, -R * .1, R * .78); g.add(eye);
  const add = (kind, off, hp, r, name, obj) => { const pt = { kind, off, pos: b.pos.clone().add(off), wpos: null, hp, hpMax: hp, r, name, alive: true, team: 1, isBase: true, base: B, obj, cd: rnd(0, 1) }; pt.wpos = pt.pos; if (obj) { obj.position.copy(off); g.add(obj) } B.parts.push(pt); return pt };
  B.core = add('core', V3(0, -R * .1, R * .78), big ? 6000 : 2500, R * .35, b.name + ' Core', null);
  const nG = big ? 3 : 1, nT = big ? 6 : 3, nH = big ? 2 : 1;
  for (let i = 0; i < nG; i++) {
    const a = i / nG * TAU + .4, off = V3(M.cos(a) * R * 1.9, R * .35, M.sin(a) * R * 1.9), gg = new THREE.Group();
    const strut = new THREE.Mesh(new THREE.BoxGeometry(R * .9, 6, 6), MAT.hullDark); strut.position.set(-M.cos(a) * R * .5, -R * .1, -M.sin(a) * R * .5); strut.lookAt(0, 0, 0); gg.add(strut);
    gg.add(new THREE.Mesh(new THREE.CylinderGeometry(9, 12, 30, 10), MAT.hull));
    const orb = new THREE.Mesh(new THREE.SphereGeometry(10, 12, 10), MAT.glowC); orb.position.y = 22; gg.add(orb);
    const pt = add('gen', off.clone().add(V3(0, 22, 0)), big ? 900 : 650, 22, 'Shield Generator', null); gg.position.copy(off); g.add(gg); pt.obj = gg;
  }
  if (MODELS.turret_Laser_Doble) for (let i = 0; i < nT; i++) { const a = i / nT * TAU, t = MODELS.turret_Laser_Doble.clone(); t.scale.setScalar(big ? 11 : 9); add('tur', V3(M.cos(a) * R * 1.3, R * .12, M.sin(a) * R * 1.3), big ? 520 : 400, 16, 'Defence Turret', t) }
  for (let i = 0; i < nH; i++) {
    const a = M.PI + i * .9 - (nH - 1) * .45, hg = new THREE.Group();
    const box = new THREE.Mesh(new THREE.BoxGeometry(60, 34, 50), MAT.hullDark); hg.add(box);
    const mouth = new THREE.Mesh(new THREE.PlaneGeometry(44, 20), MAT.glowA); mouth.position.z = 25.5; hg.add(mouth);
    const off = V3(M.cos(a) * R * 2.1, -R * .3, M.sin(a) * R * 2.1); hg.lookAt(V3(M.cos(a), 0, M.sin(a)).multiplyScalar(-1)); hg.rotateY(M.PI);
    add('hangar', off, big ? 1200 : 800, 32, 'Fighter Hangar', hg);
  }
  B.shield = new THREE.Mesh(new THREE.SphereGeometry(R * 1.55, 32, 20), shellMat(0xff5a3a, 1)); g.add(B.shield);
  OBST.push({ pos: b.pos.clone(), r: R * .8, obj: g, base: B });
  return B;
}
const genAlive = B => B.parts.some(p => p.kind === 'gen' && p.alive);
function baseHit(pt, dmg, by, at) {
  const B = pt.base; if (!pt.alive || !B.alive) return;
  if (pt.kind === 'core' && genAlive(B)) { sparks(at, [1, .4, .3], 8); if (by && by.player) HUDS.shielded = .8; return }
  if (!(by && by.player) && by) return;
  pt.hp -= dmg; sparks(at, [1, .7, .4], 6); if (by && by.player) { B.aware = true; HUDS.hitMark = .15 }
  if (pt.hp > 0) return;
  pt.alive = false; if (GAME.tgt === pt) GAME.tgt = null;
  boom(pt.pos, pt.kind === 'core' ? 4 : 2, true); shockwave(pt.pos, pt.kind === 'core' ? 2 : .8, [1.3, .6, .3]); addTrauma(.35); sfx('bigboom', .7, pt.kind === 'core' ? .7 : 1, pt.pos);
  if (pt.obj) pt.obj.visible = false;
  if (pt.kind === 'gen') { const left = B.parts.filter(p => p.kind === 'gen' && p.alive).length; if (left) feed(`<b>Shield generator</b> down · ${left} left`); else { banner('Base Shields Down', 'Hit the core'); say('shields_down', true); B.shield.visible = false } gainXP(80); dropPod(pt.pos, 'cash', { v: 300 }) }
  else if (pt.kind === 'tur') { feed('<b>Turret</b> destroyed'); gainXP(40) }
  else if (pt.kind === 'hangar') { feed('<b>Hangar</b> destroyed · no more fighters'); gainXP(80); for (let i = 0; i < 3; i++) dropPod(pt.pos, 'com', { k: pick(['arms', 'parts', 'alloy']), q: 3 }) }
  else if (pt.kind === 'core') baseDestroyed(B);
}
function baseDestroyed(B) {
  B.alive = false; B.dying = 3.2; SAVE.bases = SAVE.bases || {}; SAVE.bases[B.b.id] = Date.now();
  const big = B.b.big, cash = big ? 9000 : 3500;
  SAVE.cash += cash; gainXP(big ? 1500 : 600); repAdd({ pir: big ? -15 : -10, coal: big ? 12 : 8 }); save();
  if (SAVE.mission && SAVE.mission.kind === 'raid' && SAVE.mission.base === B.b.id) setTimeout(completeMission, 2500);
  banner(`${B.b.name} Destroyed`, `+${fmt(cash)} credits · grab the loot`); say('cruiser_kill', true);
  for (let i = 0; i < (big ? 8 : 5); i++) dropPod(B.b.pos, 'com', { k: pick(['arms', 'parts', 'data', 'lux', 'gold']), q: 2 + M.floor(M.random() * 4) });
  dropPod(B.b.pos, 'mod', rollMod(big ? .6 : .35)); if (big) dropPod(B.b.pos, 'mod', rollMod(.5));
  if (big || M.random() < .5) { const r = rollWeapon(); r && dropPod(B.b.pos, 'wpn', r) }
  for (const s of SHIPS_LIVE) if (s.tag === 'base' && s.alive) s.tag = 'enc';
  for (const p of B.parts) p.alive = false; B.shield.visible = false;
  const o = OBST.find(o => o.base === B); if (o) o.r = 0;
}
function updBases(dt) {
  if (!CUR || !CUR.bases) return; const P = PLAYER;
  for (const B of CUR.bases) {
    if (B.dying > 0) { // chain of explosions, then the hulk breaks apart
      B.dying -= dt; if (M.random() < dt * 8) { const p = B.b.pos.clone().add(V3(rnd(-1, 1), rnd(-1, 1), rnd(-1, 1)).multiplyScalar(B.R)); boom(p, rnd(1.5, 3), M.random() < .5); sfx('boom', .5, rnd(.6, .9), p) }
      if (B.dying <= 0) { boom(B.b.pos, 6, true); shockwave(B.b.pos, 3, [1.4, .7, .3]); sfx('bigboom', 1, .5); addTrauma(.6); B.g.visible = false }
      continue;
    }
    if (!B.alive) continue;
    B.ring.rotation.z += dt * .1; B.shield.material.uniforms.t.value += dt; B.lamp.visible = (performance.now() / 600 | 0) % 2 === 0;
    if (!P || !P.alive) continue;
    const d = P.pos.distanceTo(B.b.pos);
    if (!B.aware && d < 4200) { B.aware = true; banner(B.b.name, 'Pirate base · knock out the shield generators'); say('hostile', true); const pk = spawnPack(B.b.pos.clone().add(V3(0, B.R * 1.5, B.R * 2.5)), B.b.big ? 4 : 3, 'pir', 'base', .6); for (const s of pk) s.tgt = P }
    if (!B.aware || d > 6000) continue;
    // turrets
    for (const t of B.parts) {
      if (t.kind !== 'tur' || !t.alive) continue; t.cd -= dt; if (t.cd > 0 || d > 1700) continue;
      t.cd = (B.b.big ? .85 : 1.15) * rnd(.85, 1.2);
      if (t.obj) t.obj.lookAt(P.pos);
      const tof = t.pos.distanceTo(P.pos) / BOLT_V, aim = _v2.copy(P.pos).addScaledVector(P.vel, tof), dir = _v3.copy(aim).sub(t.pos).normalize();
      dir.x += rnd(-.03, .03); dir.y += rnd(-.03, .03); dir.normalize();
      fireBolt(_v1.copy(t.pos).addScaledVector(dir, 20), dir, BOLT_V * .9, 1, 9 * DIFF().dmg, null, [1, .3, .2], 1.4); sfx('elaser', .4, .8, t.pos, .08);
    }
    // hangars launch fighters
    if (B.parts.some(p => p.kind === 'hangar' && p.alive) && (B.spawnT -= dt) <= 0) {
      B.spawnT = B.b.big ? 30 : 40;
      if (SHIPS_LIVE.filter(s => s.tag === 'base' && s.alive).length < (B.b.big ? 6 : 4)) { const h = B.parts.find(p => p.kind === 'hangar' && p.alive); const pk = spawnPack(h.pos.clone(), 2, 'pir', 'base', .55); for (const s of pk) s.tgt = P; feed('<b>Fighters</b> launching from the hangar') }
    }
  }
}
function baseBolt(b, step) { // bolts against base parts
  if (!CUR || !CUR.bases || b.team === 1) return false;
  for (const B of CUR.bases) {
    if (!B.alive || M.abs(B.b.pos.x - b.p.x) > B.R * 3 || M.abs(B.b.pos.z - b.p.z) > B.R * 3) continue;
    for (const pt of B.parts) { if (!pt.alive) continue; const t = segSphere(b.p, b.d, step, pt.pos, pt.r); if (t >= 0) { _v2.copy(b.p).addScaledVector(b.d, t); baseHit(pt, b.dmg, b.owner, _v2); return true } }
    if (genAlive(B)) { const t = segSphere(b.p, b.d, step, B.b.pos, B.R * 1.55); if (t >= 0 && b.p.distanceTo(B.b.pos) > B.R * 1.5) { _v2.copy(b.p).addScaledVector(b.d, t); sparks(_v2, [1, .45, .3], 5); return true } }
  }
  return false;
}
function baseTargets(out) { if (CUR && CUR.bases) for (const B of CUR.bases) if (B.alive && B.aware) for (const p of B.parts) if (p.alive && !(p.kind === 'core' && genAlive(B))) out.push(p) }
