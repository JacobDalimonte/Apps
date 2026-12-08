
// ================= panels =================
function show(id, on) { $(id).classList.toggle('hide', !on) }
function anyPanel() { return ['station', 'map', 'pause', 'dlg'].some(id => !$(id).classList.contains('hide')) }
function dialog(title, html, btns) {
  $('dlgT').textContent = title; $('dlgB').innerHTML = html; const f = $('dlgF'); f.innerHTML = '';
  for (const [t, cls, fn] of btns) { const b = document.createElement('button'); b.className = 'btn ' + (cls || ''); b.textContent = t; b.onclick = () => { sfx('click', .5); show('dlg', false); fn && fn() }; f.appendChild(b) }
  show('dlg', true);
}
function veilDo(fn) { $('veil').classList.add('on'); setTimeout(() => { fn(); renderer.compile(scene, cam); setTimeout(() => $('veil').classList.remove('on'), 80) }, 380) }

// ================= station =================
let STN = null, stTab = 'mis', MIS_LIST = [];
function openStation(st, intro) {
  STN = st; GAME.docked = true; SAVE.st = st.st.id; SAVE.sys = CUR.id; GAME.lastSt = st;
  if (GAME.tut === 2) GAME.tut = 0;
  // free repairs and missile reload when you dock
  if (PLAYER) { PLAYER.alive && removeShip(PLAYER); PLAYER = null }
  dockMission(st.st.id);
  MIS_LIST = genMissions(st.st.id);
  save(); Music.set('hangar'); GAME.mood = 'calm';
  $('stNm').textContent = st.st.name; $('stSys').textContent = SYS[CUR.id].name + ' System';
  show('hud', false); $('ctl').classList.add('off'); show('station', false); $('station').classList.add('side');
  stTab = 'mis'; hangarOpen(intro); if (!intro) hangarUI(true);
  setTimeout(() => say('dock', true), intro ? 2000 : 400);
}
// ----- hangar menu -----
function hangarUI(on) { show('hgUI', on); $('hgUI').classList.remove('sub'); if (on) hgRefresh() }
function hgRefresh() {
  if (!STN) return; const r = rankOf(), d = SHIPS[SAVE.ship], u = SAVE.upg;
  $('hgSt').textContent = STN.st.name; $('hgSys').textContent = `${SYS[CUR.id].name} System · Bay 07`;
  $('hgRank').textContent = `Rank ${r} · ${RANKS[r - 1]}`; $('hgXp').style.width = (r < 20 ? (SAVE.xp - xpFor(r)) / (xpFor(r + 1) - xpFor(r)) * 100 : 100) + '%';
  $('hgCash').textContent = fmt(SAVE.cash) + ' cr';
  $('hgMisS').textContent = SAVE.mission ? 'Active: ' + SAVE.mission.title : `${MIS_LIST.length} contracts on the board`;
  const nextShip = SHIP_ORDER.find(k => !SAVE.owned.includes(k));
  $('hgYardS').textContent = `${SAVE.owned.length} owned${nextShip ? ` · next: ${SHIPS[nextShip].name}` : ' · all ships'}`;
  const lv = Object.values(u).reduce((a, b) => a + b, 0); $('hgUpgS').textContent = `${lv}/30 levels installed`;
  $('hgTrS').textContent = `Hold ${cargoUsed()}/${cargoCap()}`; $('hsMis').textContent = SAVE.mission ? 'Active job' : `${MIS_LIST.length} contracts`; $('hsYard').textContent = `${SAVE.owned.length} owned`; $('hsTr').textContent = `Hold ${cargoUsed()}/${cargoCap()}`; $('hsSup').textContent = `${SAVE.nano} nano · ${SAVE.bat} batt`; $('hgSupS').textContent = `${SAVE.nano} nanobots · ${SAVE.bat} batteries`;
  $('hgShipNm').textContent = d.name; $('hgShipCl').textContent = d.cls;
  $('hgShipSt').innerHTML = `<span>Shields <b>${M.round(d.sh * (1 + .15 * u.shd))}</b></span><span>Hull <b>${M.round(d.hp * (1 + .15 * u.hull))}</b></span><span>Speed <b>${d.spd + u.eng * 6}</b></span><span>Cargo <b>${cargoCap()}</b></span>`;
}
function hgSection(t) {
  if (t === 'set') { settingsDlg(); return }
  sfx('uiswoosh', .35); $('hgUI').classList.add('sub'); show('station', true); stTabSet(t); if (HG) HG.offT = .27;
}
function hgBack() { sfx('uiswoosh', .3, .8); show('station', false); pvStop(); $('hgUI').classList.remove('sub'); if (HG) { HG.offT = 0; HG.view = 'hub'; hgSetShip(SAVE.ship) } hgRefresh() }
const HG_VIEW = { mis: 'mis', yard: 'ship', upg: 'upg', load: 'upg', trade: 'trade', sup: 'sup' };
$('hgHot').addEventListener('click', e => { const b = e.target.closest('.hs'); if (!b) return; sfx('click', .4); if (b.dataset.t === 'go') launch(); else hgSection(b.dataset.t) });
$('hgHot').addEventListener('pointerover', e => { const b = e.target.closest('.hs'); if (HG) HG.hot = b ? b.dataset.t : null; if (b) sfx('droidui', .15, 1.4, null, .15) });
$('hgHot').addEventListener('pointerout', () => { if (HG) HG.hot = null });
$('hgMenu').addEventListener('click', e => { const b = e.target.closest('button'); if (b) { sfx('click', .4); hgSection(b.dataset.t) } });
$('hgLaunch').onclick = () => { sfx('click', .5); launch() };
function stTabSet(t) {
  stTab = t; for (const b of $('stTabs').children) b.classList.toggle('on', b.dataset.t === t);
  $('stCash').textContent = fmt(SAVE.cash) + ' cr'; { const r = rankOf(); $('stSys').textContent = `${SYS[CUR.id].name} System · Rank ${r} ${RANKS[r - 1]} · ${fmt(SAVE.xp - xpFor(r))}/${r < 20 ? fmt(xpFor(r + 1) - xpFor(r)) : 'max'} XP` }
  const B = $('stBody'); pvStop(); if (t !== 'yard' && GAME.hangar) hgSetShip(SAVE.ship); if (HG && GAME.hangar && !$('station').classList.contains('hide')) HG.view = HG_VIEW[t] || 'ship'; hgRefresh();
  if (t === 'mis') {
    const cur = SAVE.mission;
    B.innerHTML = `${cur ? `<div class="mis act" style="margin-bottom:10px"><h3>Active: ${cur.title}</h3><p>${cur.desc}</p><div class="row"><span class="pay">${fmt(cur.reward)} cr</span><button class="btn alt sm" id="mAb">Abandon</button></div></div>` : ''}
    <div class="grid2 misg">${MIS_LIST.map((m, i) => `<div class="mis${m.story !== undefined ? ' story' : ''}"><h3>${m.title}</h3><p>${m.desc}</p><div class="row"><span><span class="pay">${fmt(m.reward)} cr</span> <span class="risk">${m.risk}</span></span>${m.rank && rankOf() < m.rank ? `<button class="btn sm alt" disabled>Rank ${m.rank}</button>` : !repOk(m) ? `<button class="btn sm alt" disabled>Needs ${repTierAt(repNeeds(m)[1])[1]}: Navy</button>` : `<button class="btn sm ${cur && cur.id === m.id ? 'alt' : 'am'}" data-i="${i}" ${cur ? 'disabled' : ''}>${cur && cur.id === m.id ? 'Active' : 'Accept'}</button>`}</div></div>`).join('')}</div>`;
    B.querySelectorAll('[data-i]').forEach(b => b.onclick = () => { acceptMission(MIS_LIST[+b.dataset.i]); stTabSet('mis') });
    const ab = $('mAb'); if (ab) ab.onclick = () => { SAVE.mission = null; save(); stTabSet('mis') };
  } else if (t === 'yard') {
    B.innerHTML = GAME.hangar ? `<div class="yard"><div class="ytree"><div class="yhd"><b id="yNm"></b><span id="yCl"></span><button class="btn alt sm" id="yL">‹</button><button class="btn alt sm" id="yR">›</button></div><div class="tree" id="yTree"></div></div><div class="stats" id="yStats"></div></div>`
      : `<div class="yard"><div class="pvw"><canvas id="pv"></canvas><div class="lbl" id="yNm"></div><div class="cls" id="yCl"></div><button class="nav l" id="yL">‹</button><button class="nav r" id="yR">›</button><div class="drag">Drag to turn</div></div><div class="stats" id="yStats"></div></div>`;
    yardIdx = SHIP_ORDER.indexOf(SAVE.ship); yardShow(); $('yL').onclick = () => { yardIdx = (yardIdx + SHIP_ORDER.length - 1) % SHIP_ORDER.length; yardShow() }; $('yR').onclick = () => { yardIdx = (yardIdx + 1) % SHIP_ORDER.length; yardShow() };
  } else if (t === 'load') {
    const w = WS(), sl = slotsOf(SAVE.ship), all = ['gun', 'mis', 'tur', 'util'];
    const pips = l => `<span class="pips sm">${[0, 1, 2].map(i => `<i class="${i < l ? 'on' : ''}"></i>`).join('')}</span>`;
    B.innerHTML = `<p class="mut" style="margin:0 0 8px;font-size:13.5px">${SHIPS[SAVE.ship].name} has ${sl.length} hardpoints. Weapons are yours for good: buy once, fit on any ship.</p><div class="grid2 ldg">${all.map(slot => {
      const open = sl.includes(slot), cur = w.fit[slot];
      const rows = Object.keys(WPN).filter(k => WPN[k].s === slot).map(k => { const o = WPN[k], l = w.own[k] || 0, fit = cur === k && open;
        const btn = !l ? `<button class="btn sm${SAVE.cash < o.p ? ' alt' : ''}" data-buy="${k}" ${SAVE.cash < o.p || !open ? 'disabled' : ''}>${fmt(o.p)} cr</button>` : fit ? `<button class="btn sm alt" disabled>Fitted</button>` : `<button class="btn sm" data-fit="${k}" ${open ? '' : 'disabled'}>Fit</button>`;
        const upb = l && l < 3 ? `<button class="btn sm alt" data-mk="${k}" ${SAVE.cash < mkCost(k, l) ? 'disabled' : ''}>${MK[l]} · ${fmt(mkCost(k, l))}</button>` : '';
        return `<div class="wrow${fit ? ' on' : ''}"><div><b>${o.n}</b> ${l ? pips(l) : ''}<small>${o.d}</small></div><div class="wb">${upb}${btn}</div></div>` }).join('');
      return `<div class="mis slot${open ? '' : ' locked'}"><h3>${SLOT_N[slot]} <span class="mut" style="font-family:'Exo 2';font-size:13px">${open ? SLOT_D[slot] : slot === 'tur' ? 'Needs a medium or heavy ship' : 'Needs a heavy ship'}</span></h3>${rows}</div>` }).join('')}</div>`;
    B.querySelectorAll('[data-buy]').forEach(b => b.onclick = () => { const k = b.dataset.buy, o = WPN[k]; if (SAVE.cash < o.p) return; SAVE.cash -= o.p; w.own[k] = 1; w.fit[o.s] = k; save(); sfx('alert', .5); say('upgrade', true); stTabSet('load') });
    B.querySelectorAll('[data-fit]').forEach(b => b.onclick = () => { const k = b.dataset.fit; w.fit[WPN[k].s] = k; save(); sfx('droidui', .4); stTabSet('load') });
    B.querySelectorAll('[data-mk]').forEach(b => b.onclick = () => { const k = b.dataset.mk, l = w.own[k], c = mkCost(k, l); if (SAVE.cash < c || l >= 3) return; SAVE.cash -= c; w.own[k] = l + 1; save(); sfx('alert', .5); stTabSet('load') });
  } else if (t === 'upg') {
    const U = [['gun', 'Laser Cannons', 'More damage per bolt (+15% each level).'], ['shd', 'Shield Generator', 'Stronger shields (+15% each level).'], ['hull', 'Armour Plating', 'Tougher hull (+15% each level).'], ['eng', 'Engines', 'More speed, turning and cruise speed.'], ['mis', 'Missile Rack', 'Harder-hitting missiles. Extra missile at levels 3 and 5.'], ['cargo', 'Cargo Hold', 'Expanded hold: +10 cargo slots each level, on every ship you fly.']];
    const cost = (l, k) => k === 'cargo' ? [1200, 2600, 4500, 7000, 10500][l] : [2000, 4500, 8000, 13000, 21000][l];
    B.innerHTML = `<div class="upg">${U.map(([k, n, d]) => { const l = SAVE.upg[k]; return `<div class="up"><h3>${n}<span class="mut">Lv ${l}/5</span></h3><div class="pips">${[0, 1, 2, 3, 4].map(i => `<i class="${i < l ? 'on' : ''}"></i>`).join('')}</div><p>${d}</p>${l < 5 ? `<button class="btn sm am" data-k="${k}" ${SAVE.cash < cost(l, k) ? 'disabled' : ''}>Upgrade · ${fmt(cost(l, k))} cr</button>` : '<button class="btn sm alt" disabled>Maxed</button>'}</div>` }).join('')}</div><p class="mut" style="font-size:13px;margin-top:10px">Upgrades belong to you, not the ship, so they carry over when you buy a new one.</p>`;
    B.querySelectorAll('[data-k]').forEach(b => b.onclick = () => { const k = b.dataset.k, c = cost(SAVE.upg[k], k); if (SAVE.cash < c) return; SAVE.cash -= c; SAVE.upg[k]++; save(); sfx('alert', .5); say('upgrade', true); stTabSet('upg') });
  } else if (t === 'trade') {
    const mk = MARKET[STN.st.id] || { pay: {}, sell: {} }, price = (k, sell) => M.round(COM[k].p * (sell ? (mk.sell[k] || 1.25) : (mk.pay[k] || 1)) * repPrice(sell));
    const have = Object.entries(SAVE.cargo).filter(([, q]) => q > 0);
    const tot = have.reduce((a, [k, q]) => a + price(k) * q, 0);
    B.innerHTML = `<div class="grid2"><div class="mis"><h3>Sell Cargo <span class="mut" style="font-family:'Exo 2';font-size:13px">· Hold ${cargoUsed()}/${cargoCap()}</span></h3>${have.length ? have.map(([k, q]) => `<div class="kv"><span>${COM[k].n} ×${q}${(mk.pay[k] || 1) > 1.1 ? ' <span class="grn">▲ high demand</span>' : (mk.pay[k] || 1) < .95 ? ' <span class="red">▼</span>' : ''}</span><span><b class="am">${price(k)} cr</b> <button class="btn sm alt" data-sell="${k}">Sell</button></span></div>`).join('') + `<div class="row"><span class="pay">${fmt(tot)} cr</span><button class="btn sm am" id="sellAll">Sell All</button></div>` : '<p>Your hold is empty. Loot wrecks and mine asteroids, then sell here.</p>'}</div>
    <div class="mis"><h3>Buy Goods</h3><p>Cheap here. Sell them in another system for a profit.</p>${Object.keys(mk.sell).map(k => `<div class="kv"><span>${COM[k].n}</span><span><b class="am">${price(k, 1)} cr</b> <button class="btn sm alt" data-buy="${k}" ${SAVE.cash < price(k, 1) || cargoUsed() >= cargoCap() ? 'disabled' : ''}>Buy 1</button> <button class="btn sm alt" data-buy5="${k}" ${SAVE.cash < price(k, 1) * 5 || cargoUsed() + 5 > cargoCap() ? 'disabled' : ''}>Buy 5</button></span></div>`).join('')}</div></div>`;
    const sellK = (k, q) => { SAVE.cash += price(k) * q; gainXP(price(k) * q / 25); SAVE.cargo[k] -= q; if (SAVE.cargo[k] <= 0) delete SAVE.cargo[k]; save(); sfx('pickup', .5) };
    B.querySelectorAll('[data-sell]').forEach(b => b.onclick = () => { sellK(b.dataset.sell, SAVE.cargo[b.dataset.sell]); stTabSet('trade') });
    const sa = $('sellAll'); if (sa) sa.onclick = () => { for (const [k, q] of have) sellK(k, q); say('sold'); stTabSet('trade') };
    B.querySelectorAll('[data-buy],[data-buy5]').forEach(b => b.onclick = () => { const k = b.dataset.buy || b.dataset.buy5, q = b.dataset.buy5 ? 5 : 1; if (SAVE.cash < price(k, 1) * q || cargoUsed() + q > cargoCap()) return; SAVE.cash -= price(k, 1) * q; SAVE.cargo[k] = (SAVE.cargo[k] || 0) + q; save(); sfx('click', .5); stTabSet('trade') });
  } else if (t === 'rep') {
    B.innerHTML = repHTML();
  } else if (t === 'sup') {
    const row = (k, n, d, price) => `<div class="up"><h3>${n}<span class="mut">${SAVE[k]}/6</span></h3><p>${d}</p><button class="btn sm am" data-s="${k}" data-p="${price}" ${SAVE.cash < price || SAVE[k] >= 6 ? 'disabled' : ''}>Buy · ${price} cr</button></div>`;
    B.innerHTML = `<div class="upg">${row('nano', 'Nanobots', 'Repair half your hull in flight. Press Repair.', 300)}${row('bat', 'Shield Batteries', 'Refill your shields in flight. Used when the hull is fine.', 250)}<div class="up"><h3>Repairs</h3><p>Your ship is fully repaired and re-armed for free every time you dock.</p></div></div>`;
    B.querySelectorAll('[data-s]').forEach(b => b.onclick = () => { const k = b.dataset.s, p = +b.dataset.p; if (SAVE.cash < p || SAVE[k] >= 6) return; SAVE.cash -= p; SAVE[k]++; save(); sfx('click', .5); stTabSet('sup') });
  }
}
$('stTabs').addEventListener('click', e => { const b = e.target.closest('button'); if (b) { sfx('droidui', .4); stTabSet(b.dataset.t) } });
$('stLaunch').onclick = () => { sfx('click', .5); launch() };
$('stSave').onclick = () => GAME.hangar ? hgBack() : settingsDlg();
function launch() {
  pvStop(); show('station', false); show('hgUI', false);
  if (GAME.hangar) { hangarLaunch(doLaunch); return } doLaunch();
}
function doLaunch() {
  GAME.docked = false; const st = STN;
  spawnPlayer(st.mouth.clone(), st.mouth.clone().add(V3(0, 0, 1000)), 90); sfx('whoosh', .5, .8);
  show('hud', true); $('ctl').classList.toggle('off', !IS_TOUCH); setStickHome();
  setWaypointToMission(); setObj(); sfx('boost', .6, .8); banner('Launch', st.st.name); setTimeout(() => { if (!say.intro) { say.intro = 1; say('intro', true) } else say('launch', true) }, 700);
}
// shipyard preview (its own little renderer; turns only when dragged)
let pvR = null, pvS = null, pvC = null, pvM = null, yardIdx = 0, pvRot = .6, pvDrag = null, pvRaf = 0;
function pvStop() { cancelAnimationFrame(pvRaf); pvRaf = 0 }
function yardShow() {
  const k = SHIP_ORDER[yardIdx], d = SHIPS[k], owned = SAVE.owned.includes(k), cur = SAVE.ship === k;
  $('yNm').textContent = d.name; $('yCl').textContent = d.cls + (cur ? ' · Flying' : owned ? ' · Owned' : '');
  const mx = { spd: 155, trn: 2.3, sh: 330, hp: 370, dmg: 21, mis: 5 }, me = SHIPS[SAVE.ship];
  const bar = (n, v, m, mine) => `<div class="st"><span>${n}</span><div class="tr"><i style="width:${v / m * 100}%"></i>${!cur ? `<s style="left:${M.min(v, mine) / m * 100}%;width:${M.abs(v - mine) / m * 100}%;background:${v > mine ? 'var(--grn)' : 'var(--red)'}"></s>` : ''}</div><b>${v}</b></div>`;
  $('yStats').innerHTML = `<p class="mut" style="margin:0 0 6px;font-size:14px">${d.blurb}</p>${bar('Speed', d.spd, mx.spd, me.spd)}${bar('Agility', +(d.trn * 10).toFixed(0), mx.trn * 10, +(me.trn * 10).toFixed(0))}${bar('Shields', d.sh, mx.sh, me.sh)}${bar('Hull', d.hp, mx.hp, me.hp)}${bar('Guns', d.dmg, mx.dmg, me.dmg)}${bar('Missiles', d.mis, mx.mis, me.mis)}${bar('Cargo', SHIP_CARGO[k], 60, SHIP_CARGO[SAVE.ship])}
    <div style="margin-top:auto;display:flex;gap:8px;align-items:center;flex-wrap:wrap">${cur ? '<button class="btn alt sm" disabled>Current Ship</button>' : owned ? '<button class="btn sm" id="yUse">Fly This Ship</button>' : rankOf() < SHIP_RANK[k] ? `<span class="am rz" style="font-size:18px">${fmt(d.price)} cr</span><button class="btn alt sm" disabled>Requires Rank ${SHIP_RANK[k]}</button>` : `<span class="am rz" style="font-size:18px">${fmt(d.price)} cr</span><button class="btn am sm" id="yBuy" ${SAVE.cash < d.price ? 'disabled' : ''}>Buy</button>`}</div>`;
  const u = $('yUse'); if (u) u.onclick = () => { SAVE.ship = k; save(); sfx('alert', .5); yardShow() };
  const b = $('yBuy'); if (b) b.onclick = () => { if (SAVE.cash < d.price) return; dialog('Buy ' + d.name + '?', `<p>${fmt(d.price)} credits. You keep your current ships and upgrades.</p>`, [['Buy', 'am', () => { SAVE.cash -= d.price; SAVE.owned.push(k); SAVE.ship = k; save(); sfx('alert', .6); GAME.mode = 'camp'; setTimeout(() => say('buy_ship', true), 200); stTabSet('yard') }], ['Cancel', 'alt']]) };
  const tr = $('yTree');
  if (tr) {
    tr.innerHTML = SHIP_ORDER.map((s, i) => { const o = SAVE.owned.includes(s), f = SAVE.ship === s, lk = !o && rankOf() < SHIP_RANK[s]; return `<button class="tn ${f ? 'fly' : o ? 'own' : lk ? 'lock' : 'buy'}${i === yardIdx ? ' sel' : ''}" data-y="${i}"><i>${lk ? 'R' + SHIP_RANK[s] : f ? '▶' : o ? '✓' : 'R' + SHIP_RANK[s]}</i><small>${SHIPS[s].name}</small></button>` }).join('');
    tr.querySelectorAll('[data-y]').forEach(b => b.onclick = () => { yardIdx = +b.dataset.y; sfx('droidui', .3); yardShow() });
    const sel = tr.children[yardIdx]; sel && sel.scrollIntoView({ block: 'nearest', inline: 'center' });
  }
  pvShow(k);
}
function pvShow(k) {
  if (GAME.hangar) { hgSetShip(k); return }
  const c = $('pv'); if (!c) return;
  if (!pvR || pvR.domElement !== c) {
    if (pvR) pvR.dispose();
    pvR = new THREE.WebGLRenderer({ canvas: c, antialias: true, alpha: true }); pvR.outputColorSpace = THREE.SRGBColorSpace; pvR.toneMapping = THREE.ACESFilmicToneMapping;
    pvS = new THREE.Scene(); pvS.add(new THREE.HemisphereLight(0xbfe6ff, 0x101520, 1.4)); const dl = new THREE.DirectionalLight(0xffffff, 2.6); dl.position.set(3, 4, 2); pvS.add(dl); const rl = new THREE.DirectionalLight(0x47d7ff, 1.6); rl.position.set(-3, 1, -3); pvS.add(rl);
    pvC = new THREE.PerspectiveCamera(30, 1, .1, 200);
    c.onpointerdown = e => { pvDrag = e.clientX + e.clientY; c.setPointerCapture(e.pointerId) };
    c.onpointermove = e => { if (pvDrag === null) return; const v = e.clientX + e.clientY; pvRot += (v - pvDrag) * .012; pvDrag = v; pvDraw() };
    c.onpointerup = c.onpointercancel = () => { pvDrag = null };
  }
  if (pvM) pvS.remove(pvM);
  const d = SHIPS[k]; pvM = shipMesh(d, d.tex).m; pvM.scale.setScalar(1 / d.len * 10); pvS.add(pvM);
  pvDraw();
}
function pvDraw() {
  const c = $('pv'); if (!c || !pvR) return; const w = c.clientWidth, h = c.clientHeight; pvR.setPixelRatio(M.min(2, devicePixelRatio)); pvR.setSize(w, h, false);
  pvC.aspect = w / h; pvC.position.set(0, 7, 22); pvC.lookAt(0, -.5, 0); pvC.updateProjectionMatrix(); pvM.rotation.set(0, pvRot, 0); pvR.render(pvS, pvC);
}

