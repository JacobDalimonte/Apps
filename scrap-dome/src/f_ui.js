let BOOT = 1;   // start-up load in progress: only the start-up loader moves the load bar

// ================= SCREENS =================
const SCRS = ['sTitle', 'sCareer', 'sQuick', 'sGar', 'sArc', 'sPause', 'sRes', 'sModal'];
function hideAll() { for (const s of SCRS) $(s).classList.add('hide'); garOn = 0; arcOn = 0 }
function show(id) { hideAll(); $(id).classList.remove('hide'); cashChips() }
function cashChips() { for (const k of ['tCash', 'cCash', 'qCash', 'gCash']) $(k).textContent = fmt(S.money) }
function showLoad(f, t, force) { const l = $('load'); if (BOOT && !force) return; if (G && G.demo && !force && l.classList.contains('out')) return; l.classList.remove('out', 'hide'); $('ldI').style.width = (f * 100) + '%'; if (t) $('ldT').textContent = t }
function hideLoad() { HOLD = 0; $('load').classList.add('out'); clearInterval(tipT) }
// loading screens: the place you are heading, a tip, a bar; faded in before the heavy work starts and out once the first frames are drawn
const TIPS = ['Ride the bowl rim straight up and let gravity bring you back down.', 'Near misses, drifts and big air fill your boost in the city.', 'Pick-ups fly to you once you are close. No need to stop.', 'Every wreck drops salvage. Grab it: the parts stay on your car for good.',
 'Total a car with a huge hit for triple salvage.', 'Hit Parking Enforcement and the heat goes up. Lie low and it drops a level every 25 seconds.', 'Barrels blow up. Shove one into a crowd.', 'Your special recharges on its own. Watch the ring on the button.',
 'Wreck a gang eight times and their district is yours.', 'Hydrants make a geyser. Meters spill coins. Both add to your mayhem chain.', 'Missiles home in. Save them for the fast cars.', 'Back into them. The rear of a car takes a hit better than the front.'];
let tipT = 0;
function loadScreen(o) { HOLD = 1; const l = $('load'); l.classList.remove('out', 'hide'); l.classList.add('fade'); $('ldArt').style.backgroundImage = o.art ? `url(shots/${o.art}.jpg)` : ''; l.classList.toggle('art', !!o.art);
 $('ldDest').classList.toggle('hide', !o.name); $('ldName').textContent = o.name || ''; $('ldMode').textContent = o.mode || ''; $('ldI').style.width = '4%'; $('ldT').textContent = o.t || 'Loading';
 const tip = $('ldTip'); tip.classList.toggle('hide', !o.art); let k = M.random() * TIPS.length | 0; tip.textContent = TIPS[k]; clearInterval(tipT); tipT = setInterval(() => { k = (k + 1) % TIPS.length; tip.textContent = TIPS[k] }, 4500);
 void l.offsetWidth; l.classList.remove('fade'); return new Promise(r => setTimeout(r, 280)) }
// the match stays frozen behind the loading screen until every texture is on the GPU, every shader is built,
// the sounds are decoded and the frame rate has settled; only then does the screen lift and the clock start
async function loadDone() { const cap = setTimeout(() => { if (HOLD) { HOLD = 0; last = performance.now(); hideLoad() } }, 7000); try { await warmUp() } finally { clearTimeout(cap) } }
async function warmUp() {
 const tok = loadTok, tick1 = () => new Promise(r => requestAnimationFrame(r)), wait = ms => new Promise(r => setTimeout(r, ms));
 $('ldI').style.width = '92%'; $('ldT').textContent = 'Warming up';
 const zoo = new THREE.Group(); try { for (let t = 0; t < 4; t++) zoo.add(salvModel(t)); for (const k of SPH) zoo.add(sprHead(k)); zoo.add(new THREE.Mesh(sprGeo, sprM)); for (const k in PUK) zoo.add(puModel(k)); zoo.add(new THREE.Mesh(mnGeo, mnMat)); zoo.add(new THREE.Mesh(rkGeo, rkMat)); zoo.add(new THREE.Mesh(runeGeo, runeM)); zoo.add(new THREE.Mesh(healColGeo, new THREE.MeshBasicMaterial({map: beamTex, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, side: THREE.DoubleSide}))); zoo.add(new THREE.Sprite(new THREE.SpriteMaterial({map: crossTex, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false}))); if (typeof WARMMD !== 'undefined') { for (const md of WARMMD) zoo.add(md.root); WARMMD.length = 0 } zoo.position.set(CAM.position.x, -50, CAM.position.z); SC.add(zoo) } catch (e) { console.warn('zoo', e) }
 try { const hid = []; SC.traverse(o => { if (!o.visible) { hid.push(o); o.visible = true } });   // pooled effects, beams and pick-ups too
  const tx = new Set(); SC.traverse(o => { const ms = o.material ? (Array.isArray(o.material) ? o.material : [o.material]) : []; for (const m of ms) for (const k in m) { const v = m[k]; if (v && v.isTexture) tx.add(v) } });
  if (SC.background && SC.background.isTexture) tx.add(SC.background); if (SC.environment) tx.add(SC.environment);
  for (const t of tx) { try { RD.initTexture(t) } catch (e) {} }
  const pc0 = RD.info.programs.length; RD.compile(SC, CAM); console.log('warm programs', pc0, RD.info.programs.length);   // plain compile: compileAsync can wait forever on some phone browsers
  for (const o of hid) o.visible = false } catch (e) { console.warn('warm', e) } SC.remove(zoo);
 if (tok !== loadTok) return;
 for (let k = 0; k < 50 && (!FXB || !ENGB) && ac; k++) await wait(60);   // sounds, at most 3 s
 $('ldI').style.width = '97%';
 // let the first frames draw behind the screen; lift once 8 frames in a row come in under 28 ms (or after 2.5 s)
 let good = 0, t = performance.now(), t0 = t; while (good < 8 && performance.now() - t0 < 2500) { await tick1(); const n = performance.now(); good = n - t < 28 ? good + 1 : 0; t = n; if (tok !== loadTok) return }
 $('ldI').style.width = '100%'; $('ldT').textContent = 'Ready'; await wait(90); HOLD = 0; last = performance.now(); hideLoad() }
// a quick dip to black between menus and matches
function veil(fn) { const v = $('veil'); v.classList.add('on'); setTimeout(() => { try { fn() } finally { requestAnimationFrame(() => requestAnimationFrame(() => v.classList.remove('on'))) } }, 230) }
function modal(h) { $('mBody').innerHTML = h; $('sModal').classList.remove('hide') }
$('mClose').onclick = () => { sfx.click(); $('sModal').classList.add('hide'); if (paused && G && !G.demo) $('sPause').classList.remove('hide') };
document.addEventListener('click', e => { const b = e.target.closest('[data-go]'); if (!b) return; audio(); sfx.click(); const g = b.dataset.go; if (g === 'title') toTitle(); else if (g === 'career') career(); else if (g === 'quick') quick(); else if (g === 'arcade') arcade(); else if (g === 'city') startCity(); else if (g === 'garage') garage(); else if (g === 'settings') settings() });
function toTitle() {
 paused = false; show('sTitle'); $('hud').classList.add('hide'); $('ctl').classList.add('hide'); $('tags').innerHTML = '';
 const w = Object.values(S.ev).filter(p => p === 1).length; $('tCar').textContent = S.tier >= 3 && w >= 18 ? 'Every circuit beaten. Go again for the cash.' : TIERS[S.tier].n + ': ' + Object.keys(S.ev).filter(k => k[0] == S.tier && S.ev[k] === 1).length + ' of 5 won';
 $('tStat').textContent = `${S.st.wins} wins · ${S.st.wrecks} wrecks`; if (!G || !G.demo) demo(); music('menu');
 if (S.imported && !S.impShown) { S.impShown = 1; save(); setTimeout(() => modal(`<h2>Garage Imported</h2><p>Your Wreck Rally garage came along: <b>${S.imported}</b> car${S.imported > 1 ? 's' : ''} and every paint job. Money and upgrades start fresh here.</p>`), 600) }
}
function demo() { const a = M.random() * ARENAS.length | 0; return startMatch({mode: 'brawl', arena: a, n: IS_PHONE ? 4 : 5, tier: M.random() * 3 | 0, demo: 1}) }

