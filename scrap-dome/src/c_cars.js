
// ================= CAR MODELS: dressed by the Wreck Rally kit, baked into a few dentable meshes =================
async function partsReady() { await W3.parts(); for (const p of W3.PARTS) W3.have('p_' + p + '.json'); await new Promise(r => setTimeout(r, 0)) }
function toFloat(geo, mtx) {
 const o = new THREE.BufferGeometry(), P = geo.attributes.position, n = P.count, pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), uv = new Float32Array(n * 2);
 for (let i = 0; i < n; i++) { pos[i * 3] = P.getX(i); pos[i * 3 + 1] = P.getY(i); pos[i * 3 + 2] = P.getZ(i) }
 const N = geo.attributes.normal; if (N) for (let i = 0; i < n; i++) { nor[i * 3] = N.getX(i); nor[i * 3 + 1] = N.getY(i); nor[i * 3 + 2] = N.getZ(i) }
 const U = geo.attributes.uv; if (U) for (let i = 0; i < n; i++) { uv[i * 2] = U.getX(i); uv[i * 2 + 1] = U.getY(i) }
 o.setAttribute('position', new THREE.BufferAttribute(pos, 3)); o.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); o.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
 let idx; if (geo.index) { idx = new Uint32Array(geo.index.count); for (let i = 0; i < idx.length; i++) idx[i] = geo.index.getX(i) } else { idx = new Uint32Array(n); for (let i = 0; i < n; i++) idx[i] = i }
 o.setIndex(new THREE.BufferAttribute(idx, 1)); o.applyMatrix4(mtx); if (!N) o.computeVertexNormals(); return o }
