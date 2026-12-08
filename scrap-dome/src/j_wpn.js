// ================= LOADOUT: weapons you buy with cash and bolt onto each mount =================
// mounts: hood (fires ahead with auto-aim, FIRE), roof (a turret that turns all the way round, fires with FIRE),
// rear (the REAR button, on a cooldown) and bumper (works on contact). Small cars get hood + rear, mid cars add the roof,
// big cars add the bumper.
const SLOTK = ['hood', 'roof', 'rear', 'bump'], SLOTN = {hood: 'Hood', roof: 'Roof Turret', rear: 'Rear', bump: 'Bumper'};
const SLOTD = {hood: 'Fires on its own whenever a car is in front of you. Auto-aim swings it 30° either side.', roof: 'A turret: turns all the way round and fires on its own at the nearest car it can see (Space or the turret button fires it by hand). Replaces the car\'s special.', rear: 'Fires on its own when a car is right behind you, or press REAR. Recharges after every use.', bump: 'Works on its own whenever you hit a car with your front end.'};
const CSIZE = {Rustbucket: 3, Gnat: 2, Scoop: 3, Stinger: 3, 'Soccer Mom': 3, Cabbie: 3, Brick: 4, Mule: 4, Bulldog: 4, 'Dune Bug': 2, Switchblade: 2, Rattler: 3, Hearse: 3, Fang: 3, 'Garbage King': 4, Hellfire: 2, Voidrunner: 2, Comet: 2, Warhorse: 4, 'Rocket Sled': 2, Phantom: 2, "Pipsqueak": 2, "Hatchet": 3, "Landlord": 3, "Carpool": 3, "Goat": 3, "Nomad": 4, "Mullet": 3, "Boulder": 4, "Neon": 3, "Popup": 2, "Boss": 3, "Zipper": 2, "Wedge": 3, "Stallion": 3, "Pest Control": 3, "Jukebox": 3, "Rooster": 3, "Juggernaut": 4, "Deadlift": 4, "Wrecker": 4, "Scalpel": 2, "Guillotine": 2, "Stopwatch": 2, "Vault": 4};
const slotsOf = i => { const n = CSIZE[CARS[i].name] || 3; return n >= 4 ? SLOTK.slice() : ['hood', 'roof', 'rear'] };
// t: how it works · m: what sits on the car · col: its colour · p: price
const WPN = [
 // ---- hood: forward guns ----
 {k:'gat', s:'hood', n:'Twin Gatling', d:'Two spinning Gatlings. Bright tracers, never overheats.', p:0, t:'bul', m:'gun_mg2', rate:.065, sp:150, spread:.022, col:'#ffd040', w:2.4, spin:1},
 {k:'mini', s:'hood', n:'Minigun', d:'Spins up, then pours out a wall of orange lead.', p:6000, t:'bul', m:'gun_mini', rate:.034, sp:160, spread:.05, col:'#ffa020', w:1.8, spin:1, snd:1.15},
 {k:'hmg', s:'hood', n:'Heavy Cannon', d:'Slow, white-hot shells that pop on impact and shove cars aside.', p:9000, t:'bul', m:'gun_hmg', rate:.34, sp:120, spread:.006, col:'#fff4d0', w:4.5, boom:.55, push:900, snd:.7},
 {k:'shred', s:'hood', n:'Shredder', d:'A scattergun: eight hot pellets per blast. Brutal up close.', p:7000, t:'bul', m:'gun_shred', rate:.42, sp:130, spread:.15, pellets:8, range:30, col:'#ff7a3a', w:1.6, snd:.85},
 {k:'laser', s:'hood', n:'Pulse Laser', d:'Fast red light bolts that fly dead straight.', p:8000, t:'bul', m:'gun_laser', rate:.1, sp:230, spread:.004, col:'#ff2a4a', w:3, snd:0},
 {k:'beam', s:'hood', n:'Plasma Beam', d:'A purple beam that burns whatever it touches.', p:12000, t:'beam', m:'gun_beam', range:34, dps:40, beam:1, col:'#c04bff'},
 {k:'flame', s:'hood', n:'Flamethrower', d:'A roaring cone of fire. Sets cars alight.', p:10000, t:'flame', m:'flame', range:14, col:'#ff7a1a'},
 {k:'tesla', s:'hood', n:'Tesla Gun', d:'Lightning that jumps from car to car.', p:14000, t:'tesla', m:'tesla', rate:.45, range:26, chain:3, col:'#7fd8ff'},
 {k:'rail', s:'hood', n:'Rail Gun', d:'Charges for a beat, then a blue line straight through everything.', p:16000, t:'rail', m:'gun_laser', rate:1.3, range:70, col:'#2fd0ff', long:1},
 {k:'acid', s:'hood', n:'Acid Hose', d:'Lobs green globs that leave sizzling puddles.', p:9000, t:'acid', m:'acid', rate:.3, range:24, col:'#7dff3a'},
 // ---- roof: 360° turrets ----
 {k:'rkpod', s:'roof', lb:'ROCKETS', n:'Rocket Pod', d:'A homing rocket every second and a half.', p:8000, t:'rocket', m:'rockets', rate:1.5, range:60, col:'#ffc070'},
 {k:'tgun', s:'roof', lb:'TURRET', n:'Turret Gun', d:'A machine gun on a ring mount. Green tracers, all the way round.', p:6000, t:'bul', m:'gun_mg', rate:.11, sp:150, spread:.03, col:'#5fff7a', w:2},
 {k:'mortar', s:'roof', lb:'MORTAR', n:'Mortar', d:'Lobs a fat shell high over walls. Big bang where it lands.', p:9000, t:'mortar', m:'mortar', rate:1.9, range:55, col:'#ffb020'},
 {k:'fworks', s:'roof', lb:'FIREWORK', n:'Firework Battery', d:'Three homing fireworks in every colour.', p:7000, t:'fworks', m:'fworks', rate:2.1, range:50, col:'#ff5ad0'},
 {k:'tcoil', s:'roof', lb:'TESLA', n:'Tesla Coil', d:'Zaps the nearest car, then the one next to it.', p:12000, t:'tesla', m:'tcoil', rate:.9, range:20, chain:2, col:'#9fe8ff'},
 {k:'lturret', s:'roof', lb:'LASER', n:'Laser Turret', d:'Cyan light bolts on a spinning mount.', p:10000, t:'bul', m:'gun_laser', rate:.18, sp:230, spread:.004, col:'#2fe0ff', w:2.6, snd:0},
 {k:'swarm', s:'roof', lb:'SWARM', n:'Swarm Pod', d:'Six little rockets in a fan, every three seconds.', p:11000, t:'swarm', m:'rockets2', rate:3, range:50, col:'#ff7a1a'},
 {k:'flak', s:'roof', lb:'FLAK', n:'Flak Cannon', d:'Shells that burst in the air right over their target.', p:9000, t:'flak', m:'flak', rate:1.1, range:50, col:'#ffd23f'},
 // ---- rear: the REAR button ----
 {k:'mines', s:'rear', lb:'MINES', n:'Mine Dropper', d:'Drops a mine. It arms in a second and waits.', p:3000, t:'mine', m:'mines', cd:1.6, col:'#ff2a1a'},
 {k:'oil', s:'rear', lb:'OIL', n:'Oil Slick', d:'A wide black slick. Anyone on it spins out.', p:3500, t:'oil', m:'oil', cd:5, col:'#c9a27a'},
 {k:'rgun', s:'rear', lb:'GUN', n:'Rear Gun', d:'A one-second burst straight back at whoever is tailing you.', p:5000, t:'rgun', m:'gun_mg', cd:3, col:'#ffd040'},
 {k:'smoke', s:'rear', lb:'SMOKE', n:'Smoke Screen', d:'A thick cloud. You vanish from their sights for a few seconds.', p:4000, t:'smoke', m:'smoke', cd:8, col:'#c8c8c8'},
 {k:'napalm', s:'rear', lb:'NAPALM', n:'Napalm Trail', d:'Pours a line of fire behind you.', p:6000, t:'napalm', m:'napalm', cd:6, col:'#ff6a1a'},
 {k:'strip', s:'rear', lb:'SPIKES', n:'Tyre Shredder', d:'Throws a spike strip. Cars that cross it slow right down.', p:5000, t:'strip', m:'strip', cd:6, col:'#d8d8d8'},
 {k:'junk', s:'rear', lb:'JUNK', n:'Junk Dump', d:'Lobs five sacks of junk out the back.', p:4500, t:'junk', m:'junk', cd:5, col:'#8a9a5a'},
 {k:'rmsl', s:'rear', lb:'MISSILE', n:'Rear Missiles', d:'Two homing rockets fired backwards at whoever is chasing you.', p:8000, t:'rmsl', m:'rockets', cd:4, col:'#ffc070'},
 // ---- bumper: on contact ----
 {k:'plow', s:'bump', n:'Ram Plow', d:'A steel wedge. Cars you hit get thrown much further.', p:5000, t:'plow', m:'plow', col:'#9aa3ad'},
 {k:'saws', s:'bump', n:'Buzz Saws', d:'Two spinning blades. They grind and spark on contact.', p:8000, t:'saws', m:'saws', col:'#e8e8e8'},
 {k:'prongs', s:'bump', n:'Shock Prongs', d:'Electric prongs: a zap on every hit stalls their engine.', p:9000, t:'prongs', m:'prongs', col:'#7fd8ff'},
 {k:'flamer', s:'bump', n:'Flame Bumper', d:'Twin nozzles blast fire on every hit.', p:7000, t:'flamer', m:'flamer', col:'#ff7a1a'},
 {k:'magnet', s:'bump', n:'Magnet Ram', d:'Pulls the car in front of you towards your bumper.', p:10000, t:'magnet', m:'magnet', col:'#ff3b4a'}];
