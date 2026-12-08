
// ================= star systems =================
// positions in metres; the plane of each system is roughly y = 0
const SYS = {
  haven: {
    name: 'Haven', desc: 'Coalition home system. Busy lanes, a blue world and the Kessler asteroid belt.', gal: [0, 0], col: [0x1b6fa8, 0x2ad1c0], neb: [[.06, .25, .45], [.1, .55, .55], [.5, .25, .6]], sun: [0xfff1d8, V3(-.6, .25, -.75)], amb: 0x335577,
    planet: { pos: V3(-9000, -1800, 16000), r: 5200, col: [[.12, .32, .62], [.25, .55, .75], [.9, .95, 1]], atm: 0x5ab8ff, ring: false },
    stations: [{ id: 'haven_st', name: 'Haven Station', pos: V3(0, 0, 0), kind: 'coalition' }],
    lanes: [{ a: V3(900, 0, 1400), b: V3(9500, 0, 13500), name: 'Haven–Kessler Lane' }, { a: V3(-1300, 0, 700), b: V3(-14000, 200, 6500), name: 'Haven–West Gate Lane' }],
    gates: [{ to: 'cinder', pos: V3(15500, 0, 15500), name: 'Cinder Jump Gate' }, { to: 'veil', pos: V3(-15800, 200, 7400), name: 'Veil Jump Gate' }, { to: 'tarsis', pos: V3(-9000, -200, -14000), name: 'Tarsis Jump Gate' }, { to: 'aurora', pos: V3(6000, 300, -16000), name: 'Aurora Jump Gate' }],
    fields: [{ pos: V3(10500, 0, 9500), r: 2600, n: 150, name: 'Kessler Belt', pirates: true }],
    hostile: .3,
  },
  cinder: {
    name: 'Cinder', desc: 'Lawless red giant system. Freeport traders, thick asteroid fields and pirate wolf packs.', gal: [1, -.55], col: [0xc8501e, 0xffa040], neb: [[.45, .12, .04], [.85, .4, .1], [.3, .05, .15]], sun: [0xffb070, V3(.5, .2, -.85)], amb: 0x664433,
    planet: { pos: V3(14000, 2500, -15000), r: 6500, col: [[.55, .25, .1], [.85, .55, .3], [.35, .12, .06]], atm: 0xff8a40, ring: true },
    stations: [{ id: 'freeport', name: 'Freeport Cinder', pos: V3(2500, 0, -2500), kind: 'free' }],
    lanes: [{ a: V3(1800, 0, -1000), b: V3(-9800, 0, 9600), name: 'Cinder Run' }],
    gates: [{ to: 'haven', pos: V3(-11000, 0, 11000), name: 'Haven Jump Gate' }, { to: 'front', pos: V3(13500, -300, 6000), name: 'Frontline Jump Gate' }, { to: 'hollow', pos: V3(9000, 200, -13000), name: 'Black Hollow Jump Gate' }],
    fields: [{ pos: V3(6500, 0, 2500), r: 3200, n: 200, name: 'Ember Field', pirates: true }, { pos: V3(-3500, 0, -6500), r: 2200, n: 110, name: 'Slag Drift', pirates: true }],
    bases: [{ id: 'ember_out', name: 'Ember Outpost', pos: V3(9800, 300, 4200), big: false }],
    hostile: .8,
  },
  front: {
    name: 'Frontline', desc: 'Warzone. The Coalition cruiser Resolute holds the line against the Dominion warship Tyrant.', gal: [2, .1], col: [0x6a1a5a, 0xff3a5a], neb: [[.3, .05, .2], [.7, .15, .3], [.12, .1, .35]], sun: [0xffd0e0, V3(-.3, .4, .85)], amb: 0x553355,
    planet: { pos: V3(-6000, -3500, -18000), r: 7000, col: [[.3, .12, .3], [.55, .3, .5], [.15, .05, .2]], atm: 0xd060ff, ring: false },
    stations: [],
    lanes: [],
    gates: [{ to: 'cinder', pos: V3(-9000, 0, 9000), name: 'Cinder Jump Gate' }, { to: 'veil', pos: V3(9000, 300, 10500), name: 'Veil Jump Gate' }],
    fields: [{ pos: V3(-3000, 0, -1500), r: 1400, n: 70, name: 'Debris Field' }],
    battle: true, hostile: 0,
  },
  veil: {
    name: 'Veil', desc: 'A quiet nebula system with a research observatory. Pirates hide in the gas.', gal: [1, .75], col: [0x5a2aa0, 0x40e0b0], neb: [[.2, .08, .4], [.1, .5, .45], [.45, .2, .6]], sun: [0xe0d8ff, V3(.2, .5, .8)], amb: 0x443366,
    planet: { pos: V3(12000, -2500, 9000), r: 4200, col: [[.35, .5, .45], [.6, .8, .7], [.2, .3, .35]], atm: 0x80ffd0, ring: true },
    stations: [{ id: 'veil_obs', name: 'Veil Observatory', pos: V3(-1500, 300, -1000), kind: 'research' }],
    lanes: [{ a: V3(-500, 300, -2000), b: V3(9000, 0, -12500), name: 'Observatory Lane' }],
    gates: [{ to: 'haven', pos: V3(10500, 0, -14000), name: 'Haven Jump Gate' }, { to: 'front', pos: V3(-13000, -200, 4500), name: 'Frontline Jump Gate' }, { to: 'aurora', pos: V3(-4000, 400, 14500), name: 'Aurora Jump Gate' }, { to: 'drift', pos: V3(-9300, -150, 3900), name: 'Unstable Jump Hole', hole: true }],
    fields: [{ pos: V3(-7500, -200, 2500), r: 2400, n: 120, name: 'Shroud Rocks', pirates: true }],
    hostile: .45,
  },
  tarsis: {
    name: 'Tarsis', desc: 'Mining frontier. The Tarsis Refinery buys ore by the tonne; the belts are rich and the claim-jumpers are bold.', gal: [-1, -.5], col: [0x7a5a2a, 0xe0b050], neb: [[.3, .22, .08], [.7, .5, .2], [.15, .12, .1]], sun: [0xffe0a0, V3(.7, .3, .6)], amb: 0x554422,
    planet: { pos: V3(-15000, -2000, -9000), r: 6000, col: [[.45, .35, .25], [.7, .55, .35], [.3, .25, .2]], atm: 0xffc070, ring: true },
    stations: [{ id: 'tarsis_ref', name: 'Tarsis Refinery', pos: V3(0, 0, 0), kind: 'mining' }],
    lanes: [{ a: V3(1200, 0, 900), b: V3(11500, 0, 9000), name: 'Tarsis Haul Lane' }],
    gates: [{ to: 'haven', pos: V3(13000, 0, 10000), name: 'Haven Jump Gate' }, { to: 'hollow', pos: V3(-11000, 300, 9500), name: 'Smuggler\'s Jump Hole', hole: true }],
    fields: [{ pos: V3(-6000, 0, -3500), r: 3400, n: 230, name: 'Mother Lode', pirates: true }, { pos: V3(5500, -200, -7000), r: 2400, n: 140, name: 'Glitter Belt' }],
    bases: [{ id: 'slagpit', name: 'Slagpit Outpost', pos: V3(-9800, 200, -7600), big: false }],
    hostile: .55,
  },
  aurora: {
    name: 'Aurora', desc: 'The richest trade hub in the sector. Luxury buyers, data brokers and heavy patrols.', gal: [0, 1.15], col: [0x2a7a6a, 0x80ffb0], neb: [[.05, .3, .25], [.3, .9, .6], [.2, .2, .5]], sun: [0xd8fff0, V3(-.4, .5, -.7)], amb: 0x336655,
    planet: { pos: V3(10000, 3000, 15000), r: 5600, col: [[.2, .5, .45], [.5, .85, .7], [.9, 1, .95]], atm: 0x90ffd0, ring: false },
    stations: [{ id: 'aurora_ex', name: 'Aurora Exchange', pos: V3(0, 0, 0), kind: 'trade' }],
    lanes: [{ a: V3(1000, 0, -1000), b: V3(11000, 0, -9000), name: 'Exchange Lane' }, { a: V3(-1000, 0, 1000), b: V3(-10500, 0, 8500), name: 'Veil Run' }],
    gates: [{ to: 'haven', pos: V3(12500, 0, -10500), name: 'Haven Jump Gate' }, { to: 'veil', pos: V3(-12000, 0, 10000), name: 'Veil Jump Gate' }],
    fields: [{ pos: V3(-5000, -300, -6000), r: 1800, n: 90, name: 'Jeweller\'s Ring' }],
    hostile: .15,
  },
  hollow: {
    name: 'Black Hollow', desc: 'Pirate stronghold. Their fortress guards everything they have stolen. Bring friends. Or torpedoes.', gal: [2, -1.05], col: [0x5a1010, 0xff4020], neb: [[.25, .03, .03], [.6, .1, .06], [.1, .02, .08]], sun: [0xff9070, V3(.2, -.3, .9)], amb: 0x442222,
    planet: { pos: V3(-8000, -4000, 17000), r: 7500, col: [[.2, .06, .05], [.45, .12, .08], [.1, .03, .03]], atm: 0xff3020, ring: true },
    stations: [],
    lanes: [],
    gates: [{ to: 'cinder', pos: V3(-12000, 0, -9000), name: 'Cinder Jump Gate' }, { to: 'tarsis', pos: V3(-13500, 0, 6000), name: 'Smuggler\'s Jump Hole', hole: true }, { to: 'drift', pos: V3(12000, -400, 9000), name: 'Unstable Jump Hole', hole: true }],
    fields: [{ pos: V3(3500, 0, 2500), r: 3000, n: 170, name: 'Hollow Rocks', pirates: true }],
    bases: [{ id: 'hollow_fort', name: 'Black Hollow Fortress', pos: V3(6500, 400, -3000), big: true }],
    hostile: 1,
  },
  drift: {
    name: 'The Drift', desc: 'A graveyard of the old war, found only through jump holes. Wrecks everywhere, and Dominion ghosts still patrol it.', gal: [3, .45], hidden: true, col: [0x2a2a4a, 0x9aa0ff], neb: [[.06, .06, .14], [.3, .3, .6], [.15, .08, .2]], sun: [0xc8ccff, V3(-.5, .6, .3)], amb: 0x333355,
    planet: { pos: V3(14000, -3000, -12000), r: 5000, col: [[.15, .15, .25], [.35, .35, .55], [.08, .08, .12]], atm: 0x8080ff, ring: false },
    stations: [],
    lanes: [],
    gates: [{ to: 'veil', pos: V3(-11000, 0, 7000), name: 'Unstable Jump Hole', hole: true }, { to: 'hollow', pos: V3(-12500, 300, -6000), name: 'Unstable Jump Hole', hole: true }],
    fields: [{ pos: V3(0, 0, 0), r: 4200, n: 170, name: 'Warship Graveyard', pirates: true }],
    wrecks: 9, ghosts: true,
    hostile: .7,
  },
};
for (const k in SYS) { SYS[k].id = k; for (const g of SYS[k].gates) g.from = k }
// where a jump lands you: in front of the matching gate in the next system
function gateTo(fromSys, toSys) { return SYS[toSys].gates.find(g => g.to === fromSys) }

