
// ================= MATCH =================
let G = null, paused = false, loadTok = 0;
const inp = {sx: 0, sy: 0, sm: 0, fire: 0, boost: 0, hb: 0, rk: 0, mn: 0, back: 0}, kb = {};
const ext = () => (AR.shape === 'city' ? 40 : AR.shape === 'circle' ? AR.R : M.min(AR.hx, AR.hz));
function shuffle(a) { for (let i = a.length - 1; i > 0; i--) { const j = M.random() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]] } return a }
function clearMatch() {
 if (!G) return; for (const c of G.cars) { SC.remove(c.mesh); if (c.tagEl) c.tagEl.remove() } for (const h of G.hulks || []) SC.remove(h); wClear(); PADD.clear(); PSMK.clear(); PFX.clear(); PFLM.clear(); skClear(); for (const d of DEB) d.t = 0; kfxClear(); $('feed').innerHTML = ''; $('tags').innerHTML = ''; $('intro').classList.remove('on'); $('app').classList.remove('intro'); $('cmb').classList.add('hide'); G = null }
async function aiCar(tier, k, name, col, arc) {
 const T = AIT[clamp(tier, 0, 3)], i = arc ? pick(IDS) : pick(T.cars.filter(k => !CARS[k].off)), u = up0(); for (const key in u) u[key] = clamp(T.up + (M.random() < .4 ? 1 : 0) - (M.random() < .3 ? 1 : 0), 0, UPG.find(q => q.k === key).max);
 const cs = cos0(i); cs.paint = col || pick(PAINT); cs.stripe = M.random() < .5 ? (1 + (M.random() * 3 | 0)) : 0; cs.decal = pick(['', 'num', 'flames', 'check', '']); cs.glow = tier >= 2 && M.random() < .5 ? pick(GLOW.slice(1)) : ''; cs.roof = pick(['', '', 'wing', 'bar', 'rack']); cs.front = pick(['', 'bull', 'plow', '']); cs.rim = pick(['', '', '#16181b', '#f2f2f2']);
 const svv = tier >= 3 && M.random() < .35 ? 100 : M.min(100, tier * 25 + (M.random() < .4 ? 25 : 0)), sv = [svv, svv, svv, svv];
 return {i, u, cs, sv, ff: svv >= 100 ? 1 : 0, gunK: 'mini', lo: loRand(i, tier), tier, name, col: cs.paint, style: pick(STYLES), skill: T.skill, aggr: T.aggr}
}
async function startMatch(o) {
 const tok = ++loadTok; audio(); if (!o.demo) { await loadScreen({art: ARENAS[o.arena].id, name: ARENAS[o.arena].name, mode: MODES[o.mode].n + (o.ev ? ' · ' + o.ev[2] : o.arcade !== undefined ? ' · Arcade' : ''), t: 'Building the arena'}); if (tok !== loadTok) return }
 clearMatch(); if (!o.demo) hideAll(); paused = false; $('hud').classList.add('hide'); $('ctl').classList.add('hide');
 const A = ARENAS[o.arena], guns = MODES[o.mode].guns; buildArena(A);
 const drivers = shuffle(DRV.slice()), tier = o.tier ?? 0, n = o.mode === 'survival' ? 3 : o.n;
 const specs = []; if (o.boss) { const bi = CARS.findIndex(c => c.name === o.boss.car), sp = await aiCar(tier, 0, o.boss.name, '#2a2d33', false); sp.i = bi; for (const key in sp.u) sp.u[key] = M.min(UPG.find(q => q.k === key).max, 2 + tier); const cs = cos0(bi); cs.paint = ['#5a1a14', '#1e2a14', '#14181e', '#2a0a0a'][tier] || '#14181e'; cs.stripe = 2; cs.sc = '#ff2a1a'; cs.glow = '#ff2a1a'; cs.decal = 'flames'; cs.front = 'plow'; cs.rim = '#16181b'; sp.cs = cs; sp.col = cs.paint; sp.sv = [100, 100, 100, 100]; sp.ff = 0; sp.lo = {hood: pick(['hmg', 'mini', 'shred']), roof: pick(['mortar', 'tgun', 'lturret', 'rkpod']), rear: 'mines', bump: 'plow', fin: 'blk', lv: {hood: M.min(2, tier), roof: M.min(2, tier), rear: M.min(2, tier), bump: M.min(2, tier)}, vl: {hood: 2, roof: 2, rear: 2, bump: 2}}; sp.style = 'ram'; sp.skill = M.min(1, sp.skill + .1); sp.aggr = 1; sp.boss = 1; specs.push(sp) }
 for (let k = 0; k < n; k++) { const sp = await aiCar(o.mode === 'survival' ? 0 : tier, k, drivers[k][0], drivers[k][1], o.arcade !== undefined); if (o.arcade !== undefined) { for (const key in sp.u) sp.u[key] = M.min(sp.u[key], 2); sp.skill *= .82; sp.aggr *= .78 } specs.push(sp) }
 const ARCU = () => ({engine: 2, armor: 2, tires: 2, spikes: 1, exhaust: 2, susp: 2, guns: 2, rockets: 0, special: 2, turbo: 2});
 const me = o.demo ? null : o.arcade !== undefined ? {i: o.arcade, u: ARCU(), cs: S.cos[o.arcade], gunK: 'mini', lo: loOf(o.arcade)} : {i: S.car, u: S.up[S.car], cs: S.cos[S.car], gunK: 'mini', lo: loOf(S.car)}; if (me) { me.sv = S.sv[me.i].slice(); me.ff = S.ff[me.i] }
 let done = 0; const tot = specs.length + (me ? 1 : 0) + 1, prog = () => { if (tok !== loadTok) return; done++; showLoad(.1 + done / tot * .8, 'Loading cars ' + done + ' of ' + tot) };
 let models;
 try { models = await Promise.all([me ? carModel(me.i, {up: me.u, cos: me.cs, sv: me.sv, ff: me.ff, gun: guns ? me.gunK : '', lo: me.lo, idx: 7}).then(m => (prog(), m)) : null, ...specs.map((s, k) => carModel(s.i, {up: s.u, cos: s.cs, sv: s.sv, ff: s.ff, gun: guns ? s.gunK : '', lo: s.lo, idx: k + 11}).then(m => (prog(), m)))]) }
 catch (e) { console.error(e); if (o.demo) return; if (tok === loadTok) { showLoad(0, ''); hideLoad(); modal('<h2>Could Not Load</h2><p>The cars did not download. Check the connection and try again.</p>'); toTitle() } return }
 if (tok !== loadTok) return;
 G = {mode: o.mode, o, arena: A, guns, cars: [], t: 0, state: 'intro', introT: o.demo ? 0 : 3.4, introT0: 3.4, cd: 3, demo: !!o.demo, diff: o.diff ?? S.q.diff, tier, wrecks: 0, dealt: 0, props: 0, wave: 0, waveT: 0, hulks: [], limit: o.mode === 'derby' ? 180 : 150, sd: 0, lock: null, spawnQ: [], won: 0, ended: 0, me: null};
 const R0 = ext() * .58, N = specs.length + (me ? 1 : 0);
 const place = (k) => { const a = M.PI / 2 + k / N * TAU, x = M.cos(a) * R0, z = M.sin(a) * R0 * (AR.shape === 'rect' ? AR.hz / AR.hx : 1); return {x, z, h: M.atan2(z, -x)} };
 let slot = 0;
 if (me) { const p = place(slot++); G.me = mkCar(me.i, {me: 1, name: 'You', model: models[0], up: me.u, sv: me.sv, guns, gunK: me.gunK, lo: me.lo, col: me.cs.paint, easy: o.arcade !== undefined, ...p}); G.cars.push(G.me) }
 specs.forEach((s, k) => { if (o.mode === 'survival') return; const p = place(slot++); const ca = mkCar(s.i, {name: s.name, model: models[k + 1], up: s.u, sv: s.sv, guns, gunK: s.gunK, lo: s.lo, col: s.col, ai: mkAI(s), ...p}); if (o.arcade !== undefined) { ca.ai.wpT += 3; ca.ai.spT += 4 } if (s.boss) { bossify(ca, tier); ca.name = o.boss.title } G.cars.push(ca) });
 if (o.mode === 'survival') { G.wave = 0; G.waveT = null; G.pend = 0 }
 // burnt-out hulks from last week, built from the cars already loaded
 const hn = IS_PHONE ? 0 : M.min(A.hulks, specs.length); for (let k = 0; k < hn; k++) { const md = await carModel(specs[k].i, {cos: Object.assign(cos0(specs[k].i), {paint: '#3a2a22'}), up: up0(), gun: ''}); if (tok !== loadTok) return;
  md.body.traverse(n => { if (n.isMesh) { const ms = Array.isArray(n.material) ? n.material : [n.material]; ms.forEach(m => { if (m.color) m.color.multiplyScalar(.22).lerp(new THREE.Color('#2a1c14'), .5); if (m.emissive) m.emissiveIntensity = 0; m.roughness = 1; m.metalness = .1 }) } });
  for (let t = 0; t < 30; t++) { const a = rnd(TAU), r = ext() - (A.bank || 3) - 2.5, x = M.cos(a) * r, z = M.sin(a) * r * (AR.shape === 'rect' ? AR.hz / AR.hx : 1); if (inLava(x, z) || hRamp(x, z) > 0 || STAT.some(s => (s.x - x) ** 2 + (s.z - z) ** 2 < 30) || M.abs(a - M.PI / 2) < .5) continue;
   const h = a + M.PI / 2 + rnd(-.4, .4); md.root.position.set(x, hgt(x, z) - .1, z); md.root.rotation.set(rnd(-.08, .08), h, M.random() < .3 ? M.PI : rnd(-.1, .1), 'YZX'); if (md.root.rotation.z > 3) md.root.position.y += 1.3;
   const L = (md.root.userData.meta.L || 2.5) * .9; for (const s of [-1, 1]) STAT.push({x: x + M.cos(h) * L * .5 * s, z: z - M.sin(h) * L * .5 * s, r: 1.15, h: 2}); SC.add(md.root); G.hulks.push(md.root); break } }
 drawMiniBase(); buildProps(A); buildPickups(guns);
 G.camYaw = G.me ? G.me.h : 0; cam.x = 0; cam.y = 30; cam.z = 60;
 if (G.demo) { if (!BOOT) hideLoad() } else loadDone(); $('app').classList.toggle('derby', !guns);
 if (!G.demo) { $('hud').classList.remove('hide'); $('ctl').classList.toggle('hide', false); stickLayout(); introCard(1, o, A); music('race'); S.st.matches++; save() }
 else { G.state = 'run'; for (const c of G.cars) c.ai && (c.ai.calm = 1) }
 tagsBuild();
}
// a boss: the truck grows by half, weighs four times as much, carries six to ten times the armour and hits much harder
function bossify(c, tier) { const K = 1.5; c.boss = 1; c.mesh.scale.setScalar(K); c.L *= K; c.Wd *= K; c.Hh *= K; c.m *= 3; c.I *= 3 * K * K; c.hp = c.hpMax = c.hpMax * (2.3 + tier * 1.1); c.ph = Object.assign({}, c.ph, {gun: c.ph.gun * (1 + tier * .15), ram: (c.ph.ram || 1) * (1.4 + tier * .25), vmax: c.ph.vmax * .92}); c.bossName = c.name; G.boss = c;
 c.mesh.traverse(n => { if (n.isMesh && n.material && !Array.isArray(n.material) && n.material.emissive && n.material.emissiveIntensity > .3) { n.material = n.material.clone(); n.material.emissive.set('#ff2a1a') } }) }
