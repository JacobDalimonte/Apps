// ================= SCRAP CITY: the Wreck Rally street plan, rebuilt in 3D =================
// Same seed, same streets, river, bridges and six districts. Traffic to wreck, Parking Enforcement when you get everyone mad, and a gang in every district.
const CK = .1;   // Wreck Rally pixels to metres
const DIST = ['Rustworks', 'Downtown', 'Maple Heights', 'The Docks', 'Old Town', 'Neon Strip'];
const GANGS = [['Rust Rats', '#b8452f'], ['The Suits', '#3a3a44'], ['Cul-de-Sac Crew', '#7fa37a'], ['Dock Dogs', '#2f6fb8'], ['Old Guard', '#8a6a3a'], ['Neon Kings', '#ff2e7e']];
const COPSAY = ['THAT WAS A LOADING ZONE', 'I SAW YOU NOT PAY', 'I HAVE A LITTLE PRINTER', 'SIR. SIR. THE METER.', 'THIS IS GOING IN MY BINDER'];
const CIVS = [[0, 'Commuter'], [0, 'Commuter'], [1, 'Pizza Guy'], [2, 'Ice Cream Guy'], [4, 'Soccer Mom'], [4, 'Carpool'], [5, 'Cab'], [5, 'Cab'], [6, 'Delivery Van'], [7, 'Farmer'], [13, 'Funeral Guy'], [17, 'Garbage Truck']];
const TOD = [
 {tod: 0, sky: ['#4f8fd0', '#bcd8ee', '#e8dcc8'], fog: '#c4d0da', sun: [.7, 1.5, .5], sunC: '#fff4e0', sunI: 2.6, hemi: ['#d8e8ff', '#6a6a66', 1.1], night: 0},
 {tod: 1, sky: ['#2a2f5a', '#d07a50', '#f0b070'], fog: '#b98a78', sun: [-1, .55, .4], sunC: '#ffb070', sunI: 2, hemi: ['#b8a8c8', '#504038', .95], night: 0, lamps: 1},
 {tod: 2, sky: ['#04060c', '#0e1626', '#241c34'], fog: '#0e1420', sun: [.4, 1.8, .9], sunC: '#9fb4ff', sunI: .85, hemi: ['#5a6a9a', '#1c1c20', .75], night: 1, lamps: 1}];
const CITY = {id: 'city', name: 'Scrap City', blurb: 'Six districts, one river and nowhere to park.', shape: 'city', bank: 0, bh: 0, grip: 1, tex: 'asphalt_02', tint: '#7d828a', rep: 1, ramps: [], obs: [], hulks: 0, props: {}, lava: [], wall: '#f2c230', wall2: '#2b2e32'};
function cityCore(){let sd=90731;const sr=()=>(sd=(sd*16807)%2147483647)/2147483647,sp=(a,b)=>a+sr()*(b-a);
 const NX=20,NY=15,BX=10,BY=6,JC=10,RWX=[],RWY=[],BW=[],BH=[],RX=[],RY=[],rw=(i,n,b)=>i===b?290:i===0||i===n?190:sr()<.24?150:sr()<.3?230:180;
 for(let i=0;i<=NX;i++)RWX.push(rw(i,NX,BX));for(let j=0;j<=NY;j++)RWY.push(j===JC||j===JC+1?200:rw(j,NY,BY));
 for(let i=0;i<NX;i++)BW.push(M.round(sp(270,480)));for(let j=0;j<NY;j++)BH.push(j===JC?M.round(sp(300,340)):M.round(sp(270,450)));
 let x=0;for(let i=0;i<=NX;i++){RX.push(x);x+=RWX[i]+(i<NX?BW[i]:0)}let y=0;for(let j=0;j<=NY;j++){RY.push(y);y+=RWY[j]+(j<NY?BH[j]:0)}
 const W=x,H=y,NXc=RX.map((v,i)=>v+RWX[i]/2),NYc=RY.map((v,j)=>v+RWY[j]/2),cutV=new Set(),cutH=new Set(),own=new Array(NX*NY).fill(-1),blocks=[],bridges=[2,6,BX,14,18];
 for(let i=0;i<=NX;i++)if(!bridges.includes(i))cutV.add(i+','+JC);
 const eOK=(i,j,d)=>{const a=i+d[0],b=j+d[1];if(a<0||b<0||a>NX||b>NY)return false;return d[0]?!cutH.has(j+','+(d[0]>0?i:i-1)):!cutV.has(i+','+(d[1]>0?j:j-1))},
  deg=(i,j)=>[[1,0],[-1,0],[0,1],[0,-1]].filter(d=>eOK(i,j,d)).length;
 for(let t=0,n=0;t<400&&n<34;t++){const i=sr()*NX|0,j=sr()*NY|0,hz=sr()<.5,i2=i+(hz?1:0),j2=j+(hz?0:1);if(i2>=NX||j2>=NY||j===JC||j2===JC||own[j*NX+i]>=0||own[j2*NX+i2]>=0)continue;
  if(hz?i2===BX:(j2===BY||j2===JC+1))continue;const S_=hz?cutV:cutH,key=hz?i2+','+j:j2+','+i;S_.add(key);
  const a=hz?[i2,j]:[i,j2],b=hz?[i2,j+1]:[i+1,j2];if(deg(a[0],a[1])<2||deg(b[0],b[1])<2){S_.delete(key);continue}
  own[j*NX+i]=own[j2*NX+i2]=blocks.length;blocks.push({x:RX[i]+RWX[i],y:RY[j]+RWY[j],w:RX[i2]+RWX[i2]+BW[i2]-RX[i]-RWX[i],h:RY[j2]+RWY[j2]+BH[j2]-RY[j]-RWY[j],i,j,big:1});n++}
 for(let j=0;j<NY;j++)for(let i=0;i<NX;i++)if(own[j*NX+i]<0){own[j*NX+i]=blocks.length;blocks.push({x:RX[i]+RWX[i],y:RY[j]+RWY[j],w:BW[i],h:BH[j],i,j})}
 // districts: jittered nearest-seed so borders wander
 const seeds=[[3,3,0],[10,4.5,1],[16,2,2],[13,12.5,3],[4,11,4],[16.5,7.5,5],[6,6,4],[17,13,2],[1,13.5,0]];
 const KT=[[['bld',.38],['lot',.14],['junk',.14],['vacant',.12],['site',.12],['gas',.1]],[['bld',.7],['plaza',.1],['park',.05],['lot',.12],['junk',.03]],[['bld',.6],['park',.22],['court',.1],['gas',.06],['lot',.02]],[['bld',.36],['yard',.3],['lot',.12],['junk',.14],['vacant',.08]],[['bld',.68],['park',.1],['plaza',.12],['court',.06],['lot',.04]],[['bld',.56],['lot',.24],['gas',.12],['junk',.08]]];
 for(const b of blocks){const cx_=b.i+(b.big&&b.w>b.h?.5:0)+sp(-1.1,1.1),cy_=b.j+(b.big&&b.h>b.w?.5:0)+sp(-1.1,1.1);let best=0,bd=1e9;for(const q of seeds){const d=(q[0]-cx_)**2+((q[1]-cy_)*1.15)**2;if(d<bd){bd=d;best=q[2]}}b.z=best;
  if(b.j===JC){b.kind='water';b.open=true;continue}
  if(b.big)b.kind=[['site','vacant','bld'],['bld','plaza'],['park'],['yard'],['park','plaza'],['lot','bld']][b.z][sr()*[3,2,1,1,2,2][b.z]|0];
  else{let r=sr();b.kind='bld';for(const q of KT[b.z]){if(r<q[1]){b.kind=q[0];break}r-=q[1]}}
  if(b.i===BX&&(b.j===BY||b.j===BY-1)||b.i===BX-1&&(b.j===BY||b.j===BY-1))b.kind='bld';b.open=b.kind!=='bld'&&b.kind!=='yard'}
 const rb=[{i:BX,j:BY,x:NXc[BX],y:NYc[BY],r:62,big:1}],cand=[];for(let j=1;j<NY;j++)for(let i=1;i<NX;i++)if(deg(i,j)===4&&RWX[i]>=180&&RWY[j]>=180&&j!==JC&&j!==JC+1)cand.push([i,j]);
 for(let t=0;t<200&&rb.length<13;t++){const q=cand[sr()*cand.length|0];if(rb.some(o=>M.abs(o.i-q[0])+M.abs(o.j-q[1])<4))continue;rb.push({i:q[0],j:q[1],x:NXc[q[0]],y:NYc[q[1]],r:sr()<.3?50:40})}
 const med=[];for(let j=0;j<NY;j++)if(j!==JC)med.push({x:NXc[BX]-12,y:RY[j]+RWY[j]+46,w:24,h:BH[j]-92,lo:1});for(let i=0;i<NX;i++)med.push({x:RX[i]+RWX[i]+46,y:NYc[BY]-12,w:BW[i]-92,h:24,lo:1});
 const segs=[];for(let j=0;j<=NY;j++)for(let i=0;i<NX;i++)if(!cutH.has(j+','+i))segs.push({hz:1,a:RX[i]+RWX[i],b:RX[i+1],c:NYc[j],w:RWY[j],bl:j===BY});
 for(let i=0;i<=NX;i++)for(let j=0;j<NY;j++)if(!cutV.has(i+','+j))segs.push({hz:0,a:RY[j]+RWY[j],b:RY[j+1],c:NXc[i],w:RWX[i],bl:i===BX,br:j===JC});
 const river={y:RY[JC]+RWY[JC],h:BH[JC]},cell=(v,A,n)=>{let k=0;while(k<n-1&&A[k+1]<=v)k++;return k},
  zoneAt=(x,y)=>blocks[own[cell(y,RY,NY)*NX+cell(x,RX,NX)]].z;
 blocks.forEach((b,k)=>{b.id=k;b.seed=1000+k*7919});
 return{NX,NY,BX,BY,JC,RWX,RWY,BW,BH,RX,RY,NXc,NYc,W,H,cutV,cutH,blocks,rb,med,segs,eOK,deg,zoneAt,river,bridges}}
