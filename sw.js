// 위어스 살롱 수첩 v6 서비스워커 — 이전 v5/v6 캐시를 모두 지우고 새 화면을 연다.
const PREFIX = 'weus-v6-';
const CACHE = PREFIX + '2026-12-26-b';
const FILES = [
  './', './index.html', './style.css', './app.js', './server.js', './views.js', './pages.js',
  './manifest.json', './book.html', './icon-192.png', './icon-512.png', './apple-touch-icon.png'
];

self.addEventListener('install', e => {
  e.waitUntil(
    caches.open(CACHE)
      .then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' }))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys
        .filter(k => (k.startsWith('weus-') && k !== CACHE) || k === 'weus-salon-care-v3')
        .map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET') return;
  const u = new URL(r.url);
  if (u.origin !== location.origin) return;
  // 지난 버전 폴더(v3, v4)와 API 는 건드리지 않는다.
  if (/\/(v3|v4|api)\//.test(u.pathname)) return;

  if (r.mode === 'navigate') {
    // 첫 화면은 새것을 먼저 받고, 3초 안에 안 오거나 끊겼으면 담아 둔 것을 연다.
    e.respondWith((async () => {
      const net = fetch(r).then(x => { if (x.ok) caches.open(CACHE).then(c => c.put(r, x.clone())).catch(() => {}); return x; });
      const slow = new Promise((_, no) => setTimeout(no, 3000));
      try { return await Promise.race([net, slow]); }
      catch (_) { return (await caches.match(r, { ignoreSearch: true })) || (await caches.match('./index.html')) || net; }
    })());
    return;
  }
  // 파일도 새것을 먼저 받고(2초 안에 안 오면 담아 둔 것), 받으면 바꿔 둔다.
  e.respondWith((async () => {
    const net = fetch(r, { cache: 'reload' }).then(res => {
      if (res && res.ok) caches.open(CACHE).then(c => c.put(r, res.clone())).catch(() => {});
      return res;
    });
    const slow = new Promise((_, no) => setTimeout(no, 2000));
    try { return await Promise.race([net, slow]); }
    catch (_) { return (await caches.match(r, { ignoreSearch: true })) || net; }
  })());
});