// the title card that plays over the intro sweep: letterbox bars, the round, the event and the arena
function introCard(on, o, A) { const el = $('intro'); $('app').classList.toggle('intro', !!on); if (!on) { el.classList.remove('on'); return } const ev = o.ev, boss = o.boss;
 const top = boss ? '☠ Boss Fight' : ev ? (TIERS[ev[0]].n + ' · Round ' + (ev[1] + 1)) : o.arcade !== undefined ? 'Arcade' : 'Quick Match';
 $('inTop').textContent = top; $('inName').textContent = boss ? boss.title : ev ? ev[2] : MODES[o.mode].n; $('inSub').textContent = (boss ? boss.name + ' · ' : '') + MODES[o.mode].n + ' · ' + A.name;
 el.classList.toggle('boss', !!boss); el.classList.remove('on'); void el.offsetWidth; el.classList.add('on') }
function mkAI(s) { return {style: s.style, skill: s.skill, aggr: s.aggr, tg: null, rt: 0, rev: 0, st: 0, rkT: rnd(4, 9), mnT: rnd(3, 6), fireT: 1.5, wpT: rnd(4, 8), spT: rnd(9, 15), seed: rnd(100), wob: 0} }
function spawnWave() {
 G.wave++; const w = G.wave, n = M.min(1 + M.ceil(w * .7), 7), tier = M.min(3, (w - 1) / 3 | 0); say('WAVE ' + w, 2, 'good'); announce('wave ' + M.min(20, w)); sub(n + ' cars incoming');
 if (G.me && w > 1) { G.me.hp = M.min(G.me.hpMax, G.me.hp + G.me.hpMax * .25); G.me.rk = M.max(G.me.rk, 2); G.me.mn = M.max(G.me.mn, 2); popTxt(G.me, 'PIT CREW +25%', '#3fdc6a') }
 // the field is cleared of old wrecks first
 for (const c of G.cars.filter(c => !c.alive && !c.me)) { SC.remove(c.mesh); if (c.tagEl) c.tagEl.remove() } G.cars = G.cars.filter(c => c.alive || c.me);
 for (let k = 0; k < n; k++) G.spawnQ.push({t: k * 1.4, tier, k});
}
async function spawnOne(q) {
 const g0 = G; g0.pend++; const d = pick(DRV), s = await aiCar(q.tier, q.k, d[0], d[1], G.o.arcade !== undefined); if (G.o.arcade !== undefined) { s.skill *= .82; s.aggr *= .78 } let model;
 try { model = await carModel(s.i, {up: s.u, cos: s.cs, sv: s.sv, ff: s.ff, gun: s.gunK, lo: s.lo, idx: G.wave * 10 + q.k}) } catch (e) { g0.pend--; return }
 g0.pend--; if (!G || G !== g0 || G.state === 'over') return; const a = rnd(TAU), r = ext() - (AR.bank || 0) - 6, x = M.cos(a) * r, z = M.sin(a) * r * (AR.shape === 'rect' ? AR.hz / AR.hx : 1);
 const c = mkCar(s.i, {name: s.name, model, up: s.u, sv: s.sv, guns: 1, gunK: s.gunK, lo: s.lo, col: s.col, ai: mkAI(s), x, z, h: M.atan2(z, -x)}); c.ai.aggr = M.min(1, .55 + G.wave * .06); c.ai.skill = M.min(c.ai.skill, .4 + G.wave * .06); c.ph = Object.assign({}, c.ph, {gun: c.ph.gun * M.min(1, .55 + G.wave * .07)}); c.hp = c.hpMax = c.hpMax * M.min(1, .6 + G.wave * .06); c.shield = 1.5; c.ai.wpT = G.t + rnd(3, 6); c.ai.spT = G.t + rnd(8, 14); G.cars.push(c); tagOne(c); dust(x, c.y, z, 14, 1.4) }