let CT = null;
function cityData() {
 if (CT) return CT; const C = cityCore(), ox = C.W / 2, oz = C.H / 2, X = v => (v - ox) * CK, Z = v => (v - oz) * CK;
 const T = CT = {C, X, Z, nx: C.NXc.map(X), nz: C.NYc.map(Z), bx0: X(0), bx1: X(C.W), bz0: Z(0), bz1: Z(C.H), solids: [], blds: [], water: [], blocks: []};
 const HZ = [[6, 13], [24, 78], [5, 10], [8, 15], [10, 22], [14, 42]], TY = ['ware', 'office', 'brick', 'ware', 'brick', 'neon'];
 const TINT = [['#9a7a66', '#8a8f96', '#7d6a5a', '#a0a4a8'], ['#cfe0f0', '#a8c4e0', '#e8eef4', '#9fb8d0', '#d8d0c0'], ['#e8dcc8', '#d8b8a0', '#c8d8c0', '#f0e8d8', '#b8c8d8'], ['#7a8a96', '#9a9488', '#6a7a70', '#b0a898'], ['#c89878', '#b87a5a', '#d8c0a0', '#a86a50', '#c8b090'], ['#5a4a7a', '#3a3a5a', '#7a4a7a', '#4a5a8a']];
 // real street widths: a two-lane road (8.5 to 11 m) with a 2.6 m sidewalk each side, the two boulevards a bit wider with a planted median.
 // The blocks grow out to meet the sidewalks, so the buildings stand right on the street.
 const rw = (px, blvd) => blvd ? 15 : 8.5 + (px - 150) * .034; T.wx = C.RWX.map((p, i) => rw(p, i === C.BX)); T.wz = C.RWY.map((p, j) => rw(p, j === C.BY)); T.SW = 2.6;
 const ri = (v, A) => { let k = 0; while (k < A.length - 1 && A[k + 1] <= v + .5) k++; return k };
 for (const b of C.blocks) { const iL = b.i, iR = ri(b.x + b.w, C.RX), jT = b.j, jB = ri(b.y + b.h, C.RY);
  const q = {x0: T.nx[iL] + T.wx[iL] / 2, x1: T.nx[iR] - T.wx[iR] / 2, z0: T.nz[jT] + T.wz[jT] / 2, z1: T.nz[jB] - T.wz[jB] / 2, kind: b.kind, z: b.z, open: b.open, big: b.big, seed: b.seed};
  // fewer empty lots: most turn into buildings, the rest fill up with parked cars
  { let sd = b.seed + 3; const r = () => (sd = (sd * 16807) % 2147483647) / 2147483647; if ((q.kind === 'lot' && r() < .75) || ((q.kind === 'vacant' || q.kind === 'site' || q.kind === 'junk') && r() < .5)) { q.kind = 'bld'; q.open = false } }
  T.blocks.push(q); if (q.kind === 'water' || q.open) continue;
  let sd = b.seed; const sr = () => (sd = (sd * 16807) % 2147483647) / 2147483647, ins = T.SW + (q.kind === 'yard' ? 1.2 : .3);
  const r0 = {x0: q.x0 + ins, z0: q.z0 + ins, x1: q.x1 - ins, z1: q.z1 - ins}; T.solids.push(r0);
  const zz = q.kind === 'yard' ? 3 : b.z, ty = q.kind === 'yard' ? 'ware' : TY[zz], hr = HZ[zz];
  const split = r => { const w = r.x1 - r.x0, d = r.z1 - r.z0; if (M.max(w, d) > (zz === 1 ? 26 : 16) && sr() < .92) { const t = .35 + sr() * .3; if (w > d) { const m = r.x0 + w * t; split({x0: r.x0, z0: r.z0, x1: m, z1: r.z1}); split({x0: m, z0: r.z0, x1: r.x1, z1: r.z1}) } else { const m = r.z0 + d * t; split({x0: r.x0, z0: r.z0, x1: r.x1, z1: m}); split({x0: r.x0, z0: m, x1: r.x1, z1: r.z1}) } return }
   const tall = zz === 1 && sr() < .3 ? 1.6 : 1; T.blds.push({x0: r.x0, z0: r.z0, x1: r.x1, z1: r.z1, h: (hr[0] + sr() * (hr[1] - hr[0])) * tall, ty, tint: TINT[zz][sr() * TINT[zz].length | 0], z: zz}) };
  split(r0) }
 // the river: water between the bridges, with a walkway down each bank
 const rz0 = T.nz[C.JC] + T.wz[C.JC] / 2 + T.SW, rz1 = T.nz[C.JC + 1] - T.wz[C.JC + 1] / 2 - T.SW; let st = T.bx0 - 60;
 for (const i of C.bridges.slice().sort((a, b) => a - b)) { const w = {x0: st, z0: rz0, x1: T.nx[i] - T.wx[i] / 2 - 1, z1: rz1}; T.water.push(w); T.solids.push(w); st = T.nx[i] + T.wx[i] / 2 + 1 }
 { const w = {x0: st, z0: rz0, x1: T.bx1 + 60, z1: rz1}; T.water.push(w); T.solids.push(w) }
 T.bx0 = T.nx[0] - T.wx[0] / 2 - T.SW; T.bx1 = T.nx[C.NX] + T.wx[C.NX] / 2 + T.SW; T.bz0 = T.nz[0] - T.wz[0] / 2 - T.SW; T.bz1 = T.nz[C.NY] + T.wz[C.NY] / 2 + T.SW;
 // kerbs: everything off the road stands a little higher
 { const PG = 24; T.pgw = M.ceil((T.bx1 - T.bx0) / PG) + 1; T.pgh = M.ceil((T.bz1 - T.bz0) / PG) + 1; T.pg = new Array(T.pgw * T.pgh);
  for (const q of T.blocks) { if (q.kind === 'water') continue; for (let j = M.max(0, M.floor((q.z0 - T.bz0) / PG)); j <= M.min(T.pgh - 1, M.floor((q.z1 - T.bz0) / PG)); j++) for (let i = M.max(0, M.floor((q.x0 - T.bx0) / PG)); i <= M.min(T.pgw - 1, M.floor((q.x1 - T.bx0) / PG)); i++) (T.pg[j * T.pgw + i] || (T.pg[j * T.pgw + i] = [])).push(q) } }
 // collision grid
 const CS = 16; T.gw = M.ceil((T.bx1 - T.bx0) / CS); T.gh = M.ceil((T.bz1 - T.bz0) / CS); T.grid = new Array(T.gw * T.gh);
 for (const s of T.solids) { s.cx = (s.x0 + s.x1) / 2; s.cz = (s.z0 + s.z1) / 2; s.hx = (s.x1 - s.x0) / 2; s.hz = (s.z1 - s.z0) / 2;
  const i0 = M.max(0, M.floor((s.x0 - 11 - T.bx0) / CS)), i1 = M.min(T.gw - 1, M.floor((s.x1 + 11 - T.bx0) / CS)), j0 = M.max(0, M.floor((s.z0 - 11 - T.bz0) / CS)), j1 = M.min(T.gh - 1, M.floor((s.z1 + 11 - T.bz0) / CS));
  for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) (T.grid[j * T.gw + i] || (T.grid[j * T.gw + i] = [])).push(s) }
 T.zoneAt = (x, z) => C.zoneAt(x / CK + ox, z / CK + oz);
 T.nodeAt = (x, z) => { let bi = 0, bj = 0, d = 1e9; for (let i = 0; i <= C.NX; i++) { const e = M.abs(T.nx[i] - x); if (e < d) { d = e; bi = i } } d = 1e9; for (let j = 0; j <= C.NY; j++) { const e = M.abs(T.nz[j] - z); if (e < d) { d = e; bj = j } } return [bi, bj] };
 T.nbrs = (i, j) => [[1, 0], [-1, 0], [0, 1], [0, -1]].filter(d => C.eOK(i, j, d)).map(d => [i + d[0], j + d[1]]);
 T.half = (i, j, i2, j2) => (i === i2 ? T.wx[i] : T.wz[j]) / 2;
 T.loff = h => h > 6 ? (h + 1.2) / 2 : h * .5;
 return T }
const KERB = .05;
function cityH(x, z) { const T = CT; if (!T || !T.pg) return 0; const L = T.pg[M.floor((z - T.bz0) / 24) * T.pgw + M.floor((x - T.bx0) / 24)]; if (L) for (let k = 0; k < L.length; k++) { const q = L[k]; if (x > q.x0 && x < q.x1 && z > q.z0 && z < q.z1) return 0 } return 0 }
function citySdf(x, z) {
 const T = CT; let d = M.min(x - T.bx0, T.bx1 - x, z - T.bz0, T.bz1 - z, 10); if (d < 0) return d;
 const L = T.grid[(((z - T.bz0) / 16) | 0) * T.gw + (((x - T.bx0) / 16) | 0)];
 if (L) for (let k = 0; k < L.length; k++) { const s = L[k], qx = M.abs(x - s.cx) - s.hx, qz = M.abs(z - s.cz) - s.hz, o = qx > 0 || qz > 0 ? M.hypot(M.max(qx, 0), M.max(qz, 0)) : M.max(qx, qz); if (o < d) d = o }
 return d }
function cityLOS(x0, z0, x1, z1) { const d = M.hypot(x1 - x0, z1 - z0), n = M.ceil(d / 4); for (let k = 1; k < n; k++) { const t = k / n; if (citySdf(x0 + (x1 - x0) * t, z0 + (z1 - z0) * t) < .8) return false } return true }
// how many intersections from every node to the player's
function cityFlow(i0, j0) { const C = CT.C, w = C.NX + 1, F = new Int16Array(w * (C.NY + 1)).fill(999), q = [[i0, j0]]; F[j0 * w + i0] = 0;
 for (let h = 0; h < q.length; h++) { const [i, j] = q[h], d = F[j * w + i]; for (const [a, b] of CT.nbrs(i, j)) if (F[b * w + a] > d + 1) { F[b * w + a] = d + 1; q.push([a, b]) } } return F }

