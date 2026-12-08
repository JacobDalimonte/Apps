
// ================= hangar: the animated dock screen =================
// A real 3D bay inside the station: your ship hovers on a turntable pad, drones weld and fuss around it,
// a gantry crane drifts overhead, and space shows through the force field at the bay mouth.
// Docking flies you in through that mouth; launching flies you back out of it.
let HG = null, HG_ENV = null;
function hgTex(w, h, draw, rep) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep[0], rep[1]) } return t }
function buildHangar() {
  if (HG) return HG;
  // Built from the Quaternius Modular Sci-Fi MegaKit (CC0): real PBR trim-sheet walls, columns, floor plates and props,
  // scaled x3 into a fighter bay, lit by a real warehouse HDRI plus a few practical lights.
  const S = new THREE.Scene(), C = new THREE.PerspectiveCamera(46, W / H, .3, 2000);
  S.fog = new THREE.Fog(0x04060b, 45, 170);
  const K = 3, CELL = 4 * K, NX = 6, NZ = 8, HX = NX * CELL / 2, HZ = NZ * CELL / 2, HT = 5 * K, fz = HZ, OPEN = 3 * CELL, OPH = HT;
  const kit = MODELS.hangar_kit;
  const piece = (name, x, y, z, ry = 0, sc = K) => { const src = kit.getObjectByName(name); if (!src) return null; const o = src.clone(true); o.position.set(x, y, z); o.rotation.y = ry; o.scale.setScalar(sc); S.add(o); return o };
  // floor: dark plates, metal plates around the pad, decal lines out to the bay door
  for (let i = 0; i < NX; i++) for (let j = 0; j < NZ; j++) { const x = -HX + CELL * (i + .5), z = -HZ + CELL * (j + .5); piece(M.abs(x) < CELL && M.abs(z) < CELL ? 'Platform_Metal' : (i + j) % 3 ? 'Platform_DarkPlates' : 'Platform_Squares', x, 0, z) }
  const pad = piece('Platform_Round1', 0, .08, 0, 0, K * 1.35);
  for (let z = 14; z < HZ; z += CELL) { piece('Decal_Dashes', -7, .12, z, M.PI / 2); piece('Decal_Dashes', 7, .12, z, M.PI / 2) }
  piece('Decal_XSign', 22, .12, 30); piece('Decal_XSign', -22, .12, 30);
  // walls: side and back walls with windowed top bands; the front has the open bay mouth
  const wallRow = (along, fixed, ry, top) => { for (let k = 0; k < along.n; k++) { const v = -along.h + CELL * (k + .5); const [x, z] = along.axis === 'z' ? [fixed, v] : [v, fixed]; if (along.skip && along.skip(v)) continue; piece(k % 3 === 1 ? 'WallAstra_Straight_Window' : 'WallAstra_Straight', x, 0, z, ry); piece(top, x, 0, z, ry); piece('BottomMetal_Straight', x, 0, z, ry) } };
  wallRow({ axis: 'z', n: NZ, h: HZ }, -HX + 2 * K, 0, 'TopWindow_Straight');
  wallRow({ axis: 'z', n: NZ, h: HZ }, HX - 2 * K, M.PI, 'TopWindow_Straight');
  wallRow({ axis: 'x', n: NX, h: HX }, -HZ + 2 * K, -M.PI / 2, 'TopCables_Straight');
  wallRow({ axis: 'x', n: NX, h: HX, skip: v => M.abs(v) < OPEN / 2 }, HZ - 2 * K, M.PI / 2, 'TopCables_Straight');
  // columns at the wall seams and either side of the bay mouth
  for (let j = 0; j <= NZ; j += 2) { const z = -HZ + CELL * j; piece('Column_Pipes', -HX + 1.2, 0, z, 0, K); piece('Column_Pipes', HX - 1.2, 0, z, M.PI, K) }
  for (const x of [-OPEN / 2, OPEN / 2]) { const c = piece('Column_Large_Straight', x, 0, HZ - 1, 0, K * .5); if (c) c.scale.y = K * .5 * (HT / (10 * K * .5)) }
  // header over the mouth and overhead support beams with hanging lights
  for (let i = -1; i <= 1; i++) piece('TopSimple_Straight', i * CELL, 0, HZ - 2 * K, M.PI / 2);
  for (let j = 1; j < NZ; j += 2) { const z = -HZ + CELL * j; for (let i = 0; i < NX; i++) { const b = piece('Column_MetalSupport', -HX + CELL * (i + .5), HT - .2, z, M.PI / 2, K); if (b) b.rotation.z = M.PI } piece('Prop_Light_Wide', -10, HT - 1, z, 0, K); piece('Prop_Light_Wide', 14, HT - 1, z, 0, K) }
  const ceil = new THREE.Mesh(new THREE.PlaneGeometry(NX * CELL, NZ * CELL), new THREE.MeshStandardMaterial({ color: 0x0b0f16, roughness: .9, metalness: .3 })); ceil.rotation.x = M.PI / 2; ceil.position.y = HT; S.add(ceil);
  // floor lights around the pad, vents and cable runs on the walls
  for (let j = 0; j < NZ; j += 3) { piece('Prop_Vent_Big', -HX + 1.6, 3.5, -HZ + CELL * (j + .5), M.PI / 2, K * .8); piece('Prop_Vent_Big', HX - 1.6, 3.5, -HZ + CELL * (j + .5), -M.PI / 2, K * .8) }
  // force field across the bay mouth
  const field = new THREE.Mesh(new THREE.PlaneGeometry(OPEN, OPH), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: { t: { value: 0 } },
    vertexShader: 'varying vec2 vU;void main(){vU=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: 'varying vec2 vU;uniform float t;void main(){float e=min(min(vU.x,1.-vU.x)*8.,min(vU.y,1.-vU.y)*5.);float w=.5+.5*sin(vU.y*50.+t*2.5)*sin(vU.x*20.-t*1.5);float a=.025+.025*w+.22*(1.-clamp(e,0.,1.));gl_FragColor=vec4(vec3(.3,.75,1.)*a,a);}' }));
  field.position.set(0, OPH / 2, HZ - 1); S.add(field);
  // ---- the bay's stations, TIE Fighter concourse style ----
  const HOT = {};
  { // briefing: consoles around a hologram projector
    const g = new THREE.Group(); g.position.set(-24, 0, -12); S.add(g);
    for (let i = 0; i < 3; i++) { const c = kit.getObjectByName('Prop_Computer').clone(true); const a = -.6 + i * .6; c.position.set(M.sin(a) * 6, 0, M.cos(a) * 6); c.rotation.y = a + M.PI; c.scale.setScalar(K); g.add(c) }
    const base = kit.getObjectByName('Platform_Round1').clone(true); base.scale.setScalar(K * .45); base.position.y = .1; g.add(base);
    const holoW = new THREE.MeshBasicMaterial({ color: 0x5fd8ff, wireframe: true, transparent: true, opacity: .5, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
    const planet = new THREE.Mesh(new THREE.IcosahedronGeometry(2.2, 2), holoW); planet.position.y = 5.5; g.add(planet);
    const orbit = new THREE.Mesh(new THREE.TorusGeometry(3.6, .04, 4, 64), holoW); orbit.position.y = 5.5; orbit.rotation.x = 1.2; g.add(orbit);
    HOT.mis = { g, spin: [planet, orbit], at: V3(-24, 10, -12), cam: [V3(-8, 7, -30), V3(-24, 4, -10)] };
  }
  { // workshop: access point, clamps and a tool arm
    const g = new THREE.Group(); g.position.set(24, 0, -12); S.add(g);
    for (const [n, x, z, r] of [['Prop_AccessPoint', -3, 2, M.PI], ['Prop_Clamp', 3, 0, 0], ['Prop_ItemHolder', 0, 4, M.PI], ['Prop_Computer', 4, 4, M.PI * 1.2]]) { const o = kit.getObjectByName(n).clone(true); o.position.set(x, 0, z); o.rotation.y = r; o.scale.setScalar(K); g.add(o) }
    const arm2 = new THREE.Group(); arm2.position.set(-5, 7, -1); g.add(arm2);
    const fore = new THREE.Mesh(new THREE.BoxGeometry(7, .6, .6), new THREE.MeshStandardMaterial({ color: 0x3a4250, roughness: .4, metalness: .8 })); fore.position.x = 3.5; arm2.add(fore);
    const tip = new THREE.Mesh(new THREE.SphereGeometry(.35, 8, 6), new THREE.MeshBasicMaterial({ color: new THREE.Color(1, .6, .2).multiplyScalar(2), toneMapped: false })); tip.position.x = 7; arm2.add(tip);
    HOT.load = HOT.upg = { g, arm: arm2, at: V3(24, 10, -12), cam: [V3(8, 7, -30), V3(24, 4, -10)] };
  }
  { // cargo hold: stacked crates and barrels
    const g = new THREE.Group(); g.position.set(24, 0, 26); S.add(g);
    for (const [n, x, y, z, r] of [['Prop_Crate4', 0, 0, 0, 0], ['Prop_Crate4', 4.2, 0, 1, .2], ['Prop_Crate3', 2, 3.2, .4, .1], ['Prop_Crate3', -4, 0, -2, -.3], ['Prop_Barrel_Large', -3, 0, 4, 0], ['Prop_Barrel_Large', -5.5, 0, 3, 0], ['Prop_Crate3', 6, 0, -4, .5]]) { const o = kit.getObjectByName(n).clone(true); o.position.set(x, y + (n === 'Prop_Crate3' ? 1.5 : 0), z); o.rotation.y = r; o.scale.setScalar(K); g.add(o) }
    HOT.trade = { g, at: V3(24, 10, 26), cam: [V3(6, 7, 8), V3(24, 3, 28)] };
  }
  { // supply locker: chests and item racks
    const g = new THREE.Group(); g.position.set(-24, 0, 26); S.add(g);
    for (const [n, x, z, r] of [['Prop_Chest', 0, 0, M.PI / 2], ['Prop_Chest', 0, 4, M.PI / 2], ['Prop_ItemHolder', -3, -4, M.PI / 2], ['Prop_ItemHolder', -3, 8, M.PI / 2]]) { const o = kit.getObjectByName(n).clone(true); o.position.set(x, 0, z); o.rotation.y = r; o.scale.setScalar(K); g.add(o) }
    HOT.sup = { g, at: V3(-24, 10, 26), cam: [V3(-6, 7, 8), V3(-24, 3, 28)] };
  }
  HOT.yard = { at: V3(0, 11, 0) };
  // drones and their weld sparks
  const darkM = new THREE.MeshStandardMaterial({ color: 0x232a36, roughness: .5, metalness: .7 });
  const glow = (c, k = 2.5) => new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k), toneMapped: false });
  const drones = [];
  for (let i = 0; i < 2; i++) {
    const g = new THREE.Group(); g.add(new THREE.Mesh(new THREE.SphereGeometry(.6, 12, 8), new THREE.MeshStandardMaterial({ color: 0xc8d2e0, roughness: .3, metalness: .7 })));
    const r = new THREE.Mesh(new THREE.TorusGeometry(.85, .1, 6, 20), darkM); r.rotation.x = M.PI / 2; g.add(r);
    const eye = new THREE.Mesh(new THREE.SphereGeometry(.2, 8, 6), glow(i ? 0xff7a3a : 0x47d7ff, 2)); eye.position.z = .55; g.add(eye);
    S.add(g); drones.push({ g, a: i * 3, r: rnd(9, 11), y: rnd(5, 9), sp: rnd(.22, .32) * (i % 2 ? 1 : -1), weld: 0 });
  }
  const NS = 120, sparkG = new THREE.BufferGeometry(), sparkP = new Float32Array(NS * 3), sparkV = new Float32Array(NS * 3), sparkL = new Float32Array(NS);
  sparkG.setAttribute('position', new THREE.BufferAttribute(sparkP, 3));
  const sparks = new THREE.Points(sparkG, new THREE.PointsMaterial({ color: 0xffc070, size: .22, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false })); sparks.frustumCulled = false; S.add(sparks);
  const ND = 220, dustG = new THREE.BufferGeometry(), dustP = new Float32Array(ND * 3);
  for (let i = 0; i < ND; i++) { dustP[i * 3] = rnd(-30, 30); dustP[i * 3 + 1] = rnd(1, HT - 1); dustP[i * 3 + 2] = rnd(-40, 40) }
  dustG.setAttribute('position', new THREE.BufferAttribute(dustP, 3));
  const dust = new THREE.Points(dustG, new THREE.PointsMaterial({ color: 0x9fb8d0, size: .08, transparent: true, opacity: .35, depthWrite: false })); S.add(dust);
  const holoM = new THREE.MeshBasicMaterial({ color: 0x47d7ff, transparent: true, opacity: .12, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
  const holo = [new THREE.Mesh(new THREE.TorusGeometry(12.5, .05, 4, 96), holoM), new THREE.Mesh(new THREE.TorusGeometry(13.5, .04, 4, 96), holoM)];
  for (const h of holo) { h.position.y = 5; S.add(h) }
  const turn = new THREE.Group(); S.add(turn);
  const padGlow = new THREE.Mesh(new THREE.TorusGeometry(10.6, .12, 6, 64), glow(0x47d7ff, 1)); padGlow.rotation.x = M.PI / 2; padGlow.position.y = .35; S.add(padGlow);
  // lights: the HDRI does most of the work; a key light over the pad and a warm practical at the bay
  S.add(new THREE.HemisphereLight(0x8fb0d0, 0x14110e, .18));
  const key = new THREE.SpotLight(0xfff2e0, 140, 60, .55, .8, 1.5); key.position.set(-6, HT - 1, -8); key.target.position.set(0, 3, 0); S.add(key, key.target);
  const rim = new THREE.DirectionalLight(0x7fd8ff, .1); rim.position.set(0, 8, 60); S.add(rim);
  const amber = new THREE.PointLight(0xffa040, 0, 40, 1.6); amber.position.set(0, HT - 2, HZ - 4); S.add(amber);
  const eng = new THREE.PointLight(0x5fc8ff, 0, 20, 1.8); S.add(eng);
  const engTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'); const g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.3, 'rgba(120,210,255,.6)'); g.addColorStop(1, 'rgba(40,120,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c) })();
  const engMat = new THREE.SpriteMaterial({ map: engTex, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, opacity: .8 });
  { const an = renderer.capabilities.getMaxAnisotropy(); S.traverse(o => { const m = o.material; if (!m) return; for (const k of ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'aoMap', 'emissiveMap']) if (m[k]) { m[k].anisotropy = an; m[k].needsUpdate = true } }) }
  HG = { S, C, LEN: NZ * CELL, HT, fz, turn, padGlow, holo, drones, field, sparks, sparkP, sparkV, sparkL, sparkG, dust, dustP, dustG, amber, eng, engMat, HOT, view: 'hub', hot: null, ship: null, shipK: null, flames: [], t: 0, mode: 'idle', mt: 0, off: 0, offT: 0, rotY: 0, drag: null, yaw: 0, PADY: 3.6 };
  return HG;
}