// ================= AI DRIVERS =================
function pickTarget(c) {
 let best = null, bs = 1e9; const onMe = G.cars.filter(o => o.ai && o.alive && o.ai.tg && o.ai.tg.me).length;
 for (const o of G.cars) { if (o === c || !o.alive) continue; if (G.mode === 'survival' && !o.me) continue; const d = M.hypot(o.x - c.x, o.z - c.z);
  let s = d + rnd(12); if (o.me) s -= (6 + 10 * G.diff) * c.ai.aggr - (onMe >= (G.o.arcade !== undefined ? 1 : 1 + G.diff) ? 45 : 0); if (c.lastHit && c.lastHit.by === o && G.t - c.lastHit.t < 8) s -= 22; s -= (1 - o.hp / o.hpMax) * 14;
  if (s < bs) { bs = s; best = o } } return best }
function aiThink(c, dt) {
 if (G.mode === 'city') return cityThink(c, dt);
 const ai = c.ai, ip = c.inp; ip.fire = 0; ip.boost = 0; ip.hb = 0; if (!c.alive) return;
 if (G.state !== 'run') { ip.thr = 0; ip.steer = 0; return }
 ai.rt -= dt; if (ai.rt <= 0 || !ai.tg || !ai.tg.alive) { ai.tg = pickTarget(c); ai.rt = rnd(3, 6) }
 const t = ai.tg, f = fwd(c, _f), v = M.hypot(c.vx, c.vz); if (!t) { ip.thr = .4; ip.steer = .3; return }
 const dx = t.x - c.x, dz = t.z - c.z, d = M.hypot(dx, dz), lead = clamp(d / 22, 0, 1.1) * ai.skill;
 let gx = t.x + t.vx * lead, gz = t.z + t.vz * lead;
 if (ai.fixGo) { ai.fixT -= dt; if (ai.fixT <= 0 || ai.fixGo.t > 0 || c.hp > c.hpMax * .6) ai.fixGo = null; else { gx = ai.fixGo.x; gz = ai.fixGo.z } }
 // ram their side when we can: aim a little off their centre toward the nearer flank
 if (ai.style === 'ram' && d < 25) { const ts = side(t, _s), sgn = M.sign((c.x - t.x) * ts.x + (c.z - t.z) * ts.z) || 1; gx += ts.x * sgn * 1.2; gz += ts.z * sgn * 1.2 }
 const look = M.max(7, v * .9), ax = c.x + f.x * look, az = c.z + f.z * look;
 if (sdf(ax, az) < 3 + v * .12 && d > 8) { gx = lerp(gx, 0, .7); gz = lerp(gz, 0, .7) }
 if (inLava(ax, az)) { const sd = side(c, _s); gx = c.x + sd.x * 12; gz = c.z + sd.z * 12 }
 for (const o of STAT) { const ox = o.x - c.x, oz = o.z - c.z, along = ox * f.x + oz * f.z; if (along < 0 || along > look + 3) continue; const lat = -ox * f.z + oz * f.x; if (M.abs(lat) < o.r + c.Wd + 1 && M.hypot(gx - c.x, gz - c.z) > along) { const sd = side(c, _s), s2 = lat > 0 ? 1 : -1; gx = c.x + f.x * along + sd.x * s2 * (o.r + 4); gz = c.z + f.z * along + sd.z * s2 * (o.r + 4) } }
 const ang = angN(M.atan2(-(gz - c.z), gx - c.x) - c.h);
 if (ai.rev > 0) { ai.rev -= dt; ip.thr = -1; ip.steer = ai.revS; }
 else if (M.abs(ang) > 2.1 && d < 16 && ai.style !== 'speed' && G.mode !== 'survival' || (ai.style === 'tank' && M.abs(ang) > 2.4 && d < 22)) { // back into them, derby style
  const ra = angN(ang - M.PI); ip.thr = -1; ip.steer = clamp(ra * 2, -1, 1) }
 else { ip.thr = (M.abs(ang) > 1.4 && v > 14) ? .3 : 1; ip.steer = clamp(ang * 2.4, -1, 1); if (M.abs(ang) > 1.2 && v > 10 && ai.skill > .6) ip.hb = 1 }
 ip.steer = clamp(ip.steer + M.sin(G.t * 1.7 + ai.seed) * (1 - ai.skill) * .35, -1, 1);
 if (ai.calm && G.demo) ip.thr *= .9;
 if (ip.thr > .5 && v < 1.2) { ai.st += dt; if (ai.st > .9) { ai.rev = rnd(.8, 1.3); ai.revS = -M.sign(ang || 1); ai.st = 0 } } else ai.st = M.max(0, ai.st - dt);
 if (M.abs(ang) < .14 && d > 9 && d < 45 && c.tank > 1.2 && (ai.style === 'speed' || ai.style === 'ram' || M.random() < .02)) ip.boost = 1;
 if (G.guns && !G.demo || G.guns && G.demo) {
  const aimOK = M.abs(ang) < (ai.style === 'gun' ? .32 : .22) && d < (c.gun && c.gun.beam ? c.gun.range : 70);
  if (aimOK && (ai.fireT -= dt) < 2.2 * ai.aggr) { ip.fire = 1; if (ai.fireT < 0) ai.fireT = rnd(2.5, 4) }
  aiWeapons(c, ai, t, d, ang);
  if (c.mn > 0 && G.t > ai.mnT) { for (const o of G.cars) { if (o === c || !o.alive) continue; const [u, vv] = toLocal(c, o.x, o.z); if (u < -2 && u > -14 && M.abs(vv) < 3) { dropMine(c); ai.mnT = G.t + rnd(4, 8) / ai.aggr; break } } }
 }
}