// ---------- building the city ----------
function cityBuild(A) {
 const T = cityData(), C = T.C, Wm = T.bx1 - T.bx0, Hm = T.bz1 - T.bz0, night = A.night, dm = new THREE.Object3D(), col = new THREE.Color();
 T.sky = ARG.children[0]; SC.fog.near = 55; SC.fog.far = 250;
 const grd = new THREE.Mesh(new THREE.PlaneGeometry(Wm + 400, Hm + 400).rotateX(-M.PI / 2), new THREE.MeshStandardMaterial({map: tex('asphalt_02', 110), normalMap: texN('asphalt_02', 110), normalScale: new THREE.Vector2(.8, .8), color: night ? '#4e525a' : '#8a8f96', roughness: .9})); grd.receiveShadow = true; ARG.add(grd);
 // sidewalks: one raised concrete slab under every block, a kerb stone round the edge; parks, lots and yards sit inside it
 const blk = T.blocks.filter(b => b.kind !== 'water');
 { const im = new THREE.InstancedMesh(new THREE.BoxGeometry(1, KERB * 2, 1), new THREE.MeshStandardMaterial({map: tex('concrete_pavement', 1), roughness: .95}), blk.length), kb = new THREE.InstancedMesh(new THREE.BoxGeometry(1, KERB * 2 + .02, 1), new THREE.MeshStandardMaterial({color: night ? '#77787a' : '#c8c6c0', roughness: .8}), blk.length);
  blk.forEach((b, n) => { const w = b.x1 - b.x0, d = b.z1 - b.z0; dm.rotation.set(0, 0, 0); dm.position.set((b.x0 + b.x1) / 2, 0, (b.z0 + b.z1) / 2); dm.scale.set(w, 1, d); dm.updateMatrix(); kb.setMatrixAt(n, dm.matrix); dm.scale.set(w - .5, 1.04, d - .5); dm.updateMatrix(); im.setMatrixAt(n, dm.matrix); im.setColorAt(n, col.set(night ? '#7a7a76' : '#b4b0a6')) });
  // the slab texture tiles in world units, not per block
  im.material.onBeforeCompile = sh => { sh.vertexShader = sh.vertexShader.replace('#include <uv_vertex>', '#include <uv_vertex>\n#ifdef USE_MAP\nvec4 wp0 = modelMatrix * instanceMatrix * vec4(position, 1.0);\nvMapUv = wp0.xz / 3.0;\n#endif') };
  im.receiveShadow = kb.receiveShadow = true; ARG.add(kb); ARG.add(im) }
 const SURF = {grass: ['leafy_grass', ['park', 'court']], dirt: ['dry_ground_01', ['junk', 'vacant', 'site']], lot: ['asphalt_02', ['lot', 'gas', 'yard']], plaza: ['concrete_floor_02', ['plaza']]};
 const KC = {yard: '#8f9296', plaza: '#e0d6c4', gas: '#9a9ea4', court: '#7fb070', park: '#8fcf7a', junk: '#b08a68', vacant: '#c4a888', site: '#d8b890', lot: '#8a8e96'};
 for (const k in SURF) { const [tn, kinds] = SURF[k], bl = T.blocks.filter(b => kinds.includes(b.kind)); if (!bl.length) continue;
  const im = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).rotateX(-M.PI / 2), new THREE.MeshStandardMaterial({map: tex(tn, 1), roughness: .95, polygonOffset: true, polygonOffsetFactor: -1}), bl.length);
  im.material.onBeforeCompile = sh => { sh.vertexShader = sh.vertexShader.replace('#include <uv_vertex>', '#include <uv_vertex>\n#ifdef USE_MAP\nvec4 wp0 = modelMatrix * instanceMatrix * vec4(position, 1.0);\nvMapUv = wp0.xz / 7.0;\n#endif') };
  bl.forEach((b, n) => { dm.rotation.set(0, 0, 0); dm.position.set((b.x0 + b.x1) / 2, KERB + .012, (b.z0 + b.z1) / 2); dm.scale.set(b.x1 - b.x0 - T.SW * 2, 1, b.z1 - b.z0 - T.SW * 2); dm.updateMatrix(); im.setMatrixAt(n, dm.matrix); im.setColorAt(n, col.set(KC[b.kind]).multiplyScalar(night ? .7 : 1)) });
  im.receiveShadow = true; ARG.add(im) }
 // parking bay lines, drawn from the same layout the parked cars use, so every car sits in a bay
 { const {lines} = cityParked(), P = [], I = []; for (const [ax, az, bx, bz] of lines) { const l = M.hypot(bx - ax, bz - az), nx = -(bz - az) / l * .06, nz = (bx - ax) / l * .06, n = P.length / 3; P.push(ax + nx, KERB + .03, az + nz, bx + nx, KERB + .03, bz + nz, ax - nx, KERB + .03, az - nz, bx - nx, KERB + .03, bz - nz); I.push(n, n + 2, n + 1, n + 1, n + 2, n + 3) }
  if (P.length) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); ARG.add(new THREE.Mesh(g, new THREE.MeshBasicMaterial({color: night ? '#9a9a94' : '#ecece6', polygonOffset: true, polygonOffsetFactor: -3, depthWrite: false}))) } }
 // road paint: a double yellow centre line, white edge lines, zebra crossings at the corners, a planted median down the two boulevards
 { const yp = [], yi = [], wp = [], wu = [], wi = [], zp = [], zu = [], zi = [];
  const quad = (P, I, U, x0, z0, x1, z1, hw, len, y = .03) => { const hz = M.abs(x1 - x0) > M.abs(z1 - z0), n = P.length / 3; if (hz) P.push(x0, y, z0 - hw, x1, y, z0 - hw, x0, y, z0 + hw, x1, y, z0 + hw); else P.push(x0 + hw, y, z0, x0 + hw, y, z1, x0 - hw, y, z0, x0 - hw, y, z1); I.push(n, n + 2, n + 1, n + 1, n + 2, n + 3); if (U) U.push(0, 0, len, 0, 0, 1, len, 1) };
  const iX = {}, iZ = {}; C.NXc.forEach((v, i) => iX[v] = i); C.NYc.forEach((v, j) => iZ[v] = j);
  for (const s of C.segs) { const k = s.hz ? iZ[s.c] : iX[s.c], w = s.hz ? T.wz[k] : T.wx[k], a = (s.hz ? T.X : T.Z)(s.a), b = (s.hz ? T.X : T.Z)(s.b), c = (s.hz ? T.nz : T.nx)[k], len = b - a; if (len < 4) continue;
   const P0 = t => s.hz ? [a, c + t, b, c + t] : [c + t, a, c + t, b];
   if (!s.bl) for (const t of [-.16, .16]) quad(yp, yi, null, ...P0(t), .07, len);
   for (const t of [-w / 2 + .45, w / 2 - .45]) quad(wp, wi, wu, ...P0(t), .07, 0);
   // crossings at both ends, across the full road
   for (const e of [a + 2.2, b - 2.2]) { const n = zp.length / 3, h = 1.6, y = .035; if (s.hz) zp.push(e - h, y, c - w / 2, e + h, y, c - w / 2, e - h, y, c + w / 2, e + h, y, c + w / 2); else zp.push(c - w / 2, y, e - h, c - w / 2, y, e + h, c + w / 2, y, e - h, c + w / 2, y, e + h);
    if (s.hz) zu.push(0, 0, 0, 1, w / 1.1, 0, w / 1.1, 1); else zu.push(0, 0, 0, 1, w / 1.1, 0, w / 1.1, 1); zi.push(n, n + 2, n + 1, n + 1, n + 2, n + 3) } }
  const mk = (P, I, U, mat) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); if (U) g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); const m = new THREE.Mesh(g, mat); m.receiveShadow = true; ARG.add(m) };
  mk(yp, yi, null, new THREE.MeshBasicMaterial({color: night ? '#a88a1c' : '#e2b326', polygonOffset: true, polygonOffsetFactor: -2, depthWrite: false}));
  mk(wp, wi, wu, new THREE.MeshBasicMaterial({color: '#f4f4f4', transparent: true, opacity: night ? .45 : .75, polygonOffset: true, polygonOffsetFactor: -2, depthWrite: false}));
  // street detail: manhole covers and patched, broken asphalt (ambientCG decals, CC0), two draw calls for the whole city
  { let sd = 913; const r = () => (sd = (sd * 16807) % 2147483647) / 2147483647, MP = [], MU = [], MI = [], PP = [], PU = [], PI = [];
   const dq = (P, U, I, x, z, s, a) => { const n = P.length / 3, c = M.cos(a) * s / 2, sn = M.sin(a) * s / 2, y = .04;
    P.push(x - c + sn, y, z - sn - c, x + c + sn, y, z + sn - c, x - c - sn, y, z - sn + c, x + c - sn, y, z + sn + c); U.push(0, 0, 1, 0, 0, 1, 1, 1); I.push(n, n + 2, n + 1, n + 1, n + 2, n + 3) };
   for (const s of C.segs) { const k = s.hz ? iZ[s.c] : iX[s.c], w = s.hz ? T.wz[k] : T.wx[k], a = (s.hz ? T.X : T.Z)(s.a), b = (s.hz ? T.X : T.Z)(s.b), c = (s.hz ? T.nz : T.nx)[k], len = b - a; if (len < 14) continue;
    const at = (u, off) => s.hz ? [a + u, c + off] : [c + off, a + u];
    for (let u = 7; u < len - 7; u += 22 + r() * 18) { const [x, z] = at(u, (r() < .5 ? -1 : 1) * w * .25); dq(MP, MU, MI, x, z, 1.15, r() * 6.3) }
    for (let u = 5; u < len - 5; u += 9 + r() * 16) if (r() < .55) { const [x, z] = at(u, (r() - .5) * (w - 2)); dq(PP, PU, PI, x, z, 2 + r() * 3.5, r() * 6.3) } }
   const dm = (P, U, I, n, rough, metal) => { if (!I.length) return; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(new Array(P.length).fill(0).map((_, i) => i % 3 === 1 ? 1 : 0), 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I);
    const t = TL.load('assets/tex/' + n + '.webp'); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
    const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({map: t, normalMap: TL.load('assets/tex/' + n + '_n.webp'), transparent: true, alphaTest: .05, roughness: rough, metalness: metal, color: night ? '#7a7e86' : '#ffffff', polygonOffset: true, polygonOffsetFactor: -3, depthWrite: false})); m.receiveShadow = true; m.renderOrder = 1; ARG.add(m) };
   dm(MP, MU, MI, 'decal_manhole', .55, .6); dm(PP, PU, PI, 'decal_patch', .95, 0) }
  const zt = cvTex(32, 8, (g, w, h) => { g.clearRect(0, 0, w, h); g.fillStyle = '#f4f4f4'; g.fillRect(0, 0, w * .55, h) }); zt.wrapS = THREE.RepeatWrapping;
  mk(zp, zi, zu, new THREE.MeshBasicMaterial({map: zt, transparent: true, opacity: night ? .45 : .8, alphaTest: .3, polygonOffset: true, polygonOffsetFactor: -2, depthWrite: false}));
  const med = new THREE.InstancedMesh(new THREE.BoxGeometry(1, .3, 1), new THREE.MeshStandardMaterial({map: tex('leafy_grass', 2), color: night ? '#5a8a52' : '#8fcf7a', roughness: 1}), C.med.length);
  C.med.forEach((m, n) => { dm.position.set(T.X(m.x + m.w / 2), .1, T.Z(m.y + m.h / 2)); dm.scale.set(M.min(m.w * CK, 2.4), 1, M.min(m.h * CK, 2.4)); if (m.w > m.h) dm.scale.x = m.w * CK; else dm.scale.z = m.h * CK; dm.updateMatrix(); med.setMatrixAt(n, dm.matrix) }); ARG.add(med) }
 // buildings: merged boxes, windows from one tiled texture, lit at night
 { const tile = cvTex(512, 512, (g, w, h) => { g.fillStyle = '#b9b1a6'; g.fillRect(0, 0, w, h);
   // brick courses with mortar, each brick a slightly different shade
   for (let y = 0, r = 0; y < h; y += 12, r++) for (let x = (r % 2) * -14; x < w; x += 28) { const l = 70 + rnd(-8, 8); g.fillStyle = `hsl(0,0%,${l}%)`; g.fillRect(x + 1, y + 1, 26, 10) }
   g.fillStyle = '#0000000c'; for (let i = 0; i < 900; i++) g.fillRect(rnd(w), rnd(h), rnd(1, 4), rnd(1, 3));
   for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) { const x = i * 128 + 18, y = j * 128 + 22, ww = 92, hh = 74;
    g.fillStyle = '#e8e2d6'; g.fillRect(x - 7, y - 10, ww + 14, 8); g.fillRect(x - 9, y + hh + 2, ww + 18, 9); g.fillStyle = '#0000002a'; g.fillRect(x - 9, y + hh + 11, ww + 18, 3);
    g.fillStyle = '#efece6'; g.fillRect(x - 4, y - 2, ww + 8, hh + 6);
    const gr = g.createLinearGradient(x, y, x + ww * .4, y + hh); gr.addColorStop(0, `hsl(${205 + rnd(14)},30%,${46 + rnd(10)}%)`); gr.addColorStop(1, `hsl(${215 + rnd(10)},28%,${22 + rnd(8)}%)`); g.fillStyle = gr; g.fillRect(x, y, ww, hh);
    g.fillStyle = '#efece6'; g.fillRect(x + ww / 2 - 2, y, 4, hh); g.fillRect(x, y + hh * .42, ww, 4);
    g.fillStyle = '#ffffff30'; g.beginPath(); g.moveTo(x + 4, y + hh * .4); g.lineTo(x + ww * .35, y); g.lineTo(x + ww * .45, y); g.lineTo(x + 4, y + hh * .55); g.fill();
    if (M.random() < .35) { g.fillStyle = pick(['#c8b89a', '#d8d0c0', '#8a6a4a', '#5a6a7a']); g.fillRect(x + 2, y + 2, ww - 4, hh * .3) } } }, [1, 1]);
  const lit = cvTex(512, 512, (g, w, h) => { g.fillStyle = '#000'; g.fillRect(0, 0, w, h); for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) if (M.random() < .55) { g.fillStyle = pick(['#ffd9a0', '#fff0c8', '#bfe0ff', '#ffc070']); g.fillRect(i * 128 + 18, j * 128 + 22, 92, 74) } }, [1, 1]);
  const glassT = cvTex(512, 512, (g, w, h) => { // curtain wall: tinted panes that pick up the sky, a spandrel band at every floor, slim mullions
   const sky = g.createLinearGradient(0, 0, 0, h); sky.addColorStop(0, '#8fb4d4'); sky.addColorStop(.5, '#5f7f9e'); sky.addColorStop(1, '#3c556e'); g.fillStyle = sky; g.fillRect(0, 0, w, h);
   for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) { const x = i * 128, y = j * 128; g.fillStyle = `hsla(${200 + rnd(20)},${25 + rnd(15)}%,${rnd(30, 62)}%,.55)`; g.fillRect(x + 4, y + 6, 120, 104);
    g.fillStyle = '#ffffff22'; g.beginPath(); g.moveTo(x + 4, y + 70); g.lineTo(x + 70, y + 6); g.lineTo(x + 96, y + 6); g.lineTo(x + 4, y + 96); g.fill();
    if (M.random() < .3) { g.fillStyle = '#e8eef4' + (M.random() < .5 ? '55' : '88'); g.fillRect(x + 8, y + 10, rnd(30, 110), 14) } }
   g.fillStyle = '#2e3a46'; for (let j = 0; j < 4; j++) g.fillRect(0, j * 128 + 110, w, 18); g.fillStyle = '#ffffff1a'; for (let j = 0; j < 4; j++) g.fillRect(0, j * 128 + 110, w, 2);
   g.fillStyle = '#d6dde4'; for (let i = 0; i <= 8; i++) g.fillRect(i * 64 - (i % 2 ? 1 : 2), 0, i % 2 ? 2 : 4, h) }, [1, 1]);
  const wareT = cvTex(128, 128, (g, w, h) => { g.fillStyle = '#d8d8d4'; g.fillRect(0, 0, w, h); for (let x = 0; x < w; x += 8) { g.fillStyle = '#0000001c'; g.fillRect(x, 0, 3, h); g.fillStyle = '#ffffff30'; g.fillRect(x + 4, 0, 2, h) } g.fillStyle = '#00000022'; g.fillRect(0, h - 10, w, 10) }, [1, 1]);
  const sets = {}; const S_ = k => sets[k] || (sets[k] = {p: [], u: [], c: [], i: []}), roof = S_('roof');
  for (const b of T.blds) { const s = S_(b.ty === 'neon' ? 'office' : b.ty), u0 = b.ty === 'ware' ? 6 : 11, v0 = b.ty === 'ware' ? 6 : 12.4; col.set(b.tint); if (b.ty === 'neon') col.multiplyScalar(1.3);
   const w = b.x1 - b.x0, d = b.z1 - b.z0, uo = M.floor(rnd(4)) / 4, vo = M.floor(rnd(4)) / 4;
   const face = (ax, az, bx, bz, len) => { const n = s.p.length / 3; s.p.push(ax, 0, az, bx, 0, bz, ax, b.h, az, bx, b.h, bz); s.u.push(uo, vo, uo + len / u0, vo, uo, vo + b.h / v0, uo + len / u0, vo + b.h / v0); for (let k = 0; k < 4; k++) s.c.push(col.r, col.g, col.b); s.i.push(n, n + 1, n + 2, n + 2, n + 1, n + 3) };
   face(b.x0, b.z1, b.x1, b.z1, w); face(b.x1, b.z1, b.x1, b.z0, d); face(b.x1, b.z0, b.x0, b.z0, w); face(b.x0, b.z0, b.x0, b.z1, d);
   const n = roof.p.length / 3, k = b.ty === 'ware' ? .55 : .32; roof.p.push(b.x0, b.h, b.z1, b.x1, b.h, b.z1, b.x0, b.h, b.z0, b.x1, b.h, b.z0); for (let q = 0; q < 4; q++) roof.c.push(col.r * k, col.g * k, col.b * k); roof.i.push(n, n + 1, n + 2, n + 2, n + 1, n + 3) }
  const MAT = {brick: new THREE.MeshStandardMaterial({map: tile, vertexColors: true, roughness: .85, emissiveMap: lit, emissive: '#ffffff', emissiveIntensity: night ? .9 : A.lamps ? .35 : 0}),
   office: new THREE.MeshStandardMaterial({map: glassT, vertexColors: true, roughness: .22, metalness: .55, emissiveMap: lit, emissive: '#ffffff', emissiveIntensity: night ? .7 : A.lamps ? .3 : 0}),
   ware: new THREE.MeshStandardMaterial({map: wareT, vertexColors: true, roughness: .7, metalness: .35}), roof: new THREE.MeshStandardMaterial({vertexColors: true, roughness: .95})};
  for (const k in sets) { const s = sets[k], g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(s.p, 3)); if (s.u.length) g.setAttribute('uv', new THREE.Float32BufferAttribute(s.u, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(s.c, 3)); g.setIndex(s.i); g.computeVertexNormals(); const m = new THREE.Mesh(g, MAT[k]); m.castShadow = k !== 'roof'; m.receiveShadow = true; ARG.add(m) } }
 // the river, its walls and the bridge rails
 { const wm = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).rotateX(-M.PI / 2), new THREE.MeshStandardMaterial({color: night ? '#12304a' : '#2f7fa8', roughness: .12, metalness: .4}), T.water.length);
  const rail = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial({map: barrierTex(A), roughness: .85}), T.water.length * 4); let n = 0;
  T.water.forEach((w, k) => { const cx = (w.x0 + w.x1) / 2, cz = (w.z0 + w.z1) / 2, lx = w.x1 - w.x0, lz = w.z1 - w.z0; dm.rotation.set(0, 0, 0); dm.position.set(cx, .07, cz); dm.scale.set(lx, 1, lz); dm.updateMatrix(); wm.setMatrixAt(k, dm.matrix);
   for (const [x, z, sx, sz] of [[cx, w.z0 + .25, lx, .5], [cx, w.z1 - .25, lx, .5], [w.x0 + .25, cz, .5, lz], [w.x1 - .25, cz, .5, lz]]) { dm.position.set(x, .5, z); dm.scale.set(sx, 1, sz); dm.updateMatrix(); rail.setMatrixAt(n++, dm.matrix) } });
  rail.castShadow = true; ARG.add(wm); ARG.add(rail) }
 // city limits: barriers all the way round
 { const bm = new THREE.MeshStandardMaterial({map: barrierTex(A), roughness: .85}); for (const [x, z, sx, sz] of [[0, T.bz0 - .6, Wm + 2.4, 1.2], [0, T.bz1 + .6, Wm + 2.4, 1.2], [T.bx0 - .6, 0, 1.2, Hm], [T.bx1 + .6, 0, 1.2, Hm]]) { const m = new THREE.Mesh(new THREE.BoxGeometry(sx, 1.6, sz), bm); m.position.set(x, .8, z); ARG.add(m) } }
 // trees in the parks and on the medians
 { const pts = []; for (const b of T.blocks) if (b.kind === 'park' || b.kind === 'court') { const n = b.kind === 'park' ? M.min(5, M.round((b.x1 - b.x0) * (b.z1 - b.z0) / 420)) : 1, m = T.SW + 6; if (b.x1 - b.x0 < m * 2 + 2 || b.z1 - b.z0 < m * 2 + 2) continue; for (let k = 0, t = 0; k < n && t < 60; t++) { const x = rnd(b.x0 + m, b.x1 - m), z = rnd(b.z0 + m, b.z1 - m); if (pts.some(q => (q[0] - x) ** 2 + (q[1] - z) ** 2 < 49)) continue; pts.push([x, z, rnd(.8, 1.4)]); k++ } }
  for (const p of pts) STAT.push({x: p[0], z: p[1], r: .45 * p[2] + .15, h: 4, tree: 1});
  const tr = new THREE.InstancedMesh(new THREE.CylinderGeometry(.22, .3, 2.2, 6), new THREE.MeshStandardMaterial({color: '#5a4030', roughness: 1}), pts.length), lf = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1.9, 1), new THREE.MeshStandardMaterial({color: night ? '#2c5a30' : '#4c9a48', roughness: 1, flatShading: true}), pts.length);
  pts.forEach((p, n) => { dm.rotation.set(0, rnd(TAU), 0); dm.position.set(p[0], 1.1 * p[2] + KERB, p[1]); dm.scale.setScalar(p[2]); dm.updateMatrix(); tr.setMatrixAt(n, dm.matrix); dm.position.y = 3.3 * p[2] + KERB; dm.scale.set(p[2], p[2] * rnd(.9, 1.3), p[2]); dm.updateMatrix(); lf.setMatrixAt(n, dm.matrix); lf.setColorAt(n, col.setHSL(.3 + rnd(-.04, .04), .45, night ? .22 : .36)) });
  tr.castShadow = lf.castShadow = true; ARG.add(tr); ARG.add(lf) }
 // street lamps on two corners of every intersection; their glow is one cloud of points
 { const pts = []; for (let j = 0; j <= C.NY; j++) for (let i = 0; i <= C.NX; i++) { if (!T.nbrs(i, j).length) continue; const hx = T.wx[i] / 2 + .7, hz = T.wz[j] / 2 + .7; pts.push([T.nx[i] + hx, T.nz[j] + hz], [T.nx[i] - hx, T.nz[j] - hz]) }
  const pole = new THREE.InstancedMesh(new THREE.CylinderGeometry(.09, .13, 7, 6), new THREE.MeshStandardMaterial({color: '#3a3f46', metalness: .7, roughness: .5}), pts.length);
  pts.forEach((p, n) => { dm.rotation.set(0, 0, 0); dm.scale.set(1, 1, 1); dm.position.set(p[0], 3.5 + KERB, p[1]); dm.updateMatrix(); pole.setMatrixAt(n, dm.matrix) }); ARG.add(pole);
  // pools of warm light on the pavement under every lamp: drawn, not real lights, so they cost almost nothing
  if (A.lamps) { const pool = new THREE.InstancedMesh(new THREE.CircleGeometry(1, 24).rotateX(-M.PI / 2), new THREE.MeshBasicMaterial({map: glowTex, color: night ? '#ffc47a' : '#ffd9a0', transparent: true, opacity: night ? .55 : .3, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -4}), pts.length); pool.userData.keepMat = 1;
   pts.forEach((p, n) => { dm.rotation.set(0, 0, 0); dm.scale.set(9, 1, 9); dm.position.set(p[0], KERB + .05, p[1]); dm.updateMatrix(); pool.setMatrixAt(n, dm.matrix) }); ARG.add(pool) }
  if (A.lamps) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pts.flatMap(p => [p[0], 7.2, p[1]]), 3)); ARG.add(new THREE.Points(g, new THREE.PointsMaterial({map: glowTex, color: '#ffd9a0', size: night ? 5 : 3.5, transparent: true, opacity: night ? .95 : .6, blending: THREE.AdditiveBlending, depthWrite: false, sizeAttenuation: true}))) } }
 // traffic lights: a mast arm from one corner of every busy junction, a four-way signal over the middle; the lights change in turn
 { const J = []; for (let j = 0; j <= C.NY; j++) for (let i = 0; i <= C.NX; i++) { if (T.nbrs(i, j).length < 3 || (i === C.BX && j === C.BY)) continue; const hx = T.wx[i] / 2 + .7, hz = T.wz[j] / 2 + .7; J.push([T.nx[i], T.nz[j], T.nx[i] - hx, T.nz[j] + hz]) }
  if (J.length) { const parts = [], Y = KERB, mtl = '#33383f';
   for (const [cx, cz, px, pz] of J) { const dx = cx - px, dz = cz - pz, L = M.hypot(dx, dz) * .62, a = M.atan2(dx, dz);
    parts.push(new THREE.CylinderGeometry(.11, .15, 6, 7).translate(px, Y + 3, pz)); const arm = new THREE.CylinderGeometry(.07, .09, L, 6).rotateX(M.PI / 2).translate(0, 0, L / 2).rotateY(a).translate(px, Y + 5.8, pz); parts.push(arm);
    const hx2 = px + M.sin(a) * L, hz2 = pz + M.cos(a) * L; parts.push(new THREE.BoxGeometry(.5, 1.25, .5).translate(hx2, Y + 5.1, hz2), new THREE.CylinderGeometry(.03, .03, .5, 4).translate(hx2, Y + 5.6, hz2)); J[J.indexOf(J.find(q => q[2] === px && q[3] === pz))].push(hx2, hz2) }
   const mm = new THREE.Mesh(mergeGeometries(parts.map(g => { g = g.index ? g.toNonIndexed() : g; g.deleteAttribute('uv'); return g })), new THREE.MeshStandardMaterial({color: mtl, metalness: .6, roughness: .5})); ARG.add(mm);
   // lenses: 4 faces x red, amber, green
   const lens = new THREE.InstancedMesh(new THREE.CircleGeometry(.13, 10), new THREE.MeshBasicMaterial({toneMapped: false, fog: true}), J.length * 12); lens.userData.keepMat = 1; let n = 0; const info = [];
   for (const q of J) { const hx2 = q[4], hz2 = q[5]; for (let f = 0; f < 4; f++) { const ry = f * M.PI / 2, nx = M.sin(ry), nz = M.cos(ry); for (let k = 0; k < 3; k++) { dm.position.set(hx2 + nx * .26, Y + 5.48 - k * .37, hz2 + nz * .26); dm.rotation.set(0, ry, 0); dm.scale.set(1, 1, 1); dm.updateMatrix(); lens.setMatrixAt(n, dm.matrix); info.push([n, f % 2, k]); n++ } } }
   lens.setColorAt(0, col.set('#000')); ARG.add(lens); T.sig = {lens, info, ph: -1};
   // glow behind the lit lenses, as one cloud of points
   const gp = new Float32Array(J.length * 4 * 3); const gg = new THREE.BufferGeometry(); gg.setAttribute('position', new THREE.BufferAttribute(gp, 3)); gg.setAttribute('color', new THREE.BufferAttribute(new Float32Array(J.length * 4 * 3), 3));
   const pts = new THREE.Points(gg, new THREE.PointsMaterial({map: glowTex, size: night ? 2.4 : 1.6, vertexColors: true, transparent: true, opacity: .9, blending: THREE.AdditiveBlending, depthWrite: false})); pts.userData.keepMat = 1; ARG.add(pts); T.sig.glow = gg; T.sig.J = J } }
 // steam drifting up from manholes on the busy streets
 { const V = []; for (let j = 0; j <= C.NY; j++) for (let i = 0; i <= C.NX; i++) if (T.nbrs(i, j).length >= 3 && M.random() < .45) { const o = (M.random() < .5 ? T.wx[i] : T.wz[j]) * .2; V.push([T.nx[i] + (M.random() < .5 ? o : 0) + 6 * (M.random() < .5 ? 1 : -1), T.nz[j] + rnd(-1.5, 1.5)]) }
  const mh = new THREE.InstancedMesh(new THREE.CylinderGeometry(.42, .42, .04, 14), new THREE.MeshStandardMaterial({color: '#3a3c40', metalness: .7, roughness: .55}), V.length || 1); V.forEach(([x, z], n) => { dm.position.set(x, .02, z); dm.rotation.set(0, 0, 0); dm.scale.set(1, 1, 1); dm.updateMatrix(); mh.setMatrixAt(n, dm.matrix) }); mh.count = V.length; ARG.add(mh); T.vents = V }
 // the golden hubcap on the middle roundabout: the one thing in town you cannot drive through
 { const x = T.nx[C.BX], z = T.nz[C.BY], g = new THREE.Group(); const pl = new THREE.Mesh(new THREE.CylinderGeometry(4.2, 4.6, 1.1, 24), new THREE.MeshStandardMaterial({map: tex('concrete_pavement', 2), roughness: .9})); pl.position.y = .55; g.add(pl);
  const gold = new THREE.MeshStandardMaterial({color: '#f2c230', metalness: 1, roughness: .22}); const hub = new THREE.Mesh(new THREE.TorusGeometry(2.6, .5, 12, 32), gold); hub.position.y = 4.4; g.add(hub); const disc = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 2.2, .3, 24).rotateX(M.PI / 2), gold); disc.position.y = 4.4; g.add(disc); const post = new THREE.Mesh(new THREE.CylinderGeometry(.35, .5, 1.2, 10), gold); post.position.y = 1.5; g.add(post);
  g.traverse(n => { if (n.isMesh) n.castShadow = true }); g.position.set(x, 0, z); g.rotation.y = .6; ARG.add(g); STAT.push({x, z, r: 4.5, h: 6}) }
 A.ramps = cityRamps(); cityRampMeshes(A); cityDress(A);
 cityCheap(ARG);
 // the map for the corner of the screen: one pixel is two metres
 { const c = document.createElement('canvas'); c.width = M.ceil(Wm / 2); c.height = M.ceil(Hm / 2); const g = c.getContext('2d'); g.fillStyle = '#4a5058'; g.fillRect(0, 0, c.width, c.height);
  const MC = {bld: '#16191d', yard: '#1c2024', park: '#234a28', court: '#3a4a2c', plaza: '#34373c', lot: '#2c3036', gas: '#34373c', junk: '#3a3026', vacant: '#3a3026', site: '#3a3026'};
  for (const b of T.blocks) if (b.kind !== 'water') { g.fillStyle = MC[b.kind] || '#222'; g.fillRect((b.x0 - T.bx0) / 2, (b.z0 - T.bz0) / 2, (b.x1 - b.x0) / 2, (b.z1 - b.z0) / 2) }
  g.fillStyle = '#2a6f98'; for (const w of T.water) g.fillRect((w.x0 - T.bx0) / 2, (w.z0 - T.bz0) / 2, (w.x1 - w.x0) / 2, (w.z1 - w.z0) / 2); T.map = c }
}

