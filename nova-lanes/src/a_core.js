import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

// ================= basics =================
const M = Math, $ = id => document.getElementById(id), TAU = M.PI * 2;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t;
const rnd = (a = 0, b = 1) => a + M.random() * (b - a), pick = a => a[M.floor(M.random() * a.length)];
const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const _v1 = V3(), _v2 = V3(), _v3 = V3(), _v4 = V3(), _q1 = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _e1 = new THREE.Euler(), _m1 = new THREE.Matrix4();
const FWD = V3(0, 0, 1), UP = V3(0, 1, 0), RIGHT = V3(-1, 0, 0);
const fmt = n => M.round(n).toLocaleString('en-US');
const fmtD = d => d >= 1000 ? (d / 1000).toFixed(d >= 10000 ? 0 : 1) + ' km' : M.round(d) + ' m';
const IS_TOUCH = matchMedia('(pointer:coarse)').matches || 'ontouchstart' in window;
const IS_PC = !IS_TOUCH;
const WEAK = IS_TOUCH && M.min(screen.width, screen.height) < 500;
const QS = new URLSearchParams(location.search);

// ================= save =================
const SKEY = 'novalanes1';
const DEF_SAVE = () => ({ v: 1, rep: { coal: 15, trd: 10, pir: -50, dom: -70 }, name: 'Ace', cash: 1500, ship: 'striker', owned: ['striker'], upg: { gun: 0, shd: 0, hull: 0, eng: 0, mis: 0, cargo: 0 }, nano: 2, bat: 2, sys: 'haven', st: 'haven_st', mission: null, done: 0, kills: 0, set: { diff: 1, music: .7, sfx: .9, invert: 0, shake: 1, glow: 1, aim: 1, sens: 1, auto: 1, view: 0, copilot: 1, assist: 1 } });
let SAVE;
try { SAVE = JSON.parse(localStorage.getItem(SKEY)) || DEF_SAVE() } catch (e) { SAVE = DEF_SAVE() }
SAVE = Object.assign(DEF_SAVE(), SAVE); SAVE.set = Object.assign(DEF_SAVE().set, SAVE.set || {}); SAVE.upg = Object.assign(DEF_SAVE().upg, SAVE.upg || {});
function save() { try { localStorage.setItem(SKEY, JSON.stringify(SAVE)) } catch (e) { } }

// ================= renderer =================
const cv = $('cv'), ov = $('ov'), oc = ov.getContext('2d');
let renderer;
try { renderer = new THREE.WebGLRenderer({ canvas: cv, antialias: !WEAK, powerPreference: 'high-performance' }) }
catch (e) { $('ldT').textContent = 'This game needs 3D graphics (WebGL), and this device or browser has it turned off.'; throw e }
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.3;
const scene = new THREE.Scene();
const cam = new THREE.PerspectiveCamera(68, 1, .5, 120000);
scene.add(cam);
const composer = new EffectComposer(renderer);
const rpass = new RenderPass(scene, cam); composer.addPass(rpass);
const bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), .75, .4, .88); composer.addPass(bloom);
composer.addPass(new OutputPass());
let W = 1, H = 1, ROT = false, DPR = 1, dprScale = 1;
function vpSize() { const vv = window.visualViewport, ws = [innerWidth, document.documentElement.clientWidth], hs = [innerHeight, document.documentElement.clientHeight]; if (vv && M.abs((vv.scale || 1) - 1) < .01) { ws.push(vv.width); hs.push(vv.height) } return [M.round(M.min(...ws.filter(v => v > 50))), M.round(M.min(...hs.filter(v => v > 50)))] }
function resize() {
  const [iw, ih] = vpSize(), a = $('app'); ROT = ih > iw; W = ROT ? ih : iw; H = ROT ? iw : ih;
  a.style.width = W + 'px'; a.style.height = H + 'px'; a.style.transform = ROT ? `translateX(${iw}px) rotate(90deg)` : '';
  a.classList.toggle('rot', ROT); a.classList.toggle('short', H < 520); a.classList.toggle('touch', IS_TOUCH);
  DPR = M.min(window.devicePixelRatio || 1, IS_PC ? 2 : WEAK ? 1.5 : 2) * dprScale;
  renderer.setPixelRatio(DPR); renderer.setSize(W, H, false); composer.setPixelRatio(DPR); composer.setSize(W, H);
  bloom.resolution.set(W * DPR / 2, H * DPR / 2);
  cam.aspect = W / H; cam.updateProjectionMatrix();
  const od = M.min(window.devicePixelRatio || 1, 3); ov.width = W * od; ov.height = H * od; oc.setTransform(ov.width / W, 0, 0, ov.height / H, 0, 0);
}
addEventListener('resize', resize); addEventListener('orientationchange', () => setTimeout(resize, 200)); window.visualViewport && visualViewport.addEventListener('resize', resize);
resize();
// screen point (client) -> app coords
function toApp(cx, cy) { if (!ROT) return [cx, cy]; const [iw] = vpSize(); return [cy, iw - cx] }