// ---------- career ----------
let cTier = 0;
const artOf = A => `url(shots/${A.id}.jpg)`;
function evKey(t, i) { return t + '-' + i }
function career() { cTier = M.min(S.tier, cTier); show('sCareer'); careerDraw() }
function careerDraw() {
 $('cTabs').innerHTML = TIERS.map((t, i) => `<button data-t="${i}" class="${i === cTier ? 'on' : ''}" ${i > S.tier ? 'disabled' : ''}>${i > S.tier ? '🔒 ' : ''}${t.n}<small>${t.tag} · win ${fmt(t.prize[0])}</small></button>`).join('');
 $('cEv').innerHTML = EVENTS[cTier].map((e, i) => { const A = ARENAS.find(a => a.id === e[2]), b = S.ev[evKey(cTier, i)], sv = e[1] === 'survival';
  const boss = !!e[4], bb = boss ? S.ev[evKey(cTier, 'boss')] : b, open = i === 0 || evWon(cTier, i - 1) || bb, won = bb === 1;
  return `<div class="ev ${boss ? 'boss' : ''} ${open ? '' : 'lock'}" style="--art:${artOf(A)}"><span class="res">${won ? '🏆 Won' : bb ? 'Best ' + ord(bb) : ''}</span><span class="md ${e[1]}">${boss ? 'Boss' : 'Round ' + (i + 1)}</span><h3>${boss ? '☠ ' : ''}${e[0]}</h3><p>${MODES[e[1]].n} · ${A.name} · ${boss ? e[4] + ', ' + e[5] + (e[3] ? ' + ' + e[3] + ' escorts' : '') : e[3] + ' rivals'}</p><p class="mut" style="font-size:12px">${boss ? 'A giant armoured truck that soaks up bullets and hits like a train. Wreck it to win the circuit.' : MODES[e[1]].d}</p><div class="pr"><span>${fmt(TIERS[cTier].prize[0] * (boss ? 2 : 1))}</span><button class="btn" data-ev="${i}" ${open ? '' : 'disabled'}>${open ? (boss ? 'Fight' : 'Start') : '🔒 Win round ' + i}</button></div></div>` }).join('');
}
$('cTabs').onclick = e => { const b = e.target.closest('button[data-t]'); if (!b || b.disabled) return; sfx.click(); cTier = +b.dataset.t; careerDraw() };
$('cEv').onclick = e => { const b = e.target.closest('[data-ev]'); if (!b) return; audio(); sfx.click(); startEv(cTier, +b.dataset.ev) };
function startEv(t, i) { const ev = EVENTS[t][i]; startMatch({mode: ev[1], arena: ARENAS.findIndex(a => a.id === ev[2]), n: ev[3], tier: t, diff: 1, ev: [t, i, ev[0]], boss: ev[4] ? {car: ev[4], title: ev[5], name: ev[0]} : null}) }

// ---------- quick match ----------
let qArc = 0;
function quick(arc) { qArc = arc ? 1 : 0; show('sQuick'); $('sQuick').querySelector('h2').innerHTML = qArc ? 'Arcade <b>' + CARS[aSel].name + '</b>' : 'Quick <b>Match</b>'; $('sQuick').querySelector('[data-go=garage]').classList.toggle('hide', !!qArc); quickDraw() }
function quickDraw() {
 const q = qArc ? S.aq : S.q, seg = (k, opts) => `<div class="seg">${opts.map(o => `<button data-q="${k}" data-v="${o[0]}" class="${q[k] == o[0] ? 'on' : ''}">${o[1]}${o[2] ? `<small>${o[2]}</small>` : ''}</button>`).join('')}</div>`;
 $('qBody').innerHTML = `<div class="full"><div class="ql">Mode</div>${seg('mode', Object.entries(MODES).map(([k, m]) => [k, m.n, m.d]))}</div>
 <div class="full"><div class="ql">Arena</div><div class="ar">${ARENAS.map((A, i) => `<button data-q="arena" data-v="${i}" class="${q.arena == i ? 'on' : ''}" style="--art:${artOf(A)}"><span>${A.name}</span></button>`).join('')}</div></div>
 <div><div class="ql">Opponents</div>${seg('n', [[3, '3'], [5, '5'], [7, '7']])}</div><div><div class="ql">Difficulty</div>${seg('diff', [[0, 'Easy'], [1, 'Normal'], [2, 'Hard']])}</div>`;
 $('qNote').textContent = (qArc ? 'Easier than Career. ' : '') + ARENAS[q.arena].blurb + (q.mode === 'survival' ? ' Opponents do not apply: they keep coming.' : '');
}
$('qBody').onclick = e => { const b = e.target.closest('[data-q]'); if (!b) return; sfx.click(); const k = b.dataset.q; (qArc ? S.aq : S.q)[k] = k === 'mode' ? b.dataset.v : +b.dataset.v; save(); quickDraw() };
$('qGo').onclick = () => { audio(); sfx.click(); if (qArc) { const q = S.aq; startMatch({mode: q.mode, arena: q.arena, n: q.n, tier: clamp(q.diff, 0, 2), diff: q.diff, arcade: aSel}); return } const q = S.q; startMatch({mode: q.mode, arena: q.arena, n: q.n, tier: clamp(q.diff + (S.tier >= 2 ? 1 : 0), 0, 3), diff: q.diff}) };

// ---------- garage ----------
let loSlot = 'hood', garOn = 0, gSel = 0, gTab = 'cars', gYaw = -2.3, gBack = 'title';
const gObj = i => { const u0 = S.up[i], cs = S.cos[i], ff = S.ff[i] && S.owned[i], u = lookCap(i, Object.assign({}, u0, visUp(u0, S.owned[i] ? S.sv[i] : sv0(), ff))); return {name: CARS[i].name, look: ff ? ffLook(i) : look(cs), up: {engine: u.engine, tires: u.tires, armor: u.armor, exhaust: u.exhaust, guns: u.guns, susp: u.susp}, vis: {tb: u.turbo}, gun: 'mini', lo: loOf(i), kit: null, idx: 7} };
const AU = {engine: 2, armor: 2, tires: 2, spikes: 1, exhaust: 2, susp: 2, guns: 2, rockets: 0, special: 2, turbo: 2};
const aObj = i => { const u = lookCap(i, visUp(AU, S.sv[i], S.ff[i])); return {name: CARS[i].name, look: S.ff[i] ? ffLook(i) : look(S.cos[i]), up: {engine: u.engine, tires: u.tires, armor: u.armor, exhaust: u.exhaust, guns: 2, susp: u.susp}, vis: {tb: 2}, gun: 'mini', lo: loOf(i), kit: null, idx: 7} };
const svHtml = i => `<span class="svg">${SVK.map((k, n) => `<span title="${k[2]}"><b style="color:${k[1]}">${k[0]}</b><i><u style="width:${S.sv[i][n]}%;background:${k[1]}"></u><em></em></i></span>`).join('')}</span>` + (S.ff[i] ? `<b class="ffb" style="color:${spOf(i)[4]}">★ Final Form</b>` : '');
function garage(back) { gBack = back || (G && !G.demo ? 'res' : 'title'); gSel = S.car; gPage = -1; show('sGar'); garOn = 1; gTabDraw() }
$('gBack').onclick = () => { sfx.click(); garOn = 0; if (gBack === 'res' && G) { show('sRes') } else toTitle() };
$('gTabs').onclick = e => { const b = e.target.closest('button[data-t]'); if (!b) return; sfx.click(); gTab = b.dataset.t; for (const x of $('gTabs').children) x.classList.toggle('on', x === b); gTabDraw() };
function statsDraw() {
 const i = gSel, p = phys(i, S.up[i], S.sv[i]), b = phys(i, up0()), row = (n, v, v0, mx) => `<div class="st">${n}<i><s style="left:${v0 / mx * 100}%;width:${M.max(0, (v - v0) / mx * 100)}%"></s><u style="width:${v0 / mx * 100}%"></u></i></div>`;
 $('gStats').innerHTML = row('Speed', p.vmax, b.vmax, 42) + row('Pull', p.acc, b.acc, 26) + row('Armour', p.hp, b.hp, 880) + row('Grip', p.grip, b.grip, 1.8) + row('Weight', p.mass, p.mass, 4200) + row('Recharge', 14 - spOf(i)[3] * p.sp, 14 - spOf(i)[3], 10);
 $('gName').innerHTML = `<span class="cls">${CLASS(i)}</span>${CARS[i].name}`; $('gBlurb').innerHTML = CARS[i].blurb + `<br><b style="color:${spOf(i)[4]}">Special: ${spOf(i)[1]}</b> · ${spOf(i)[2]}`; $('gSv').innerHTML = svHtml(i) }