// ---------- playing in the city ----------
function cityLane(P, Q) { // the right-hand lane from node P to node Q: start, end, direction
 const T = CT, ax = T.nx[P[0]], az = T.nz[P[1]], bx = T.nx[Q[0]], bz = T.nz[Q[1]], l = M.hypot(bx - ax, bz - az) || 1, dx = (bx - ax) / l, dz = (bz - az) / l, off = T.loff(T.half(P[0], P[1], Q[0], Q[1]));
 return {ax: ax - dz * off, az: az + dx * off, bx: bx - dz * off, bz: bz + dx * off, dx, dz, l} }
function citySpot(minD, maxD, zone) { // a lane point that far from the player, out of sight when it can be
 const T = CT, C = T.C, me = G.me; let fall = null;
 for (let t = 0; t < 40; t++) { const i = M.random() * (C.NX + 1) | 0, j = M.random() * (C.NY + 1) | 0, nb = T.nbrs(i, j); if (!nb.length) continue; const Q = pick(nb), ln = cityLane([i, j], Q), f = rnd(.25, .75), x = ln.ax + ln.dx * ln.l * f, z = ln.az + ln.dz * ln.l * f, d = M.hypot(x - me.x, z - me.z);
  if (d < minD || d > maxD || citySdf(x, z) < 1.6) continue; if (zone !== undefined && T.zoneAt(x, z) !== zone) continue; if (G.cars.some(o => (o.x - x) ** 2 + (o.z - z) ** 2 < 90)) continue;
  const s = {x, z, h: M.atan2(-ln.dz, ln.dx), P: [i, j], Q}; if (t < 25 && cityLOS(me.x, me.z, x, z)) { fall = fall || s; continue } return s }
 return fall }
