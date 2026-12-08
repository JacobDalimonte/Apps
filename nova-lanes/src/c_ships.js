
// ================= ship types =================
// spd m/s, trn rad/s, sh shields, hp hull, dmg per bolt, rof seconds between shots, mis missile charges
const SHIPS = {
  striker: { name: 'Striker', cls: 'Interceptor', model: 'Striker', tex: 'striker_blue', len: 13, spd: 120, trn: 1.9, sh: 100, hp: 120, dmg: 10, rof: .11, mis: 2, price: 0, blurb: 'Quick, forgiving starter fighter with twin wing cannons.' },
  bob: { name: 'Hornet', cls: 'Light Fighter', model: 'Bob', tex: 'bob_orange', len: 11, spd: 128, trn: 2.15, sh: 80, hp: 95, dmg: 9, rof: .09, mis: 2, price: 4500, blurb: 'Light and twitchy. Turns inside almost anything.' },
  dispatcher: { name: 'Dart', cls: 'Interceptor', model: 'Dispatcher', tex: 'dispatcher_purple', len: 14, spd: 148, trn: 2.2, sh: 90, hp: 100, dmg: 10, rof: .09, mis: 2, price: 9000, blurb: 'Fastest hull in the yard. Great for chasing bounties.' },
  challenger: { name: 'Challenger', cls: 'Fighter', model: 'Challenger', tex: 'challenger_green', len: 15, spd: 118, trn: 1.8, sh: 150, hp: 160, dmg: 12, rof: .11, mis: 3, price: 13000, blurb: 'Balanced line fighter with a heavier shield.' },
  spitfire: { name: 'Spitfire', cls: 'Heavy Fighter', model: 'Spitfire', tex: 'spitfire_red', len: 14, spd: 108, trn: 1.6, sh: 180, hp: 220, dmg: 14, rof: .12, mis: 3, price: 18000, blurb: 'Four engine pods and armour to soak up a dogfight.' },
  executioner: { name: 'Executioner', cls: 'Assault Fighter', model: 'Executioner', tex: 'executioner_blue', len: 15, spd: 114, trn: 1.7, sh: 170, hp: 190, dmg: 16, rof: .12, mis: 3, price: 23000, blurb: 'Long cannons with real punch. Built for fleet assaults.' },
  omen: { name: 'Omen', cls: 'Bomber', model: 'Omen', tex: 'omen_orange', len: 17, spd: 98, trn: 1.4, sh: 220, hp: 280, dmg: 20, rof: .17, mis: 5, price: 27000, blurb: 'Slow, tough and carries five missiles. Capital ship killer.' },
  pancake: { name: 'Halo', cls: 'Gunship', model: 'Pancake', tex: 'pancake_orange', len: 15, spd: 94, trn: 1.35, sh: 280, hp: 300, dmg: 15, rof: .1, mis: 3, price: 31000, blurb: 'A flying shield disc with a fast-firing gun.' },
  zenith: { name: 'Zenith', cls: 'Elite Interceptor', model: 'Zenith', tex: 'zenith_red', len: 15, spd: 152, trn: 2.25, sh: 160, hp: 160, dmg: 14, rof: .09, mis: 3, price: 39000, blurb: 'Ring-winged ace ship. Fast, agile and hits hard.' },
  insurgent: { name: 'Insurgent', cls: 'Heavy Gunship', model: 'Insurgent', tex: 'insurgent_blue', len: 18, spd: 102, trn: 1.45, sh: 320, hp: 360, dmg: 18, rof: .11, mis: 4, price: 49000, blurb: 'The best fighter money can buy. A flying fortress.' },
};
const SHIP_ORDER = ['striker', 'bob', 'dispatcher', 'challenger', 'spitfire', 'executioner', 'omen', 'pancake', 'zenith', 'insurgent'];
// AI factions
const FAC = {
  coal: { name: 'Coalition', team: 0, col: 0x47d7ff, laser: [.35, 1, .55], ships: [['striker', 'striker_blue'], ['executioner', 'executioner_blue'], ['challenger', 'challenger_green']] },
  pir: { name: 'Pirate', team: 1, col: 0xff5a4a, laser: [1, .3, .2], ships: [['bob', 'bob_orange'], ['spitfire', 'spitfire_red'], ['omen', 'omen_orange'], ['dispatcher', 'dispatcher_purple']] },
  dom: { name: 'Dominion', team: 1, col: 0xff3a5a, laser: [1, .2, .25], ships: [['zenith', 'zenith_red'], ['insurgent', 'insurgent_red'], ['spitfire', 'spitfire_red']] },
  trd: { name: 'Trader', team: 2, col: 0xd0d8e0, laser: [1, 1, .5], ships: [['pancake', 'pancake_orange'], ['bob', 'bob_orange']] },
};
const PLAYER_LASER = [.4, .85, 1];
// combat pace: ship speed, turning and laser speed scale (slower, more readable dogfights)
const PACE = { spd: .8, trn: .85 }, BOLT_V = 760;