// ================= PLAYER INPUT =================
function playerInput(c) {
 const ip = c.inp; let st = 0, th = 0;
 if (inp.sm > .12) { // the stick: up drives, down reverses, sideways steers; any forward-ish push still drives
  const a = M.atan2(inp.sx, -inp.sy), m = clamp((inp.sm - .12) / .7, 0, 1);
  // steering feel: Gentle reaches full lock only with the stick pushed fully sideways, and small pushes barely turn; Sharp is the old feel
  const SF = [[1.75, 1.8], [1.4, 1.5], [1.05, 1.25]][S.set.steer ?? 1] || [1.4, 1.5];
  if (M.abs(a) < 2.0) { th = m; st = clamp(a / SF[0], -1, 1) } else { th = -m; st = -clamp(angN(M.sign(a) * M.PI - a) / (SF[0] * .86), -1, 1) }
  st = M.sign(st) * M.pow(M.abs(st), SF[1]) }
 if (GP.on && (inp.gpS || inp.gpT)) { st = inp.gpS; th = clamp(inp.gpT, -1, 1) }
 const kL = kb.ArrowLeft || kb.a, kR = kb.ArrowRight || kb.d, kU = kb.ArrowUp || kb.w, kD = kb.ArrowDown || kb.s;
 if (kL || kR || kU || kD) { st = (kR ? 1 : 0) - (kL ? 1 : 0); th = (kU ? 1 : 0) - (kD ? 1 : 0) }
 ip.thr = th; ip.steer = -st; ip.hb = inp.hb || kb.x || kb.Control ? 1 : 0; ip.boost = inp.boost || kb.Shift ? 1 : 0; ip.fire = (inp.fire || kb.f) && G.guns ? 1 : 0;
 // forward guns always fire on their own when a car is in your sights
 if (G.guns && !ip.fire && S.set.afH !== 0 && lockOn(c, AIM_ARC, GUN_RANGE * .85)) { ip.fire = 1; G.afT = .25 }
 const sec = !!(inp.sp || inp.gpSp || kb[' '] || kb.e || kb.r); ip.roof = c.roofW && G.guns ? (sec || (S.set.afR !== 0 && !!turretTarget(c, c.roofW.range || 50))) : 0;
 if (G.guns && c.rearW && S.set.afB !== 0 && (c.rearCD || 0) <= 0 && rearWants(c)) rearFire(c);
 if ((inp.rk || kb.q) && G.guns) { if (!rearFire(c) && inp.rk) sfx.click(); inp.rk = 0; inp.rkC = 0; kb.q = 0 }
 if (inp.aoe || kb.g) { if (!shockwave(c) && inp.aoe) sfx.click(); inp.aoe = 0; kb.g = 0 }
 if (!c.roofW && sec && !c.secWas && G.guns) { if (!special(c) && c.spCD > 0 && inp.sp) { sfx.click() } } c.secWas = sec;
 if (c.boost && !c.wasB) sfx.turbo(); c.wasB = c.boost;
}

// ================= CAMERA =================
const cam = {x: 0, y: 30, z: 60, sh: 0, mode: 1, lx: 0, ly: 0, lz: 0};
function shake(k) { cam.sh = M.max(cam.sh, k * (S.set.shake ? 1 : .25)) }
// adjustable camera: mouse wheel or pinch zooms, drag (mouse, or two fingers) swings round the car and tilts up and down; it all sticks except the swing, which eases back behind the car
const camAdj = {orb: 0, idle: 9};
{ const zc = v => clamp(v, .55, 2.4), hc = v => clamp(v, -1.2, 4);
 const z = (k) => { S.set.camZ = zc((S.set.camZ || 1) * k); camAdj.save = 1 }, h = (d) => { S.set.camH = hc((S.set.camH || 0) + d); camAdj.save = 1 };
 cv.addEventListener('wheel', e => { if (!G || G.demo) return; e.preventDefault(); if (e.shiftKey || e.ctrlKey) h(-M.sign(e.deltaY) * .3); else z(e.deltaY > 0 ? 1.1 : 1 / 1.1) }, {passive: false});
 let md = null; cv.addEventListener('pointerdown', e => { if (e.pointerType === 'mouse' && G && !G.demo) { md = {x: e.clientX, y: e.clientY}; try { cv.setPointerCapture(e.pointerId) } catch (_) {} } });
 cv.addEventListener('pointermove', e => { if (!md || e.pointerType !== 'mouse') return; const dx = e.clientX - md.x, dy = e.clientY - md.y; md = {x: e.clientX, y: e.clientY}; camAdj.orb = angN(camAdj.orb - dx * .008); camAdj.idle = 0; h(dy * .015) });
 cv.addEventListener('pointerup', () => { md = null }); cv.addEventListener('dblclick', () => { S.set.camZ = 1; S.set.camH = 0; camAdj.orb = 0; camAdj.save = 1 });
 let tp = null; const t2 = e => { const a = e.touches[0], b = e.touches[1]; return {d: M.hypot(a.clientX - b.clientX, a.clientY - b.clientY), x: (a.clientX + b.clientX) / 2, y: (a.clientY + b.clientY) / 2} };
 cv.addEventListener('touchstart', e => { if (e.touches.length === 2 && e.target === cv) tp = t2(e) }, {passive: true});
 cv.addEventListener('touchmove', e => { if (!tp || e.touches.length !== 2) return; const n = t2(e); if (n.d > 20 && tp.d > 20) z(tp.d / n.d); camAdj.orb = angN(camAdj.orb - (n.x - tp.x) * .01); camAdj.idle = 0; h((n.y - tp.y) * .02); tp = n }, {passive: true});
 cv.addEventListener('touchend', e => { if (e.touches.length < 2) tp = null }, {passive: true}) }