function hgSetShip(k) {
  const H0 = buildHangar(); if (H0.shipK === k && H0.ship) return;
  if (H0.ship) H0.turn.remove(H0.ship);
  const d = SHIPS[k], sm = shipMesh(d, d.tex), g = new THREE.Group(); g.add(sm.m);
  H0.flames = [];
  for (const sx of [-1, 1]) { const f = new THREE.Sprite(H0.engMat); f.position.set(sx * sm.w * .2, 0, -sm.l * .5); f.scale.setScalar(sm.w * .22); g.add(f); H0.flames.push(f) }
  g.position.y = 3.6; g.userData = sm; H0.turn.add(g); H0.ship = g; H0.shipK = k; H0.yaw = 0;
}
function hgSpark(p, n) { const H0 = HG; for (let i = 0; i < n; i++) { let j = -1; for (let k = 0; k < H0.sparkL.length; k++) if (H0.sparkL[k] <= 0) { j = k; break } if (j < 0) return; H0.sparkP.set([p.x, p.y, p.z], j * 3); H0.sparkV.set([rnd(-8, 8), rnd(2, 12), rnd(-8, 8)], j * 3); H0.sparkL[j] = rnd(.3, .9) } }

// open the hangar. intro: fly in through the bay mouth first
function hangarOpen(intro) {
  const H0 = buildHangar(); hgSetShip(SAVE.ship);
  H0.S.background = scene.background; H0.S.environment = HG_ENV || scene.environment; H0.S.environmentIntensity = HG_ENV ? .32 : .3;
  H0.mode = intro ? 'in' : 'idle'; H0.view = 'hub'; H0.hot = null; H0.mt = 0; H0.off = 0; H0.offT = 0; H0.turn.rotation.y = intro ? M.PI : 0;
  if (intro) { H0.ship.position.set(0, 9, -(H0.fz + 40)); } else H0.ship.position.set(0, H0.PADY, 0);
  // note: during the fly-in the turntable faces backwards, so the ship's local -z is the hangar's +z mouth
  GAME.hangar = true; H0.C.aspect = W / H; H0.C.updateProjectionMatrix();
  if (intro) { cineBars(true); sfx('whoosh', .5, .7); setTimeout(() => sfx('hull', .6, .45), 1600) }
}
function hangarClose() { if (!HG) return; GAME.hangar = false; HG.C.clearViewOffset(); cineBars(false) }
function hangarLaunch(done) {
  const H0 = HG; if (!H0 || H0.mode === 'out') return; H0.mode = 'out'; H0.mt = 0; H0.offT = 0; cineBars(true); sfx('boost', .7, .7);
  setTimeout(() => sfx('whoosh', .6, .9), 500);
  setTimeout(() => { $('veil').classList.add('on'); setTimeout(() => { hangarClose(); done(); setTimeout(() => $('veil').classList.remove('on'), 120) }, 300) }, 1500);
}
function cineBars(on) { $('cine').classList.toggle('on', on) }