const WK = {}; for (const w of WPN) WK[w.k] = w;
const wOf = k => WK[k] || null;
const lo0 = i => { const o = {hood: 'gat'}; return o };
// your mounts for a car; anything on a mount the car does not have is left off
// weapon upgrades: every weapon has Mk I, Mk II and Mk III. Each stage fires faster (and packs more pellets or range) and bolts more hardware onto the model
const MKN = ['Mk I', 'Mk II', 'Mk III'], MKR = [1, .84, .7];
const mkCost = (w, L) => M.max(1500, M.round((w.p || 3000) * (L === 1 ? .6 : 1.1) / 500) * 500);
const wLv = k => M.min(2, (S.wLv && S.wLv[k]) || 0);
function mkW(w, L) { if (!w || !L) return w; const o = Object.assign({}, w, {mk: L, rate: w.rate ? w.rate * MKR[L] : w.rate, cd: w.cd ? w.cd * MKR[L] : w.cd, range: w.range ? w.range * (1 + .12 * L) : w.range, n: w.n + ' ' + MKN[L]}); if (w.pellets) o.pellets = w.pellets + L * 2; return o }
function loOf(i) { if (!S.lo) S.lo = {}; const l = S.lo[i] || (S.lo[i] = lo0(i)), ok = slotsOf(i), out = {}; for (const s of ok) if (l[s] && WK[l[s]] && (WK[l[s]].p === 0 || (S.wOwn || []).includes(l[s]))) out[s] = l[s]; if (!out.hood) out.hood = 'gat'; out.fin = FINK.includes(l.fin) ? l.fin : 'gun'; out.lv = {}; out.vl = {}; for (const s of SLOTK) if (out[s] && wLv(out[s])) { const k = out[s], L = wLv(k), v = S.wLook && S.wLook[k] != null ? M.min(S.wLook[k], L) : L; out.lv[s] = L; if (v) out.vl[s] = v } return out }
// rivals: a random loadout that gets fuller with the tier
const FINK = ['gun', 'blk', 'stl', 'brz', 'ti', 'gld', 'tan', 'red'], FINN = {gun: 'Gunmetal', blk: 'Black Chrome', stl: 'Brushed Steel', brz: 'Bronze', ti: 'Titanium Blue', gld: 'Gold', tan: 'Desert', red: 'Candy Red'}, FINC = {gun: '#5a6068', blk: '#1c1e22', stl: '#a8aeb6', brz: '#9a6834', ti: '#4a6a96', gld: '#d4a43c', tan: '#a89068', red: '#a82420'};
function loRand(i, tier) { const out = {fin: pick(FINK), hood: tier < 1 ? 'gat' : pick(WPN.filter(w => w.s === 'hood').map(w => w.k))}; for (const s of slotsOf(i)) { if (s === 'hood') continue; if (M.random() < .35 + tier * .18) out[s] = pick(WPN.filter(w => w.s === s).map(w => w.k)) } out.lv = {}; for (const s of SLOTK) if (out[s]) { const L = M.min(2, M.floor(rnd(0, tier + .9) / 1.4)); if (L) out.lv[s] = L } out.vl = out.lv; return out }

