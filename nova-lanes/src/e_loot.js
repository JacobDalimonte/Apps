
// ================= loot, cargo and mining (Freelancer cargo pods + tractor beam) =================
const COM = {
  scrap: { n: 'Salvaged Scrap', p: 45, c: [.75, .7, .62] },
  alloy: { n: 'Hull Alloys', p: 95, c: [.6, .75, .9] },
  arms: { n: 'Light Arms', p: 170, c: [1, .55, .3] },
  parts: { n: 'Engine Parts', p: 230, c: [1, .75, .3] },
  data: { n: 'Encrypted Data', p: 420, c: [.75, .5, 1] },
  iron: { n: 'Iron Ore', p: 30, c: [.7, .55, .45] },
  nio: { n: 'Niobium', p: 115, c: [.5, .85, .95] },
  gold: { n: 'Gold', p: 260, c: [1, .85, .3] },
  crys: { n: 'Void Crystals', p: 480, c: [.7, .4, 1] },
  food: { n: 'Food Rations', p: 60, c: [.6, .9, .5] },
  med: { n: 'Medical Supplies', p: 140, c: [.9, .95, 1] },
  lux: { n: 'Luxury Goods', p: 300, c: [1, .5, .8] },
  ion: { n: 'Ion Crystals', p: 210, c: [.6, .65, 1.6] },
};
// what each station pays (multiplier) and sells cheap: trade runs between systems pay off
const MARKET = {
  haven_st: { pay: { data: 1.35, crys: 1.2, iron: 1.15, arms: .8 }, sell: { food: .7, med: .85 } },
  freeport: { pay: { arms: 1.45, parts: 1.3, food: 1.5, med: 1.4 }, sell: { gold: .75, scrap: .6, lux: .8 } },
  veil_obs: { pay: { crys: 1.6, nio: 1.4, lux: 1.4, med: 1.2 }, sell: { data: .75, food: .8 } },
  tarsis_ref: { pay: { food: 1.6, med: 1.5, parts: 1.4, iron: 1.3, nio: 1.25, gold: 1.2 }, sell: { iron: .6, nio: .7, gold: .8 } },
  aurora_ex: { pay: { lux: 1.6, data: 1.5, gold: 1.45, crys: 1.4, ion: 1.6 }, sell: { lux: .8, food: .7, med: .75, parts: .85 } },
};
const SHIP_CARGO = { striker: 20, bob: 15, dispatcher: 15, challenger: 30, spitfire: 25, executioner: 25, omen: 40, pancake: 60, zenith: 25, insurgent: 50 };
const RAR = [{ n: 'Common', c: '#d8dee6', v: [.82, .86, .9], k: 4 }, { n: 'Rare', c: '#47a8ff', v: [.28, .6, 1], k: 8 }, { n: 'Epic', c: '#b78bff', v: [.7, .45, 1], k: 13 }, { n: 'Legendary', c: '#ffbf3c', v: [1, .75, .2], k: 20 }];
const MODS = { gun: 'Gun Coupler', shd: 'Shield Cell', hull: 'Armour Weave', eng: 'Thruster Tuning', mis: 'Warhead Core' };
const MOD_TXT = { gun: 'damage', shd: 'shields', hull: 'hull', eng: 'speed', mis: 'missile damage' };
if (!SAVE.cargo) SAVE.cargo = {}; if (!SAVE.mods) SAVE.mods = {};
const modPct = k => SAVE.mods[k] ? SAVE.mods[k].pct / 100 : 0;
const cargoUsed = () => Object.values(SAVE.cargo).reduce((a, b) => a + b, 0);
const cargoCap = () => (SHIP_CARGO[SAVE.ship] || 20) + 10 * (SAVE.upg.cargo || 0); // each Cargo Hold level adds 10 slots

