// ===== Shear Force — HUD, menus, input, loop =====
const IMG = {}; ['crosshair_red_large', 'crosshair_white_large', 'icon_bullet_gold_long', 'icon_bullet_empty_long', 'text_ready', 'text_go'].forEach(n => { const i = new Image(); i.src = 'fx/' + n + '.png'; IMG[n] = i });
const HB = {}; // hud buttons
function txt(s, x, y, size, col, align = 'center') { hc.font = `${size}px Bangers`; hc.textAlign = align; hc.lineJoin = 'round'; hc.lineWidth = size * .2; hc.strokeStyle = 'rgba(0,0,0,.75)'; hc.strokeText(s, x, y); hc.fillStyle = col; hc.fillText(s, x, y) }
function heart(x, y, r, col) { hc.beginPath(); hc.moveTo(x, y + r * .9); hc.bezierCurveTo(x - r * 1.6, y - r * .2, x - r * .7, y - r * 1.3, x, y - r * .45); hc.bezierCurveTo(x + r * .7, y - r * 1.3, x + r * 1.6, y - r * .2, x, y + r * .9); hc.fillStyle = col; hc.fill(); hc.lineWidth = 2; hc.strokeStyle = 'rgba(0,0,0,.5)'; hc.stroke() }
function drawHUD() {
  hc.setTransform(HDPR, 0, 0, HDPR, 0, 0); hc.clearRect(0, 0, SW, SH);
  if (G.state !== 'play' && G.state !== 'dying' && G.state !== 'pause') return;
  const L = Math.max(SAFE.l, 8) + 10, Rr = SW - Math.max(SAFE.r, 8) - 10, T = Math.max(SAFE.t, 4) + 10, B = SH - Math.max(SAFE.b, 4) - 10, u = clamp(SH / 420, .8, 1.5);
  // warnings over wolves about to fire
  const warnAt = (pos, k, dur) => { const p = proj(pos); const pr = clamp(k / dur, 0, 1); hc.save(); hc.translate(p.x, p.y - 26 * u); hc.strokeStyle = `rgba(255,60,40,${.6 + .4 * (1 - pr)})`; hc.lineWidth = 4 * u; hc.beginPath(); hc.arc(0, 0, (14 + 30 * pr) * u, 0, Math.PI * 2); hc.stroke(); txt('!', 0, 10 * u, 30 * u, '#ff4a3a'); hc.restore() };
  for (const e of ENEMIES) if (!e.dead && e.st === 'aim' && e.warn > 0) warnAt(headPos(e.C, V3()).add(V3(0, .35, 0)), e.warn, e.warnDur);
  for (const e of ENEMIES) if (!e.dead && e.type === 'robot' && e.hp < TYPES.robot.hp) { const p = proj(headPos(e.C, V3()).add(V3(0, .6, 0))), w = 70 * u; hc.fillStyle = 'rgba(0,0,0,.6)'; hc.fillRect(p.x - w / 2 - 2, p.y - 2, w + 4, 9 * u + 4); hc.fillStyle = '#66ccff'; hc.fillRect(p.x - w / 2, p.y, w * e.hp / TYPES.robot.hp, 9 * u) }
  // hearts + score
  for (let i = 0; i < D().hearts; i++) heart(L + 16 * u + i * 34 * u, T + 16 * u, 12 * u, i < HERO.hearts ? '#ff4a3a' : 'rgba(0,0,0,.35)');
  txt(ST.score.toLocaleString(), L, T + 62 * u, 32 * u, '#fff', 'left');
  if (ST.combo > 1 && G.t - ST.comboT < 1.8) txt('COMBO x' + ST.combo, L, T + 90 * u, 18 * u, '#ffd36b', 'left');
  if (phase === 'fight') txt('Wave ' + Math.min(waveI + 1, ARENA.waves.length) + ' / ' + ARENA.waves.length, SW / 2, T + 22 * u, 22 * u, '#fff');
  // pause
  HB.pause = { x: Rr - 24 * u, y: T + 22 * u, r: 26 * u }; hc.fillStyle = 'rgba(0,0,0,.45)'; hc.beginPath(); hc.arc(HB.pause.x, HB.pause.y, 24 * u, 0, 7); hc.fill(); hc.fillStyle = '#fff'; hc.fillRect(HB.pause.x - 9 * u, HB.pause.y - 11 * u, 6 * u, 22 * u); hc.fillRect(HB.pause.x + 3 * u, HB.pause.y - 11 * u, 6 * u, 22 * u);
  // ammo
  if (HERO.gun === 'pistol') { const bi = IMG.icon_bullet_gold_long, be = IMG.icon_bullet_empty_long, bw = 14 * u, bh = 38 * u; for (let i = 0; i < 8; i++) { const im = i < HERO.ammo ? bi : be; if (im.complete) hc.drawImage(im, Rr - bw - i * (bw + 4 * u), B - bh, bw, bh) }
    if (HERO.ammo === 0) txt(HERO.up > .5 ? 'LET GO TO RELOAD' : 'RELOADING', Rr, B - bh - 12 * u, 18 * u, (G.t * 3) % 1 < .6 ? '#ff5a4a' : '#fff', 'right') }
  else { txt(GUNS[HERO.gun].name, Rr, B - 40 * u, 22 * u, '#ffd36b', 'right'); txt(String(HERO.gAmmo), Rr, B - 6 * u, 36 * u, '#fff', 'right') }
  if (G.slowmo > 0) txt('SLOW-MO', Rr, B - 70 * u, 18 * u, '#9fd6ff', 'right');
  // crosshair
  if (INPUT.down && phase === 'fight' && HERO.up > .3) { const im = IMG.crosshair_red_large; if (im.complete) hc.drawImage(im, INPUT.sx - 24 * u, INPUT.sy - 24 * u, 48 * u, 48 * u) }
  else if (INPUT.mouse && G.state === 'play') { const im = IMG.crosshair_white_large; if (im.complete) hc.drawImage(im, INPUT.sx - 20 * u, INPUT.sy - 20 * u, 40 * u, 40 * u) }
  // floating text
  for (const q of TXT) { const k = q.t / (q.big ? 1.5 : .9); hc.globalAlpha = 1 - Math.max(0, k - .6) / .4; if (q.p) { const p = proj(q.p); txt(q.s, p.x, p.y - 30 * u - k * 40 * u, (q.big ? 34 : 22) * u * (1 + .3 * Math.max(0, .15 - q.t) / .15), q.c) } else txt(q.s, SW / 2, SH * .3 - k * 20 * u, (q.big ? 40 : 24) * u, q.c); hc.globalAlpha = 1 }
  // banners (Kenney Ready / Go lettering)
  if (banner) { const k = banner.t / banner.d, a = k < .15 ? k / .15 : k > .8 ? (1 - k) / .2 : 1, sc = 1 + .25 * (1 - ease(banner.t * 5)); hc.save(); hc.globalAlpha = a; hc.translate(SW / 2, SH * .4); hc.scale(sc, sc);
    if (banner.img && IMG[banner.img].complete) { const im = IMG[banner.img], h = 70 * u, w = im.width / im.height * h; hc.drawImage(im, -w / 2, -h / 2, w, h) } else txt(banner.s, 0, 0, 50 * u, banner.c || '#fff'); hc.restore() }
  // tutorial
  if (tut) { const pulse = .9 + .1 * Math.sin(G.t * 8);
    if (tut.k === 'shoot' && tut.e && !tut.e.dead) { const p = proj(headPos(tut.e.C, V3())); txt(IS_TOUCH ? 'Touch And Hold To Shoot' : 'Hold The Mouse To Shoot', p.x, p.y - 64 * u, 26 * u * pulse, '#ffd36b'); txt('▼', p.x, p.y - 32 * u, 24 * u, '#ffd36b') }
    if (tut.k === 'duck') { hc.fillStyle = 'rgba(0,0,0,.6)'; hc.fillRect(SW / 2 - 230 * u, SH * .18, 460 * u, 76 * u); txt('Red ! = About To Fire', SW / 2, SH * .18 + 30 * u, 22 * u, '#ff6a5a'); txt(IS_TOUCH ? 'Lift Your Finger To Duck!' : 'Let Go Of The Mouse To Duck!', SW / 2, SH * .18 + 62 * u, 24 * u * pulse, '#fff') }
    if (tut.k === 'reload') { hc.fillStyle = 'rgba(0,0,0,.6)'; hc.fillRect(SW / 2 - 200 * u, SH * .18, 400 * u, 50 * u); txt('Let Go To Duck And Reload', SW / 2, SH * .18 + 34 * u, 22 * u, '#ffd36b') } }
  // edges: hurt (never full screen), duck tint, slow-mo tint
  if (vignette > 0) { const g = hc.createRadialGradient(SW / 2, SH / 2, Math.min(SW, SH) * .35, SW / 2, SH / 2, Math.max(SW, SH) * .7); g.addColorStop(0, 'rgba(255,0,0,0)'); g.addColorStop(1, `rgba(200,0,0,${vignette * .55})`); hc.fillStyle = g; hc.fillRect(0, 0, SW, SH) }
  if (G.slowmo > 0) { const g = hc.createRadialGradient(SW / 2, SH / 2, Math.min(SW, SH) * .4, SW / 2, SH / 2, Math.max(SW, SH) * .7); g.addColorStop(0, 'rgba(80,160,255,0)'); g.addColorStop(1, 'rgba(80,160,255,.3)'); hc.fillStyle = g; hc.fillRect(0, 0, SW, SH) }
}

