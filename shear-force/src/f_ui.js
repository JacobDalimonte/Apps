// ===== Shear Force — HUD, menus, input, loop =====
const IMG = {}; ['crosshair_red_large', 'crosshair_white_large', 'icon_bullet_gold_long', 'icon_bullet_empty_long', 'text_ready', 'text_go', 'text_timeup', 'text_gameover'].forEach(n => { const i = new Image(); i.src = 'fx/' + n + '.png'; IMG[n] = i });
const HB = {}; // hud buttons
function txt(s, x, y, size, col, align = 'center') { hc.font = `${size}px Russo One`; hc.textAlign = align; hc.lineJoin = 'round'; hc.lineWidth = size * .2; hc.strokeStyle = 'rgba(0,0,0,.75)'; hc.strokeText(s, x, y); hc.fillStyle = col; hc.fillText(s, x, y) }
function heart(x, y, r, col) { hc.beginPath(); hc.moveTo(x, y + r * .9); hc.bezierCurveTo(x - r * 1.6, y - r * .2, x - r * .7, y - r * 1.3, x, y - r * .45); hc.bezierCurveTo(x + r * .7, y - r * 1.3, x + r * 1.6, y - r * .2, x, y + r * .9); hc.fillStyle = col; hc.fill(); hc.lineWidth = 2; hc.strokeStyle = 'rgba(0,0,0,.5)'; hc.stroke() }
function drawHUD() {
  hc.setTransform(HDPR, 0, 0, HDPR, 0, 0); hc.clearRect(0, 0, SW, SH);
  if (G.state !== 'play' && G.state !== 'dying' && G.state !== 'pause') return;
  const L = Math.max(SAFE.l, 8) + 10, Rr = SW - Math.max(SAFE.r, 8) - 10, T = Math.max(SAFE.t, 4) + 10, B = SH - Math.max(SAFE.b, 4) - 10, u = clamp(SH / 420, .8, 1.5);
  // warnings over wolves about to fire
  const warnAt = (pos, k, dur) => { const p = proj(pos); const pr = clamp(k / dur, 0, 1); hc.save(); hc.translate(p.x, p.y - 26 * u); hc.strokeStyle = `rgba(255,60,40,${.6 + .4 * (1 - pr)})`; hc.lineWidth = 4 * u; hc.beginPath(); hc.arc(0, 0, (14 + 30 * pr) * u, 0, Math.PI * 2); hc.stroke(); txt('!', 0, 10 * u, 30 * u, '#ff4a3a'); hc.restore() };
  for (const e of ENEMIES) if (!e.dead && e.st === 'aim' && e.warn > 0) warnAt(headPos(e.C, V3()).add(V3(0, .3, 0)), e.warn, e.warnDur);
  if (BOSS && BOSS.warn > 0) warnAt(headPos(BOSS.C, V3()).add(V3(0, .5, 0)), BOSS.warn, BOSS.warnDur);
  for (const n of NADES) { const p = proj(n.m.position); hc.strokeStyle = 'rgba(255,60,40,.9)'; hc.lineWidth = 3 * u; hc.beginPath(); hc.arc(p.x, p.y, 22 * u, 0, Math.PI * 2); hc.stroke(); txt('SHOOT!', p.x, p.y - 28 * u, 14 * u, '#ff6a5a') }
  // hearts + score
  for (let i = 0; i < D().hearts; i++) heart(L + 16 * u + i * 34 * u, T + 16 * u, 12 * u, i < HERO.hearts ? '#ff4a3a' : 'rgba(0,0,0,.35)');
  txt(String(ST.score).padStart(7, '0'), L, T + 62 * u, 28 * u, '#fff', 'left');
  if (ST.combo > 1 && G.t - ST.comboT < 1.8) txt('COMBO x' + ST.combo, L, T + 90 * u, 18 * u, '#ffd36b', 'left');
  // progress pips (cover points)
  const n = WORLD.points.length; for (let i = 0; i < n; i++) { hc.fillStyle = i < PI ? '#9fffb0' : i === PI ? '#ffd36b' : 'rgba(255,255,255,.35)'; hc.beginPath(); hc.arc(SW / 2 + (i - (n - 1) / 2) * 22 * u, T + 12 * u, (i === n - 1 ? 7 : 5) * u, 0, Math.PI * 2); hc.fill() }
  // boss bar
  if (BOSS && !BOSS.dead) { const w = Math.min(420 * u, SW * .4), x = SW / 2 - w / 2, y = T + 30 * u; hc.fillStyle = 'rgba(0,0,0,.6)'; hc.fillRect(x - 3, y - 3, w + 6, 16 * u + 6); hc.fillStyle = '#ff4a3a'; hc.fillRect(x, y, w * clamp(BOSS.hp / BOSS.max, 0, 1), 16 * u); txt(BOSS.name, SW / 2, y + 40 * u, 16 * u, '#fff') }
  if (BOSS && BOSS.intro > 0) { const k = clamp((2.4 - BOSS.intro) / .4, 0, 1); hc.fillStyle = 'rgba(0,0,0,.6)'; hc.fillRect(0, SH * .36, SW, SH * .22); txt('WARNING', lerp(-SW, SW / 2, ease(k)), SH * .43, 22 * u, '#ff5a4a'); txt(BOSS.name, lerp(SW * 2, SW / 2, ease(k)), SH * .52, 46 * u, '#ffd36b') }
  // pause
  HB.pause = { x: Rr - 24 * u, y: T + 22 * u, r: 26 * u }; hc.fillStyle = 'rgba(0,0,0,.45)'; hc.beginPath(); hc.arc(HB.pause.x, HB.pause.y, 24 * u, 0, 7); hc.fill(); hc.fillStyle = '#fff'; hc.fillRect(HB.pause.x - 9 * u, HB.pause.y - 11 * u, 6 * u, 22 * u); hc.fillRect(HB.pause.x + 3 * u, HB.pause.y - 11 * u, 6 * u, 22 * u);
  // ammo
  if (HERO.gun === 'pistol') { const bi = IMG.icon_bullet_gold_long, be = IMG.icon_bullet_empty_long, bw = 14 * u, bh = 38 * u; for (let i = 0; i < 8; i++) { const im = i < HERO.ammo ? bi : be; if (im.complete) hc.drawImage(im, Rr - bw - i * (bw + 4 * u), B - bh, bw, bh) }
    if (HERO.ammo === 0) txt(HERO.up > .5 ? 'LET GO TO RELOAD' : 'RELOADING', Rr, B - bh - 12 * u, 18 * u, (G.t * 3) % 1 < .6 ? '#ff5a4a' : '#fff', 'right') }
  else { txt(GUNS[HERO.gun].name, Rr, B - 40 * u, 18 * u, '#ffd36b', 'right'); txt(String(HERO.gAmmo), Rr, B - 6 * u, 36 * u, '#fff', 'right') }
  if (G.slowmo > 0) txt('SLOW-MO', Rr, B - 70 * u, 18 * u, '#9fd6ff', 'right');
  // crosshair
  if (INPUT.down && phase === 'fight') { const im = IMG.crosshair_red_large; if (im.complete) hc.drawImage(im, INPUT.sx - 24 * u, INPUT.sy - 24 * u, 48 * u, 48 * u) }
  else if (INPUT.mouse && G.state === 'play') { const im = IMG.crosshair_white_large; if (im.complete) hc.drawImage(im, INPUT.sx - 20 * u, INPUT.sy - 20 * u, 40 * u, 40 * u) }
  // floating text
  for (const q of TXT) { const k = q.t / (q.big ? 1.5 : .9); hc.globalAlpha = 1 - Math.max(0, k - .6) / .4; if (q.p) { const p = proj(q.p); txt(q.s, p.x, p.y - 30 * u - k * 30 * u, (q.big ? 30 : 18) * u, q.c) } else txt(q.s, SW / 2, SH * .3 - k * 20 * u, (q.big ? 36 : 22) * u, q.c); hc.globalAlpha = 1 }
  // banners (Kenney Ready / Go lettering)
  if (banner) { const k = banner.t / banner.d, a = k < .15 ? k / .15 : k > .8 ? (1 - k) / .2 : 1, sc = 1 + .25 * (1 - ease(banner.t * 5)); hc.save(); hc.globalAlpha = a; hc.translate(SW / 2, SH * .4); hc.scale(sc, sc);
    if (banner.img && IMG[banner.img].complete) { const im = IMG[banner.img], h = 70 * u, w = im.width / im.height * h; hc.drawImage(im, -w / 2, -h / 2, w, h) } else txt(banner.s, 0, 0, 50 * u, banner.c || '#fff'); hc.restore() }
  // tutorial
  if (tut) { const pulse = .9 + .1 * Math.sin(G.t * 8);
    if (tut.k === 'shoot' && tut.e && !tut.e.dead) { const p = proj(headPos(tut.e.C, V3())); txt(IS_TOUCH ? 'Touch And Hold Here' : 'Hold The Mouse Here', p.x, p.y - 60 * u, 24 * u * pulse, '#ffd36b'); txt('▼', p.x, p.y - 32 * u, 24 * u, '#ffd36b') }
    if (tut.k === 'duck') { hc.fillStyle = 'rgba(0,0,0,.6)'; hc.fillRect(SW / 2 - 230 * u, SH * .18, 460 * u, 76 * u); txt('Red ! = He Is About To Shoot', SW / 2, SH * .18 + 30 * u, 22 * u, '#ff6a5a'); txt(IS_TOUCH ? 'Lift Your Finger To Duck!' : 'Let Go Of The Mouse To Duck!', SW / 2, SH * .18 + 62 * u, 24 * u * pulse, '#fff') }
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
function toTitle() { G.state = 'title'; hideAll(); show('title'); updBest(); music('music_title'); titleScene() }
$('#bStart').onclick = () => { unlock(); go(0) };
$('#bStages').onclick = () => { buildStages(); backTo = 'title'; show('stagesel') };
$('#bHelp').onclick = () => { backTo = 'title'; show('help') };
$('#bSet').onclick = () => { fillSettings(); backTo = 'title'; show('settings') };
$$('[data-back]').forEach(b => b.onclick = () => show(backTo));
const STAGE_PICS = ['fx/shot_0.jpg'];
function buildStages() {
  $('#stageList').innerHTML = STAGE_DEFS.map((s, i) => `<div class="stage ${i < SAVE.unlocked ? '' : 'lock'}" data-i="${i}"><img src="fx/shot_${i}.jpg" alt=""><div class="nm">${i + 1}. ${s.name}</div><div class="sc">${'★'.repeat(SAVE.stars[i] || 0)}${'☆'.repeat(3 - (SAVE.stars[i] || 0))} Best ${(SAVE.best[i] || 0).toLocaleString()}</div></div>`).join('')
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
$('#pRestart').onclick = () => { hideAll(); go(SI) };
$('#pSet').onclick = () => { fillSettings(); backTo = 'pause'; show('settings') };
$('#pQuit').onclick = () => { saveHigh(); veil(toTitle) };
document.addEventListener('visibilitychange', () => { if (!actx) return; if (document.hidden) { actx.suspend(); G.pause() } else actx.resume() });

// ---------- loading screen before every stage: everything is built and warmed behind it ----------
let assetsP = null;
function loadAssets(onp) { if (assetsP) return assetsP; let n = 0; const tick = () => onp && onp(++n / 7);
  assetsP = Promise.all([loadChars().then(tick), ...['nature', 'survival', 'fantasy-town', 'retro-urban'].map(k => loadKit(k).then(tick)), loadFX().then(tick), ensureSounds().then(tick)]); return assetsP }
async function go(si) {
  G.state = 'load'; hideAll(); INPUT.down = false; const st = STAGE_DEFS[si]; $('#lStage').textContent = 'Stage ' + (si + 1); $('#lName').textContent = st.name;
  $('#lPic').style.backgroundImage = `url(fx/shot_${si}.jpg)`; $('#lTip').textContent = pick(TIPS); $('#lBar').style.width = '0%';
  const Ld = $('#load'); Ld.style.opacity = 0; show('load'); requestAnimationFrame(() => Ld.style.opacity = 1);
  const t0 = performance.now(); await loadAssets(p => $('#lBar').style.width = Math.round(p * 80) + '%');
  await new Promise(r => setTimeout(r, 30)); startStage(si); G.state = 'load';
  // warm up: compile shaders and upload textures so the first shot doesn't hitch
  update(1 / 60); renderer.compile(scene, camera); renderer.render(scene, camera); $('#lBar').style.width = '100%';
  await new Promise(r => setTimeout(r, Math.max(0, 1300 - (performance.now() - t0))));
  Ld.style.opacity = 0; setTimeout(() => { hideAll(); Ld.style.opacity = 1; G.state = 'play'; last = performance.now() }, 300);
}
const TIPS = ['A red ! means that wolf is about to shoot. Shoot him first or let go to duck.', 'Ducking reloads your pistol.', 'You can see every bullet coming. Duck before it lands.', 'Shoot grenades out of the air before they land.', 'Wolves in yellow vests drop a better gun or Slow-Mo.', 'Never shoot the lambs. Save them for an extra heart.', 'Shoot a red barrel to blow up the wolves beside it.', 'Headshots score double, and quick kills build a combo.', 'Armored wolves need three body hits, or two to the head.'];
function rankStars() { const acc = ST.shots ? ST.hits / ST.shots : 0; let s = 1; if (acc >= .5 && ST.taken <= 3) s = 2; if (acc >= .65 && ST.taken <= 1) s = 3; return s }
function stageClear() {
  if (G.state !== 'play') return; G.state = 'results'; INPUT.down = false; music(null); sfx('power', .9); play(HERO.C, 'Victory', .2);
  const acc = ST.shots ? Math.round(ST.hits / ST.shots * 100) : 0, sScore = ST.score - ST.stage0, stars = rankStars();
  SAVE.best[SI] = Math.max(SAVE.best[SI] || 0, sScore); SAVE.stars[SI] = Math.max(SAVE.stars[SI] || 0, stars); persist();
  $('#rTitle').textContent = `${SAVE.name} Clears ${STAGE_DEFS[SI].name}`;
  const rows = [['Wolves Down', ST.kills], ['Accuracy', acc + '%'], ['Headshots', ST.heads], ['Best Combo', 'x' + ST.maxCombo], ['Hits Taken', ST.taken], ['Lambs Saved', ST.saved], ['Stage Score', sScore.toLocaleString()], ['Total Score', ST.score.toLocaleString()]];
  $('#rRows').innerHTML = rows.map(r => `<div class="row"><span>${r[0]}</span><b>${r[1]}</b></div>`).join('');
  $('#rRank').textContent = '★'.repeat(stars) + '☆'.repeat(3 - stars); $('#rNext').textContent = 'Back To Title';
  $('#rNext').onclick = () => { saveHigh(); veil(toTitle) }; setTimeout(() => show('results'), 900);
}
function saveHigh() { if (ST.score <= 0) return; SAVE.high.push({ n: SAVE.name, s: ST.score }); SAVE.high.sort((a, b) => b.s - a.s); SAVE.high = SAVE.high.slice(0, 5); persist() }
let cdTimer = null;
function showContinue() { let n = 9; $('#cdNum').textContent = n; show('cont'); clearInterval(cdTimer); cdTimer = setInterval(() => { n--; $('#cdNum').textContent = n; if (n <= 0) { clearInterval(cdTimer); giveUp() } }, 1000) }
function giveUp() { clearInterval(cdTimer); saveHigh(); veil(toTitle) }
$('#cNo').onclick = giveUp;
$('#cYes').onclick = () => { clearInterval(cdTimer); hideAll(); ST.score = Math.floor(ST.score / 2); HERO.hearts = D().hearts; HERO.inv = 2.5; HERO.up = 0; play(HERO.C, 'Crouch', .2); EB.forEach(b => scene.remove(b.m)); EB = []; NADES.forEach(n => scene.remove(n.m)); NADES = []; G.state = 'play'; last = performance.now(); music(BOSS && !BOSS.dead ? 'music_boss' : 'music_stage') };

// ---------- title scene: the sheep and three wolves on the farm ----------
let titleBuilt = false;
async function titleScene() {
  await loadAssets(); if (G.state !== 'title') return;
  clearFX(); ENEMIES.forEach(e => dispose(e.C)); ENEMIES = []; HOSTAGES.forEach(h => dispose(h.C)); HOSTAGES = []; BOSS = null;
  buildStage(0); scene.add(camera); spawnHero(); const X = WORLD.points[2].cx - 13; // open stretch of road between cover points
  HERO.C.root.position.set(X, 0, 2.2); HERO.C.root.rotation.y = .55; play(HERO.C, 'Idle', 0);
  G.titleWolves = ['grunt', 'red', 'armor'].map((k, i) => { const e = spawnWolf(k, { x: X + 4.2 + i * 1.9, z: -.6 - i * 1.8, ch: 0 }); e.C.root.rotation.y = -.75; return e });
  const bar = prop('barrel', X + 2.6, -2.6, { h: 1.2 }); tint(bar, 0xd23a22, .75); prop('box-large', X + 9.5, -1, { h: 1.1, ry: .3 });
  camera.position.set(X + 3.4, 2.3, 9.8); camera.lookAt(X + 3.8, 1.5, 0); titleBuilt = true;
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
  if (G.state === 'title') { if (titleBuilt) { G.t += dt; HERO.C.mixer.update(dt); (G.titleWolves || []).forEach(w => w.C.mixer.update(dt)); camera.position.x += Math.sin(G.t * .3) * .002 } renderer.render(scene, camera); drawHUD(); return }
  if (G.state === 'play' || G.state === 'dying') { if (G.hitstop > 0) { G.hitstop -= dt } else update(dt * SAVE.speed * (G.slowmo > 0 ? .4 : 1) * (G.tutSlow ? .3 : 1)) }
  if (G.state !== 'load') renderer.render(scene, camera); drawHUD();
}
// test hook
window.__sf = { MODELS, G, ST, HERO, SAVE, go, get EN() { return ENEMIES }, get BOSS() { return BOSS }, get NADES() { return NADES }, get EB() { return EB }, get PI() { return PI }, get phase() { return phase }, update, proj, headPos, chestPos, INPUT, fire, renderer, camera, scene, WORLD: () => WORLD, jumpTo(i) { ENEMIES.forEach(e => dispose(e.C)); ENEMIES = []; HOSTAGES.forEach(h => dispose(h.C)); HOSTAGES = []; PI = i; HERO.x = WORLD.points[i].cx; HERO.C.root.position.x = HERO.x; arrive() } };
// boot
layout(); show('title'); updBest();
requestAnimationFrame(t => { last = t; requestAnimationFrame(frame) });
addEventListener('pointerdown', function f() { unlock(); ensureSounds().then(() => { if (G.state === 'title') music('music_title') }) }, { once: true });
titleScene();