// ================= loaders =================
const gltfL = new GLTFLoader(), texL = new THREE.TextureLoader();
const MODELS = {}, TEX = {};
// models ship as JSON-wrapped GLB (decoded here, no data: URL fetches)
async function loadModel(k) { const j = await (await fetch('models/' + k + '.json')).json(); const b = atob(j.glb), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return new Promise((res, rej) => gltfL.parse(u.buffer, '', res, rej)) }
async function loadTex(n, srgb = true, rep = false) { const t = await texL.loadAsync('tex/' + n + '.webp'); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping } TEX[n] = t; return t }

// ================= input =================
const KEY = {}, IN = { pitch: 0, yaw: 0, roll: 0, fire: false, boost: false, slow: false, thr: null, mx: 0, my: 0, mouse: false };
const PRESS = new Set(); // one-shot actions
addEventListener('keydown', e => {
  if (e.repeat) return; KEY[e.code] = true; if (DEV === 'pad' || DEV === 'touch') DEV = IS_PC ? 'mouse' : DEV;
  const map = { KeyE: 'mis', KeyQ: 'mis', KeyX: 'evade', KeyR: 'rep', KeyH: 'hero', KeyT: 'tgt', Tab: 'tgt', KeyZ: 'cruise', KeyF: 'ctx', KeyM: 'map', KeyV: 'view', Escape: 'pause', KeyP: 'pause', Enter: 'ctx', KeyC: 'evade' };
  if (map[e.code]) { PRESS.add(map[e.code]); e.preventDefault() }
  if (e.code === 'Space') e.preventDefault();
});
addEventListener('keyup', e => { KEY[e.code] = false });
addEventListener('blur', () => { for (const k in KEY) KEY[k] = false; IN.fire = false });
let mouseDown = [false, false, false], mouseOn = false;
cv.addEventListener('mousemove', e => { const [x, y] = toApp(e.clientX, e.clientY); if (M.abs(e.movementX) + M.abs(e.movementY) > 1) DEV = 'mouse'; IN.mx = clamp((x - W / 2) / MR(), -1.2, 1.2); IN.my = clamp((y - H / 2) / MR(), -1.2, 1.2); mouseOn = true; IN.mouse = true });
cv.addEventListener('mousedown', e => { mouseDown[e.button] = true; if (e.button === 2) PRESS.add('mis'); unlockAudio() });
addEventListener('mouseup', e => { mouseDown[e.button] = false });
cv.addEventListener('contextmenu', e => e.preventDefault());
cv.addEventListener('mouseleave', () => { mouseOn = false });