function gTabDraw() {
 statsDraw(); const i = gSel, own = S.owned[i], B = $('gBody');
 if (gTab === 'cars') {
  B.innerHTML = `<div class="cars" id="gCars"></div>
  <div class="gfoot"><div class="pager"><button id="gPrev" aria-label="Previous cars">◀</button><span id="gPg"></span><button id="gNext" aria-label="More cars">▶</button></div><p>${own ? (i === S.car ? 'This is the car you drive into the arena.' : 'You own this one. Take it out instead?') : `Costs ${fmt(CARS[i].price)}. You have ${fmt(S.money)}.`}</p>${own ? `<button class="btn ${i === S.car ? 'alt' : ''}" id="gUse" ${i === S.car ? 'disabled' : ''}>${i === S.car ? 'Driving' : 'Drive This'}</button>` : `<button class="btn gold" id="gBuy" ${S.money < CARS[i].price ? 'disabled' : ''}>Buy ${fmt(CARS[i].price)}</button>`}</div>`;
  carPage() }
 else if (gTab === 'wpn') {
  if (!own) { B.innerHTML = `<div class="mid"><p class="mut">Buy the ${CARS[i].name} first to arm it.</p></div>`; return }
  const sl = slotsOf(i), lo = loOf(i); if (!sl.includes(loSlot)) loSlot = 'hood';
  const tile = s => { const ok = sl.includes(s), w = ok && lo[s] ? WK[lo[s]] : null; return `<button class="lt ${ok ? '' : 'lock'} ${w ? 'full' : ''} ${s === loSlot ? 'sel' : ''}" data-ls="${s}" data-s="${s}" style="${w ? '--wc:' + w.col : ''}" ${ok ? '' : 'disabled'}>${SLOTN[s]}<small>${ok ? (w ? w.n : 'Empty') : 'Bigger cars'}</small></button>` };
  const own2 = k => WK[k].p === 0 || (S.wOwn || []).includes(k), list = WPN.filter(w => w.s === loSlot);
  const rows = (loSlot === 'hood' ? '' : `<button class="lw ${!lo[loSlot] ? 'on' : ''}" data-lw="" style="--wc:#555"><b>Nothing</b><span>Leave this mount empty.</span><em>${!lo[loSlot] ? 'Fitted' : 'Free'}</em></button>`) +
   list.map(w => { const on = lo[loSlot] === w.k, has = own2(w.k); const L = wLv(w.k), VL = S.wLook && S.wLook[w.k] != null ? M.min(S.wLook[w.k], L) : L, pips = `<i class="mk">${[0, 1, 2].map(q => `<s class="${q <= L ? 'on' : ''}${q === VL && L ? ' lk' : ''}" ${has && q <= L && L ? `data-wl="${w.k}" data-v="${q}" title="Show the ${MKN[q]} look"` : ''}></s>`).join('')}</i>`, upb = has && L < 2 ? `<u data-mk="${w.k}" class="${S.money < mkCost(w, L + 1) ? 'no' : ''}">Upgrade to ${MKN[L + 1]} · ${fmt(mkCost(w, L + 1))}</u>` : has ? '<u class="max">Mk III · maxed</u>' : ''; return `<button class="lw ${on ? 'on' : ''} ${!has && S.money < w.p ? 'no' : ''}" data-lw="${w.k}" style="--wc:${w.col}"><b>${w.n}${pips}</b><span>${w.d}</span><em>${on ? 'Fitted' : has ? 'Owned · fit it' : fmt(w.p)}</em>${upb}</button>` }).join('');
  B.innerHTML = `<div class="lo"><div class="lomap"><div class="lcar">${['bump', 'hood', 'roof', 'rear'].map(tile).join('')}</div></div><div class="lolist"><div class="lofin"><span>Weapon finish</span>${FINK.map(f => `<button data-lf="${f}" class="${lo.fin === f ? 'on' : ''}" title="${FINN[f]}" style="background:linear-gradient(135deg,${FINC[f]},#fff8 55%,${FINC[f]})"></button>`).join('')}<b>${FINN[lo.fin]}</b></div><div class="lofin losh"><span>Blast type</span>${BLK.map(b => `<button data-bl="${b}" class="${(S.set.blast || 'spring') === b ? 'on' : ''}" title="${BLN[b]}">${BLI[b]}</button>`).join('')}<b>${BLN[S.set.blast || 'spring']}</b></div>${(S.set.blast || 'spring') === 'spring' ? '' : '<!--'}<div class="lofin losh"><span>Shockwave heads</span>${SPH.map(h => `<button data-sh="${h}" class="${(S.set.sprH || 'mace') === h ? 'on' : ''}" title="${SPHN[h]}">${{mace: '✹', star: '✦', saw: '⚙', axe: '🪓', lance: '➤', pad: '●'}[h]}</button>`).join('')}<b>${SPHN[S.set.sprH || 'mace']}</b></div>${(S.set.blast || 'spring') === 'spring' ? '' : '-->'}<div class="lohd"><h4>${SLOTN[loSlot]}</h4><p>${SLOTD[loSlot]} Buy a weapon once and fit it to any car.</p></div><div class="lows">${rows}</div></div></div>` }
 else if (gTab === 'up') {
  if (!own) { B.innerHTML = `<div class="mid"><p class="mut">Buy the ${CARS[i].name} first to upgrade it.</p></div>`; return }
  const list = UPG.filter(u => u.k !== 'rockets'), u = S.up[i];
  const tiles = list.map(q => { const lv = u[q.k], mx = lv >= q.max, pr = price(q, lv, i); return `<div class="up"><div><h4>${q.n}</h4><p>${q.d}</p><div class="pips">${Array.from({length: q.max}, (_, k) => `<i class="${k < lv ? 'on' : ''}"></i>`).join('')}</div>${LOOKK.includes(q.k) && lv > 0 ? (() => { const cur = S.uLook && S.uLook[i] && S.uLook[i][q.k] != null ? M.min(S.uLook[i][q.k], lv) : lv; return `<button class="ulk ${cur < lv ? 'old' : ''}" data-lk="${q.k}" data-v="${(cur + 1) % (lv + 1)}">Look: ${cur ? 'Level ' + cur : 'Stock'} ⟳</button>` })() : ''}</div><button class="btn ${mx ? 'alt' : ''}" data-u="${q.k}" ${mx || S.money < pr ? 'disabled' : ''}>${mx ? 'Maxed' : fmt(pr)}</button></div>` }).join('');
  const sp = spOf(i), guns = 0 ? `<div class="guns" style="grid-template-columns:1fr 1fr"><div class="gn on" style="cursor:default"><b>Twin Gatlings <i>✓</i></b><span>Every car runs two spinning Gatlings. Never overheats.</span></div><div class="gn" style="cursor:default;border-color:${sp[4]}"><b style="color:${sp[4]}">${sp[1]}</b><span>${sp[2]} Recharges in ${M.round(sp[3] * phys(i, u).sp)}s.</span></div></div>` : '';
  B.innerHTML = guns + `<div class="ups" style="grid-template-rows:repeat(${M.ceil(list.length / 2)},minmax(0,1fr))">${tiles}</div>` }
 else if (gTab === 'paint') {
  const cs = S.cos[i], sw = (k, arr) => `<div class="sw">${arr.map(c => `<button data-p="${k}" data-v="${c}" class="${cs[k] === c ? 'on' : ''}" style="background:${c === 'rainbow' ? 'linear-gradient(90deg,#f33,#fb0,#3f6,#39f,#c4f)' : c || '#2a2d33'}">${c ? '' : '✕'}</button>`).join('')}</div>`;
  const op = (k, arr) => `<div class="op">${arr.map(([v, n]) => `<button data-p="${k}" data-v="${v}" class="${String(cs[k]) === String(v) ? 'on' : ''}">${n}</button>`).join('')}</div>`;
  B.innerHTML = `<div class="pnt"><div class="prow"><span>Paint</span>${sw('paint', PAINT)}</div><div class="prow"><span>Finish</span>${op('fin', FINS)}</div><div class="prow"><span>Stripe</span>${op('stripe', STRIPES.map((n, k) => [k, n]))}</div>
   <div class="prow"><span>Rims</span>${op('rim', RIM)}</div><div class="prow"><span>Roof</span>${op('roof', ROOF)}</div><div class="prow"><span>Front</span>${op('front', FRONT)}</div><div class="prow"><span>Decal</span>${op('decal', DECAL)}</div></div>
   <div class="gfoot"><p>Paint and parts are free. They show up on the car in the arena, dents and all.</p><button class="btn alt sm" id="gRst">Factory Paint</button></div>` }
}
$('gBody').onclick = e => {
 const t = e.target, i = gSel; audio();
 if (t.closest('#gPrev')) { sfx.click(); gPage--; carPage(); return } if (t.closest('#gNext')) { sfx.click(); gPage++; carPage(); return }
 const c = t.closest('[data-c]'); if (c) { sfx.click(); gSel = +c.dataset.c; gTabDraw(); return }
 if (t.closest('#gBuy')) { const p = CARS[i].price; if (S.money >= p) { S.money -= p; S.owned[i] = 1; S.car = i; save(); sfx.cash(); cashChips(); gTabDraw() } return }
 if (t.closest('#gUse')) { S.car = i; save(); sfx.click(); gTabDraw(); return }
 const lk = t.closest('[data-lk]'); if (lk) { const k = lk.dataset.lk, v = +lk.dataset.v; S.uLook = S.uLook || {}; const L = S.uLook[i] || (S.uLook[i] = {}); if (v >= S.up[i][k]) delete L[k]; else L[k] = v; save(); sfx.click(); gTabDraw(); return }
 const u = t.closest('[data-u]'); if (u) { const q = UPG.find(x => x.k === u.dataset.u), lv = S.up[i][q.k], pr = price(q, lv, i); if (lv < q.max && S.money >= pr) { S.money -= pr; S.up[i][q.k]++; if (S.uLook && S.uLook[i]) delete S.uLook[i][q.k]; save(); sfx.cash(); cashChips(); gTabDraw() } return }
 const g = 0 && t.closest('[data-g]'); if (g) { const k = g.dataset.g, gg = gunOf(k); if (!S.gunOwn.includes(k)) { if (S.money < gg.p) { sfx.click(); return } S.money -= gg.p; S.gunOwn.push(k); sfx.cash() } else sfx.click(); S.gun = k; save(); cashChips(); gTabDraw(); return }
 const ls = t.closest('[data-ls]'); if (ls && !ls.disabled) { sfx.click(); loSlot = ls.dataset.ls; gTabDraw(); return }
 const bl = t.closest('[data-bl]'); if (bl) { S.set.blast = bl.dataset.bl; save(); sfx.click(); gTabDraw(); return }
 const sh = t.closest('[data-sh]'); if (sh) { S.set.sprH = sh.dataset.sh; save(); sfx.click(); gTabDraw(); return }
 const lf = t.closest('[data-lf]'); if (lf) { if (!S.lo) S.lo = {}; (S.lo[i] || (S.lo[i] = lo0(i))).fin = lf.dataset.lf; save(); sfx.click(); gTabDraw(); return }
 const wl = t.closest('[data-wl]'); if (wl) { const k = wl.dataset.wl, v = +wl.dataset.v; S.wLook = S.wLook || {}; if (v >= wLv(k)) delete S.wLook[k]; else S.wLook[k] = v; save(); sfx.click(); gTabDraw(); return }
 const mk = t.closest('[data-mk]'); if (mk) { const k = mk.dataset.mk, w = WK[k], L = wLv(k); if (L >= 2) return; const cst = mkCost(w, L + 1); if (S.money < cst) { sfx.click(); return } S.money -= cst; (S.wLv = S.wLv || {})[k] = L + 1; if (S.wLook) delete S.wLook[k]; sfx.cash(); cashChips(); save(); gTabDraw(); return }
 const lw = t.closest('[data-lw]'); if (lw) { const k = lw.dataset.lw, w = WK[k]; if (!S.lo) S.lo = {}; const cur = S.lo[i] || (S.lo[i] = lo0(i));
  if (k && w.p > 0 && !(S.wOwn || []).includes(k)) { if (S.money < w.p) { sfx.click(); return } S.money -= w.p; (S.wOwn = S.wOwn || []).push(k); sfx.cash(); cashChips() } else sfx.click();
  if (k) cur[loSlot] = k; else delete cur[loSlot]; save(); gTabDraw(); return }
 const p = t.closest('[data-p]'); if (p) { const k = p.dataset.p; let v = p.dataset.v; if (k === 'stripe') v = +v; S.cos[i][k] = v; save(); sfx.click(); gTabDraw(); return }
 if (t.closest('#gRst')) { S.cos[i] = cos0(i); save(); sfx.click(); gTabDraw() }
};
// the car list shows as many full-size tiles as fit, in pages, so nothing gets squashed or scrolled
let gPage = -1, gPer = 6;
function carPage() {
 const box = $('gCars'); if (!box) return; const r = box.getBoundingClientRect(), w = ROT ? r.height : r.width, h = ROT ? r.width : r.height, sh = $('app').classList.contains('short');
 const tw = sh ? 104 : 128, th = sh ? 74 : 96, cols = M.max(2, M.floor((w + 6) / (tw + 6))), rows = M.max(1, M.floor((h + 6) / (th + 6))); gPer = cols * rows;
 const pages = M.ceil(IDS.length / gPer); if (gPage < 0 || gPage >= pages) gPage = M.floor(M.max(0, IDS.indexOf(gSel)) / gPer); gPage = clamp(gPage, 0, pages - 1);
 box.style.gridTemplateColumns = `repeat(${cols},minmax(0,1fr))`; box.style.gridTemplateRows = `repeat(${rows},minmax(0,1fr))`;
 const list = IDS.slice(gPage * gPer, gPage * gPer + gPer); W3.preload(list.concat([gSel]).map(i => CARS[i].name));   // only the page on show: the whole fleet is too much for an iPad
 box.innerHTML = list.map(k => { const c = CARS[k]; return `<button class="ct ${k === gSel ? 'on' : ''} ${S.owned[k] ? '' : 'lock'}" data-c="${k}"><canvas width="200" height="96" data-th="${k}"></canvas><b>${c.name}</b><em class="${S.owned[k] ? 'own' : ''}">${S.owned[k] ? (k === S.car ? 'Driving' : 'Owned') : fmt(c.price)}</em></button>` }).join('');
 $('gPg').textContent = (gPage + 1) + '/' + pages; $('gPrev').disabled = gPage === 0; $('gNext').disabled = gPage >= pages - 1; thumbs() }
