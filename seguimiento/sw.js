// Mis partidas: funciona sin conexión.
// Comparte dominio con Biblioteca KM: solo toca sus propias cachés (prefijo partidas-).
// Archivos de la app: red primero (siempre la versión nueva); sin internet, la copia guardada.
// Portadas y fuentes: caché primero. GitHub API y Wikipedia: siempre red.
const V = 'partidas-v4';
const SHELL = ['./', './index.html', './manifest.webmanifest', './icon-192.png', './icon-512.png'];
self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(V).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith('partidas-') && k !== V && k !== 'partidas-media').map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.hostname === 'api.github.com' || url.hostname.endsWith('wikipedia.org')) return;
  const inScope = url.origin === location.origin && url.pathname.startsWith(new URL(self.registration.scope).pathname);
  if (inScope) {
    e.respondWith(caches.open(V).then(async (c) => {
      try {
        const r = await fetch(req, { cache: 'no-cache' });
        if (r.ok) c.put(req, r.clone());
        return r;
      } catch (err) {
        return (await c.match(req, { ignoreSearch: true })) || (req.mode === 'navigate' ? c.match('./') : Response.error());
      }
    }));
    return;
  }
  if (req.destination === 'image' || req.destination === 'font' || url.hostname === 'fonts.googleapis.com') {
    e.respondWith(caches.open('partidas-media').then(async (c) => {
      const hit = await c.match(req);
      if (hit) return hit;
      const r = await fetch(req);
      if (r.ok || r.type === 'opaque') c.put(req, r.clone());
      return r;
    }));
  }
});
