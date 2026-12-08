import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

// ================= utils =================
const M = Math, PI = M.PI, TAU = PI * 2;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const lerp = (a, b, t) => a + (b - a) * t;
const rnd = (a = 1, b) => b === undefined ? M.random() * a : a + M.random() * (b - a);
const rint = (a, b) => M.floor(rnd(a, b + 1));
const pick = a => a[M.floor(M.random() * a.length)];
const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const $ = id => document.getElementById(id);
const fmt = n => M.round(n).toLocaleString('en-US');
const IS_TOUCH = 'ontouchstart' in window || navigator.maxTouchPoints > 0;
const ease = t => 1 - (1 - t) * (1 - t);
// seeded random for repeatable missions
function RNG(seed) { let s = seed >>> 0 || 1; return () => { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; return ((s >>> 0) % 100000) / 100000 } }
// smooth value noise (terrain)
function hash2(x, y) { let h = (x * 374761393 + y * 668265263) | 0; h = (h ^ (h >>> 13)) * 1274126177 | 0; return ((h ^ (h >>> 16)) >>> 0) / 4294967295 }
function vnoise(x, y) {
  const xi = M.floor(x), yi = M.floor(y), xf = x - xi, yf = y - yi;
  const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
  const a = hash2(xi, yi), b = hash2(xi + 1, yi), c = hash2(xi, yi + 1), d = hash2(xi + 1, yi + 1);
  return lerp(lerp(a, b, u), lerp(c, d, u), v);
}
function fbm(x, y, o = 4) { let s = 0, a = .5, f = 1; for (let i = 0; i < o; i++) { s += vnoise(x * f, y * f) * a; f *= 2.03; a *= .5 } return s / (1 - M.pow(.5, o)) }

// ================= renderer, scene, camera =================
const canvas = $('gl');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = .82;
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(40, 1, 1, 600);
camera.rotation.order = 'YXZ';
const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(), .04).texture;
const hemi = new THREE.HemisphereLight(0xcfe6ff, 0x4a5a3a, .75); scene.add(hemi);
const sun = new THREE.DirectionalLight(0xfff1d6, 2.1); sun.position.set(-30, 80, -20); scene.add(sun);
const SUN_OFF = { x: .9, z: .55 }; // where air units' shadows fall on the ground (from sun direction)

// play field: fixed width; height comes from the screen shape
const PW = 32, AIR = 8;
const FIELD = { w: PW, h: 60, hx: PW / 2, hz: 30, d: 80, k: 1, vw: 60, vh: 60, land: false };
let PR = M.min(window.devicePixelRatio || 1, 2), PR_CAP = PR;
function resize() {
  const w = window.innerWidth, h = window.innerHeight, a = w / h;
  renderer.setPixelRatio(PR); renderer.setSize(w, h, false);
  camera.aspect = a;
  const t = M.tan(camera.fov * PI / 360);
  const dW = (PW / 2 + 1) / (t * a);       // whole width fits
  const dH = 25 / t;                        // at least 50 units tall
  const d = M.max(dW, dH);
  FIELD.d = d; FIELD.vh = 2 * d * t; FIELD.vw = FIELD.vh * a;
  FIELD.h = M.min(FIELD.vh, 96); FIELD.hz = FIELD.h / 2; FIELD.land = a > .9;
  FIELD.k = d / (d + AIR); // ground point x maps to air-plane x*k (as seen by the camera)
  camera.position.set(0, AIR + d, 0); camera.rotation.set(-PI / 2, 0, 0);
  camera.far = d + 200; camera.updateProjectionMatrix();
  if (window.onField) window.onField();
}
window.addEventListener('resize', resize); window.addEventListener('orientationchange', () => setTimeout(resize, 200));
if (window.visualViewport) visualViewport.addEventListener('resize', resize);

// ================= loaders =================
const gltfL = new GLTFLoader(), texL = new THREE.TextureLoader();
const MODELS = {}, TEX = {};
async function loadShip(k) { const j = await (await fetch('models/' + k + '.json')).json(); const b = atob(j.glb), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return new Promise((res, rej) => gltfL.parse(u.buffer, '', g => res(g.scene), rej)) }
async function loadGlb(path) { const g = await gltfL.loadAsync(path); return g.scene }
async function loadTex(n) { const t = await texL.loadAsync('tex/' + n + '.webp'); t.colorSpace = THREE.SRGBColorSpace; t.flipY = false; t.anisotropy = 4; TEX[n] = t; return t }