function camDist2(x, z) { return (x - CAM.position.x) ** 2 + (z - CAM.position.z) ** 2 }
function camFollow(dt) {
 const e = ext();
 // match intro: a slow sweep round the arena (past the boss if there is one), then the camera flies down in behind your car
 if (G && G.state === 'intro' && !G.demo && G.me) { const u = clamp(1 - G.introT / (G.introT0 || 3.4), 0, 1), me = G.me, f = fwd(me, _f), foc = G.boss || G.cars.find(o => !o.me) || me;
  const a0 = M.atan2(me.z, me.x) + M.PI * .55 - u * 1.3, r0 = e * .62, P = new THREE.Vector3(M.cos(a0) * r0, AR.bh * .5 + 7.5 - u * 2, M.sin(a0) * r0), L0 = new THREE.Vector3(foc.x, foc.y + 1.2, foc.z);
  const P1 = new THREE.Vector3(me.x - f.x * 9.5, me.y + 3.8, me.z - f.z * 9.5), L1 = new THREE.Vector3(me.x + f.x * 3.5, me.y + 1.3, me.z + f.z * 3.5), k = u < .45 ? 0 : (u - .45) / .55, s = k * k * (3 - 2 * k);
  CAM.position.copy(P.lerp(P1, s)); CAM.lookAt(L0.lerp(L1, s)); CAM.fov = 52 + 8 * s; CAM.updateProjectionMatrix(); cam.x = CAM.position.x; cam.y = CAM.position.y; cam.z = CAM.position.z; G.camYaw = me.h; return }
 if (!G || G.state === 'intro' || G.demo) { const t = (G ? G.t : performance.now() / 1000) * (G && G.demo ? .07 : .3) + (G && !G.demo ? -.8 : 0), r = e * (G && G.demo ? .95 : 1.05);
  CAM.position.set(M.cos(t) * r, AR.bh + (G && G.demo ? 11 : 16), M.sin(t) * r); CAM.lookAt(0, 1, 0); CAM.fov = 58; CAM.updateProjectionMatrix(); return }
 let c = G.me; if (!c.alive && G.t - c.deathT > 2) { const k = G.cars.filter(o => o.alive); if (k.length) { if (!G.spec || !G.spec.alive) G.spec = (c.lastHit && c.lastHit.by.alive) ? c.lastHit.by : k[0]; c = G.spec } }
 const sz = clamp(c.L / 2.6, .9, 1.35), v = M.hypot(c.vx, c.vz), f = fwd(c, _f), vf = c.vx * f.x + c.vz * f.z;
 let ty = c.h; if (vf < -4 && !c.air) ty = c.h; if (inp.back || kb.b) ty += M.PI;
 G.camYaw += angN(ty - G.camYaw) * M.min(1, dt * (c.air ? 1.8 : 3.6));
 camAdj.idle += dt; if (camAdj.idle > 1.2) camAdj.orb *= M.pow(.15, dt); if (camAdj.save && camAdj.idle > .5) { camAdj.save = 0; save() }
 const fx = M.cos(G.camYaw + camAdj.orb), fz = -M.sin(G.camYaw + camAdj.orb), mode = S.set.cam;
 if (mode === 4) { const [hx, hz] = toWorld(c, c.L * .15, 0); CAM.position.set(hx, c.y + c.Hh + .35, hz); cam.lx = hx + f.x * 20; cam.ly = c.y + 1; cam.lz = hz + f.z * 20; CAM.lookAt(cam.lx, cam.ly, cam.lz); CAM.fov = 70; }
 else {
  const cd = ([.74, 1, 1.32, 1.7][mode] || 1) * (S.set.camZ || 1), dist = 8.2 * cd * sz + v * .06, hh = (2.4 + 1.1 * cd) * sz + (S.set.camH || 0) * cd;
  let dist2 = dist; for (const o of STAT) { const ox = o.x - c.x, oz = o.z - c.z, al = -(ox * fx + oz * fz); if (al < 0 || al > dist2 + o.r) continue; const lat = M.abs(-ox * fz + oz * fx); if (lat < o.r + .7) dist2 = M.max(3, al - o.r - .8) }
  let tx = c.x - fx * dist2, tz = c.z - fz * dist2; const dd = sdf(tx, tz); if (dd < 1.5) { sdfN(tx, tz, _n); tx += _n.x * (1.5 - dd); tz += _n.z * (1.5 - dd) }
  const ty2 = M.max(c.y + hh, hgt(tx, tz) + 1.2), k = M.min(1, dt * 9);
  cam.x = lerp(cam.x, tx, k); cam.y = lerp(cam.y, ty2, M.min(1, dt * 5)); cam.z = lerp(cam.z, tz, k);
  CAM.position.set(cam.x, cam.y, cam.z); cam.lx = c.x + fx * 3.5; cam.ly = c.y + 1.3 * sz - (S.set.camH || 0) * .18; cam.lz = c.z + fz * 3.5; CAM.lookAt(cam.lx, cam.ly, cam.lz);
  CAM.fov = lerp(CAM.fov, 60 + M.min(14, v * .28) + (c.boost ? 7 : 0), M.min(1, dt * 3)) }
 if (cam.sh > .01) { const s = cam.sh * .35; CAM.position.x += rnd(-s, s); CAM.position.y += rnd(-s, s) * .6; CAM.position.z += rnd(-s, s); cam.sh *= M.pow(.02, dt) }
 CAM.updateProjectionMatrix();
}