// ----- model prep -----
const SHIPMAT = {};
// panel detail from the paint itself: a normal map from the texture's brightness (panel lines and plates catch the light)
// and a roughness map (light paint is glossy, dark metal is rough)
function detailMaps(img) {
  const S = 512, c = document.createElement('canvas'); c.width = c.height = S; const x = c.getContext('2d'); x.drawImage(img, 0, 0, S, S);
  const src = x.getImageData(0, 0, S, S).data, L = new Float32Array(S * S);
  for (let i = 0; i < S * S; i++) L[i] = (src[i * 4] * .3 + src[i * 4 + 1] * .59 + src[i * 4 + 2] * .11) / 255;
  const n = x.createImageData(S, S), r = x.createImageData(S, S), k = 2.6;
  for (let y = 0; y < S; y++) for (let X = 0; X < S; X++) {
    const at = (a, b) => L[((y + b + S) % S) * S + ((X + a + S) % S)];
    const dx = (at(1, -1) + 2 * at(1, 0) + at(1, 1)) - (at(-1, -1) + 2 * at(-1, 0) + at(-1, 1)), dy = (at(-1, 1) + 2 * at(0, 1) + at(1, 1)) - (at(-1, -1) + 2 * at(0, -1) + at(1, -1));
    let nx = -dx * k, ny = dy * k, nz = 1; const l = M.hypot(nx, ny, nz); nx /= l; ny /= l; nz /= l;
    const i = (y * S + X) * 4; n.data[i] = (nx * .5 + .5) * 255; n.data[i + 1] = (ny * .5 + .5) * 255; n.data[i + 2] = (nz * .5 + .5) * 255; n.data[i + 3] = 255;
    const lum = L[y * S + X], ro = clamp(.78 - lum * .55 + (M.abs(dx) + M.abs(dy)) * .4, .18, .95) * 255; r.data[i] = r.data[i + 1] = r.data[i + 2] = ro; r.data[i + 3] = 255;
  }
  const mk = d => { const cc = document.createElement('canvas'); cc.width = cc.height = S; cc.getContext('2d').putImageData(d, 0, 0); const t = new THREE.CanvasTexture(cc); t.flipY = false; t.anisotropy = 4; return t };
  return { n: mk(n), r: mk(r) };
}
const RIM = { value: new THREE.Color(.4, .7, 1) };
function shipMat(tex) {
  if (SHIPMAT[tex]) return SHIPMAT[tex];
  const t = TEX[tex], dm = t.image ? detailMaps(t.image) : null;
  const m = new THREE.MeshPhysicalMaterial({ map: t, metalness: .42, roughness: 1, roughnessMap: dm && dm.r, normalMap: dm && dm.n, normalScale: new THREE.Vector2(.9, .9), clearcoat: .35, clearcoatRoughness: .28, envMapIntensity: 1.05, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: .02 });
  // rim light: a thin glow of nebula colour around the silhouette so ships pop off the background
  // hull detail: a tiled plating texture projected onto the model from three sides (no UVs needed), used as
  // fine bump, a little colour variation and roughness, so the flat palette paint reads as panelled metal
  m.onBeforeCompile = sh => {
    sh.uniforms.rimCol = RIM; sh.uniforms.detTex = { value: TEX.plates_c }; sh.uniforms.detScale = { value: .16 };
    sh.vertexShader = 'varying vec3 vOP; varying vec3 vON;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vOP = position; vON = normal;');
    sh.fragmentShader = 'uniform vec3 rimCol; uniform sampler2D detTex; uniform float detScale; varying vec3 vOP; varying vec3 vON;\n' +
      'float detH(){ vec3 w = pow(abs(normalize(vON)), vec3(4.)); w /= (w.x + w.y + w.z); vec3 p = vOP * detScale;' +
      ' float a = dot(texture2D(detTex, p.yz).rgb, vec3(.33)), b = dot(texture2D(detTex, p.xz).rgb, vec3(.33)), c = dot(texture2D(detTex, p.xy).rgb, vec3(.33)); return a * w.x + b * w.y + c * w.z; }\n' +
      sh.fragmentShader
        .replace('#include <map_fragment>', '#include <map_fragment>\n float dH = detH(); diffuseColor.rgb *= mix(.9, 1.05, smoothstep(.25, .65, dH));')
        .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n roughnessFactor = clamp(roughnessFactor * mix(1.1, .88, dH), .12, 1.);')
        .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n { vec3 dpx = dFdx(-vViewPosition), dpy = dFdy(-vViewPosition); float hx = dFdx(dH), hy = dFdy(dH); vec3 r1 = cross(dpy, normal), r2 = cross(normal, dpx); float det = dot(dpx, r1); vec3 grad = sign(det) * (hx * r1 + hy * r2) * .35; normal = normalize(abs(det) * normal - grad); }')
        .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n float rimF = pow(1. - clamp(dot(normal, normalize(vViewPosition)), 0., 1.), 3.);\n totalEmissiveRadiance += rimCol * rimF * .28;');
  };
  return SHIPMAT[tex] = m;
}
const PROTO = {}; // per model: normalised group + geometry info
function prepModel(key, len) {
  const src = MODELS['ship_' + key]; const g = src.clone(true);
  const b = new THREE.Box3().setFromObject(g), c = b.getCenter(V3()), s = b.getSize(V3());
  const k = len / s.z; g.position.sub(c).multiplyScalar(k); g.scale.setScalar(k);
  const wrap = new THREE.Group(); wrap.add(g);
  PROTO[key + len] = { g: wrap, w: s.x * k, h: s.y * k, l: len };
  return PROTO[key + len];
}
function shipMesh(def, tex) {
  const p = PROTO[def.model + def.len] || prepModel(def.model, def.len);
  const m = p.g.clone(true), mat = shipMat(tex);
  m.traverse(o => { if (o.isMesh) { o.material = mat } });
  return { m, w: p.w, h: p.h, l: p.l };
}

