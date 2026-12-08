// ===== Shear Force — world: lights, sky, stage building =====
const CHAR_S = .55;            // character scale: 3.27 blender units -> 1.8 m
const COVER_H = 1.75;          // crouched hero hides under this
let sun, hemi, WORLD = null;
function skyTexture(top, mid, bot) {
  const c = document.createElement('canvas'); c.width = 4; c.height = 256; const x = c.getContext('2d'); const g = x.createLinearGradient(0, 0, 0, 256);
  g.addColorStop(0, top); g.addColorStop(.62, mid); g.addColorStop(1, bot); x.fillStyle = g; x.fillRect(0, 0, 4, 256);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
function setupLights(theme) {
  if (sun) { scene.remove(sun); scene.remove(sun.target); scene.remove(hemi) }
  hemi = new THREE.HemisphereLight(theme.sky, theme.ground, theme.hemi); scene.add(hemi);
  sun = new THREE.DirectionalLight(theme.sun, theme.sunI); sun.position.set(-12, 22, 14); sun.castShadow = true;
  const sz = SAVE.gfx ? 2048 : 1024; sun.shadow.mapSize.set(sz, sz); const sc = sun.shadow.camera; sc.left = -22; sc.right = 22; sc.top = 16; sc.bottom = -16; sc.near = 1; sc.far = 80;
  sun.shadow.bias = -.0006; sun.shadow.normalBias = .02; scene.add(sun); scene.add(sun.target);
  scene.background = skyTexture(...theme.skyGrad); scene.fog = new THREE.Fog(theme.fog, 40, 140);
}
// big soft hills and ground
function groundStrip(len, theme) {
  const geo = new THREE.PlaneGeometry(len + 200, 220, 60, 20); geo.rotateX(-Math.PI / 2);
  const col = new THREE.Color(), cols = [], p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) { const z = p.getZ(i), x = p.getX(i); if (z < -30) p.setY(i, Math.max(0, (-z - 30) * .08 + Math.sin(x * .05) * 2 + Math.sin(x * .13 + z) * 1.2)); col.set(theme.grass).offsetHSL(0, 0, (Math.sin(x * .7 + z * .3) * .02 + Math.random() * .03)); cols.push(col.r, col.g, col.b) }
  geo.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3)); geo.computeVertexNormals();
  const m = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ vertexColors: true })); m.position.set(len / 2, 0, -70); m.receiveShadow = true; scene.add(m);
  const road = new THREE.Mesh(new THREE.PlaneGeometry(len + 200, 3.6), new THREE.MeshLambertMaterial({ color: theme.road })); road.rotation.x = -Math.PI / 2; road.position.set(len / 2, .02, .2); road.receiveShadow = true; scene.add(road);
  for (let i = 0; i < 3; i++) { const h = new THREE.Mesh(new THREE.SphereGeometry(60 + i * 20, 12, 8), new THREE.MeshLambertMaterial({ color: new THREE.Color(theme.hill).offsetHSL(0, 0, -i * .03), flatShading: true })); h.scale.y = .35; h.position.set(len * (i / 3) + 40, -6, -150 - i * 25); scene.add(h) }
}
// recolour a placed kit model (tint every material)
function tint(g, color, amt = 1) { g.traverse(m => { if (m.isMesh) { m.material = m.material.clone(); m.material.color.lerp(new THREE.Color(color), amt) } }); return g }
// farmhouse / barn built from Kenney fantasy-town wall pieces; returns window slots (world positions)
function building(x, z, cols, floors, o = {}) {
  const W0 = MODELS['wall-wood'].size, s = (o.unit || 2.4) / W0.z, uw = W0.z * s, uh = W0.y * s, wins = [];
  const grp = new THREE.Group(); scene.add(grp);
  for (let f = 0; f < floors; f++) for (let c = 0; c < cols; c++) {
    let n = 'wall-wood'; const isWin = o.windows && o.windows.some(w => w[0] === c && w[1] === f), isDoor = o.door === c && f === 0;
    if (isWin) n = 'wall-wood-window-shutters'; if (isDoor) n = 'wall-wood-doorway-square-wide';
    const g = prop(n, x + c * uw, z, { s, y: f * uh, ry: -Math.PI / 2, parent: grp });
    if (o.tint) tint(g, o.tint, .55);
    if (isWin || isDoor) wins.push({ x: x + c * uw, y: f * uh, z: z - .6, door: isDoor, w: uw * .5, h: isDoor ? uh * .85 : uh * .45, sill: isDoor ? 0 : f * uh + uh * .32 });
    // back wall so the house has depth
    const back = prop('wall-wood', x + c * uw, z - uw * 1.6, { s, y: f * uh, ry: Math.PI / 2, parent: grp }); if (o.tint) tint(back, o.tint, .55);
  }
  // side walls + roof
  for (const sx of [-.5, cols - .5]) for (let f = 0; f < floors; f++) { const sw = prop('wall-wood', x + sx * uw, z - uw * .8, { s, y: f * uh, ry: sx < 0 ? Math.PI : 0, parent: grp }); sw.scale.z *= 1.6; if (o.tint) tint(sw, o.tint, .55) }
  const roofN = MODELS['roof-high-gable'] ? 'roof-high-gable' : 'roof-gable', R = MODELS[roofN].size;
  for (let c = 0; c < cols; c++) { const r = prop(roofN, x + c * uw, z - uw * .8, { s: uw / R.x, y: floors * uh, parent: grp }); r.scale.z = (uw * 1.75) / R.z; if (o.roof) tint(r, o.roof, .6) }
  // dark interior so windows read as openings
  const inner = new THREE.Mesh(new THREE.BoxGeometry(cols * uw - .3, floors * uh - .1, uw * 1.5), new THREE.MeshBasicMaterial({ color: 0x140d08, side: THREE.BackSide }));
  inner.position.set(x + (cols - 1) * uw / 2, floors * uh / 2, z - uw * .8); grp.add(inner);
  return { grp, wins, top: floors * uh };
}

