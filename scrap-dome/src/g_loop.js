
// ================= INPUT =================
const lastTap = {};
function hold(id, k) { const b = $(id), up = () => { if (k !== 'rk' && k !== 'mn' && k !== 'sp' && k !== 'sw') inp[k] = 0; inp[k + 'H'] = 0; b.classList.remove('on') };
 b.addEventListener('pointerdown', e => { e.preventDefault(); try { b.setPointerCapture(e.pointerId) } catch (_) {} const now = performance.now(); if (now - (lastTap[k] || 0) < 320) inp[k + 'C'] = 1; lastTap[k] = now; inp[k] = 1; inp[k + 'H'] = 1; b.classList.add('on'); audio() });
 for (const v of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(v, up) }
[['bFire', 'fire'], ['bTurbo', 'boost'], ['bHb', 'hb'], ['bBack', 'back'], ['bRk', 'rk'], ['bMine', 'mn'], ['bSp', 'sp'], ['bSw', 'sw']].forEach(a => hold(a[0], a[1]));
// floating joystick under the left thumb
const STK = {id: null, cx: 0, cy: 0, rest: [0, 0], R: 70};
function appPt(e) { const q = $('app').getBoundingClientRect(); return ROT ? {x: e.clientY - q.top, y: q.right - e.clientX} : {x: e.clientX - q.left, y: e.clientY - q.top} }
function stkPlace(x, y) { const k = $('stick'); STK.cx = x; STK.cy = y; k.style.left = (x - STK.R) + 'px'; k.style.top = (y - STK.R) + 'px' }
function stickLayout() {
 const ap = $('app'), tab = ap.classList.contains('tab'), k = $('stick'), sz = tab ? 176 : clamp(H * .34, 116, 150); STK.R = sz / 2; k.style.width = k.style.height = sz + 'px';
 STK.rest = [STK.R + (tab ? 50 : 28) + (ROT ? 0 : 0), H - STK.R - (tab ? H * .07 : 18)]; if (STK.id == null) stkPlace(STK.rest[0], STK.rest[1]);
 // right thumb: the main button in the corner, the rest on two arcs around it
 const derby = ap.classList.contains('derby'), main = derby ? 'bTurbo' : 'bFire', arc = (derby ? ['bHb'] : ['bTurbo', 'bRk', 'bSw', 'bMine', 'bSp', 'bHb']).map(id => $(id));
 const mb = $(main); for (const id of ['bFire', 'bTurbo', 'bRk', 'bMine', 'bHb', 'bSp', 'bSw']) { const b = $(id); b.style.width = b.style.height = '' }
 if (derby) { const s = tab ? 124 : 96; mb.style.width = mb.style.height = s + 'px' }
 const F = mb.offsetWidth || 96, b0 = arc[0].offsetWidth || 66, gap = tab ? 14 : 8, r1 = F / 2 + gap + b0 / 2, r2 = r1 + b0 + gap, slots = [];
 for (const [r, a0, a1] of [[r1, 180, 78], [r2, 168, 108]]) { const st = 2 * M.asin(M.min(1, (b0 + gap) / (2 * r))) * 180 / M.PI; for (let g = a0; g >= a1 - .1; g -= st) slots.push([r, g]) }
 let maxR = F / 2; arc.forEach((b, i) => { const [r, g] = slots[M.min(i, slots.length - 1)], a = g * M.PI / 180, x = r * M.cos(a), y = r * M.sin(a); b.style.right = (F / 2 - x - b0 / 2) + 'px'; b.style.bottom = (F / 2 + y - b0 / 2) + 'px'; maxR = M.max(maxR, r + b0 / 2) });
 mb.style.right = '0px'; mb.style.bottom = '0px'; $('act').style.width = $('act').style.height = (F / 2 + maxR) + 'px' }
{ const z = $('stickZ'), k = $('stick'), kn = k.querySelector('i');
 const put = e => { const p = appPt(e), R0 = STK.R; let dx = p.x - STK.cx, dy = p.y - STK.cy, d = M.hypot(dx, dy); if (d > R0 * 1.15) { const f = (d - R0 * 1.15) / d; stkPlace(STK.cx + dx * f, STK.cy + dy * f); dx = p.x - STK.cx; dy = p.y - STK.cy; d = M.hypot(dx, dy) }
  inp.sm = M.min(1, d / R0); inp.sx = d ? dx / d : 0; inp.sy = d ? dy / d : 0; const kd = M.min(d, R0 * .62); kn.style.transform = `translate(${inp.sx * kd}px,${inp.sy * kd}px)` };
 z.addEventListener('pointerdown', e => { if (STK.id != null) return; e.preventDefault(); try { z.setPointerCapture(e.pointerId) } catch (_) {} STK.id = e.pointerId; const p = appPt(e); stkPlace(clamp(p.x, STK.R + 6, W * .5), clamp(p.y, STK.R + 6, H - STK.R - 6)); inp.sm = 0; kn.style.transform = ''; k.classList.add('act'); audio() });
 z.addEventListener('pointermove', e => { if (e.pointerId === STK.id) put(e) });
 const up = e => { if (e.pointerId !== STK.id) return; STK.id = null; inp.sm = 0; kn.style.transform = ''; k.classList.remove('act'); stkPlace(STK.rest[0], STK.rest[1]) };
 for (const v of ['pointerup', 'pointercancel', 'lostpointercapture']) z.addEventListener(v, up) }
const kname = e => e.key.length === 1 ? e.key.toLowerCase() : e.key;
addEventListener('keydown', e => { const k = kname(e); if (e.repeat) { if (k === 'q') kb.Q = 1; return } if (k === 'q' || k === 'e') { const now = performance.now(); if (now - (lastTap['k' + k] || 0) < 320) inp[k === 'q' ? 'rkC' : 'mnC'] = 1; lastTap['k' + k] = now } if (k === 'Tab') e.preventDefault(); kb[k] = 1; audio(); if ((k === 'p' || k === 'Escape') && G && !G.demo && !G.ended) paused ? resume() : pause(); if (k === 'c' && G && !G.demo) { S.set.cam = (S.set.cam + 1) % 3; save() } if (k.startsWith('Arrow') || k === ' ') e.preventDefault() });
addEventListener('keyup', e => { const k = kname(e); kb[k] = 0; if (k === 'q') kb.Q = 0 });
addEventListener('blur', () => { for (const k in kb) kb[k] = 0 });
document.addEventListener('visibilitychange', () => { if (document.hidden) { pause(); if (musEl) musEl.pause() } else if (musEl && S.set.music) musEl.play().catch(() => {}) });
document.addEventListener('gesturestart', e => e.preventDefault());
document.addEventListener('contextmenu', e => e.preventDefault());
addEventListener('pointerdown', () => audio(), {passive: true});

// ================= SIZE: landscape only, edge to edge =================
function vpSize() { const vv = window.visualViewport, ws = [innerWidth, document.documentElement.clientWidth], hs = [innerHeight, document.documentElement.clientHeight]; if (vv && M.abs((vv.scale || 1) - 1) < .01) { ws.push(vv.width); hs.push(vv.height) } return [M.round(M.min(...ws.filter(v => v > 50))), M.round(M.min(...hs.filter(v => v > 50)))] }
function resize() {
 const [iw, ih] = vpSize(), a = $('app'); ROT = ih > iw; W = ROT ? ih : iw; H = ROT ? iw : ih;
 a.style.width = W + 'px'; a.style.height = H + 'px'; a.style.transform = ROT ? `translateX(${iw}px) rotate(90deg)` : ''; a.classList.toggle('rot', ROT); a.classList.toggle('short', H < 520);
 a.classList.toggle('tab', M.min(iw, ih) >= 600 && !!(matchMedia('(pointer:coarse)').matches || 'ontouchstart' in window)); a.style.setProperty('--vh', H / 100 + 'px');
 const base = M.min(window.devicePixelRatio || 1, IS_TAB ? 1.6 : 1.5); DPR = M.min(base, [base, 1.25, 1, .85][QL]); if (S.set.q === 1) DPR = M.min(DPR, 1); if (S.set.q === 2) DPR = base;
 if (RD) { RD.setPixelRatio(DPR); RD.setSize(W, H, false); RD.shadowMap.enabled = S.set.q === 2 || (S.set.q === 0 && QL < 3) } CAM.aspect = W / H; CAM.updateProjectionMatrix(); stickLayout() }
function applyQ() { resize(); SC.traverse(o => { if (o.material) { const ms = Array.isArray(o.material) ? o.material : [o.material]; ms.forEach(m => m.needsUpdate = true) } }) }
addEventListener('resize', resize); addEventListener('orientationchange', () => { resize(); setTimeout(resize, 300) }); if (window.visualViewport) visualViewport.addEventListener('resize', resize); for (const t of [100, 600, 1500]) setTimeout(resize, t);

// ================= LOOP =================
let last = performance.now(), slow = 1 / 60, qT = 0, fpsN = 0, fpsT = 0, fpsEl = null;
function frame(now) {
 requestAnimationFrame(frame);
 const raw = (now - last) / 1000, dt = M.min(1 / 20, raw); last = now; if (!RD) return;
 const solid = ['sCareer', 'sQuick', 'sGar'].some(s => !$(s).classList.contains('hide'));
 if (garOn) garDraw(dt);
 if (solid) return;
 // auto quality: step the resolution (and then shadows) down if frames run slow, back up if there is room
 if (G && !paused && raw < .2 && S.set.q === 0) { slow += (raw - slow) * .05; qT += raw; if (qT > 2.5) { if (slow > .0195 && QL < 3) { QL++; qT = 0; slow = 1 / 60; applyQ() } else if (slow < .0145 && QL > 0 && qT > 12) { QL--; qT = 0; applyQ() } } }
 tick(dt);
 if (!G) camFollow(dt);
 RD.render(SC, CAM);
 if (S.set.fps) { fpsN++; fpsT += raw; if (fpsT > .5) { if (!fpsEl) { fpsEl = document.createElement('div'); fpsEl.style.cssText = 'position:absolute;left:50%;bottom:4px;z-index:50;font:12px monospace;color:#0f0;background:#000a;padding:2px 6px;transform:translateX(-50%);pointer-events:none'; $('app').appendChild(fpsEl) } fpsEl.textContent = M.round(fpsN / fpsT) + ' fps · Q' + QL + ' · ' + RD.info.render.calls + ' calls · ' + (RD.info.render.triangles / 1000 | 0) + 'k tris'; fpsN = fpsT = 0 } } else if (fpsEl) { fpsEl.remove(); fpsEl = null }
}
resize(); buildArena(ARENAS[M.random() * ARENAS.length | 0]); requestAnimationFrame(frame);
setTimeout(() => { hideLoad(); toTitle() }, 350);
window.__sd = {get G() { return G }, S, CARS, ARENAS, startMatch, inp, kb, garage, career, quick, toTitle, results, carStep, hgt, sdf, get paused() { return paused }, pause, resume, setDiff: d => S.q.diff = d, THREE, RD: () => RD, sim: n => { for (let i = 0; i < n; i++) tick(1 / 60) }};