// ---------------- firing ----------------
const _tp = new THREE.Vector3(), WSTAT = {}; const wst = (c, g) => { if (c.me && g) WSTAT[g.k] = (WSTAT[g.k] || 0) + 1 };
function turretAt(c) { const t = c.md.turret; if (!t) return [c.x, c.y + c.Hh, c.z]; const [x, z] = toWorld(c, t.x, t.z); return [x, c.y + t.y + .25, z] }
// nearest car you can see from the roof, any direction
function turretTarget(c, range) { let best = null, bd = range; const [tx, , tz] = turretAt(c); for (const o of G.cars) { if (o === c || !o.alive || o.ghost > 0 || o.cloak > 0 || (c.civ && !o.me) || (G.mode === 'survival' && !c.me && !o.me)) continue; if (c.me && o.civ && !o.cop) continue; const d = M.hypot(o.x - tx, o.z - tz); if (d < bd && clearLine(tx, tz, o.x, o.z, d)) { bd = d; best = o } } return best }
// one generic bullet, coloured per weapon (the tracer and its glowing head take the weapon colour)
function shoot(c, g, x, y, z, dx, dy, dz) { BUL.push({x: x + dx * .2, y, z: z + dz * .2, vx: dx * g.sp + c.vx, vy: dy * g.sp, vz: dz * g.sp + c.vz, t: (g.range || GUN_RANGE) / g.sp, dmg: (g.dmg || .62) * c.ph.gun * (c.me ? 1.45 : 1.35), o: c, g, hit: null, tr: 0, col: g.colC || (g.colC = new THREE.Color(g.col)), w: g.w || 2}) }
function zapChain(c, x, y, z, range, n, col, from0) { const hit = []; let fx0 = x, fy0 = y, fz0 = z; for (let k = 0; k < n; k++) { let best = null, bd = k ? range * .8 : range; for (const o of enemies(c)) { if (hit.includes(o)) continue; const d = M.hypot(o.x - fx0, o.z - fz0); if (d < bd && (k || clearLine(fx0, fz0, o.x, o.z, d))) { bd = d; best = o } } if (!best) break; bolt(fx0, fy0, fz0, best.x, best.y + 1, best.z, col); hurt(best, 14 - k * 3, c, 'total'); best.emp = M.max(best.emp || 0, .5); hit.push(best); fx0 = best.x; fy0 = best.y + 1; fz0 = best.z } return hit.length }
// hood weapons that are not plain bullets (bullets go through fireGuns)
function hoodSpecial(c, g, dt, ax, ay, az, tgt) {
 const [[x0, z0, y0], [x1, z1]] = muzzles(c), mx = (x0 + x1) / 2, mz = (z0 + z1) / 2, my = c.y + y0, near = camDist2(c.x, c.z) < 3000;
 wst(c, g); if (g.t === 'beam') { beam(c, ax, ay, az, dt, tgt); if (c.beamMesh) c.beamMesh.material.color.set(g.col); if (near && M.random() < .3) lightAt(mx + ax * 2, my + .4, mz + az * 2, g.col, 40, .08, c); return }
 if (g.t === 'flame') { flame(c, dt, g.range, 26); return }
 c.gunT -= dt; if (c.gunT > 0) return; c.gunT = g.rate * (c.od > 0 ? .55 : 1);
 if (g.t === 'tesla') { if (!zapChain(c, mx, my + .2, mz, g.range, g.chain, g.col)) bolt(mx, my, mz, mx + ax * 12, my + rnd(-.5, 1.5), mz + az * 12, g.col); fx('zap', c.me ? .7 : .4 * dv(c.x, c.z), rnd(.9, 1.2), .1) }
 else if (g.t === 'rail') { let len = g.range; for (let s = 1; s < g.range; s += 1) if (sdf(mx + ax * s, mz + az * s) < 0) { len = s; break }
  for (const o of enemies(c)) { if (segObb(o, mx, mz, mx + ax * len, mz + az * len) !== null) { hurt(o, 30, c, 'total'); throwCar(o, ax, az, 8, 1.5); sparks(o.x, o.y + 1, o.z, 18, ax, az) } }
  beamFx(mx, my, mz, mx + ax * len, my, mz + az * len, g.col, 2.4, .45); beamFx(mx, my, mz, mx + ax * len, my, mz + az * len, '#ffffff', .8, .3); for (let s = 0; s < len; s += 1.4) PADD.add(mx + ax * s, my, mz + az * s, rnd(-.4, .4), rnd(.4, 1.2), rnd(-.4, .4), rnd(.3, .5), .6, 0, .5, .9, 1, .9);
  fx('rail', c.me ? .8 : .5 * dv(c.x, c.z), 1, .2); if (c.me) shake(.25) }
 else if (g.t === 'acid') { const d = tgt ? M.hypot(tgt.x - c.x, tgt.z - c.z) : g.range, tx = c.x + ax * M.min(d, g.range), tz = c.z + az * M.min(d, g.range); shell(c, mx, my + .2, mz, tx + rnd(-1.5, 1.5), tz + rnd(-1.5, 1.5), .45, {grav: 1, acid: 1, geo: glob, mat: acidMat, scale: .6, fl: new THREE.SpriteMaterial({map: glowTex, color: '#7dff3a', blending: THREE.AdditiveBlending, depthWrite: false})}); fx('spit', c.me ? .55 : .3 * dv(c.x, c.z), rnd(.9, 1.2), .1) }
 if (c.me) lightAt(mx + ax, my + .4, mz + az, g.col, 50, .1, c)
}
// the roof turret: turns towards the nearest car it can see and fires its own way
function recStep(c, dt) { const md = c.md; if (!md) return; if (md.guns && md.guns.length) { c.rec = M.max(0, (c.rec || 0) - dt * 14); const k = c.rec * c.rec; for (const gp of md.guns) gp.piv.position.x = gp.x0 - k * .13 }
 if (md.turret) { const t = md.turret; c.trec = M.max(0, (c.trec || 0) - dt * 7); const k = (c.trec || 0) ** 2 * .16; t.piv.position.x = t.x - M.cos(t.yaw || 0) * k; t.piv.position.z = t.z + M.sin(t.yaw || 0) * k; t.piv.position.y = t.y - k * .25 } }