// ---------- stage definitions ----------
// A stage is a run of cover points. Each point: hero cover, enemy slots relative to the point, waves.
// slot: {dx, z, c: cover model or 0, ch: cover height, win: index of building window}
const THEMES = {
  farm: { sky: 0xbfe3ff, ground: 0x6d8a42, hemi: 1.05, sun: 0xfff0d6, sunI: 2.4, skyGrad: ['#4f97dd', '#bfe1f4', '#f4e3bd'], fog: 0xcfe4ee, grass: '#6aa84f', road: 0xb39063, hill: '#7fae5e' },
};
const STAGE_DEFS = [
  { name: 'Green Pastures', sub: 'Wolves have taken the farm.', theme: 'farm', cover: ['box-large', 'log_stackLarge', 'cart', 'box-large', 'fence-fortified'],
    points: [
      { slots: [{ dx: 6, z: -2, c: 'box-large' }, { dx: 9.5, z: -6, c: 'log_stack' }, { dx: 12.5, z: -3.5, c: 'barrelR' }, { dx: 8, z: -10, c: 0 }, { dx: 15, z: -8, c: 'box' }],
        waves: [[[0, 'grunt', 0, { tut: 'shoot' }]], [[.2, 'grunt', 1, { forceWarn: 1 }], [1.2, 'grunt', 4]], [[0, 'supply', 3, { run: 1 }], [.8, 'grunt', 0], [1.6, 'red', 1]]] },
      { house: { dx: 6, z: -11, cols: 4, floors: 2, windows: [[0, 1], [2, 1], [3, 0]], door: 1 },
        slots: [{ dx: 5, z: -1.5, c: 'cart' }, { win: 0 }, { win: 1 }, { win: 2 }, { win: 3 }, { dx: 13, z: -4, c: 'box-large' }, { dx: 9.5, z: -6.5, c: 'barrelR' }],
        waves: [[[0, 'grunt', 1], [.5, 'grunt', 0], [1.1, 'red', 2]], [[0, 'grunt', 3, { door: 1 }], [.6, 'lamb', 4], [1.2, 'grenadier', 5]], [[0, 'red', 1], [.4, 'grunt', 2], [1, 'armor', 0]]] },
      { slots: [{ dx: 5.5, z: -2, c: 'fence-fortified' }, { dx: 9, z: -5, c: 'truck' }, { dx: 13.5, z: -2.5, c: 'box-large' }, { dx: 11, z: -10, c: 'log_stack' }, { dx: 16, z: -7, c: 0 }, { dx: 7.5, z: -8, c: 'barrelR' }],
        waves: [[[0, 'grunt', 0], [.5, 'grunt', 2], [1, 'grenadier', 3]], [[0, 'supply', 4, { run: 1 }], [.7, 'red', 1], [1.3, 'lamb', 5]], [[0, 'armor', 2], [.5, 'red', 0], [1, 'grunt', 3], [1.6, 'grunt', 4, { run: 1 }]]] },
      { barn: { dx: 9, z: -13 },
        slots: [{ dx: 5, z: -2, c: 'box-large' }, { win: 0 }, { win: 1 }, { dx: 12, z: -3, c: 'cart' }, { dx: 8.5, z: -7, c: 'barrelR' }, { dx: 15, z: -6, c: 'box-large' }],
        waves: [[[0, 'grunt', 1], [.4, 'grunt', 3], [1, 'red', 0]], [[0, 'grenadier', 5], [.6, 'lamb', 4], [1.2, 'armor', 2]], [[0, 'red', 1], [.3, 'red', 3], [.9, 'supply', 5, { run: 1 }], [1.5, 'grunt', 0]]] },
      { boss: 'snarl', slots: [{ dx: 6, z: -3, c: 'box-large' }, { dx: 14, z: -4, c: 'box-large' }, { dx: 10, z: -9, c: 'log_stack' }],
        waves: [[[2, 'grunt', 0], [4, 'grunt', 1]], [[0, 'grenadier', 2], [2.5, 'supply', 1]], [[0, 'red', 0], [2, 'grunt', 1]]] },
    ] },
];
const POINT_GAP = 26;
// build the whole stage once; returns positions of everything
function buildStage(si) {
  // clear
  for (let i = scene.children.length - 1; i >= 0; i--) { const o = scene.children[i]; if (o !== camera) scene.remove(o) }
  const S = STAGE_DEFS[si], T = THEMES[S.theme]; setupLights(T);
  const len = S.points.length * POINT_GAP + 20; groundStrip(len, T);
  const W = { S, points: [], props: [], len };
  // scenery: back rows of trees, crop fields, fences, bushes in front
  for (let x = -20; x < len + 40; x += rnd(5, 9)) { prop(pick(['tree_oak', 'tree_default', 'tree_fat', 'tree_detailed']), x, rnd(-34, -24), { h: rnd(6, 9), ry: rnd(0, 6) }) }
  for (let x = -10; x < len + 40; x += rnd(9, 16)) { prop(pick(['tree_pineRoundC', 'tree_oak']), x, rnd(-55, -40), { h: rnd(8, 12), noShadow: true }) }
  for (let x = -20; x < len + 20; x += MODELS['fence_simple'].size.x * 1.6) prop('fence_simple', x, -18, { s: 1.6, noShadow: true });
  for (let x = 14; x < len; x += 52) for (let r = 0; r < 4; r++) for (let c = 0; c < 9; c++) prop(c % 3 ? 'crops_cornStageD' : 'crops_wheatStageB', x + c * 1.4, -20 - r * 1.6, { h: 1.6, noShadow: true });
  for (let x = -10; x < len + 30; x += rnd(3, 6)) { const n = pick(['flower_yellowA', 'flower_redA', 'grass_large', 'grass_large']); prop(n, x, rnd(3.2, 5), { h: rnd(.25, .4), ry: rnd(0, 6), noShadow: true }) }
  for (let x = -10; x < len + 30; x += rnd(5, 9)) prop(pick(['plant_bushLarge', 'plant_bush']), x, rnd(-9, -6.5), { h: rnd(.8, 1.4), ry: rnd(0, 6) });
  for (let x = 0; x < len; x += rnd(10, 18)) prop(pick(['rock_largeA', 'rock_largeC', 'stump_round', 'crop_pumpkin']), x, rnd(-16, -14), { h: rnd(.6, 1.2), ry: rnd(0, 6) });
  // cover points
  S.points.forEach((P, pi) => {
    const cx = 6 + pi * POINT_GAP; const pt = { cx, slots: [], def: P };
    // hero cover
    const hc = S.cover[pi % S.cover.length]; const cov = coverProp(hc, cx + 1.25, .15, COVER_H); pt.cover = cov;
    let wins = [];
    if (P.house) { const b = building(cx + P.house.dx, P.house.z, P.house.cols, P.house.floors, { windows: P.house.windows, door: P.house.door, roof: 0x55606e }); wins = b.wins }
    if (P.barn) { const b = building(cx + P.barn.dx, P.barn.z, 3, 2, { windows: [[1, 1]], door: 1, tint: 0xb3322a, roof: 0x4a2a22, unit: 3 }); wins = b.wins; prop('tree_fat', cx + P.barn.dx + 12, P.barn.z + 2, { h: 8 }) }
    P.slots.forEach(sl => {
      if (sl.win !== undefined) { const w = wins[sl.win]; if (!w) { pt.slots.push(null); return } pt.slots.push({ x: w.x, z: w.z, y: w.door ? 0 : w.sill - .9, win: w, ch: w.door ? 0 : 1.05 }); return }
      const x = cx + sl.dx; let ch = 0, c = null;
      if (sl.c) { c = coverProp(sl.c, x - .9, sl.z, sl.c === 'barrelR' ? 1.25 : 1.5); ch = c.h; if (sl.c === 'barrelR') W.props.push({ kind: 'barrel', o: c.o, x: x - .9, z: sl.z, alive: true }) }
      pt.slots.push({ x, z: sl.z, y: 0, ch, cover: c });
    });
    W.points.push(pt);
  });
  WORLD = W; return W;
}
function coverProp(name, x, z, h) {
  let o;
  if (name === 'barrelR') { o = prop('barrel', x, z, { h: 1.25, ry: rnd(0, 6) }); tint(o, 0xd23a22, .75); return { o, h: 1.1, explosive: true } }
  if (name === 'truck') { o = prop('truck-green', x, z - 1, { h: 2.4, ry: 0 }); return { o, h: 1.6 } }
  if (name === 'cart') { o = prop('cart-high', x, z, { h: h, ry: Math.PI / 2 }); return { o, h: h * .85 } }
  if (name === 'fence-fortified') { o = prop(name, x, z, { h, ry: Math.PI / 2 }); return { o, h } }
  if (name === 'log_stack' || name === 'log_stackLarge') { o = prop(name, x, z, { w: 2.2, ry: Math.PI / 2 }); const hh = o.userData.size.y; return { o, h: hh } }
  if (name === 'box-large' || name === 'box') { o = prop(name, x, z, { h: h * .55, ry: rnd(-.2, .2) }); const o2 = prop(name, x + rnd(-.1, .1), z, { h: h * .5, y: h * .52, ry: rnd(-.4, .4) }); return { o, h } }
  o = prop(name, x, z, { h }); return { o, h };
}