// ================= ship entities =================
const SHIPS_LIVE = [];
let PLAYER = null;
let UID = 1;
function spawnShip(o) {
  const def = SHIPS[o.type], dm = o.mul || 1;
  const { m, w, h, l } = shipMesh(def, o.tex || def.tex);
  scene.add(m);
  const s = {
    id: UID++, def, type: o.type, fac: o.fac || 'coal', team: o.team ?? (FAC[o.fac || 'coal'].team), name: o.name || FAC[o.fac || 'coal'].name + ' ' + def.cls,
    m, pos: m.position, q: m.quaternion, vel: V3(), spd: 0, thr: .7, w, h, l, r: M.max(w, l) * .42 + 1,
    sh: def.sh * dm, shMax: def.sh * dm, hp: def.hp * dm, hpMax: def.hp * dm, shT: 0, boost: 1, boosting: false, cool: 0, gunSide: 0,
    misN: def.mis, misT: 0, evadeT: 0, evadeCd: 0, rollV: 0, alive: true, ai: o.ai !== false, player: !!o.player, hitT: 0, lastHitBy: null,
    state: 'patrol', tgt: null, tgtT: 0, wp: o.wp || null, home: o.home || null, breakT: 0, breakDir: V3(), aimErr: V3(), reTgt: 0, skill: o.skill ?? .5, cap: o.cap || null, bounty: o.bounty || 0, tag: o.tag || null, escort: o.escort || null, lockT: 0,
    eng: [], guns: [], pr: V3(), pitchV: 0, yawV: 0,
  };
  // engine and gun points (local, model faces +Z)
  const ex = def.model === 'Spitfire' || def.model === 'Executioner' || def.model === 'Omen' || def.model === 'Bob' || def.model === 'Challenger' ? w * .3 : w * .16;
  s.eng = [V3(ex, 0, -l * .5), V3(-ex, 0, -l * .5)];
  s.guns = [V3(w * .32, -h * .08, l * .3), V3(-w * .32, -h * .08, l * .3)];
  if (o.pos) s.pos.copy(o.pos); if (o.look) m.lookAt(o.look);
  s.vel.copy(FWD).applyQuaternion(s.q).multiplyScalar(def.spd * .6);
  SHIPS_LIVE.push(s);
  return s;
}
function removeShip(s) { s.alive = false; scene.remove(s.m); const i = SHIPS_LIVE.indexOf(s); if (i >= 0) SHIPS_LIVE.splice(i, 1) }
function fwdOf(s, out = _v4) { return out.copy(FWD).applyQuaternion(s.q) }