// ================= sky: nebula cube rendered once per system =================
const skyMat = new THREE.ShaderMaterial({
  side: THREE.BackSide, depthWrite: false,
  uniforms: { c1: { value: new THREE.Color() }, c2: { value: new THREE.Color() }, c3: { value: new THREE.Color() }, sunDir: { value: V3() }, sunCol: { value: new THREE.Color() }, seed: { value: 0 } },
  vertexShader: `varying vec3 vD;void main(){vD=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader: `varying vec3 vD;uniform vec3 c1,c2,c3,sunCol,sunDir;uniform float seed;
  float h(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
  float n(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h(i),h(i+vec3(1,0,0)),f.x),mix(h(i+vec3(0,1,0)),h(i+vec3(1,1,0)),f.x),f.y),mix(mix(h(i+vec3(0,0,1)),h(i+vec3(1,0,1)),f.x),mix(h(i+vec3(0,1,1)),h(i+vec3(1,1,1)),f.x),f.y),f.z);}
  float fbm(vec3 p){float a=.5,s=0.;for(int i=0;i<6;i++){s+=a*n(p);p=p*2.03+vec3(1.7,9.2,3.1);a*=.5;}return s;}
  void main(){vec3 d=normalize(vD);vec3 p=d*2.2+seed;
    float q=fbm(p+fbm(p*1.3)*1.6);float r=fbm(p*2.1+vec3(q*2.));
    float band=exp(-pow(d.y*2.2+ (q-.5)*1.4,2.));
    float neb=smoothstep(.35,.95,q)*(.35+band*.9);
    vec3 col=mix(c1,c2,smoothstep(.3,.8,r))*neb*1.75;
    col+=c3*smoothstep(.55,.9,fbm(p*3.3+5.))*.6*band;col+=mix(c1,c2,.5)*.045;
    float dark=smoothstep(.5,.75,fbm(p*4.+11.));col*=1.-dark*.55;
    // stars: three layers
    vec3 sp=d*420.;float st=h(floor(sp));float sb=step(.9965,st)*pow(fract(st*91.7),3.)*2.8;
    vec3 sp2=d*900.;float st2=h(floor(sp2)+3.);sb+=step(.9975,st2)*.9;
    vec3 sp3=d*160.;float st3=h(floor(sp3)+7.);vec3 f3=fract(sp3)-.5;sb+=step(.9993,st3)*smoothstep(.5,.0,length(f3))*6.;
    col+=vec3(sb)*mix(vec3(.8,.9,1.),vec3(1.,.85,.7),fract(st*13.));
    float sd=max(dot(d,normalize(sunDir)),0.);col+=sunCol*(pow(sd,1400.)*8.+pow(sd,260.)*.25+pow(sd,40.)*.015);
    gl_FragColor=vec4(col,1.);}`,
});
const skyBox = new THREE.Mesh(new THREE.SphereGeometry(10, 48, 24), skyMat);
const skyScene = new THREE.Scene(); skyScene.add(skyBox);
const SKY_RES = WEAK ? 512 : 1024;
const skyRT = new THREE.WebGLCubeRenderTarget(SKY_RES, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter });
const skyCam = new THREE.CubeCamera(1, 100, skyRT); skyScene.add(skyCam);
const pmrem = new THREE.PMREMGenerator(renderer);
let envRT = null;
function buildSky(sys, seed) {
  const u = skyMat.uniforms; u.c1.value.setRGB(...sys.neb[0]); u.c2.value.setRGB(...sys.neb[1]); u.c3.value.setRGB(...sys.neb[2]);
  u.sunDir.value.copy(sys.sun[1]).normalize(); u.sunCol.value.set(sys.sun[0]); u.seed.value = seed;
  skyCam.update(renderer, skyScene);
  scene.background = skyRT.texture;
  if (envRT) envRT.dispose(); envRT = pmrem.fromCubemap(skyRT.texture); scene.environment = envRT.texture; scene.environmentIntensity = 1.2;
}

// ================= reusable materials =================
let MAT = {};
function makeMats() {
  const pc = TEX.plates_c, pn = TEX.plates_n, pr = TEX.plates_r;
  MAT.hull = new THREE.MeshStandardMaterial({ map: pc, normalMap: pn, roughnessMap: pr, metalness: .75, roughness: .55, color: 0xb8c4d0 });
  MAT.hullDark = new THREE.MeshStandardMaterial({ map: TEX.metal_c, normalMap: TEX.metal_n, metalness: .85, roughness: .45, color: 0x4a5566 });
  MAT.glowC = new THREE.MeshBasicMaterial({ color: new THREE.Color(0x47d7ff).multiplyScalar(2.2), toneMapped: false });
  MAT.glowA = new THREE.MeshBasicMaterial({ color: new THREE.Color(0xffbf3c).multiplyScalar(2.2), toneMapped: false });
  MAT.glowR = new THREE.MeshBasicMaterial({ color: new THREE.Color(0xff4a3a).multiplyScalar(2.4), toneMapped: false });
  MAT.win = new THREE.MeshStandardMaterial({ color: 0x223344, emissive: 0xffd9a0, emissiveIntensity: 1.6, emissiveMap: winTex(), metalness: .5, roughness: .6 });
}
function winTex() { // lit windows strip
  const c = document.createElement('canvas'); c.width = 256; c.height = 64; const x = c.getContext('2d'); x.fillStyle = '#000'; x.fillRect(0, 0, 256, 64);
  for (let i = 0; i < 260; i++) { if (M.random() < .55) { x.fillStyle = M.random() < .15 ? '#7fd8ff' : '#ffd9a0'; x.fillRect((i % 32) * 8 + 2, M.floor(i / 32) * 8 + 2, 4, 3) } }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; return t;
}

// ================= world objects for the current system =================
const WORLD = new THREE.Group(); scene.add(WORLD);
let SUN = null, HEMI = null, FILL = null, CUR = null; // CUR = runtime data for current system
const OBST = []; // collision spheres {pos,r,obj}

function buildStation(st) {
  const g = new THREE.Group(); g.position.copy(st.pos);
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(70, 70, 260, 24, 1), MAT.hull); hub.material.map.repeat && 0; g.add(hub);
  const cap1 = new THREE.Mesh(new THREE.SphereGeometry(70, 24, 12, 0, TAU, 0, M.PI / 2), MAT.hullDark); cap1.position.y = 130; g.add(cap1);
  const cap2 = cap1.clone(); cap2.rotation.x = M.PI; cap2.position.y = -130; g.add(cap2);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(300, 26, 12, 64), MAT.hull); ring.rotation.x = M.PI / 2; g.add(ring);
  const wins = new THREE.Mesh(new THREE.TorusGeometry(300, 26.6, 6, 64, TAU), MAT.win); wins.rotation.x = M.PI / 2; wins.scale.set(1, 1, .25); g.add(wins);
  for (let i = 0; i < 4; i++) { const s = new THREE.Mesh(new THREE.BoxGeometry(230, 14, 22), MAT.hullDark); s.rotation.y = i * M.PI / 2; s.position.set(M.cos(i * M.PI / 2) * 180, 0, -M.sin(i * M.PI / 2) * 180); g.add(s) }
  // antenna mast and lights
  const mast = new THREE.Mesh(new THREE.CylinderGeometry(4, 6, 160, 8), MAT.hullDark); mast.position.y = 240; g.add(mast);
  const bl = new THREE.Mesh(new THREE.SphereGeometry(6, 8, 6), MAT.glowR); bl.position.y = 322; g.add(bl);
  // docking port: an open tunnel raised above the ring on the +Z side, lit like a runway
  const PY = 80, bay = new THREE.Group(); bay.position.set(0, PY, 0);
  const TL = 130, T0 = 50, OW = 60, OH = 28, WT = 8;
  for (const [w, h, x, y] of [[OW + WT * 2, WT, 0, OH / 2 + WT / 2], [OW + WT * 2, WT, 0, -OH / 2 - WT / 2], [WT, OH, -OW / 2 - WT / 2, 0], [WT, OH, OW / 2 + WT / 2, 0]]) { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, TL), MAT.hullDark); m.position.set(x, y, T0 + TL / 2); bay.add(m) }
  // the mouth: a lit frame, amber chevrons and a warm glow at the far end
  const mz = T0 + TL;
  const frameM = new THREE.MeshBasicMaterial({ color: new THREE.Color(0x47d7ff).multiplyScalar(1.2), toneMapped: false });
  for (const [w, h, x, y] of [[OW, .8, 0, OH / 2], [OW, .8, 0, -OH / 2], [.8, OH, -OW / 2, 0], [.8, OH, OW / 2, 0]]) { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, .8), frameM); m.position.set(x, y, mz + .5); bay.add(m) }
  const endGlow = new THREE.Mesh(new THREE.PlaneGeometry(OW, OH), MAT.glowA); endGlow.position.z = T0 + 2; bay.add(endGlow);
  const chase = [];
  for (let z = T0 + 10; z < mz; z += 12) for (const sx of [-1, 1]) { const l = new THREE.Mesh(new THREE.BoxGeometry(.8, 3, 5), MAT.glowA.clone()); l.position.set(sx * (OW / 2 - .6), -OH / 2 + 3, z); bay.add(l); chase.push(l) }
  // runway beacons leading out from the mouth
  const runway = [];
  for (let i = 0; i < 8; i++) for (const sx of [-1, 1]) { const b = new THREE.Mesh(new THREE.SphereGeometry(2.2, 8, 6), MAT.glowC.clone()); b.position.set(sx * (OW / 2 + 10), -OH / 2, mz + 30 + i * 52); bay.add(b); runway.push({ m: b, i }) }
  // tractor beam (shown while docking)
  // soft light shaft: bright down the middle, fading to nothing at its edges and ends, with bands drifting inward
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(6, 16, 1, 32, 1, true), new THREE.ShaderMaterial({
    uniforms: { uT: { value: 0 }, uA: { value: .5 }, uC: { value: new THREE.Color(0x5fd8ff) } },
    vertexShader: `varying vec2 vUv; varying float vF; void main(){ vUv = uv; vec4 wp = modelMatrix * vec4(position,1.); vec3 n = normalize(mat3(modelMatrix) * normal); vec3 v = normalize(cameraPosition - wp.xyz); vF = abs(dot(n, v)); gl_Position = projectionMatrix * viewMatrix * wp; }`,
    fragmentShader: `uniform float uT, uA; uniform vec3 uC; varying vec2 vUv; varying float vF;
      void main(){ float core = pow(vF, 2.2); float ends = smoothstep(0., .12, vUv.y) * smoothstep(1., .8, vUv.y);
        float bands = .65 + .35 * sin(vUv.y * 60. + uT * 9.); float a = core * ends * bands * uA; gl_FragColor = vec4(uC * a * 1.6, a); }`,
    transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false }));
  beam.rotation.x = M.PI / 2; beam.visible = false; beam.frustumCulled = false; g.add(beam);
  // a strut ties the tunnel to the ring below
  const strut = new THREE.Mesh(new THREE.BoxGeometry(14, PY - 20, 14), MAT.hullDark); strut.position.set(0, PY / 2 - 5, mz - 20); g.add(strut);
  g.add(bay);
  WORLD.add(g);
  OBST.push({ pos: st.pos.clone(), r: 150, obj: g }, { pos: st.pos.clone(), r: 330, obj: g, ring: true }, { pos: st.pos.clone().add(V3(-40, 80, 115)), r: 26, obj: g }, { pos: st.pos.clone().add(V3(40, 80, 115)), r: 26, obj: g });
  // turrets on the ring defend the station
  const tur = [];
  if (MODELS.turret_Laser_Doble) for (let i = 0; i < 4; i++) {
    const a = i * M.PI / 2 + M.PI / 4, t = MODELS.turret_Laser_Doble.clone(); t.scale.setScalar(9); t.position.set(M.cos(a) * 300, 26, M.sin(a) * 300); g.add(t);
    tur.push({ obj: t, wpos: V3(), cd: rnd(0, 1), hp: 1e9, team: 0, range: 1500, dmg: 9, col: 0 });
  }
  const dock = st.pos.clone().add(V3(0, 80, 470));
  return { st, g, dock, bayPos: st.pos.clone().add(V3(0, 80, 95)), mouth: st.pos.clone().add(V3(0, 80, 180)), axisY: st.pos.y + 80, chase, runway, beam, tur, rot: rnd(0, TAU) };
}

const holeFound = gt => !!(SAVE.found && SAVE.found[gt.from + '>' + gt.to]);
function buildGate(gt) {
  const g = new THREE.Group(); g.position.copy(gt.pos);
  g.lookAt(_v1.set(0, gt.pos.y, 0)); // gate faces the system centre
  if (gt.hole) { // a jump hole: no ring, just a slow purple whirlpool in space
    const disc = new THREE.Mesh(new THREE.CircleGeometry(120, 64), new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, toneMapped: false,
      uniforms: { t: { value: 0 }, col: { value: new THREE.Color(0xb06cff) } },
      vertexShader: `varying vec2 vU;void main(){vU=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `varying vec2 vU;uniform float t;uniform vec3 col;void main(){float r=length(vU),a=atan(vU.y,vU.x);float s=sin(a*3.+r*18.-t*2.)*.5+.5;float v=smoothstep(1.,.05,r)*(.15+.85*s*s)*(1.-smoothstep(.0,.15,r)*.3);gl_FragColor=vec4(col*v*1.4+vec3(.6,.8,1.)*smoothstep(.25,0.,r),v);}`
    })); g.add(disc);
    WORLD.add(g);
    const n = V3(0, 0, 1).applyQuaternion(g.quaternion);
    return { gt, g, disc, n, exit: gt.pos.clone().addScaledVector(n, 500) };
  }
  const ring = new THREE.Mesh(new THREE.TorusGeometry(150, 16, 14, 48), MAT.hull); g.add(ring);
  const inner = new THREE.Mesh(new THREE.TorusGeometry(132, 3, 8, 64), MAT.glowA); g.add(inner);
  for (let i = 0; i < 4; i++) { const p = new THREE.Mesh(new THREE.BoxGeometry(40, 70, 60), MAT.hullDark); const a = i * M.PI / 2 + M.PI / 4; p.position.set(M.cos(a) * 165, M.sin(a) * 165, 0); p.rotation.z = a; g.add(p); const l = new THREE.Mesh(new THREE.SphereGeometry(7, 8, 6), MAT.glowA); l.position.set(M.cos(a) * 200, M.sin(a) * 200, 0); g.add(l) }
  const disc = new THREE.Mesh(new THREE.CircleGeometry(132, 64), new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, toneMapped: false,
    uniforms: { t: { value: 0 }, col: { value: new THREE.Color(0xffa83c) } },
    vertexShader: `varying vec2 vU;void main(){vU=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `varying vec2 vU;uniform float t;uniform vec3 col;void main(){float r=length(vU),a=atan(vU.y,vU.x);float s=sin(a*6.+r*14.-t*3.)*.5+.5;float v=smoothstep(1.,.2,r)*(.25+.75*s)*(.5+.5*sin(t*1.7));gl_FragColor=vec4(col*v*1.6+vec3(.6,.8,1.)*smoothstep(.25,0.,r)*.9,v);}`,
  })); g.add(disc);
  WORLD.add(g);
  const n = V3(0, 0, 1).applyQuaternion(g.quaternion);
  OBST.push({ pos: gt.pos.clone(), r: 60, obj: g, gate: true });
  return { gt, g, disc, n, exit: gt.pos.clone().addScaledVector(n, 500) };
}

function buildLane(ln) {
  const len = ln.a.distanceTo(ln.b), n = M.max(2, M.round(len / 1300)), rings = [];
  const dir = _v1.copy(ln.b).sub(ln.a).normalize().clone();
  const geo = new THREE.TorusGeometry(48, 4, 8, 32), inG = new THREE.TorusGeometry(40, 1.4, 6, 40);
  const im = new THREE.InstancedMesh(geo, MAT.hullDark, n + 1), ig = new THREE.InstancedMesh(inG, MAT.glowC, n + 1);
  const q = new THREE.Quaternion().setFromUnitVectors(V3(0, 0, 1), dir);
  for (let i = 0; i <= n; i++) {
    const p = ln.a.clone().lerp(ln.b, i / n); rings.push(p);
    _m1.compose(p, q, V3(1, 1, 1)); im.setMatrixAt(i, _m1); ig.setMatrixAt(i, _m1);
  }
  WORLD.add(im, ig);
  // faint guide line
  const lg = new THREE.BufferGeometry().setFromPoints([ln.a, ln.b]);
  const line = new THREE.Line(lg, new THREE.LineBasicMaterial({ color: 0x47d7ff, transparent: true, opacity: .14 })); WORLD.add(line);
  return { ln, rings, dir, len, q };
}

// procedural rocks: displaced icospheres with a painted rock texture
let ROCK_GEOS = null, ROCK_MAT = null;
function rockAssets() {
  if (ROCK_GEOS) return;
  ROCK_GEOS = [];
  for (let k = 0; k < 4; k++) {
    const g = new THREE.IcosahedronGeometry(1, k < 2 ? 2 : 3), p = g.attributes.position, s = rnd(0, 100);
    for (let i = 0; i < p.count; i++) {
      _v1.fromBufferAttribute(p, i); const d = _v1.clone().normalize();
      const nn = M.sin(d.x * 3.1 + s) * M.sin(d.y * 2.7 + s * 1.3) * M.sin(d.z * 3.3 + s * .7) * .35 + M.sin(d.x * 9 + d.y * 7 + s) * .07 + M.sin(d.z * 13 - d.x * 11) * .04;
      _v1.multiplyScalar(1 + nn); _v1.y *= .8 + k * .05; _v1.x *= 1.1; p.setXYZ(i, _v1.x, _v1.y, _v1.z);
    }
    g.computeVertexNormals(); ROCK_GEOS.push(g);
  }
  const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'); x.fillStyle = '#6b6158'; x.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 2600; i++) { const v = M.random(); x.fillStyle = `rgba(${v < .5 ? '40,34,30' : '150,140,128'},${rnd(.05, .25)})`; const r = rnd(1, 9); x.beginPath(); x.arc(rnd(0, 256), rnd(0, 256), r, 0, TAU); x.fill() }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace;
  ROCK_MAT = new THREE.MeshStandardMaterial({ map: t, roughness: .95, metalness: .05, color: 0xc8b8a8, normalMap: TEX.metal_n, normalScale: new THREE.Vector2(.6, .6) });
}
function buildField(f, tint) {
  rockAssets();
  const per = M.ceil(f.n / 4), rocks = [];
  for (let k = 0; k < 4; k++) {
    const im = new THREE.InstancedMesh(ROCK_GEOS[k], ROCK_MAT, per); im.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    for (let i = 0; i < per; i++) {
      const a = rnd(0, TAU), r = M.sqrt(M.random()) * f.r, big = M.random() < .08;
      const p = V3(f.pos.x + M.cos(a) * r, f.pos.y + rnd(-1, 1) * f.r * .18, f.pos.z + M.sin(a) * r);
      const s = big ? rnd(90, 180) : rnd(10, 55);
      const rk = { im, i, p, s, q: new THREE.Quaternion().setFromEuler(new THREE.Euler(rnd(0, TAU), rnd(0, TAU), rnd(0, TAU))), spin: new THREE.Quaternion().setFromEuler(new THREE.Euler(rnd(-.15, .15), rnd(-.15, .15), rnd(-.15, .15))) };
      _m1.compose(p, rk.q, V3(s, s * .9, s)); im.setMatrixAt(i, _m1); rocks.push(rk);
      OBST.push({ pos: p, r: s * .95, rock: rk });
    }
    im.computeBoundingSphere(); WORLD.add(im);
  }
  const F = { f, rocks }; markRich(F); markVolatile(F);
  for (const o of OBST) if (o.rock && o.rock.vol) o.r = o.rock.s * .95;
  for (const rk of rocks) { rk.pos = rk.p; rk.r = rk.s; rk.alive = true; rk.isRock = true; rk.name = rk.vol ? 'Volatile Asteroid' : rk.rich ? 'Ore-Rich Asteroid' : 'Asteroid' }
  return F;
}

function planetTex(cols, seed) {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 512; const x = c.getContext('2d');
  const g = x.createLinearGradient(0, 0, 0, 512); g.addColorStop(0, `rgb(${cols[2].map(v => v * 255 | 0)})`); g.addColorStop(.5, `rgb(${cols[0].map(v => v * 255 | 0)})`); g.addColorStop(1, `rgb(${cols[2].map(v => v * 255 | 0)})`); x.fillStyle = g; x.fillRect(0, 0, 1024, 512);
  for (let i = 0; i < 140; i++) { const y = rnd(0, 512), h = rnd(3, 28), c2 = M.random() < .5 ? cols[1] : cols[0]; x.fillStyle = `rgba(${c2.map(v => v * 255 | 0)},${rnd(.08, .3)})`; x.beginPath(); x.ellipse(rnd(0, 1024), y, rnd(80, 600), h, 0, 0, TAU); x.fill() }
  for (let i = 0; i < 900; i++) { x.fillStyle = `rgba(255,255,255,${rnd(0, .05)})`; x.beginPath(); x.ellipse(rnd(0, 1024), rnd(0, 512), rnd(4, 60), rnd(1, 6), 0, 0, TAU); x.fill() }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.RepeatWrapping; return t;
}
function buildPlanet(p) {
  const g = new THREE.Group(); g.position.copy(p.pos);
  const m = new THREE.Mesh(new THREE.SphereGeometry(p.r, 64, 32), new THREE.MeshStandardMaterial({ map: planetTex(p.col), roughness: .9, metalness: 0 }));
  m.rotation.z = .3; g.add(m);
  const atm = new THREE.Mesh(new THREE.SphereGeometry(p.r * 1.04, 64, 32), new THREE.ShaderMaterial({
    side: THREE.BackSide, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: { col: { value: new THREE.Color(p.atm) } },
    vertexShader: `varying vec3 vN,vV;void main(){vN=normalize(normalMatrix*normal);vec4 mv=modelViewMatrix*vec4(position,1.);vV=normalize(-mv.xyz);gl_Position=projectionMatrix*mv;}`,
    fragmentShader: `varying vec3 vN,vV;uniform vec3 col;void main(){float f=pow(1.-abs(dot(vN,vV)),2.)*1.0;float e=1.-abs(dot(vN,vV));f=pow(e,4.)*.7+pow(e,12.)*.6;gl_FragColor=vec4(col*f,f);}`,
  })); g.add(atm);
  if (p.ring) {
    const rg = new THREE.RingGeometry(p.r * 1.35, p.r * 2.1, 96, 1), c = document.createElement('canvas'); c.width = 256; c.height = 4; const x = c.getContext('2d');
    for (let i = 0; i < 256; i++) { x.fillStyle = `rgba(${p.col[1].map(v => v * 255 | 0)},${(M.sin(i * .3) * .5 + .5) * rnd(.2, .7) * (i < 10 || i > 245 ? .2 : 1)})`; x.fillRect(i, 0, 1, 4) }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
    // map u along radius
    const uv = rg.attributes.uv, pos = rg.attributes.position; for (let i = 0; i < uv.count; i++) { const r = M.hypot(pos.getX(i), pos.getY(i)); uv.setXY(i, (r - p.r * 1.35) / (p.r * .75), .5) }
    const ring = new THREE.Mesh(rg, new THREE.MeshBasicMaterial({ map: t, transparent: true, side: THREE.DoubleSide, depthWrite: false, opacity: .85 }));
    ring.rotation.x = M.PI / 2 - .25; ring.rotation.y = .2; g.add(ring);
  }
  WORLD.add(g); return g;
}

function clearWorld() {
  WORLD.traverse(o => { if (o.geometry && !(ROCK_GEOS || []).includes(o.geometry) && !o.userData.keepGeo) o.geometry.dispose(); if (o.material && o.material.map && o.material.map.isCanvasTexture && o.material !== ROCK_MAT && !Object.values(MAT).includes(o.material)) o.material.map.dispose() });
  WORLD.clear(); OBST.length = 0; clearChunks();
}

function buildSystem(id) {
  clearWorld();
  const sys = SYS[id];
  buildSky(sys, ({ haven: 1.3, cinder: 7.7, front: 3.1, veil: 12.4, tarsis: 4.6, aurora: 9.2, hollow: 15.8, drift: 21.3 })[id]);
  if (!SUN) { SUN = new THREE.DirectionalLight(0xffffff, 3); scene.add(SUN, SUN.target); HEMI = new THREE.HemisphereLight(0xffffff, 0x000000, 1.35); scene.add(HEMI) }
  SUN.color.set(sys.sun[0]); SUN.position.copy(sys.sun[1]).normalize().multiplyScalar(1000); SUN.intensity = 3.2;
  RIM.value.setRGB(...sys.neb[1]).lerp(new THREE.Color(.6, .8, 1), .4);
  HEMI.color.set(sys.amb).lerp(new THREE.Color(0xffffff), .35); HEMI.groundColor.set(sys.neb[1][0] * 80 << 16 | sys.neb[1][1] * 80 << 8 | sys.neb[1][2] * 80);
  if (!FILL) { FILL = new THREE.DirectionalLight(0xbfd8ff, 1.3); cam.add(FILL); FILL.position.set(0, 2, 1); FILL.target.position.set(0, 0, -10); cam.add(FILL.target) }
  CUR = { id, sys, stations: sys.stations.map(buildStation), gates: sys.gates.map(buildGate), lanes: sys.lanes.map(buildLane), fields: sys.fields.map(f => buildField(f)), planet: sys.planet ? buildPlanet(sys.planet) : null };
  CUR.bases = (sys.bases || []).filter(b => !baseDead(b.id)).map(buildBase);
  if (sys.wrecks) for (let i = 0; i < sys.wrecks; i++) { const [t, tx] = pick([['pancake', 'pancake_orange'], ['omen', 'omen_orange'], ['insurgent', 'insurgent_red'], ['executioner', 'executioner_blue']]); const { m } = shipMesh(SHIPS[t], tx); m.traverse(o => { if (o.isMesh) o.material = DERELICT_MAT }); const f = sys.fields[0]; m.position.copy(f.pos).add(V3(rnd(-1, 1), rnd(-.2, .2), rnd(-1, 1)).multiplyScalar(f.r * .8)); m.scale.multiplyScalar(rnd(2.5, 5)); m.rotation.set(rnd(0, TAU), rnd(0, TAU), rnd(0, TAU)); WORLD.add(m) }
  return CUR;
}