addEventListener('resize', () => { if (garOn && gTab === 'cars') setTimeout(carPage, 120) });
let thumbQ = [];
function thumbs() { thumbQ = [...$('gBody').querySelectorAll('canvas[data-th]')] }
// garage and arcade thumbnails are drawn once and kept, so paging through the cars is instant
const THC = new Map(), thKey = (k, o) => k + '|' + JSON.stringify(o);
function thumbMake(k, o) { const c = document.createElement('canvas'); c.width = 200; c.height = 96; if (!W3.ready(o) || !W3.draw(c.getContext('2d'), 200, 96, o, {yaw: -2.4, fit: 1, bloom: false})) return null; THC.set(thKey(k, o), c); return c }
function thumbStep() { if (!thumbQ.length || !(garOn || arcOn)) return; const cvs = thumbQ[0], k = +cvs.dataset.th; const o = arcOn ? aObj(k) : gObj(k); const hit = THC.get(thKey(k, o)) || (W3.ready(o) && thumbMake(k, o));
 if (hit) { const g2 = cvs.getContext('2d'); g2.clearRect(0, 0, 200, 96); g2.drawImage(hit, 0, 0); thumbQ.shift(); if (thumbQ.length) thumbStep() } else { thumbQ.push(thumbQ.shift()) } }