function hangarTick(dt) {
  const H0 = HG; if (!H0 || !GAME.hangar) return;
  const t = (H0.t += dt); H0.mt += dt;
  H0.field.material.uniforms.t.value = t;
  H0.padGlow.material.color.setRGB(.28, .84, 1).multiplyScalar(.8 + M.sin(t * 2) * .25);
  H0.holo[0].rotation.set(M.PI / 2 + M.sin(t * .4) * .15, 0, t * .3); H0.holo[1].rotation.set(M.PI / 2 + M.cos(t * .3) * .12, 0, -t * .22);
  for (const o of H0.HOT.mis.spin) o.rotation.y = t * .5; H0.HOT.upg.arm.rotation.z = M.sin(t * .8) * .35 - .2; H0.HOT.upg.arm.rotation.y = M.sin(t * .5) * .6;
  H0.amber.intensity = (M.sin(t * 2.4) > .7 ? 120 : 10);
  // dust drifts slowly upward and loops
  for (let i = 0; i < H0.dustP.length; i += 3) { H0.dustP[i + 1] += dt * .5; H0.dustP[i] += M.sin(t * .3 + i) * dt * .2; if (H0.dustP[i + 1] > H0.HT - 1) H0.dustP[i + 1] = 1 }
  H0.dustG.attributes.position.needsUpdate = true;
  const sh = H0.ship; if (!sh) return; const sm = sh.userData;
  // ship and turntable
  let flame = H0.mode === 'idle' ? .05 : .3, camP = null; let look = V3(0, 3.5, 0);
  if (H0.mode === 'in') {
    const k = M.min(1, H0.mt / 1.7), e = 1 - M.pow(1 - k, 3);
    sh.position.set(0, 9 - (9 - H0.PADY) * e, -(H0.fz + 40) * (1 - e)); flame = 1.6 - e;
    camP = V3(-22, 6, -20); look.set(0, 5, sh.position.z * -1 * .6);
    if (H0.mt > 1.7) { const r = M.min(1, (H0.mt - 1.7) / 1.1), er = r * r * (3 - 2 * r); H0.turn.rotation.y = M.PI * (1 - er); if (r >= 1) { H0.mode = 'idle'; H0.mt = 0; cineBars(false); hangarUI(true) } if (H0.mt - 1.7 < dt) sfx('zoom', .35, .5) }
  } else if (H0.mode === 'out') {
    const k = H0.mt; sh.position.y = H0.PADY + M.min(1, k / .4) * 2; const a = M.max(0, k - .4); sh.position.z = a * a * 70; flame = 1 + M.min(2, a * 2);
    look.set(0, 4, sh.position.z * .5);
  } else { sh.position.y = H0.PADY + M.sin(t * 1.1) * .25; sh.rotation.z = M.sin(t * .7) * .02; sh.rotation.x = M.sin(t * .5) * .015 }
  sh.rotation.y = H0.yaw;
  for (const f of H0.flames) { f.visible = flame > .05; f.scale.setScalar(sm.w * .22 * flame * (1 + M.random() * .08)) }
  const ep = sh.localToWorld(V3(0, 0, -sm.l * .55)); H0.eng.position.copy(ep); H0.eng.intensity = 25 * flame;
  // drones orbit the ship and weld now and then
  for (const d of H0.drones) {
    d.a += d.sp * dt; const p = V3(M.cos(d.a) * d.r, d.y + M.sin(t * 1.3 + d.a) * .8, M.sin(d.a) * d.r);
    if (H0.mode !== 'idle') p.y = H0.HT - 2;
    d.g.position.lerp(p, 1 - M.exp(-dt * 2)); d.g.lookAt(sh.position);
    d.weld -= dt; if (H0.mode === 'idle' && d.weld <= 0 && M.random() < dt * .6) d.weld = rnd(.6, 1.4);
    if (d.weld > 0) { const hit = d.g.position.clone().lerp(sh.position, .62); hgSpark(hit, 2) }
  }
  for (let j = 0; j < H0.sparkL.length; j++) { if (H0.sparkL[j] <= 0) { H0.sparkP[j * 3 + 1] = -99; continue } H0.sparkL[j] -= dt; H0.sparkV[j * 3 + 1] -= 30 * dt; for (let a = 0; a < 3; a++) H0.sparkP[j * 3 + a] += H0.sparkV[j * 3 + a] * dt; if (H0.sparkP[j * 3 + 1] < .2) { H0.sparkP[j * 3 + 1] = .2; H0.sparkV[j * 3 + 1] *= -.3 } }
  H0.sparkG.attributes.position.needsUpdate = true;
  // camera: a slow sweep around the ship; panels slide the ship to the left third
  const hs = H0.HOT[H0.view];
  if (!camP && H0.mode === 'idle' && hs && hs.cam) { camP = hs.cam[0].clone(); look.copy(hs.cam[1]) }
  else if (!camP && H0.mode === 'idle' && H0.view === 'hub') {
    // the concourse shot: the whole bay, ship on the pad, space beyond the bay door
    camP = V3(M.sin(t * .03) * 1.5, 10, -44); look.set(0, 4, 12);
    if (H0.hot && H0.HOT[H0.hot]) look.lerp(H0.HOT[H0.hot].at, .18); // glance toward what you're pointing at
  }
  if (!camP) {
    const a = -1.95 + .55 * M.sin(t * .06), R = 8 + sm.l * 1.05;
    camP = V3(M.sin(a) * R, 4.5 + sm.h * .6 + M.sin(t * .11) * .8, M.cos(a) * R);
    if (H0.mode === 'out') camP.set(-14 - sm.l * .4, 5, -6);
  }
  if (!H0.look) H0.look = look.clone(); H0.look.lerp(look, 1 - M.exp(-dt * 4)); look = H0.look;
  if (!H0.camP) H0.camP = camP.clone(); H0.camP.lerp(camP, 1 - M.exp(-dt * (H0.mode === 'in' ? 6 : 3.5)));
  H0.C.position.copy(H0.camP); H0.C.lookAt(look);
  H0.off += (H0.offT - H0.off) * (1 - M.exp(-dt * 4));
  if (M.abs(H0.off) > .002) H0.C.setViewOffset(W, H, W * H0.off, 0, W, H); else H0.C.clearViewOffset();
  H0.C.aspect = W / H; H0.C.updateProjectionMatrix();
  hgSigns();
}
// signs over each station: positioned on screen every frame, hidden while a section is open
function hgSigns() {
  const H0 = HG, box = $('hgHot'); if (!H0 || !box) return;
  const show = GAME.hangar && H0.mode === 'idle' && H0.view === 'hub' && !$('hgUI').classList.contains('hide');
  box.classList.toggle('off', !show); if (!show) return;
  const placed = [];
  for (const b of box.children) {
    const hs = H0.HOT[b.dataset.t]; if (!hs) continue;
    const p = _v1.copy(hs.at).project(H0.C); const on = p.z < 1 && M.abs(p.x) < 1.1 && M.abs(p.y) < 1.1;
    b.style.visibility = on ? '' : 'hidden'; if (!on) continue;
    const bw = b.offsetWidth || 120, bh = b.offsetHeight || 44, hw = bw / 2 + 10;
    let sx = clamp((p.x + 1) / 2 * W, hw, W - hw), sy = clamp((1 - p.y) / 2 * H, 130, H - 90);
    // signs never overlap: nudge this one below any sign it would cover
    for (let k = 0; k < 4; k++) { const hit = placed.find(q => M.abs(q[0] - sx) < (q[2] + bw) / 2 + 6 && M.abs(q[1] - sy) < bh + 6); if (!hit) break; sy = hit[1] + bh + 8 }
    placed.push([sx, sy, bw]);
    b.style.transform = `translate(${sx.toFixed(1)}px,${sy.toFixed(1)}px) translate(-50%,-100%)`;
  }
}
function hangarDraw() {
  const H0 = HG;
  const ex = renderer.toneMappingExposure; renderer.toneMappingExposure = .78;
  if (SAVE.set.glow && !GAME.autoGlowOff) { const bs = bloom.strength, bt = bloom.threshold; bloom.strength = .35; bloom.threshold = .95; rpass.scene = H0.S; rpass.camera = H0.C; composer.render(); rpass.scene = scene; rpass.camera = cam; bloom.strength = bs; bloom.threshold = bt } else renderer.render(H0.S, H0.C);
  renderer.toneMappingExposure = ex;
}
// drag on the hangar to turn the ship on the pad
{
  const cv = renderer.domElement;
  cv.addEventListener('pointerdown', e => { if (GAME.hangar && HG && HG.mode === 'idle' && HG.view !== 'hub') HG.drag = toApp(e.clientX, e.clientY)[0] });
  addEventListener('pointermove', e => { if (HG && HG.drag !== null && GAME.hangar) { const x = toApp(e.clientX, e.clientY)[0]; HG.yaw += (x - HG.drag) * .01; HG.drag = x } });
  addEventListener('pointerup', () => { if (HG) HG.drag = null });
}