// two materials that would draw the same get one key, so their parts merge into one mesh (one draw call)
const matKey = m => [m.type, m.color && m.color.getHex(), m.emissive && m.emissive.getHex(), (m.emissiveIntensity ?? 1).toFixed(2), (m.metalness ?? 0).toFixed(2), (m.roughness ?? 1).toFixed(2), m.map && m.map.uuid, m.normalMap && m.normalMap.uuid, m.roughnessMap && m.roughnessMap.uuid, m.metalnessMap && m.metalnessMap.uuid, m.emissiveMap && m.emissiveMap.uuid, m.transparent, (m.opacity ?? 1).toFixed(2), m.side, m.vertexColors, m.clearcoat ?? 0, m.envMapIntensity ?? 1, m.flatShading, m.depthWrite].join('|');
// plain coloured parts (no texture, not see-through) are merged further: their colour moves into the vertices and they share
// one material per shine level, so a car's guns, armour, trim and lights draw in a handful of calls
const plain = m => m.type === 'MeshStandardMaterial' && !m.map && !m.normalMap && !m.roughnessMap && !m.metalnessMap && !m.emissiveMap && !m.alphaMap && !m.transparent && !m.vertexColors;
const lit = m => m.emissive && m.emissive.getHex() && (m.emissiveIntensity ?? 1) > .05;
function vcKey(m) { if (!plain(m)) return null; if (lit(m)) return 'g' + (m.side === THREE.DoubleSide ? 'd' : ''); return 's' + (M.round((m.metalness ?? 0) * 4) / 4) + '_' + (M.round((m.roughness ?? 1) * 4) / 4) + (m.flatShading ? 'f' : '') + (m.side === THREE.DoubleSide ? 'd' : '') }
const glowCol = m => m.emissive.clone().multiplyScalar(M.min(2.2, m.emissiveIntensity ?? 1)).add(m.color.clone().multiplyScalar(.15));
function vcMat(m, k) { if (k[0] === 'g') return new THREE.MeshBasicMaterial({vertexColors: true, toneMapped: false, side: k.endsWith('d') ? THREE.DoubleSide : THREE.FrontSide}); const [mt, ro] = k.slice(1).replace(/[fd]+$/, '').split('_'); return new THREE.MeshStandardMaterial({vertexColors: true, metalness: +mt, roughness: parseFloat(ro), flatShading: k.includes('f'), side: k.endsWith('d') ? THREE.DoubleSide : THREE.FrontSide, envMapIntensity: m.envMapIntensity ?? 1}) }
function tint(geo, col) { const n = geo.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) { a[i * 3] = col.r; a[i * 3 + 1] = col.g; a[i * 3 + 2] = col.b } geo.setAttribute('color', new THREE.BufferAttribute(a, 3)) }
function bake(g) {
 g.position.set(0, 0, 0); g.rotation.set(0, 0, 0); g.updateMatrixWorld(true);
 const inv = g.matrixWorld.clone().invert(), groups = new Map(), wheels = [];
 const sep = nm => nm && (nm.startsWith('wheel_') || nm === 'sd_turret' || nm === 'sd_spin' || nm === 'sd_gun');
 const inSep = n => { let p = n.parent; while (p && p !== g) { if (sep(p.name)) return true; p = p.parent } return false };
 const under = n => { let p = n; while (p && p !== g) { if (sep(p.name)) return p; p = p.parent } return null };
 const vis = n => { let p = n; while (p && p !== g) { if (!p.visible) return false; p = p.parent } return true };
 g.traverse(n => { if (n.name && n.name.startsWith('wheel_') && vis(n)) wheels.push(n) });
 g.traverse(n => { if (!n.isMesh || !vis(n) || under(n)) return; const mat = Array.isArray(n.material) ? n.material[0] : n.material; if (!mat) return;
  const rel = new THREE.Matrix4().multiplyMatrices(inv, n.matrixWorld); const vc = vcKey(mat), k = vc || matKey(mat); if (!groups.has(k)) groups.set(k, {mat: vc ? vcMat(mat, vc) : mat.clone(), geos: []}); const fg = toFloat(n.geometry, rel); if (vc) tint(fg, vc[0] === 'g' ? glowCol(mat) : mat.color); groups.get(k).geos.push(fg) });
 const muz = []; g.traverse(n => { if (n.name === 'sd_gun' && n.userData.muz && vis(n)) muz.push(n.userData.muz) });
 // no glowing strips along the very bottom of the body: from the chase camera they read as a coloured line under the car
 { let y0 = 1e9, y1 = -1e9; for (const {geos} of groups.values()) for (const ge of geos) { ge.computeBoundingBox(); y0 = M.min(y0, ge.boundingBox.min.y); y1 = M.max(y1, ge.boundingBox.max.y) } const cut = y0 + (y1 - y0) * .24;
  for (const [k, gr] of groups) { if (k[0] !== 'g') continue; gr.geos = gr.geos.map(ge => { const g2 = ge.index ? ge.toNonIndexed() : ge, pa = g2.attributes.position, keep = []; for (let t = 0; t < pa.count; t += 3) if (M.max(pa.getY(t), pa.getY(t + 1), pa.getY(t + 2)) > cut) keep.push(t); if (keep.length * 3 === pa.count) return g2; const o = new THREE.BufferGeometry(); for (const an in g2.attributes) { const a = g2.attributes[an], n = a.itemSize, arr = new a.array.constructor(keep.length * 3 * n); keep.forEach((t, j) => arr.set(a.array.subarray(t * n, (t + 3) * n), j * 3 * n)); o.setAttribute(an, new THREE.BufferAttribute(arr, n, a.normalized)) } return o }).filter(g2 => g2.attributes.position.count) } }
 const root = new THREE.Group(), body = new THREE.Group(); root.add(body); const meshes = [];
 for (const {mat, geos} of groups.values()) { let mg = geos.length > 1 ? mergeGeometries(geos, false) : geos[0]; if (!mg) continue; const m = new THREE.Mesh(mg, mat); m.castShadow = !mat.transparent && mg.attributes.position.count >= 500; m.receiveShadow = !mat.transparent;   // badges, plates and decals add shadow passes but no visible shadow
  m.userData.rest = mg.attributes.position.array.slice(); body.add(m); meshes.push(m) }
 const W = [];
 for (const w of wheels) { w.updateMatrixWorld(true); const rel = new THREE.Matrix4().multiplyMatrices(inv, w.matrixWorld), p = new THREE.Vector3(), q = new THREE.Quaternion(), s = new THREE.Vector3(); rel.decompose(p, q, s);
  const piv = new THREE.Group(); piv.position.copy(p); piv.rotation.order = 'YZX'; const spin = new THREE.Group(); piv.add(spin); const wc = w.clone(true); wc.position.set(0, 0, 0); wc.quaternion.copy(q); wc.scale.copy(s); spin.add(wc);
  // merge everything on the wheel (tyre, rim, bands, lugs) into one mesh per material, so a wheel costs a few draw calls instead of dozens
  wc.updateMatrixWorld(true); const wi = wc.matrixWorld.clone().invert(), wg = new Map(); wc.traverse(n => { if (!n.isMesh || !n.visible) return; const mt = Array.isArray(n.material) ? n.material[0] : n.material; if (!mt) return; const vc = vcKey(mt), k = vc || matKey(mt); if (!wg.has(k)) wg.set(k, {mt: vc ? vcMat(mt, vc) : mt, gs: []}); const fg = toFloat(n.geometry, new THREE.Matrix4().multiplyMatrices(wi, n.matrixWorld)); if (vc) tint(fg, vc[0] === 'g' ? glowCol(mt) : mt.color); wg.get(k).gs.push(fg) });
  const wm = new THREE.Group(); wm.quaternion.copy(q); wm.scale.copy(s); let big = null;
  for (const {mt, gs} of wg.values()) { const mg = gs.length > 1 ? mergeGeometries(gs, false) : gs[0]; if (!mg) continue; const m = new THREE.Mesh(mg, mt); m.castShadow = false; wm.add(m); if (!big || mg.attributes.position.count > big.geometry.attributes.position.count) big = m }
  if (big) big.castShadow = true; spin.remove(wc); spin.add(wm); body.add(piv); W.push({piv, spin, front: p.x > 0, x: p.x, z: p.z, y0: p.y}) }
 // parts that move on their own (the roof turret, bumper saws) stay separate pieces, each merged by material
 let turret = null; const spins = [], guns = [];
 g.traverse(n => { if ((n.name !== 'sd_turret' && n.name !== 'sd_spin' && n.name !== 'sd_gun') || !vis(n) || (n.name === 'sd_gun' && inSep(n))) return; n.updateMatrixWorld(true); const rel = new THREE.Matrix4().multiplyMatrices(inv, n.matrixWorld), p = new THREE.Vector3(), q = new THREE.Quaternion(), s = new THREE.Vector3(); rel.decompose(p, q, s);
  const piv = new THREE.Group(); piv.position.copy(p); piv.quaternion.copy(q); piv.scale.copy(s); const ni = n.matrixWorld.clone().invert(), mg2 = new Map();
  n.traverse(m => { if (!m.isMesh || !vis(m)) return; const mt = Array.isArray(m.material) ? m.material[0] : m.material; if (!mt) return; const vc = vcKey(mt), k = vc || matKey(mt); if (!mg2.has(k)) mg2.set(k, {mt: vc ? vcMat(mt, vc) : mt.clone(), gs: []}); const fg = toFloat(m.geometry, new THREE.Matrix4().multiplyMatrices(ni, m.matrixWorld)); if (vc) tint(fg, vc[0] === 'g' ? glowCol(mt) : mt.color); mg2.get(k).gs.push(fg) });
  for (const {mt, gs} of mg2.values()) { const mm = gs.length > 1 ? mergeGeometries(gs, false) : gs[0]; if (!mm) continue; const mesh = new THREE.Mesh(mm, mt); mesh.castShadow = false; piv.add(mesh) }
  body.add(piv); if (n.name === 'sd_turret') turret = {piv, x: p.x, y: p.y, z: p.z, yaw: 0}; else if (n.name === 'sd_gun') guns.push({piv, x0: p.x}); else spins.push(piv) });
 root.userData.meta = g.userData.meta || {}; return {root, body, meshes, wheels: W, muz, turret, spins, guns} }