function roofStep(c, dt, firing) {
 const g = c.roofW; if (!g || !c.alive || !G.guns) return; const t = c.md.turret, tgt = turretTarget(c, g.range || 50);
 if (t) { const want = tgt ? angN(M.atan2(-(tgt.z - c.z), tgt.x - c.x) - c.h) : 0; t.yaw = (t.yaw || 0) + clamp(angN(want - (t.yaw || 0)), -dt * 7, dt * 7); t.piv.rotation.y = t.yaw }
 c.roofT = (c.roofT || 0) - dt; if (!firing || !tgt || c.roofT > 0) return; if (t && M.abs(angN(angN(M.atan2(-(tgt.z - c.z), tgt.x - c.x) - c.h) - t.yaw)) > .25) return;
 c.roofT = g.rate * (c.od > 0 ? .55 : 1); wst(c, g); c.trec = g.t === 'bul' ? .7 : 1; if (g.t !== 'bul' && camDist2(c.x, c.z) < 3000) { const [bx, by, bz] = turretAt(c); MFL.push({x: bx, y: by + .3, z: bz, dx: -M.cos(c.h + (t ? t.yaw : 0)), dy: .3, dz: M.sin(c.h + (t ? t.yaw : 0)), t: .09, s: 1.4, r: rnd(TAU)}); for (let e = 0; e < 4; e++) smoke(bx, by + .3, bz, 0, .8) } const [x, y, z] = turretAt(c), d = M.hypot(tgt.x - x, tgt.z - z) || 1, ax = (tgt.x - x) / d, az = (tgt.z - z) / d, near = camDist2(c.x, c.z) < 3000;
 if (g.t === 'bul') { const tl = d / g.sp, lx = tgt.x + tgt.vx * tl - x, lz = tgt.z + tgt.vz * tl - z, l = M.hypot(lx, lz) || 1, sp = rnd(-1, 1) * g.spread; shoot(c, g, x + lx / l * .9, y, z + lz / l * .9, lx / l * M.cos(sp) - lz / l * M.sin(sp), clamp((tgt.y + .7 - y) / d, -.3, .3), lx / l * M.sin(sp) + lz / l * M.cos(sp));
  if (near) { MFL.push({x: x + ax * .9, y, z: z + az * .9, dx: ax, dy: 0, dz: az, t: .07, s: 1.25, r: rnd(TAU)}); PSMK.add(x + ax, y + .05, z + az, c.vx * .7 + ax * 2.5, rnd(.6, 1.2), c.vz * .7 + az * 2.5, rnd(.4, .7), .35, 1.8, .62, .6, .58, .22, -.3, 2.2); if (g.snd !== 0) sfx.gun((c.me ? .6 : .35) * (g.snd || 1)); else fx('zap', c.me ? .25 : .12, 2.2, .06) } }
 else if (g.t === 'rocket') { const r = RK.length; fireRocket(c, 0, 1); const k = RK[r]; if (k) { k.x = x; k.y = y + .3; k.z = z; k.vx = ax * 26 + c.vx; k.vz = az * 26 + c.vz; k.vy = 4; k.tg = tgt; k.dmg = 22 } }
 else if (g.t === 'mortar') { shell(c, x, y + .5, z, tgt.x + tgt.vx * 1.2, tgt.z + tgt.vz * 1.2, 1.25, {grav: 1, dmg: 30, sz: 1.3, how: 'total', scale: 1.4}); fx('toomp', c.me ? .8 : .5 * dv(c.x, c.z), 1, .1); smoke(x, y + .8, z, 0, 1.4) }
 else if (g.t === 'fworks') { for (let n = 0; n < 3; n++) setTimeout(() => { if (!G || !c.alive) return; const hue = pick(['#ff3a6a', '#3aff8a', '#3a9aff', '#ffd23f', '#ff6aff', '#ffffff']), a = rnd(-.6, .6); shell(c, x, y + .4, z, 0, 0, 1, {vx: (ax * M.cos(a) - az * M.sin(a)) * 24 + c.vx, vy: 9, vz: (ax * M.sin(a) + az * M.cos(a)) * 24 + c.vz, tg: tgt, dmg: 10, sz: .6, how: 'total', fw: hue, vmax: 44, fl: new THREE.SpriteMaterial({map: glowTex, color: hue, blending: THREE.AdditiveBlending, depthWrite: false})}) }, n * 110); fx('salvo', c.me ? .6 : .35 * dv(c.x, c.z), 1.2, .2) }
 else if (g.t === 'tesla') { zapChain(c, x, y + .4, z, g.range, g.chain, g.col); fx('zap', c.me ? .55 : .3 * dv(c.x, c.z), rnd(1, 1.3), .1) }
 else if (g.t === 'swarm') { for (const s of [-.45, -.27, -.09, .09, .27, .45]) { const ca = M.cos(s), sa = M.sin(s), dx = ax * ca - az * sa, dz = ax * sa + az * ca; shell(c, x, y + .3, z, 0, 0, 1, {vx: dx * 60 + c.vx, vy: 1, vz: dz * 60 + c.vz, homing: 0, vmax: 70, dmg: 12, sz: .6, how: 'total', scale: .7}) } fx('salvo', c.me ? .7 : .4 * dv(c.x, c.z), 1, .2) }
 else if (g.t === 'flak') { const fl = M.min(1.2, d / 40); shell(c, x, y + .4, z, 0, 0, 1, {vx: ax * 40 + c.vx, vy: (tgt.y + 3 - y) / fl, vz: az * 40 + c.vz, homing: 0, vmax: 60, dmg: 16, sz: .9, how: 'total', scale: .8, fuse: fl}); fx('thunk', c.me ? .6 : .35 * dv(c.x, c.z), 1.3, .1) }
 if (near) lightAt(x, y + .4, z, g.col, 40, .1, c)
}
// the REAR button
function rearFire(c) {
 const g = c.rearW; if (!g || !c.alive || !G.guns || (c.rearCD || 0) > 0) return 0; c.rearCD = g.cd * (c.od > 0 ? .5 : 1); c.rearMax = c.rearCD; wst(c, g);
 const [bx, bz] = toWorld(c, -c.L - .8, 0), by = c.y + .6, b = fwd(c, _f), ax = -b.x, az = -b.z; if (c.me) { say(g.n.toUpperCase(), .9, 'good'); buzz(25) }
 if (g.t === 'mine') { c.mn = (c.mn || 0) + 1; c.mnT = 0; dropMine(c) }
 else if (g.t === 'oil') { for (let n = 0; n < 3; n++) { const [x, z] = toWorld(c, -c.L - 1.5 - n * 2.4, rnd(-1.2, 1.2)); zoneAdd('oil', x, z, rnd(2.2, 2.9), 18, c) } fx('splat', c.me ? .8 : .5 * dv(c.x, c.z), 1, .1) }
 else if (g.t === 'rgun') { c.rgunT = 1.1 }
 else if (g.t === 'smoke') { c.cloak = 3; for (let i = 0; i < 46; i++) PSMK.add(bx + rnd(-3, 3), by + rnd(2), bz + rnd(-3, 3), ax * rnd(2, 6) + rnd(-3, 3), rnd(1, 3), az * rnd(2, 6) + rnd(-3, 3), rnd(2.5, 4), rnd(3, 5), 2, .82, .82, .84, .7, -.3, .5); fx('wind', c.me ? .8 : .5 * dv(c.x, c.z), 1, .1) }
 else if (g.t === 'napalm') { for (let n = 0; n < 5; n++) setTimeout(() => { if (!G || !c.alive) return; const [x, z] = toWorld(c, -c.L - 1.5, 0); zoneAdd('fire', x, z, 1.9, 6, c); for (let k = 0; k < 6; k++) fire(x, hgt(x, z) + .2, z, 1.2) }, n * 160); fx('flame', c.me ? .8 : .5 * dv(c.x, c.z), 1, .1) }
 else if (g.t === 'strip') { const [x, z] = toWorld(c, -c.L - 3, 0); zoneAdd('strip', x, z, 3, 14, c); fx('thud', c.me ? .7 : .4 * dv(c.x, c.z), .8, .1) }
 else if (g.t === 'junk') { for (let n = 0; n < 5; n++) { const [tx, tz] = toWorld(c, -c.L - rnd(6, 15), rnd(-6, 6)); shell(c, c.x, c.y + 1.4, c.z, tx, tz, rnd(.6, .9), {grav: 1, dmg: 20, sz: .9, how: 'total', geo: bagGeo, mat: bagMat}) } fx('toomp', c.me ? .8 : .5 * dv(c.x, c.z), 1, .1) }
 else if (g.t === 'rmsl') { for (const s of [-.25, .25]) { const ca = M.cos(s), sa = M.sin(s), dx = ax * ca - az * sa, dz = ax * sa + az * ca; let best = null, bd = 60; for (const o of enemies(c)) { const [u] = toLocal(c, o.x, o.z), d = M.hypot(o.x - c.x, o.z - c.z); if (u < 0 && d < bd) { bd = d; best = o } } shell(c, bx, by + .4, bz, 0, 0, 1, {vx: dx * 30 + c.vx, vy: 3, vz: dz * 30 + c.vz, tg: best, dmg: 24, sz: 1, how: 'total'}) } sfx.rocket() }
 return 1 }