// start-up: everything loads behind the load screen (parts, skies, the cars on the first garage page with their thumbnails,
// the arena behind the menu), then the menu fades in ready to go. The rest of the cars load quietly afterwards.
async function bootLoad() {
 const nap = () => new Promise(r => setTimeout(r, 0)), t0 = performance.now(), lg = m => console.log('boot', m, ((performance.now() - t0) / 1000).toFixed(1) + 's');
 showLoad(.04, 'Loading weapons and parts', true); await W3.loadParts(); lg('parts');
 showLoad(.12, 'Loading skies', true); for (const n of new Set([...Object.values(ENVOF), 'night', 'sunset', 'city'])) { await envPre(n); await nap() } lg('skies');
 for (const a of ARENAS) { const im = new Image(); im.src = `shots/${a.id}.jpg` }
 const keep = [...new Set([S.car, S.arcSel ?? S.car, ...IDS.slice(0, 15), ...IDS.filter(i => S.owned[i])])], N = keep.length;
 for (let j = 0; j < N; j++) { const k = keep[j]; showLoad(.2 + .6 * j / N, `Loading cars ${j + 1} of ${N}`, true);
  try { await W3.loadCar(CARS[k].name); thumbMake(k, gObj(k)); thumbMake(k, aObj(k)) } catch (e) {} await nap() }
 lg('cars');
 showLoad(.85, 'Building the arena', true); try { await demo() } catch (e) {} lg('arena');
 showLoad(1, 'Ready', true); try { RD.compile(SC, CAM) } catch (e) {} BOOT = 0;
 bgCars(IDS.filter(i => !keep.includes(i))) }
// the rest of the fleet: one car at a time while on the menus, never during a real match; keep the thumbnails, drop the models
function bgCars(list) { if (!list.length) return; if (G && !G.demo) return setTimeout(() => bgCars(list), 3000);
 const k = list.shift(); W3.loadCar(CARS[k].name).then(() => { thumbMake(k, gObj(k)); thumbMake(k, aObj(k)); if (k !== S.car && !S.owned[k]) W3.drop(CARS[k].name) }).catch(() => {}).finally(() => setTimeout(() => bgCars(list), 120)) }
// drag to spin the car in the garage
{ const h = $('gCv'); let on = 0, lx = 0; h.addEventListener('pointerdown', e => { on = 1; lx = ROT ? e.clientY : e.clientX; try { h.setPointerCapture(e.pointerId) } catch (_) {} }); h.addEventListener('pointermove', e => { if (!on) return; const x = ROT ? e.clientY : e.clientX; gYaw += (x - lx) * .012; lx = x }); for (const v of ['pointerup', 'pointercancel']) h.addEventListener(v, () => on = 0) }
let gT = 0;
function garDraw(dt) {
 if (!garOn && !arcOn) return; gT += dt; thumbStep(); const cvs = $(arcOn ? 'aCv' : 'gCv'), r = cvs.getBoundingClientRect(), d = M.min(1.5, window.devicePixelRatio || 1), w = M.round((ROT ? r.height : r.width) * d), h = M.round((ROT ? r.width : r.height) * d); if (w < 10 || h < 10) return;
 if (cvs.width !== w || cvs.height !== h) { cvs.width = w; cvs.height = h }
 gYaw += dt * .25; aYaw += dt * .25; const o = arcOn ? aObj(aSel) : gObj(gSel), g2 = cvs.getContext('2d'); g2.clearRect(0, 0, w, h); if (!W3.draw(g2, w, h, o, {yaw: arcOn ? aYaw : gYaw, t: gT, zoom: .82, pit: .3})) { g2.fillStyle = '#9aa3ad'; g2.font = '600 15px Chakra Petch'; g2.textAlign = 'center'; g2.fillText('Rolling it out of the shed…', w / 2, h / 2) }
}

// ---------- arcade: every car, fully kitted, scores not cash ----------
let arcOn = 0, aSel = 0, aPage = -1, aYaw = -2.3;
function arcade() { aSel = S.arcSel ?? S.car; show('sArc'); arcOn = 1; arcDraw() }
function arcDraw() { const i = aSel, sp = spOf(i), p = phys(i, AU, S.sv[i]), row = (n, v, mx) => `<div class="st">${n}<i><u style="width:${clamp(v / mx, 0, 1) * 100}%"></u></i></div>`;
 $('aName').innerHTML = `<span class="cls">${CLASS(i)}</span>${CARS[i].name}`; $('aBlurb').innerHTML = `<b style="color:${sp[4]}">${sp[1]}</b> · ${sp[2]}`; $('aSv').innerHTML = svHtml(i);
 $('aStats').innerHTML = row('Speed', p.vmax, 42) + row('Pull', p.acc, 26) + row('Armour', p.hp, 880) + row('Grip', p.grip, 1.8) + row('Weight', p.mass, 4200) + row('Recharge', 14 - sp[3] * p.sp, 10);
 const w = Object.values(S.arc).reduce((a, r) => a + (r.w ? 1 : 0), 0); $('aWins').textContent = `🏆 ${w} / ${IDS.length} cars have a win`; arcPage() }
