// ===== Shear Force — core: three.js, settings, layout, audio, loaders =====
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import * as SkeletonUtils from 'three/addons/utils/SkeletonUtils.js';
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const app = $('#app'), cv = $('#cv'), hud = $('#hud'), hc = hud.getContext('2d');
const IS_TOUCH = ('ontouchstart' in window) || navigator.maxTouchPoints > 0;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t, rnd = (a, b) => a + Math.random() * (b - a), pick = a => a[(Math.random() * a.length) | 0];
const ease = t => 1 - Math.pow(1 - clamp(t, 0, 1), 3);
const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);

// ---- save ----
const SKEY = 'shearforce.v2';
const SAVE = Object.assign({ name: 'Sgt. Woolsey', diff: 1, gfx: IS_TOUCH ? 0 : 1, speed: 1, mus: .55, sfx: .9, shake: 1, hap: 1, unlocked: 1, best: [0, 0, 0], stars: [0, 0, 0], high: [], tut: {} },
  (() => { try { return JSON.parse(localStorage.getItem(SKEY)) || {} } catch (e) { return {} } })());
function persist() { try { localStorage.setItem(SKEY, JSON.stringify(SAVE)) } catch (e) { } }
const DIFF = [{ warn: 1.15, fire: 1.35, hearts: 6, bullet: 1.25, aimErr: 1 }, { warn: .85, fire: 1, hearts: 5, bullet: 1, aimErr: 1 }, { warn: .65, fire: .8, hearts: 4, bullet: .85, aimErr: 1 }];
const D = () => DIFF[SAVE.diff];
function buzz(ms = 12) { if (!SAVE.hap) return; try { if (window.APP_NATIVE && APP_NATIVE.haptic) APP_NATIVE.haptic(ms); else if (navigator.vibrate && IS_TOUCH) navigator.vibrate(ms) } catch (e) { } }

// ---- renderer ----
const renderer = new THREE.WebGLRenderer({ canvas: cv, antialias: true, powerPreference: 'high-performance' });
renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(36, 16 / 9, .5, 400);

// ---- layout: fill screen, force landscape (iOS can't lock orientation) ----
let SW = 0, SH = 0, turned = false, PR = 1, PR_CAP = IS_TOUCH ? 1.6 : 2, HDPR = 1;
let SAFE = { l: 0, r: 0, t: 0, b: 0 };
function readSafe() {
  const d = document.createElement('div'); d.style.cssText = 'position:fixed;left:0;top:0;padding:env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left);visibility:hidden';
  document.body.appendChild(d); const cs = getComputedStyle(d); const v = n => parseFloat(cs[n]) || 0;
  const a = { t: v('paddingTop'), r: v('paddingRight'), b: v('paddingBottom'), l: v('paddingLeft') }; d.remove();
  SAFE = turned ? { l: a.t, r: a.b, t: a.r, b: a.l } : a;
}
function layout() {
  const vw = innerWidth, vh = innerHeight; turned = vh > vw;
  SW = turned ? vh : vw; SH = turned ? vw : vh;
  app.style.width = SW + 'px'; app.style.height = SH + 'px'; app.classList.toggle('turned', turned); app.classList.toggle('short', SH < 520);
  PR = Math.min(devicePixelRatio || 1, PR_CAP * (SAVE.gfx ? 1 : .8));
  renderer.setPixelRatio(PR); renderer.setSize(SW, SH, false);
  HDPR = Math.min(devicePixelRatio || 1, 2); hud.width = Math.round(SW * HDPR); hud.height = Math.round(SH * HDPR);
  camera.aspect = SW / SH;
  // keep a similar view width on iPad (4:3) and iPhone (19.5:9)
  camera.fov = clamp(36 * (1.78 / camera.aspect) ** .55, 30, 46); camera.updateProjectionMatrix();
  readSafe();
}
addEventListener('resize', layout); addEventListener('orientationchange', () => setTimeout(layout, 150));
if (window.visualViewport) visualViewport.addEventListener('resize', layout);
function toScreen(cx, cy) { return turned ? { x: cy, y: SH - cx } : { x: cx, y: cy } }

