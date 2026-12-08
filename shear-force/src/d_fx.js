// ===== Shear Force — effects: Kenney flipbooks, tracers, bullets, grenades =====
const TL = new THREE.TextureLoader(), FXT = {};
function loadFX() {
  const L = (n, cols, rows) => new Promise(r => TL.load('fx/' + n + '.png', t => { t.colorSpace = THREE.SRGBColorSpace; FXT[n] = { t, cols, rows, n: cols * rows }; r() }, undefined, r));
  return Promise.all([L('boom', 3, 3), L('fire', 3, 3), L('flash', 3, 3), L('puff', 3, 3), L('smoke', 3, 3)]);
}
let SPR = [], TRC = [], EB = [], NADES = [], LIGHTS = [];
// flipbook sprite: stepped frames (snappy, like the playbook asks)
function flip(kind, pos, size, dur = .55, o = {}) {
  const F = FXT[kind]; if (!F) return; const tex = F.t.clone(); tex.needsUpdate = true; tex.repeat.set(1 / F.cols, 1 / F.rows);
  const m = new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, blending: o.add ? THREE.AdditiveBlending : THREE.NormalBlending, opacity: o.op ?? 1, fog: false });
  const s = new THREE.Sprite(m); s.position.copy(pos); s.scale.setScalar(size); s.material.rotation = o.rot ?? rnd(0, 6.28); scene.add(s);
  SPR.push({ s, F, tex, t: 0, dur, vy: o.vy || 0, grow: o.grow || 0, size, fps: o.fps });
}
function updSprites(dt) {
  for (const p of SPR) {
    p.t += dt; const k = p.t / p.dur, fr = Math.min(p.F.n - 1, Math.floor(k * p.F.n));
    p.tex.offset.set((fr % p.F.cols) / p.F.cols, 1 - (Math.floor(fr / p.F.cols) + 1) / p.F.rows);
    p.s.position.y += p.vy * dt; if (p.grow) p.s.scale.setScalar(p.size * (1 + p.grow * k));
    if (k > .75) p.s.material.opacity = Math.max(0, (1 - k) * 4);
  }
  SPR = SPR.filter(p => { if (p.t >= p.dur) { scene.remove(p.s); p.s.material.dispose(); p.tex.dispose(); return false } return true });
}
function flashLight(pos, color = 0xffaa55, I = 40, d = .18) { const l = new THREE.PointLight(color, I, 14, 2); l.position.copy(pos); scene.add(l); LIGHTS.push({ l, t: 0, d, I }) }
function updLights(dt) { for (const L of LIGHTS) { L.t += dt; L.l.intensity = L.I * Math.max(0, 1 - L.t / L.d) } LIGHTS = LIGHTS.filter(L => { if (L.t >= L.d) { scene.remove(L.l); return false } return true }) }
// tracer: thin bright line that snaps
const trMat = new THREE.LineBasicMaterial({ color: 0xffe9a0, transparent: true, fog: false });
function tracer(a, b, col) {
  const g = new THREE.BufferGeometry().setFromPoints([a.clone(), b.clone()]); const m = trMat.clone(); if (col) m.color.set(col); const l = new THREE.Line(g, m); scene.add(l); TRC.push({ l, t: 0 });
}
function updTracers(dt) { for (const T of TRC) { T.t += dt; T.l.material.opacity = 1 - T.t / .08 } TRC = TRC.filter(T => { if (T.t > .08) { scene.remove(T.l); T.l.geometry.dispose(); return false } return true }) }
// muzzle flash = additive flash flipbook + light
function muzzle(pos, big = 1) { flip('flash', pos, .9 * big, .09, { add: true }); flashLight(pos, 0xffc070, 18 * big, .07) }
function sparks(pos, n = 1) { flip('puff', pos, .55 * n, .35, { op: .9 }); flashLight(pos, 0xffe0a0, 6, .05) }
function dustHit(pos) { flip('puff', pos, .7, .45, { vy: .6, grow: .6 }) }
function explosion(pos, r = 1) {
  flip('boom', pos.clone().add(V3(0, .3 * r, .2)), 3.2 * r, .6, {}); flip('fire', pos.clone().add(V3(0, .5 * r, .3)), 2.6 * r, .7, { add: true });
  for (let i = 0; i < 4; i++) flip('smoke', pos.clone().add(V3(rnd(-.6, .6) * r, rnd(.4, 1.2) * r, 0)), rnd(1.4, 2.2) * r, rnd(1, 1.6), { vy: 1.2, grow: .8, op: .8 });
  flashLight(pos.clone().add(V3(0, 1, 1)), 0xff9a40, 90 * r, .35); shake(.45 * r); sfx('boom', 1); buzz(30);
}
// enemy bullets: visible glowing rounds, so ducking is a read, not a guess
const ebGeo = new THREE.SphereGeometry(.09, 8, 6), ebMat = new THREE.MeshBasicMaterial({ color: 0xffd34a, fog: false });
function enemyBullet(from, to, dur, hit) {
  const m = new THREE.Mesh(ebGeo, ebMat); m.position.copy(from); scene.add(m);
  const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: 0xffb040, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })); glow.scale.setScalar(.6); m.add(glow);
  EB.push({ m, from: from.clone(), to: to.clone(), t: 0, dur, hit });
}
const nadeGeo = new THREE.SphereGeometry(.16, 10, 8), nadeMat = new THREE.MeshLambertMaterial({ color: 0x3d4a28 });
function throwNade(from, to, dur) { const m = new THREE.Mesh(nadeGeo, nadeMat); m.position.copy(from); m.castShadow = true; scene.add(m); NADES.push({ m, from: from.clone(), to: to.clone(), t: 0, dur, dead: false }) }
let trauma = 0;
function shake(a) { if (SAVE.shake) trauma = Math.min(1, trauma + a) }
function clearFX() { [...SPR.map(p => p.s), ...TRC.map(t => t.l), ...EB.map(b => b.m), ...NADES.map(n => n.m), ...LIGHTS.map(l => l.l)].forEach(o => scene.remove(o)); SPR = []; TRC = []; EB = []; NADES = []; LIGHTS = [] }