// traffic pool: every traffic, police and gang car type is built while the loading screen is up, and a few ready-made
// traffic cars wait in a pool, so nothing has to be downloaded or assembled in the middle of a drive
const CPOOL = {}, WARMMD = [];
function civLook(i) { const cs = cos0(i); cs.paint = i === 5 ? '#ffd23f' : i === 17 ? '#3f7a4a' : i === 13 ? '#1a1a1e' : i === 2 ? '#f4c6d8' : pick(PAINT); cs.stripe = i === 5 ? 1 : 0; return cs }
async function cityPrewarm(prog) { const civ = [...new Set(CIVS.map(q => q[0]))], jobs = [];
 for (const i of civ) jobs.push(async () => { const cs = civLook(i), md = await carModel(i, {up: up0(), cos: cs, sv: sv0(), gun: '', idx: 30}); (CPOOL[i] = CPOOL[i] || []).push({md, cs}); WARMMD.push(md) });
 for (const i of [4, 6]) jobs.push(() => carModel(i, {up: Object.assign(up0(), {engine: 2, tires: 2, armor: 1}), cos: Object.assign(cos0(i), {paint: '#f2f2f2', stripe: 1, roof: 'bar', front: 'bull'}), sv: sv0(), gun: '', idx: 31}).then(md => WARMMD.push(md)));
 for (const i of [3, 9, 10, 12]) jobs.push(() => carModel(i, {up: Object.assign(up0(), {engine: 1, armor: 1, guns: 1, tires: 1}), cos: Object.assign(cos0(i), {stripe: 2, decal: 'flames'}), sv: sv0(), gun: 'mini', idx: 32}).then(md => WARMMD.push(md)));
 let done = 0; await Promise.all(jobs.map(j => j().catch(() => {}).then(() => prog && prog(++done / jobs.length)))) }
function cityPoolTop() { if (!G || G.mode !== 'city' || G.poolT > G.t) return; G.poolT = G.t + 4; const civ = [...new Set(CIVS.map(q => q[0]))], i = civ.find(k => !(CPOOL[k] && CPOOL[k].length)); if (i === undefined) return; const cs = civLook(i); carModel(i, {up: up0(), cos: cs, sv: sv0(), gun: '', idx: 30}).then(md => (CPOOL[i] = CPOOL[i] || []).push({md, cs})).catch(() => {}) }
async function citySpawn(kind, o = {}) {
 const g0 = G; g0.pend++; let i, name, cs, up = up0(), hpK = .4, skill = .5, aggr = .5, gun = '';
 let pre = null; if (kind === 'civ') { const q = pick(CIVS); i = q[0]; name = q[1]; pre = CPOOL[i] && CPOOL[i].pop(); cs = pre ? pre.cs : civLook(i) }
 else if (kind === 'cop') { i = o.big ? 6 : 4; name = o.big ? 'Head Of Parking' : 'Parking Enforcement'; cs = cos0(i); cs.paint = '#f2f2f2'; cs.stripe = 1; cs.roof = 'bar'; cs.front = 'bull'; up.engine = 2; up.tires = 2; up.armor = o.big ? 3 : 1; hpK = o.big ? .9 : .55; skill = .75; aggr = .9 }
 else { i = pick([3, 9, 10, 12]); name = GANGS[o.z][0]; cs = cos0(i); cs.paint = GANGS[o.z][1]; cs.stripe = 2; cs.decal = 'flames'; const t = M.min(3, S.tier); up.engine = t; up.armor = t; up.guns = t; up.tires = 1; hpK = .6 + t * .08; skill = .55 + t * .08; aggr = .7; gun = 'mini' }
 let md; if (pre) md = pre.md; else try { md = await carModel(i, {up, cos: cs, sv: sv0(), gun, idx: 30 + (g0.cars.length % 40)}) } catch (e) { g0.pend--; return null }
 g0.pend--; if (G !== g0) return null; const p = o.at || citySpot(o.minD || 85, o.maxD || 150, kind === 'gang' ? o.z : undefined); if (!p) return null;
 const c = mkCar(i, {name, model: md, up, sv: sv0(), guns: gun ? 1 : 0, gunK: 'mini', col: cs.paint, ai: mkAI({style: 'ram', skill, aggr}), x: p.x, z: p.z, h: p.h});
 c.hp = c.hpMax = c.hpMax * hpK; c[kind] = 1; if (kind === 'gang') c.gz = o.z; if (o.big) c.big = 1; c.ai.P = p.P; c.ai.Q = p.Q; c.ai.cap = kind === 'civ' ? (i === 17 ? 9 : rnd(10, 14)) : 13; c.ai.losT = 0; c.spCD = 1e9; if (kind === 'civ') { c.m *= .55; c.I *= .55 }
 G.cars.push(c); if (kind !== 'civ') tagOne(c); return c }
function cityGone(c) { SC.remove(c.mesh); if (c.tagEl) c.tagEl.remove(); const k = G.cars.indexOf(c); if (k >= 0) G.cars.splice(k, 1); if (G.lock === c) G.lock = null }
function cityThink(c, dt) {
 const a = c.ai, ip = c.inp, T = CT, me = G.me; ip.fire = 0; ip.boost = 0; ip.hb = 0; if (!c.alive) return;
 if (G.state !== 'run') { ip.thr = 0; ip.steer = 0; return }
 const v = M.hypot(c.vx, c.vz), hitMe = c.lastHit && c.lastHit.by === me && G.t - c.lastHit.t < 6;
 if (c.gang && hitMe) c.mad = 1; if (c.cop && hitMe && !G.heat && G.t - c.lastHit.t < .3) cityHeat(1);
 const hostile = me.alive && (c.cop ? G.heat > 0 : c.gang ? (c.mad || (G.gh[c.gz] || 0) >= 2) : 0);
 let gx, gz, cap = a.cap, chase = 0, brake = 0, d = 0;
 if (hostile) { const dx = me.x - c.x, dz = me.z - c.z; d = M.hypot(dx, dz); a.losT -= dt; if (a.losT <= 0) { a.losT = .3; a.los = d < 120 && cityLOS(c.x, c.z, me.x, me.z) }
  if (a.los) { const lead = clamp(d / 25, 0, 1) * a.skill; gx = me.x + me.vx * lead; gz = me.z + me.vz * lead; chase = 1; cap = 99; a.P = null;
   if (d < 7 && c.cop && G.t > (a.sayT || 0)) { a.sayT = G.t + rnd(6, 11); popTxt(c, pick(COPSAY), '#ffd23f') } }
  else { const F = G.flow, w = T.C.NX + 1, n0 = T.nodeAt(c.x, c.z); a.navT = (a.navT || 0) - dt;
   if (F && (!a.tn || a.navT <= 0 || (M.abs(T.nx[a.tn[0]] - c.x) < 9 && M.abs(T.nz[a.tn[1]] - c.z) < 9))) { a.navT = 1.2; let best = n0, bd = F[n0[1] * w + n0[0]]; if (M.abs(T.nx[n0[0]] - c.x) + M.abs(T.nz[n0[1]] - c.z) < 14 || !a.tn) for (const q of T.nbrs(n0[0], n0[1])) { const f = F[q[1] * w + q[0]]; if (f < bd) { bd = f; best = q } } a.tn = best }
   const tn = a.tn || n0; gx = T.nx[tn[0]]; gz = T.nz[tn[1]]; cap = 26; chase = 1; a.P = null } }
 else { // drive the lanes like a citizen
  if (!a.P || !a.Q) { const n0 = T.nodeAt(c.x, c.z), nb = T.nbrs(n0[0], n0[1]); a.P = n0; a.Q = nb.length ? pick(nb) : n0 }
  let ln = cityLane(a.P, a.Q), t = (c.x - ln.ax) * ln.dx + (c.z - ln.az) * ln.dz;
  if (t > ln.l - 7) { const nb = T.nbrs(a.Q[0], a.Q[1]).filter(q => q[0] !== a.P[0] || q[1] !== a.P[1]), nx = nb.length ? pick(nb) : a.P; a.P = a.Q; a.Q = nx; ln = cityLane(a.P, a.Q); t = (c.x - ln.ax) * ln.dx + (c.z - ln.az) * ln.dz }
  const la = clamp(t + 9 + v * .4, 2, ln.l); gx = ln.ax + ln.dx * la; gz = ln.az + ln.dz * la;
  if (hitMe && !c.cop) { cap = 24; ip.boost = 1 }
  else for (const o of G.cars) { if (o === c) continue; const [u, w2] = toLocal(c, o.x, o.z); if (u > 0 && u < 7 + v * .7 + o.L && M.abs(w2) < 1.9) { brake = 1; break } } }
 const ang = angN(M.atan2(-(gz - c.z), gx - c.x) - c.h);
 if (a.rev > 0) { a.rev -= dt; ip.thr = -1; ip.steer = a.revS }
 else { ip.steer = clamp(ang * 2.4, -1, 1); ip.thr = brake ? (v > 1.5 ? -1 : 0) : v > cap ? (v > cap + 3 ? -.5 : 0) : (M.abs(ang) > 1.1 && v > 9 ? .2 : chase ? 1 : .65);
  if (chase && M.abs(ang) > 1.2 && v > 10) ip.hb = 1; if (chase && a.los && M.abs(ang) < .15 && d > 14 && c.tank > 1) ip.boost = 1;
  if (ip.thr > .2 && v < .8) { a.st += dt; if (a.st > 1.1) { a.rev = rnd(.8, 1.3); a.revS = -M.sign(ang || 1); a.st = 0 } } else a.st = M.max(0, a.st - dt) }
 if (hostile && c.gun && a.los && M.abs(ang) < .2 && d < 55 && (a.fireT -= dt) < 1.6) { ip.fire = 1; if (a.fireT < 0) a.fireT = rnd(2.4, 3.6) }
}
function cityHeat(n) { const was = G.heat; G.heat = clamp(G.heat + n, 0, 4); G.heatT = 0; if (G.heat > was) { sub(was ? 'Heat ' + G.heat + ' · more of them coming' : 'Parking Enforcement is after you') } }
function cityPay(n, why) { S.money += n; G.cityCash += n; G.dirty = 1; if (why) feed(`${why} <em>+${fmt(n)}</em>`) }
function cityWreck(c, k) {
 if (!k || !k.me) return;
 G.hitStop = .2;
 if (c.civ) { cityPay(20); cityHeat(1); cityCombo(150, 'WRECK') }
 else if (c.cop) { cityPay(c.big ? 90 : 50); cityHeat(1); cityCombo(250, 'TICKET THIS') }
 else if (c.gang) { const z = c.gz; cityPay(120); cityCombo(300, 'GANG WRECK'); dropSalvage(c, 2); G.gh[z] = (G.gh[z] || 0) + 1; if (G.gh[z] >= 2 && !G.ghSaid[z]) { G.ghSaid[z] = 1; say(GANGS[z][0].toUpperCase() + ' WANT YOU WRECKED', 1.8, 'bad') }
  S.gk[z] = (S.gk[z] || 0) + 1; if (!S.turf.includes(z)) { const left = 8 - S.gk[z];
   if (left <= 0) { S.turf.push(z); cityPay(1500, 'Turf taken: ' + DIST[z]); say('TURF TAKEN', 2.2, 'good'); sub(GANGS[z][0] + ' ran off. ' + DIST[z] + ' is yours'); sfx.rank(); dropSalvage(G.me, 10); for (const o of G.cars) if (o.gang && o.gz === z) { o.gang = 0; o.civ = 1; o.mad = 0 } }
   else if (left <= 3) sub(left + ' more to take ' + DIST[z]) } }
 G.dirty = 1 }