// ----- pods -----
const PODS = [];
const podGeo = new THREE.CylinderGeometry(1.1, 1.1, 2.6, 10); const bandGeo = new THREE.TorusGeometry(1.15, .18, 6, 16);
const podMat = new THREE.MeshStandardMaterial({ color: 0x8a96a8, metalness: .8, roughness: .35 });
const bandMats = {};
function bandMat(c) { const k = c.join(); return bandMats[k] || (bandMats[k] = new THREE.MeshBasicMaterial({ color: new THREE.Color(c[0], c[1], c[2]).multiplyScalar(2), toneMapped: false })) }
function dropPod(p, kind, data) {
  if (PODS.length > 60) { const i = PODS.findIndex(o => !o.cache); if (i >= 0) { scene.remove(PODS[i].m); PODS.splice(i, 1) } }
  const c = kind === 'wpn' ? [1.6, .9, .2] : kind === 'mod' ? RAR[data.tier].v : kind === 'cash' ? [1, .85, .25] : COM[data.k].c;
  const g = new THREE.Group(); const body = new THREE.Mesh(podGeo, podMat); g.add(body);
  for (const y of [-.7, .7]) { const b = new THREE.Mesh(bandGeo, bandMat(c)); b.rotation.x = M.PI / 2; b.position.y = y; g.add(b) }
  g.scale.setScalar(kind === 'wpn' ? 1.8 : kind === 'mod' ? 1.5 : 1.1); g.position.copy(p).add(_v1.set(rnd(-6, 6), rnd(-6, 6), rnd(-6, 6)));
  scene.add(g);
  const o = { m: g, kind, data, c, v: V3(rnd(-1, 1), rnd(-1, 1), rnd(-1, 1)).multiplyScalar(rnd(4, 14)), spin: V3(rnd(-1, 1), rnd(-1, 1), rnd(-1, 1)), life: 120, pull: false };
  PODS.push(o); return o;
}
function lootFor(s) {
  const fac = s.fac, n = fac === 'dom' ? 2 : 1 + (M.random() < .5 ? 1 : 0);
  if (M.random() < .55) dropPod(s.pos, 'cash', { v: M.round(rnd(60, 160) / 10) * 10 });
  const tbl = fac === 'dom' ? ['alloy', 'alloy', 'data', 'parts'] : ['scrap', 'scrap', 'arms', 'parts', 'alloy'];
  for (let i = 0; i < n; i++) dropPod(s.pos, 'com', { k: pick(tbl), q: 1 + M.floor(M.random() * 3) });
  if (M.random() < (fac === 'dom' ? .14 : .09)) dropPod(s.pos, 'mod', rollMod(0));
}
function rollMod(boost) {
  const r = M.random() + boost; const tier = r > 1.12 ? 3 : r > .93 ? 2 : r > .65 ? 1 : 0;
  const k = pick(Object.keys(MODS)); const pct = RAR[tier].k + M.floor(rnd(0, 3));
  return { k, tier, pct, name: `${RAR[tier].n} ${MODS[k]}` };
}
function capLoot(pt) {
  capWorld(pt.cap, pt.off, _v2);
  const n = pt.kind === 'reactor' ? 10 : pt.kind === 'shield' ? 5 : 3;
  for (let i = 0; i < n; i++) dropPod(_v2, 'com', { k: pick(['alloy', 'parts', 'data', 'data', 'arms']), q: 2 + M.floor(M.random() * 4) });
  if (pt.kind !== 'turret') dropPod(_v2, 'mod', rollMod(pt.kind === 'reactor' ? .55 : .3));
  if (pt.kind === 'reactor') { const r = rollWeapon(); if (r) dropPod(_v2, 'wpn', r) }
  dropPod(_v2, 'cash', { v: pt.kind === 'reactor' ? 2500 : pt.kind === 'shield' ? 800 : 300 });
}
const tractorLine = new THREE.LineSegments(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({ color: new THREE.Color(.3, 1, .85).multiplyScalar(1.6), transparent: true, opacity: .6, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
tractorLine.frustumCulled = false; scene.add(tractorLine);
const trBuf = new Float32Array(16 * 6); tractorLine.geometry.setAttribute('position', new THREE.BufferAttribute(trBuf, 3).setUsage(THREE.DynamicDrawUsage));
let tractorSndT = 0;
function updPods(dt) {
  const P = PLAYER && PLAYER.alive ? PLAYER : null; let lines = 0;
  for (let i = PODS.length - 1; i >= 0; i--) {
    const o = PODS[i]; o.life -= dt;
    o.m.rotation.x += o.spin.x * dt; o.m.rotation.y += o.spin.y * dt;
    if (P) {
      const d = o.m.position.distanceTo(P.pos);
      const full = o.kind === 'com' && cargoUsed() >= cargoCap();
      if (!o.pull && d < 260 + SAVE.upg.eng * 20 && !full) { o.pull = true; if (tractorSndT <= 0) { sfx('tractor', .35); tractorSndT = 1.2; say('loot') } }
      if (o.pull) {
        _v1.copy(P.pos).sub(o.m.position).normalize(); o.v.lerp(_v1.multiplyScalar(60 + (260 - M.min(260, d)) * 1.2 + P.spd), 1 - M.exp(-dt * 4));
        if (lines < 16) { trBuf.set([P.pos.x, P.pos.y - P.h * .3, P.pos.z, o.m.position.x, o.m.position.y, o.m.position.z], lines * 6); lines++ }
        if (d < P.r + 3) { collect(o); scene.remove(o.m); PODS.splice(i, 1); continue }
      } else o.v.multiplyScalar(M.exp(-dt * .4));
      if (full && d < 200 && !o.warned) { o.warned = true; banner('Cargo Hold Full', 'Sell at a station or upgrade your ship'); say('full') }
    }
    o.m.position.addScaledVector(o.v, dt);
    if (M.random() < dt * 3) emit(o.m.position, null, .5, 3.5, 5, [o.c[0] * .9, o.c[1] * .9, o.c[2] * .9], .5);
    if (o.life <= 0) { scene.remove(o.m); PODS.splice(i, 1) }
  }
  // ore-rich rocks glint with their ore colour so you can spot them
  if (P && CUR) for (const F of CUR.fields) { if (F.f.pos.distanceToSquared(P.pos) > (F.f.r + 1800) ** 2) continue; for (const rk of F.rocks) { if (!rk.rich || rk.gone || M.random() > dt * 5) continue; if (rk.p.distanceToSquared(P.pos) > 1500 * 1500) continue; _v2.set(rnd(-1, 1), rnd(-1, 1), rnd(-1, 1)).normalize().multiplyScalar(rk.s * .95).add(rk.p); emit(_v2, null, rnd(.4, .9), rk.s * .12, rk.s * .2, [rk.richC[0] * 2, rk.richC[1] * 2, rk.richC[2] * 2], 1) } }
  tractorSndT -= dt;
  tractorLine.geometry.setDrawRange(0, lines * 2); tractorLine.geometry.attributes.position.needsUpdate = true; tractorLine.material.opacity = .45 + .25 * M.sin(performance.now() / 70);
}
function collect(o) {
  sfx('pickup', .5, rnd(.95, 1.08));
  if (o.kind === 'cash') { SAVE.cash += o.data.v; feed(`<b>+${o.data.v} cr</b> Credit chip`) }
  else if (o.kind === 'com') { const room = cargoCap() - cargoUsed(), q = M.min(room, o.data.q); if (q > 0) { SAVE.cargo[o.data.k] = (SAVE.cargo[o.data.k] || 0) + q; feed(`<b>+${q}</b> ${COM[o.data.k].n}`) } }
  else if (o.kind === 'wpn') collectWeapon(o.data);
  else if (o.kind === 'mod') {
    const m = o.data, cur = SAVE.mods[m.k];
    if (!cur || m.pct > cur.pct) { SAVE.mods[m.k] = m; banner(`${m.name}`, `Equipped: +${m.pct}% ${MOD_TXT[m.k]}`); sfx('alert', .55); say('mod'); applyMods() }
    else { const v = 150 * (m.tier + 1); SAVE.cash += v; feed(`<b>+${v} cr</b> Sold spare ${m.name}`) }
  }
  save();
}
function applyMods() { if (!PLAYER) return; const st = playerStats(); const f = PLAYER.hp / PLAYER.hpMax; PLAYER.shMax = st.sh; PLAYER.hpMax = st.hp; PLAYER.hp = M.min(st.hp, st.hp * f) }
// salvage caches: wreckage left drifting around each system, worth a detour
function spawnCaches(id) {
  const pts = [];
  for (const F of CUR.fields) for (let i = 0; i < 2; i++) { const a = rnd(0, TAU); pts.push(F.f.pos.clone().add(V3(M.cos(a) * F.f.r * rnd(.3, .9), rnd(-80, 80), M.sin(a) * F.f.r * rnd(.3, .9)))) }
  for (const L of CUR.lanes) { const p = L.ln.a.clone().lerp(L.ln.b, rnd(.3, .7)); pts.push(p.add(V3(rnd(-1, 1), 0, rnd(-1, 1)).normalize().multiplyScalar(rnd(700, 1400)))) }
  for (const g of CUR.gates) pts.push(g.exit.clone().add(V3(rnd(-900, 900), rnd(-120, 120), rnd(-900, 900))));
  const tbl = ['scrap', 'scrap', 'alloy', 'parts', 'arms', 'data'];
  for (const p of pts.sort(() => M.random() - .5).slice(0, 4)) {
    const n = 2 + (M.random() < .5 ? 1 : 0);
    for (let i = 0; i < n; i++) {
      const roll = M.random(), wr = roll < .05 ? rollWeapon() : null, o = wr ? dropPod(p, 'wpn', wr) : roll < .14 ? dropPod(p, 'mod', rollMod(.2)) : roll < .4 ? dropPod(p, 'cash', { v: M.round(rnd(150, 400) / 10) * 10 }) : dropPod(p, 'com', { k: pick(tbl), q: 2 + M.floor(M.random() * 3) });
      o.cache = true; o.life = 1e9; o.v.multiplyScalar(.15); o.m.scale.multiplyScalar(1.4);
    }
  }
}
function clearPods() { for (const o of PODS) scene.remove(o.m); PODS.length = 0 }

// ----- mining: shoot asteroids; ore-rich rocks glow and drop the good stuff -----
const ORE = { 'Mother Lode': ['iron', 'nio', 'gold', 'gold'], 'Glitter Belt': ['nio', 'gold', 'crys'], "Jeweller's Ring": ['gold', 'crys', 'crys'], 'Hollow Rocks': ['iron', 'gold'], 'Warship Graveyard': ['scrap', 'alloy', 'parts', 'data'], 'Kessler Belt': ['iron', 'iron', 'nio'], 'Ember Field': ['nio', 'gold', 'iron'], 'Slag Drift': ['iron', 'gold'], 'Shroud Rocks': ['nio', 'crys', 'crys'], 'Debris Field': ['scrap', 'alloy'] };
function markRich(F) { // ~15% of rocks carry glowing ore veins
  const tbl = ORE[F.f.name] || ['iron'], rc = COM[tbl[tbl.length - 1]].c;
  for (const rk of F.rocks) { rk.field = F.f.name; if (M.random() < .15) { rk.rich = true; rk.richC = rc; rk.im.setColorAt(rk.i, new THREE.Color(rc[0] * 1.6 + .4, rc[1] * 1.6 + .4, rc[2] * 1.6 + .4)) } else rk.im.setColorAt(rk.i, new THREE.Color(1, 1, 1)) }
  for (const rk of F.rocks) if (rk.im.instanceColor) rk.im.instanceColor.needsUpdate = true;
}