// ================= save =================
const SAVE_KEY = 'stormtalon.v1';
const DEF_SAVE = () => ({
  name: '', cr: 1200, xp: 0, lv: 1, pts: 0, perks: {}, jet: 'talon',
  jets: { talon: { a: 0, s: 0, e: 0, r: 0 } },
  arms: { vulcan: 1 }, eq: { p: 'vulcan', s: null, u: null }, bombs: 3,
  prog: { 0: 0 }, stars: {}, best: {}, gauntlet: 0, tut: 0,
  set: { mus: .6, sfx: .85, shake: 1, hap: 1, diff: 1, sens: 1, q: 'auto' }
});
let S;
function loadSave() {
  try { S = Object.assign(DEF_SAVE(), JSON.parse(localStorage.getItem(SAVE_KEY) || '{}')); S.set = Object.assign(DEF_SAVE().set, S.set || {}) } catch (e) { S = DEF_SAVE() }
}
function save() { try { localStorage.setItem(SAVE_KEY, JSON.stringify(S)) } catch (e) { } }
loadSave();

// ================= audio =================
const AC = new (window.AudioContext || window.webkitAudioContext)();
const sfxBus = AC.createGain(); sfxBus.connect(AC.destination);
const SFX = {};
let audioOn = false;
function unlockAudio() {
  if (audioOn && AC.state === 'running') return;
  try { if (navigator.audioSession) navigator.audioSession.type = 'playback' } catch (e) { }
  AC.resume(); const b = AC.createBuffer(1, 1, 22050), s = AC.createBufferSource(); s.buffer = b; s.connect(AC.destination); s.start(0);
  audioOn = true; if (MUS.want) MUS.play(MUS.want, true);
}
window.addEventListener('touchend', unlockAudio, { passive: true }); window.addEventListener('click', unlockAudio); window.addEventListener('keydown', unlockAudio);
async function loadSfx(n) { try { const ab = await (await fetch('sfx/' + n + '.mp3')).arrayBuffer(); SFX[n] = await AC.decodeAudioData(ab) } catch (e) { } }
const sfxLast = {};
function sfx(n, vol = 1, rate = 1, gap = 0.035) {
  const b = SFX[n]; if (!b || !audioOn || S.set.sfx <= 0) return;
  const t = AC.currentTime; if (sfxLast[n] && t - sfxLast[n] < gap) return; sfxLast[n] = t;
  const s = AC.createBufferSource(); s.buffer = b; s.playbackRate.value = rate * (1 + rnd(-.04, .04));
  const g = AC.createGain(); g.gain.value = vol * S.set.sfx; s.connect(g); g.connect(sfxBus); s.start();
}
// music: one <audio> at a time with a crossfade
const MUS = {
  el: null, cur: '', want: '', fadeT: null,
  play(n, force) {
    this.want = n; if (!audioOn && !force) return; if (this.cur === n && this.el && !this.el.paused) return;
    const old = this.el, el = new Audio('music/' + n + '.mp3'); el.loop = true; el.volume = 0; el.preload = 'auto';
    el.play().catch(() => { }); this.el = el; this.cur = n;
    const tgt = () => .55 * S.set.mus; let k = 0; clearInterval(this.fadeT);
    this.fadeT = setInterval(() => { k = M.min(1, k + .06); el.volume = tgt() * k; if (old) { old.volume = M.max(0, old.volume - .05); } if (k >= 1) { clearInterval(this.fadeT); if (old) { old.pause(); old.src = '' } } }, 50);
  },
  vol() { if (this.el) this.el.volume = .55 * S.set.mus },
  duck(on) { if (this.el) this.el.volume = .55 * S.set.mus * (on ? .35 : 1) }
};
document.addEventListener('visibilitychange', () => { if (document.hidden) { if (MUS.el) MUS.el.pause(); AC.suspend() } else { if (MUS.el && audioOn) MUS.el.play().catch(() => { }); if (audioOn) AC.resume() } });