// ================= map =================
let mapMode = 'sys', mapSel = null, mapItems = [];
function openMap() { if (GAME.mode !== 'camp' && GAME.mode !== 'battle') return; sfx('zoom', .5); mapMode = GAME.mode === 'battle' ? 'sys' : mapMode; mapSel = null; show('map', true); drawMap(); }
$('bMap').onclick = () => { sfx('click', .5); openMap() };
$('bView').onclick = () => toggleView();
$('mapX').onclick = () => { sfx('click', .5); show('map', false) };
$('mapSeg').addEventListener('click', e => { const b = e.target.closest('button'); if (!b || GAME.mode === 'battle') return; mapMode = b.dataset.m; mapSel = null; for (const x of $('mapSeg').children) x.classList.toggle('on', x === b); drawMap() });
$('mapC').addEventListener('pointerdown', e => {
  const [ax, ay] = toApp(e.clientX, e.clientY); let ox = 0, oy = 0, el = $('mapC');
  while (el && el.id !== 'app') { ox += el.offsetLeft; oy += el.offsetTop; el = el.offsetParent }
  const x = ax - ox, y = ay - oy;
  let best = null, bd = 34;
  for (const it of mapItems) { const d = M.hypot(it.x - x, it.y - y); if (d < bd) { bd = d; best = it } }
  mapSel = best; sfx('click', .4); drawMap();
});
function drawMap() {
  const c = $('mapC'), w = c.clientWidth, h = c.clientHeight, pr = M.min(2, DPR); c.width = w * pr; c.height = h * pr; const x = c.getContext('2d'); x.setTransform(pr, 0, 0, pr, 0, 0);
  x.clearRect(0, 0, w, h); mapItems = [];
  for (const b of $('mapSeg').children) b.classList.toggle('on', b.dataset.m === mapMode);
  const side = $('mapSide');
  if (mapMode === 'sys') {
    const S = SYS[CUR.id]; $('mapT').textContent = S.name + ' System';
    const ext = 18500, sc = M.min(w, h) / 2 / ext * .95, cx = w / 2, cy = h / 2, P = (p) => [cx + p.x * sc, cy + p.z * sc];
    x.strokeStyle = 'rgba(127,216,255,.08)'; x.lineWidth = 1; for (let i = -18; i <= 18; i += 3) { const [a] = P({ x: i * 1000, z: 0 }), [, b] = P({ x: 0, z: i * 1000 }); x.beginPath(); x.moveTo(a, 0); x.lineTo(a, h); x.stroke(); x.beginPath(); x.moveTo(0, b); x.lineTo(w, b); x.stroke() }
    if (S.planet) { const [px, py] = P(S.planet.pos); const g = x.createRadialGradient(px, py, 0, px, py, S.planet.r * sc); g.addColorStop(0, '#' + new THREE.Color(S.planet.atm).getHexString() + '66'); g.addColorStop(1, '#0000'); x.fillStyle = g; x.beginPath(); x.arc(px, py, S.planet.r * sc, 0, TAU); x.fill() }
    for (const f of S.fields) { const [fx, fy] = P(f.pos); x.setLineDash([3, 4]); x.strokeStyle = f.pirates ? 'rgba(255,90,74,.5)' : 'rgba(200,180,160,.5)'; x.beginPath(); x.arc(fx, fy, f.r * sc, 0, TAU); x.stroke(); x.setLineDash([]); x.fillStyle = '#c8b8a8'; x.font = '600 11px "Exo 2"'; x.textAlign = 'center'; x.fillText(f.name, fx, fy + 3); mapItems.push({ x: fx, y: fy, kind: 'field', name: f.name, pos: f.pos, desc: f.pirates ? 'Asteroid field. Pirates hide here.' : 'Asteroid field.' }) }
    for (const L of CUR.lanes) { const [ax, ay] = P(L.ln.a), [bx, by] = P(L.ln.b); x.strokeStyle = '#47d7ff'; x.lineWidth = 2.5; x.beginPath(); x.moveTo(ax, ay); x.lineTo(bx, by); x.stroke(); x.lineWidth = 1; for (const r of L.rings) { const [rx2, ry] = P(r); x.fillStyle = '#bff0ff'; x.beginPath(); x.arc(rx2, ry, 2, 0, TAU); x.fill() } mapItems.push({ x: (ax + bx) / 2, y: (ay + by) / 2, kind: 'lane', name: L.ln.name, pos: L.ln.a.clone().lerp(L.ln.b, .5), desc: 'Trade lane. Fly into either end ring to ride it at 2,500 m/s.' }) }
    for (const b of S.bases || []) { if (baseDead(b.id)) continue; const [bx, by] = P(b.pos); x.strokeStyle = '#ff5a4a'; x.lineWidth = 2; x.strokeRect(bx - 7, by - 7, 14, 14); x.fillStyle = '#ff7a6a'; x.font = '600 12px "Exo 2"'; x.textAlign = 'center'; x.fillText(b.name, bx, by + 22); mapItems.push({ x: bx, y: by, pos: b.pos, name: b.name, kind: 'base' }) }
    for (const g of S.gates) { if (g.hole && !holeFound(g)) continue; const [gx, gy] = P(g.pos); x.strokeStyle = '#ffbf3c'; x.lineWidth = 2.5; x.beginPath(); x.arc(gx, gy, 9, 0, TAU); x.stroke(); x.fillStyle = '#ffbf3c'; x.font = '600 12px "Exo 2"'; x.fillText(g.name, gx, gy - 14); mapItems.push({ x: gx, y: gy, kind: 'gate', name: g.name, pos: g.pos, to: g.to, desc: `Jump gate to the ${SYS[g.to].name} system. Fly through the middle.` }) }
    for (const s of S.stations) { const [sx, sy] = P(s.pos); x.fillStyle = '#ffbf3c'; x.fillRect(sx - 7, sy - 7, 14, 14); x.fillStyle = '#fff'; x.font = '600 12px "Exo 2"'; x.fillText(s.name, sx, sy - 13); mapItems.push({ x: sx, y: sy, kind: 'st', name: s.name, pos: s.pos.clone().add(V3(0, 0, 420)), desc: 'Station. Dock to take missions, buy ships and upgrades, and repair for free.' }) }
    if (S.battle) { for (const c of CAPS) { const [qx, qy] = P(c.pos); x.fillStyle = c.team ? '#ff5a4a' : '#5fe0ff'; x.beginPath(); x.ellipse(qx, qy, 12, 5, 0, 0, TAU); x.fill(); x.fillText(c.name, qx, qy - 10) } }
    for (const s of SHIPS_LIVE) { if (s.player) continue; const [sx, sy] = P(s.pos); x.fillStyle = s.team === 1 ? '#ff5a4a' : s.team === 2 ? '#d8dee6' : '#5fe0ff'; x.beginPath(); x.arc(sx, sy, 2.2, 0, TAU); x.fill() }
    const m = SAVE.mission; if (m && m.sys === CUR.id) { const mp = missionPos(m), [mx, my] = P(mp); x.strokeStyle = '#ffbf3c'; x.lineWidth = 2; x.beginPath(); x.moveTo(mx, my - 10); x.lineTo(mx + 10, my); x.lineTo(mx, my + 10); x.lineTo(mx - 10, my); x.closePath(); x.stroke(); mapItems.push({ x: mx, y: my, kind: 'mis', name: m.title, pos: mp, desc: m.desc }) }
    if (GAME.wp && GAME.wp.sys === CUR.id) { const [wx, wy] = P(GAME.wp.pos); x.strokeStyle = '#ffbf3c'; x.setLineDash([4, 4]); x.beginPath(); x.moveTo(...P(PLAYER ? PLAYER.pos : V3())); x.lineTo(wx, wy); x.stroke(); x.setLineDash([]) }
    if (PLAYER) { const [px, py] = P(PLAYER.pos), f = fwdOf(PLAYER, _v4); const a = M.atan2(f.z, f.x); x.save(); x.translate(px, py); x.rotate(a); x.fillStyle = '#fff'; x.beginPath(); x.moveTo(10, 0); x.lineTo(-6, -6); x.lineTo(-3, 0); x.lineTo(-6, 6); x.fill(); x.restore() }
    if (mapSel) { x.strokeStyle = '#fff'; x.lineWidth = 1.5; x.beginPath(); x.arc(mapSel.x, mapSel.y, 16, 0, TAU); x.stroke() }
    const sel = mapSel;
    side.innerHTML = sel ? `<h3>${sel.name}</h3><p>${sel.desc}</p>${PLAYER ? `<p class="cy">${fmtD(sel.pos.distanceTo(PLAYER.pos))} away</p>` : ''}<button class="btn sm" id="mWp">Set Waypoint</button><button class="btn am sm" id="mAp">Autopilot</button>` : `<h3>${S.name}</h3><p>${S.desc}</p><p>Tap a station, gate, lane or field to set a course. Autopilot uses trade lanes and cruise engines for you.</p>${SAVE.mission ? `<button class="btn am sm" id="mMis">Course To Mission</button>` : ''}`;
    if (sel) { $('mWp').onclick = () => { GAME.wp = { sys: CUR.id, pos: sel.pos.clone(), label: sel.name, kind: sel.kind }; show('map', false) }; $('mAp').onclick = () => { GAME.wp = { sys: CUR.id, pos: sel.pos.clone(), label: sel.name, kind: sel.kind }; GAME.ap = true; apHold = 0; show('map', false); banner('Autopilot', sel.name) } }
    const mm = $('mMis'); if (mm) mm.onclick = () => { setWaypointToMission(); GAME.ap = true; show('map', false); banner('Autopilot', SAVE.mission.title) };
  } else {
    $('mapT').textContent = 'Sector Map';
    const known = k => !SYS[k].hidden || (SAVE.found && SAVE.found[k]);
    const ks = Object.keys(SYS).filter(known), gx = ks.map(k => SYS[k].gal[0]), gy = ks.map(k => SYS[k].gal[1]);
    const x0 = M.min(...gx), x1 = M.max(...gx), y0 = M.min(...gy), y1 = M.max(...gy), mw = w * .62, pad = 60;
    const sc = M.min((mw - pad * 2) / M.max(1, x1 - x0), (h - pad * 2) / M.max(.8, y1 - y0));
    const P = s => [pad + (s.gal[0] - x0) * sc + (mw - pad * 2 - (x1 - x0) * sc) / 2, pad + (s.gal[1] - y0) * sc + (h - pad * 2 - (y1 - y0) * sc) / 2];
    x.lineWidth = 2;
    for (const k of ks) for (const g of SYS[k].gates) { if (!known(g.to) || (g.hole && !holeFound(g))) continue; const [ax, ay] = P(SYS[k]), [bx, by] = P(SYS[g.to]); x.strokeStyle = g.hole ? 'rgba(192,140,255,.7)' : 'rgba(255,191,60,.45)'; x.setLineDash(g.hole ? [6, 6] : []); x.beginPath(); x.moveTo(ax, ay); x.lineTo(bx, by); x.stroke() }
    x.setLineDash([]);
    for (const k of ks) {
      const S = SYS[k], [px, py] = P(S), col = '#' + new THREE.Color(S.col[1]).getHexString();
      const g = x.createRadialGradient(px, py, 0, px, py, 40); g.addColorStop(0, col + 'aa'); g.addColorStop(1, col + '00'); x.fillStyle = g; x.beginPath(); x.arc(px, py, 40, 0, TAU); x.fill();
      x.fillStyle = col; x.beginPath(); x.arc(px, py, 10, 0, TAU); x.fill();
      if (k === CUR.id) { x.strokeStyle = '#fff'; x.beginPath(); x.arc(px, py, 16, 0, TAU); x.stroke() }
      x.fillStyle = '#fff'; x.font = '400 14px Orbitron'; x.textAlign = 'center'; x.fillText(S.name, px, py + 32);
      x.font = '600 11px "Exo 2"'; x.fillStyle = S.battle ? '#ff7a6a' : S.hostile > .6 ? '#ffbf3c' : '#8ea3bd'; x.fillText(S.battle ? 'Warzone' : S.hostile > .6 ? 'Lawless' : S.hostile > .35 ? 'Some pirates' : 'Patrolled', px, py + 46);
      mapItems.push({ x: px, y: py, sys: k });
    }
    const sel = mapSel && mapSel.sys;
    side.innerHTML = sel ? `<h3>${SYS[sel].name}</h3><p>${SYS[sel].desc}</p>${sel !== CUR.id ? `<p class="cy">${sysPath(CUR.id, sel).length - 1} jump${sysPath(CUR.id, sel).length > 2 ? 's' : ''} away</p><button class="btn sm" id="gWp">Plot Route</button><button class="btn am sm" id="gAp">Autopilot</button>` : '<p class="cy">You are here.</p>'}` : '<h3>Sector</h3><p>Systems linked by jump gates. Dashed purple lines are jump holes you have found. Tap one to plot a route.</p>';
    const go = (ap) => { const S = SYS[sel]; const dest = S.stations[0] ? S.stations[0].pos.clone().add(V3(0, 0, 420)) : V3(0, 0, -2000); GAME.wp = { sys: sel, pos: dest, label: S.stations[0] ? S.stations[0].name : S.name, kind: S.stations[0] ? 'st' : 'pt' }; if (ap) { GAME.ap = true; apHold = 0 } show('map', false); banner(ap ? 'Autopilot' : 'Route Plotted', SYS[sel].name) };
    const a = $('gWp'), b = $('gAp'); if (a) a.onclick = () => go(false); if (b) b.onclick = () => go(true);
  }
}