// touch stick
const stick = { id: null, ox: 0, oy: 0, x: 0, y: 0 };
const stickZ = $('stickZ'), stickEl = $('stick');
stickZ.addEventListener('pointerdown', e => { if (stick.id !== null) return; const [x, y] = toApp(e.clientX, e.clientY); stick.id = e.pointerId; stick.ox = x; stick.oy = y; stick.x = stick.y = 0; stickEl.style.left = x + 'px'; stickEl.style.top = y + 'px'; stickEl.classList.add('act'); stickZ.setPointerCapture(e.pointerId); unlockAudio(); e.preventDefault() });
stickZ.addEventListener('pointermove', e => { if (e.pointerId !== stick.id) return; const [x, y] = toApp(e.clientX, e.clientY); let dx = x - stick.ox, dy = y - stick.oy; const r = 56, l = M.hypot(dx, dy); if (l > r) { dx *= r / l; dy *= r / l } stick.x = dx / r; stick.y = dy / r; stickEl.firstElementChild.style.transform = `translate(${dx}px,${dy}px)` });
const stickUp = e => { if (e.pointerId !== stick.id) return; stick.id = null; stick.x = stick.y = 0; stickEl.firstElementChild.style.transform = ''; stickEl.classList.remove('act') };
stickZ.addEventListener('pointerup', stickUp); stickZ.addEventListener('pointercancel', stickUp);
function setStickHome() { if (stick.id === null) { stickEl.style.left = (W * .14 + 20) + 'px'; stickEl.style.top = (H * .68) + 'px' } }
const TB = {};
function holdBtn(id, key) { const el = $(id); el.addEventListener('pointerdown', e => { TB[key] = true; el.classList.add('on'); el.setPointerCapture(e.pointerId); unlockAudio(); e.preventDefault() }); const up = () => { TB[key] = false; el.classList.remove('on') }; el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up) }
function tapBtn(id, act) { const el = $(id); el.addEventListener('pointerdown', e => { PRESS.add(act); el.classList.add('on'); unlockAudio(); e.preventDefault(); setTimeout(() => el.classList.remove('on'), 140) }) }
holdBtn('bBoost', 'boost'); holdBtn('bBrake', 'slow');
tapBtn('bMis', 'mis'); tapBtn('bEvade', 'evade'); tapBtn('bRep', 'rep'); tapBtn('bCruise', 'cruise'); tapBtn('heroBtn', 'hero');
// tap an enemy on screen to target it
let tapAt = null;
cv.addEventListener('pointerdown', e => { if (e.pointerType === 'mouse') return; const [x, y] = toApp(e.clientX, e.clientY); tapAt = [x, y]; unlockAudio() });

// gamepad
let GP = null, gpPrev = {};
function readPad() {
  const pads = navigator.getGamepads ? navigator.getGamepads() : []; GP = null;
  for (const p of pads) if (p && p.connected) { GP = p; break }
  if (!GP) return null;
  const b = i => !!(GP.buttons[i] && GP.buttons[i].pressed), ax = i => { const v = GP.axes[i] || 0; return M.abs(v) < .14 ? 0 : v };
  const edge = (i, act) => { const p = b(i); if (p && !gpPrev[i]) PRESS.add(act); gpPrev[i] = p };
  edge(0, 'ctx'); edge(1, 'evade'); edge(2, 'rep'); edge(3, 'map'); edge(4, 'tgt'); edge(5, 'mis'); edge(8, 'map'); edge(9, 'pause'); edge(10, 'cruise'); edge(11, 'view'); edge(12, 'ctx'); edge(13, 'rep');
  for (let i = 0; i < 16; i++) if (b(i)) DEV = 'pad';
  return { x: ax(0), y: ax(1), rx: ax(2), ry: ax(3), fire: b(7) || (GP.buttons[7] && GP.buttons[7].value > .3), boost: b(6) || (GP.buttons[6] && GP.buttons[6].value > .3) };
}