async function cityRespawn() {
 const g0 = G, old = G.me; let md; try { md = await carModel(S.car, {up: S.up[S.car], cos: S.cos[S.car], sv: S.sv[S.car].slice(), ff: S.ff[S.car], gun: 'mini', lo: loOf(S.car), idx: 7}) } catch (e) { return }
 if (G !== g0) return; old.me = false; old.name = 'Your Old Car'; const T = CT, n = T.nodeAt(old.x, old.z), nb = T.nbrs(n[0], n[1]), Q = nb.length ? pick(nb) : n, ln = cityLane(n, Q);
 const me = mkCar(S.car, {me: 1, name: 'You', model: md, up: S.up[S.car], sv: S.sv[S.car].slice(), guns: 1, gunK: 'mini', lo: loOf(S.car), col: S.cos[S.car].paint, x: ln.ax + ln.dx * 12, z: ln.az + ln.dz * 12, h: M.atan2(-ln.dz, ln.dx)});
 G.me = me; G.cars.unshift(me); cityTune(me); G.camYaw = me.h; me.shield = 5; G.heat = 0; G.heatT = 0; G.gh = {}; G.ghSaid = {}; for (const c of G.cars) c.mad = 0; G.respawn = 0; say('BACK ON THE ROAD', 1.8, 'good'); sub('The tow truck dropped you off. Everyone calmed down') }
function cityTune(me) { me.ph = Object.assign({}, me.ph, {vmax: me.ph.vmax * 1.18, acc: me.ph.acc * 1.22}) }
function citySignals(dt) { const T = CT, sg = T && T.sig, me = G.me; if (sg) { const t = G.t % 16, ph = t < 6.5 ? 0 : t < 8 ? 1 : t < 14.5 ? 2 : 3; if (ph !== sg.ph) { sg.ph = ph; const c = new THREE.Color(), on = ['#ff2a1a', '#ffb020', '#3aff6a'], off = ['#3a0c08', '#3a2a08', '#0c3a14'];
   // phase 0: north-south green, east-west red; 1: north-south amber; 2: east-west green; 3: east-west amber
   const lit = ax => ax === 0 ? (ph === 0 ? 2 : ph === 1 ? 1 : 0) : (ph === 2 ? 2 : ph === 3 ? 1 : 0);
   for (const [n, ax, k] of sg.info) sg.lens.setColorAt(n, c.set(lit(ax) === k ? on[k] : off[k])); sg.lens.instanceColor.needsUpdate = true;
   const P = sg.glow.attributes.position, Cc = sg.glow.attributes.color; let q = 0; for (const J of sg.J) for (let f = 0; f < 4; f++) { const ry = f * M.PI / 2, ax = f % 2, k = lit(ax); P.setXYZ(q, J[4] + M.sin(ry) * .4, KERB + 5.48 - k * .37, J[5] + M.cos(ry) * .4); c.set(on[k]); Cc.setXYZ(q, c.r, c.g, c.b); q++ } P.needsUpdate = Cc.needsUpdate = true } }
 if (T && T.vents && me) for (const [x, z] of T.vents) { if ((x - me.x) ** 2 + (z - me.z) ** 2 > 3600 || M.random() > dt * 5) continue; PSMK.add(x + rnd(-.3, .3), .1, z + rnd(-.3, .3), rnd(-.2, .2), rnd(1.2, 2), rnd(-.2, .2), rnd(2.2, 3.4), rnd(.5, .8), 1.4, .86, .86, .88, .26, -.2, .4) } }
function cityRules(dt) { citySignals(dt); cityPoolTop();
 const T = CT, me = G.me; if (T.sky) T.sky.position.set(CAM.position.x, 0, CAM.position.z);
 if (G.cashPick) { cityPay(G.cashPick); G.cashPick = 0 } if (G.cashProp) { cityPay(G.cashProp); G.cashProp = 0 } if (G.cashAir) { cityPay(G.cashAir); G.cashAir = 0 }
 cityArcade(dt);
 if (!me.alive) { if (!G.respawn && G.t - me.deathT > 3.2) { G.respawn = 1; cityRespawn() } return }
 if (G.heat > 0) { G.heatT += dt; if (G.heatT > 25) { G.heat--; G.heatT = 0; if (!G.heat) { say('EVERYONE CALMED DOWN', 1.4, 'good'); for (const c of G.cars) if (c.cop) c.ai.P = null } } }
 G.mgrT -= dt; if (G.mgrT > 0) return; G.mgrT = .5;
 const n0 = T.nodeAt(me.x, me.z); G.flow = cityFlow(n0[0], n0[1]);
 // district signs, and a bonus the first time you find one
 const z = T.zoneAt(me.x, me.z); if (z !== G.zone && z <= 5) { G.zone = z; if (!S.disc.includes(z)) { S.disc.push(z); cityPay(500, 'New district: ' + DIST[z]); sfx.cash() } say(DIST[z].toUpperCase(), 1.6, ''); sub(S.turf.includes(z) ? 'Your turf' : GANGS[z][0] + ' turf') }
 // tidy up what is far behind, then top the streets back up
 for (const c of G.cars.slice()) { if (c === me) continue; const d2 = (c.x - me.x) ** 2 + (c.z - me.z) ** 2; if (c.alive ? d2 > (c.civ ? 190 : 260) ** 2 : (d2 > 130 * 130 || (G.t - c.deathT > 45 && d2 > 55 * 55))) cityGone(c) }
 if (G.pend > 1) return; const live = G.cars.filter(c => c.alive), nCiv = live.filter(c => c.civ).length, cops = live.filter(c => c.cop), wantC = IS_PHONE ? 7 : IS_TAB ? 10 : 13;
 if (cops.length < G.heat) citySpawn('cop', {big: G.heat >= 4 && !cops.some(c => c.big), minD: 60, maxD: 120});
 else if (G.cars.length < wantC + 12 && nCiv < wantC) citySpawn('civ', G.t < 3 ? {minD: 30, maxD: 120} : {});
 G.gT -= .5; if (G.gT <= 0) { G.gT = 2.5; if (z <= 5 && !S.turf.includes(z)) { const n = live.filter(c => c.gang && c.gz === z).length; if (n < ((G.gh[z] || 0) >= 2 ? (IS_PHONE ? 3 : 4) : 2)) citySpawn('gang', {z, minD: 60, maxD: 150}) } }
 cityPropsTick();
 // pick-ups follow you around town
 for (const p of PU) { if ((p.x - me.x) ** 2 + (p.z - me.z) ** 2 < 170 * 170) continue; const s = citySpot(50, 140); if (!s) continue; p.x = s.x; p.z = s.z; p.g.position.set(s.x, 0, s.z); p.t = 0 }
 G.saveT -= .5; if (G.saveT <= 0 && G.dirty) { G.saveT = 15; G.dirty = 0; save() }
}
function cityPickups() { const ks = ['fix', 'fix', 'fix', 'wpn', 'wpn', 'wpn', 'shield', 'sp', 'boost', 'cash']; for (const k of ks) { const s = citySpot(25, 140) || {x: G.me.x + rnd(-30, 30), z: G.me.z}; puMake(k, s.x, s.z) } }
function cityHud() { $('mLeft').textContent = G.heat ? '!'.repeat(G.heat) : 'OK'; $('mLab').textContent = G.heat ? 'Mad' : 'All Good'; $('mTime').textContent = S.turf.length + '/6'; $('mTime').classList.remove('sd'); $('mTL').textContent = 'Turf' }
function cityMini(g) {
 const T = CT, me = G.me, R = 95, s = 62 / R; g.fillStyle = '#0b0c0e'; g.fillRect(0, 0, 124, 124);
 if (T.map) g.drawImage(T.map, (me.x - R - T.bx0) / 2, (me.z - R - T.bz0) / 2, R, R, 0, 0, 124, 124);
 for (const p of PU) if (p.t <= 0) { const x = 62 + (p.x - me.x) * s, y = 62 + (p.z - me.z) * s; if (x < 0 || y < 0 || x > 124 || y > 124) continue; g.fillStyle = PUK[p.k][0]; g.beginPath(); g.arc(x, y, 2.2, 0, 7); g.fill() }
 for (const c of G.cars) { const x = 62 + (c.x - me.x) * s, y = 62 + (c.z - me.z) * s; if (x < -4 || y < -4 || x > 128 || y > 128) continue; g.save(); g.translate(x, y); g.rotate(-c.h);
  g.fillStyle = c.me ? '#ffffff' : !c.alive ? '#555' : c.cop ? (G.heat ? '#ffd23f' : '#c9ccd0') : c.gang ? GANGS[c.gz][1] : '#8a9098';
  if (c.me) { g.beginPath(); g.moveTo(7, 0); g.lineTo(-5, 4.5); g.lineTo(-5, -4.5); g.fill() } else { g.fillRect(-3.5, -2.2, 7, 4.4); if (c.gang || (c.cop && G.heat)) { g.strokeStyle = '#fff'; g.lineWidth = 1; g.strokeRect(-3.5, -2.2, 7, 4.4) } } g.restore() } }
async function startCity(tod) {
 const tok = ++loadTok; audio(); await loadScreen({art: 'city', name: 'Scrap City', mode: 'Free Roam', t: 'Building the streets'}); if (tok !== loadTok) return; clearMatch(); hideAll(); paused = false; $('hud').classList.add('hide'); $('ctl').classList.add('hide');
 try { await parkedLoad() } catch (e) {} await new Promise(r => setTimeout(r, 30)); const A = Object.assign({}, CITY, TOD[tod] || pick([TOD[0], TOD[0], TOD[0], TOD[1], TOD[2]])); buildArena(A);
 for (const k of ['disc', 'turf']) if (!Array.isArray(S[k])) S[k] = []; if (!Array.isArray(S.gk)) S.gk = [0, 0, 0, 0, 0, 0];
 showLoad(.5, 'Parking the traffic'); try { await cityPrewarm(f => showLoad(.5 + f * .2, 'Parking the traffic')) } catch (e) {} if (tok !== loadTok) return;
 showLoad(.72, 'Loading your car'); let md;
 try { md = await carModel(S.car, {up: S.up[S.car], cos: S.cos[S.car], sv: S.sv[S.car].slice(), ff: S.ff[S.car], gun: 'mini', lo: loOf(S.car), idx: 7}) }
 catch (e) { console.error(e); if (tok === loadTok) { hideLoad(); modal('<h2>Could Not Load</h2><p>The cars did not download. Check the connection and try again.</p>'); toTitle() } return }
 if (tok !== loadTok) return; const T = CT, C = T.C;
 G = {mode: 'city', o: {mode: 'city', city: 1}, arena: A, guns: 1, cars: [], t: 0, state: 'run', introT: 0, cd: 0, demo: false, diff: S.q.diff, tier: S.tier, wrecks: 0, dealt: 0, props: 0, wave: 0, waveT: 0, hulks: [], limit: 1e9, sd: 0, lock: null, spawnQ: [], won: 0, ended: 0, me: null,
  pend: 0, heat: 0, heatT: 0, gh: {}, ghSaid: {}, flow: null, mgrT: 0, gT: 0, saveT: 15, zone: -1, cityCash: 0, respawn: 0, onWreck: cityWreck, cmb: {n: 0, t: 0, x: 1, pts: 0}, gey: [], drift: 0};
 const ln = cityLane([C.BX, C.BY], [C.BX + 1, C.BY]);
 G.me = mkCar(S.car, {me: 1, name: 'You', model: md, up: S.up[S.car], sv: S.sv[S.car].slice(), guns: 1, gunK: 'mini', lo: loOf(S.car), col: S.cos[S.car].paint, x: ln.ax + ln.dx * 14, z: ln.az + ln.dz * 14, h: M.atan2(-ln.dz, ln.dx)}); G.cars.push(G.me); cityTune(G.me);
 buildPickups(1); cityProps(); G.camYaw = G.me.h; cam.x = G.me.x - 10; cam.y = 6; cam.z = G.me.z;
 loadDone(); $('app').classList.remove('derby'); $('hud').classList.remove('hide'); $('ctl').classList.remove('hide'); stickLayout(); say('SCRAP CITY', 2.2, ''); sub('Wreck traffic for salvage. Parking Enforcement will get mad'); music('race'); S.st.matches++; save(); tagsBuild();
}