// ----- flight model: arcade, a little drift, banks into turns -----
function fly(s, pitch, yaw, roll, thr, boost, dt, levelUp) {
  const d = s.def, t = d.trn * (s.player ? 1 : PACE.trn) * (1 + SAVE.upg.eng * .04 * (s.player ? 1 : 0)) * (s.boosting ? .82 : 1);
  // smoothed rates (gives weight to the controls)
  const k = 1 - M.exp(-dt * (s.player ? (DEV === 'mouse' ? 9 : 6) : 3.4)), kr = 1 - M.exp(-dt * (s.player ? 4 : 2.6));
  s.pitchV += (pitch * t - s.pitchV) * k; s.yawV += (yaw * t * .85 - s.yawV) * k;
  let rl = roll * 1.9;
  // bank into yaw and gently level out toward the system plane when not rolling by hand
  if (levelUp !== false && !roll) {
    const up = _v1.copy(UP).applyQuaternion(s.q), rt = _v2.copy(RIGHT).applyQuaternion(s.q), fw = _v3.copy(FWD).applyQuaternion(s.q);
    const bankNow = M.atan2(-rt.y, up.y), want = yaw * .65;
    const lv = M.abs(fw.y) < .85 ? 1 : 0;
    rl = clamp((want - bankNow) * 1.6 * lv, -1.5, 1.5);
  }
  s.rollV += (rl - s.rollV) * kr;
  if (s.evadeT > 0) s.rollV = 6.6 * (s.evadeDir || 1);
  _e1.set(-s.pitchV * dt, -s.yawV * dt, s.rollV * dt, 'XYZ'); _q1.setFromEuler(_e1); s.q.multiply(_q1).normalize();
  // speed
  let top = d.spd * PACE.spd * (1 + (s.player ? SAVE.upg.eng * .05 + modPct('eng') : 0));
  if (s.cap) top = s.cap;
  let want = top * thr;
  s.boosting = false;
  if (boost && s.boost > .02) { want = top * 1.7; s.boosting = true; s.boost = M.max(0, s.boost - dt * .28) } else s.boost = M.min(1, s.boost + dt * .14);
  if (s.cruise > 0) want = s.cruiseSpd;
  s.spd += (want - s.spd) * (1 - M.exp(-dt * (want > s.spd ? (s.cruise > 0 ? .9 : 1.1) : 1.4)));
  const fw = fwdOf(s, _v3);
  // drift: velocity chases the nose
  s.vel.lerp(_v2.copy(fw).multiplyScalar(s.spd), 1 - M.exp(-dt * 2.1));
  s.pos.addScaledVector(s.vel, dt);
}

// steer toward a world point; returns desired inputs
function steer(s, target, out) {
  _v1.copy(target).sub(s.pos); const dist = _v1.length(); _v1.divideScalar(dist || 1);
  _q2.copy(s.q).invert(); _v1.applyQuaternion(_q2); // local: +Z ahead, -X right, +Y up
  out.yaw = clamp(-M.atan2(_v1.x, _v1.z) * 2.2, -1, 1);
  out.pitch = clamp(M.atan2(_v1.y, M.hypot(_v1.x, _v1.z)) * 2.4, -1, 1);
  out.dot = _v1.z; out.dist = dist;
  return out;
}

// ================= bolts (lasers) =================
const BOLT_MAX = 700;
const boltGeo = new THREE.CylinderGeometry(.3, .3, 11, 8, 1); boltGeo.rotateX(M.PI / 2);
// lasers: white-hot core, coloured rim, bright head and a tail that fades out (a tracer, not a stick)
const BOLT_VS = `varying vec3 vN, vV, vC; varying float vY;
  void main(){ mat4 mm = modelMatrix * instanceMatrix; vec4 wp = mm * vec4(position, 1.); vN = normalize(mat3(mm) * normal); vV = normalize(cameraPosition - wp.xyz); vY = uv.y;
    #ifdef USE_INSTANCING_COLOR
    vC = instanceColor;
    #else
    vC = vec3(1.);
    #endif
    gl_Position = projectionMatrix * viewMatrix * wp; }`;
const boltMat = new THREE.ShaderMaterial({ vertexShader: BOLT_VS, fragmentShader: `varying vec3 vN, vV, vC; varying float vY;
  void main(){ float f = abs(dot(normalize(vN), normalize(vV))); float core = smoothstep(.45, .95, f); float along = smoothstep(0., .55, vY) * (.35 + .65 * vY);
    vec3 c = mix(vC * .55, vec3(2.4), core * .8); float a = (.35 + .65 * core) * along; gl_FragColor = vec4(c * a, a); }`,
  toneMapped: false, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false });
const boltIM = new THREE.InstancedMesh(boltGeo, boltMat, BOLT_MAX); boltIM.instanceMatrix.setUsage(THREE.DynamicDrawUsage); boltIM.frustumCulled = false;
boltIM.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(BOLT_MAX * 3), 3); boltIM.count = 0; scene.add(boltIM);
const haloGeo = new THREE.CylinderGeometry(1.25, 1.25, 14, 10, 1); haloGeo.rotateX(M.PI / 2);
const haloIM = new THREE.InstancedMesh(haloGeo, new THREE.ShaderMaterial({ vertexShader: BOLT_VS, fragmentShader: `varying vec3 vN, vV, vC; varying float vY;
  void main(){ float f = abs(dot(normalize(vN), normalize(vV))); float a = pow(f, 3.) * smoothstep(0., .7, vY) * vY * .42; gl_FragColor = vec4(vC * a, a); }`,
  toneMapped: false, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }), BOLT_MAX);