// whichever device you touched last is in charge, so mouse, keys, stick and pad never fight
let DEV = IS_TOUCH ? 'touch' : 'mouse';
const MR = () => M.min(W, H) * .3; // mouse flight radius: smaller = snappier
function gatherInput(dt) {
  const s = SAVE.set, inv = s.invert ? -1 : 1, sens = s.sens;
  let p = 0, y = 0, r = 0, fire = false, boost = false, slow = false;
  const arrows = KEY.ArrowUp || KEY.ArrowDown || KEY.ArrowLeft || KEY.ArrowRight;
  if (arrows) DEV = 'keys';
  if (stick.id !== null) DEV = 'touch';
  const g = readPad();
  if (g && (M.abs(g.x) + M.abs(g.y) + M.abs(g.rx) > .35 || g.fire || g.boost)) DEV = 'pad';
  // keyboard
  if (KEY.ArrowUp) p -= 1 * inv; if (KEY.ArrowDown) p += 1 * inv;
  if (KEY.ArrowLeft) y -= 1; if (KEY.ArrowRight) y += 1;
  if (KEY.KeyA) r -= 1; if (KEY.KeyD) r += 1;
  if (KEY.Space || mouseDown[0]) fire = true;
  if (KEY.ShiftLeft || KEY.ShiftRight) boost = true;
  if (KEY.KeyX || KEY.ControlLeft || KEY.KeyC) slow = true;
  // mouse flight (Freelancer style: the cursor steers), only while the mouse is in charge
  if (DEV === 'mouse' && mouseOn) {
    const dz = .04, f = v => { const a = M.abs(v); if (a < dz) return 0; const n = M.min(1, (a - dz) / (1 - dz)); return M.sign(v) * (n * .55 + n * n * .45) };
    y += f(IN.mx) * 1.25; p += f(IN.my) * 1.25 * inv;
  }
  // touch stick
  if (DEV === 'touch' && stick.id !== null) { y += stick.x * M.abs(stick.x) * .4 + stick.x * .6; p += (stick.y * M.abs(stick.y) * .4 + stick.y * .6) * inv }
  if (TB.fire) fire = true; if (TB.boost) boost = true; if (TB.slow) slow = true;
  // controller: left stick steers, right stick rolls, RT fires, LT boosts
  if (g) { if (DEV === 'pad') { y += g.x; p += g.y * inv; r += g.rx } if (g.fire) fire = true; if (g.boost) boost = true }
  // nose up = negative screen y
  IN.pitch = clamp(-p, -1, 1) * sens; IN.yaw = clamp(y, -1, 1) * sens; IN.roll = clamp(r, -1, 1); IN.fire = fire; IN.boost = boost; IN.slow = slow;
  IN.thrUp = KEY.KeyW; IN.thrDn = KEY.KeyS;
}

