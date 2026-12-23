// Offline-Betrieb für das Trainings-Studio.
// Die Seite kommt zuerst aus dem Netz (neue Versionen sind sofort da),
// ohne Netz oder bei langsamer Verbindung aus dem Speicher.
const PREFIX = 'training-studio-';
const CACHE = PREFIX + 'v1';
const FILES = ['./', 'manifest.webmanifest', 'icon-180.png', 'icon-512.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE)
    .then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' }))))
    .then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  // Nur eigene alte Speicher löschen, andere Projekte auf derselben Adresse bleiben unberührt
  e.waitUntil(caches.keys()
    .then(ks => Promise.all(ks.filter(k => k.startsWith(PREFIX) && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return;
  const page = e.request.mode === 'navigate';
  const key = page ? './' : e.request;
  const net = fetch(page ? new Request(url.href, { cache: 'no-cache' }) : e.request).then(r => {
    if (r.ok) { const copy = r.clone(); e.waitUntil(caches.open(CACHE).then(c => c.put(key, copy))); }
    return r;
  });
  net.catch(() => {});
  if (page) {
    const wait = new Promise(ok => setTimeout(ok, 3000));
    e.respondWith(Promise.race([net, wait]).catch(() => null)
      .then(async r => (r && r.ok) ? r : (await caches.match('./', { cacheName: CACHE })) || net));
  } else {
    e.respondWith(caches.match(e.request, { cacheName: CACHE }).then(c => c || net));
  }
});