// ================= pause, settings, controls, credits =================
function openPause() {
  if (GAME.mode === 'title') return;
  GAME.paused = true; show('pause', true);
  const B = $('pzBody');
  B.innerHTML = `<button class="btn" id="pRes">Resume</button><button class="btn alt" id="pSet">Settings</button><button class="btn alt" id="pHow">Controls</button>${GAME.mode === 'camp' && SAVE.mission ? '<button class="btn alt" id="pAb">Abandon Mission</button>' : ''}<button class="btn red" id="pQuit">${GAME.mode === 'camp' ? 'Save And Quit' : 'Quit Battle'}</button>`;
  $('pRes').onclick = () => { sfx('click', .5); closePause() };
  $('pSet').onclick = () => settingsDlg(); $('pHow').onclick = () => howDlg();
  const ab = $('pAb'); if (ab) ab.onclick = () => { SAVE.mission = null; save(); setObj(); closePause() };
  $('pQuit').onclick = () => { sfx('click', .5); closePause(); toTitle() };
}
function closePause() { GAME.paused = false; show('pause', false) }
$('bPause').onclick = () => { sfx('click', .5); openPause() };
function settingsDlg() {
  if (SAVE.set.assist === undefined) SAVE.set.assist = 1;
  const s = SAVE.set, seg = (k, opts) => `<div class="seg" data-k="${k}">${opts.map((o, i) => `<button data-v="${i}" class="${s[k] === i ? 'on' : ''}">${o}</button>`).join('')}</div>`;
  dialog('Settings', `<div class="setrow"><span>Difficulty</span>${seg('diff', ['Easy', 'Normal', 'Hard'])}</div>
  <div class="setrow"><span>Music</span><input type="range" min="0" max="1" step=".05" value="${s.music}" data-r="music"></div>
  <div class="setrow"><span>Effects</span><input type="range" min="0" max="1" step=".05" value="${s.sfx}" data-r="sfx"></div>
  <div class="setrow"><span>Steering Sensitivity</span><input type="range" min=".5" max="1.5" step=".05" value="${s.sens}" data-r="sens"></div>
  <div class="setrow"><span>Pitch</span>${seg('invert', ['Normal', 'Inverted'])}</div>
  <div class="setrow"><span>Co-Pilot (D.E.N.N.I.S. AI)</span>${seg('copilot', ['Off', 'On'])}</div>
  <div class="setrow"><span>Flight Assist</span>${seg('assist', ['Off', 'On'])}</div>
  <div class="setrow"><span>Camera</span>${seg('view', ['Chase', 'Cockpit'])}</div>
  <div class="setrow"><span>Auto Fire</span>${seg('auto', ['Off', 'On'])}</div>
  <div class="setrow"><span>Aim Assist</span>${seg('aim', ['Off', 'On'])}</div>
  <div class="setrow"><span>Screen Shake</span>${seg('shake', ['Off', 'On'])}</div>
  <div class="setrow"><span>Glow Effects</span>${seg('glow', ['Off', 'On'])}</div>
  <div class="setrow"><span>Pilot Name</span><input type="text" id="sName" maxlength="16" value="${SAVE.name.replace(/"/g, '')}"></div>
  <p class="mut" style="font-size:12px">Easy: enemies hit softer, miss more and your shields recharge faster.</p>`, [['Done', '', () => { SAVE.name = ($('sName') ? $('sName').value.trim() : '') || 'Ace'; save() }]]);
  $('dlgB').querySelectorAll('.seg').forEach(g => g.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; s[g.dataset.k] = +b.dataset.v; for (const x of g.children) x.classList.toggle('on', x === b); save(); sfx('click', .4) }));
  $('dlgB').querySelectorAll('[data-r]').forEach(r => r.addEventListener('input', () => { s[r.dataset.r] = +r.value; Music.vol(); save() }));
  const n = $('sName'); n.addEventListener('change', () => { SAVE.name = n.value.trim() || 'Ace'; save() });
}
function howDlg() {
  dialog('Controls', `<div class="kv"><b>Touch</b><span></span></div>
  <p class="mut" style="font-size:14px">Left side: drag to steer. Your guns fire on their own whenever an enemy is in your sights. Tap an enemy to target it. Right thumb: Missile (keep the target in your sights until it says Locked), Boost (hold), Evade and Repair. Cruise is top left.</p>
  <div class="kv" style="margin-top:6px"><b>Mouse And Keyboard</b><span></span></div>
  <p class="mut" style="font-size:14px">The mouse cursor steers (like Freelancer). Left click or Space: fire. Right click or E: missile. Shift: boost. W/S: throttle. A/D: roll. X: evade. R: repair. T or Tab: next target. Z: cruise engine. F: dock or exit a lane. M: map. V: chase or cockpit view. Esc: pause.</p>
  <div class="kv" style="margin-top:6px"><b>Controller</b><span></span></div>
  <p class="mut" style="font-size:14px">Left stick steers, right stick rolls. RT fire, LT boost, RB missile, LB target, B evade, X repair, A dock or exit a lane. Click the left stick for cruise, click the right stick to switch view. Y or Back map, Start pause.</p>`, [['Got It', '']]);
}
function creditsDlg() {
  dialog('Credits', `<p style="font-size:14px"><b>Nova Lanes</b> is an original game. Gameplay ideas inspired by classic space combat and space trading games.</p>
  <p class="mut" style="font-size:13px"><b>Ships, turrets:</b> Quaternius Ultimate Spaceships and Turret Pack (quaternius.com), CC0.<br><b>Hull textures:</b> ambientCG MetalPlates013 and Metal032, CC0.<br><b>Sound effects:</b> from the Sonniss GDC game audio bundles (royalty-free): Rescopic Sound, BluezoneCorp, David Dumais, Chupapsound, CB Sounddesign, 344 Audio, Mechanical Wave, InMotionAudio, Justsoundeffects, Doex Studio.<br><b>Co-pilot voice:</b> original lines, voiced with Piper TTS and the LibriTTS voice model (CC BY 4.0).<br><b>Music:</b> Tanner Helland (github.com/tannerhelland/free-music), CC BY 4.0: Deeper, From Here, Daybreak, Defiance, Syntheticity, Assault on Mist Castle, Cyaron's Gate, Retribution, Destiny, Dark Knight, Now or Never. "Out There" by yd and "Space Music" by mrpoly (OpenGameArt), CC0. Kevin MacLeod (incompetech.com), CC BY 4.0: Cipher, Shiny Tech.<br><b>Code:</b> three.js (MIT). <b>Fonts:</b> Orbitron and 'Exo 2' (SIL OFL).</p>`, [['Close', '']]);
}
$('credits').onclick = () => creditsDlg();
$('tSet').onclick = () => { sfx('click', .5); settingsDlg() };
$('tHow').onclick = () => { sfx('click', .5); howDlg() };
$('tCamp').onclick = () => { unlockAudio(); sfx('click', .5); startMode('camp') };
$('tBattle').onclick = () => { unlockAudio(); sfx('click', .5); startMode('battle') };

