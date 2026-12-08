// ===== Shear Force — world: lights, sky, the city street =====
const CHAR_S = .55;            // hero scale: 3.27 blender units -> 1.8 m
const COVER_H = 1.75;          // crouched hero hides under this
let sun, hemi, WORLD = null;
function skyTexture(top, mid, bot) {
  const c = document.createElement('canvas'); c.width = 4; c.height = 256; const x = c.getContext('2d'); const g = x.createLinearGradient(0, 0, 0, 256);
  g.addColorStop(0, top); g.addColorStop(.62, mid); g.addColorStop(1, bot); x.fillStyle = g; x.fillRect(0, 0, 4, 256);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
const THEME = { sky: 0xcfe0ff, ground: 0x5b5560, hemi: 1.1, sun: 0xffe2c4, sunI: 2.6, skyGrad: ['#3a5f9e', '#e7a98a', '#f6d7b0'], fog: 0xe4c2a8 };
function setupLights() {
  hemi = new THREE.HemisphereLight(THEME.sky, THEME.ground, THEME.hemi); scene.add(hemi);
  sun = new THREE.DirectionalLight(THEME.sun, THEME.sunI); sun.position.set(-14, 20, 12); sun.castShadow = true;
  const sz = SAVE.gfx ? 2048 : 1024; sun.shadow.mapSize.set(sz, sz); const sc = sun.shadow.camera; sc.left = -20; sc.right = 20; sc.top = 14; sc.bottom = -14; sc.near = 1; sc.far = 70;
  sun.shadow.bias = -.0005; sun.shadow.normalBias = .02; scene.add(sun); scene.add(sun.target);
  scene.background = skyTexture(...THEME.skyGrad); scene.fog = new THREE.Fog(THEME.fog, 45, 150);
}
function tint(g, color, amt = 1) { g.traverse(m => { if (m.isMesh) { m.material = m.material.clone(); m.material.color.lerp(new THREE.Color(color), amt) } }); return g }
function plane(w, d, color, x, y, z) { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshLambertMaterial({ color })); m.rotation.x = -Math.PI / 2; m.position.set(x, y, z); m.receiveShadow = true; scene.add(m); return m }
// road, kerbs, sidewalks and lane markings so the street reads as a street
function street(x0, x1) {
  const L = x1 - x0, cx = (x0 + x1) / 2;
  plane(L, 14, 0x3d3b41, cx, 0, -3);
  plane(L, 5, 0x9c968e, cx, .12, -12.5);
  plane(L, 9, 0x9c968e, cx, .12, 8.5);
  for (const z of [-10, 4]) { const k = new THREE.Mesh(new THREE.BoxGeometry(L, .14, .3), new THREE.MeshLambertMaterial({ color: 0xbdb7ae })); k.position.set(cx, .07, z); k.receiveShadow = true; scene.add(k) }
  const dash = new THREE.MeshBasicMaterial({ color: 0xf2d24a }); for (let x = x0; x < x1; x += 4) { const d = new THREE.Mesh(new THREE.PlaneGeometry(2, .18), dash); d.rotation.x = -Math.PI / 2; d.position.set(x, .015, -4); scene.add(d) }
  plane(L + 400, 300, 0x6b6670, cx, -.05, -170);
}
// the UFO: a Kenney cargo craft, tinted and lit, hovering over the street
function ufo(x, y, z) {
  const g = prop('craft_cargoA', x, z, { w: 9, y }); tint(g, 0x7a6ad8, .35);
  const glow = new THREE.PointLight(0x7dff9a, 30, 22, 2); glow.position.set(x, y - .5, z); scene.add(glow);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(2.6, .12, 8, 40), new THREE.MeshBasicMaterial({ color: 0x7dff9a, fog: false })); ring.rotation.x = Math.PI / 2; ring.position.set(x, y - .2, z); scene.add(ring);
  return { g, glow, ring, x, y, z };
}
// ---------- the arena: one cover point for the test shootout ----------
const ARENA = {
  heroCover: 'detail-barrier-strong-type-a',
  slots: [
    { dx: 7, z: -3.2, car: 'taxi', ry: .2 },             // 0
    { dx: 12.5, z: -7.2, car: 'sedan', ry: -.15 },       // 1
    { dx: 16.5, z: -3.6, car: 'van', ry: .1 },           // 2
    { dx: 8.6, z: -11, c: 'detail-dumpster-closed' },    // 3  back sidewalk
    { dx: 13.5, z: -10, beam: 1 },                       // 4  beamed down from the UFO
    { dx: 20, z: -7, car: 'police', ry: -.4 },           // 5
    { dx: 12, z: -4.8, walk: 1 },                        // 6  robot walks in
  ],
  waves: [
    [[0, 'alien', 0, { tut: 'shoot' }], [1.2, 'alien', 1]],
    [[0, 'alien_tall', 2, { forceWarn: 1 }], [.7, 'alien', 3], [1.5, 'alien', 4]],
    [[0, 'robot', 6], [1.2, 'alien', 0], [2, 'alien_tall', 5], [2.8, 'glow', 4]],
  ],
};
function buildArena() {
  for (let i = scene.children.length - 1; i >= 0; i--) { const o = scene.children[i]; if (o !== camera) scene.remove(o) }
  setupLights(); street(-40, 80);
  const W = { points: [], props: [], cars: [], len: 40 };
  const B = ['building-a', 'building-b', 'building-c', 'building-d', 'building-e', 'building-f', 'building-g', 'building-h'];
  for (let x = -30; x < 75;) { const n = pick(B), g = prop(n, x, -17, { h: rnd(9, 15) }); g.position.x += g.userData.size.x / 2; x += g.userData.size.x + .2 }
  for (let x = -40; x < 90; x += rnd(9, 15)) prop(pick(['building-skyscraper-a', 'building-skyscraper-b', 'building-skyscraper-c', 'low-detail-building-wide-a', 'low-detail-building-e']), x, rnd(-45, -32), { h: rnd(22, 40), noShadow: true });
  for (let x = -20; x < 60; x += 9) prop('detail-light-single', x, -10.6, { h: 4.6, ry: Math.PI });
  for (let x = -16; x < 60; x += rnd(7, 13)) prop(pick(['tree-park-large', 'tree-small', 'detail-bench']), x + 3, -12.8, { h: rnd(1, 4) });
  prop('detail-light-traffic', 3.5, -10.2, { h: 4.2, ry: Math.PI });
  for (let x = -14; x < 50; x += rnd(6, 11)) prop('cone', x, rnd(5, 7), { h: .6, ry: rnd(0, 6) });
  prop('suv', -6, -7, { w: 4.6, ry: .5 }); prop('delivery', 26, -8, { w: 5.5, ry: -.3 });
  W.ufo = ufo(17, 8.2, -16);
  const cx = 0; const hc = prop(ARENA.heroCover, cx + 1.05, .1, { s: 1, ry: Math.PI / 2 }); hc.scale.set(1.6, COVER_H / .33, 3.0); hc.position.y = 0; const pt = { cx, slots: [], def: ARENA, cover: { o: hc, h: COVER_H } };
  ARENA.slots.forEach(sl => {
    const x = cx + sl.dx; let ch = 0, cover = null, car = null;
    if (sl.car) { const o = prop(sl.car, x - 1.6, sl.z, { w: 4.4, ry: Math.PI / 2 + sl.ry }); ch = Math.min(1.5, o.userData.size.y * .92); cover = o;
      car = { o, x: x - 1.6, z: sl.z, hp: 14, max: 14, alive: true, kind: sl.car }; W.cars.push(car) }
    else if (sl.c) { cover = prop(sl.c, x - 1.2, sl.z, { h: 1.45, ry: Math.PI / 2 }); ch = 1.35 }
    pt.slots.push({ x, z: sl.z, y: 0, ch, cover, beam: sl.beam, walk: sl.walk, car });
  });
  W.points.push(pt); WORLD = W; return W;
}