haloIM.instanceMatrix = boltIM.instanceMatrix; haloIM.instanceColor = boltIM.instanceColor; haloIM.frustumCulled = false; haloIM.count = 0; scene.add(haloIM);
const BOLTS = [];
function fireBolt(pos, dir, spd, team, dmg, owner, col, big) {
  if (BOLTS.length >= BOLT_MAX) BOLTS.shift();
  const b = { p: pos.clone(), d: dir.clone().normalize(), v: spd, life: 1.7, team, dmg, owner, c: col, big: big || 1 }; BOLTS.push(b); return b;
}
const _seg = V3();
// returns t along segment of first hit with sphere, or -1
function segSphere(p, d, len, c, r) {
  _seg.copy(p).sub(c); const b = _seg.dot(d), cc = _seg.lengthSq() - r * r; if (cc > 0 && b > 0) return -1;
  const disc = b * b - cc; if (disc < 0) return -1; const t = -b - M.sqrt(disc); if (t > len) return -1; return t < 0 ? 0 : t;
}
function updBolts(dt) {
  let n = 0; const col = boltIM.instanceColor.array;
  for (let i = BOLTS.length - 1; i >= 0; i--) {
    const b = BOLTS[i]; b.life -= dt; const step = b.v * dt;
    let hit = false;
    if (b.life <= 0) { BOLTS.splice(i, 1); continue }
    // ships
    for (let j = 0; j < SHIPS_LIVE.length && !hit; j++) {
      const s = SHIPS_LIVE[j]; if (s.team === b.team || s === b.owner || !s.alive) continue;
      if (b.team !== 0 && s.team === 2 && b.owner && !b.owner.hostileTrd) continue;
      const t = segSphere(b.p, b.d, step, s.pos, s.r * (s.player ? .8 : b.owner && b.owner.player ? 1.45 : 1.15));
      if (t >= 0) { _v2.copy(b.p).addScaledVector(b.d, t); damageShip(s, b.ion ? b.dmg * (s.sh > 0 ? b.ion[0] : b.ion[1]) : b.dmg, b.owner, _v2); if (b.knock && s.alive) { s.vel.addScaledVector(b.d, 40); _q1.setFromEuler(_e1.set(rnd(-.12, .12), rnd(-.12, .12), rnd(-.2, .2))); s.q.multiply(_q1) } hit = true }
    }
    // capital ship parts and station turrets
    if (!hit) hit = capHit(b, step);
    if (!hit) hit = baseBolt(b, step);
    // obstacles (stations, gates, big rocks)
    if (!hit) for (let j = 0; j < OBST.length; j++) {
      const o = OBST[j]; if (o.ring) continue; if (o.rock && (o.rock.gone || (o.r < 25 && !(b.owner && b.owner.player)))) continue;
      if (M.abs(o.pos.x - b.p.x) > o.r + step || M.abs(o.pos.z - b.p.z) > o.r + step) continue;
      const t = segSphere(b.p, b.d, step, o.pos, o.r * .9); if (t >= 0) { _v2.copy(b.p).addScaledVector(b.d, t); if (o.rock) rockHit(o, b.dmg * (b.mine || 1), b.owner, _v2); else sparks(_v2, b.c, 6); hit = true; break }
    }
    if (hit) { BOLTS.splice(i, 1); continue }
    b.p.addScaledVector(b.d, step);
  }
  for (const b of BOLTS) {
    if (n >= BOLT_MAX) break;
    _q1.setFromUnitVectors(FWD, b.d); _m1.compose(b.p, _q1, _v1.set(b.big, b.big, b.big));
    boltIM.setMatrixAt(n, _m1); const g = b.owner && b.owner.player ? 3.6 : 3; col[n * 3] = b.c[0] * g; col[n * 3 + 1] = b.c[1] * g; col[n * 3 + 2] = b.c[2] * g; n++;
  }
  boltIM.count = haloIM.count = n; boltIM.instanceMatrix.needsUpdate = true; boltIM.instanceColor.needsUpdate = true;
}

function shoot(s, aimAt) {
  const d = s.def, dm = s.player ? d.dmg * (1 + SAVE.upg.gun * .15 + modPct('gun')) : d.dmg * (s.fac === 'dom' ? .75 : .6) * DIFF().dmg;
  const g = s.guns[s.gunSide = 1 - s.gunSide];
  const p = _v1.copy(g).applyQuaternion(s.q).add(s.pos);
  const dir = _v2;
  if (aimAt) dir.copy(aimAt).sub(p).normalize(); else fwdOf(s, dir);
  if (!s.player) { dir.x += rnd(-1, 1) * s.spread; dir.y += rnd(-1, 1) * s.spread; dir.z += rnd(-1, 1) * s.spread; dir.normalize() }
  const w = s.player ? gunW() : null, wk = s.player ? fitted('gun') || 'pulse' : null;
  const col = s.player ? (w.col || PLAYER_LASER) : FAC[s.fac].laser;
  const ck0 = s.player && cockpitOn(); if (ck0) p.addScaledVector(dir, 22);
  const b = fireBolt(p, dir, (BOLT_V + s.spd) * (w ? w.v : 1), s.team, w ? dm * w.dmg * wmk(wk) : dm, s, col, s.player ? (ck0 ? .8 : 1.25) * (w.big || 1) : 1);
  if (w) { if (w.ion) b.ion = w.ion; if (w.knock) b.knock = 1; if (fitted('util') === 'mlaser') b.mine = 2 + wmk('mlaser') }
  const ck = s.player && cockpitOn();
  if (ck) { flash(p, col, 1.1) } else { flash(p, col, s.player ? 3.4 : 3); if (s.player) emit(p, null, .04, 1.4, 3.2, [1.2, 1.2, 1.2], 1) }
  if (s.player || p.distanceToSquared(cam.position) < 250000) muzzleFlash(_v3.copy(p).addScaledVector(dir, 4), col);
  if (s.player) { if (w.knock) sfx('cannon', .5, 1.1, null, .1); else sfx('laser', w.snd ? .32 : .42, w.snd || 1, null, .04) } else sfx('elaser', .5, 1, s.pos, .05);
}

