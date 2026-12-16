/* Red Car offline support.
   Bump VERSION on every change to the game, or the iPad keeps the old copy. */
const VERSION = 'redcar-2026-12-16g';
const CORE = VERSION + '-core';
const MUSIC = 'redcar-music-v1'; // music files never change name, so they survive version bumps

const CORE_FILES = [
  './', 'index.html', 'manifest.json', 'apple-touch-icon.png', 'icon-192.png', 'icon-512.png',
  'fonts/fonts.css', 'fonts/baloo-2-latin-600-normal.woff2', 'fonts/baloo-2-latin-800-normal.woff2',
  'lib/three.min.js', 'lib/red-suv.js', 'lib/scenery-models.js'
];

const TRACKS = [
  'aurea-carmina', 'avec-soin', 'breaktime', 'calmant', 'carefree', 'comparsa', 'cumbianofrillsfaster',
  'deck-the-halls-calm', 'deck-the-halls', 'divertissement', 'dreams-become-real', 'fluffing-a-duck',
  'gymnopedie-no-1', 'jingle-bells-2', 'jingle-bells-calm', 'jingle-bells', 'laid-back-guitars',
  'meditation-impromptu-01', 'meditation-impromptu-02', 'meditation-impromptu-03', 'merry-go',
  'monkeys-spinning-monkeys', 'nouvelle-noel', 'oh-christmas-tree', 'pixel-peeker-polka-faster',
  'silent-night', 'wallpaper', 'we-wish-you', 'winter-chimes', 'winter-reflections'
].map(t => 'music/' + t + '.mp3');

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CORE).then(c => c.addAll(CORE_FILES.map(u => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k.startsWith('redcar-') && k !== CORE && k !== MUSIC).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

const scopeURL = p => new URL(p, self.registration.scope).href;

async function status() {
  const c = await caches.open(MUSIC);
  let have = 0;
  for (const t of TRACKS) if (await c.match(scopeURL(t))) have++;
  return { type: 'offline', have, total: TRACKS.length, version: VERSION };
}

async function tell(msg) {
  for (const cl of await self.clients.matchAll()) cl.postMessage(msg);
}

let saving = null;
function saveMusic() {
  if (saving) return saving;
  saving = (async () => {
    const c = await caches.open(MUSIC);
    for (const t of TRACKS) {
      const url = scopeURL(t);
      if (await c.match(url)) continue;
      try {
        const r = await fetch(url, { cache: 'no-store' });
        if (r.ok && r.status === 200) await c.put(url, r);
      } catch (e) { break; } // offline: try again next launch
      await tell(await status());
    }
    await tell(await status());
  })().finally(() => { saving = null; });
  return saving;
}

self.addEventListener('message', e => {
  const d = e.data || {};
  if (d.type === 'status') e.waitUntil(status().then(s => e.source && e.source.postMessage(s)));
  if (d.type === 'saveMusic') e.waitUntil(saveMusic());
});

// Safari's audio player asks for byte ranges and won't play a whole-file answer.
async function ranged(req, res) {
  const range = req.headers.get('range');
  if (!range) return res;
  const buf = await res.arrayBuffer();
  const m = /bytes=(\d*)-(\d*)/.exec(range);
  const size = buf.byteLength;
  let start = m && m[1] ? +m[1] : 0, end = m && m[2] ? +m[2] : size - 1;
  if (m && !m[1] && m[2]) { start = size - +m[2]; end = size - 1; }
  end = Math.min(end, size - 1);
  if (start >= size || start > end) return new Response(null, { status: 416, headers: { 'Content-Range': 'bytes */' + size } });
  return new Response(buf.slice(start, end + 1), {
    status: 206,
    headers: {
      'Content-Type': res.headers.get('Content-Type') || 'audio/mpeg',
      'Content-Range': `bytes ${start}-${end}/${size}`,
      'Content-Length': String(end - start + 1),
      'Accept-Ranges': 'bytes'
    }
  });
}

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  const path = url.pathname;

  if (path.endsWith('.mp3')) {
    e.respondWith((async () => {
      const c = await caches.open(MUSIC);
      const key = url.origin + path;
      let hit = await c.match(key);
      if (!hit) {
        try {
          const r = await fetch(key, { cache: 'no-store' });
          if (r.ok && r.status === 200) { await c.put(key, r.clone()); hit = r; }
          else return fetch(req);
        } catch (err) { return new Response(null, { status: 504 }); }
      }
      return ranged(req, hit);
    })());
    return;
  }

  // The page itself: try the network first so updates arrive, fall back to the saved copy.
  if (req.mode === 'navigate') {
    e.respondWith((async () => {
      try {
        // A weak connection (car, park) shouldn't hold up the game: use the saved copy after 4 s.
        const saved = await caches.match(scopeURL('index.html'));
        const net = fetch(req).then(async r => {
          if (r.ok) { const c = await caches.open(CORE); await c.put(scopeURL('index.html'), r.clone()); }
          return r;
        });
        if (!saved) return await net;
        e.waitUntil(net.catch(() => {}));
        return await Promise.race([net, new Promise(res => setTimeout(() => res(saved), 4000))]);
      } catch (err) {
        return (await caches.match(scopeURL('index.html'))) || (await caches.match(scopeURL('./'))) || Response.error();
      }
    })());
    return;
  }

  // Everything else: saved copy first, then the network (and keep what we get).
  e.respondWith((async () => {
    const hit = await caches.match(req, { ignoreSearch: true });
    if (hit) return hit;
    const r = await fetch(req);
    if (r.ok && r.status === 200) { const c = await caches.open(CORE); c.put(req, r.clone()); }
    return r;
  })());
});
