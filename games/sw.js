// Keeps a copy of the games on the phone. Online, every file still comes from the site, so games are never out of date.
// The copy is used when there is no connection, or when the connection takes too long. app/app.js fills it.
const CACHE = 'games';
const ONLINE = /^\/games\/(earth|earth-next|any-city|any-city-relay|powder-rush-test)\//; // need the internet to play
const OURS = /^\/(games|css)\//;
const PATIENCE = 4000;
let hurryUntil = 0;

const key = (url) => { const u = new URL(url); return u.origin + u.pathname.replace(/index\.html$/, ''); };

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', (e) => {
  const { request } = e, url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== location.origin || !OURS.test(url.pathname)) return;
  if (/^\/games\/app\/[^/]+\.json$/.test(url.pathname)) return; // the lists of files, only of use online
  if (ONLINE.test(url.pathname)) {
    if (request.mode === 'navigate') e.respondWith(fetch(request).catch(() => sorry('This one needs the internet', 'It fetches real streets while you drive.')));
    return;
  }
  e.respondWith(answer(e));
});

async function answer(e) {
  const { request } = e, k = key(request.url);
  const cache = await caches.open(CACHE), copy = await cache.match(k);
  const live = fetch(request);
  const kept = live.then((r) => keep(cache, k, copy, r)).catch(() => {});
  e.waitUntil(kept);
  try {
    if (!copy) return await live;
    let timer;
    const late = new Promise((done) => { timer = setTimeout(done, Date.now() < hurryUntil ? 150 : PATIENCE); });
    const r = await Promise.race([live, late]);
    clearTimeout(timer);
    if (!r) { hurryUntil = Date.now() + 30000; return part(request, copy); }
    return r.status >= 500 ? part(request, copy) : r;
  } catch (err) {
    if (copy) return part(request, copy);
    if (request.mode === 'navigate') return sorry('You are offline', 'This page is not saved on your phone yet. Open it once with a connection and it will be here next time.');
    throw err;
  }
}

// Called before the page reads the answer, so the clone is always possible.
function keep(cache, k, copy, r) {
  if (r.status !== 200 || r.redirected) return;
  const tag = r.headers.get('etag');
  if (copy && tag && tag === copy.headers.get('etag')) return;
  return cache.put(k, r.clone());
}

// Safari asks for sound and video in pieces.
async function part(request, copy) {
  const m = /^bytes=(\d+)-(\d*)$/.exec(request.headers.get('range') || '');
  if (!m) return copy;
  const all = await copy.arrayBuffer(), from = +m[1], to = Math.min(m[2] ? +m[2] : Infinity, all.byteLength - 1);
  if (from > to) return new Response(null, { status: 416, headers: { 'Content-Range': `bytes */${all.byteLength}` } });
  return new Response(all.slice(from, to + 1), { status: 206, headers: {
    'Content-Type': copy.headers.get('content-type') || '', 'Content-Range': `bytes ${from}-${to}/${all.byteLength}`, 'Content-Length': to - from + 1, 'Accept-Ranges': 'bytes' } });
}

function sorry(title, text) {
  return new Response(`<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${title}</title>
<style>body{margin:0;min-height:100vh;display:grid;place-content:center;padding:24px;box-sizing:border-box;font:18px/1.5 system-ui,sans-serif;background:#fff;color:#1c1a2e}main{max-width:22em}h1{font-size:28px;line-height:1.2;margin:0 0 8px}p{margin:0 0 24px}a{display:inline-block;padding:12px 20px;border-radius:12px;background:#4b3fd6;color:#fff;text-decoration:none;font-weight:600}@media(prefers-color-scheme:dark){body{background:#14131f;color:#f2f1fa}}</style>
<main><h1>${title}</h1><p>${text}</p><a href="/games/">See the games</a></main>`, { status: 503, headers: { 'Content-Type': 'text/html; charset=utf-8' } });
}
