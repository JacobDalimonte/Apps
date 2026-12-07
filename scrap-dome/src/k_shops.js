// ================= STOREFRONTS: 16 kinds of shop x 4 looks, drawn once into a day atlas and a night (lit) atlas =================
// every 7 m of ground floor gets its own cell, so no two neighbours match; awnings and hanging signs are real 3D pieces
const SHOPK = [
 {k: 'diner', n: ['EAT', 'GREASY SPOON', 'MEL\'S', 'ALL DAY EGGS'], wall: 'tile', neon: '#ff3b4a'},
 {k: 'laundry', n: ['SPIN CITY', 'SUDS', 'COIN WASH', 'LINT KING'], wall: 'stucco', neon: '#3ad0ff'},
 {k: 'pawn', n: ['PAWN', 'CASH 4 STUFF', 'GOLD BUY', 'LOANS'], wall: 'brick', neon: '#ffd23f'},
 {k: 'pizza', n: ['PIZZA?', 'SLICE', 'BIG SAUCE', 'CHEESE CO'], wall: 'brick', neon: '#ff8a2a'},
 {k: 'garage', n: ['TIRES TIRES TIRES', 'DENT CITY', 'BUMPER BOYS', 'OIL & LUBE'], wall: 'concrete', neon: '#ffb020'},
 {k: 'cafe', n: ['BEAN THERE', 'ESPRESSO', 'MUG LIFE', 'DRIP'], wall: 'wood', neon: '#ffe0a0'},
 {k: 'boarded', n: ['', 'CLOSED', 'FOR LEASE', 'NO'], wall: 'brick', neon: '#888888'},
 {k: 'corner', n: ['24/7', 'CORNER MART', 'SNAX', 'LOTTO'], wall: 'stucco', neon: '#3aff8a'},
 {k: 'barber', n: ['BARBER', 'FADE CITY', 'CLIP JOINT', 'SHAVES'], wall: 'tile', neon: '#ff3bd0'},
 {k: 'tattoo', n: ['INK', 'TATTOO', 'NEEDLE', 'FLASH'], wall: 'concrete', neon: '#c04bff'},
 {k: 'tv', n: ['HONK SYSTEMS', 'TV & HI-FI', 'GRAVY-TEK', 'REPAIRS'], wall: 'stucco', neon: '#2fe0ff'},
 {k: 'donut', n: ['DONUTS', 'HOLE FOODS', 'GLAZED', 'SPRINKLE'], wall: 'tile', neon: '#ff7ab8'},
 {k: 'bar', n: ['BAR', 'LAST CALL', 'DIVE', 'THE PIT'], wall: 'brick', neon: '#ff4a3a'},
 {k: 'florist', n: ['FLOWERS', 'PETALS', 'GROW', 'FERN GULLY'], wall: 'wood', neon: '#6aff6a'},
 {k: 'bank', n: ['BANK', 'TRUST CO', 'NAP KING', 'MEAT TORNADO'], wall: 'marble', neon: '#ffe8a0'},
 {k: 'arcade', n: ['ARCADE', 'GAME ON', 'TURBO DINGUS', 'HI SCORE'], wall: 'concrete', neon: '#ff3bd0'}];
const SHW = 256, SHH = 136, SHC = 8, SHR = 8;   // cell size in pixels, cells per row, rows
let SHOPTX = null;
function shopAtlas() { if (SHOPTX) return SHOPTX;
 const mk = () => { const c = document.createElement('canvas'); c.width = SHW * SHC; c.height = SHH * SHR; return c }, day = mk(), lit = mk(), g = day.getContext('2d'), e = lit.getContext('2d');
 e.fillStyle = '#000'; e.fillRect(0, 0, lit.width, lit.height);
 for (let i = 0; i < SHC * SHR; i++) { const t = SHOPK[i % 16], v = i / 16 | 0, x = (i % SHC) * SHW, y = (i / SHC | 0) * SHH; let sd = i * 977 + 13; const r = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
  g.save(); g.beginPath(); g.rect(x, y, SHW, SHH); g.clip(); e.save(); e.beginPath(); e.rect(x, y, SHW, SHH); e.clip();
  shopCell(g, e, x, y, t, v, r); g.restore(); e.restore() }
 const T = c => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t };
 return SHOPTX = {day: T(day), lit: T(lit)} }