async function carModel(i, o) {
 await partsReady(); const src = await W3.car(CARS[i].name);
 let u = o.up || up0(), vu = visUp(u, o.sv || sv0(), o.ff); const cs = o.cos || cos0(i); if (o.idx === 7) { vu = lookCap(i, vu); u = lookCap(i, u) }
 const g = W3.dress(src, {name: CARS[i].name, look: o.ff ? ffLook(i) : look(cs), up: {engine: vu.engine, tires: vu.tires, armor: vu.armor, exhaust: vu.exhaust, guns: o.gun ? u.guns : 0, susp: vu.susp}, vis: o.gun ? {rk: u.rockets, mn: u.mines, tb: u.turbo, spk: u.spikes} : {tb: u.turbo, spk: u.spikes}, gun: o.gun || '', lo: o.gun ? o.lo : null, kit: null, idx: o.idx || 0});
 prune(g, CARS[i].name); const md = bake(g); if (o.ff) finalForm(md, i); return md }
// parts a model brings from the factory that clash with ours: drop every triangle wholly inside the box (car space: x back..front, y up)
const PRUNE = {Voidrunner: [[-9, -1.75, 1.3, 9, -9, 9]]};
function prune(g, nm) { const B = PRUNE[nm]; if (!B) return; g.updateMatrixWorld(true); const v = new THREE.Vector3(), inv = new THREE.Matrix4().copy(g.matrixWorld).invert();
 g.traverse(n => { if (!n.isMesh || !n.geometry || n.name === 'sd_gun') return; for (let p = n; p; p = p.parent) if ((p.name || '').startsWith('wheel_')) return; const geo = n.geometry, P = geo.attributes.position, m = new THREE.Matrix4().multiplyMatrices(inv, n.matrixWorld);
  const inB = new Uint8Array(P.count); for (let k = 0; k < P.count; k++) { v.fromBufferAttribute(P, k).applyMatrix4(m); inB[k] = B.some(b => v.x > b[0] && v.x < b[1] && v.y > b[2] && v.y < b[3] && v.z > b[4] && v.z < b[5]) ? 1 : 0 }
  const I = geo.index ? geo.index.array : Array.from({length: P.count}, (_, k) => k), keep = []; for (let t = 0; t < I.length; t += 3) if (!(inB[I[t]] && inB[I[t + 1]] && inB[I[t + 2]])) keep.push(I[t], I[t + 1], I[t + 2]);
  if (keep.length < I.length) { const g2 = geo.clone(); g2.setIndex(keep); n.geometry = g2; if (!keep.length) n.visible = false } }) }
// the Final Form: lower, wider, neon sills and an underglow in the car's own colour
function finalForm(md, i) { const col = spOf(i)[4], m = md.root.userData.meta, L = m.L || 2.5, W = m.W || .95; md.body.scale.set(1.03, .92, 1.08); md.ff = 1;
 // (the old Final Form side light bars sat below the lifted body as orange lines on the ground: removed)
 }

// ================= CAR STATE =================
const DT = 1 / 120;
let CARSL = [];   // cars in the current match
function mkCar(i, o) {
 const ph = phys(i, o.up, o.sv), md = o.model, meta = md.root.userData.meta, L = (meta.L || 2.5) * .96, Wd = (meta.W || .95) * .98, Hh = M.max(1.2, (meta.gz || 1.4));
 const c = {i, name: o.name, me: !!o.me, ai: o.ai || null, ph, hp: ph.hp, hpMax: ph.hp, alive: 1, md, mesh: md.root, L, Wd, Hh, m: ph.mass, I: ph.mass * (L * L + Wd * Wd) / 3,
  x: o.x, z: o.z, y: hgt(o.x, o.z), vx: 0, vz: 0, vy: 0, h: o.h, w: 0, air: 0, airT: 0, pitch: 0, roll: 0, squat: 0, lean: 0, steer: 0, thr: 0, hb: 0, boost: 0, tank: ph.tank, rk: 0, mn: 0,
  gun: o.guns ? gunOf(o.gunK || 'mg') : null, gunT: 0, burst: 0, spin: 0, lastHit: null, dealt: 0, wrecks: 0, place: 0, deathT: 0, fx: 0, dentT: 0, dirty: new Set(), col: o.col || '#fff', team: o.team || 0, wsp: 0, lavaT: 0, sparkT: 0, idleT: 0,
  up0: o.up, inp: {thr: 0, steer: 0, hb: 0, fire: 0, boost: 0}, shield: 0, emp: 0, tagEl: null, spCD: o.guns ? 2.5 : 1e9, spMax: spOf(i)[3] * ph.sp * (o.easy ? .75 : 1), salv: 0, rollV: 0, flipR: 0, flipped: 0, lost: 0, pull: 0, lean2: 0, pitch2: 0, easy: o.easy, hover: 0, tread: 0, slick: 0, burn: 0, ramT: 0};
 arm(c, o.lo); c.mesh.position.set(c.x, c.y, c.z); c.mesh.rotation.order = 'YZX'; c.mesh.rotation.y = c.h; SC.add(c.mesh);
 // the cabin glow and lights stay lit: collect paint materials to char when wrecked
 const mats = new Set(); c.md.meshes.forEach(m => mats.add(m.material)); c.mats = [...mats];
 return c }