// ---------- menus ----------
const OVS = ['title', 'stagesel', 'help', 'settings', 'pause', 'results', 'cont', 'load'];
let backTo = 'title';
function show(id) { OVS.forEach(o => $('#' + o).classList.toggle('on', o === id)) }
function hideAll() { OVS.forEach(o => $('#' + o).classList.remove('on')) }
function veil(fn) { const v = $('#veil'); v.style.opacity = 1; setTimeout(() => { fn(); v.style.opacity = 0 }, 260) }
function updBest() { const h = SAVE.high[0]; $('#best').textContent = h ? `High Score ${h.s.toLocaleString()} · ${h.n}` : `Callsign: ${SAVE.name}` }
function toTitle() { G.state = 'title'; hideAll(); show('title'); updBest(); music('city'); titleScene() }
$('#bStart').onclick = () => { unlock(); sfx('click', .7); go(0) };
$('#bStages').style.display = 'none';
$('#bStages').onclick = () => { buildStages(); backTo = 'title'; show('stagesel') };
$('#bHelp').onclick = () => { backTo = 'title'; show('help') };
$('#bSet').onclick = () => { fillSettings(); backTo = 'title'; show('settings') };
$$('[data-back]').forEach(b => b.onclick = () => show(backTo));
const STAGE_PICS = ['fx/shot_0.jpg'];
function buildStages() {
  if (typeof STAGE_DEFS === 'undefined') return; $('#stageList').innerHTML = STAGE_DEFS.map((s, i) => `<div class="stage ${i < SAVE.unlocked ? '' : 'lock'}" data-i="${i}"><img src="fx/shot_${i}.jpg" alt=""><div class="nm">${i + 1}. ${s.name}</div><div class="sc">${'★'.repeat(SAVE.stars[i] || 0)}${'☆'.repeat(3 - (SAVE.stars[i] || 0))} Best ${(SAVE.best[i] || 0).toLocaleString()}</div></div>`).join('')
    + `<div class="stage lock"><div class="nm" style="padding:30px 10px">2. Wool Street (Coming Soon)</div></div><div class="stage lock"><div class="nm" style="padding:30px 10px">3. Wolf Den (Coming Soon)</div></div>`;
  $$('.stage').forEach(el => el.onclick = () => { unlock(); go(+el.dataset.i) });
}
function seg(id, key, conv = v => v) { const el = $(id); el.querySelectorAll('button').forEach(b => { b.classList.toggle('sel', String(SAVE[key]) === b.dataset.v); b.onclick = () => { SAVE[key] = conv(b.dataset.v); persist(); seg(id, key, conv); setVol(); if (key === 'gfx') layout() } }) }
function fillSettings() {
  $('#sName').value = SAVE.name; $('#sName').oninput = e => { SAVE.name = e.target.value.trim().slice(0, 14) || 'Sgt. Woolsey'; persist() };
  seg('#sDiff', 'diff', Number); seg('#sGfx', 'gfx', Number); seg('#sSpeed', 'speed', Number); seg('#sShake', 'shake', Number); seg('#sHap', 'hap', Number);
  $('#sMus').value = SAVE.mus; $('#sSfx').value = SAVE.sfx; $('#sMus').oninput = e => { SAVE.mus = +e.target.value; setVol(); persist() }; $('#sSfx').oninput = e => { SAVE.sfx = +e.target.value; setVol(); persist(); sfx('shot', .6) };
}
G.pause = () => { if (G.state !== 'play') return; G.state = 'pause'; INPUT.down = false; show('pause') };
$('#pResume').onclick = () => { hideAll(); G.state = 'play'; last = performance.now() };
$('#pRestart').onclick = () => { hideAll(); go(0) };
$('#pSet').onclick = () => { fillSettings(); backTo = 'pause'; show('settings') };
$('#pQuit').onclick = () => { saveHigh(); veil(toTitle) };
document.addEventListener('visibilitychange', () => { if (!actx) return; if (document.hidden) { actx.suspend(); G.pause() } else actx.resume() });