function arcPage() { const box = $('aCars'), r = box.getBoundingClientRect(), w = ROT ? r.height : r.width, h = ROT ? r.width : r.height, sh = $('app').classList.contains('short');
 const tw = sh ? 104 : 128, th = sh ? 74 : 96, cols = M.max(2, M.floor((w + 6) / (tw + 6))), rows = M.max(1, M.floor((h + 6) / (th + 6))), per = cols * rows, pages = M.ceil(IDS.length / per);
 if (aPage < 0 || aPage >= pages) aPage = M.floor(M.max(0, IDS.indexOf(aSel)) / per); box.style.gridTemplateColumns = `repeat(${cols},minmax(0,1fr))`; box.style.gridTemplateRows = `repeat(${rows},minmax(0,1fr))`;
 W3.preload(IDS.slice(aPage * per, aPage * per + per).concat([aSel]).map(i => CARS[i].name));
 box.innerHTML = IDS.slice(aPage * per, aPage * per + per).map(k => { const rr = S.arc[k] || {}; return `<button class="ct ${k === aSel ? 'on' : ''}" data-a="${k}"><canvas width="200" height="96" data-th="${k}"></canvas><b>${CARS[k].name}</b><em class="own" style="color:${spOf(k)[4]}">${S.ff[k] ? '★ ' : ''}${rr.w ? '🏆 ' + rr.w + ' · ' : ''}${spOf(k)[5]}</em></button>` }).join('');
 $('aPg').textContent = (aPage + 1) + '/' + pages; $('aPrev').disabled = aPage === 0; $('aNext').disabled = aPage >= pages - 1; thumbQ = [...box.querySelectorAll('canvas[data-th]')] }
$('aCars').onclick = e => { const b = e.target.closest('[data-a]'); if (!b) return; sfx.click(); aSel = +b.dataset.a; S.arcSel = aSel; save(); arcDraw() };
$('aPrev').onclick = () => { sfx.click(); aPage--; arcPage() }; $('aNext').onclick = () => { sfx.click(); aPage++; arcPage() };
$('aGo').onclick = () => { audio(); sfx.click(); quick(1) };
addEventListener('resize', () => { if (arcOn) setTimeout(arcPage, 120) });
{ const h = $('aCv'); let on = 0, lx = 0; h.addEventListener('pointerdown', e => { on = 1; lx = ROT ? e.clientY : e.clientX; try { h.setPointerCapture(e.pointerId) } catch (_) {} }); h.addEventListener('pointermove', e => { if (!on) return; const x = ROT ? e.clientY : e.clientX; aYaw += (x - lx) * .012; lx = x }); for (const v of ['pointerup', 'pointercancel']) h.addEventListener(v, () => on = 0) }
function arcResults(me, sv, place) {
 const rows = []; let tot = 0; const add = (t, v) => { if (v > 0) { rows.push([t, v]); tot += v } };
 if (sv) add('Waves survived: ' + M.max(0, G.wave - (me.alive ? 0 : 1)), 500 * G.wave); else add(ord(place) + ' place', [3000, 1500, 700][place - 1] || 200);
 add(G.wrecks + ' wreck' + (G.wrecks === 1 ? '' : 's'), G.wrecks * 500); add('Damage dealt: ' + M.round(G.dealt), M.round(G.dealt * 4)); add('Salvage: ' + (me.salv || 0), (me.salv || 0) * 10); add('Stunts', G.cashAir || 0);
 const r = S.arc[me.i] = S.arc[me.i] || {w: 0, best: 0}; if (place === 1) r.w++; const nb = tot > r.best; r.best = M.max(r.best, tot); save(); sfx.cash();
 const pl = $('rPlace'); pl.textContent = sv ? 'Wave ' + G.wave : ord(place); pl.className = 'place' + (place === 1 || (sv && G.wave >= 5) ? '' : ' bad');
 $('rHead').textContent = place === 1 ? 'Last car running' : sv ? 'They got you' : 'Wrecked'; $('rSub').textContent = 'Arcade · ' + CARS[me.i].name + ' · ' + G.arena.name + (nb ? ' · New best score' : '');
 const st = G.cars.slice().sort((a, b) => (b.alive - a.alive) || (b.deathT - a.deathT)).slice(0, 8);
 $('rStand').innerHTML = st.map((c, k) => `<li class="${c.me ? 'me' : ''}"><b>${k + 1}</b><span>${c.me ? 'You' : c.name} · ${CARS[c.i].name}</span><b>${c.wrecks} ✖</b></li>`).join('');
 $('rEarn').innerHTML = rows.map(x => `<tr><td>${x[0]}</td><td>${x[1].toLocaleString('en-CA')} pts</td></tr>`).join('') + `<tr class="tot"><td>Score</td><td>${tot.toLocaleString('en-CA')}</td></tr><tr><td class="mut">Best with this car</td><td>${r.best.toLocaleString('en-CA')}</td></tr>`;
 $('rNext').textContent = 'Pick Car'; show('sRes'); ffReveal(me.i); $('hud').classList.add('hide'); $('ctl').classList.add('hide'); engSet(0, 0, false) }

function ffReveal(i) { if (!G || !G.ffNew) return; G.ffNew = 0; setTimeout(() => modal(`<h2 style="color:${spOf(i)[4]}">Final Form</h2><p><b>${CARS[i].name}</b> is fully salvaged. It has rebuilt itself into its Final Form: lower, wider, and glowing. You will drive it from the next match on.</p>`), 900) }

// ---------- pause ----------
function pause() { if (!G || G.demo || G.ended || paused) return; paused = true; $('pInfo').textContent = G.mode === 'city' ? 'Scrap City · ' + DIST[M.max(0, G.zone)] : MODES[G.mode].n + ' · ' + G.arena.name; $('sPause').classList.remove('hide'); engSet(0, 0, false); if (musEl) musEl.volume = .15 * mVol() }
function resume() { paused = false; $('sPause').classList.add('hide'); $('sModal').classList.add('hide'); if (musEl) musEl.volume = .4 * mVol() }
$('pauseB').onclick = () => { audio(); pause() }; $('pRes').onclick = () => { sfx.click(); resume() };
$('pRe').onclick = () => { sfx.click(); const o = G.o; paused = false; startMatch(o) };
$('pSet').onclick = () => { sfx.click(); settings() };
$('pQuit').onclick = () => { sfx.click(); veil(() => { paused = false; $('sPause').classList.add('hide'); clearMatch(); toTitle() }) };