// ================= audio =================
let AC = null, SFXG = null, MUSG = null; const BUF = {};
const SFX_LIST = ['laser', 'elaser', 'cannon', 'missile', 'boom', 'bigboom', 'crash', 'flyby', 'plasmaby', 'boost', 'vortex', 'lane', 'whoosh', 'shield', 'hull', 'alarm', 'click', 'beep', 'alert', 'beam', 'v_hostile', 'v_territory', 'v_target', 'v_denied', 'v_repair', 'v_await', 'caphit', 'kill', 'engloop', 'humloop', 'cruiseon', 'uiswoosh', 'pickup', 'tractor', 'droidui', 'zoom'];
async function loadSfx(onp) {
  let n = 0; const raw = {};
  await Promise.all(SFX_LIST.map(async k => { try { raw[k] = await (await fetch('sfx/' + k + '.mp3')).arrayBuffer() } catch (e) { } onp && onp(++n / SFX_LIST.length) }));
  return raw;
}
let RAW = null;
function unlockAudio() {
  if (AC) { if (AC.state === 'suspended') AC.resume(); return }
  try { AC = new (window.AudioContext || window.webkitAudioContext)() } catch (e) { return }
  try { navigator.audioSession && (navigator.audioSession.type = 'playback') } catch (e) { }
  const b = AC.createBuffer(1, 1, 22050), s = AC.createBufferSource(); s.buffer = b; s.connect(AC.destination); s.start(0);
  SFXG = AC.createGain(); SFXG.gain.value = SAVE.set.sfx; SFXG.connect(AC.destination);
  MUSG = AC.createGain(); MUSG.gain.value = SAVE.set.music * .55; MUSG.connect(AC.destination);
  if (RAW) for (const k in RAW) AC.decodeAudioData(RAW[k].slice(0)).then(b => BUF[k] = b).catch(() => { });
  Music.init();
}
addEventListener('touchend', unlockAudio, { passive: true }); addEventListener('click', unlockAudio); addEventListener('keydown', unlockAudio);
const lastPlay = {};
function sfx(k, vol = 1, rate = 1, pos = null, minGap = 0) {
  if (!AC || !BUF[k] || AC.state !== 'running') return;
  const now = AC.currentTime; if (minGap && lastPlay[k] && now - lastPlay[k] < minGap) return; lastPlay[k] = now;
  let v = vol;
  if (pos) { const d = pos.distanceTo(cam.position); v *= clamp(1 - d / 2600, 0, 1) ** 1.6; if (v < .02) return }
  const s = AC.createBufferSource(); s.buffer = BUF[k]; s.playbackRate.value = rate * rnd(.96, 1.04);
  const g = AC.createGain(); g.gain.value = v; s.connect(g);
  if (pos && AC.createStereoPanner) { const p = AC.createStereoPanner(); _v1.copy(pos).applyMatrix4(cam.matrixWorldInverse); p.pan.value = clamp(_v1.x / (M.abs(_v1.z) + 80), -.8, .8); g.connect(p); p.connect(SFXG) } else g.connect(SFXG);
  s.start(); return s;
}
let voiceBusy = 0;
function voice(k) { if (performance.now() < voiceBusy) return; voiceBusy = performance.now() + 4500; sfx(k, 1.1) }
// engine: recorded sci-fi engine loop + electromagnetic hum, pitched and filtered by speed; boost opens it up
let eng = null;
function engineHum(on, level, boost) {
  if (!AC || !BUF.engloop || !BUF.humloop) return;
  if (!eng) {
    const mk = (b, g0) => { const s = AC.createBufferSource(); s.buffer = b; s.loop = true; const g = AC.createGain(); g.gain.value = g0; s.connect(g); s.start(); return { s, g } };
    const e = mk(BUF.engloop, 0), h = mk(BUF.humloop, 0);
    const f = AC.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 900; f.Q.value = .7;
    e.g.connect(f); h.g.connect(f); f.connect(SFXG); eng = { e, h, f };
  }
  const t = AC.currentTime, L = clamp(level, 0, 1.6);
  eng.e.g.gain.setTargetAtTime(on ? .16 + L * .12 + (boost ? .1 : 0) : 0, t, .25);
  eng.h.g.gain.setTargetAtTime(on ? .05 + (boost ? .06 : 0) : 0, t, .3);
  eng.e.s.playbackRate.setTargetAtTime(.78 + L * .22 + (boost ? .18 : 0), t, .35);
  eng.h.s.playbackRate.setTargetAtTime(.9 + L * .1 + (boost ? .25 : 0), t, .35);
  eng.f.frequency.setTargetAtTime(700 + L * 1400 + (boost ? 2600 : 0), t, .25);
}
// fly-bys: a whoosh when a ship screams past close
const FLYBY = new Map();
function flybys() {
  if (!PLAYER || !PLAYER.alive || !AC) return; const now = performance.now();
  for (const s of SHIPS_LIVE) { if (s.player) continue; const d = s.pos.distanceTo(PLAYER.pos); if (d > 90) continue; const rel = _v1.copy(s.vel).sub(PLAYER.vel).length(); if (rel < 70) continue; if (now - (FLYBY.get(s.id) || 0) < 4000) continue; FLYBY.set(s.id, now); sfx(M.random() < .5 ? 'flyby' : 'plasmaby', .55, rnd(.9, 1.15), s.pos) }
}