// haptics (App Store build bridges this; browsers that support vibrate get a tick)
let hapT = 0;
function buzz(n = 1) {
  if (!S.set.hap) return; const t = performance.now(); if (t - hapT < (n > 1 ? 90 : 45)) return; hapT = t;
  try { if (window.APP_NATIVE) { const H = window.Capacitor && Capacitor.Plugins && Capacitor.Plugins.Haptics; if (H) { H.impact({ style: n > 2 ? 'HEAVY' : n > 1 ? 'MEDIUM' : 'LIGHT' }); return } } if (navigator.vibrate && IS_TOUCH) navigator.vibrate(n > 2 ? [30, 40, 30] : n > 1 ? 22 : 9) } catch (e) { }
}

// ================= input =================
// touch: the jet follows your finger's movement (relative), so your finger never covers it
const IN = { dx: 0, dz: 0, kx: 0, kz: 0, drag: false, roll: false, bomb: false, od: false, pause: false, gp: false };
const KEY = {};
let dragId = null, lastX = 0, lastY = 0, lastTap = 0;
function pxToWorld() { return FIELD.vh / window.innerHeight } // world units per screen pixel at the air plane
canvas.addEventListener('pointerdown', e => {
  if (dragId !== null) return; dragId = e.pointerId; lastX = e.clientX; lastY = e.clientY; IN.drag = true;
  const now = performance.now(); if (e.pointerType !== 'mouse' && now - lastTap < 280) IN.roll = true; lastTap = now;
  try { canvas.setPointerCapture(e.pointerId) } catch (_) { }
});
canvas.addEventListener('pointermove', e => {
  if (e.pointerId !== dragId) return;
  const k = pxToWorld() * (S.set.sens || 1) * 1.15;
  IN.dx += (e.clientX - lastX) * k; IN.dz += (e.clientY - lastY) * k; lastX = e.clientX; lastY = e.clientY;
});
const endDrag = e => { if (e.pointerId === dragId) { dragId = null; IN.drag = false } };
canvas.addEventListener('pointerup', endDrag); canvas.addEventListener('pointercancel', endDrag);
window.addEventListener('keydown', e => {
  KEY[e.code] = true;
  if (e.code === 'Space' || e.code === 'ShiftLeft') IN.roll = true;
  if (e.code === 'KeyB' || e.code === 'KeyX') IN.bomb = true;
  if (e.code === 'KeyF' || e.code === 'KeyE') IN.od = true;
  if (e.code === 'Escape' || e.code === 'KeyP') IN.pause = true;
});
window.addEventListener('keyup', e => { KEY[e.code] = false });
const gpPrev = {};
function pollInput() {
  IN.kx = (KEY.ArrowRight || KEY.KeyD ? 1 : 0) - (KEY.ArrowLeft || KEY.KeyA ? 1 : 0);
  IN.kz = (KEY.ArrowDown || KEY.KeyS ? 1 : 0) - (KEY.ArrowUp || KEY.KeyW ? 1 : 0);
  const pads = navigator.getGamepads ? navigator.getGamepads() : [];
  for (const p of pads) {
    if (!p) continue; IN.gp = true;
    const ax = p.axes[0] || 0, az = p.axes[1] || 0;
    if (M.abs(ax) > .18) IN.kx = ax; if (M.abs(az) > .18) IN.kz = az;
    if (p.buttons[14] && p.buttons[14].pressed) IN.kx = -1; if (p.buttons[15] && p.buttons[15].pressed) IN.kx = 1;
    if (p.buttons[12] && p.buttons[12].pressed) IN.kz = -1; if (p.buttons[13] && p.buttons[13].pressed) IN.kz = 1;
    const b = i => p.buttons[i] && p.buttons[i].pressed, edge = i => { const v = b(i), was = gpPrev[i]; gpPrev[i] = v; return v && !was };
    if (edge(0) || edge(5)) IN.roll = true; if (edge(1) || edge(4)) IN.bomb = true; if (edge(3) || edge(7)) IN.od = true; if (edge(9)) IN.pause = true;
    break;
  }
}

// ================= small UI helpers =================
let toastT = null;
function toast(t) { const e = $('toast'); e.textContent = t; e.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => e.classList.remove('on'), 1800) }
