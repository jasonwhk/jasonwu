// Loaded by every game and by the games page. Saves the page's files on the phone so that it also works offline.
(() => {
  if (!('serviceWorker' in navigator) || !window.caches) return;
  const app = document.currentScript.dataset.app, SMALL = 3e6, CACHE = 'games', DONE = `/games/app/saved/${app}`;
  const installed = navigator.standalone === true || matchMedia('(display-mode: standalone)').matches;
  navigator.serviceWorker.register('/games/sw.js', { scope: '/games/' }).catch(() => {});

  // In a browser tab only small games are saved whole. From the Home Screen every game is.
  async function save() {
    const res = await fetch(`/games/app/${app}.json`, { cache: 'no-cache' });
    if (!res.ok) return; // Any City Madness has no list, because it needs the internet
    const list = await res.json();
    if (!installed && list.bytes > SMALL) return;
    const cache = await caches.open(CACHE), before = await cache.match(DONE), old = before ? await before.json() : { files: {} };
    const have = {}, todo = [];
    for (const [path, hash] of Object.entries(list.files)) {
      if (old.files[path] === hash && await cache.match(path)) have[path] = hash; else todo.push([path, hash]);
    }
    if (!todo.length && old.whole) return;
    if (installed) navigator.storage?.persist?.().catch(() => {});
    const note = (whole) => cache.put(DONE, new Response(JSON.stringify({ whole, files: have }), { headers: { 'Content-Type': 'application/json' } }));
    let n = 0, missed = 0;
    const worker = async () => {
      for (let job; (job = todo.shift());) {
        try {
          const r = await fetch(job[0], { cache: 'no-cache' });
          if (r.status !== 200) throw r.status;
          await cache.put(job[0], r);
          have[job[0]] = job[1];
          if (++n % 20 === 0) await note(false);
        } catch { missed++; }
      }
    };
    await Promise.all([worker(), worker(), worker(), worker()]);
    await note(!missed);
    if (missed) return;
    for (const path in old.files) if (!list.files[path] && path.startsWith(`/games/${app}/`)) await cache.delete(path);
    if (installed && !old.whole) say(app === 'games' ? 'This page now works offline. Games are saved when you open them.' : 'Saved. This game now works offline.');
  }

  function say(text) {
    const p = document.createElement('p');
    p.setAttribute('role', 'status');
    p.style.cssText = 'all:initial;position:fixed;z-index:2147483647;left:50%;top:calc(env(safe-area-inset-top,0px) + 12px);transform:translateX(-50%);box-sizing:border-box;width:max-content;max-width:calc(100vw - 32px);padding:10px 16px;border-radius:12px;background:#1c1a2e;color:#fff;font:600 15px/1.35 system-ui,sans-serif;text-align:center;pointer-events:none';
    p.textContent = text;
    document.body.append(p);
    setTimeout(() => p.remove(), 4500);
  }

  // Offline, the games page fades the games that are not saved.
  async function fade() {
    const cards = [...document.querySelectorAll('main a[href^="/games/"]')].filter((a) => a.pathname !== '/games/');
    const cache = await caches.open(CACHE);
    for (const a of cards) {
      const saved = navigator.onLine || (await (await cache.match(`/games/app/saved/${a.pathname.split('/')[2]}`))?.json())?.whole;
      a.style.opacity = saved ? '' : '.35';
    }
  }

  const start = () => setTimeout(() => save().catch(() => {}), 1500);
  if (document.readyState === 'complete') start(); else addEventListener('load', start);
  addEventListener('online', start);
  if (app === 'games') { fade(); addEventListener('online', fade); addEventListener('offline', fade); }
})();