// ================= music: follows what you're doing =================
// calm while cruising and docked, action in combat, epic on trade lanes and jumps
const MUS = {
  calm: [['music/out-there.mp3', 0], ['music/deeper.mp3', 0], ['music/from-here.mp3', 0], ['music/daybreak.mp3', 0]],
  combat: [['music/space-shooter.mp3', 0], ['music/defiance.mp3', 0], ['music/syntheticity.mp3', 0], ['music/assault.mp3', 0], ['music/cyarons-gate.mp3', 0], ['music/retribution.mp3', 0], ['music/cipher.mp3', 0], ['music/shiny-tech.mp3', 0]],
  hangar: [['music/hangar-ambience.mp3', 0]], // recorded bay ambience (hum, drone, distant machinery) from the pro SFX libraries
  epic: [['music/destiny.mp3', 0], ['music/dark-knight.mp3', 0], ['music/now-or-never.mp3', 0]],
};
const Music = {
  ch: {}, mood: null, want: 'calm', ready: false,
  init() {
    if (this.ready || !AC) return; this.ready = true;
    for (const m of ['calm', 'combat', 'epic', 'hangar']) {
      const el = new Audio(); el.preload = 'none'; el.crossOrigin = 'anonymous'; el.playsInline = true; el.setAttribute('playsinline', '');
      let g = null; try { const src = AC.createMediaElementSource(el); g = AC.createGain(); g.gain.value = 0; src.connect(g); g.connect(MUSG) } catch (e) { }
      const c = { el, g, i: M.floor(M.random() * MUS[m].length), on: false, loaded: false };
      if (m === 'hangar') el.loop = true;
      el.addEventListener('ended', () => { c.i = (c.i + 1) % MUS[m].length; c.loaded = false; if (c.on) this.start(m, c, true) });
      this.ch[m] = c;
    }
    this.set(this.want, true);
  },
  start(m, c, next) {
    const [url, off] = MUS[m][c.i];
    if (!c.loaded || m === 'epic' || next) { c.el.src = url; c.loaded = true; const seek = () => { try { c.el.currentTime = off } catch (e) { } }; if (off) c.el.addEventListener('loadedmetadata', seek, { once: true }) }
    const p = c.el.play(); p && p.catch(() => { });
  },
  set(m, now) {
    this.want = m; if (!this.ready) return; if (this.mood === m && !now) return;
    const t = AC.currentTime, fadeIn = m === 'epic' ? .35 : m === 'combat' ? .9 : 3, fadeOut = m === 'epic' ? .5 : m === 'combat' ? .8 : 2.6;
    for (const k in this.ch) {
      const c = this.ch[k];
      if (k === m) {
        if (m === 'epic') c.i = (c.i + 1) % MUS.epic.length;
        if (!c.on || m === 'epic') this.start(k, c, m === 'epic');
        c.on = true; if (c.g) { c.g.gain.cancelScheduledValues(t); c.g.gain.setValueAtTime(c.g.gain.value, t); c.g.gain.linearRampToValueAtTime(k === 'epic' ? 1.1 : 1, t + fadeIn) }
      } else if (c.on) {
        c.on = false; if (c.g) { c.g.gain.cancelScheduledValues(t); c.g.gain.setValueAtTime(c.g.gain.value, t); c.g.gain.linearRampToValueAtTime(0, t + fadeOut) }
        const el = c.el; clearTimeout(c.tm); c.tm = setTimeout(() => { if (!c.on) el.pause() }, fadeOut * 1000 + 100);
      }
    }
    this.mood = m;
  },
  vol() { if (MUSG) MUSG.gain.value = SAVE.set.music * .55; if (SFXG) SFXG.gain.value = SAVE.set.sfx },
};
document.addEventListener('visibilitychange', () => { if (!AC) return; if (document.hidden) { AC.suspend(); for (const k in Music.ch) Music.ch[k].el.pause() } else { AC.resume(); const c = Music.ch[Music.mood]; c && c.on && c.el.play().catch(() => { }) } });

// haptics (App Store build bridges this; browsers that support vibrate get a tick)
function buzz(ms = 12) { try { if (window.APP_NATIVE && APP_NATIVE.haptic) APP_NATIVE.haptic(ms); else if (navigator.vibrate && IS_TOUCH) navigator.vibrate(ms) } catch (e) { } }