const fwd = (c, o) => { o.x = M.cos(c.h); o.z = -M.sin(c.h); return o }, side = (c, o) => { o.x = M.sin(c.h); o.z = M.cos(c.h); return o };
const _f = {x: 0, z: 0}, _s = {x: 0, z: 0}, _n = {x: 0, z: 0};
function toLocal(c, x, z) { const dx = x - c.x, dz = z - c.z, ca = M.cos(c.h), sa = M.sin(c.h); return [dx * ca - dz * sa, dx * sa + dz * ca] }
function toWorld(c, u, v) { const ca = M.cos(c.h), sa = M.sin(c.h); return [c.x + u * ca + v * sa, c.z - u * sa + v * ca] }

// ================= DRIVING =================
function carStep(c, dt) {
 if (c.wallC > 0) c.wallC--;
 const f = fwd(c, _f), s = side(c, _s), ph = c.ph, ip = c.inp;
 let vf = c.vx * f.x + c.vz * f.z, vs = c.vx * s.x + c.vz * s.z;
 const dmgF = c.alive ? .55 + .45 * clamp(c.hp / c.hpMax * 1.6, 0, 1) : 0, emp = c.emp > 0 ? .15 : 1;
 c.boost = c.alive && ip.boost && c.tank > 0 ? 1 : 0; if (c.boost) c.tank = M.max(0, c.tank - dt); else c.tank = M.min(ph.tank, c.tank + ph.refill * dt * (c.alive ? 1 : 0));
 c.steer += ((c.alive ? ip.steer : 0) - c.steer) * M.min(1, dt * 9);
 const thr = c.alive ? ip.thr * emp : 0, hb = c.alive && ip.hb;
 c.boost = c.boost || (c.alive && c.burnT > 0 ? 1 : 0); if (c.burnT > 0) c.tank = M.min(ph.tank, c.tank + dt);
 const ARC = S.set.phys !== 1, frz = c.frz > 0 ? .45 : 1, flip = c.flipped > 0;
 if (flip) { c.flipped -= dt; if (c.flipped <= 0) { c.air = 1; c.airT = 0; c.vy = 6.5; c.rollV = (c.flipR > 0 ? -1 : 1) * M.PI / .75; c.recover = 1; if (c.me) sub('Back on your wheels') } }
 if (!c.air) {
  const mu = ph.grip * (c.tread > 0 ? M.max(1.05, AR.grip * 1.7) : AR.grip) * (c.alive ? 1 : .6) * (c.hover > 0 ? .4 : 1) * (c.slick > 0 ? .12 : 1) * (flip ? .5 : 1) * (1 - .15 * c.lost) * (c.frz > 0 ? .55 : 1);
  if (c.slick > 0) c.w += M.sign(c.w || 1) * 3 * dt;
  const thr2 = flip ? 0 : thr, burn = c.burnT > 0;
  let a = 0; const vmax = ph.vmax * dmgF * (c.boost || burn ? (burn ? 1.6 : 1.38) : 1) * (c.hover > 0 ? 1.12 : 1) * (c.ramT > 0 ? 1.15 : 1) * frz * (ARC ? 1.1 : 1) * (1 - .1 * c.lost), acc = ph.acc * dmgF * (c.boost || burn ? 1.7 : 1) * frz * (ARC ? 1.45 : 1);
  if (ARC) {   // arcade: linear pull, strong brakes, steering that works at any speed, a handbrake that drifts and charges boost
   if (thr2 > .05) a = vf < -1 ? 24 * thr2 : acc * thr2 * M.max(0, 1 - M.max(0, vf) / vmax);
   else if (thr2 < -.05) a = vf > 1 ? -24 * -thr2 : acc * .85 * thr2 * M.max(0, 1 - M.max(0, -vf) / (vmax * .5));
   else a = -M.sign(vf) * M.min(M.abs(vf) / dt, c.alive ? 3 : 6);
   if ((c.boost || burn) && thr2 <= .05) a = acc * M.max(0, 1 - vf / vmax);
   const drift = hb && M.abs(vf) > 6; if (hb && !drift) a -= M.sign(vf) * M.min(M.abs(vf) / dt, 6);
   vf += a * dt;
   const lat = mu * GRAV * (drift ? .5 : c.slick > 0 ? .3 : 3.4) * dt; vs -= clamp(vs, -lat, lat);
   const sp = M.abs(vf), sf = clamp(sp / 4, 0, 1), turn = lerp(2.5, 1.65, clamp(sp / 34, 0, 1)) * sf * (vf < -.5 ? -1 : 1) * (drift ? 1.5 : 1);
   let wT = c.steer * turn + c.pull * clamp(vf / 15, -1, 1); c.w += (wT - c.w) * M.min(1, (c.slick > 0 ? 2 : flip ? 1 : 13) * dt);
   if (drift && M.abs(vs) > 3 && c.alive) { c.tank = M.min(ph.tank, c.tank + dt * .55); c.driftT = (c.driftT || 0) + dt; if (c.me && c.driftT > 1.2 && !c.driftS) { c.driftS = 1; popTxt(c, 'DRIFT · BOOST CHARGING', '#2fd0ff') } } else { c.driftT = 0; c.driftS = 0 }
  } else {
   if (thr2 > .05) { if (vf < -1) a = 15 * thr2; else a = acc * thr2 * M.max(0, 1 - M.pow(M.max(0, vf) / vmax, 2.2)) }
   else if (thr2 < -.05) { if (vf > 1) a = -15 * -thr2; else a = acc * .7 * thr2 * M.max(0, 1 - M.pow(M.max(0, -vf) / (vmax * .42), 2)) }
   else a = -M.sign(vf) * M.min(M.abs(vf) / dt, c.alive ? 1.6 : 4.5);
   if ((c.boost || burn) && !thr2) a = acc * M.max(0, 1 - M.pow(M.max(0, vf) / vmax, 2));
   if (hb) a -= M.sign(vf) * M.min(M.abs(vf) / dt, 4);
   vf += a * dt;
   const lat = mu * GRAV * (hb ? .32 : 1.25) * dt; vs -= clamp(vs, -lat, lat);
   const sp = M.abs(vf), maxA = lerp(.62, .2, clamp(sp / 32, 0, 1)), wb = c.L * 1.25;
   let wT = vf * M.tan(c.steer * maxA) / wb + c.pull * clamp(vf / 15, -1, 1); if (hb) wT *= 1.7;
   const sat = clamp(1 - (M.abs(vs) - 2.5) / 7, .18, 1), k = 8 * mu * sat * (c.alive ? 1 : .3);
   c.w += (wT - c.w) * M.min(1, k * dt) }
  c.vx = f.x * vf + s.x * vs; c.vz = f.z * vf + s.z * vs;
  const e = .4, gx = (hgt(c.x + e, c.z) - hgt(c.x - e, c.z)) / (2 * e), gz = (hgt(c.x, c.z + e) - hgt(c.x, c.z - e)) / (2 * e), sl = AR.bank && sdf(c.x, c.z) < AR.bank ? 2.2 : ARC ? .5 : .85;
  c.vx -= GRAV * gx * sl * dt; c.vz -= GRAV * gz * sl * dt;
  c.squat += ((-a / 14) - c.squat) * M.min(1, dt * 12); c.lean += ((-c.w * vf / 60) - c.lean) * M.min(1, dt * 12);
 } else { c.w *= 1 - .6 * dt; if (ARC && c.alive && !c.recover) c.w += (c.steer * 1.6 - c.w) * M.min(1, 2.5 * dt); c.vy -= GRAV * (ARC ? 1.5 : 1.15) * dt; c.airT += dt; c.flipR += c.rollV * dt; if (!c.recover) c.rollV *= 1 - .4 * dt }
 const v = M.hypot(c.vx, c.vz); if (v > 0) { const drag = 1 - (.012 + .0009 * v) * dt; c.vx *= drag; c.vz *= drag }
 c.x += c.vx * dt; c.z += c.vz * dt; c.h += c.w * dt;
 const gh = hgt(c.x, c.z);
 if (!c.air) { const gr = (gh - c.y) / dt; if (c.vy - gr > (sdf(c.x, c.z) < (AR.bank || 0) + 1 ? 99 : 3.6) && v > 9) { c.air = 1; c.airT = 0; if (AR.ramps && AR.ramps.length && hRamp(c.x - c.vx * dt * 2, c.z - c.vz * dt * 2) > .05) c.vy *= .68; c.y += c.vy * dt } else { c.vy = clamp(gr, -30, 30); c.y = gh } }
 else { c.y += c.vy * dt; if (c.y <= gh) { const imp = -c.vy; c.y = gh; c.air = 0; c.vy = 0; land(c, imp) } }
 c.spin += vf * dt / .38;
}
function land(c, imp) {
 // landed on the roof stays there a moment; on its side rolls back; otherwise it lands on its wheels
 const r = angN(c.flipR); c.rollV = 0; c.recover = 0;
 if (M.abs(r) > 2.1 && !c.flipped) { c.flipped = 2.2; c.flipR = r > 0 ? M.PI : -M.PI; sparks(c.x, c.y + .5, c.z, 20, 0, 0); fx('flip', dv(c.x, c.z), 1, .2); if (c.me) { say('FLIPPED!', 1, 'bad') } else if (G && G.me && camDist2(c.x, c.z) < 1600) popTxt(c, 'FLIPPED!', '#ffd23f'); hurt(c, 6, null, 'land') }
 else if (!c.flipped) c.flipR = 0;
 if (c.airT > 1.1 && c.me && c.alive) { announce('big air'); popTxt(c, (c.airT > 1.8 ? 'MEGA AIR ' : 'BIG AIR ') + '+' + fmt(M.round(c.airT * 150)), '#7fd0ff'); G && (G.cashAir = (G.cashAir || 0) + M.round(c.airT * 150)) }
 if (imp > 6) { const d = (imp - 6) * 2.2 * c.ph.land; if (d > 1) hurt(c, d, null, 'land'); sfx.thud(M.min(1, imp / 14)); if (c.me) shake(M.min(.6, imp / 25)); dust(c.x, c.y, c.z, 10, M.min(1.5, imp / 8)) }
 c.airT = 0 }

