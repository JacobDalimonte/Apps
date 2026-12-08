
// ================= hangar: the animated dock screen =================
// A real 3D bay inside the station: your ship hovers on a turntable pad, drones weld and fuss around it,
// a gantry crane drifts overhead, and space shows through the force field at the bay mouth.
// Docking flies you in through that mouth; launching flies you back out of it.
let HG = null;
function hgTex(w, h, draw, rep) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep[0], rep[1]) } return t }
function buildHangar() {
  if (HG) return HG;
  const S = new THREE.Scene(), C = new THREE.PerspectiveCamera(40, W / H, .5, 3000);
  S.fog = new THREE.Fog(0x0a1220, 120, 420);
  const LEN = 220, WID = 120, HT = 48, OPEN = 74, OPH = 30;
  // --- surfaces ---
  const plate = (x, w, h, base, seam) => { x.fillStyle = base; x.fillRect(0, 0, w, h); for (let i = 0; i < 260; i++) { x.fillStyle = `rgba(255,255,255,${M.random() * .035})`; x.fillRect(M.random() * w, M.random() * h, rnd(2, 40), rnd(1, 3)) } x.strokeStyle = seam; x.lineWidth = 3; x.strokeRect(1.5, 1.5, w - 3, h - 3); x.fillStyle = seam; for (const [a, b] of [[10, 10], [w - 10, 10], [10, h - 10], [w - 10, h - 10]]) { x.beginPath(); x.arc(a, b, 3, 0, TAU); x.fill() } };
  const floorT = hgTex(256, 256, (x, w, h) => plate(x, w, h, '#2a3140', '#141a24'), [WID / 16, LEN / 16]);
  const wallT = hgTex(256, 256, (x, w, h) => { plate(x, w, h, '#1d2330', '#0d1118'); x.fillStyle = '#0d1118'; x.fillRect(0, h * .48, w, 6) }, [LEN / 24, HT / 24]);
  const floorM = new THREE.MeshStandardMaterial({ map: floorT, roughness: .42, metalness: .5, color: 0x9aa6b8 });
  const wallM = new THREE.MeshStandardMaterial({ map: wallT, roughness: .7, metalness: .35, color: 0x6c778a });
  const darkM = new THREE.MeshStandardMaterial({ color: 0x232a36, roughness: .5, metalness: .7 });
  const glow = (c, k = 2.5) => new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k), toneMapped: false });
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(WID, LEN), floorM); floor.rotation.x = -M.PI / 2; S.add(floor);
  const ceil = new THREE.Mesh(new THREE.PlaneGeometry(WID, LEN), wallM); ceil.rotation.x = M.PI / 2; ceil.position.y = HT; S.add(ceil);
  for (const sd of [-1, 1]) { const w = new THREE.Mesh(new THREE.PlaneGeometry(LEN, HT), wallM); w.position.set(sd * WID / 2, HT / 2, 0); w.rotation.y = -sd * M.PI / 2; S.add(w) }
  // back wall with the bay number
  const backT = hgTex(1024, 410, (x, w, h) => { plate(x, w, h, '#1b212d', '#0c1017'); for (let i = 0; i < 18; i++) { x.fillStyle = i % 2 ? '#c99a1c' : '#15181f'; x.beginPath(); x.moveTo(i * 60, h); x.lineTo(i * 60 + 60, h); x.lineTo(i * 60 + 100, h - 40); x.lineTo(i * 60 + 40, h - 40); x.fill() } x.fillStyle = '#8fd8ff'; x.font = 'bold 120px Russo One, sans-serif'; x.textAlign = 'center'; x.globalAlpha = .9; x.fillText('BAY 07', w / 2, h * .48); x.font = '600 34px Barlow, sans-serif'; x.globalAlpha = .6; x.fillText('AUTHORIZED PILOTS ONLY · MIND THE PAD', w / 2, h * .66) });
  const back = new THREE.Mesh(new THREE.PlaneGeometry(WID, HT), new THREE.MeshStandardMaterial({ map: backT, roughness: .7, metalness: .3, emissive: 0xffffff, emissiveMap: backT, emissiveIntensity: .35 })); back.position.set(0, HT / 2, -LEN / 2); S.add(back);
  // front wall with the bay mouth, held shut by a shimmering force field
  const fz = LEN / 2;
  for (const [w, h, x, y] of [[(WID - OPEN) / 2, HT, -(WID + OPEN) / 4, HT / 2], [(WID - OPEN) / 2, HT, (WID + OPEN) / 4, HT / 2], [OPEN, HT - OPH - 6, 0, 6 + OPH + (HT - OPH - 6) / 2], [OPEN, 6, 0, 3]]) { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, 3), wallM); m.position.set(x, y, fz); S.add(m) }
  for (const sd of [-1, 1]) { const s = new THREE.Mesh(new THREE.BoxGeometry(1.2, OPH, 1.2), glow(0x47d7ff, 3)); s.position.set(sd * OPEN / 2, 6 + OPH / 2, fz - 2); S.add(s) }
  const field = new THREE.Mesh(new THREE.PlaneGeometry(OPEN, OPH), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: { t: { value: 0 } },
    vertexShader: 'varying vec2 vU;void main(){vU=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: 'varying vec2 vU;uniform float t;void main(){float e=min(min(vU.x,1.-vU.x)*6.,min(vU.y,1.-vU.y)*4.);float w=.5+.5*sin(vU.y*60.+t*3.)*sin(vU.x*24.-t*1.7);float a=.05+.05*w+.35*(1.-clamp(e,0.,1.));gl_FragColor=vec4(vec3(.3,.75,1.)*a,a);}' }));
  field.position.set(0, 6 + OPH / 2, fz - 1); S.add(field);
  // ribs, light strips and ceiling lights
  const ribG = new THREE.BoxGeometry(5, HT, 5), stripM = glow(0x7fe6ff, 2.2), stripG = new THREE.BoxGeometry(.6, HT * .7, .6);
  for (let z = -LEN / 2 + 20; z < LEN / 2 - 10; z += 26) for (const sd of [-1, 1]) {
    const r = new THREE.Mesh(ribG, darkM); r.position.set(sd * (WID / 2 - 2.5), HT / 2, z); S.add(r);
    const st = new THREE.Mesh(stripG, stripM); st.position.set(sd * (WID / 2 - 5.2), HT * .45, z); S.add(st);
  }
  const ceilStrips = [];
  for (const x of [-22, 22]) { const s = new THREE.Mesh(new THREE.BoxGeometry(1.4, .5, LEN * .86), glow(0xdff4ff, 1.2)); s.position.set(x, HT - .4, 0); S.add(s); ceilStrips.push(s) }
  // the pad: a turntable with hazard ring and a pulsing glow
  const hz = hgTex(512, 64, (x, w, h) => { for (let i = 0; i < 32; i++) { x.fillStyle = i % 2 ? '#d9a417' : '#16181d'; x.beginPath(); x.moveTo(i * 16, 0); x.lineTo(i * 16 + 16, 0); x.lineTo(i * 16 + 8, h); x.lineTo(i * 16 - 8, h); x.fill() } });
  const ring = new THREE.Mesh(new THREE.RingGeometry(15, 17.5, 64, 1), new THREE.MeshStandardMaterial({ map: hz, roughness: .6 })); ring.rotation.x = -M.PI / 2; ring.position.y = .05; S.add(ring);
  const turn = new THREE.Group(); S.add(turn);
  const pad = new THREE.Mesh(new THREE.CylinderGeometry(14, 14.6, 1.4, 48), darkM); pad.position.y = .7; turn.add(pad);
  for (let i = 0; i < 8; i++) { const l = new THREE.Mesh(new THREE.BoxGeometry(.5, .25, 4), glow(0x47d7ff, 1.3)); const a = i / 8 * TAU; l.position.set(M.cos(a) * 11, 1.45, M.sin(a) * 11); l.rotation.y = -a; turn.add(l) }
  const padGlow = new THREE.Mesh(new THREE.TorusGeometry(14.3, .28, 8, 64), glow(0x47d7ff, 3)); padGlow.rotation.x = M.PI / 2; padGlow.position.y = 1.4; turn.add(padGlow);
  const holoM = new THREE.MeshBasicMaterial({ color: 0x47d7ff, transparent: true, opacity: .25, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
  const holo = [new THREE.Mesh(new THREE.TorusGeometry(17, .08, 4, 96), holoM), new THREE.Mesh(new THREE.TorusGeometry(19, .06, 4, 96), holoM)];
  for (const h of holo) { h.position.y = 8; S.add(h) }
  // light beam cones from the ceiling onto the pad
  const beamM = new THREE.MeshBasicMaterial({ color: 0x9fd6ff, transparent: true, opacity: .018, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false });
  for (const x of [-10, 10]) { const b = new THREE.Mesh(new THREE.ConeGeometry(15, HT - 2, 32, 1, true), beamM); b.position.set(x, (HT - 2) / 2, 0); S.add(b) }
  // gantry crane that drifts over the pad
  const crane = new THREE.Group(); S.add(crane);
  for (const x of [-WID / 2 + 6, WID / 2 - 6]) { const rl = new THREE.Mesh(new THREE.BoxGeometry(2, 2, LEN * .8), darkM); rl.position.set(x, HT - 6, 0); S.add(rl) }
  const beam = new THREE.Mesh(new THREE.BoxGeometry(WID - 12, 3, 4), darkM); beam.position.y = HT - 6; crane.add(beam);
  const trol = new THREE.Mesh(new THREE.BoxGeometry(6, 3, 6), darkM); trol.position.y = HT - 9; crane.add(trol);
  const cab = new THREE.Mesh(new THREE.CylinderGeometry(.15, .15, 18, 6), darkM); cab.position.y = HT - 19; crane.add(cab);
  const hook = new THREE.Mesh(new THREE.BoxGeometry(3, 2, 3), new THREE.MeshStandardMaterial({ color: 0xd9a417, roughness: .5, metalness: .4 })); hook.position.y = HT - 28; crane.add(hook);
  const craneLamp = new THREE.Mesh(new THREE.SphereGeometry(.5, 8, 6), glow(0xffb040, 3)); craneLamp.position.set(0, HT - 10.6, 3.2); crane.add(craneLamp);
  // crates and fuel tanks along the walls
  const crateT = hgTex(128, 128, (x, w, h) => { x.fillStyle = '#5b6573'; x.fillRect(0, 0, w, h); x.strokeStyle = '#2d343e'; x.lineWidth = 8; x.strokeRect(4, 4, w - 8, h - 8); x.beginPath(); x.moveTo(8, 8); x.lineTo(w - 8, h - 8); x.stroke(); x.fillStyle = '#d9a417'; x.fillRect(0, h - 18, w, 10) });
  const crateM = new THREE.MeshStandardMaterial({ map: crateT, roughness: .7, metalness: .2 });
  for (let i = 0; i < 14; i++) { const s = rnd(4, 7), c = new THREE.Mesh(new THREE.BoxGeometry(s, s, s), crateM), sd = i % 2 ? 1 : -1; c.position.set(sd * rnd(WID / 2 - 16, WID / 2 - 9), s / 2, rnd(-LEN / 2 + 14, LEN / 2 - 30)); c.rotation.y = rnd(-.3, .3); S.add(c) }
  const tankM = new THREE.MeshStandardMaterial({ color: 0x9aa7b8, roughness: .35, metalness: .8 });
  for (let i = 0; i < 4; i++) { const t = new THREE.Mesh(new THREE.CylinderGeometry(3.4, 3.4, 14, 20), tankM); t.position.set(i % 2 ? 44 : -44, 7, -LEN / 2 + 14 + M.floor(i / 2) * 9); S.add(t); const b = new THREE.Mesh(new THREE.TorusGeometry(3.5, .3, 6, 20), glow(0xff5a4a, 2)); b.rotation.x = M.PI / 2; b.position.copy(t.position).setY(11); S.add(b) }
  // rotating amber warning beacons
  // beacon beams fade out along their length so they read as light, not a solid cone
  const beamFade = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    vertexShader: 'varying vec2 vU;void main(){vU=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: 'varying vec2 vU;void main(){float a=pow(vU.y,2.2)*.16*(.6+.4*sin(vU.x*6.2832*3.));gl_FragColor=vec4(vec3(1.,.62,.2)*a,a);}' });
  const beacons = [];
  for (const [x, z] of [[-WID / 2 + 6, 40], [WID / 2 - 6, 40], [-WID / 2 + 6, -40], [WID / 2 - 6, -40]]) {
    const g = new THREE.Group(); g.position.set(x, HT - 14, z); S.add(g);
    g.add(new THREE.Mesh(new THREE.SphereGeometry(.9, 10, 8), glow(0xffa030, 3)));
    const cone = new THREE.Mesh(new THREE.ConeGeometry(3, 26, 20, 1, true), beamFade);
    cone.rotation.z = M.PI / 2; cone.position.x = 13; const piv = new THREE.Group(); piv.add(cone); g.add(piv); beacons.push(piv);
  }
  // service drones that buzz around the ship
  const drones = [];
  for (let i = 0; i < 3; i++) {
    const g = new THREE.Group(); g.add(new THREE.Mesh(new THREE.SphereGeometry(.9, 12, 8), new THREE.MeshStandardMaterial({ color: 0xc8d2e0, roughness: .3, metalness: .7 })));
    const r = new THREE.Mesh(new THREE.TorusGeometry(1.3, .15, 6, 20), darkM); r.rotation.x = M.PI / 2; g.add(r);
    const eye = new THREE.Mesh(new THREE.SphereGeometry(.3, 8, 6), glow(i === 1 ? 0xff7a3a : 0x47d7ff, 3)); eye.position.z = .8; g.add(eye);
    S.add(g); drones.push({ g, a: i * 2.1, r: rnd(10, 13), y: rnd(6, 13), sp: rnd(.25, .4) * (i % 2 ? 1 : -1), weld: 0 });
  }
  // sparks and floating dust (one points object each)
  const NS = 120, sparkG = new THREE.BufferGeometry(), sparkP = new Float32Array(NS * 3), sparkV = new Float32Array(NS * 3), sparkL = new Float32Array(NS);
  sparkG.setAttribute('position', new THREE.BufferAttribute(sparkP, 3));
  const sparks = new THREE.Points(sparkG, new THREE.PointsMaterial({ color: 0xffd28a, size: .35, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false })); sparks.frustumCulled = false; S.add(sparks);
  const ND = 260, dustG = new THREE.BufferGeometry(), dustP = new Float32Array(ND * 3);
  for (let i = 0; i < ND; i++) { dustP[i * 3] = rnd(-40, 40); dustP[i * 3 + 1] = rnd(1, HT - 4); dustP[i * 3 + 2] = rnd(-60, 60) }
  dustG.setAttribute('position', new THREE.BufferAttribute(dustP, 3));
  const dust = new THREE.Points(dustG, new THREE.PointsMaterial({ color: 0xbfdfff, size: .18, transparent: true, opacity: .5, depthWrite: false })); S.add(dust);
  // ---- the room's stations, TIE Fighter concourse style: walk up to a thing to use it ----
  const HOT = {}, metalM = new THREE.MeshStandardMaterial({ color: 0x7d8899, roughness: .4, metalness: .75 });
  { // mission holo-table: a planet hologram spins over a round console
    const g = new THREE.Group(); g.position.set(-32, 0, -6); S.add(g);
    const base = new THREE.Mesh(new THREE.CylinderGeometry(7, 8, 4.5, 32), darkM); base.position.y = 2.25; g.add(base);
    const top = new THREE.Mesh(new THREE.CylinderGeometry(7.2, 7.2, .4, 32), glow(0x47d7ff, 1)); top.position.y = 4.6; g.add(top);
    const holoW = new THREE.MeshBasicMaterial({ color: 0x5fd8ff, wireframe: true, transparent: true, opacity: .55, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
    const planet = new THREE.Mesh(new THREE.IcosahedronGeometry(3, 2), holoW); planet.position.y = 10; g.add(planet);
    const orbit = new THREE.Mesh(new THREE.TorusGeometry(5, .05, 4, 64), holoW); orbit.position.y = 10; orbit.rotation.x = 1.2; g.add(orbit);
    const cone = new THREE.Mesh(new THREE.ConeGeometry(6, 6, 24, 1, true), new THREE.MeshBasicMaterial({ color: 0x47d7ff, transparent: true, opacity: .07, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false })); cone.position.y = 7.7; cone.rotation.x = M.PI; g.add(cone);
    HOT.mis = { g, spin: [planet, orbit], at: V3(-32, 16, -6), cam: [V3(-12, 15, -28), V3(-32, 8, -4)] };
  }
  { // workbench and tool arm (loadout and upgrades)
    const g = new THREE.Group(); g.position.set(34, 0, -8); S.add(g);
    const bench = new THREE.Mesh(new THREE.BoxGeometry(16, 4, 7), metalM); bench.position.y = 2; g.add(bench);
    const arm1 = new THREE.Mesh(new THREE.CylinderGeometry(.6, .6, 9, 10), darkM); arm1.position.set(-5, 8, 0); g.add(arm1);
    const arm2 = new THREE.Group(); arm2.position.set(-5, 12.5, 0); g.add(arm2);
    const fore = new THREE.Mesh(new THREE.BoxGeometry(9, .9, .9), darkM); fore.position.x = 4.5; arm2.add(fore);
    const tip = new THREE.Mesh(new THREE.SphereGeometry(.6, 8, 6), glow(0xffa030, 2.5)); tip.position.x = 9; arm2.add(tip);
    for (let i = 0; i < 4; i++) { const t = new THREE.Mesh(new THREE.BoxGeometry(1.6, .6, .9), glow(i % 2 ? 0x47d7ff : 0xffbf3c, 1.2)); t.position.set(-3 + i * 2.6, 4.3, 2); g.add(t) }
    HOT.load = HOT.upg = { g, arm: arm2, at: V3(34, 15, -8), cam: [V3(14, 14, -30), V3(34, 6, -6)] };
  }
  { // cargo stack (trade)
    const g = new THREE.Group(); g.position.set(36, 0, 40); S.add(g);
    for (const [x, y, z, s] of [[0, 3, 0, 6], [6.5, 3, 1, 6], [3, 9, .5, 6], [-6, 2.5, -2, 5], [9, 2.5, -6, 5]]) { const c = new THREE.Mesh(new THREE.BoxGeometry(s, s, s), crateM); c.position.set(x, y, z); c.rotation.y = rnd(-.2, .2); g.add(c) }
    const lift = new THREE.Mesh(new THREE.BoxGeometry(5, .5, 5), glow(0xffbf3c, .9)); lift.position.set(-6, .3, 6); g.add(lift);
    HOT.trade = { g, at: V3(36, 16, 40), cam: [V3(14, 14, 18), V3(36, 5, 40)] };
  }
  { // supply locker
    const g = new THREE.Group(); g.position.set(-44, 0, 38); S.add(g);
    for (let i = 0; i < 3; i++) { const l = new THREE.Mesh(new THREE.BoxGeometry(5, 14, 4), metalM); l.position.set(i * 5.4 - 5.4, 7, 0); g.add(l); const st = new THREE.Mesh(new THREE.BoxGeometry(.4, 10, .2), glow(i === 1 ? 0x5fff8a : 0x47d7ff, 1.4)); st.position.set(i * 5.4 - 5.4 + 1.8, 7, 2.1); g.add(st) }
    HOT.sup = { g, at: V3(-44, 18, 38), cam: [V3(-24, 14, 18), V3(-44, 7, 38)] };
  }
  HOT.yard = { at: V3(0, 18, 0) }; HOT.go = { at: V3(0, 26, 108) };
  // lights: a few, fixed, so nothing recompiles while you browse
  S.add(new THREE.HemisphereLight(0xb8d6ff, 0x2a2418, .9));
  const key = new THREE.SpotLight(0xffffff, 380, 160, .6, .6, 1.5); key.position.set(-14, HT - 4, -12); key.target.position.set(0, 6, 0); S.add(key, key.target);
  const fill = new THREE.SpotLight(0x6fb8ff, 220, 160, .65, .7, 1.5); fill.position.set(18, HT - 6, 18); fill.target.position.set(0, 6, 0); S.add(fill, fill.target);
  const rim = new THREE.DirectionalLight(0x7fe6ff, 1.4); rim.position.set(0, 20, 120); S.add(rim);
  const amber = new THREE.PointLight(0xffa030, 0, 90, 1.6); amber.position.set(0, HT - 12, 40); S.add(amber);
  const eng = new THREE.PointLight(0x5fc8ff, 0, 40, 1.8); S.add(eng);
  // engine glow sprites, added to the ship on demand
  const engTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'); const g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.3, 'rgba(120,210,255,.7)'); g.addColorStop(1, 'rgba(40,120,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c) })();
  const engMat = new THREE.SpriteMaterial({ map: engTex, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
  HG = { S, C, LEN, HT, fz, turn, padGlow, holo, crane, beacons, drones, field, sparks, sparkP, sparkV, sparkL, sparkG, dust, dustP, dustG, amber, eng, engMat, ceilStrips, HOT, view: 'hub', hot: null, ship: null, shipK: null, flames: [], t: 0, mode: 'idle', mt: 0, off: 0, offT: 0, rotY: 0, drag: null, yaw: 0 };
  return HG;
}

function hgSetShip(k) {
  const H0 = buildHangar(); if (H0.shipK === k && H0.ship) return;
  if (H0.ship) H0.turn.remove(H0.ship);
  const d = SHIPS[k], sm = shipMesh(d, d.tex), g = new THREE.Group(); g.add(sm.m);
  H0.flames = [];
  for (const sx of [-1, 1]) { const f = new THREE.Sprite(H0.engMat); f.position.set(sx * sm.w * .2, 0, -sm.l * .5); f.scale.setScalar(sm.w * .22); g.add(f); H0.flames.push(f) }
  g.position.y = 7.5; g.userData = sm; H0.turn.add(g); H0.ship = g; H0.shipK = k; H0.yaw = 0;
}
function hgSpark(p, n) { const H0 = HG; for (let i = 0; i < n; i++) { let j = -1; for (let k = 0; k < H0.sparkL.length; k++) if (H0.sparkL[k] <= 0) { j = k; break } if (j < 0) return; H0.sparkP.set([p.x, p.y, p.z], j * 3); H0.sparkV.set([rnd(-8, 8), rnd(2, 12), rnd(-8, 8)], j * 3); H0.sparkL[j] = rnd(.3, .9) } }

// open the hangar. intro: fly in through the bay mouth first
function hangarOpen(intro) {
  const H0 = buildHangar(); hgSetShip(SAVE.ship);
  H0.S.background = scene.background; H0.S.environment = scene.environment; H0.S.environmentIntensity = .45;
  H0.mode = intro ? 'in' : 'idle'; H0.view = 'hub'; H0.hot = null; H0.mt = 0; H0.off = 0; H0.offT = 0; H0.turn.rotation.y = intro ? M.PI : 0;
  if (intro) { H0.ship.position.set(0, 12, -(H0.fz + 60)); } else H0.ship.position.set(0, 7.5, 0);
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
  H0.padGlow.material.color.setRGB(.28, .84, 1).multiplyScalar(1.1 + M.sin(t * 2) * .35);
  H0.holo[0].rotation.set(M.PI / 2 + M.sin(t * .4) * .15, 0, t * .3); H0.holo[1].rotation.set(M.PI / 2 + M.cos(t * .3) * .12, 0, -t * .22);
  H0.crane.position.z = M.sin(t * .09) * 40; H0.crane.children[1].position.x = M.sin(t * .13) * 22; H0.crane.children[2].position.x = H0.crane.children[3].position.x = H0.crane.children[4].position.x = H0.crane.children[1].position.x;
  for (let i = 0; i < H0.beacons.length; i++) H0.beacons[i].rotation.y = t * 2.4 + i;
  for (const o of H0.HOT.mis.spin) o.rotation.y = t * .5; H0.HOT.upg.arm.rotation.z = M.sin(t * .8) * .35 - .2; H0.HOT.upg.arm.rotation.y = M.sin(t * .5) * .6;
  H0.amber.intensity = (M.sin(t * 2.4) > .6 ? 260 : 30);
  // dust drifts slowly upward and loops
  for (let i = 0; i < H0.dustP.length; i += 3) { H0.dustP[i + 1] += dt * .5; H0.dustP[i] += M.sin(t * .3 + i) * dt * .2; if (H0.dustP[i + 1] > H0.HT - 3) H0.dustP[i + 1] = 1 }
  H0.dustG.attributes.position.needsUpdate = true;
  const sh = H0.ship; if (!sh) return; const sm = sh.userData;
  // ship and turntable
  let flame = H0.view === 'hub' ? .18 : .4, camP = null; let look = V3(0, 7.5, 0);
  if (H0.mode === 'in') {
    const k = M.min(1, H0.mt / 1.7), e = 1 - M.pow(1 - k, 3);
    sh.position.set(0, 12 - 4.5 * e, -(H0.fz + 60) * (1 - e)); flame = 1.6 - e;
    camP = V3(-34, 9, -26); look.set(0, 8, sh.position.z * -1 * .6);
    if (H0.mt > 1.7) { const r = M.min(1, (H0.mt - 1.7) / 1.1), er = r * r * (3 - 2 * r); H0.turn.rotation.y = M.PI * (1 - er); if (r >= 1) { H0.mode = 'idle'; H0.mt = 0; cineBars(false); hangarUI(true) } if (H0.mt - 1.7 < dt) sfx('zoom', .35, .5) }
  } else if (H0.mode === 'out') {
    const k = H0.mt; sh.position.y = 7.5 + M.min(1, k / .4) * 2.5; const a = M.max(0, k - .4); sh.position.z = a * a * 70; flame = 1 + M.min(2, a * 2);
    look.set(0, 8, sh.position.z * .5);
  } else { sh.position.y = 7.5 + M.sin(t * 1.1) * .35; sh.rotation.z = M.sin(t * .7) * .02; sh.rotation.x = M.sin(t * .5) * .015 }
  sh.rotation.y = H0.yaw;
  for (const f of H0.flames) f.scale.setScalar(sm.w * .22 * flame * (1 + M.random() * .08));
  const ep = sh.localToWorld(V3(0, 0, -sm.l * .55)); H0.eng.position.copy(ep); H0.eng.intensity = 40 * flame;
  // drones orbit the ship and weld now and then
  for (const d of H0.drones) {
    d.a += d.sp * dt; const p = V3(M.cos(d.a) * d.r, d.y + M.sin(t * 1.3 + d.a) * 1.2, M.sin(d.a) * d.r);
    if (H0.mode !== 'idle') p.y += 14;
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
    camP = V3(M.sin(t * .03) * 1.5, 24, -78); look.set(0, 7, 18);
    if (H0.hot && H0.HOT[H0.hot]) look.lerp(H0.HOT[H0.hot].at, .18); // glance toward what you're pointing at
  }
  if (!camP) {
    const a = -1.95 + .55 * M.sin(t * .06), R = 14 + sm.l * 1.15;
    camP = V3(M.sin(a) * R, 8.5 + sm.h * .6 + M.sin(t * .11) * 1.2, M.cos(a) * R);
    if (H0.mode === 'out') camP.set(-26 - sm.l * .4, 10, -6);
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
  if (SAVE.set.glow && !GAME.autoGlowOff) { const bs = bloom.strength, bt = bloom.threshold; bloom.strength = .35; bloom.threshold = .95; rpass.scene = H0.S; rpass.camera = H0.C; composer.render(); rpass.scene = scene; rpass.camera = cam; bloom.strength = bs; bloom.threshold = bt } else renderer.render(H0.S, H0.C);
}
// drag on the hangar to turn the ship on the pad
{
  const cv = renderer.domElement;
  cv.addEventListener('pointerdown', e => { if (GAME.hangar && HG && HG.mode === 'idle' && HG.view !== 'hub') HG.drag = toApp(e.clientX, e.clientY)[0] });
  addEventListener('pointermove', e => { if (HG && HG.drag !== null && GAME.hangar) { const x = toApp(e.clientX, e.clientY)[0]; HG.yaw += (x - HG.drag) * .01; HG.drag = x } });
  addEventListener('pointerup', () => { if (HG) HG.drag = null });
}
