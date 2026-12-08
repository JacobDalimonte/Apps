
// ================= particles: one draw call for fire, smoke, sparks and trails =================
const PMAX = WEAK ? 2600 : 4200;
const pPos = new Float32Array(PMAX * 3), pCol = new Float32Array(PMAX * 4), pSize = new Float32Array(PMAX);
const pGeo = new THREE.BufferGeometry();
pGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3).setUsage(THREE.DynamicDrawUsage));
pGeo.setAttribute('col', new THREE.BufferAttribute(pCol, 4).setUsage(THREE.DynamicDrawUsage));
pGeo.setAttribute('size', new THREE.BufferAttribute(pSize, 1).setUsage(THREE.DynamicDrawUsage));
function blobTex() {
  const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d');
  const g = x.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.25, 'rgba(255,255,255,.75)'); g.addColorStop(.6, 'rgba(255,255,255,.18)'); g.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = g; x.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 40; i++) { x.globalCompositeOperation = 'destination-out'; x.fillStyle = `rgba(0,0,0,${rnd(.05, .18)})`; x.beginPath(); x.arc(64 + rnd(-40, 40), 64 + rnd(-40, 40), rnd(6, 20), 0, TAU); x.fill() }
  const t = new THREE.CanvasTexture(c); return t;
}
const pMat = new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  uniforms: { map: { value: blobTex() }, scale: { value: 600 } },
  vertexShader: `attribute float size;attribute vec4 col;varying vec4 vC;uniform float scale;void main(){vec4 mv=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*mv;gl_PointSize=min(size*scale/max(-mv.z,1.),900.);vC=col;}`,
  fragmentShader: `uniform sampler2D map;varying vec4 vC;void main(){vec4 t=texture2D(map,gl_PointCoord);gl_FragColor=vec4(vC.rgb*t.rgb*vC.a,t.a*vC.a);}`,
});
const pts = new THREE.Points(pGeo, pMat); pts.frustumCulled = false; scene.add(pts);
// particle store (struct of arrays)
const P = { n: 0, x: new Float32Array(PMAX), y: new Float32Array(PMAX), z: new Float32Array(PMAX), vx: new Float32Array(PMAX), vy: new Float32Array(PMAX), vz: new Float32Array(PMAX), life: new Float32Array(PMAX), max: new Float32Array(PMAX), s0: new Float32Array(PMAX), s1: new Float32Array(PMAX), r: new Float32Array(PMAX), g: new Float32Array(PMAX), b: new Float32Array(PMAX), a: new Float32Array(PMAX), drag: new Float32Array(PMAX) };
function emit(p, v, life, s0, s1, c, a = 1, drag = 0) {
  let i = P.n; if (i >= PMAX) { i = (M.random() * PMAX) | 0 } else P.n++;
  P.x[i] = p.x; P.y[i] = p.y; P.z[i] = p.z; P.vx[i] = v ? v.x : 0; P.vy[i] = v ? v.y : 0; P.vz[i] = v ? v.z : 0;
  P.life[i] = P.max[i] = life; P.s0[i] = s0; P.s1[i] = s1; P.r[i] = c[0]; P.g[i] = c[1]; P.b[i] = c[2]; P.a[i] = a; P.drag[i] = drag;
}
function updParticles(dt) {
  let i = 0;
  while (i < P.n) {
    P.life[i] -= dt;
    if (P.life[i] <= 0) { const j = --P.n; for (const k of ['x', 'y', 'z', 'vx', 'vy', 'vz', 'life', 'max', 's0', 's1', 'r', 'g', 'b', 'a', 'drag']) P[k][i] = P[k][j]; continue }
    const dr = P.drag[i] ? M.exp(-P.drag[i] * dt) : 1;
    P.vx[i] *= dr; P.vy[i] *= dr; P.vz[i] *= dr;
    P.x[i] += P.vx[i] * dt; P.y[i] += P.vy[i] * dt; P.z[i] += P.vz[i] * dt;
    const t = 1 - P.life[i] / P.max[i];
    pPos[i * 3] = P.x[i]; pPos[i * 3 + 1] = P.y[i]; pPos[i * 3 + 2] = P.z[i];
    pSize[i] = P.s0[i] + (P.s1[i] - P.s0[i]) * t;
    const fade = t < .1 ? t * 10 : 1 - (t - .1) / .9;
    // fire cools from white-yellow toward its colour
    const heat = M.max(0, 1 - t * 2.2) * .6;
    pCol[i * 4] = M.min(2.5, P.r[i] + heat); pCol[i * 4 + 1] = M.min(2.5, P.g[i] + heat * .8); pCol[i * 4 + 2] = M.min(2.5, P.b[i] + heat * .5); pCol[i * 4 + 3] = P.a[i] * fade;
    i++;
  }
  pGeo.setDrawRange(0, P.n);
  pGeo.attributes.position.needsUpdate = pGeo.attributes.col.needsUpdate = pGeo.attributes.size.needsUpdate = true;
  pMat.uniforms.scale.value = H * DPR * .5 / M.tan(cam.fov * M.PI / 360) * .5;
}
const _pv = V3(), _pv2 = V3();
function sparks(p, c, n = 8) {
  for (let i = 0; i < n; i++) { _pv.set(rnd(-1, 1), rnd(-1, 1), rnd(-1, 1)).normalize().multiplyScalar(rnd(20, 90)); emit(p, _pv, rnd(.15, .4), rnd(.6, 1.4), .1, [c[0] * 1.6, c[1] * 1.6, c[2] * 1.6], 1, 2) }
  emit(p, null, .12, 5, 9, [c[0] * 1.5, c[1] * 1.5, c[2] * 1.5], 1);
}
function flash(p, c, s) { emit(p, null, .06, s, s * 1.4, [c[0] * 2, c[1] * 2, c[2] * 2], 1) }
function puff(p, c, s, life, spread) { _pv.set(rnd(-1, 1), rnd(-1, 1), rnd(-1, 1)).multiplyScalar(spread || 0); emit(p, _pv, life, s, s * 1.8, c, .8, 1) }
// explosion lights: a small pool of point lights moved to the latest big blasts
const BLIGHTS = []; for (let i = 0; i < 3; i++) { const l = new THREE.PointLight(0xffa050, 0, 900, 1.6); scene.add(l); BLIGHTS.push({ l, t: 0 }) }
let bli = 0;
function boom(p, size = 1, ship = true) {
  const s = size;
  for (let i = 0; i < 26 * M.min(2.4, s); i++) { _pv.set(rnd(-1, 1), rnd(-1, 1), rnd(-1, 1)).normalize().multiplyScalar(rnd(4, 38) * s); emit(_pv2.copy(p).addScaledVector(_pv, .15), _pv, rnd(.5, 1.3), rnd(6, 14) * s, rnd(16, 34) * s, [1, rnd(.35, .6), .12], 1, 1.6) }
  for (let i = 0; i < 16 * M.min(2, s); i++) { _pv.set(rnd(-1, 1), rnd(-1, 1), rnd(-1, 1)).normalize().multiplyScalar(rnd(60, 220) * M.sqrt(s)); emit(p, _pv, rnd(.4, 1.1), rnd(1, 2.2), .2, [1.4, .9, .5], 1, 1.2) }
  for (let i = 0; i < 10 * M.min(2, s); i++) { _pv.set(rnd(-1, 1), rnd(-1, 1), rnd(-1, 1)).normalize().multiplyScalar(rnd(5, 20) * s); emit(p, _pv, rnd(1.4, 2.6), rnd(10, 18) * s, rnd(30, 50) * s, [.12, .1, .1], .55, .8) }
  emit(p, null, .18, 30 * s, 80 * s, [2, 1.6, 1.2], 1);
  const L = BLIGHTS[bli = (bli + 1) % BLIGHTS.length]; L.l.position.copy(p); L.l.intensity = 2600 * s; L.l.distance = 500 * s + 400; L.t = .5;
  const d = p.distanceTo(cam.position);
  if (ship) sfx(s > 3 ? 'bigboom' : 'boom', M.min(1, .45 + s * .15), s > 3 ? 1 : rnd(.9, 1.15), p);
  if (d < 600) addTrauma(clamp((600 - d) / 600 * .5 * M.min(2, s), 0, .6));
}
const DEB = [];
const debGeo = new THREE.BoxGeometry(1, .5, 1.6);
function debris(p, vel, srcMesh) {
  let mat = MAT.hullDark; srcMesh && srcMesh.traverse(o => { if (o.isMesh) mat = o.material });
  const m = new THREE.Mesh(debGeo, mat); const s = rnd(.8, 2.4); m.scale.set(s, s * rnd(.3, 1), s); m.position.copy(p); scene.add(m);
  DEB.push({ m, v: V3(rnd(-1, 1), rnd(-1, 1), rnd(-1, 1)).normalize().multiplyScalar(rnd(20, 70)).add(_pv.copy(vel).multiplyScalar(.5)), w: V3(rnd(-4, 4), rnd(-4, 4), rnd(-4, 4)), life: rnd(2.5, 4), fire: M.random() < .6 });
  if (DEB.length > 60) { const o = DEB.shift(); scene.remove(o.m) }
}
function updFx(dt) {
  updParticles(dt);
  for (let i = DEB.length - 1; i >= 0; i--) { const d = DEB[i]; d.life -= dt; d.m.position.addScaledVector(d.v, dt); d.m.rotation.x += d.w.x * dt; d.m.rotation.y += d.w.y * dt; if (d.fire && M.random() < .5) puff(d.m.position, [1, .45, .12], 2.4, .5, 1); if (d.life <= 0) { scene.remove(d.m); DEB.splice(i, 1) } }
  for (const L of BLIGHTS) { if (L.t > 0) { L.t -= dt; L.l.intensity *= M.exp(-dt * 6); if (L.t <= 0) L.l.intensity = 0 } }
}
// engine trails: called per ship per frame
function engineFx(s, dt) {
  const b = s.boosting ? 1.6 : 1, c = s.player ? [.45, .75, 1.2] : s.team === 1 ? [1.2, .45, .3] : s.team === 2 ? [1, .8, .5] : [.5, .8, 1.2];
  if (s.cruise > 0 || GAME.lane) { c[0] *= 1.2; c[1] *= 1.1 }
  const d = cam.position.distanceToSquared(s.pos); if (d > 4000 * 4000) return;
  for (const e of s.eng) {
    _pv.copy(e).applyQuaternion(s.q).add(s.pos);
    emit(_pv, null, .05, s.w * .12 * b + 1.2, s.w * .1 * b, [c[0] * 1.3, c[1] * 1.3, c[2] * 1.3], 1);
    if (d < 1800 * 1800) { _pv2.copy(s.vel).multiplyScalar(.15); emit(_pv, _pv2, .22 * b, s.w * .08 * b + .6, .2, c, .55, 0) }
  }
}