// ================= COLLISIONS =================
const E_CAR = .55, E_WALL = .34;
const corners = (c) => { const ca = M.cos(c.h), sa = M.sin(c.h), out = []; for (const [u, v] of [[c.L, c.Wd], [c.L, -c.Wd], [-c.L, -c.Wd], [-c.L, c.Wd], [c.L, 0], [-c.L, 0], [0, c.Wd], [0, -c.Wd]]) out.push([c.x + u * ca + v * sa, c.z - u * sa + v * ca, u, v]); return out };
function impulse(a, b, px, pz, nx, nz, e) {   // n points from a to b; b may be null (static)
 const rax = px - a.x, raz = pz - a.z, vax = a.vx + a.w * raz, vaz = a.vz - a.w * rax;
 let rvx = -vax, rvz = -vaz, rnB = 0, ibm = 0, ibI = 0;
 if (b) { const rbx = px - b.x, rbz = pz - b.z; rvx += b.vx + b.w * rbz; rvz += b.vz - b.w * rbx; rnB = rbz * nx - rbx * nz; ibm = 1 / b.m; ibI = 1 / b.I }
 const vn = rvx * nx + rvz * nz; if (vn >= 0) return 0;
 const rnA = raz * nx - rax * nz, den = 1 / a.m + ibm + rnA * rnA / a.I + rnB * rnB * ibI, j = -(1 + e) * vn / den;
 a.vx -= j * nx / a.m; a.vz -= j * nz / a.m; a.w -= j * rnA / a.I;
 if (b) { b.vx += j * nx / b.m; b.vz += j * nz / b.m; b.w += j * rnB / b.I }
 // friction along the contact
 const tx = -nz, tz = nx, vt = rvx * tx + rvz * tz, rtA = raz * tx - rax * tz; let jt = -vt / (1 / a.m + ibm + rtA * rtA / a.I); jt = clamp(jt, -j * .35, j * .35);
 a.vx -= jt * tx / a.m; a.vz -= jt * tz / a.m; a.w -= jt * rtA / a.I; if (b) { const rbx = px - b.x, rbz = pz - b.z, rtB = rbz * tx - rbx * tz; b.vx += jt * tx / b.m; b.vz += jt * tz / b.m; b.w += jt * rtB / b.I }
 return j }