// ================= HUD =================
let msgT = 0, subT = 0;
function say(t, d = 1.6, cls = '') { const m = $('msg'); m.textContent = t; m.className = 'rz pop ' + cls; m.style.opacity = 1; void m.offsetWidth; msgT = d }
function sub(t, d = 2.4) { const e = $('sub'); e.textContent = t; e.style.opacity = 1; subT = d }
function feed(h) { const f = $('feed'), d = document.createElement('div'); d.innerHTML = h; f.appendChild(d); while (f.children.length > 4) f.firstChild.remove(); setTimeout(() => d.classList.add('out'), 3400); setTimeout(() => d.remove(), 4200) }
const _p3 = new THREE.Vector3();
function scr(x, y, z) { _p3.set(x, y, z).project(CAM); return [(_p3.x + 1) / 2 * W, (1 - _p3.y) / 2 * H, _p3.z < 1] }
function popTxt(c, t, col = '#fff') { if (!G || G.demo) return; const [x, y, ok] = scr(c.x, c.y + c.Hh + 1, c.z); if (!ok) return; const d = document.createElement('div'); d.className = 'pp'; d.textContent = t; d.style.color = col; d.style.left = clamp(x, 60, W - 60) + 'px'; d.style.top = clamp(y, 60, H - 60) + 'px'; $('pops').appendChild(d); setTimeout(() => d.remove(), 1150) }
let flT = 0; function flashHit(d) { flT = M.min(.8, flT + d / 30) }
function buzz(ms) { try { navigator.vibrate && navigator.vibrate(ms) } catch (e) {} }
function tagsBuild() { $('tags').innerHTML = ''; if (!G || G.demo) return; for (const c of G.cars) if (!c.me) tagOne(c) }
function tagOne(c) { const d = document.createElement('div'); d.className = 'tg'; d.innerHTML = `<span>${c.name}</span><i><u></u></i>`; $('tags').appendChild(d); c.tagEl = d; c.tagU = d.querySelector('u') }
let hudT = 0;
function hud(dt) {
 if (!G || G.demo) return; const me = G.me, hpF = clamp(me.hp / me.hpMax, 0, 1);
 hudT -= dt; if (hudT <= 0) { hudT = .1;
  $('hpN').textContent = CARS[me.i].name; $('hpP').textContent = M.ceil(hpF * 100) + '%'; $('hpI').style.transform = `scaleX(${hpF})`; $('hpS').style.transform = `scaleX(${hpF})`; $('hpBar').className = 'hpb' + (hpF < .25 ? ' low' : hpF < .5 ? ' mid' : '');
  $('boostI').style.transform = `scaleX(${me.tank / me.ph.tank})`; const sp = spOf(me.i); { const rw = me.rearW, cd = M.max(0, me.rearCD || 0); $('bRk').classList.toggle('emp', !rw); $('rkN').textContent = rw ? rw.lb : 'REAR'; $('nRk').textContent = !rw ? '–' : cd > 0 ? M.ceil(cd) : 'GO'; $('bRk').style.setProperty('--cd', (rw && cd > 0 ? cd / (me.rearMax || 1) * 360 : 0) + 'deg'); $('bRk').classList.toggle('rdy', !!rw && cd <= 0) } const rf = me.roofW; $('spN').textContent = rf ? rf.lb : sp[5].toUpperCase(); $('bSp').style.setProperty('--sc', rf ? rf.col : sp[4]);
  { const ac = me.aoeCD > 0 ? clamp(me.aoeCD / AOE_CD, 0, 1) : 0; $('bAoe').style.setProperty('--cd', (ac * 360) + 'deg'); $('bAoe').classList.toggle('rdy', !ac); $('nAoe').textContent = ac ? M.ceil(me.aoeCD) : 'GO'; $('bFire').classList.toggle('auto', true); G.afT = M.max(0, (G.afT || 0) - 1 / 30); $('afire').classList.toggle('on', G.afT > 0) }
  const cd = me.roofW ? (me.roofT > 0 && me.roofW.rate > .5 ? clamp(me.roofT / me.roofW.rate, 0, 1) : 0) : me.spCD > 0 ? clamp(me.spCD / me.spMax, 0, 1) : 0; $('bSp').style.setProperty('--cd', (cd * 360) + 'deg'); $('bSp').classList.toggle('rdy', cd === 0); $('nSp').textContent = me.roofW ? (cd ? '…' : 'GO') : cd ? M.ceil(me.spCD) : 'GO';
  gpHud(me);
  { const kmh = M.hypot(me.vx, me.vz) * 3.6, top = me.ph.vmax * 3.6 * 1.45, f = M.min(1, kmh / top), r = M.round(kmh); if (r !== G.spdR) { G.spdR = r; $('spdN').textContent = r; $('spdA').style.strokeDashoffset = (212 * (1 - f)).toFixed(1); const el = $('spdo'); el.classList.toggle('fast', f > .62 && !me.boost); el.classList.toggle('boost', !!me.boost) } }
  { const t = S.sv[me.i].reduce((a, b) => a + b, 0); $('salvI').style.transform = `scaleX(${t / 400})`; $('salvL').textContent = S.ff[me.i] ? 'FINAL FORM' : 'SALVAGE ' + M.round(t / 4) + '%' } $('bTurbo').classList.toggle('emp', me.tank < .2);
  const alive = G.cars.filter(c => c.alive).length;
  if (G.mode === 'city') cityHud(); else if (G.mode === 'survival') { $('mLeft').textContent = G.wave; $('mLab').textContent = 'Wave'; $('mTime').textContent = G.cars.filter(c => c.alive && !c.me).length + G.spawnQ.length; $('mTL').textContent = 'Enemies' }
  else { $('mLeft').textContent = alive; $('mLab').textContent = 'Cars Left'; const tl = M.max(0, G.limit - G.t); $('mTime').textContent = G.sd ? 'SUDDEN' : M.floor(tl / 60) + ':' + String(M.floor(tl % 60)).padStart(2, '0'); $('mTime').classList.toggle('sd', !!G.sd); $('mTL').textContent = G.sd ? 'Death' : 'Time' }
  $('mWr').textContent = G.wrecks; { const B = G.boss, el = $('bossB'); if (B && G.state !== 'intro') { el.classList.remove('hide'); $('bossN').textContent = '☠ ' + B.bossName + (B.alive ? '' : ' · WRECKED'); $('bossI').style.transform = `scaleX(${B.alive ? M.max(0, B.hp / B.hpMax) : 0})` } else el.classList.add('hide') } miniDraw() }
 for (const c of G.cars) { if (!c.tagEl) continue; const d2 = (c.x - CAM.position.x) ** 2 + (c.z - CAM.position.z) ** 2;
  if (!c.alive || d2 > 6400) { c.tagEl.style.display = 'none'; continue } const [x, y, ok] = scr(c.x, c.y + c.Hh + .9, c.z); if (!ok || x < -50 || x > W + 50 || y < -20 || y > H) { c.tagEl.style.display = 'none'; continue }
  c.tagEl.style.display = ''; c.tagEl.style.transform = `translate(${x | 0}px,${y | 0}px)`; c.tagU.style.transform = `scaleX(${clamp(c.hp / c.hpMax, 0, 1)})`; c.tagEl.classList.toggle('lk', G.lock === c); c.tagEl.style.opacity = d2 > 2500 ? .6 : 1 }
 flT = M.max(0, flT - dt * 1.5); $('flash').style.opacity = flT;
}
function miniDraw() {
 const cv2 = $('mini'), g = cv2.getContext('2d'); g.clearRect(0, 0, 124, 124); if (G.mode === 'city') return cityMini(g); if (MINIB) g.drawImage(MINIB.c, 0, 0); const s = MINIB ? MINIB.s : 1;
 for (const c of G.cars) { g.save(); g.translate(62 + c.x * s, 62 + c.z * s); g.rotate(-c.h); g.fillStyle = c.me ? '#ffffff' : c.alive ? (G.lock === c ? '#ffd23f' : '#ff4a3a') : '#555';
  if (c.me) { g.beginPath(); g.moveTo(6, 0); g.lineTo(-4, 4); g.lineTo(-4, -4); g.fill() } else g.fillRect(-3.5, -2.2, 7, 4.4); g.restore() }
 for (const n of MN) { g.fillStyle = '#cfe08a'; g.fillRect(62 + n.x * s - 1, 62 + n.z * s - 1, 2, 2) }
 for (const p of PU) if (p.t <= 0) { g.fillStyle = PUK[p.k][0]; g.beginPath(); g.arc(62 + p.x * s, 62 + p.z * s, 2, 0, 7); g.fill() } }