// ---- audio (pre-rendered files, iOS-safe unlock) ----
const AC = window.AudioContext || window.webkitAudioContext; let actx = null, sfxBus, musBus; const BUF = {};
const SFX_LIST = ['pistol', 'pistol2', 'shotgun', 'smg', 'ricochet', 'metalhit', 'bodyhit', 'bodyhit2', 'magin', 'pump', 'alienshot', 'robotshot', 'pulse', 'flyby', 'boom', 'carboom', 'glass', 'roar', 'ship', 'growl', 'poweron', 'splat', 'city', 'click', 'confirm', 'drop', 'whoosh'];
const LOOPS = { city: 44.9 };
function audioInit() {
  if (actx) return; try { actx = new AC() } catch (e) { return }
  try { if (navigator.audioSession) navigator.audioSession.type = 'playback' } catch (e) { }
  sfxBus = actx.createGain(); musBus = actx.createGain(); const comp = actx.createDynamicsCompressor(); comp.threshold.value = -10; comp.ratio.value = 4;
  sfxBus.connect(comp); musBus.connect(comp); comp.connect(actx.destination); setVol();
}
function setVol() { if (!actx) return; sfxBus.gain.value = SAVE.sfx; musBus.gain.value = SAVE.mus * .7 }
function unlock() { audioInit(); if (actx && actx.state !== 'running') { actx.resume(); const b = actx.createBuffer(1, 1, 22050), s = actx.createBufferSource(); s.buffer = b; s.connect(actx.destination); s.start(0) } }
addEventListener('touchend', unlock, { passive: true }); addEventListener('click', unlock); addEventListener('keydown', unlock);
let soundsP = null;
function ensureSounds(onp) {
  if (soundsP) return soundsP; audioInit(); let done = 0;
  soundsP = Promise.all(SFX_LIST.map(async n => {
    try { const ab = await (await fetch('sfx2/' + n + '.mp3')).arrayBuffer(); BUF[n] = await new Promise((res, rej) => actx.decodeAudioData(ab, res, rej)) } catch (e) { }
    done++; onp && onp(done / SFX_LIST.length);
  })); return soundsP;
}
const lastPlay = {};
function sfx(n, vol = 1, rate = 1, pan = 0) {
  if (!actx || !BUF[n] || actx.state !== 'running') return; const now = actx.currentTime; if (lastPlay[n] && now - lastPlay[n] < .025) return; lastPlay[n] = now;
  const s = actx.createBufferSource(); s.buffer = BUF[n]; s.playbackRate.value = rate * (G.slowmo > 0 ? .7 : 1);
  const g = actx.createGain(); g.gain.value = vol; s.connect(g);
  if (pan && actx.createStereoPanner) { const p = actx.createStereoPanner(); p.pan.value = clamp(pan, -1, 1); g.connect(p); p.connect(sfxBus) } else g.connect(sfxBus);
  s.start();
}
let musNode = null, musName = '', musGain = null;
function music(n) {
  if (!actx || musName === n) return; const old = musNode, og = musGain; musName = n;
  if (old) { og.gain.setTargetAtTime(0, actx.currentTime, .25); setTimeout(() => { try { old.stop() } catch (e) { } }, 1200) }
  musNode = null; if (!n || !BUF[n]) return;
  const s = actx.createBufferSource(); s.buffer = BUF[n]; s.loop = true; s.loopStart = .026; s.loopEnd = Math.min(BUF[n].duration, .026 + LOOPS[n]);
  const g = actx.createGain(); g.gain.value = 0; g.gain.setTargetAtTime(n === 'city' ? .55 : 1, actx.currentTime, .6); s.connect(g); g.connect(musBus); s.start(0, .026); musNode = s; musGain = g;
}

// ---- model loading: base64 GLB in JSON (the artifact host won't serve .glb) ----
const gltfL = new GLTFLoader();
const b64buf = b => { const s = atob(b), u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++)u[i] = s.charCodeAt(i); return u.buffer };
function parseGLB(buf, texMap) {
  return new Promise((res, rej) => {
    if (texMap) { const mgr = new THREE.LoadingManager(); mgr.setURLModifier(u => { const k = Object.keys(texMap).find(t => u.endsWith(t)); return k ? texMap[k] : u }); const L = new GLTFLoader(mgr); L.parse(buf, '', res, rej) }
    else gltfL.parse(buf, '', res, rej);
  });
}
const MODELS = {}, CHARS = {};
async function loadKit(k) {
  const j = await (await fetch('models/kit_' + k + '.json')).json();
  await Promise.all(Object.entries(j.m).map(async ([n, b]) => {
    const g = await parseGLB(b64buf(b), j.tex); const o = g.scene;
    o.traverse(m => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; if (m.material.map) m.material.map.colorSpace = THREE.SRGBColorSpace } });
    const bb = new THREE.Box3().setFromObject(o); MODELS[n] = { o, size: bb.getSize(V3()), min: bb.min.clone() };
  }));
}
async function loadChars() {
  const j = await (await fetch('models/cast.json')).json();
  for (const k of ['hero', 'alien', 'alien_tall', 'robot']) {
    const g = await parseGLB(b64buf(j[k])); let tex = null;
    if (j.tex[k]) { tex = await new THREE.TextureLoader().loadAsync(j.tex[k]); tex.colorSpace = THREE.SRGBColorSpace; tex.flipY = false }
    g.scene.traverse(m => { if (m.isMesh) { m.castShadow = true; m.frustumCulled = false; const ms = Array.isArray(m.material) ? m.material : [m.material]; ms.forEach(mt => { if (tex) { mt.map = tex; mt.color.set(0xffffff) } mt.roughness = .72; mt.metalness = 0; if (m.geometry.attributes.color) mt.vertexColors = true; mt.needsUpdate = true }) } });
    CHARS[k] = g;
  }
}
// place a kit model: target height h (metres) or scale s
function prop(name, x, z, o = {}) {
  const M = MODELS[name]; if (!M) { console.warn('no model', name); return new THREE.Group() }
  const g = M.o.clone(true); const s = o.s ?? (o.h ? o.h / M.size.y : o.w ? o.w / Math.max(M.size.x, M.size.z) : 1);
  g.scale.setScalar(s); g.position.set(x, (o.y || 0) - M.min.y * s, z); g.rotation.y = o.ry || 0;
  if (o.noShadow) g.traverse(m => { if (m.isMesh) m.castShadow = false });
  (o.parent || scene).add(g); g.userData.size = M.size.clone().multiplyScalar(s); return g;
}
const G = { state: 'title', t: 0, slowmo: 0 };
window.G = G;
