// Lagrer spillet på iPaden slik at det virker uten nett.
// Bytt versjonsnummer når index.html endres, så hentes ny versjon.
const CACHE = 'rampenissen-v10';

// Eldre Safari (iOS 14) viser hvit side hvis et svar fra hurtiglageret har vært videresendt.
const rens = r => r && r.redirected ? r.blob().then(b => new Response(b, { status: r.status, statusText: r.statusText, headers: r.headers })) : r;
const FILER = ['./', './index.html', './manifest.webmanifest', './icon-180.png', './icon-192.png', './icon-512.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILER)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  const url = new URL(e.request.url);
  // Egne filer: nett først (så oppdateringer kommer), lagret kopi uten nett.
  if (url.origin === location.origin) {
    e.respondWith(
      fetch(e.request).then(rens).then(r => { if (r.ok) { const k = r.clone(); caches.open(CACHE).then(c => c.put(e.request, k)); } return r; })
        .catch(() => caches.match(e.request, { ignoreSearch: true }).then(r => r || caches.match('./index.html')).then(rens))
    );
    return;
  }
  // Skrifttypen fra Google: lagret kopi først.
  if (/fonts\.(googleapis|gstatic)\.com/.test(url.host)) {
    e.respondWith(caches.match(e.request).then(hit => hit || fetch(e.request).then(r => { const k = r.clone(); caches.open(CACHE).then(c => c.put(e.request, k)); return r; })));
  }
});