// ---------- settings ----------
function settings() {
 const s = S.set, seg = (k, opts) => `<div class="seg">${opts.map(([v, n]) => `<button data-s="${k}" data-v="${v}" class="${s[k] == v ? 'on' : ''}">${n}</button>`).join('')}</div>`;
 modal(`<h2>Settings</h2><div class="setg"><div class="sl"><h4>Sound</h4>${seg('sound', [[1, 'On'], [0, 'Off']])}</div><div class="sl"><h4>Music</h4>${seg('music', [[1, 'On'], [0, 'Off']])}</div>
 <div class="sl"><h4>Announcer</h4>${seg('voice', [[1, 'On'], [0, 'Off']])}</div><div class="sl" style="grid-column:1/-1"><h4>Camera</h4>${seg('cam', [[0, 'Close'], [1, 'Normal'], [2, 'Far'], [3, 'Very Far'], [4, 'Hood']])}</div><div class="sl" style="grid-column:1/-1"><h4>Camera Height</h4>${seg('camH', [[-1, 'Low'], [0, 'Normal'], [1.5, 'High'], [3.5, 'Overhead']])}</div><div class="sl" style="grid-column:1/-1"><h4>Camera Zoom</h4>${seg('camZ', [[.7, 'Closer'], [1, 'Normal'], [1.35, 'Wider'], [1.8, 'Widest']])}<p style="margin:4px 0 0;font-size:12px;color:var(--mut)">In game: mouse wheel or pinch to zoom, drag (or two fingers) to swing round and tilt. Double-click resets.</p></div>
 <div class="sl"><h4>Touch Steering</h4>${seg('steer', [[0, 'Gentle'], [1, 'Normal'], [2, 'Sharp']])}</div><div class="sl"><h4>Handling</h4>${seg('phys', [[0, 'Arcade'], [1, 'Sim']])}</div><div class="sl"><h4>Button Size</h4>${seg('bsz', [[0, 'Small'], [1, 'Medium'], [2, 'Large']])}</div><div class="sl"><h4>Auto Fire: Hood</h4>${seg('afH', [[1, 'On'], [0, 'Off']])}</div><div class="sl"><h4>Auto Fire: Turret</h4>${seg('afR', [[1, 'On'], [0, 'Off']])}</div><div class="sl"><h4>Auto Fire: Rear</h4>${seg('afB', [[1, 'On'], [0, 'Off']])}</div><div class="sl"><h4>Aim Assist</h4>${seg('aim', [[1, 'Strong'], [0, 'Light']])}</div><div class="sl"><h4>Screen Shake</h4>${seg('shake', [[1, 'Full'], [0, 'Soft']])}</div>
 <div class="sl"><h4>Graphics</h4>${seg('q', [[0, 'Auto'], [1, 'Fast'], [2, 'Pretty'], [3, 'Ultra']])}</div><div class="sl"><h4>Frame Counter</h4>${seg('fps', [[0, 'Off'], [1, 'On']])}</div></div>
 <div class="sl devs" style="grid-column:1/-1"><h4>Developer Mode</h4>${DEV ? `<div class="devg"><button data-dv="cash">+ $100,000</button><button data-dv="cars">Unlock All Cars</button><button data-dv="wpn">Unlock All Weapons</button><button data-dv="max">Max This Car</button><button data-dv="ff">Final Form</button><button data-dv="god" class="${s.dGod ? 'on' : ''}">No Damage: ${s.dGod ? 'On' : 'Off'}</button><button data-dv="cd" class="${s.dCd ? 'on' : ''}">No Cooldowns: ${s.dCd ? 'On' : 'Off'}</button><button data-dv="lock">Turn Off</button></div>` : `<div class="devg"><input id="devPw" type="password" autocomplete="off" placeholder="Password" aria-label="Password"><button data-dv="try">Unlock</button><span id="devMsg"></span></div>`}</div>
 <p class="mut khint" style="font-size:13px">Keyboard: arrows or WASD drive, F fires the hood guns, Space or E fires the turret (or the special without one), Q rear weapon, Shift boost, X handbrake, B look back, C camera, P pause. Controllers work too.</p>`) }
// developer mode. The password is never in the code: only a random salt and a fingerprint of a key stretched from it
// (PBKDF2, 600,000 rounds of SHA-256). Unlocking keeps that key on this device; the game re-checks it on every start,
// so switching a setting in the save cannot turn developer mode on. Five wrong tries lock the box for a minute.
let DEV = 0, devFail = 0, devLockT = 0;
const DEVSALT = '46c13596a11cc3b5d900cc0fc41d71d0', DEVFP = 'ecc83bab7e4d09163334493ada9ff82caa4309e7734d469acf18536857ae6c84';
const hx = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join(''), unhx = h => new Uint8Array(h.match(/../g).map(x => parseInt(x, 16)));
async function devKey(pw) { const C = crypto.subtle, k = await C.importKey('raw', new TextEncoder().encode(pw), 'PBKDF2', false, ['deriveBits']); return new Uint8Array(await C.deriveBits({name: 'PBKDF2', salt: unhx(DEVSALT), iterations: 600000, hash: 'SHA-256'}, k, 256)) }
async function devOK(key) { return hx(await crypto.subtle.digest('SHA-256', key)) === DEVFP }
(async () => { try { delete S.set.dev; const k = localStorage.getItem('sd_dk'); if (k && /^[0-9a-f]{64}$/.test(k) && await devOK(unhx(k))) DEV = 1; else localStorage.removeItem('sd_dk') } catch (e) {} })();
$('mBody').addEventListener('click', async e => { const d = e.target.closest('[data-dv]'); if (!d) return; const k = d.dataset.dv, i = S.car; sfx.click();
 if (k === 'try') { const now = Date.now(), msg = $('devMsg'); if (now < devLockT) { msg.textContent = 'Try again in a minute.'; return } const v = ($('devPw').value || '').trim(); $('devPw').value = ''; if (!v) return; msg.textContent = 'Checking...';
  let key = null; try { key = await devKey(v) } catch (er) { msg.textContent = 'Not available in this browser.'; return } if (await devOK(key)) { DEV = 1; devFail = 0; try { localStorage.setItem('sd_dk', hx(key)) } catch (er) {} settings() } else { devFail++; if (devFail >= 5) { devFail = 0; devLockT = now + 60000 } msg.textContent = 'That is not it.' } return }
 if (!DEV) return;
 if (k === 'cash') { S.money += 100000; sfx.cash() } else if (k === 'cars') { S.owned = S.owned.map(() => 1) } else if (k === 'wpn') { S.wOwn = WPN.map(w => w.k) } else if (k === 'max') { for (const q of UPG) S.up[i][q.k] = q.max; S.wLv = S.wLv || {}; for (const w of WPN) S.wLv[w.k] = 2 } else if (k === 'ff') { S.sv[i] = [100, 100, 100, 100]; S.ff[i] = 1 } else if (k === 'god') S.set.dGod = S.set.dGod ? 0 : 1; else if (k === 'cd') S.set.dCd = S.set.dCd ? 0 : 1; else if (k === 'lock') { DEV = 0; S.set.dGod = 0; S.set.dCd = 0; try { localStorage.removeItem('sd_dk') } catch (er) {} }
 save(); try { cashChips() } catch (er) {} settings() });
$('mBody').addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.id === 'devPw') { const b = document.querySelector('[data-dv=try]'); if (b) b.click() } });
$('mBody').addEventListener('click', e => { const b = e.target.closest('[data-s]'); if (!b) return; const k = b.dataset.s; S.set[k] = +b.dataset.v; save(); if (k === 'afH' || k === 'bsz') stickLayout(); audio(); sfx.click(); if (k === 'music' || k === 'sound') { if (!S.set.music || !S.set.sound) { if (musEl) musEl.pause() } else { musK = ''; music(G && !G.demo ? 'race' : 'menu') } } if (k === 'q') { QL = 0; RS = 1; applyQ() } settings() });
const CAMN = ['Close', 'Normal', 'Far', 'Very Far', 'Hood'];
function camNext() { S.set.cam = (S.set.cam + 1) % 5; save(); sfx.click(); sub('Camera: ' + CAMN[S.set.cam], 1) }
$('bCam').onclick = () => { audio(); camNext() };
// progress lives on each device. A save code carries it from one to another
$('tXfer').onclick = () => { audio(); let code = ''; try { code = btoa(unescape(encodeURIComponent(JSON.stringify(S)))) } catch (e) {}
 modal(`<h2>Move Progress</h2><p class="mut" style="font-size:14px">Each device keeps its own progress. To carry it over: copy this code here, open the game on the other device, paste it in this same box and tap Load.</p><textarea id="xCode" spellcheck="false" style="width:100%;height:76px;background:#0b0c0e;color:#cfd4da;border:1px solid #ffffff33;font:12px monospace;padding:6px;user-select:text;-webkit-user-select:text;touch-action:auto">${code}</textarea><div style="display:flex;gap:8px"><button class="btn alt sm" id="xCopy" style="flex:1">Copy Code</button><button class="btn gold sm" id="xLoad" style="flex:1">Load Pasted Code</button></div><p id="xMsg" class="mut" style="font-size:13px;min-height:18px"></p>`);
 $('xCopy').onclick = () => { const t = $('xCode'); t.select(); try { navigator.clipboard.writeText(t.value).then(() => $('xMsg').textContent = 'Copied.', () => { document.execCommand('copy'); $('xMsg').textContent = 'Copied.' }) } catch (e) { document.execCommand('copy'); $('xMsg').textContent = 'Copied.' } };
 $('xLoad').onclick = () => { try { const j = JSON.parse(decodeURIComponent(escape(atob($('xCode').value.trim())))); if (!j || !Array.isArray(j.owned) || !j.set) throw 0; localStorage.setItem(KEY, JSON.stringify(j)); $('xMsg').textContent = 'Loaded. Restarting…'; setTimeout(() => location.reload(), 700) } catch (e) { $('xMsg').textContent = 'That code did not work. Copy the whole thing and try again.' } } };