// ================= modes =================
function startMode(mode) {
  show('title', false); show('credits', false); for (const id of ['station', 'map', 'pause', 'dlg', 'hgUI']) show(id, false); hangarClose();
  GAME.paused = false; GAME.lane = null; GAME.jump = null; GAME.dock = null; GAME.ap = null; GAME.wp = null; tunnel.visible = false;
  veilDo(() => {
    GAME.mode = mode;
    if (mode === 'battle') {
      SAVE_SHIP_BACK = SAVE.ship;
      enterSystem('front'); clearShips(); clearCaps(); GAME.frontWon = 0; startBattle(true);
      const c = GAME.battle.ally; capWorld(c, c.hangar, _v1); spawnPlayer(V3(-150, -60, -1500), V3(0, 0, 2600), 110);
      show('hud', true); $('ctl').classList.toggle('off', !IS_TOUCH); setStickHome(); setObj();
      setTimeout(() => { banner('Fleet Assault', 'Take down the Tyrant\'s shield generators'); say('hostile', true) }, 700);
    } else {
      const first = !SAVE.started; SAVE.started = 1; save();
      const sys = SAVE.sys && SYS[SAVE.sys] && !SYS[SAVE.sys].battle ? SAVE.sys : stationSys(SAVE.st);
      enterSystem(sys);
      const st = CUR.stations.find(s => s.st.id === SAVE.st) || CUR.stations[0];
      if (first) {
        // first flight: a pirate raid on Haven Station teaches the basics
        STN = st; spawnPlayer(st.dock.clone(), st.dock.clone().add(V3(0, 0, 1000)), 70);
        show('hud', true); $('ctl').classList.toggle('off', !IS_TOUCH); setStickHome();
        GAME.tut = 1; const raid = spawnPack(st.dock.clone().add(V3(300, 60, 1500)), 3, 'pir', 'tut', .25); for (const r of raid) { r.def = Object.assign({}, r.def); r.hp = r.hpMax = r.hp * .6; r.sh = r.shMax = r.sh * .5 }
        setObj(); setTimeout(() => { say('hostile', true); banner('Pirate Raid', IS_TOUCH ? 'Steer with your left thumb. Your guns fire on their own' : 'Steer with the mouse, click to fire') }, 900);
      } else openStation(st);
    }
  });
}
let SAVE_SHIP_BACK = null;
function toTitle() {
  for (const id of ['station', 'map', 'pause', 'dlg', 'hud', 'hgUI']) show(id, false); $('ctl').classList.add('off');
  veilDo(() => { hangarClose(); GAME.docked = false;
    GAME.mode = 'title'; GAME.lane = null; GAME.jump = null; GAME.dock = null; GAME.ap = null; GAME.tut = 0; tunnel.visible = false; $('hyper').classList.remove('on');
    enterSystem('front'); clearShips(); clearCaps(); GAME.frontWon = 0; startBattle(true); GAME.battle.demo = true;
    show('title', true); show('credits', true); Music.set('calm'); GAME.mood = 'calm';
    $('tCamp').textContent = SAVE.started ? 'Continue Campaign' : 'Campaign';
  });
}
