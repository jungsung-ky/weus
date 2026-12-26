// 광주성당 앱 서비스워커 — 첫 화면·기도문·아이콘을 오프라인에서도 열 수 있게 담아 둔다.
// 서버 API(/api/…)와 매일미사 화면(다른 주소)은 건드리지 않는다.
const PREFIX = 'gwangju-church-';
const CACHE = PREFIX + 'v5-2026-12-27e';
const FILES = [
  './', './index.html', './manifest.webmanifest',
  './assets/hero.jpg', './assets/mary.jpg', './fonts/Hahmlet.woff2', './fonts/PretendardVariable.woff2',
  './icon-192.png', './icon-512.png', './icon-maskable-512.png', './apple-touch-icon.png', './qr.png',
  './library/lib-data.js', './library/sungga-data.js'
];

self.addEventListener('install', e => {
  e.waitUntil(
    caches.open(CACHE)
      .then(c => Promise.all(FILES.map(f => c.add(new Request(f, { cache: 'reload' })).catch(() => {}))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k.startsWith(PREFIX) && k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET') return;
  const u = new URL(r.url);
  if (u.origin !== location.origin) return;         // 매일미사·서버 API 등 다른 주소는 그대로 통과
  if (u.pathname.includes('/api/')) return;

  if (r.mode === 'navigate') {
    // 첫 화면은 새것을 먼저, 3초 안에 안 오면 담아 둔 것을 연다.
    e.respondWith((async () => {
      const net = fetch(r).then(x => { if (x.ok) caches.open(CACHE).then(c => c.put(r, x.clone())).catch(() => {}); return x; });
      const slow = new Promise((_, no) => setTimeout(no, 3000));
      try { return await Promise.race([net, slow]); }
      catch (_) { return (await caches.match(r, { ignoreSearch: true })) || (await caches.match('./index.html')) || net; }
    })());
    return;
  }
  // 파일: 담아 둔 것을 바로 주고, 뒤에서 새것으로 바꿔 둔다.
  e.respondWith((async () => {
    const cached = await caches.match(r, { ignoreSearch: true });
    const net = fetch(r).then(res => {
      if (res && res.ok) caches.open(CACHE).then(c => c.put(r, res.clone())).catch(() => {});
      return res;
    }).catch(() => null);
    return cached || (await net) || new Response('', { status: 504 });
  })());
});
