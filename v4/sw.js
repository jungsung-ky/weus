// 위어스 살롱 케어: 앱 파일만 담아 둔다. 대화와 사진(/api/)은 여기를 거치지 않는다.
const PREFIX = 'weus-salon-care-', CACHE = PREFIX + 'v2-5a48ffebe5';
const FILES = ['./', 'manifest.json', 'icon-192.png', 'icon-512.png', 'apple-touch-icon.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting()));
});
// 이 앱의 옛 보관함만 지운다. 같은 주소에 있는 다른 앱의 것은 건드리지 않는다.
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith(PREFIX) && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== 'GET' || u.origin !== location.origin || u.pathname.startsWith('/api/')) return;
  const kept = key => caches.open(CACHE).then(c => c.match(key, { ignoreSearch: true }));
  if (r.mode !== 'navigate') { e.respondWith(kept(r).then(hit => hit || fetch(r))); return; }
  // 첫 화면은 새것을 먼저 받고, 3초 안에 안 오거나 끊겼으면 담아 둔 것을 연다.
  e.respondWith((async () => {
    const net = fetch(r).then(x => { if (!x.ok) throw new Error('server'); return x; });
    const slow = new Promise((_, no) => setTimeout(no, 3000));
    try { return await Promise.race([net, slow]); } catch { return await kept('./') || net; }
  })());
});