// ---------- loading screen before every stage: everything is built and warmed behind it ----------
let assetsP = null;
function loadAssets(onp) { if (assetsP) return assetsP; let n = 0; const tick = () => onp && onp(++n / 7);
  assetsP = Promise.all([loadChars().then(tick), ...['car', 'city-commercial', 'retro-urban', 'space'].map(k => loadKit(k).then(tick)), loadFX().then(tick), ensureSounds().then(tick)]); return assetsP }
async function go(si) {
  G.state = 'load'; hideAll(); INPUT.down = false; $('#lStage').textContent = 'Test Shootout'; $('#lName').textContent = 'Main Street';
  $('#lPic').style.backgroundImage = `url(fx/shot_${si}.jpg)`; $('#lTip').textContent = pick(TIPS); $('#lBar').style.width = '0%';
  const Ld = $('#load'); Ld.style.opacity = 0; show('load'); requestAnimationFrame(() => Ld.style.opacity = 1);
  const t0 = performance.now(); await loadAssets(p => $('#lBar').style.width = Math.round(p * 80) + '%');
  await new Promise(r => setTimeout(r, 30)); startSlice(); G.state = 'load';
  // warm up: compile shaders and upload textures so the first shot doesn't hitch
  update(1 / 60); renderer.compile(scene, camera); renderer.render(scene, camera); $('#lBar').style.width = '100%';
  await new Promise(r => setTimeout(r, Math.max(0, 1300 - (performance.now() - t0))));
  Ld.style.opacity = 0; setTimeout(() => { hideAll(); Ld.style.opacity = 1; G.state = 'play'; last = performance.now() }, 300);
}
const TIPS = ['A red ! means that alien is about to fire. Shoot first or let go to duck.', 'Ducking reloads your pistol.', 'You can see every goo shot coming. Duck before it lands.', 'Shoot a car enough and it explodes, taking the aliens behind it with it.', 'Glowing aliens drop a better gun or Slow-Mo.', 'Headshots score double, and quick kills build a combo.', 'The robot takes ten hits. Aim for its head.'];
function rankStars() { const acc = ST.shots ? ST.hits / ST.shots : 0; let s = 1; if (acc >= .5 && ST.taken <= 3) s = 2; if (acc >= .65 && ST.taken <= 1) s = 3; return s }
function showResults() {
  if (G.state !== 'play') return; G.state = 'results'; INPUT.down = false; const acc = ST.shots ? Math.round(ST.hits / ST.shots * 100) : 0, stars = rankStars();
  $('#rTitle').textContent = 'Test Shootout Complete';
  const rows = [['Aliens Down', ST.kills], ['Accuracy', acc + '%'], ['Headshots', ST.heads], ['Best Combo', 'x' + ST.maxCombo], ['Hits Taken', ST.taken], ['Cars Blown Up', ST.cars], ['Score', ST.score.toLocaleString()]];
  $('#rRows').innerHTML = rows.map(r => `<div class="row"><span>${r[0]}</span><b>${r[1]}</b></div>`).join('');
  $('#rRank').textContent = '★'.repeat(stars) + '☆'.repeat(3 - stars); $('#rNext').textContent = 'Play Again';
  $('#rNext').onclick = () => { saveHigh(); sfx('click', .7); go(0) }; show('results');
}
function saveHigh() { if (ST.score <= 0) return; SAVE.high.push({ n: SAVE.name, s: ST.score }); SAVE.high.sort((a, b) => b.s - a.s); SAVE.high = SAVE.high.slice(0, 5); persist() }
let cdTimer = null;
function showContinue() { let n = 9; $('#cdNum').textContent = n; show('cont'); clearInterval(cdTimer); cdTimer = setInterval(() => { n--; $('#cdNum').textContent = n; if (n <= 0) { clearInterval(cdTimer); giveUp() } }, 1000) }
function giveUp() { clearInterval(cdTimer); saveHigh(); veil(toTitle) }
$('#cNo').onclick = giveUp;
$('#cYes').onclick = () => { clearInterval(cdTimer); hideAll(); ST.score = Math.floor(ST.score / 2); HERO.hearts = D().hearts; HERO.inv = 2.5; HERO.up = 0; play(HERO.C, 'crouch', .2); EB.forEach(b => scene.remove(b.m)); EB = []; G.state = 'play'; last = performance.now(); music('city') };