function wallHits(c) {
 let best = 0, bp = null;
 for (const [px, pz] of corners(c)) { const d = sdf(px, pz) - .12; if (d >= 0) continue; sdfN(px, pz, _n); c.x += _n.x * -d; c.z += _n.z * -d; c.wallC = 4;
  const j = impulse(c, null, px, pz, -_n.x, -_n.z, E_WALL); if (j > best) { best = j; bp = [px, pz, -_n.x, -_n.z] } }
 for (const o of STAT) { const [u, v] = toLocal(c, o.x, o.z), cu = clamp(u, -c.L, c.L), cvv = clamp(v, -c.Wd, c.Wd), du = u - cu, dv = v - cvv, d = M.hypot(du, dv);
  if (d >= o.r && !(du === 0 && dv === 0)) continue; let nu, nv, pen; if (d > 1e-4) { nu = du / d; nv = dv / d; pen = o.r - d } else { const ex = c.L - M.abs(u), ey = c.Wd - M.abs(v); if (ex < ey) { nu = M.sign(u); nv = 0; pen = ex + o.r } else { nu = 0; nv = M.sign(v); pen = ey + o.r } }
  const ca = M.cos(c.h), sa = M.sin(c.h), nx = nu * ca + nv * sa, nz = -nu * sa + nv * ca, [px, pz] = toWorld(c, cu, cvv);
  c.x -= nx * pen; c.z -= nz * pen; c.wallC = 4; const j = impulse(c, null, px, pz, nx, nz, E_WALL); if (j > best) { best = j; bp = [px, pz, nx, nz] } }
 if (best > 2500 && bp) crashFx(c, null, bp[0], bp[1], bp[2], bp[3], best, 1);
}
function obbOverlap(a, b) {
 const ax = [[M.cos(a.h), -M.sin(a.h)], [M.sin(a.h), M.cos(a.h)], [M.cos(b.h), -M.sin(b.h)], [M.sin(b.h), M.cos(b.h)]];
 const dx = b.x - a.x, dz = b.z - a.z; let best = 1e9, bn = null;
 for (const [nx, nz] of ax) {
  const ra = a.L * M.abs(nx * M.cos(a.h) - nz * M.sin(a.h)) + a.Wd * M.abs(nx * M.sin(a.h) + nz * M.cos(a.h));
  const rb = b.L * M.abs(nx * M.cos(b.h) - nz * M.sin(b.h)) + b.Wd * M.abs(nx * M.sin(b.h) + nz * M.cos(b.h));
  const d = dx * nx + dz * nz, o = ra + rb - M.abs(d); if (o <= 0) return null; if (o < best) { best = o; bn = d < 0 ? [-nx, -nz] : [nx, nz] } }
 // contact point: corners of one box inside the other, averaged
 let px = 0, pz = 0, n = 0; const inside = (c, x, z) => { const [u, v] = toLocal(c, x, z); return M.abs(u) <= c.L + .05 && M.abs(v) <= c.Wd + .05 };
 for (const p of corners(a).slice(0, 4)) if (inside(b, p[0], p[1])) { px += p[0]; pz += p[1]; n++ }
 for (const p of corners(b).slice(0, 4)) if (inside(a, p[0], p[1])) { px += p[0]; pz += p[1]; n++ }
 if (!n) { px = (a.x + b.x) / 2; pz = (a.z + b.z) / 2 } else { px /= n; pz /= n }
 return {o: best, nx: bn[0], nz: bn[1], px, pz} }
function carHits(list) {
 for (let i = 0; i < list.length; i++) for (let k = i + 1; k < list.length; k++) {
  const a = list[i], b = list[k]; if (M.abs(a.y - b.y) > 1.4 || a.ghost > 0 || b.ghost > 0) continue; const rr = a.L + b.L + .5; if ((a.x - b.x) ** 2 + (a.z - b.z) ** 2 > rr * rr) continue;
  const h = obbOverlap(a, b); if (!h) continue;
  // a car already jammed against a wall or pillar does not give: the one pushing it backs off instead
  const wa = a.wallC > 0, wb = b.wallC > 0, ia = wa && !wb ? 0 : 1 / a.m, ib = wb && !wa ? 0 : 1 / b.m, sh = h.o / (ia + ib); a.x -= h.nx * sh * ia; a.z -= h.nz * sh * ia; b.x += h.nx * sh * ib; b.z += h.nz * sh * ib;
  const j = impulse(a, b, h.px, h.pz, h.nx, h.nz, E_CAR);
  if (j > 1800) crashFx(a, b, h.px, h.pz, h.nx, h.nz, j, 0) }
}

