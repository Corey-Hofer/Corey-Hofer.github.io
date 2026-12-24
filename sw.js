// Keeps a full copy of the tuner on the phone. Opens from that copy first,
// then quietly refreshes it when your computer is reachable.
const CACHE = 'jubal-v2';
const FILES = ['./', 'manifest.json', 'privacy.html', 'icon-192.png', 'icon-512.png'];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, {cache: 'reload'})))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('jubal-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return;
  // Only handle the app's own files, so other pages on this site load normally.
  const path = url.pathname.replace(/index\.html$/, ''), home = new URL('./', self.registration.scope).pathname;
  if (!FILES.some(f => new URL(f, self.registration.scope).pathname === path)) return;
  const key = path === home ? new URL('./', self.registration.scope).href : url.origin + path;
  const fresh = fetch(key, {cache: 'no-cache'}).then(async r => {
    if (r.ok && !r.redirected) await (await caches.open(CACHE)).put(key, r.clone());
    return r;
  });
  e.waitUntil(fresh.catch(() => {}));
  e.respondWith(caches.match(key).then(hit => hit || fresh));
});