// ================= missiles =================
const MISSILES = [];
const misGeo = new THREE.CylinderGeometry(.25, .35, 2.6, 6); misGeo.rotateX(M.PI / 2);
const misMat = new THREE.MeshStandardMaterial({ color: 0xc8d0d8, metalness: .7, roughness: .4 });
function fireMissile(s, tgt) {
  const mt = s.player ? fitted('mis') || 'homing' : 'homing';
  if (mt === 'swarm') { // four mini rockets fan out, then chase
    const base = 90 * (1 + SAVE.upg.mis * .2 + modPct('mis')) * wmk('swarm') * .4;
    if (!tgt) tgt = SHIPS_LIVE.filter(e => e.alive && e.team === 1).sort((a, b) => a.pos.distanceToSquared(s.pos) - b.pos.distanceToSquared(s.pos))[0] || null;
    for (let i = 0; i < 4; i++) { const m = new THREE.Mesh(misGeo, misMat); m.scale.setScalar(.65); m.position.copy(s.pos).addScaledVector(_v1.set(i % 2 ? 1 : -1, i < 2 ? .4 : -.4, 0).applyQuaternion(s.q), s.w * .35); m.quaternion.copy(s.q).multiply(_q1.setFromEuler(_e1.set(rnd(-.35, .35), rnd(-.5, .5), 0))); scene.add(m); MISSILES.push({ m, tgt, owner: s, team: s.team, v: s.spd + 90, life: 5, dmg: base, lost: false, turn: 3.2, puffS: .6 }) }
    sfx('missile', .5, 1.3); return;
  }
  const m = new THREE.Mesh(misGeo, misMat); m.position.copy(s.pos).addScaledVector(_v1.copy(UP).applyQuaternion(s.q), -s.h * .4); m.quaternion.copy(s.q); scene.add(m);
  const k = { m, tgt, owner: s, team: s.team, v: s.spd + 60, life: 7, dmg: s.player ? 90 * (1 + SAVE.upg.mis * .2 + modPct('mis')) * wmk(mt) : 45 * DIFF().dmg, lost: false };
  if (mt === 'torp') { k.torp = true; k.dmg *= 3; k.vmax = 170; k.v = s.spd + 20; k.life = 10; k.turn = 1.1; m.scale.setScalar(2.2); k.puffS = 2 }
  MISSILES.push(k);
  sfx('missile', s.player ? .55 : .5, mt === 'torp' ? .65 : 1, s.player ? null : s.pos);
  if (tgt && tgt.player) { sfx('alarm', .6); HUDS.misWarn = 2; say('missile_in'); flareCheck(k) }
}
function updMissiles(dt) {
  for (let i = MISSILES.length - 1; i >= 0; i--) {
    const k = MISSILES[i], m = k.m; k.life -= dt; k.v = M.min(k.vmax || 260, k.v + dt * 130);
    const fw = _v1.copy(FWD).applyQuaternion(m.quaternion);
    const t = k.tgt;
    if (t && t.alive !== false && !k.lost) {
      const tp = t.pos || t.wpos;
      if (t.evadeT > 0) k.lost = true; // evasive roll shakes the lock
      _v2.copy(tp).sub(m.position).normalize();
      const ang = fw.angleTo(_v2), turn = M.min(1, (k.turn || 2.2) * dt / (ang || 1));
      _q1.setFromUnitVectors(fw, _v2); _q2.identity().slerp(_q1, turn); m.quaternion.premultiply(_q2);
      if (m.position.distanceTo(tp) < (t.r || 20) + 4) {
        if (t.isBase) baseHit(t, k.dmg * (k.torp ? 2 : 1), k.owner, m.position); else if (t.pos) damageShip(t, k.dmg, k.owner, m.position); else hitPart(t, k.dmg * (k.torp ? 2 : 1), k.owner, m.position);
        if (k.torp) { boom(m.position, 2.6, true); shockwave(m.position, 1.1, [1.4, .8, .4]); for (const e of [...SHIPS_LIVE]) if (e.alive && e !== t && e.team !== k.team && e.team !== 2 && e.pos.distanceTo(m.position) < 140) damageShip(e, k.dmg * .5, k.owner, e.pos) }
        boom(m.position, 1.2, false); rockSplash(m.position, 70, k.dmg, k.owner); k.life = 0;
      }
    }
    m.position.addScaledVector(fw, k.v * dt);
    if (k.life > 0 && k.owner && k.owner.player && missileRock(k)) { boom(m.position, 1.4, true); rockSplash(m.position, 90, k.dmg * 1.6, k.owner); k.life = 0 }
    puff(_v3.copy(m.position).addScaledVector(fw, -1.6), [1, .7, .35], 3.2 * (k.puffS || 1), .35, 0);
    if (k.life <= 0) { scene.remove(m); MISSILES.splice(i, 1) }
  }
}

