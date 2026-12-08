
// ================= INPUT =================
const lastTap = {};
// right-thumb buttons. Hold FIRE and roll the thumb onto another button to use it without letting go of the trigger
const BTN = {bFire: ['fire', 1], bTurbo: ['boost', 1], bHb: ['hb', 1], bBack: ['back', 1], bRk: ['rk', 0], bSp: ['sp', 1], bAoe: ['aoe', 0]};
// double-tap FIRE to switch auto-fire on or off; it fires on its own whenever a car is in your sights
function toggleAuto() { return; // forward guns always auto-fire now
 S.set.auto = S.set.auto ? 0 : 1; save(); $('bFire').classList.toggle('auto', !!S.set.auto); if (G && !G.demo) { sub(S.set.auto ? 'Auto-fire on. Double-tap FIRE to turn it off' : 'Auto-fire off', 1.6); sfx.click() } }
function press(id, on) { const [k, held] = BTN[id], b = $(id); if (on && id === 'bFire') { const now = performance.now(); if (now - (lastTap.fire2 || 0) < 300) toggleAuto(); lastTap.fire2 = now } if (on) { if (!held) { const now = performance.now(); if (now - (lastTap[k] || 0) < 320) inp[k + 'C'] = 1; lastTap[k] = now } inp[k] = 1; b.classList.add('on') } else { if (held) inp[k] = 0; b.classList.remove('on') } }
for (const id in BTN) { const b = $(id); let over = null, down = 0;
 b.addEventListener('pointerdown', e => { e.preventDefault(); try { b.setPointerCapture(e.pointerId) } catch (_) {} down = 1; over = null; press(id, 1); audio() });
 b.addEventListener('pointermove', e => { if (!down) return; const el = document.elementFromPoint(e.clientX, e.clientY), o = el && el.closest ? el.closest('.cb') : null, oid = o && o.id !== id && BTN[o.id] ? o.id : null; if (oid !== over) { if (over) press(over, 0); over = oid; if (over) { press(over, 1); buzz(8) } } });
 const up = () => { if (!down) return; down = 0; press(id, 0); if (over) { press(over, 0); over = null } };
 for (const v of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(v, up) }
// floating joystick under the left thumb
const STK = {id: null, cx: 0, cy: 0, rest: [0, 0], R: 70};
function appPt(e) { const q = $('app').getBoundingClientRect(); return ROT ? {x: e.clientY - q.top, y: q.right - e.clientX} : {x: e.clientX - q.left, y: e.clientY - q.top} }
function stkPlace(x, y) { const k = $('stick'); STK.cx = x; STK.cy = y; k.style.left = (x - STK.R) + 'px'; k.style.top = (y - STK.R) + 'px' }
function stickLayout() {
 const ap = $('app'), tab = ap.classList.contains('tab'), k = $('stick'), sz = tab ? 176 : clamp(H * .34, 116, 150); STK.R = sz / 2; k.style.width = k.style.height = sz + 'px';
 STK.rest = [STK.R + (tab ? 50 : 28) + (ROT ? 0 : 0), H - STK.R - (tab ? H * .07 : 18)]; if (STK.id == null) stkPlace(STK.rest[0], STK.rest[1]);
 // right thumb "wheel" (Xbox touch guide, Apple HIG, Brawl Stars, Wild Rift): the most-used action sits where the thumb rests,
 // raised off the bottom corner; everything else rings it at one thumb-roll, ranked by use; size setting like Wild Rift's
 const derby = ap.classList.contains('derby'), af = !derby && S.set.afH !== 0, kz = [.85, 1, 1.18][S.set.bsz ?? 1] || 1;
 const P = (tab ? 112 : 92) * kz, s1 = (tab ? 76 : 62) * kz, s2 = (tab ? 62 : 52) * kz, gap = (tab ? 14 : 9) * kz, R = P / 2 + gap + s1 / 2;
 const cx = P / 2 + (tab ? 26 : 14), cy = M.max(P / 2 + (tab ? M.max(30, H * .06) : 14), R * .74 + s2 / 2 + 4);   // high enough that the lower-left of the ring stays on screen   // wheel centre from the corner of #act
 let ext = 0; const put = (id, size, ang, r) => { const b = $(id), a = ang * M.PI / 180, x = r * M.cos(a), y = r * M.sin(a); b.style.width = b.style.height = size + 'px'; b.style.right = (cx - x - size / 2) + 'px'; b.style.bottom = (cy + y - size / 2) + 'px'; ext = M.max(ext, cx - x + size / 2, cy + y + size / 2) };
 if (derby) { put('bTurbo', P, 0, 0); put('bAoe', s1, 120, R); put('bHb', s1, 185, R) }
 else if (af) { put('bTurbo', P, 0, 0); put('bSp', s1 * 1.12, 95, R + s1 * .06); put('bRk', s1, 140, R); put('bAoe', s1, 185, R); put('bHb', s2, 228, R - 2) }   // guns fire themselves: Boost is the thumb's home, the special the big one above it
 else { put('bFire', P, 0, 0); put('bSp', s1 * 1.12, 95, R + s1 * .06); put('bRk', s1, 140, R); put('bTurbo', s1, 185, R); put('bHb', s2, 228, R - 2); put('bAoe', s2, 118, R + s1 * .95) }
 $('act').classList.toggle('af', af); $('act').style.width = $('act').style.height = ext + 'px' }
{ const z = $('stickZ'), k = $('stick'), kn = k.querySelector('i');
 const put = e => { const p = appPt(e), R0 = STK.R; let dx = p.x - STK.cx, dy = p.y - STK.cy, d = M.hypot(dx, dy); if (d > R0 * 1.15) { const f = (d - R0 * 1.15) / d; stkPlace(STK.cx + dx * f, STK.cy + dy * f); dx = p.x - STK.cx; dy = p.y - STK.cy; d = M.hypot(dx, dy) }
  inp.sm = M.min(1, d / R0); inp.sx = d ? dx / d : 0; inp.sy = d ? dy / d : 0; const kd = M.min(d, R0 * .62); kn.style.transform = `translate(${inp.sx * kd}px,${inp.sy * kd}px)` };
 z.addEventListener('pointerdown', e => { if (STK.id != null) return; e.preventDefault(); try { z.setPointerCapture(e.pointerId) } catch (_) {} STK.id = e.pointerId; const p = appPt(e); stkPlace(clamp(p.x, STK.R + 6, W * .5), clamp(p.y, STK.R + 6, H - STK.R - 6)); inp.sm = 0; kn.style.transform = ''; k.classList.add('act'); audio() });
 z.addEventListener('pointermove', e => { if (e.pointerId === STK.id) put(e) });
 const up = e => { if (e.pointerId !== STK.id) return; STK.id = null; inp.sm = 0; kn.style.transform = ''; k.classList.remove('act'); stkPlace(STK.rest[0], STK.rest[1]) };
 for (const v of ['pointerup', 'pointercancel', 'lostpointercapture']) z.addEventListener(v, up) }
const kname = e => e.key.length === 1 ? e.key.toLowerCase() : e.key;
addEventListener('keydown', e => { const k = kname(e); if (e.repeat) { if (k === 'q') kb.Q = 1; return } if (k === 'q') { const now = performance.now(); if (now - (lastTap.kq || 0) < 320) inp.rkC = 1; lastTap.kq = now } if (k === 'Tab') e.preventDefault(); kb[k] = 1; audio(); if ((k === 'p' || k === 'Escape') && G && !G.demo && !G.ended) paused ? resume() : pause(); if (k === 'c' && G && !G.demo) camNext(); if (k.startsWith('Arrow') || k === ' ') e.preventDefault() });
addEventListener('keyup', e => { const k = kname(e); kb[k] = 0; if (k === 'q') kb.Q = 0 });
addEventListener('blur', () => { for (const k in kb) kb[k] = 0 });
document.addEventListener('visibilitychange', () => { if (document.hidden) { pause(); if (musEl) musEl.pause() } else if (musEl && S.set.music) musEl.play().catch(() => {}) });
document.addEventListener('gesturestart', e => e.preventDefault());
document.addEventListener('contextmenu', e => e.preventDefault());
addEventListener('pointerdown', () => audio(), {passive: true});
// iPhones only count touchend and click as a real tap for starting sound
addEventListener('touchend', () => audio(), {passive: true, capture: true}); addEventListener('click', () => audio(), {capture: true});

// ================= GAMEPAD: drive with a controller, the touch buttons swap for a button map =================
const GP = {on: 0, prev: [], ps: 0, sel: 0, navT: 0, map: ''};
function gpOn(p) { GP.on = 1; GP.ps = !/xbox|xinput|045e/i.test(p.id) && /054c|playstation|dualsense|dualshock|wireless controller/i.test(p.id); $('app').classList.add('gp'); GP.map = ''; if (G && !G.demo) $('gpm').classList.remove('hide') }
function gpOff() { if (!GP.on) return; GP.on = 0; $('app').classList.remove('gp'); $('gpm').classList.add('hide'); inp.gpS = inp.gpT = 0; document.querySelectorAll('.gpf').forEach(e => e.classList.remove('gpf')) }
addEventListener('pointerdown', e => { if (e.pointerType === 'touch') gpOff() }, {passive: true});
const GL = () => GP.ps ? {A: '✕', B: '○', X: '□', Y: '△', RB: 'R1', LB: 'L1', RT: 'R2', LT: 'L2'} : {A: 'A', B: 'B', X: 'X', Y: 'Y', RB: 'RB', LB: 'LB', RT: 'RT', LT: 'LT'};
// controller strip: one slim row along the bottom. Driving buttons show for the first few seconds (and whenever you pause), the weapons stay, each with its own cooldown
function gpHud(me) {
 if (!GP.on || !G || G.demo) { $('gpm').classList.add('hide'); return } const el = $('gpm'); el.classList.remove('hide'); const g = GL(), sp = spOf(me.i);
 const ch = (k, cls, t, cd, note) => `<div class="gc${cd > 0 ? ' cd' : ''}"><i class="${cls}" style="--p:${cd > 0 ? M.round((1 - cd) * 36) * 10 : 360}deg">${k}</i><span>${t}</span>${note ? `<b>${note}</b>` : ''}</div>`;
 const drive = ch(g.RT, '', 'Gas', 0) + ch(g.LT, '', 'Brake', 0) + ch(g.A, 'A', 'Boost', 0) + ch(g.B, 'B', 'Drift', 0) + ch('L3', '', 'Look Back', 0) + ch('◧', '', 'Camera', 0);
 let arms = '';
 if (G.guns) { const h = wOf(me.lo && me.lo.hood) || WK.gat, rf = me.roofW, rr = me.rearW;
  arms += ch(g.RB, '', h.n, 0, S.set.afH !== 0 ? 'AUTO' : '');
  if (rf) arms += ch(g.Y, 'Y', rf.n, me.roofT > 0 && rf.rate > .5 ? clamp(me.roofT / rf.rate, 0, 1) : 0, S.set.afR !== 0 ? 'AUTO' : '');
  else arms += ch(g.Y, 'Y', sp[1], me.spCD > 0 ? clamp(me.spCD / me.spMax, 0, 1) : 0, me.spCD > 0 ? M.ceil(me.spCD) + 's' : '');
  if (rr) arms += ch(g.X, 'X', rr.n, me.rearCD > 0 ? clamp(me.rearCD / (me.rearMax || rr.cd), 0, 1) : 0, me.rearCD > 0 ? M.ceil(me.rearCD) + 's' : '') }
 arms += ch(g.LB, '', 'Shockwave', me.aoeCD > 0 ? clamp(me.aoeCD / AOE_CD, 0, 1) : 0, me.aoeCD > 0 ? M.ceil(me.aoeCD) + 's' : '');
 const full = G.t < 7 || paused, h = `<div class="gg">${arms}</div>` + (full ? `<div class="gg gd">${drive}</div>` : '');
 if (h !== GP.map) { GP.map = h; el.innerHTML = h } }
function gpPoll() {
 const pads = navigator.getGamepads ? navigator.getGamepads() : []; let p = null; for (const q of pads) if (q && q.connected && q.buttons.length) { p = q; break }
 if (!p) { if (GP.on) gpOff(); return }
 const v = i => p.buttons[i] ? p.buttons[i].value : 0, on = i => v(i) > .45, hit = i => on(i) && !GP.prev[i], ax = p.axes[0] || 0, ay = p.axes[1] || 0;
 const any = p.buttons.some(b => b.value > .45) || M.abs(ax) > .35 || M.abs(ay) > .35; if (any && !GP.on) gpOn(p);
 if (GP.on) {
  const inMatch = G && !G.demo && !paused && !G.ended && $('sRes').classList.contains('hide');
  if (inMatch) {
   inp.gpS = M.abs(ax) > .12 ? M.sign(ax) * (M.abs(ax) - .12) / .88 : 0; inp.gpT = v(7) - v(6); if (M.abs(ay) > .5 && !v(7) && !v(6)) inp.gpT = -ay;
   inp.fire = on(5) ? 1 : 0; inp.boost = on(0) ? 1 : 0; inp.hb = on(1) ? 1 : 0; inp.back = on(10) ? 1 : 0; if (hit(4)) inp.aoe = 1;
   if (hit(2)) { const now = performance.now(); if (now - (GP.xT || 0) < 320) inp.rkC = 1; GP.xT = now; inp.rk = 1 }
   inp.gpSp = on(3) ? 1 : 0; if (hit(8)) camNext(); if (hit(9)) pause()
  } else {
   // menus: the D-pad or stick moves between buttons, A presses, B goes back, Menu resumes
   inp.gpS = inp.gpT = 0; inp.fire = 0;
   const scrs = [...document.querySelectorAll('.scr')].filter(s => !s.classList.contains('hide')), top = scrs[scrs.length - 1];
   if (top) { const bs = [...top.querySelectorAll('button:not([disabled])')].filter(b => b.offsetParent && !b.closest('.hide')); if (bs.length) { GP.sel = clamp(GP.sel, 0, bs.length - 1);
     const dx = (on(15) || ax > .5) - (on(14) || ax < -.5), dy = (on(13) || ay > .5) - (on(12) || ay < -.5); GP.navT -= 1 / 60;
     if ((dx || dy) && GP.navT <= 0) { GP.navT = .22; GP.sel = (GP.sel + (dx || dy) + bs.length) % bs.length; sfx.click() } if (!dx && !dy) GP.navT = 0;
     document.querySelectorAll('.gpf').forEach(e => e.classList.remove('gpf')); bs[GP.sel].classList.add('gpf');
     if (hit(0)) { const b = bs[GP.sel]; audio(); b.click(); GP.sel = 0 }
     if (hit(1)) { const back = top.querySelector('[data-go=title],#gBack,#pRes,#mClose,#rNext'); if (back) { back.click(); GP.sel = 0 } }
     if (hit(9) && paused) resume() } }
  } }
 GP.prev = p.buttons.map(b => b.value > .45) }

// ================= SIZE: landscape only, edge to edge =================
function vpSize() { const vv = window.visualViewport, ws = [innerWidth, document.documentElement.clientWidth], hs = [innerHeight, document.documentElement.clientHeight]; if (vv && M.abs((vv.scale || 1) - 1) < .01) { ws.push(vv.width); hs.push(vv.height) } return [M.round(M.min(...ws.filter(v => v > 50))), M.round(M.min(...hs.filter(v => v > 50)))] }
function resize() {
 const [iw, ih] = vpSize(), a = $('app'); ROT = ih > iw; W = ROT ? ih : iw; H = ROT ? iw : ih;
 a.style.width = W + 'px'; a.style.height = H + 'px'; a.style.transform = ROT ? `translateX(${iw}px) rotate(90deg)` : ''; a.classList.toggle('rot', ROT); a.classList.toggle('short', H < 520);
 a.classList.toggle('tab', M.min(iw, ih) >= 600 && !!(matchMedia('(pointer:coarse)').matches || 'ontouchstart' in window)); a.style.setProperty('--vh', H / 100 + 'px');
 const base = M.min(window.devicePixelRatio || 1, IS_PC ? (WEAK ? 1.25 : 2) : IS_TAB ? 1.5 : 1.2); DPR = +(base * RS).toFixed(3); if (S.set.q === 1) DPR = M.min(DPR, 1); if (S.set.q >= 2) DPR = base;
 if (RD) { RD.setPixelRatio(DPR); RD.setSize(W, H, false); RD.shadowMap.enabled = false; if (COMP) { COMP.setPixelRatio(DPR); COMP.setSize(W, H) } } CAM.aspect = W / H; CAM.updateProjectionMatrix(); stickLayout() }
function applyQ() { resize() }   // only the drawing resolution changes, so no shader rebuilds (those caused hitches)
addEventListener('resize', resize); addEventListener('orientationchange', () => { resize(); setTimeout(resize, 300) }); if (window.visualViewport) visualViewport.addEventListener('resize', resize); for (const t of [100, 600, 1500]) setTimeout(resize, t);

// glow pass for capable hardware: bright things bleed light (tracers, fire, neon, lava)
let COMP = null;
function mkComp() { const rt = new THREE.WebGLRenderTarget(W * DPR, H * DPR, {type: THREE.HalfFloatType, samples: 4}); COMP = new EffectComposer(RD, rt); COMP.setPixelRatio(DPR); COMP.setSize(W, H); COMP.addPass(new RenderPass(SC, CAM)); COMP.addPass(new UnrealBloomPass(new THREE.Vector2(W, H), .55, .5, .82)); COMP.addPass(new OutputPass()) }

// ================= LOOP =================
let HOLD = 0, PROF = null, RS = WEAK ? .9 : IS_PHONE ? .92 : 1, upT = 0;  // RS: auto-resolution scale // HOLD: the loading screen is up, draw but don't run the match
let last = performance.now(), slow = 1 / 60, qT = 0, fpsN = 0, fpsT = 0, fpsEl = null;
function frame(now) {
 requestAnimationFrame(frame);
 const raw = (now - last) / 1000, dt = M.min(1 / 20, raw); last = now; if (!RD) return;
 if (BOOT) return;   // nothing to see behind the start-up load screen: leave the CPU to the loader
 gpPoll();
 const solid = ['sCareer', 'sQuick', 'sGar', 'sArc'].some(s => !$(s).classList.contains('hide'));
 if (garOn || arcOn) garDraw(dt);
 if (solid) return;
 // auto quality: step the resolution (and then shadows) down if frames run slow, back up if there is room
 // auto resolution: every second, nudge the drawing resolution down when frames run slow and back up when there is room.
 // small steps, so the picture softens gradually instead of jumping
 if (G && !paused && !HOLD && raw < .2 && S.set.q === 0) { slow += (raw - slow) * .08; qT += raw; if (qT > 1) { qT = 0;
  if (slow > 1 / 52 && RS > .72) { RS = M.max(.72, RS - (slow > 1 / 35 ? .08 : .04)); upT = 0; applyQ() } else if (slow < 1 / 58.5) { upT++; if (upT >= 4 && RS < 1) { RS = M.min(1, RS + .05); upT = 0; applyQ() } } else upT = 0; QL = RS > .9 ? 0 : RS > .75 ? 1 : 2 } }
 const t0 = PROF ? performance.now() : 0;
 if (HOLD) { if (G && G.me) camFollow(1 / 30) } else tick(dt);
 if (!G) camFollow(dt);
 try { blobStep() } catch (e) {}
 const t1 = PROF ? performance.now() : 0;
 if (HI() && QL < 2) { if (!COMP) mkComp(); COMP.render() } else RD.render(SC, CAM);
 if (PROF) { const t2 = performance.now(); PROF.n++; PROF.tick += t1 - t0; PROF.draw += t2 - t1; PROF.frame += raw * 1000; PROF.calls += RD.info.render.calls; PROF.tris += RD.info.render.triangles; if (raw > .033) PROF.slow++ }
 if (S.set.fps) { fpsN++; fpsT += raw; if (fpsT > .5) { if (!fpsEl) { fpsEl = document.createElement('div'); fpsEl.style.cssText = 'position:absolute;left:50%;bottom:4px;z-index:50;font:12px monospace;color:#0f0;background:#000a;padding:2px 6px;transform:translateX(-50%);pointer-events:none'; $('app').appendChild(fpsEl) } fpsEl.textContent = M.round(fpsN / fpsT) + ' fps · Q' + QL + ' · ' + RD.info.render.calls + ' calls · ' + (RD.info.render.triangles / 1000 | 0) + 'k tris'; fpsN = fpsT = 0 } } else if (fpsEl) { fpsEl.remove(); fpsEl = null }
}
resize(); buildArena(ARENAS[M.random() * ARENAS.length | 0]); requestAnimationFrame(frame);
bootLoad().catch(e => { console.error(e); BOOT = 0 }).then(() => { toTitle(); hideLoad() });
if (/^(127\.0\.0\.1|localhost)$/.test(location.hostname)) window.__sd = {rd: () => RD, sc: () => SC, thc: () => THC, healFx, carModel, cos0, up0, sv0, GP, gpOn, STAT, shockwave, CAM, SC, RD2: () => RD, PU, SALV, dropSalvage, WSTAT, WPN, arm, rearFire, bumpHit, counts: () => ({bul: BUL.length, rk: RK.length, mn: MN.length, zn: ZONES.length, rng: RINGS.length, fx: KF ? KF.filter(k => k.t > 0).length : 0}), prof(on) { if (on) { PROF = {n:0,tick:0,draw:0,frame:0,calls:0,tris:0,slow:0}; return } const p = PROF, n = M.max(1, p.n); PROF = null; return {frames:p.n, fps:+(1000 / (p.frame / n)).toFixed(1), tickMs:+(p.tick / n).toFixed(2), drawMs:+(p.draw / n).toFixed(2), calls:p.calls / n | 0, ktris:p.tris / n / 1000 | 0, slowFrames:p.slow, QL, DPR, comp:!!(HI() && QL < 2), lights:SC ? (() => { let k = 0; SC.traverse(o => { if (o.isLight && o.visible) k++ }); return k })() : 0} }, get HOLD() { return HOLD },get G() { return G }, startCity, hurt, PROPS, explode, SPR, get CT() { return CT }, citySdf, tick, S, CARS, ARENAS, startMatch, inp, kb, garage, career, quick, toTitle, results, carStep, hgt, sdf, get paused() { return paused }, pause, resume, setDiff: d => S.q.diff = d, THREE, RD: () => RD, sim: n => { for (let i = 0; i < n; i++) tick(1 / 60) }};