function shopCell(g, e, x, y, t, v, r) {
 const W = SHW, H = SHH, hue = (v * 83 + t.k.length * 37) % 360, nc = t.neon, name = t.n[v];
 // wall
 const wallC = {brick: `hsl(${10 + v * 6},${38 + v * 6}%,${30 + v * 4}%)`, tile: `hsl(${hue},${20 + v * 8}%,${70 - v * 6}%)`, stucco: `hsl(${(hue + 30) % 360},${18 + v * 4}%,${62 - v * 5}%)`, concrete: `hsl(210,${4 + v * 2}%,${46 + v * 4}%)`, wood: `hsl(${25 + v * 4},${40}%,${28 + v * 5}%)`, marble: `hsl(40,${10}%,${78 - v * 4}%)`}[t.wall];
 g.fillStyle = wallC; g.fillRect(x, y, W, H);
 if (t.wall === 'brick') { g.fillStyle = '#00000026'; for (let yy = 0; yy < H; yy += 7) { g.fillRect(x, y + yy, W, 1.2); for (let xx = (yy / 7 % 2) * 9; xx < W; xx += 18) g.fillRect(x + xx, y + yy, 1.2, 7) } for (let k = 0; k < 40; k++) { g.fillStyle = `rgba(${r() < .5 ? '0,0,0' : '255,255,255'},.07)`; g.fillRect(x + r() * W, y + r() * H, 17, 6) } }
 else if (t.wall === 'tile') { g.fillStyle = '#ffffff30'; for (let yy = 0; yy < H; yy += 10) g.fillRect(x, y + yy, W, 1); for (let xx = 0; xx < W; xx += 10) g.fillRect(x + xx, y, 1, H) }
 else if (t.wall === 'wood') { g.fillStyle = '#00000030'; for (let xx = 0; xx < W; xx += 12) g.fillRect(x + xx, y, 2, H) }
 else if (t.wall === 'marble') { g.strokeStyle = '#0000001a'; for (let k = 0; k < 12; k++) { g.beginPath(); g.moveTo(x + r() * W, y); g.bezierCurveTo(x + r() * W, y + H * .3, x + r() * W, y + H * .6, x + r() * W, y + H); g.stroke() } g.fillStyle = '#ffffff40'; for (const cx of [10, W - 22]) g.fillRect(x + cx, y + 36, 12, H - 36) }
 else { for (let k = 0; k < 60; k++) { g.fillStyle = `rgba(0,0,0,${r() * .08})`; g.fillRect(x + r() * W, y + r() * H, r() * 30, r() * 10) } }
 // grime at the bottom, a kick plate
 const gr = g.createLinearGradient(0, y + H - 26, 0, y + H); gr.addColorStop(0, '#0000'); gr.addColorStop(1, '#0006'); g.fillStyle = gr; g.fillRect(x, y + H - 26, W, 26);
 // window and door
 const wx = x + 14, wy = y + 46, ww = W - 84, wh = H - 64, dx = x + W - 58, dw = 40;
 const glass = (X, Y, w2, h2, lit2) => { const q = g.createLinearGradient(X, Y, X + w2, Y + h2); q.addColorStop(0, '#2a3a48'); q.addColorStop(.5, '#3e5466'); q.addColorStop(1, '#1e2a34'); g.fillStyle = q; g.fillRect(X, Y, w2, h2); g.fillStyle = '#ffffff22'; g.beginPath(); g.moveTo(X + w2 * .15, Y); g.lineTo(X + w2 * .35, Y); g.lineTo(X + w2 * .05, Y + h2); g.lineTo(X - w2 * .15 + 1, Y + h2); g.fill(); if (lit2) { e.fillStyle = lit2; e.fillRect(X, Y, w2, h2) } };
 const frame = (X, Y, w2, h2, c = '#1a1c20') => { g.strokeStyle = c; g.lineWidth = 3; g.strokeRect(X, Y, w2, h2) };
 if (t.k === 'boarded') { g.fillStyle = '#8a6a44'; for (let k = 0; k < 6; k++) { g.fillStyle = `hsl(30,${30 + r() * 10}%,${36 + r() * 12}%)`; g.fillRect(wx + k * ww / 6, wy, ww / 6 - 1, wh) } g.fillStyle = '#2a2420'; g.fillRect(dx, wy - 6, dw, H - wy + y + 6);
  for (let k = 0; k < 4; k++) { g.strokeStyle = ['#ff3bd0', '#3aff8a', '#2fe0ff', '#ffd23f'][(k + v) % 4]; g.lineWidth = 3; g.beginPath(); g.moveTo(wx + r() * ww, wy + r() * wh); for (let s = 0; s < 5; s++) g.lineTo(wx + r() * ww, wy + r() * wh); g.stroke() }
  for (let k = 0; k < 3; k++) { g.fillStyle = `hsl(${r() * 360},50%,70%)`; g.save(); g.translate(wx + r() * ww, y + 10 + r() * 20); g.rotate(r() - .5); g.fillRect(-10, -8, 20, 16); g.restore() } }
 else if (t.k === 'garage') { g.fillStyle = '#9aa0a8'; g.fillRect(wx - 4, wy - 6, ww + 8, H - wy + y + 6); g.fillStyle = '#0000002a'; for (let yy = wy - 6; yy < y + H; yy += 6) g.fillRect(wx - 4, yy, ww + 8, 2); g.fillStyle = '#ffb020'; for (let k = 0; k < 6; k++) { g.fillStyle = k % 2 ? '#16181b' : '#ffb020'; g.fillRect(wx - 4 + k * (ww + 8) / 6, wy - 12, (ww + 8) / 6, 6) } g.fillStyle = '#2a2420'; g.fillRect(dx, wy, dw, H - wy + y); glass(dx + 6, wy + 6, dw - 12, 22, '#ffd08a') }
 else {
  const lc = {diner: '#ffe0b0', laundry: '#d8f0ff', pawn: '#ffe9a0', pizza: '#ffb070', cafe: '#ffd8a0', corner: '#e8ffe0', barber: '#ffe8f0', tattoo: '#b070ff', tv: '#8ad8ff', donut: '#ffd0e0', bar: '#ff9a60', florist: '#e8ffd0', bank: '#fff0c8', arcade: '#ff6ad8'}[t.k];
  glass(wx, wy, ww, wh, lc); g.fillStyle = '#2a2420'; g.fillRect(dx, wy - 6, dw, H - wy + y + 6); glass(dx + 5, wy, dw - 10, wh * .55, lc); g.fillStyle = '#d8b040'; g.fillRect(dx + dw - 9, wy + wh * .62, 3, 7);
  // what is in the window
  const ins = (f) => { g.save(); g.beginPath(); g.rect(wx, wy, ww, wh); g.clip(); f(); g.restore() };
  ins(() => {
   if (t.k === 'diner') { g.fillStyle = '#d8d8d8'; g.fillRect(wx, wy + wh * .55, ww, 6); for (let k = 0; k < 6; k++) { g.fillStyle = '#c41c12'; g.beginPath(); g.arc(wx + 12 + k * ww / 6, wy + wh * .55 + 14, 6, 0, 7); g.fill(); g.fillStyle = '#ccc'; g.fillRect(wx + 11 + k * ww / 6, wy + wh * .55 + 18, 2, 20) } }
   else if (t.k === 'laundry') for (let k = 0; k < 5; k++) { const cx = wx + 16 + k * ww / 5; g.fillStyle = '#e8eef4'; g.fillRect(cx - 13, wy + wh - 34, 26, 32); g.fillStyle = '#3a6a9a'; g.beginPath(); g.arc(cx, wy + wh - 18, 9, 0, 7); g.fill(); g.strokeStyle = '#aab'; g.lineWidth = 2; g.stroke() }
   else if (t.k === 'pawn') { g.strokeStyle = '#1a1c20'; g.lineWidth = 3; for (let xx = wx + 8; xx < wx + ww; xx += 12) { g.beginPath(); g.moveTo(xx, wy); g.lineTo(xx, wy + wh); g.stroke() } g.fillStyle = '#ffd23f'; for (let k = 0; k < 4; k++) { g.beginPath(); g.arc(wx + 20 + k * 36, wy + wh - 14, 7, 0, 7); g.fill() } }
   else if (t.k === 'pizza') { g.fillStyle = '#5a3a2a'; g.beginPath(); g.arc(wx + ww * .5, wy + wh, wh * .7, Math.PI, 0); g.fill(); g.fillStyle = '#ff7a1a'; g.beginPath(); g.arc(wx + ww * .5, wy + wh, wh * .35, Math.PI, 0); g.fill(); e.fillStyle = '#ff7a1a'; e.beginPath(); e.arc(wx + ww * .5, wy + wh, wh * .35, Math.PI, 0); e.fill() }
   else if (t.k === 'cafe') { for (let k = 0; k < 3; k++) { const cx = wx + 22 + k * ww / 3; g.fillStyle = '#3a2a1a'; g.fillRect(cx - 12, wy + wh - 22, 24, 3); g.fillRect(cx - 1, wy + wh - 22, 2, 20) } g.strokeStyle = '#1a1c20'; g.lineWidth = 3; g.beginPath(); g.moveTo(wx + ww / 2, wy); g.lineTo(wx + ww / 2, wy + wh); g.moveTo(wx, wy + wh * .4); g.lineTo(wx + ww, wy + wh * .4); g.stroke() }
   else if (t.k === 'corner') { for (let k = 0; k < 5; k++) { g.fillStyle = `hsl(${r() * 360},70%,${50 + r() * 20}%)`; g.fillRect(wx + 4 + k * ww / 5, wy + 4 + r() * 10, ww / 5 - 6, wh * .55) } g.fillStyle = '#16181b'; g.fillRect(wx + ww - 44, wy + wh - 22, 40, 18); g.fillStyle = '#3aff8a'; g.font = '700 12px Arial'; g.fillText('OPEN', wx + ww - 41, wy + wh - 8); e.fillStyle = '#3aff8a'; e.font = '700 12px Arial'; e.fillText('OPEN', wx + ww - 41, wy + wh - 8) }
   else if (t.k === 'barber') { for (let k = 0; k < 3; k++) { const cx = wx + 24 + k * ww / 3; g.fillStyle = '#8a1a1a'; g.fillRect(cx - 9, wy + wh - 30, 18, 16); g.fillStyle = '#ccc'; g.fillRect(cx - 1, wy + wh - 14, 2, 14); g.fillStyle = '#ffffff50'; g.fillRect(cx - 14, wy + 6, 28, 22) } }
   else if (t.k === 'tattoo') { g.fillStyle = '#0a0a10'; g.fillRect(wx, wy, ww, wh); e.strokeStyle = nc; e.lineWidth = 3; e.beginPath(); for (let k = 0; k < 10; k++) { const a = k / 10 * 6.28, rr = k % 2 ? 10 : 22; e.lineTo(wx + ww / 2 + Math.cos(a) * rr, wy + wh / 2 + Math.sin(a) * rr) } e.closePath(); e.stroke(); g.strokeStyle = nc; g.lineWidth = 2; g.stroke() }
   else if (t.k === 'tv') for (let k = 0; k < 6; k++) { const cx = wx + 6 + (k % 3) * ww / 3, cy = wy + 6 + (k / 3 | 0) * wh / 2; g.fillStyle = '#111'; g.fillRect(cx, cy, ww / 3 - 10, wh / 2 - 10); const c2 = `hsl(${r() * 360},70%,60%)`; g.fillStyle = c2; g.fillRect(cx + 3, cy + 3, ww / 3 - 16, wh / 2 - 16); e.fillStyle = c2; e.fillRect(cx + 3, cy + 3, ww / 3 - 16, wh / 2 - 16) }
   else if (t.k === 'donut') { g.fillStyle = '#e8d8c8'; for (const sy of [.45, .8]) g.fillRect(wx, wy + wh * sy, ww, 4); for (let k = 0; k < 14; k++) { g.fillStyle = ['#ff7ab8', '#8a4a2a', '#ffd8a0', '#fff'][k % 4]; g.beginPath(); g.arc(wx + 10 + (k % 7) * ww / 7, wy + wh * (k < 7 ? .45 : .8) - 6, 6, 0, 7); g.fill(); g.fillStyle = '#e8d8c8'; g.beginPath(); g.arc(wx + 10 + (k % 7) * ww / 7, wy + wh * (k < 7 ? .45 : .8) - 6, 2, 0, 7); g.fill() } }
   else if (t.k === 'bar') { g.fillStyle = '#120a06'; g.fillRect(wx, wy, ww, wh); e.fillStyle = '#000'; e.fillRect(wx, wy, ww, wh); for (let k = 0; k < 7; k++) { const c2 = ['#7a3a1a', '#3a6a2a', '#d8b040'][k % 3]; g.fillStyle = c2; g.fillRect(wx + 10 + k * 18, wy + 10, 7, 18); e.fillStyle = '#3a1a08'; e.fillRect(wx + 10 + k * 18, wy + 10, 7, 18) } }
   else if (t.k === 'florist') for (let k = 0; k < 16; k++) { g.fillStyle = `hsl(${100 + r() * 40},50%,${30 + r() * 15}%)`; g.beginPath(); g.arc(wx + r() * ww, wy + wh * .5 + r() * wh * .5, 7 + r() * 6, 0, 7); g.fill(); g.fillStyle = `hsl(${r() * 60 + (r() < .5 ? 300 : 0)},80%,65%)`; g.beginPath(); g.arc(wx + r() * ww, wy + wh * .45 + r() * wh * .4, 3, 0, 7); g.fill() }
   else if (t.k === 'bank') { g.strokeStyle = '#d8b040'; g.lineWidth = 2; for (let xx = wx + ww / 4; xx < wx + ww; xx += ww / 4) { g.beginPath(); g.moveTo(xx, wy); g.lineTo(xx, wy + wh); g.stroke() } }
   else if (t.k === 'arcade') for (let k = 0; k < 4; k++) { const cx = wx + 8 + k * ww / 4; g.fillStyle = '#1a1030'; g.fillRect(cx, wy + 8, ww / 4 - 12, wh - 8); const c2 = `hsl(${k * 80 + v * 30},90%,60%)`; g.fillStyle = c2; g.fillRect(cx + 4, wy + 14, ww / 4 - 20, 18); e.fillStyle = c2; e.fillRect(cx + 4, wy + 14, ww / 4 - 20, 18) } });
  frame(wx, wy, ww, wh) }
 // sign: style by kind, name by look
 if (name) { const lab = name, fs = lab.length > 12 ? 15 : lab.length > 8 ? 19 : 24;
  const style = ['box', 'neon', 'paint', 'box', 'neon'][(t.k.length + v) % 5];
  if (style === 'box') { g.fillStyle = '#16181b'; g.fillRect(x + 8, y + 6, W - 16, 30); g.fillStyle = `hsl(${hue},70%,55%)`; g.fillRect(x + 8, y + 33, W - 16, 3); g.fillStyle = '#f4f4f4'; g.font = `900 ${fs}px "Russo One",Impact,Arial`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(lab, x + W / 2, y + 21); e.fillStyle = '#c8c8c8'; e.font = g.font; e.textAlign = 'center'; e.textBaseline = 'middle'; e.fillText(lab, x + W / 2, y + 21) }
  else if (style === 'neon') { g.font = `italic 900 ${fs + 2}px "Russo One",Impact,Arial`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.shadowColor = nc; g.shadowBlur = 6; g.strokeStyle = nc; g.lineWidth = 2.4; g.strokeText(lab, x + W / 2, y + 21); g.fillStyle = '#ffffffcc'; g.fillText(lab, x + W / 2, y + 21); g.shadowBlur = 0;
   e.font = g.font; e.textAlign = 'center'; e.textBaseline = 'middle'; e.shadowColor = nc; e.shadowBlur = 14; e.strokeStyle = nc; e.lineWidth = 3.5; e.strokeText(lab, x + W / 2, y + 21); e.fillStyle = '#fff'; e.fillText(lab, x + W / 2, y + 21); e.shadowBlur = 0 }
  else { g.fillStyle = `hsl(${hue},45%,${v % 2 ? 22 : 82}%)`; g.font = `900 ${fs}px Georgia,"Times New Roman",serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(lab, x + W / 2, y + 22); e.fillStyle = '#5a4a30'; e.font = g.font; e.textAlign = 'center'; e.textBaseline = 'middle'; e.fillText(lab, x + W / 2, y + 22) } }
 // a light over the door
 g.fillStyle = '#e8e0c8'; g.fillRect(dx + dw / 2 - 5, y + 40, 10, 4); e.fillStyle = '#ffe8b0'; e.fillRect(dx + dw / 2 - 5, y + 40, 10, 4)
}
// ground floors, awnings and hanging signs for every building that is not a warehouse
function cityShops(A) { const T = CT, night = A.night, tx = shopAtlas(), SW = 7, Hs = 3.7, sp = [], su = [], si = [], aw = [], bl = [];
 let sd = 4242; const r = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
 for (const b of T.blds) { if (b.ty === 'ware') continue; const e = .06, x0 = b.x0 - e, x1 = b.x1 + e, z0 = b.z0 - e, z1 = b.z1 + e;
  const face = (ax, az, bx, bz, nx, nz) => { const len = M.hypot(bx - ax, bz - az), n = M.max(1, M.round(len / SW)), dx = (bx - ax) / n, dz = (bz - az) / n; let last = -1;
   for (let s = 0; s < n; s++) { let c; do { c = r() * SHC * SHR | 0 } while (c === last); last = c; const u0 = (c % SHC) / SHC, u1 = u0 + 1 / SHC, v1 = 1 - (c / SHC | 0) / SHR, v0 = v1 - 1 / SHR, px = ax + dx * s, pz = az + dz * s, q = sp.length / 3;
    sp.push(px, .05, pz, px + dx, .05, pz + dz, px, Hs, pz, px + dx, Hs, pz + dz); su.push(u0, v0, u1, v0, u0, v1, u1, v1); si.push(q, q + 1, q + 2, q + 2, q + 1, q + 3);
    const cx = px + dx / 2, cz = pz + dz / 2, wl = M.hypot(dx, dz), kind = SHOPK[c % 16].k;
    if (kind !== 'boarded' && kind !== 'garage' && r() < .6) aw.push([cx + nx * .55, cz + nz * .55, M.atan2(nx, nz), wl * .78, c]);
    if (r() < .22) bl.push([px + dx * .9 + nx * .05, pz + dz * .9 + nz * .05, M.atan2(nx, nz), c]) } };
  face(x0, z1, x1, z1, 0, 1); face(x1, z1, x1, z0, 1, 0); face(x1, z0, x0, z0, 0, -1); face(x0, z0, x0, z1, -1, 0) }
 const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(sp, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(su, 2)); g.setIndex(si); g.computeVertexNormals();
 const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({map: tx.day, roughness: .75, emissiveMap: tx.lit, emissive: '#ffffff', emissiveIntensity: night ? 1.15 : A.lamps ? .55 : .12})); m.receiveShadow = true; ARG.add(m);
 // awnings: a sloped striped canopy with a scalloped valance, coloured per shop
 if (aw.length) { const ag = (() => { const s = new THREE.PlaneGeometry(1, 1.1).rotateX(-M.PI / 2 + .45).translate(0, 0, 0), v = new THREE.PlaneGeometry(1, .28).translate(0, -.36, .5); return mergeGeometries([s.toNonIndexed(), v.toNonIndexed()]) })();
  const at = cvTex(64, 64, (c, w, h) => { for (let k = 0; k < 8; k++) { c.fillStyle = k % 2 ? '#ffffff' : '#c8c8c8'; c.fillRect(k * 8, 0, 8, h) } c.fillStyle = '#0000001a'; c.fillRect(0, h - 12, w, 12) });
  const am = new THREE.InstancedMesh(ag, new THREE.MeshStandardMaterial({map: at, side: THREE.DoubleSide, roughness: .8}), aw.length), dm = new THREE.Object3D(), col = new THREE.Color();
  aw.forEach(([x, z, h, w, c], n) => { dm.position.set(x, 3.05, z); dm.rotation.set(0, h, 0); dm.scale.set(w, 1, 1); dm.updateMatrix(); am.setMatrixAt(n, dm.matrix); am.setColorAt(n, col.setHSL(((c * 47) % 360) / 360, .62, night ? .32 : .48)) });
  am.castShadow = true; ARG.add(am) }
 // hanging blade signs: a little lightbox on a bracket, lit at night
 if (bl.length) { const bg = mergeGeometries([new THREE.BoxGeometry(.7, .9, .08).translate(0, 0, .55).toNonIndexed(), new THREE.BoxGeometry(.05, .05, .95).translate(0, .5, .45).toNonIndexed()]);
  const bm = new THREE.InstancedMesh(bg, new THREE.MeshStandardMaterial({roughness: .5, emissive: '#ffffff', emissiveIntensity: night ? .6 : .08}), bl.length), dm = new THREE.Object3D(), col = new THREE.Color();
  bl.forEach(([x, z, h, c], n) => { dm.position.set(x, 4.3, z); dm.rotation.set(0, h, 0); dm.scale.set(1, 1, 1); dm.updateMatrix(); bm.setMatrixAt(n, dm.matrix); bm.setColorAt(n, col.set(SHOPK[c % 16].neon)) });
  ARG.add(bm) } }