// ---------- title scene: the sheep and three wolves on the farm ----------
let titleBuilt = false;
async function titleScene() {
  await loadAssets(); if (G.state !== 'title') return;
  clearFX(); ENEMIES.forEach(e => dispose(e.C)); ENEMIES = [];
  buildArena(); scene.add(camera); spawnHero(); const X = 4;
  HERO.C.root.position.set(X, 0, 2.4); HERO.C.root.rotation.y = .45; play(HERO.C, 'idle', 0);
  G.titleWolves = [['alien', 2.4, -.2, -.6], ['alien_tall', 4.6, -1.6, -.7], ['robot', 7.6, -3.6, -.6]].map(([k, dx, z, ry]) => { const e = spawnEnemy(k, { x: X + dx, z, ch: 0 }); e.C.root.rotation.y = ry; play(e.C, 'taunt', 0); e.C.acts[e.C.cur].setLoop(THREE.LoopRepeat); return e });
  camera.position.set(X + 3.2, 2.1, 10.5); camera.lookAt(X + 3.6, 1.6, 0); titleBuilt = true;
}
// ---------- input ----------
function inC(p, h) { return h && Math.hypot(p.x - h.x, p.y - h.y) < h.r }
cv.addEventListener('pointerdown', e => {
  e.preventDefault(); unlock(); if (G.state !== 'play') return; const p = toScreen(e.clientX, e.clientY); INPUT.mouse = e.pointerType === 'mouse';
  if (inC(p, HB.pause)) { G.pause(); return }
  INPUT.down = true; INPUT.id = e.pointerId; INPUT.sx = p.x; INPUT.sy = p.y; try { cv.setPointerCapture(e.pointerId) } catch (_) { }
}, { passive: false });
cv.addEventListener('pointermove', e => { const p = toScreen(e.clientX, e.clientY); if (e.pointerType === 'mouse') INPUT.mouse = true; if (e.pointerId === INPUT.id || e.pointerType === 'mouse') { INPUT.sx = p.x; INPUT.sy = p.y } });
const endP = e => { if (e.pointerId === INPUT.id) { INPUT.down = false; INPUT.id = null } };
cv.addEventListener('pointerup', endP); cv.addEventListener('pointercancel', endP); cv.addEventListener('contextmenu', e => e.preventDefault());
addEventListener('keydown', e => { if ((e.key === 'Escape' || e.key === 'p') && G.state === 'play') G.pause() });
addEventListener('blur', () => { INPUT.down = false });