// ================= damage =================
const DIFFS = [{ n: 'Easy', dmg: .45, acc: .55, regen: 1.6 }, { n: 'Normal', dmg: .8, acc: 1, regen: 1 }, { n: 'Hard', dmg: 1.15, acc: 1.35, regen: .8 }];
const DIFF = () => DIFFS[SAVE.set.diff];
function damageShip(s, dmg, by, at) {
  if (!s.alive) return;
  if (s.player && GAME.god) return;
  if (s.evadeT > 0) dmg *= .5;
  s.hitT = .25; s.shT = 2.8; s.lastHitBy = by;
  if (by && by !== s) { s.lastHit = performance.now(); if (by.player) s.provoked = true; if (!s.player && (!s.tgt || M.random() < .5) && by.team !== s.team) s.tgt = by }
  let left = dmg;
  if (s.sh > 0) { const a = M.min(s.sh, left); s.sh -= a; left -= a; sparks(at, [.4, .8, 1], 7); shieldFlash(s, at); sfx('shield', s.player ? .5 : .32, s.player ? 1 : 1.25, s.player ? null : at, .06) }
  if (left > 0) {
    s.hp -= left; sparks(at, [1, .7, .3], 12); puff(at, [1, .5, .15], 3.5, .35, 6); puff(at, [.15, .13, .12], 4, 1, 4);
    // the hit knocks the ship a little
    _q1.setFromEuler(_e1.set(rnd(-.05, .05), rnd(-.05, .05), rnd(-.08, .08))); s.q.multiply(_q1);
    sfx('hull', s.player ? .55 : .3, s.player ? 1 : 1.3, s.player ? null : at, .06);
    if (s.player) { addTrauma(.1); buzz(10); if (left > s.hpMax * .08 && M.random() < .3) say('hit') }
  }
  const IL = BLIGHTS[bli = (bli + 1) % BLIGHTS.length]; if (IL.t <= 0) { IL.l.position.copy(at); IL.l.color.set(s.sh > 0 ? 0x66ccff : 0xffa050); IL.l.intensity = 450; IL.l.distance = 140; IL.t = .12 }
  if (s.player) HUDS.dmgFlash = .4;
  if (by && by.player) { HUDS.hitMark = .15 }
  if (s.hp <= 0) killShip(s, by);
}
function killShip(s, by) {
  if (!s.alive) return; s.alive = false;
  boom(s.pos, s.l / 9, true); shockwave(s.pos, s.l / 9, s.team === 1 ? [1, .6, .3] : [.4, .8, 1]);
  for (let i = 0; i < 8; i++) debris(s.pos, s.vel, s.m);
  if (by && by.player) { HUDS.killMark = .5; addTrauma(.12); sfx('kill', .6, rnd(.9, 1.1)) }
  scene.remove(s.m); const i = SHIPS_LIVE.indexOf(s); if (i >= 0) SHIPS_LIVE.splice(i, 1);
  if (s.player) { playerDied(by); return }
  if (s.team === 1 && PLAYER && PLAYER.alive && s.pos.distanceTo(PLAYER.pos) < 2500 && GAME.mode !== 'title') { lootFor(s); if (s.isAce || (s.fac === 'dom' && M.random() < .015)) { const r = rollWeapon(); if (r) dropPod(s.pos, 'wpn', r) } }
  if (by && by.player) onKill(s);
  if (GAME.onDeath) GAME.onDeath(s, by);
}

