// ===== Shear Force — effects: Kenney flipbooks, tracers, projectiles, debris =====
const TL = new THREE.TextureLoader(), FXT = {};
function loadFX() {
  const L = (n, cols, rows) => new Promise(r => TL.load('fx/' + n + '.png', t => { t.colorSpace = THREE.SRGBColorSpace; FXT[n] = { t, cols, rows, n: cols * rows }; r() }, undefined, r));
  return Promise.all([L('boom', 3, 3), L('fire', 3, 3), L('flash', 3, 3), L('puff', 3, 3), L('smoke', 3, 3)]);
}
const glowTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'); const g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.35, 'rgba(255,255,255,.6)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c) })();
let SPR = [], TRC = [], EB = [], LIGHTS = [], DEB = [];
function flip(kind, pos, size, dur = .55, o = {}) {
  const F = FXT[kind]; if (!F) return; const tex = F.t.clone(); tex.needsUpdate = true; tex.repeat.set(1 / F.cols, 1 / F.rows);
  const m = new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, blending: o.add ? THREE.AdditiveBlending : THREE.NormalBlending, opacity: o.op ?? 1, fog: false, color: o.color ?? 0xffffff });
  const s = new THREE.Sprite(m); s.position.copy(pos); s.scale.setScalar(size); m.rotation = o.rot ?? rnd(0, 6.28); scene.add(s);
  SPR.push({ s, F, tex, t: 0, dur, vy: o.vy || 0, grow: o.grow || 0, size });
}
function updSprites(dt) {
  for (const p of SPR) { p.t += dt; const k = p.t / p.dur, fr = Math.min(p.F.n - 1, Math.floor(k * p.F.n)); p.tex.offset.set((fr % p.F.cols) / p.F.cols, 1 - (Math.floor(fr / p.F.cols) + 1) / p.F.rows); p.s.position.y += p.vy * dt; if (p.grow) p.s.scale.setScalar(p.size * (1 + p.grow * k)); if (k > .75) p.s.material.opacity = Math.max(0, (1 - k) * 4) }
  SPR = SPR.filter(p => { if (p.t >= p.dur) { scene.remove(p.s); p.s.material.dispose(); p.tex.dispose(); return false } return true });
}
function flashLight(pos, color = 0xffaa55, I = 40, d = .18) { const l = new THREE.PointLight(color, I, 14, 2); l.position.copy(pos); scene.add(l); LIGHTS.push({ l, t: 0, d, I }) }
function updLights(dt) { for (const L of LIGHTS) { L.t += dt; L.l.intensity = L.I * Math.max(0, 1 - L.t / L.d) } LIGHTS = LIGHTS.filter(L => { if (L.t >= L.d) { scene.remove(L.l); return false } return true }) }
const trMat = new THREE.LineBasicMaterial({ color: 0xfff1b0, transparent: true, fog: false });
function tracer(a, b) { const g = new THREE.BufferGeometry().setFromPoints([a.clone(), b.clone()]); const l = new THREE.Line(g, trMat.clone()); scene.add(l); TRC.push({ l, t: 0 }) }
function updTracers(dt) { for (const T of TRC) { T.t += dt; T.l.material.opacity = 1 - T.t / .07 } TRC = TRC.filter(T => { if (T.t > .07) { scene.remove(T.l); T.l.geometry.dispose(); return false } return true }) }
function muzzle(pos, big = 1, col = 0xffc070) { flip('flash', pos, .8 * big, .08, { add: true, color: col }); flashLight(pos, col, 16 * big, .06) }
function sparks(pos, n = 1) { flip('flash', pos, .5 * n, .1, { add: true }); flip('puff', pos, .45 * n, .3, { op: .8 }) }
function dustHit(pos) { flip('puff', pos, .7, .45, { vy: .6, grow: .6 }) }
function gooSplat(pos, col = 0x7dff6a, s = 1) { flip('puff', pos, 1.3 * s, .45, { color: col, grow: 1 }); flip('flash', pos, 1.1 * s, .12, { add: true, color: col }); for (let i = 0; i < 6; i++) debris(null, pos, col, .09) }
function explosion(pos, r = 1) {
  flip('boom', pos.clone().add(V3(0, .4 * r, .3)), 3.6 * r, .62); flip('fire', pos.clone().add(V3(0, .6 * r, .5)), 3 * r, .75, { add: true });
  for (let i = 0; i < 5; i++) flip('smoke', pos.clone().add(V3(rnd(-.8, .8) * r, rnd(.6, 1.6) * r, 0)), rnd(1.6, 2.6) * r, rnd(1.2, 1.9), { vy: 1.3, grow: .9, op: .85 });
  flashLight(pos.clone().add(V3(0, 1.2, 1.5)), 0xff9a40, 120 * r, .4); shake(.5 * r); sfx(r > 1.2 ? 'carboom' : 'boom', 1); sfx('drop', .5); buzz(40);
}
// physics debris: Kenney car parts or little goo/metal bits
const bitGeo = new THREE.IcosahedronGeometry(1, 0);
function debris(model, pos, col, size = .15, vel) {
  let o; if (model) { o = prop(model, pos.x, pos.z, { w: size, y: pos.y }) } else { o = new THREE.Mesh(bitGeo, new THREE.MeshLambertMaterial({ color: col })); o.scale.setScalar(size); o.position.copy(pos); o.castShadow = true; scene.add(o) }
  const v = vel || V3(rnd(-3, 3), rnd(3, 7), rnd(-1, 2.5)); DEB.push({ o, v, r: V3(rnd(-8, 8), rnd(-8, 8), rnd(-8, 8)), t: 0, life: model ? 5 : 1.2 });
}
function updDebris(dt) {
  for (const d of DEB) { d.t += dt; d.v.y -= 15 * dt; d.o.position.addScaledVector(d.v, dt); d.o.rotation.x += d.r.x * dt; d.o.rotation.y += d.r.y * dt;
    if (d.o.position.y < .05) { d.o.position.y = .05; d.v.y *= -.35; d.v.x *= .6; d.v.z *= .6; d.r.multiplyScalar(.6) } if (d.t > d.life - .5 && !d.o.isGroup) d.o.scale.multiplyScalar(.9) }
  DEB = DEB.filter(d => { if (d.t > d.life) { scene.remove(d.o); return false } return true });
}
// brass shell casings from the hero's pistol
const shellGeo = new THREE.CylinderGeometry(.018, .018, .07, 6), shellMat = new THREE.MeshStandardMaterial({ color: 0xd9a63a, metalness: .8, roughness: .3 });
function shell(pos) { const m = new THREE.Mesh(shellGeo, shellMat); m.position.copy(pos); scene.add(m); DEB.push({ o: m, v: V3(rnd(-1.8, -.8), rnd(2.5, 3.5), rnd(.5, 1.5)), r: V3(rnd(10, 20), rnd(-5, 5), rnd(10, 20)), t: 0, life: 1.4 }) }
// enemy shots: glowing orbs you can see coming
function enemyShot(from, to, dur, col, size = .16) {
  const m = new THREE.Mesh(new THREE.SphereGeometry(size, 10, 8), new THREE.MeshBasicMaterial({ color: col, fog: false })); m.position.copy(from); scene.add(m);
  const g = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: col, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })); g.scale.setScalar(size * 7); m.add(g);
  EB.push({ m, from: from.clone(), to: to.clone(), t: 0, dur, col, trail: 0 });
}
// UFO tractor beam that lowers an alien
function beamFx(x, z) {
  const geo = new THREE.CylinderGeometry(.9, 1.6, 12, 20, 1, true); const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: 0x7dff9a, transparent: true, opacity: .0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false }));
  m.position.set(x, 6, z); scene.add(m); return m;
}
let trauma = 0;
function shake(a) { if (SAVE.shake) trauma = Math.min(1, trauma + a) }
function clearFX() { [...SPR.map(p => p.s), ...TRC.map(t => t.l), ...EB.map(b => b.m), ...LIGHTS.map(l => l.l), ...DEB.map(d => d.o)].forEach(o => scene.remove(o)); SPR = []; TRC = []; EB = []; LIGHTS = []; DEB = [] }