// ---------- arcade layer: smashable streets, mayhem chains, ramps ----------
// Cues: Burnout (boost for risky driving, slow-motion takedowns), Crazy Taxi and Carmageddon (score chains, everything on the kerb breaks), Vigilante 8 (ramps and pick-ups in the road).
PK.hydrant = {r: .32, m: 28, hp: 99, h: .9, geo: mergeGeometries([new THREE.CylinderGeometry(.17, .2, .7, 10).translate(0, .35, 0), new THREE.SphereGeometry(.19, 10, 8).translate(0, .72, 0), new THREE.CylinderGeometry(.08, .08, .5, 8).rotateZ(M.PI / 2).translate(0, .45, 0)]), mat: new THREE.MeshStandardMaterial({color: '#d8261b', metalness: .4, roughness: .45})};
PK.meter = {r: .2, m: 5, hp: 99, h: 1.4, geo: mergeGeometries([new THREE.CylinderGeometry(.04, .04, 1.15, 6).translate(0, .575, 0), new THREE.BoxGeometry(.2, .3, .14).translate(0, 1.28, 0)]), mat: new THREE.MeshStandardMaterial({color: '#4a5058', metalness: .7, roughness: .4})};
PK.mailbox = {r: .4, m: 22, hp: 99, h: 1.2, geo: mergeGeometries([new THREE.BoxGeometry(.6, .8, .5).translate(0, .75, 0), new THREE.CylinderGeometry(.25, .25, .6, 10, 1, false, 0, M.PI).rotateZ(M.PI / 2).rotateY(M.PI / 2).translate(0, 1.15, 0), new THREE.BoxGeometry(.5, .35, .4).translate(0, .18, 0)]), mat: new THREE.MeshStandardMaterial({color: '#2456c8', metalness: .5, roughness: .4})};
PK.bin = {r: .36, m: 9, hp: 99, h: 1, geo: new THREE.CylinderGeometry(.34, .28, .95, 12).translate(0, .475, 0), mat: new THREE.MeshStandardMaterial({color: '#3f7a4a', metalness: .3, roughness: .6})};
PK.sign = {r: .18, m: 6, hp: 99, h: 2.6, geo: mergeGeometries([new THREE.CylinderGeometry(.035, .035, 2.4, 6).translate(0, 1.2, 0), new THREE.BoxGeometry(.06, .6, .6).translate(0, 2.3, 0)]), mat: new THREE.MeshStandardMaterial({color: '#e8e8e8', metalness: .5, roughness: .5})};
// more street furniture: benches, newspaper boxes and planters, each in its real colours (one draw call per kind)
const vcG = parts => mergeGeometries(parts.map(([g, c]) => { g = g.index ? g.toNonIndexed() : g; if (g.attributes.uv) g.deleteAttribute('uv'); const cc = new THREE.Color(c), n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) { a[i * 3] = cc.r; a[i * 3 + 1] = cc.g; a[i * 3 + 2] = cc.b } g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g }));
const vcM = () => new THREE.MeshStandardMaterial({vertexColors: true, metalness: .25, roughness: .7});
PK.bench = {r: .55, m: 40, hp: 99, h: 1, geo: vcG([...[-.22, 0, .22].map(z => [new THREE.BoxGeometry(1.7, .06, .16).translate(0, .46, z), '#9a6a3a']), ...[-.2, .02].map(y => [new THREE.BoxGeometry(1.7, .14, .05).translate(0, .66 + y * 1.4, -.32), '#9a6a3a']), ...[-.72, .72].map(x => [new THREE.BoxGeometry(.07, .46, .62).translate(x, .23, -.02), '#24272c']), ...[-.72, .72].map(x => [new THREE.BoxGeometry(.06, .42, .06).translate(x, .65, -.34), '#24272c'])]), mat: vcM()};
PK.newsbox = {r: .32, m: 18, hp: 99, h: 1.1, geo: vcG([[new THREE.BoxGeometry(.48, .62, .42).translate(0, .62, 0), '#c8261b'], [new THREE.BoxGeometry(.38, .28, .02).translate(0, .72, .215), '#cfe4ee'], [new THREE.BoxGeometry(.5, .06, .44).translate(0, .95, 0), '#9a1a12'], [new THREE.BoxGeometry(.06, .32, .06).translate(-.18, .16, 0), '#24272c'], [new THREE.BoxGeometry(.06, .32, .06).translate(.18, .16, 0), '#24272c'], [new THREE.BoxGeometry(.3, .05, .03).translate(0, .45, .22), '#f2f2f2']]), mat: vcM()};
PK.planter = {r: .6, m: 120, hp: 99, h: 1.3, geo: vcG([[new THREE.BoxGeometry(1.05, .5, 1.05).translate(0, .25, 0), '#a8a49a'], [new THREE.BoxGeometry(.95, .05, .95).translate(0, .5, 0), '#5a3e28'], [new THREE.IcosahedronGeometry(.48, 0).scale(1, .8, 1).translate(0, .82, 0), '#4c9a48'], [new THREE.IcosahedronGeometry(.3, 0).translate(.22, 1.05, .1), '#5aa852']]), mat: Object.assign(vcM(), {flatShading: true})};
PK.planter.mat.needsUpdate = true;
const CPROP = {cone: 14, crate: 9, barrel: 7, hydrant: 7, meter: 16, mailbox: 6, bin: 9, sign: 8, bench: 8, newsbox: 7, planter: 6};
const SMASH = {parked: ['FENDER BENDER', 30], hydrant: ['HYDRANT', 40], meter: ['PARKING METER', 25], mailbox: ['YOU GOT MAIL', 30], bin: ['BIN DAY', 15], sign: ['NO PARKING', 20], cone: ['', 5], crate: ['CRATE', 20], barrel: ['', 10], bench: ['BENCH PRESS', 25], newsbox: ['EXTRA! EXTRA!', 25], planter: ['LANDSCAPING', 20]};
const FACE = {bench: 1, newsbox: 1, mailbox: 1, meter: 1, sign: 1};
function cityPropSpot(k, minD, maxD) { const s = citySpot(minD, maxD); if (!s) return null; const ln = cityLane(s.P, s.Q), half = CT.half(s.P[0], s.P[1], s.Q[0], s.Q[1]), lo = CT.loff(half), road = k === 'cone' || k === 'crate' || k === 'barrel';
 const off = road ? rnd(-lo + .5, half - lo - 1) : half + rnd(.7, CT.SW - .5) - lo, x = s.x - ln.dz * off, z = s.z + ln.dx * off; return citySdf(x, z) > .5 ? {x, z, a: M.atan2(-ln.dz, ln.dx) + (off > 0 ? M.PI : 0)} : null }
// parked cars: the four low-poly town cars from Crumple Zone, instanced, tinted per car, real size (about 4.6 m by 2 m)
let PKD = null;
async function parkedLoad() { if (PKD) return PKD; const J = await fetch('assets/parked.json').then(r => r.json()), b64 = (x, T) => { const b = atob(x), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return new T(u.buffer) };
 const mat = new THREE.MeshStandardMaterial({vertexColors: true, roughness: .45, metalness: .35}); mat.onBeforeCompile = sh => { sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float paint;attribute vec3 itint;').replace('#include <color_vertex>', '#include <color_vertex>\nvColor.rgb*=mix(vec3(1.),itint,paint);') }; mat.customProgramCacheKey = () => 'parked';
 PKD = Object.keys(J).map((n, k) => { const D = J[n], g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(b64(D.p, Float32Array), 3)); const cu = b64(D.c, Uint8Array), cf = new Float32Array(cu.length); for (let i = 0; i < cu.length; i++) cf[i] = cu[i] / 255;
  g.setAttribute('color', new THREE.BufferAttribute(cf, 3)); g.setAttribute('paint', new THREE.BufferAttribute(Float32Array.from(b64(D.k, Uint8Array)), 1)); g.setIndex(new THREE.BufferAttribute(b64(D.i, Uint16Array), 1)); g.rotateY(M.PI / 2); g.computeVertexNormals();
  const key = 'pk' + k; PK[key] = {r: D.W * .47, seg: D.L / 2 - D.W * .47, m: 1100, hp: 99, h: 1.5, geo: g, mat, L: D.L, W: D.W}; return key }); return PKD }
// bays 2.7 m wide and 5.5 m deep, double rows nose to nose with a 6.5 m aisle between pairs
function cityParked() { const out = [], lines = [], T = CT; for (const b of T.blocks) { if (b.kind !== 'lot' && b.kind !== 'gas') continue; const x0 = b.x0 + T.SW + 1, x1 = b.x1 - T.SW - 1, z0 = b.z0 + T.SW + 1, z1 = b.z1 - T.SW - 1, along = x1 - x0 >= z1 - z0, A = along ? x1 - x0 : z1 - z0, D = along ? z1 - z0 : x1 - x0;
  let sd = b.seed + 9; const r = () => (sd = (sd * 16807) % 2147483647) / 2147483647, BW = 2.7, BD = 5.5, AI = 6.5, nb = M.min(b.kind === 'gas' ? 6 : 12, M.floor(A / BW)), u0 = (A - nb * BW) / 2, rows = []; let v = 0;
  // small lots: one double row (gas stations one single row), the rest of the block stays open tarmac
  const maxR = b.kind === 'gas' ? 1 : 4; while (v + BD <= D && rows.length < maxR) { rows.push([v, 1]); v += BD; if (v + BD <= D && rows.length < maxR) { rows.push([v, -1]); v += BD } v += AI }
  const P = (u, w) => along ? [x0 + u, z0 + w] : [x0 + w, z0 + u];
  for (const [v0, dir] of rows) { for (let k = 0; k <= nb; k++) { const [ax, az] = P(u0 + k * BW, v0), [bx, bz] = P(u0 + k * BW, v0 + BD); lines.push([ax, az, bx, bz]) }
   for (let k = 0; k < nb; k++) { if (r() < .25) continue; const [cx, cz] = P(u0 + (k + .5) * BW, v0 + BD / 2), hd = (along ? -M.PI / 2 : 0) + (r() < .5 ? 0 : M.PI) + (r() - .5) * .06; out.push({x: cx + (r() - .5) * .2, z: cz + (r() - .5) * .3, a: hd}) } } }
 return {out, lines} }
function cityProps() {
 for (const k in PIM) SC.remove(PIM[k]); PROPS.length = 0; const sc = IS_PHONE ? .7 : 1;
 for (const k in CPROP) { const n = M.round(CPROP[k] * sc), d = PK[k], im = new THREE.InstancedMesh(d.geo, d.mat, n); im.castShadow = true; im.instanceMatrix.setUsage(THREE.DynamicDrawUsage); im.frustumCulled = false; PIM[k] = im; SC.add(im);
  for (let ix = 0; ix < n; ix++) { const s = cityPropSpot(k, 12, 150) || {x: 1e5, z: 1e5}; PROPS.push({k, ix, x: s.x, z: s.z, y: cityH(s.x, s.z), vx: 0, vz: 0, vy: 0, a: s.a !== undefined && FACE[k] ? s.a : rnd(TAU), w: 0, tx: 0, tz: 0, r: d.r, m: d.m, hp: d.hp, on: s.x < 9e4 ? 1 : 0, air: 0, lit: 0, moved: 1}) } }
 if (PKD) { const {out} = cityParked(), pc = ['#c41c12', '#2456c8', '#e8e8e8', '#16181b', '#7a8088', '#3f7a4a', '#d8c070', '#8a4a2a', '#b8bcc4', '#3a3f6a', '#6a1a1a', '#f2f2f2'], cc = new THREE.Color(), byK = {};
  // only the parked cars near you are real: a fixed number of slots per model, handed to the closest cars as you drive
  const NS = IS_PHONE ? 10 : IS_PC && !WEAK ? 22 : 16;
  for (const p of out) { const k = PKD[(M.random() * PKD.length) | 0]; (byK[k] = byK[k] || []).push(p) }
  for (const k in byK) { const d = PK[k], L = byK[k], g = d.geo.clone(), tint = new Float32Array(NS * 3); for (let i = 0; i < NS; i++) { cc.set(pick(pc)); tint[i * 3] = cc.r; tint[i * 3 + 1] = cc.g; tint[i * 3 + 2] = cc.b }
   g.setAttribute('itint', new THREE.InstancedBufferAttribute(tint, 3)); const im = new THREE.InstancedMesh(g, d.mat, NS); im.castShadow = true; im.receiveShadow = true; im.instanceMatrix.setUsage(THREE.DynamicDrawUsage); im.frustumCulled = false; PIM[k] = im; SC.add(im);
   _o3.scale.set(0, 0, 0); _o3.updateMatrix(); for (let i = 0; i < NS; i++) im.setMatrixAt(i, _o3.matrix); im.userData.free = [...Array(NS).keys()];
   for (const p of L) PROPS.push({col: (cc.set(pick(pc)), [cc.r, cc.g, cc.b]), k, sm: 'parked', ix: -1, x: p.x, z: p.z, x0: p.x, z0: p.z, a0: p.a, y: 0, vx: 0, vz: 0, vy: 0, a: p.a, w: 0, tx: 0, tz: 0, r: d.r, seg: d.seg, m: d.m, hp: 30, on: 0, air: 0, lit: 0, moved: 0, fix: 1}) }
  cityParkSlots(1) }
 propDraw(1) }
function citySmash(p, hit) { if (p.hitT && G.t - p.hitT < 2) return; p.hitT = G.t; const q = SMASH[p.sm || p.k]; if (!q) return; cityCombo(q[1], q[0]);
 if (p.k === 'hydrant') { G.gey.push({x: p.x0 ?? p.x, z: p.z0 ?? p.z, t: 7}); fx('thud', .7) } else if (p.k === 'meter') { for (let n = 0; n < 8; n++) PADD.add(p.x, 1.2, p.z, rnd(-3, 3), rnd(3, 7), rnd(-3, 3), .7, .22, 0, 1, .85, .3, 1, 12, 1); G.meters = (G.meters || 0) + 1; cityPay(5); if (G.meters % 6 === 0) cityHeat(1) }
 else if (p.k === 'newsbox') for (let n = 0; n < 14; n++) PADD.add(p.x, 1, p.z, rnd(-4, 4), rnd(3, 8), rnd(-4, 4), 1.4, .32, 0, .95, .95, .9, 1, 6, 1.5)
 else if (p.k === 'planter') for (let n = 0; n < 10; n++) PADD.add(p.x, .8, p.z, rnd(-3, 3), rnd(2, 5), rnd(-3, 3), .8, .25, 0, .35, .6, .25, 1, 12, 1)
 else if (p.k === 'mailbox') for (let n = 0; n < 10; n++) PADD.add(p.x, 1, p.z, rnd(-4, 4), rnd(3, 8), rnd(-4, 4), 1.1, .3, 0, 1, 1, 1, 1, 7, 1.5) }