// ================= camera shake (trauma squared) =================
let trauma = 0;
function addTrauma(t) { if (!SAVE.set.shake) return; trauma = M.min(1, trauma + t) }
function shakeCam(dt) {
  if (trauma <= 0) return; const s = trauma * trauma, t = performance.now() / 1000;
  cam.position.x += 1.6 * s * M.sin(t * 37.1) ; cam.position.y += 1.6 * s * M.sin(t * 41.7 + 1.3);
  cam.rotateZ(.04 * s * M.sin(t * 29.3 + 2.1)); trauma = M.max(0, trauma - 1.3 * dt);
}

// ================= space dust around the camera (sense of speed) =================
const DUSTN = 260, dustPos = new Float32Array(DUSTN * 6), dustGeo = new THREE.BufferGeometry();
dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPos, 3).setUsage(THREE.DynamicDrawUsage));
const dustMat = new THREE.LineBasicMaterial({ color: 0x9fd8ff, transparent: true, opacity: .45, blending: THREE.AdditiveBlending, depthWrite: false });
const dust = new THREE.LineSegments(dustGeo, dustMat); dust.frustumCulled = false; scene.add(dust);
const DUST = []; for (let i = 0; i < DUSTN; i++) DUST.push(V3(rnd(-300, 300), rnd(-300, 300), rnd(-300, 300)));
function updDust(vel, dt) {
  const c = cam.position, sp = vel.length(), streak = clamp(sp / 1000, .012, GAME.lane ? .09 : .045);
  for (let i = 0; i < DUSTN; i++) {
    const d = DUST[i];
    _pv.copy(d).sub(c);
    if (_pv.x > 300) d.x -= 600; else if (_pv.x < -300) d.x += 600;
    if (_pv.y > 300) d.y -= 600; else if (_pv.y < -300) d.y += 600;
    if (_pv.z > 300) d.z -= 600; else if (_pv.z < -300) d.z += 600;
    dustPos[i * 6] = d.x; dustPos[i * 6 + 1] = d.y; dustPos[i * 6 + 2] = d.z;
    dustPos[i * 6 + 3] = d.x - vel.x * streak; dustPos[i * 6 + 4] = d.y - vel.y * streak; dustPos[i * 6 + 5] = d.z - vel.z * streak;
  }
  dustGeo.attributes.position.needsUpdate = true; dustMat.opacity = clamp(.15 + sp / 600, .15, .7);
}