// auto-fire for the rear: something close behind you (or, for the smoke screen, anything chasing hard)
function rearWants(c) { for (const o of enemies(c)) { if (o.civ && !o.cop) continue; const [u, v] = toLocal(c, o.x, o.z); if (u < -1 && u > -(c.rearW.t === 'rmsl' ? 40 : 18) && M.abs(v) < (c.rearW.t === 'rmsl' ? 12 : 5)) return true } return false }
// rear gun burst and the bumper's always-on parts, every frame
function loStep(c, dt) {
 if (c.rearCD > 0) c.rearCD -= dt; if (c.od > 0) c.od -= dt;
 if (c.rgunT > 0 && c.alive) { c.rgunT -= dt; c.rgT = (c.rgT || 0) - dt; if (c.rgT <= 0) { c.rgT = .07; const b = fwd(c, _f), [x, z] = toWorld(c, -c.L - .4, 0), y = c.y + .9, g = WK.rgun; g.sp = 150; g.w = 2.2; const sp = rnd(-1, 1) * .04; shoot(c, g, x, y, z, -b.x * M.cos(sp) + b.z * M.sin(sp), 0, -b.z * M.cos(sp) - b.x * M.sin(sp)); if (camDist2(c.x, c.z) < 3000) { MFL.push({x, y, z, dx: -b.x, dy: 0, dz: -b.z, t: .05, s: .9, r: rnd(TAU)}); sfx.gun(c.me ? .6 : .3) } } }
 const bw = c.bumpW; if (!bw || !c.alive) return;
 if (bw.t === 'saws' && c.md.spins) for (const s of c.md.spins) s.rotation.z -= dt * 30;
 if (bw.t === 'magnet') { const f = fwd(c, _f); for (const o of enemies(c)) { const dx = c.x - o.x, dz = c.z - o.z, d = M.hypot(dx, dz); if (d > 14 || d < 3) continue; if ((-dx * f.x - dz * f.z) / d < .75) continue; o.vx += dx / d * 9 * dt; o.vz += dz / d * 9 * dt; if (M.random() < dt * 6) ringFx(o.x, o.y + .5, o.z, bw.col, 2.5, .3) } }
}
// bumper contact: called from the crash handler with the car that hit (a) and the one it hit (b)
function bumpHit(a, b, px, pz, nx, nz, k) {
 const g = a.bumpW; if (!g || k < 3 || zone(a, px, pz) !== 'F') return; wst(a, g); const [u, v] = [nx, nz], py = a.y + .7;
 if (g.t === 'plow') { throwCar(b, u, v, M.min(22, 6 + k * .5), M.min(5, 1 + k * .12)); sparks(px, py, pz, 14, u, v) }
 else if (g.t === 'saws') { hurt(b, 4 + k * .2, a, 'total'); for (let i = 0; i < 3; i++) sparks(px, py, pz, 10, u, v); fx('wheel', .5 * dv(px, pz), 1.4, .08) }
 else if (g.t === 'prongs') { b.emp = M.max(b.emp || 0, 1.4); bolt(px, py + .3, pz, b.x, b.y + 1.2, b.z, g.col); bolt(px, py, pz, b.x + rnd(-1, 1), b.y + .5, b.z + rnd(-1, 1), '#ffffff'); fx('zap', .7 * dv(px, pz), 1, .1) }
 else if (g.t === 'flamer') { b.burn = M.max(b.burn || 0, 3); b.burnBy = a; for (let i = 0; i < 26; i++) PFLM.add(px, py, pz, u * rnd(6, 14) + rnd(-3, 3), rnd(1, 4), v * rnd(6, 14) + rnd(-3, 3), rnd(.4, .7), rnd(1.2, 2.2), 7, 1, rnd(.5, .8), .2, .9, -1, 1.2); fx('flame', .6 * dv(px, pz), 1.2, .15) }
 else if (g.t === 'magnet') { ringFx(px, py, pz, g.col, 4, .35) }
}
// arm a car with its loadout when it is made
function arm(c, lo) { c.lo = lo || {hood: 'gat'}; const lv = c.lo.lv || {}, h0 = wOf(c.lo.hood) || WK.gat, h = mkW(h0, lv.hood); c.gun = c.gun ? Object.assign({}, GUNS[0], h, {dmg: GUNS[0].dmg * (h.t === 'bul' ? (h0.rate / .065) * (h0.pellets ? 1 / h0.pellets * .6 : 1) : 1)}) : null; const on = !!c.gun; c.roofW = on ? mkW(wOf(c.lo.roof), lv.roof) : null; c.rearW = on ? mkW(wOf(c.lo.rear), lv.rear) : null; c.bumpW = on ? mkW(wOf(c.lo.bump), lv.bump) : null; c.rearCD = 1; c.rearMax = 1 }