// ================= DAMAGE =================
// where on the car the hit landed: the front is built to hit things, the sides are soft
function zone(c, px, pz) { const [u, v] = toLocal(c, px, pz), fu = u / c.L; return fu > .55 ? 'F' : fu < -.6 ? 'R' : 'S' }
const ZM = {F: .5, S: 1.3, R: .85};
function crashFx(a, b, px, pz, nx, nz, j, wall) {
 const py = (a.y + (b ? b.y : a.y)) / 2 + .55, k = j / 1000;
 const ma = a.m, mb = b ? b.m : 9e9, share = b ? 2 * mb / (ma + mb) : 1;
 const za = zone(a, px, pz), dA = k * 2.05 * ZM[za] * (b ? share * b.ph.ram * (b.ramT > 0 ? 3 : 1) : .7) * (za === 'F' ? a.ph.ramT : 1) * (a.ramT > 0 ? .3 : 1);
 if (b) { const zb = zone(b, px, pz), dB = k * 2.05 * ZM[zb] * (2 * ma / (ma + mb)) * a.ph.ram * (a.ramT > 0 ? 3 : 1) * (zb === 'F' ? b.ph.ramT : 1) * (b.ramT > 0 ? .3 : 1);
  // the one moving into the other gets the credit for the hit
  hurt(b, dB, a, a.ramT > 0 ? 'total' : 'ram'); hurt(a, dA, b, b.ramT > 0 ? 'total' : 'ram');
  dent(a, px, pz, py, nx, nz, k); dent(b, px, pz, py, -nx, -nz, k); bumpHit(a, b, px, pz, nx, nz, k); bumpHit(b, a, px, pz, -nx, -nz, k);
  if (S.set.phys !== 1 && k > 20 && sdf(px, pz) > (AR.bank || 0) + 4) { const lt = a.m < b.m ? a : b, zl = zone(lt, px, pz), up = M.min(2.4, (k - 16) * .09), dir = lt === a ? -1 : 1;
   if (!lt.air) { lt.vy = up * (zl === 'S' ? 1.2 : .7); lt.air = 1; lt.airT = 0 } if (zl === 'S' && k > 30) { const sd = side(lt, _s); lt.rollV += -M.sign((nx * sd.x + nz * sd.z) * dir || 1) * M.min(7, (k - 30) * .3); lt.vy = M.max(lt.vy, 4) } lt.w += rnd(-1, 1) * k * .09 }
  if ((a.me || b.me) && k > 22) G.hitStop = M.min(.06, .025 + k * .001);
  wheelHit(a, px, pz, k); wheelHit(b, px, pz, k); if (k > 18) { panelHit(a, za, k); panelHit(b, zb, k) }
  if (a.me || b.me) { const other = a.me ? b : a, dealt = a.me ? dB : dA; if (k > 9) shake(M.min(1, k / 26)); if (dealt > 12 && other.alive) popTxt(other, (dealt > 30 ? 'MASSIVE HIT ' : 'HIT ') + M.round(dealt), dealt > 30 ? '#ffd23f' : '#fff'); if (k > 26) announce(pick(['demolition','smashing'])); buzz(k > 15 ? 40 : 15) }
 } else { hurt(a, dA, null, 'wall'); dent(a, px, pz, py, nx, nz, k * .8); if (a.me && k > 8) shake(M.min(.8, k / 30)) }
 const vol = clamp(k / 26, .15, 1), d2 = camDist2(px, pz); if (d2 < 3600) { (wall ? sfx.wall : sfx.crash)(vol * clamp(1 - M.sqrt(d2) / 70, .25, 1)) }
 sparks(px, py, pz, M.min(40, 6 + k * 1.3), nx, nz); if (k > 12) debris(a, px, py, pz, M.min(6, k / 8 | 0)); if (k > 12 && b) debris(b, px, py, pz, M.min(4, k / 10 | 0));
}
function hurt(c, d, by, how) {
 if (!c.alive || d <= 0 || !G || G.state !== 'run') return; if (c.me && DEV && S.set.dGod) return;
 if (c.shield > 0) d *= .25; if (how === 'gun') d *= c.ph.dodge || 1; if (c.me) d *= [.6, .8, 1][G.diff] * (G.t < 4 ? .5 : 1) * (G.o && G.o.arcade ? .65 : 1) * (G.mode === 'city' ? .7 : 1) * .75;
 c.hp -= d; if (by && by !== c) { c.lastHit = {by, t: G.t, how}; by.dealt += d; if (by.me) G.dealt += d }
 if (c.me) { flashHit(d); if (d > 25) announce('ouch') }
 if (c.hp <= 0) wreck(c, how);
}
// dents: push the body's vertices in around the hit, deeper near the centre, with some crumple noise
const _v3 = new THREE.Vector3();
function dent(c, px, pz, py, nx, nz, k) {
 if (k < 3.5) return; const [u, v] = toLocal(c, px, pz), ca = M.cos(c.h), sa = M.sin(c.h);
 const du = nx * ca - nz * sa, dv = nx * sa + nz * ca, ly = py - c.y;   // push direction in car space (into the car)
 const r = clamp(.5 + k * .03, .55, 1.2), depth = clamp(k * .011, .03, .18), maxD = .26, r2 = r * r;
 for (const m of c.md.meshes) { const P = m.geometry.attributes.position, a = P.array, rest = m.userData.rest; let hit = 0;
  for (let i = 0; i < a.length; i += 3) { const x = a[i] - u, y = a[i + 1] - ly, z = a[i + 2] - v, d2 = x * x + y * y * .6 + z * z; if (d2 > r2) continue;
   const t = 1 - M.sqrt(d2) / r, nz2 = .75 + .5 * M.sin(i * 12.9898) * M.sin(i * .37), s = depth * t * t * nz2;
   a[i] += du * s; if (a[i + 1] > .55) a[i + 1] = M.max(.5, a[i + 1] - s * .25); a[i + 2] += dv * s;
   const ex = a[i] - rest[i], ey = a[i + 1] - rest[i + 1], ez = a[i + 2] - rest[i + 2], e = M.hypot(ex, ey, ez); if (e > maxD) { const f = maxD / e; a[i] = rest[i] + ex * f; a[i + 1] = rest[i + 1] + ey * f; a[i + 2] = rest[i + 2] + ez * f } if (a[i + 1] < rest[i + 1] && a[i + 1] < .12) a[i + 1] = M.min(rest[i + 1], .12); hit = 1 }
  if (hit) { P.needsUpdate = true; c.dirty.add(m) } }
 // a hard hit on a corner bends the wheel there
 for (const w of c.md.wheels) if ((w.x - u) ** 2 + (w.z - v) ** 2 < 1.6) { w.bend = clamp((w.bend || 0) + k * .004 * (M.random() < .5 ? -1 : 1), -.28, .28) }
}
// a corner that keeps taking hits loses its wheel; big front or rear hits pop the hood or trunk
function wheelHit(c, px, pz, k) { if (k < 6) return; const [u, v] = toLocal(c, px, pz); for (const w of c.md.wheels) { if (w.gone || (w.x - u) ** 2 + (w.z - v) ** 2 > 3.2) continue; w.dmg = (w.dmg || 0) + k; if (w.dmg > (c.me ? 95 : 70) && c.lost < 2 && c.hp < c.hpMax * .75) tearWheel(c, w) } }
function panelHit(c, z, k) { if (z === 'S' || c.hp > c.hpMax * .7) return; if (M.random() < .5 + (k - 18) * .03) tearPanel(c, z === 'F') }
function fixNormals(c, dt) { c.dentT -= dt; if (c.dentT > 0 || !c.dirty.size) return; for (const m of c.dirty) m.geometry.computeVertexNormals(); c.dirty.clear(); c.dentT = .3 }
function wreck(c, how) {
 c.alive = 0; c.hp = 0; c.deathT = G.t; c.place = G.cars.filter(o => o.alive).length + 1;
 const lh = c.lastHit && G.t - c.lastHit.t < 6 ? c.lastHit : null, killer = lh ? lh.by : null;
 explode(c.x, c.y + .8, c.z, 2.1, killer && killer !== c ? killer : null, 28, c); c.vy = 10 + rnd(4); c.air = 1; c.airT = 0; c.w += rnd(-5, 5); c.rollV += rnd(-1, 1) < 0 ? -rnd(3, 6) : rnd(3, 6); shake(camDist2(c.x, c.z) < 1600 ? .8 : .3);
 G.hitStop = M.max(G.hitStop || 0, c.me || (killer && killer.me) ? .16 : 0); fireball(c);
 for (const m of c.mats) { if (!m.color) continue; if (m.emissive && m.emissiveIntensity > .2) { m.emissiveIntensity = 0 } m.color.lerp(new THREE.Color('#1c1916'), .82); if (m.roughness !== undefined) m.roughness = .95; if (m.metalness !== undefined) m.metalness = .2; if (m.clearcoat) m.clearcoat = 0 }
 c.fireT = 14; const total = how === 'total'; dropSalvage(c, total ? 3 : 1); setTimeout(() => { if (G && c.mesh) explode(c.x, c.y + 1, c.z, 1.3, null, 0, c) }, 420); if (c.flipped > 0) c.flipped = 99;
 for (const w of c.md.wheels) if (!w.gone && M.random() < (total ? .75 : .45)) tearWheel(c, w); tearPanel(c, 1); if (total || M.random() < .6) tearPanel(c, 0); debris(c, c.x, c.y + 1, c.z, 10);
 if (total) { setTimeout(() => { if (G) explode(c.x, c.y + 1.2, c.z, 1.6, null, 0, c) }, 180); debris(c, c.x, c.y + 1, c.z, 14) }
 if (killer && killer !== c) { killer.wrecks++; if (killer.me) { G.wrecks++; G.chain = G.t - (G.lastKill || -9) < 5 ? (G.chain || 1) + 1 : 1; G.lastKill = G.t;
   const n = ['','','double ','triple ','quad ','mega '][M.min(5, G.chain)] || '', wall = how === 'wall', rev = G.nemesis === c;
   const what = rev ? 'revenge' : wall ? 'wall takedown' : how === 'boom' ? 'chain reaction' : how === 'mine' ? 'inferno' : 'takedown';
   announce(n + (what === 'chain reaction' || what === 'inferno' ? 'takedown' : what)); if (what === 'chain reaction' || what === 'inferno') setTimeout(() => announce(what), 900);
   say(total ? 'TOTALED!' : (n + what).toUpperCase(), 1.6, 'good'); if (total) { sub((n + what).toUpperCase() + ' · TRIPLE SALVAGE'); announce('demolition') } feed(`You wrecked <b>${c.name}</b>${rev ? ' <em>REVENGE</em>' : ''}`); sfx.rank() }
  else feed(`${killer.name} wrecked <b>${c.name}</b>`) }
 else feed(`<b>${c.name}</b> is out`);
 if (c.me) { announce('wrecked'); say('WRECKED', 2.2, 'bad'); G.nemesis = killer && !killer.me ? killer : null; shake(1) }
 G.onWreck && G.onWreck(c, killer);
}
