// ================= sprite layers (instanced flat quads, atlas frames) =================
function glowAtlas() {
  const S = 128, c = document.createElement('canvas'); c.width = S * 4; c.height = S * 2; const x = c.getContext('2d');
  const cell = (i, f) => { x.save(); x.translate((i % 4) * S + S / 2, M.floor(i / 4) * S + S / 2); f(); x.restore() };
  const rg = (r, stops) => { const g = x.createRadialGradient(0, 0, 0, 0, 0, r); stops.forEach(([o, c]) => g.addColorStop(o, c)); return g };
  cell(0, () => { x.fillStyle = rg(60, [[0, '#fff'], [.25, 'rgba(255,255,255,.7)'], [1, 'rgba(255,255,255,0)']]); x.fillRect(-64, -64, 128, 128) });
  cell(1, () => { x.scale(.32, 1); x.fillStyle = rg(60, [[0, '#fff'], [.45, 'rgba(255,255,255,.85)'], [1, 'rgba(255,255,255,0)']]); x.fillRect(-200, -64, 400, 128) });
  cell(2, () => { x.strokeStyle = '#fff'; x.lineWidth = 8; x.shadowColor = '#fff'; x.shadowBlur = 14; x.beginPath(); x.arc(0, 0, 48, 0, TAU); x.stroke() });
  cell(3, () => { x.scale(.08, 1); x.fillStyle = rg(60, [[0, '#fff'], [1, 'rgba(255,255,255,0)']]); x.fillRect(-900, -64, 1800, 128) });
  cell(4, () => { x.fillStyle = rg(60, [[0, '#fff'], [.12, 'rgba(255,255,255,.8)'], [1, 'rgba(255,255,255,0)']]); x.fillRect(-64, -64, 128, 128); x.fillStyle = '#fff'; for (const r of [0, PI / 2]) { x.save(); x.rotate(r); x.scale(1, .06); x.beginPath(); x.arc(0, 0, 62, 0, TAU); x.fill(); x.restore() } });
  cell(5, () => { x.fillStyle = rg(60, [[0, '#fff'], [.38, '#fff'], [.5, 'rgba(255,255,255,.75)'], [1, 'rgba(255,255,255,0)']]); x.fillRect(-64, -64, 128, 128) });
  cell(6, () => { x.fillStyle = rg(58, [[0, 'rgba(255,255,255,.05)'], [.8, 'rgba(255,255,255,.18)'], [.95, 'rgba(255,255,255,.85)'], [1, 'rgba(255,255,255,0)']]); x.beginPath(); x.arc(0, 0, 60, 0, TAU); x.fill() });
  cell(7, () => { for (let i = 0; i < 9; i++) { const px = rnd(-22, 22), py = rnd(-22, 22), r = rnd(22, 38); const g = x.createRadialGradient(px, py, 0, px, py, r); g.addColorStop(0, 'rgba(255,255,255,.5)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.beginPath(); x.arc(px, py, r, 0, TAU); x.fill() } });
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
class Layer {
  constructor(max, tex, gx, gy, blend, order, depth = false) {
    this.max = max; this.n = 0; this.list = []; this.tmp = [];
    const q = new THREE.PlaneGeometry(1, 1).rotateX(-PI / 2), g = new THREE.InstancedBufferGeometry();
    g.index = q.index; g.setAttribute('position', q.attributes.position); g.setAttribute('uv', q.attributes.uv);
    const A = (n, s) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(max * s), s); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(n, a); return a };
    this.aP = A('iPos', 3); this.aS = A('iSize', 2); this.aR = A('iRot', 1); this.aF = A('iFrame', 1); this.aC = A('iCol', 4);
    g.instanceCount = 0; this.g = g;
    const m = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, depthTest: depth, blending: blend,
      uniforms: { uMap: { value: tex }, uGrid: { value: new THREE.Vector2(gx, gy) } },
      vertexShader: `attribute vec3 iPos; attribute vec2 iSize; attribute float iRot; attribute float iFrame; attribute vec4 iCol; uniform vec2 uGrid; varying vec2 vUv; varying vec4 vCol;
      void main(){ vec2 p = position.xz * iSize; float c = cos(iRot), s = sin(iRot); p = vec2(p.x*c - p.y*s, p.x*s + p.y*c);
        float f = floor(iFrame + .5); float cx = mod(f, uGrid.x), cy = floor(f / uGrid.x);
        vUv = (vec2(cx, uGrid.y - 1. - cy) + uv) / uGrid; vCol = iCol;
        gl_Position = projectionMatrix * viewMatrix * vec4(iPos + vec3(p.x, 0., p.y), 1.); }`,
      fragmentShader: `uniform sampler2D uMap; varying vec2 vUv; varying vec4 vCol; void main(){ vec4 t = texture2D(uMap, vUv); gl_FragColor = t * vCol; if (gl_FragColor.a < .003) discard; }`
    });
    this.mesh = new THREE.Mesh(g, m); this.mesh.frustumCulled = false; this.mesh.renderOrder = order; scene.add(this.mesh);
  }
  add(o) { if (this.list.length >= this.max) return null; const p = Object.assign({ x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, life: 1, t: 0, s0: 1, s1: 1, sx: 1, rot: 0, vr: 0, f0: 0, fn: 1, fps: 0, r: 1, g: 1, b: 1, a0: 1, a1: 0, drag: 0, gs: 0 }, o); this.list.push(p); return p }
  update(dt) {
    const L = this.list, P = this.aP.array, Sz = this.aS.array, R = this.aR.array, F = this.aF.array, C = this.aC.array; let n = 0;
    const scroll = W.spd * dt;
    for (let i = 0; i < L.length; i++) {
      const p = L[i]; p.t += dt;
      if (p.t >= p.life || p.dead) { L[i] = L[L.length - 1]; L.pop(); i--; continue }
      if (p.t < 0) continue;
      const k = p.t / p.life, dr = p.drag ? M.max(0, 1 - p.drag * dt) : 1;
      p.vx *= dr; p.vz *= dr; p.vy *= dr; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt + (p.gs ? scroll : 0); p.rot += p.vr * dt;
      const s = p.s0 + (p.s1 - p.s0) * k, a = p.a0 + (p.a1 - p.a0) * k;
      P[n * 3] = p.x; P[n * 3 + 1] = p.y; P[n * 3 + 2] = p.z; Sz[n * 2] = s * p.sx; Sz[n * 2 + 1] = s; R[n] = p.rot;
      F[n] = p.fps ? p.f0 + M.min(p.fn - 1, M.floor(p.t * p.fps)) : p.f0; C[n * 4] = p.r; C[n * 4 + 1] = p.g; C[n * 4 + 2] = p.b; C[n * 4 + 3] = a; n++;
    }
    for (const p of this.tmp) { if (n >= this.max) break; P[n * 3] = p.x; P[n * 3 + 1] = p.y; P[n * 3 + 2] = p.z; Sz[n * 2] = p.s * (p.sx || 1); Sz[n * 2 + 1] = p.s; R[n] = p.rot || 0; F[n] = p.f || 0; C[n * 4] = p.r ?? 1; C[n * 4 + 1] = p.g ?? 1; C[n * 4 + 2] = p.b ?? 1; C[n * 4 + 3] = p.a ?? 1; n++ }
    this.tmp.length = 0;
    this.n = n; this.g.instanceCount = n;
    for (const a of [this.aP, this.aS, this.aR, this.aF, this.aC]) { a.needsUpdate = true; a.addUpdateRange ? (a.clearUpdateRanges(), a.addUpdateRange(0, n * a.itemSize)) : 0 }
  }
  once(o) { this.tmp.push(o) }
  clear() { this.list.length = 0; this.tmp.length = 0; this.g.instanceCount = 0 }
}
// enemy shots: dark rim, bright body, white core, so they read on sand, snow and sea (playbook 4.9)
function shotAtlas() {
  const S = 96, c = document.createElement('canvas'); c.width = S * 4; c.height = S * 2; const x = c.getContext('2d');
  const cols = [['#ff7a1a', '#ffd27a'], ['#ff3ab0', '#ffb0e4'], ['#25c8ff', '#b8f0ff'], ['#9dff2a', '#e4ffb0']];
  const orb = (i, [a, b], r) => { x.save(); x.translate((i % 4) * S + S / 2, M.floor(i / 4) * S + S / 2);
    const g = x.createRadialGradient(0, 0, r * .6, 0, 0, r * 1.45); g.addColorStop(0, a + 'aa'); g.addColorStop(1, a + '00'); x.fillStyle = g; x.beginPath(); x.arc(0, 0, r * 1.45, 0, TAU); x.fill();
    x.fillStyle = '#1a0606'; x.beginPath(); x.arc(0, 0, r, 0, TAU); x.fill();
    x.fillStyle = a; x.beginPath(); x.arc(0, 0, r * .82, 0, TAU); x.fill(); x.fillStyle = b; x.beginPath(); x.arc(0, 0, r * .55, 0, TAU); x.fill(); x.fillStyle = '#fff'; x.beginPath(); x.arc(0, 0, r * .3, 0, TAU); x.fill(); x.restore() };
  const ndl = (i, [a, b]) => { x.save(); x.translate((i % 4) * S + S / 2, M.floor(i / 4) * S + S / 2); x.scale(.42, 1.25); x.fillStyle = '#1a0606'; x.beginPath(); x.arc(0, 0, 30, 0, TAU); x.fill(); x.fillStyle = a; x.beginPath(); x.arc(0, 0, 25, 0, TAU); x.fill(); x.fillStyle = b; x.beginPath(); x.arc(0, 0, 16, 0, TAU); x.fill(); x.fillStyle = '#fff'; x.beginPath(); x.arc(0, 0, 8, 0, TAU); x.fill(); x.restore() };
  for (let i = 0; i < 4; i++) orb(i, cols[i], 30); ndl(4, cols[0]); ndl(5, cols[1]); orb(6, ['#b04aff', '#e8c0ff'], 32); ndl(7, cols[2]);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
let FXA, FXT, SOFT, BOOMS, PSH, ESH;
function initFx() {
  const gt = glowAtlas(), bt = texL.load('fx/boom.png'); bt.colorSpace = THREE.SRGBColorSpace;
  SOFT = new Layer(500, gt, 4, 2, THREE.NormalBlending, 3, false);        // shadows, smoke, scorch
  BOOMS = new Layer(260, bt, 9, 4, THREE.NormalBlending, 60, false);      // explosion flipbooks
  FXA = new Layer(1400, gt, 4, 2, THREE.AdditiveBlending, 65, false);     // sparks, glows, player shots
  FXT = new Layer(300, gt, 4, 2, THREE.AdditiveBlending, 88, false);      // pickups and glows over everything
  PSH = new Layer(700, gt, 4, 2, THREE.AdditiveBlending, 66, false);      // player shots
  ESH = new Layer(900, shotAtlas(), 4, 2, THREE.NormalBlending, 92, false); // enemy shots, always on top
}
function updateFx(dt) { SOFT.update(dt); BOOMS.update(dt); FXA.update(dt); FXT.update(dt); PSH.update(dt); ESH.update(dt) }
function clearFx() { SOFT.clear(); BOOMS.clear(); FXA.clear(); FXT.clear(); PSH.clear(); ESH.clear() }

// ================= effects =================
function flash(x, y, z, s, r = 1, g = .8, b = .5, life = .18) { FXA.add({ x, y, z, s0: s, s1: s * 1.6, life, f0: 0, r, g, b, a0: 1, a1: 0 }) }
function sparks(x, y, z, n, sp = 18, r = 1, g = .75, b = .35, gs = 0) {
  for (let i = 0; i < n; i++) { const a = rnd(TAU), v = rnd(.3, 1) * sp; FXA.add({ x, y, z, vx: M.sin(a) * v, vz: M.cos(a) * v, rot: M.atan2(M.sin(a), -M.cos(a)), life: rnd(.18, .45), s0: rnd(.5, 1), s1: .1, sx: .25, f0: 3, r, g, b, a0: 1, a1: 0, drag: 3, gs }) }
}
function smoke(x, y, z, n, s = 2, gs = 0, dark = .25) {
  for (let i = 0; i < n; i++) { const a = rnd(TAU), v = rnd(.5, 3); const c = dark + rnd(0, .12); SOFT.add({ x: x + rnd(-.6, .6), y, z: z + rnd(-.6, .6), vx: M.sin(a) * v, vz: M.cos(a) * v - 2, life: rnd(1, 2.2), s0: s * rnd(.6, 1), s1: s * rnd(1.8, 2.8), rot: rnd(TAU), vr: rnd(-.6, .6), f0: 7, r: c, g: c, b: c, a0: .75, a1: 0, drag: 1.2, gs }) }
}
function boom(x, y, z, size = 1, gs = 0) {
  BOOMS.add({ x, y, z, s0: 3.2 * size, s1: 4.4 * size, life: .5, f0: 0, fn: 8, fps: 17, rot: rnd(TAU), gs });
  if (size > 1.3) for (let i = 0; i < 3; i++) BOOMS.add({ x: x + rnd(-1.6, 1.6) * size, y, z: z + rnd(-1.6, 1.6) * size, s0: 2 * size, s1: 3 * size, life: .5, t: -rnd(.05, .25), f0: 0, fn: 8, fps: 17, rot: rnd(TAU), gs });
  flash(x, y + .5, z, 7 * size, 1, .8, .45, .22);
  sparks(x, y, z, M.round(8 + 8 * size), 16 + 6 * size, 1, .7, .3, gs);
  for (let i = 0; i < 2 + size * 2; i++) BOOMS.add({ x: x + rnd(-1, 1), y: y - .2, z: z + rnd(-1, 1), vz: -1, s0: 1.6 * size, s1: 3.6 * size, life: rnd(1.1, 1.8), t: -.12, f0: 18 + rint(0, 8), rot: rnd(TAU), vr: rnd(-.5, .5), a0: .7, a1: 0, gs, drag: .5 });
  if (gs) SOFT.add({ x, y: y + .05, z, life: 9, s0: 4 * size, s1: 4 * size, f0: 0, r: .05, g: .04, b: .03, a0: .55, a1: .2, gs: 1, rot: rnd(TAU) }); // scorch
}
function shockwave(x, y, z, s, r = 1, g = .8, b = .5) { FXA.add({ x, y, z, s0: s * .2, s1: s, life: .45, f0: 2, r, g, b, a0: .9, a1: 0 }) }
// trauma-squared camera shake (playbook 3.3)
let trauma = 0;
function addTrauma(t) { if (S.set.shake) trauma = M.min(1, trauma + t) }
function applyShake(dt) {
  const s = trauma * trauma, t = performance.now() / 1000;
  camera.position.x = 1.1 * s * (vnoise(t * 22, 1) - .5) * 2; camera.position.z = 1.1 * s * (vnoise(t * 22, 9) - .5) * 2;
  camera.rotation.y = .02 * s * (vnoise(t * 20, 5) - .5);
  trauma = M.max(0, trauma - 1.4 * dt);
}