// ================= AI pilots =================
const ST = { pitch: 0, yaw: 0, dot: 0, dist: 0 };
function nearestFoe(s, range) {
  let best = null, bd = range * range;
  for (const o of SHIPS_LIVE) {
    if (o.team === s.team || !o.alive) continue; if (o.team === 2 && !s.hostileTrd) continue; if (s.team === 2) continue; if (o.player && s.fac === 'pir' && !s.provoked && pirFriendly()) continue;
    let d = o.pos.distanceToSquared(s.pos); if (o.player) d *= .55 / (GAME.aggro || 1); if (d < bd) { bd = d; best = o }
  }
  if (!best && s.team === 1 && GAME.capPartsFor) { const p = GAME.capPartsFor(s); if (p) return p }
  return best;
}
function aiThink(s, dt) {
  const sk = s.skill * DIFF().acc;
  s.spread = .045 / (.6 + sk);
  s.reTgt -= dt;
  if (s.tgt && (s.tgt.alive === false || (s.tgt.pos ? s.tgt.pos : s.tgt.wpos).distanceTo(s.pos) > 4500)) s.tgt = null;
  if (s.reTgt <= 0 && !s.noFight) { s.reTgt = rnd(2.5, 5); const n = nearestFoe(s, s.state === 'patrol' ? 2200 : 3500); if (n && (!s.tgt || M.random() < .4)) s.tgt = n }
  let pitch = 0, yaw = 0, thr = .85, boost = false, fire = false;
  // avoid obstacles directly ahead
  const fw = fwdOf(s, _v4).clone();
  let avoid = null;
  for (const o of OBST) {
    if (o.rock && o.r < 30) continue;
    _v1.copy(o.pos).sub(s.pos); const along = _v1.dot(fw); if (along < 0 || along > 420 + o.r) continue;
    const side = _v1.addScaledVector(fw, -along).length(); if (side < o.r + s.r + 30) { avoid = o; break }
  }
  if (!avoid && GAME.capAvoid) avoid = GAME.capAvoid(s, fw);
  if (avoid) {
    _v2.copy(s.pos).sub(avoid.pos); _v2.addScaledVector(fw, -_v2.dot(fw)); if (_v2.lengthSq() < 1) _v2.set(0, 1, 0); _v2.normalize();
    steer(s, _v3.copy(s.pos).addScaledVector(_v2, 400).addScaledVector(fw, 200), ST); pitch = ST.pitch; yaw = ST.yaw; thr = 1;
  } else if (s.breakT > 0) {
    s.breakT -= dt; steer(s, _v3.copy(s.pos).addScaledVector(s.breakDir, 500), ST); pitch = ST.pitch; yaw = ST.yaw; thr = 1; boost = s.boost > .3;
  } else if (s.tgt) {
    const t = s.tgt, tp = t.pos || t.wpos, tv = t.vel || _v3.set(0, 0, 0);
    const dist = tp.distanceTo(s.pos), tof = dist / (BOLT_V + s.spd);
    _v2.copy(tp).addScaledVector(tv, tof * clamp(sk, .3, 1.1));
    if (s.aimJ === undefined || M.random() < dt * .35) s.aimJ = V3(rnd(-1, 1), rnd(-1, 1), rnd(-1, 1)).multiplyScalar(12 / (.5 + sk));
    _v2.add(s.aimJ);
    steer(s, _v2, ST); pitch = ST.pitch; yaw = ST.yaw;
    thr = dist > 900 ? 1 : dist < 250 ? .55 : .85; boost = dist > 1500 && s.boost > .5;
    const range = t.r && t.r > 40 ? 1600 : 950;
    if (ST.dot > .985 && dist < range) fire = true;
    if (dist < (t.r || 10) + 130 && ST.dot > 0) { s.breakT = rnd(2.4, 3.8); s.breakDir.set(rnd(-1, 1), rnd(-.5, .5), rnd(-1, 1)).normalize() }
    // under fire from behind: jink
    if (s.lastHit && performance.now() - s.lastHit < 300 && M.random() < .08 * dt * 60 && s.breakT <= 0) { s.breakT = rnd(1.8, 2.8); s.breakDir.set(rnd(-1, 1), rnd(-1, 1), rnd(-1, 1)).normalize() }
    // missiles at the player now and then
    s.misT -= dt;
    if (t.player && s.misT <= 0 && ST.dot > .95 && dist < 1400 && dist > 300 && s.misN > 0 && M.random() < .006 * sk * (GAME.misRate || 1)) { s.misN--; s.misT = 10; fireMissile(s, t) }
  } else if (s.wp) {
    steer(s, s.wp, ST); pitch = ST.pitch; yaw = ST.yaw; thr = s.team === 2 ? .6 : .7;
    if (ST.dist < 250) { if (s.route) { s.route.i = (s.route.i + 1) % s.route.pts.length; s.wp = s.route.pts[s.route.i] } else s.wp = s.home ? V3(s.home.x + rnd(-900, 900), s.home.y + rnd(-200, 200), s.home.z + rnd(-900, 900)) : null }
  }
  // keep near the battle area
  if (GAME.leash && s.pos.distanceTo(GAME.leash.c) > GAME.leash.r) { steer(s, GAME.leash.c, ST); pitch = ST.pitch; yaw = ST.yaw; thr = 1 }
  s.cool -= dt; if (fire && s.cool <= 0) { s.cool = s.def.rof * (2 + rnd(0, 1)) / (.6 + sk * .5); shoot(s) }
  fly(s, pitch, yaw, 0, thr, boost, dt);
}
