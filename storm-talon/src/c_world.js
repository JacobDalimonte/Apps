// ================= scrolling world =================
// Track coordinate t grows as you fly; a point at track t is drawn at screen z = W.s - t (up the screen is -z).
const CW = 150, CL = 40, NX = 100, NZ = 28;
const BIOMES = {
  coast: { sky: 0x9cc8e8, water: [0x1b5f8c, 0x2fa3c9], sea: .44, cols: [[.44, 0xdcc890], [.47, 0xc9b27a], [.5, 0x6f9e48], [.62, 0x4f8a38], [.74, 0x3c6e2c], [.86, 0x6e6a5a], [1, 0x9a968a]], tree: .55, treeTint: null, rock: .08, fog: 0x9cc8e8 },
  desert: { sky: 0xe8c89a, water: [0x1d6a78, 0x3aa8a8], sea: .2, cols: [[.2, 0xc9a46a], [.36, 0xcf9e5e], [.55, 0xc48c50], [.68, 0xae6e3c], [.8, 0x8e5230], [1, 0x6e4028]], tree: .03, treeTint: 0x6a7a3a, rock: .45, fog: 0xe0c094 },
  arctic: { sky: 0xc8dcec, water: [0x0e2c48, 0x1f5578], sea: .46, cols: [[.46, 0xb8d0e0], [.5, 0xd6e4ee], [.64, 0xe6eef4], [.8, 0xc8d6e2], [.9, 0x8a9caf], [1, 0x6a7a8a]], tree: .25, treeTint: 0xd8e6ee, rock: .1, fog: 0xc8dcec },
};
const W = { s: 0, spd: 7, biome: 'coast', B: BIOMES.coast, seed: 1, chunks: [], next: 0, onChunk: null, t: 0 };
const _c = new THREE.Color(), _c2 = new THREE.Color();
function H01(x, t) { // 0..1 terrain field
  const B = W.biome, sd = W.seed * 13.7;
  if (B === 'desert') {
    const base = (fbm(x * .018 + sd, t * .018, 4) - .5) * 1.8 + .5;
    const can = M.abs(fbm(x * .01 - sd, t * .012 + 7, 3) - .5); // canyons follow noise ridges
    let h = base * .6 + .25; if (can < .05) h -= (.05 - can) * 7; // carve dry riverbeds
    const mesa = fbm(x * .03 + 40, t * .03 + sd, 3); if (mesa > .62) h += (mesa - .62) * 1.6;
    return clamp(h, 0, 1);
  }
  let h = fbm(x * .02 + sd, t * .02, 5); h = (h - .5) * 2.1 + .5;
  if (B === 'coast') h += .04;
  h += W.bias || 0;
  if (t > W.seaT) h -= M.min(.6, (t - W.seaT) * .006); // open sea for the battleship
  return clamp(h, 0, 1);
}
function hY(h) { const sea = W.B.sea; return h < sea ? -(sea - h) * 12 : (h - sea) * (W.biome === 'desert' ? 9 : 6) } // world height
const W_SEA = () => W.B.sea;
const groundY = (x, t) => M.max(0, hY(H01(x, t)));
const isWater = (x, t) => H01(x, t) < W.B.sea + .005;
const roadX = t => 26 * M.sin(t * .011 + W.seed) + 10 * M.sin(t * .027 + W.seed * 3);
function colAt(h) {
  const cs = W.B.cols; if (h < cs[0][0]) { const d = clamp((cs[0][0] - h) / .12, 0, 1); return _c.setHex(W.B.water[1]).lerp(_c2.setHex(W.B.water[0]), d) }
  for (let i = 1; i < cs.length; i++) if (h <= cs[i][0]) { const a = cs[i - 1], b = cs[i]; const k = (h - a[0]) / (b[0] - a[0]); return _c.setHex(a[1]).lerp(_c2.setHex(b[1]), k * k) }
  return _c.setHex(cs[cs.length - 1][1]);
}
const terrMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 0, envMapIntensity: .15 });
// a big chunk of terrain (reused: rebuilt in place when recycled)
function makeChunk() {
  const g = new THREE.PlaneGeometry(CW, CL, NX, NZ); g.rotateX(-PI / 2);
  g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 3), 3));
  const m = new THREE.Mesh(g, terrMat); m.matrixAutoUpdate = true; scene.add(m);
  const trees = new THREE.InstancedMesh(TREE.geo, TREE.mat, 70); trees.count = 0; trees.instanceMatrix.setUsage(THREE.DynamicDrawUsage); scene.add(trees);
  const rocks = new THREE.InstancedMesh(ROCK.geo, ROCK.mat, 30); rocks.count = 0; scene.add(rocks);
  return { m, g, trees, rocks, t0: 0 };
}
const _mx = new THREE.Matrix4(), _q = new THREE.Quaternion(), _sv = V3(), _pv = V3(), _up = V3(0, 1, 0);
function buildChunk(ch, t0) {
  ch.t0 = t0; const g = ch.g, P = g.attributes.position, C = g.attributes.color;
  const base = new THREE.PlaneGeometry(CW, CL, NX, NZ); base.rotateX(-PI / 2); const BP = base.attributes.position;
  for (let i = 0; i < P.count; i++) {
    const x = BP.getX(i), lz = BP.getZ(i), t = t0 + CL / 2 - lz; // lz=-CL/2 is the far edge
    let h = H01(x, t);
    const rx = roadX(t), rd = M.abs(x - rx);
    let y = hY(h);
    if (W.biome !== 'arctic' && rd < 2.2 && h > W.B.sea + .02) { y = M.max(.15, y * .3); }
    P.setXYZ(i, x, y, lz);
    const c = colAt(h);
    if (W.biome !== 'arctic' && rd < 2.2 && h > W.B.sea + .02) c.setHex(rd < .25 ? 0xb8a88a : 0x4b4b4b);
    else { const n = hash2(M.floor(x * 1.7), M.floor(t * 1.7)) * .08 - .04; c.offsetHSL(0, 0, n) }
    C.setXYZ(i, c.r, c.g, c.b);
  }
  base.dispose(); P.needsUpdate = true; C.needsUpdate = true; g.computeVertexNormals(); g.computeBoundingSphere();
  // trees and rocks
  const r = RNG((t0 * 7 + W.seed * 991) | 0); let nt = 0, nr = 0;
  for (let k = 0; k < 140 && nt < 70; k++) {
    const x = (r() - .5) * CW, lz = (r() - .5) * CL, t = t0 + CL / 2 - lz, h = H01(x, t);
    if (h < W.B.sea + .05 || h > .86 || M.abs(x - roadX(t)) < 3.5) continue;
    const dens = W.B.tree * (W.biome === 'coast' ? clamp((h - .52) * 5, 0, 1) : 1);
    if (r() > dens) continue;
    const s = .8 + r() * .7; _q.setFromAxisAngle(_up, r() * TAU);
    _mx.compose(_pv.set(x, hY(h) - .1, lz), _q, _sv.set(s, s, s)); ch.trees.setMatrixAt(nt, _mx);
    if (W.B.treeTint) ch.trees.setColorAt(nt, _c.setHex(W.B.treeTint).offsetHSL(0, 0, r() * .08 - .04)); else ch.trees.setColorAt(nt, _c.setHSL(.26 + r() * .06, .55, .16 + r() * .08))
    nt++;
  }
  for (let k = 0; k < 40 && nr < 30; k++) {
    const x = (r() - .5) * CW, lz = (r() - .5) * CL, t = t0 + CL / 2 - lz, h = H01(x, t);
    if (h < W.B.sea + .03 || r() > W.B.rock || M.abs(x - roadX(t)) < 3.5) continue;
    const s = .8 + r() * 1.6; _q.setFromAxisAngle(_up, r() * TAU);
    _mx.compose(_pv.set(x, hY(h) - .1, lz), _q, _sv.set(s, s * (.7 + r() * .6), s)); ch.rocks.setMatrixAt(nr, _mx);
    ch.rocks.setColorAt(nr, _c.setHex(W.biome === 'desert' ? 0x9a6a44 : W.biome === 'arctic' ? 0xa8b8c6 : 0x6e6c64)); nr++;
  }
  ch.trees.count = nt; ch.rocks.count = nr; ch.trees.instanceMatrix.needsUpdate = true; ch.rocks.instanceMatrix.needsUpdate = true;
  if (ch.trees.instanceColor) ch.trees.instanceColor.needsUpdate = true; if (ch.rocks.instanceColor) ch.rocks.instanceColor.needsUpdate = true;
  ch.trees.computeBoundingSphere(); ch.rocks.computeBoundingSphere();
  if (W.onChunk) W.onChunk(t0);
}
const TREE = {}, ROCK = {};
function prepProps() {
  // trees: a few clumped low-poly balls on a trunk (reads well from straight above)
  const parts = []; const r = RNG(77);
  for (let i = 0; i < 4; i++) { const g = new THREE.IcosahedronGeometry(.42 + r() * .22, 0); g.translate((r() - .5) * .55, .75 + r() * .35, (r() - .5) * .55); parts.push(g) }
  const trunk = new THREE.CylinderGeometry(.07, .1, .6, 5); trunk.translate(0, .3, 0); parts.push(trunk);
  for (const g of parts) { if (g.index) g.toNonIndexed(); }
  TREE.geo = mergeGeometries(parts.map(g => g.index ? g.toNonIndexed() : g)); TREE.geo.scale(1.5, 1.5, 1.5); TREE.geo.computeVertexNormals();
  TREE.mat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .9, flatShading: true });
  ROCK.geo = new THREE.DodecahedronGeometry(.8, 0); ROCK.geo.scale(1.4, .8, 1.2); ROCK.geo.translate(0, .3, 0);
  ROCK.mat = new THREE.MeshStandardMaterial({ roughness: .95, flatShading: true });
}
// water: one big sheet that stays under the camera, waves scroll with the world
const waterMat = new THREE.ShaderMaterial({
  transparent: true, depthWrite: false,
  uniforms: { uT: { value: 0 }, uS: { value: 0 }, uDeep: { value: new THREE.Color() }, uShal: { value: new THREE.Color() } },
  vertexShader: `varying vec2 vW; void main(){ vec4 w = modelMatrix*vec4(position,1.); vW = w.xz; gl_Position = projectionMatrix*viewMatrix*w; }`,
  fragmentShader: `uniform float uT; uniform float uS; uniform vec3 uDeep; uniform vec3 uShal; varying vec2 vW;
  float h(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7)))*43758.5453); }
  float n(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x), mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x), f.y); }
  void main(){ vec2 p = vec2(vW.x, vW.y - uS);
    float w = n(p*.35 + vec2(uT*.2, uT*.1)) * .6 + n(p*.9 - vec2(uT*.15, -uT*.25)) * .4;
    float glint = smoothstep(.8, .95, w);
    vec3 c = mix(uDeep, uShal, w*.6) + glint*.18;
    gl_FragColor = vec4(c, .66 + glint*.15);
    #include <colorspace_fragment>
  }`
});
const water = new THREE.Mesh(new THREE.PlaneGeometry(CW, 240).rotateX(-PI / 2), waterMat); water.position.y = .04; water.renderOrder = 1; scene.add(water);
// clouds high above the fight
const CLOUDS = [];
function cloudTex() {
  const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d');
  for (let i = 0; i < 26; i++) { const px = 128 + rnd(-70, 70), py = 128 + rnd(-40, 40), r = rnd(30, 70); const g = x.createRadialGradient(px, py, 0, px, py, r); g.addColorStop(0, 'rgba(255,255,255,.55)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.beginPath(); x.arc(px, py, r, 0, TAU); x.fill() }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
function initClouds() {
  const tex = cloudTex();
  for (let i = 0; i < 6; i++) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-PI / 2), new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, opacity: .5, fog: false }));
    m.renderOrder = 50; m.position.set(rnd(-50, 50), AIR + 14 + rnd(0, 8), rnd(-90, 90)); const s = rnd(26, 48); m.scale.set(s, 1, s * rnd(.5, .8)); m.userData.v = rnd(.4, 1.1); scene.add(m); CLOUDS.push(m);
  }
}
function setBiome(b, seed) {
  W.biome = b; W.B = BIOMES[b]; W.seed = seed || 1;
  scene.background = new THREE.Color(W.B.sky); scene.fog = new THREE.Fog(W.B.fog, 400, 700);
  waterMat.uniforms.uDeep.value.setHex(W.B.water[0]); waterMat.uniforms.uShal.value.setHex(W.B.water[1]);
  hemi.groundColor.setHex(b === 'arctic' ? 0x9fb4c8 : b === 'desert' ? 0x8a6a44 : 0x4a5a3a);
}
function resetWorld(b, seed, s = 0) {
  setBiome(b, seed); W.s = s; W.t = 0;
  if (!W.chunks.length) for (let i = 0; i < 5; i++) W.chunks.push(makeChunk());
  W.next = M.floor((s - 60) / CL) * CL;
  for (const ch of W.chunks) { buildChunk(ch, W.next); W.next += CL }
  placeChunks();
}
function placeChunks() { for (const ch of W.chunks) { const z = W.s - (ch.t0 + CL / 2); ch.m.position.z = z; ch.trees.position.z = z; ch.rocks.position.z = z } }
let chunkQ = 0;
function updateWorld(dt) {
  W.s += W.spd * dt; W.t += dt;
  // recycle the chunk that slid off the bottom (at most one rebuild per frame)
  const bottom = W.s - FIELD.vh * .5 - 70;
  for (const ch of W.chunks) if (ch.t0 + CL < bottom && chunkQ <= 0) { buildChunk(ch, W.next); W.next += CL; chunkQ = 2; break }
  chunkQ--;
  placeChunks();
  waterMat.uniforms.uT.value = W.t; waterMat.uniforms.uS.value = W.s;
  for (const c of CLOUDS) { c.position.z += (W.spd * 1.7 + c.userData.v * 3) * dt; if (c.position.z > FIELD.vh * .5 + 40) { c.position.z = -FIELD.vh * .5 - 40 - rnd(0, 30); c.position.x = rnd(-50, 50) } }
}