// one chain of mayhem: every stunt adds to it and tops up the boost; let it run out and it pays
function cityCombo(pts, label) { const C = G.cmb; C.n++; C.t = 4.5; C.x = M.min(10, 1 + (C.n / 3 | 0)); C.pts += pts * C.x; const me = G.me; me.tank = M.min(me.ph.tank, me.tank + me.ph.tank * (pts >= 100 ? .5 : .14)); if (label) popTxt(me, label + ' +' + pts * C.x, '#ffd23f'); C.dirty = 1 }
function cityComboStep(dt) { const C = G.cmb, el = $('cmb'); if (C.n) { C.t -= dt; if (C.t <= 0) { const pay = M.round(C.pts / 10) * 10; if (C.n >= 3) { cityPay(pay); say('MAYHEM ' + fmt(pay), 1.4, 'good'); dropSalvage(G.me, M.min(6, pay / 400 | 0)); if (pay >= 400) sfx.cash() } else cityPay(pay); C.n = 0; C.pts = 0; C.x = 1; C.dirty = 1 } }
 if (C.dirty || C.n) { C.dirty = 0; el.classList.toggle('hide', C.n < 2); if (C.n >= 2) { $('cmbX').textContent = 'x' + C.x; $('cmbP').textContent = M.round(C.pts).toLocaleString('en-CA'); $('cmbT').style.transform = `scaleX(${clamp(C.t / 4.5, 0, 1)})` } } }
function cityArcade(dt) { // every frame: near misses, drifts, geysers, punted traffic
 const me = G.me, v = M.hypot(me.vx, me.vz); cityComboStep(dt); if (!me.alive) return;
 for (const c of G.cars) { if (c === me || !c.alive) continue; const d2 = (c.x - me.x) ** 2 + (c.z - me.z) ** 2;
  if (c.lastHit && c.lastHit.by === me && c.lastHit.how !== 'gun' && c.lastHit.t !== c.puntT && G.t - c.lastHit.t < .05 && v > 9 && c.civ) { c.puntT = c.lastHit.t; c.vy = 4 + v * .22; c.air = 1; c.airT = 0; c.w += rnd(-5, 5); const f = fwd(me, _f); c.vx += f.x * v * .5; c.vz += f.z * v * .5; cityCombo(30, 'PUNT'); shake(.4) }
  if (c.nm) { if (G.t - c.nm > .4) { if (!(c.lastHit && c.lastHit.by === me && c.lastHit.t >= c.nm) && !(me.lastHit && me.lastHit.by === c && me.lastHit.t >= c.nm)) cityCombo(25, 'NEAR MISS'); c.nm = 0; c.nmT = G.t } }
  else if (d2 < 21 && v > 15 && G.t - (c.nmT || -9) > 4 && M.hypot(c.vx - me.vx, c.vz - me.vz) > 9) c.nm = G.t }
 const s = side(me, _s), vs = M.abs(me.vx * s.x + me.vz * s.z); if (vs > 5.5 && v > 10 && !me.air) { G.drift += dt; if (G.drift > 1) { G.drift = 0; cityCombo(20, 'DRIFT') } } else G.drift = M.max(0, G.drift - dt * 2);
 if (me.air && me.airT > .9 && !me.airPaid) { me.airPaid = 1; cityCombo(100, 'BIG AIR') } if (!me.air) me.airPaid = 0;
 for (let i = G.gey.length - 1; i >= 0; i--) { const g = G.gey[i]; g.t -= dt; if (g.t <= 0) { G.gey.splice(i, 1); continue } if (camDist2(g.x, g.z) < 110 * 110) for (let n = 0; n < 3; n++) PADD.add(g.x + rnd(-.1, .1), .4, g.z + rnd(-.1, .1), rnd(-1.2, 1.2), rnd(11, 15) * M.min(1, g.t), rnd(-1.2, 1.2), 1.3, .5, .6, .7, .88, 1, .55, 14, .3) }
}
function cityParkSlots(all) { const me = G && G.me; if (!me) return; const byK = {};
 for (const p of PROPS) if (p.fix) { p.d2 = (p.x - me.x) ** 2 + (p.z - me.z) ** 2; (byK[p.k] = byK[p.k] || []).push(p) }
 for (const k in byK) { const im = PIM[k], NS = im.count, L = byK[k].sort((a, b) => a.d2 - b.d2), keep = new Set(L.slice(0, NS));
  for (const p of L) if (p.on && !keep.has(p)) { im.userData.free.push(p.ix); _o3.scale.set(0, 0, 0); _o3.updateMatrix(); im.setMatrixAt(p.ix, _o3.matrix); Object.assign(p, {on: 0, ix: -1, x: p.x0, z: p.z0, a: p.a0, y: 0, vx: 0, vz: 0, vy: 0, w: 0, tx: 0, air: 0, hitT: 0, hp: 30, burnt: 0, fuse: undefined, by: null}) }
  for (const p of keep) if (!p.on && im.userData.free.length) { p.ix = im.userData.free.pop(); p.on = 1; p.moved = 1; parkTint(p) }
  im.instanceMatrix.needsUpdate = true } }
function cityPropsTick() { cityParkSlots(); const me = G.me; let moved = 0; for (const p of PROPS) { const d2 = (p.x - me.x) ** 2 + (p.z - me.z) ** 2; if (p.fix) continue; if (d2 < (p.on && !p.hitT ? 165 : 70) ** 2) continue; const s = cityPropSpot(p.k, 60, 150); if (!s) continue; Object.assign(p, {x: s.x, z: s.z, x0: s.x, z0: s.z, y: cityH(s.x, s.z), vx: 0, vz: 0, vy: 0, w: 0, tx: 0, air: 0, lit: 0, on: 1, hitT: 0, moved: 1, a: s.a !== undefined && FACE[p.k] ? s.a : rnd(TAU)}); if (++moved > 6) break } }
// jump ramps in the right-hand lane of the long streets, the same ones every visit
function cityRamps() { const T = CT, C = T.C, out = []; let sd = 7771; const sr = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
 for (let t = 0; t < 400 && out.length < 16; t++) { const i = sr() * (C.NX + 1) | 0, j = sr() * (C.NY + 1) | 0, nb = T.nbrs(i, j); if (!nb.length) continue; const Q = nb[sr() * nb.length | 0], ln = cityLane([i, j], Q); if (ln.l < 55 || j === C.JC || Q[1] === C.JC + 1 && j === C.JC) continue; const x = ln.ax + ln.dx * ln.l * .5, z = ln.az + ln.dz * ln.l * .5; if (out.some(r => (r[0] - x) ** 2 + (r[1] - z) ** 2 < 90 * 90) || M.hypot(x - T.nx[C.BX], z - T.nz[C.BY]) < 40) continue; out.push([x, z, M.atan2(-ln.dz, ln.dx), 5, 9, 1.5]) }
 return out }
function cityRampMeshes(A) { const rampM = new THREE.MeshStandardMaterial({side: THREE.DoubleSide, map: hazTex(), roughness: .8});
 for (const r of A.ramps) { const w = r[3] / 2, l = r[4] / 2, up = l * .5, hh = r[5], pos = [], uv = [], idx = [], v0 = (u, y, v, uu, vv) => { pos.push(u, y, v); uv.push(uu, vv); return pos.length / 3 - 1 };
  const a = v0(-l, .01, -w, 0, 0), b = v0(up, hh, -w, 1, 0), c = v0(-l, .01, w, 0, 2), d = v0(up, hh, w, 1, 2); idx.push(a, c, b, b, c, d); const e = v0(up, hh, -w, 0, 0), f = v0(l, .01, -w, .5, 0), g2 = v0(up, hh, w, 0, 2), h2 = v0(l, .01, w, .5, 2); idx.push(e, g2, f, f, g2, h2);
  for (const s of [-1, 1]) { const p0 = v0(-l, 0, s * w, 0, 0), p1 = v0(up, hh, s * w, .5, .3), p2 = v0(l, 0, s * w, 1, 0); if (s < 0) idx.push(p0, p1, p2); else idx.push(p0, p2, p1) }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setIndex(idx); geo.computeVertexNormals(); const m = new THREE.Mesh(geo, rampM); m.position.set(r[0], 0, r[1]); m.rotation.y = r[2]; m.castShadow = m.receiveShadow = true; ARG.add(m) } }
// shopfronts along the street and billboards on the roofs
const SHOPS = ['DENT CITY', 'GRAVY-TEK', 'NAP KING', 'HONK SYSTEMS', 'SOGGY TOAST', 'MEAT TORNADO', 'BUMPER BOYS', 'CHAIR WAX', 'PIZZA?', 'TIRES TIRES TIRES', 'USED SOUP', 'BIG SAUCE', 'KEYS CUT BADLY', 'DONUTS', 'CRUNCHO', 'TURBO DINGUS'];
// the city's static scenery uses a cheaper lighting model: buildings fill most of the screen downtown, and the realistic
// metal-and-roughness shader worked out every moving light (flashes, explosions, pickups) for every pixel of every wall
// the cheaper shader ignores the sky light (the room environment) that lit the old one; add a matching ambient back so nothing goes dark
const CAMB = {value: new THREE.Color(1, 1, 1)};
function cityCheap(root) { const done = new Map(); CAMB.value.setScalar((SC.environmentIntensity ?? 1) * .62);
 const amb = sh => { sh.uniforms.uCAmb = CAMB; sh.fragmentShader = sh.fragmentShader.replace('void main() {', 'uniform vec3 uCAmb;\nvoid main() {').replace('#include <lights_fragment_maps>', '#include <lights_fragment_maps>\nirradiance += uCAmb;') };
 root.traverse(o => { if (!o.isMesh || o.userData.keepMat) return; const one = m => { if (!m || m.type !== 'MeshStandardMaterial') return m; if (done.has(m)) return done.get(m);
  const n = new THREE.MeshLambertMaterial({color: m.color, map: m.map, emissive: m.emissive, emissiveMap: m.emissiveMap, emissiveIntensity: m.emissiveIntensity, vertexColors: m.vertexColors, side: m.side, transparent: m.transparent, opacity: m.opacity, alphaTest: m.alphaTest, depthWrite: m.depthWrite, flatShading: m.flatShading, polygonOffset: m.polygonOffset, polygonOffsetFactor: m.polygonOffsetFactor, polygonOffsetUnits: m.polygonOffsetUnits, fog: m.fog});
  const ob = m.onBeforeCompile !== THREE.Material.prototype.onBeforeCompile ? m.onBeforeCompile : null; n.onBeforeCompile = (sh, r) => { if (ob) ob(sh, r); amb(sh) }; const ck = 'amb' + (ob ? ob.toString() : ''); n.customProgramCacheKey = () => ck; done.set(m, n); return n }; o.material = Array.isArray(o.material) ? o.material.map(one) : one(o.material) }) }
function cityDress(A) { const T = CT, night = A.night;
 const sp = [], su = [], si = [], bp = [], bu = [], bi = [];
 for (const b of T.blds) { if (b.ty === 'ware') continue; const e = .06, x0 = b.x0 - e, x1 = b.x1 + e, z0 = b.z0 - e, z1 = b.z1 + e;
  if (M.random() < .16 && b.h > 9) { const hz = M.random() < .5, n = bp.length / 3, w = M.min(11, (hz ? b.x1 - b.x0 : b.z1 - b.z0) - 2), cx = (b.x0 + b.x1) / 2, cz = (b.z0 + b.z1) / 2, y = b.h + 1, u0 = M.random(), u1 = u0 + w / 44, ed = M.random() < .5 ? -1 : 1;
   if (hz) { const z = ed > 0 ? b.z1 - .3 : b.z0 + .3; bp.push(cx - w / 2, y, z, cx + w / 2, y, z, cx - w / 2, y + 3.4, z, cx + w / 2, y + 3.4, z) } else { const x = ed > 0 ? b.x1 - .3 : b.x0 + .3; bp.push(x, y, cz - w / 2, x, y, cz + w / 2, x, y + 3.4, cz - w / 2, x, y + 3.4, cz + w / 2) }
   bu.push(u0, 0, u1, 0, u0, 1, u1, 1); bi.push(n, n + 1, n + 2, n + 2, n + 1, n + 3) } }
 const mk = (P, U, I, mat) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals(); const m = new THREE.Mesh(g, mat); m.receiveShadow = true; ARG.add(m) };
 cityShops(A);
 const bt = bannerTex(A); bt.wrapS = THREE.RepeatWrapping; mk(bp, bu, bi, new THREE.MeshStandardMaterial({map: bt, side: THREE.DoubleSide, roughness: .6, emissiveMap: bt, emissive: '#ffffff', emissiveIntensity: night ? .9 : A.lamps ? .5 : .1})) }