$('tCred').onclick = () => { audio(); modal(`<h2>Credits</h2><div class="cred"><p><b>Scrap Dome</b> was built from the Wreck Rally and Crumple Zone garages.</p>
 <p>Car models: low-poly cars by Daniel Zhabotinsky (Sketchfab, CC BY 4.0), "Fictional supercar - V12 Goblin" by ollitei (CC BY 4.0), Quaternius LowPoly Cars and Free Low Poly Vehicles Pack by Rgsdev (CC0), Scitizia Rally Fleet 64 by kayquer (CC0). Re-centred, repainted and fitted with the Wreck Rally weapon and upgrade kit.</p>
 <p>Music by Kevin MacLeod (incompetech.com), licensed under Creative Commons: By Attribution 4.0. Tracks: Hitman, Volatile Reaction, Cut And Run, Iron Horse, Movement Proposition, Shiny Tech, Cipher, Enter The Party.</p>
 <p>Impact sounds by Kenney (kenney.nl), CC0. Ground textures from Poly Haven, CC0. Fonts: Teko and Chakra Petch, SIL Open Font License. three.js, MIT licence.</p></div>`) };

// ---------- results ----------
function results() {
 if (!G) return; const me = G.me, sv = G.mode === 'survival', n = G.cars.length, place = sv ? 0 : (me.alive ? 1 : me.place || n), ev = G.o.ev, tier = G.tier;
 const rows = []; let tot = 0; const add = (t, v) => { if (v > 0) { rows.push([t, v]); tot += v } }, arc = G.o.arcade !== undefined;
 if (arc) return arcResults(me, sv, place);
 if (sv) { const w = M.max(0, G.wave - (me.alive ? 0 : 1)); add('Waves survived: ' + w, G.cashWave || 0) }
 else if (ev) add(ord(place) + ' place', TIERS[tier].prize[place - 1] || 0);
 else add(ord(place) + ' place', M.round(([900, 450, 200][place - 1] || 0) * (1 + n * .12) * [.7, 1, 1.4][G.diff] / 10) * 10);
 add(G.wrecks + ' wreck' + (G.wrecks === 1 ? '' : 's'), M.round(G.wrecks * 300 * (1 + tier * .6)));
 add('Damage dealt: ' + M.round(G.dealt), M.round(G.dealt * 2.5 * (1 + tier * .3)));
 add('Salvage: ' + (me.salv || 0), (me.salv || 0) * 8); add('Stunts', G.cashAir || 0); add('Pickups', G.cashPick || 0); add('Smashed crates', G.cashProp || 0);
 S.money += tot; S.st.wrecks += G.wrecks; S.st.dmg += M.round(G.dealt); if (place === 1) S.st.wins++; if (sv) S.st.wave = M.max(S.st.wave, G.wave);
 let unlock = '', ban = null;
 if (ev) { const isB = !!EVENTS[ev[0]][ev[1]][4], k = evKey(ev[0], isB ? 'boss' : ev[1]); if (sv) { S.ev[k] = M.max(S.ev[k] || 0, G.wave - (me.alive ? 0 : 1)) } else S.ev[k] = M.min(S.ev[k] || 99, place);
  if (isB && place === 1) { S.money += TIERS[ev[0]].prize[0]; ban = ['boss', '☠ Boss beaten · +' + fmt(TIERS[ev[0]].prize[0])] }
  if (ev[0] === S.tier && isB && place === 1 && S.tier < 3) { S.tier++; ban = ['circ', '🏆 New circuit open: ' + TIERS[S.tier].n]; G.nextEv = [S.tier, 0] }
  else if (!isB && place === 1 && ev[1] < 4) { const nb = !!EVENTS[ev[0]][ev[1] + 1][4]; ban = ['next', nb ? '☠ The Boss is ready for you' : '✓ Round ' + (ev[1] + 2) + ' unlocked']; G.nextEv = [ev[0], ev[1] + 1] } }
 save(); sfx.cash();
 const pl = $('rPlace'); pl.textContent = sv ? 'Wave ' + G.wave : ord(place); pl.className = 'place' + (place === 1 || (sv && G.wave >= 5) ? '' : ' bad');
 $('rHead').textContent = sv ? (G.wave >= 5 ? 'Still standing, sort of' : 'They got you') : place === 1 ? 'Last car running' : place === 2 ? 'So close' : 'Wrecked';
 $('rSub').textContent = MODES[G.mode].n + ' · ' + G.arena.name + '';
 const st = G.cars.slice().sort((a, b) => (b.alive - a.alive) || (b.deathT - a.deathT)).slice(0, 8);
 $('rStand').innerHTML = sv ? `<li class="me"><b>W${G.wave}</b><span>Best wave ever</span><b>${S.st.wave}</b></li>` : st.map((c, k) => `<li class="${c.me ? 'me' : ''}"><b>${k + 1}</b><span>${c.me ? 'You' : c.name} · ${CARS[c.i].name}</span><b>${c.wrecks} ✖</b></li>`).join('');
 $('rEarn').innerHTML = rows.map(r => `<tr><td>${r[0]}</td><td>+${fmt(r[1])}</td></tr>`).join('') + `<tr class="tot"><td>Total</td><td>${fmt(tot)}</td></tr><tr><td class="mut">Cash now</td><td>${fmt(S.money)}</td></tr>`;
 { const b2 = $('rBan'); b2.className = 'rban ' + (ban ? ban[0] : 'hide'); b2.textContent = ban ? ban[1] : '' }
 $('rNext').textContent = G.nextEv ? (G.nextEv[1] === 0 ? 'Next Circuit ▶' : EVENTS[G.nextEv[0]][G.nextEv[1]][4] ? 'Fight The Boss ▶' : 'Next Round ▶') : ev ? 'Career' : 'Menu'; $('rCar').classList.toggle('hide', !(ev && G.nextEv && G.nextEv[1] > 0)); show('sRes'); $('msg').style.opacity = 0; msgT = 0; { const r = $('sRes'); r.classList.remove('in'); void r.offsetWidth; r.classList.add('in'); [...r.querySelectorAll('.stand li, .earn tr')].forEach((e, k) => e.style.setProperty('--i', k)) } $('hud').classList.add('hide'); $('ctl').classList.add('hide'); engSet(0, 0, false);
 ffReveal(me.i);
}
$('rCar').onclick = () => { sfx.click(); const ev = G && G.o.ev; veil(() => { clearMatch(); toTitle(); if (ev) { cTier = M.min(S.tier, ev[0]); career() } }) };
$('rNext').onclick = () => { sfx.click(); const ev = G && G.o.ev, arc = G && G.o.arcade !== undefined, nx = G && G.nextEv; if (nx && nx[1] > 0) { startEv(nx[0], nx[1]); return } veil(() => { clearMatch(); if (arc) { toTitle(); arcade(); return } if (ev) { toTitle(); cTier = M.min(S.tier, ev[0] + (S.tier > ev[0] ? 1 : 0)); career() } else toTitle() }) };
$('rAgain').onclick = () => { sfx.click(); startMatch(G.o) };
$('rGar').onclick = () => { sfx.click(); garage('res') };
new MutationObserver(() => $('rGar').classList.toggle('hide', !!(G && G.o.arcade !== undefined))).observe($('sRes'), {attributes: true});