// ---------- loop ----------
let last = performance.now(), slowF = 0;
function frame(now) {
  requestAnimationFrame(frame); let dt = Math.min(.05, (now - last) / 1000); last = now;
  if (dt > .024) slowF++; else slowF = Math.max(0, slowF - 1); if (slowF > 90 && PR_CAP > 1) { PR_CAP = Math.max(1, PR_CAP - .2); slowF = 0; layout() }
  if (G.state === 'title') { if (titleBuilt) { G.t += dt; HERO.C.mixer.update(dt); (G.titleWolves || []).forEach(w => w.C.mixer.update(dt)); if (WORLD && WORLD.ufo) { WORLD.ufo.g.rotation.y += dt * .3 } } renderer.render(scene, camera); drawHUD(); return }
  if (G.state === 'play' || G.state === 'dying') { if (G.hitstop > 0) { G.hitstop -= dt } else update(dt * SAVE.speed * (G.slowmo > 0 ? .4 : 1) * (G.tutSlow ? .3 : 1)) }
  if (G.state !== 'load') renderer.render(scene, camera); drawHUD();
}
// test hook
window.__sf = { MODELS, G, ST, HERO, SAVE, go, get EN() { return ENEMIES }, get EB() { return EB }, get phase() { return phase }, get waveI() { return waveI }, update, proj, headPos, chestPos, INPUT, fire, renderer, camera, scene, WORLD: () => WORLD, findTarget };
// boot
layout(); show('title'); updBest();
requestAnimationFrame(t => { last = t; requestAnimationFrame(frame) });
addEventListener('pointerdown', function f() { unlock(); ensureSounds().then(() => { if (G.state === 'title') music('city') }) }, { once: true });
titleScene();