// ================= FRAME UPDATE =================
let simAcc = 0;
const _e = new THREE.Euler(0, 0, 0, 'YZX');
function tick(dt) {
 if (!G) return;
 if (!G.demo && !paused) { if (G.state === 'intro') { G.introT -= dt; if (G.introT <= 0) { G.state = 'count'; G.cdN = 4; introCard(0) } }
  else if (G.state === 'count') { G.cd -= dt; const n = M.ceil(G.cd); if (n !== G.cdN && n > 0) { G.cdN = n; say(String(n), .9, ''); announce(String(n)); sfx.beep(0) } if (G.cd <= 0) { G.state = 'run'; say('WRECK EM!', 1.1, 'good'); announce('go'); sfx.beep(1); } } }
 if (paused) return;
 if (G.me) playerInput(G.me);
 for (const c of G.cars) if (c.ai) aiThink(c, dt);
 const run = G.state === 'run' || G.state === 'over';
 if (run) {
  if (G.hitStop > 0) { G.hitStop -= dt; dt *= .35 }
  simAcc += dt; let n = 0;
  while (simAcc >= DT && n < 8) { simAcc -= DT; n++; G.t += DT;
   for (const c of G.cars) carStep(c, DT);
   for (let it = 0; it < 4; it++) { carHits(G.cars); for (const c of G.cars) wallHits(c) } }
  if (n >= 8) simAcc = 0;
  for (const c of G.cars) { if (c.inp.fire && c.alive) fireGuns(c, dt); else if (c.gun && c.gun.spin) c.spin2 = M.max(0, (c.spin2 || 0) - dt);
   loStep(c, dt); recStep(c, dt); if (c.roofW) roofStep(c, dt, c.me ? c.inp.roof : (c.ai && !c.civ && ((G.t * .25 + c.i * .37) % 1) < .6)) }
  bulStep(dt); rkStep(dt); mnStep(dt); propStep(dt); puStep(dt); v8Step(dt);
  rules(dt)
 }
 trDraw(dt); kfxStep(dt); sprStep(dt); debStep(dt); flStep(dt); PADD.update(dt); PSMK.update(dt); PFX.update(dt); PFLM.update(dt); skFade(dt);
 if (LAVAT) LAVAT.offset.set(G.t * .02, G.t * .013);
 // car visuals
 for (const c of G.cars) {
  const v = M.hypot(c.vx, c.vz), f = fwd(c, _f), s = side(c, _s), vs = c.vx * s.x + c.vz * s.z;
  const e = c.L * .7, pf = hgt(c.x + f.x * e, c.z + f.z * e) - hgt(c.x - f.x * e, c.z - f.z * e), rl = hgt(c.x + s.x * c.Wd, c.z + s.z * c.Wd) - hgt(c.x - s.x * c.Wd, c.z - s.z * c.Wd);
  const tp = c.air ? clamp(M.atan2(c.vy, M.max(4, v)) * .6, -.5, .5) : M.atan2(pf, 2 * e) + c.squat * .022, tr = c.air ? c.roll * .98 : -M.atan2(rl, 2 * c.Wd) + c.lean * .025;
  c.pitch += (tp - c.pitch) * M.min(1, dt * (c.air ? 3 : 20)); c.roll += (tr - c.roll) * M.min(1, dt * 18);
  const fr = c.flipR || 0; c.mesh.position.set(c.x, c.y + c.Hh * .5 * (1 - M.cos(fr)) + M.abs(M.sin(fr)) * c.Wd * .8 + (c.lost ? .05 * c.lost : 0), c.z); c.mesh.rotation.set(c.roll + fr + (c.lean2 || 0), c.h, c.pitch + (c.pitch2 || 0), 'YZX');
  if (c.flipped > 0 && M.hypot(c.vx, c.vz) > 3 && M.random() < .5) sparks(c.x, c.y + .3, c.z, 2, c.vx / 10, c.vz / 10);
  for (const w of c.md.wheels) { if (w.gone) continue; w.spin.rotation.z = -c.spin; w.piv.rotation.y = w.front ? c.steer * .45 : 0; w.piv.rotation.x = w.bend || 0 }
  fixNormals(c, dt);
  if (!c.air && (M.abs(vs) > 4 || (c.hb && v > 4) || (c.inp.thr < -.3 && c.vx * f.x + c.vz * f.z > 6))) { skid(c, clamp((M.abs(vs) - 2) / 8, .15, .55)); if (camDist2(c.x, c.z) < 900 && M.random() < .3) { const [dx2, dz2] = toWorld(c, -c.L, 0); dust(dx2, c.y, dz2, 1, .5) } } else skid(c, 0);
  // engine smoke, then fire, then a burning wreck
  const hf = c.hp / c.hpMax, [ex, ez] = toWorld(c, c.L * .55, 0);
  c.fx -= dt; if (c.fx <= 0) { c.fx = .07;
   if (!c.alive) { if ((c.fireT -= .07) > 0) { fire(ex, c.y + 1, ez, 1.2); fire(c.x, c.y + 1, c.z, 1); smoke(c.x, c.y + 1.6, c.z, 1, 1.2) } else if (M.random() < .4) smoke(c.x, c.y + 1, c.z, 1, .9) }
   else if (hf < .22) { fire(ex, c.y + c.Hh * .7, ez, .7); smoke(ex, c.y + c.Hh, ez, 1) } else if (hf < .5 && M.random() < .7) smoke(ex, c.y + c.Hh * .8, ez, hf < .35) }
  if (c.boost && c.alive) { const [bx, bz] = toWorld(c, -c.L - .2, 0); PADD.add(bx, c.y + .45, bz, -f.x * 8 + c.vx, rnd(.5), -f.z * 8 + c.vz, .14, .7, 1, .3, .7, 1, 1) }
  if (c.shield > 0) c.shield -= dt; if (c.emp > 0) c.emp -= dt; if (c.aoeCD > 0) c.aoeCD -= dt; if (c.me && DEV && S.set.dCd) { c.aoeCD = M.min(c.aoeCD || 0, 0); c.spCD = M.min(c.spCD, 0); c.rearCD = M.min(c.rearCD || 0, .15); c.roofT = M.min(c.roofT || 0, .05); c.tank = c.ph.tank }
 }
 if (G.me && G.me.alive && !G.demo) { const v = M.hypot(G.me.vx, G.me.vz); engSet(v, G.me.inp.thr > 0 || G.me.boost, true, G.me.boost) } else engSet(0, 0, false);
 // keep the sun's shadow box on the action
 const fc = G.me && G.me.alive ? G.me : {x: cam.lx || 0, z: cam.lz || 0}; SUN.target.position.set(fc.x, 0, fc.z); SUN.position.set(fc.x + AR.sun[0] * 40, AR.sun[1] * 40, fc.z + AR.sun[2] * 40);
 camFollow(dt); hud(dt);
 if (msgT > 0) { msgT -= dt; const m = $('msg'); if (msgT <= 0) { m.textContent = ''; m.style.opacity = 1 } else if (msgT < .45) m.style.opacity = (msgT / .45).toFixed(2) } if (subT > 0) { subT -= dt; const e = $('sub'); if (subT <= 0) { e.textContent = ''; e.style.opacity = 1 } else if (subT < .5) e.style.opacity = (subT / .5).toFixed(2) }
}
function rules(dt) {
 if (G.demo) { if (G.cars.filter(c => c.alive).length <= 1) { G.demoEnd = (G.demoEnd || 0) + dt; if (G.demoEnd > 4) demo() } return }
 if (G.state !== 'run') return;
 if (G.mode === 'city') return cityRules(dt);
 for (const c of G.cars) { if (!c.alive) continue; if (inLava(c.x, c.z) && !c.air && !(c.hover > 0)) { hurt(c, 18 * dt, c.lastHit && G.t - c.lastHit.t < 5 ? c.lastHit.by : null, 'lava'); c.lavaT += dt; if (M.random() < .5) fire(c.x + rnd(-1, 1), c.y + .4, c.z + rnd(-1, 1), .8); if (c.me && c.lavaT > .3) { say('LAVA!', .6, 'bad'); c.lavaT = 0 } } }
 if (G.mode === 'survival') {
  for (let i = G.spawnQ.length - 1; i >= 0; i--) { const q = G.spawnQ[i]; q.t -= dt; if (q.t <= 0) { G.spawnQ.splice(i, 1); spawnOne(q) } }
  const left = G.cars.filter(c => c.alive && !c.me).length;
  if (!left && !G.spawnQ.length && !G.pend) { if (G.waveT === null) { G.waveT = G.wave ? 2.6 : .3; if (G.wave) { G.cashWave = (G.cashWave || 0) + 300 * G.wave; announce('wave cleared'); say('WAVE CLEARED', 1.6, 'good'); feed(`Wave ${G.wave} cleared <em>+${fmt(300 * G.wave)}</em>`); sfx.cash() } }
   G.waveT -= dt; if (G.waveT <= 0) { G.waveT = null; spawnWave() } }
  if (!G.me.alive) end(0);
  return }
 // sudden death: everybody bleeds, nobody hides
 if (!G.sd && G.t > G.limit) { G.sd = 1; say('SUDDEN DEATH', 2, 'bad'); sub('Every car is burning down. Finish it.') }
 if (G.sd) for (const c of G.cars) if (c.alive) hurt(c, (1.2 + (G.t - G.limit) * .04) * dt, null, 'sd');
 const alive = G.cars.filter(c => c.alive);
 if (alive.length <= 1 && !G.ended) { if (G.me.alive) { G.me.place = 1; say('WINNER', 2.4, 'good'); announce('winner'); end(1.8) } else end(1) }
 else if (!G.me.alive && !G.ended && G.t - G.me.deathT > 3.2) end(0)
 const onMe = alive.filter(c => c.ai && c.ai.tg === G.me).length; if (onMe >= 3 && G.me.alive) announce('they are mad');
}
function end(delay) { if (G.ended) return; G.ended = 1; G.state = 'over'; setTimeout(() => { if (G && G.ended) results() }, (delay + .4) * 1000) }
