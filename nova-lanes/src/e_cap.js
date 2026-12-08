
// ================= capital ships (fleet battle) =================
const CAPS = [];
const capPartMat = () => new THREE.MeshStandardMaterial({ color: 0x8090a0, metalness: .8, roughness: .35, emissive: 0x47d7ff, emissiveIntensity: .0 });
function buildCap(o) {
  const def = o.team === 1 ? { model: 'Imperial', tex: 'imperial_red', len: 560 } : { model: 'Insurgent', tex: 'insurgent_blue', len: 470 };
  const p = PROTO[def.model + def.len] || prepModel(def.model, def.len);
  const m = p.g.clone(true), mat = shipMat(def.tex);
  m.traverse(c => { if (c.isMesh) c.material = mat });
  const g = new THREE.Group(); g.add(m); g.position.copy(o.pos); g.lookAt(o.look); scene.add(g);
  const w = p.w, h = p.h, L = p.l;
  const c = { g, pos: g.position, q: g.quaternion, team: o.team, name: o.name, w, h, L, alive: true, parts: [], spheres: [], beamT: rnd(1, 3), dying: 0, vel: V3(), r: L * .5 };
  for (let i = 0; i < 5; i++) { const z = -L * .4 + i * L * .2; c.spheres.push({ off: V3(0, 0, z), r: (i === 4 ? .32 : .46) * w }) }
  const add = (kind, off, hp, obj, r) => { const pt = { kind, off, wpos: V3(), hp, hpMax: hp, r, obj, cap: c, team: o.team, alive: true, cd: rnd(0, 1), name: o.name }; if (obj) { obj.position.copy(off); g.add(obj) } c.parts.push(pt); return pt };
  // turrets along the deck
  const tg = MODELS.turret_Laser_Quad;
  const tPos = o.team === 1 ? [[.36, .44, .3], [-.36, .44, .3], [.38, .36, -.12], [-.38, .36, -.12]] : [[.3, .42, .26], [-.3, .42, .26], [.32, .4, -.18], [-.32, .4, -.18]];
  for (const [x, y, z] of tPos) { const t = tg.clone(); t.scale.setScalar(o.team === 1 ? 7 : 6); add('turret', V3(x * w, y * h, z * L), 380, t, 22) }
  if (o.team === 1) {
    // two shield generator domes
    for (const x of [-.2, .2]) {
      const dome = new THREE.Group();
      const base = new THREE.Mesh(new THREE.CylinderGeometry(20, 24, 14, 16), MAT.hullDark); dome.add(base);
      const ball = new THREE.Mesh(new THREE.SphereGeometry(18, 20, 12), new THREE.MeshStandardMaterial({ color: 0x223344, emissive: 0x47d7ff, emissiveIntensity: 1.6, metalness: .3, roughness: .2 })); ball.position.y = 16; dome.add(ball);
      add('shield', V3(x * w, h * .55, -L * .08), 520, dome, 26);
    }
    // reactor: a glowing core at the stern, sealed until the shields drop
    const rc = new THREE.Group();
    const core = new THREE.Mesh(new THREE.SphereGeometry(22, 20, 14), new THREE.MeshStandardMaterial({ color: 0x331a10, emissive: 0xff7a2a, emissiveIntensity: 2.2 })); rc.add(core);
    const cage = new THREE.Mesh(new THREE.TorusGeometry(28, 4, 8, 24), MAT.hullDark); rc.add(cage); const cage2 = cage.clone(); cage2.rotation.y = M.PI / 2; rc.add(cage2);
    c.reactor = add('reactor', V3(0, h * .05, -L * .52), 1400, rc, 30);
    // energy bubble over the reactor while shields are up
    c.bubble = new THREE.Mesh(new THREE.SphereGeometry(46, 24, 16), new THREE.MeshBasicMaterial({ color: new THREE.Color(0x47d7ff).multiplyScalar(1.4), transparent: true, opacity: .22, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
    c.bubble.position.copy(c.reactor.off); g.add(c.bubble);
  }
  // hangar glow (fighters launch from here)
  const hang = new THREE.Mesh(new THREE.PlaneGeometry(w * .3, h * .22), o.team === 1 ? MAT.glowR : MAT.glowC); hang.position.set(0, -h * .2, L * .1); hang.rotation.x = M.PI / 2; g.add(hang);
  c.hangar = V3(0, -h * .45, L * .1);
  CAPS.push(c);
  return c;
}
function capWorld(c, off, out) { return out.copy(off).applyQuaternion(c.q).add(c.pos) }
function capShieldsUp(c) { return c.parts.some(p => p.kind === 'shield' && p.alive) }
function hitPart(pt, dmg, by, at) {
  if (!pt.alive) return;
  const c = pt.cap;
  if (pt.kind === 'reactor' && capShieldsUp(c)) { sparks(at, [.4, .8, 1], 6); if (by && by.player) { HUDS.shielded = .8 } return }
  pt.hp -= dmg; sparks(at, [1, .7, .3], 6);
  if (by && by.player) { HUDS.hitMark = .15; sfx('caphit', .55, 1, at, .08) }
  const IL = BLIGHTS[bli = (bli + 1) % BLIGHTS.length]; if (IL.t <= 0) { IL.l.position.copy(at); IL.l.color.set(0xffa050); IL.l.intensity = 1400; IL.l.distance = 220; IL.t = .15 }
  if (pt.hp <= 0) {
    pt.alive = false; capWorld(c, pt.off, _v1);
    boom(_v1, pt.kind === 'reactor' ? 5 : 2.6, true);
    if (pt.obj) { pt.obj.visible = false }
    if (by && by.player) onPartKill(pt);
    if (pt.team === 1 && GAME.mode !== 'title') capLoot(pt);
    if (pt.kind === 'shield' && !capShieldsUp(c)) { if (c.bubble) c.bubble.visible = false; GAME.onShieldsDown && GAME.onShieldsDown(c) }
    if (pt.kind === 'reactor') capDie(c, by);
  }
}
function capDie(c, by) {
  c.dying = 6; GAME.onCapDie && GAME.onCapDie(c, by);
}
// bolts vs capital ships
function capHit(b, step) {
  for (const c of CAPS) {
    if (!c.alive || c.team === b.team) continue;
    if (b.p.distanceTo(c.pos) > c.L * .7 + step) continue;
    for (const pt of c.parts) {
      if (!pt.alive) continue; capWorld(c, pt.off, pt.wpos);
      const t = segSphere(b.p, b.d, step, pt.wpos, pt.r * (b.owner && b.owner.player ? 1.25 : 1));
      if (t >= 0) { _v2.copy(b.p).addScaledVector(b.d, t); hitPart(pt, b.dmg, b.owner, _v2); return true }
    }
    for (const s of c.spheres) {
      capWorld(c, s.off, _v3); const t = segSphere(b.p, b.d, step, _v3, s.r * .82);
      if (t >= 0) { _v2.copy(b.p).addScaledVector(b.d, t); sparks(_v2, b.c, b.big > 2 ? 14 : 5); if (b.big > 2) { puff(_v2, [1, .5, .15], 18, .9, 8) } return true }
    }
  }
  return false;
}
// keep fighters from flying through hulls
function capCollide(s) {
  for (const c of CAPS) {
    if (!c.alive && c.dying <= 0) continue;
    if (s.pos.distanceTo(c.pos) > c.L * .7) continue;
    for (const sp of c.spheres) {
      capWorld(c, sp.off, _v1); const d = s.pos.distanceTo(_v1), rr = sp.r * .8 + s.r;
      if (d < rr) { _v2.copy(s.pos).sub(_v1).normalize(); s.pos.copy(_v1).addScaledVector(_v2, rr); const vn = s.vel.dot(_v2); if (vn < 0) s.vel.addScaledVector(_v2, -vn * 1.6); if (s.player && -vn > 25) { damageShip(s, M.min(60, -vn * .35), null, s.pos); sfx('crash', .6) } }
    }
  }
}
function capAvoid(s, fw) {
  for (const c of CAPS) {
    if (!c.alive) continue; if (s.pos.distanceTo(c.pos) > c.L + 500) continue;
    for (const sp of c.spheres) {
      capWorld(c, sp.off, _v1); _v2.copy(_v1).sub(s.pos); const along = _v2.dot(fw); if (along < 0 || along > 380 + sp.r) continue;
      if (_v2.addScaledVector(fw, -along).length() < sp.r + 60) return { pos: _v1.clone() };
    }
  }
  return null;
}
function updCaps(dt) {
  for (let ci = CAPS.length - 1; ci >= 0; ci--) {
    const c = CAPS[ci];
    if (c.dying > 0) {
      c.dying -= dt; c.g.rotateZ(dt * .05); c.g.rotateX(dt * .02); c.pos.y -= dt * 8;
      if (M.random() < dt * 9) { capWorld(c, _v2.set(rnd(-.4, .4) * c.w, rnd(-.3, .5) * c.h, rnd(-.5, .5) * c.L), _v1); boom(_v1, rnd(1.5, 3.5), M.random() < .5) }
      if (c.dying <= 0) {
        boom(c.pos, 9, true); for (let i = 0; i < 8; i++) { capWorld(c, _v2.set(rnd(-.4, .4) * c.w, 0, rnd(-.5, .5) * c.L), _v1); boom(_v1, 5, false) }
        c.alive = false; scene.remove(c.g); CAPS.splice(ci, 1); addTrauma(.8);
      }
      continue;
    }
    if (c.bubble) c.bubble.material.opacity = .16 + .08 * M.sin(performance.now() / 300);
    // turrets
    for (const pt of c.parts) {
      if (!pt.alive) continue; capWorld(c, pt.off, pt.wpos);
      if (pt.kind === 'shield' && pt.obj) pt.obj.children[1].material.emissiveIntensity = 1.3 + .5 * M.sin(performance.now() / 200);
      if (pt.kind !== 'turret') continue;
      pt.cd -= dt; if (pt.cd > 0) continue;
      let best = null, bd = 1700 * 1700;
      for (const s of SHIPS_LIVE) { if (s.team === c.team || s.team === 2) continue; const d = s.pos.distanceToSquared(pt.wpos); if (d < bd) { bd = d; best = s } }
      if (!best) { pt.cd = .5; continue }
      pt.cd = c.team === 1 ? rnd(.55, .9) / DIFF().acc : rnd(.5, .8);
      const tof = M.sqrt(bd) / 600; _v1.copy(best.pos).addScaledVector(best.vel, tof * .85).add(_v2.set(rnd(-1, 1), rnd(-1, 1), rnd(-1, 1)).multiplyScalar(best.player ? 14 : 8));
      _v2.copy(_v1).sub(pt.wpos).normalize();
      if (pt.obj) { const lp = _v3.copy(_v1); pt.obj.parent.worldToLocal(lp); pt.obj.rotation.y = M.atan2(lp.x - pt.off.x, lp.z - pt.off.z) + (pt.yawOff || 0) }
      const dmg = c.team === 1 ? 12 * DIFF().dmg : 14;
      fireBolt(_v3.copy(pt.wpos).addScaledVector(_v2, 16), _v2, 600, c.team, dmg, null, c.team === 1 ? [1, .3, .2] : [.35, 1, .55], 2.2);
      sfx('cannon', .35, 1.1, pt.wpos, .1);
    }
    // broadside duel between the cruisers (big bolts, for show)
    c.beamT -= dt;
    if (c.beamT <= 0) {
      c.beamT = rnd(1.2, 2.6);
      const foe = CAPS.find(o => o.team !== c.team && o.alive && !o.dying);
      if (foe) {
        capWorld(c, _v2.set(rnd(-.3, .3) * c.w, c.h * .3, rnd(-.3, .3) * c.L), _v1);
        capWorld(foe, _v2.set(rnd(-.3, .3) * foe.w, rnd(-.2, .3) * foe.h, rnd(-.35, .35) * foe.L), _v3);
        _v2.copy(_v3).sub(_v1).normalize();
        fireBolt(_v1, _v2, 1200, c.team, 0, null, c.team === 1 ? [1, .25, .2] : [.3, 1, .5], 7);
        sfx('cannon', .5, .7, _v1);
      }
    }
  }
}
function clearCaps() { for (const c of CAPS) scene.remove(c.g); CAPS.length = 0 }
