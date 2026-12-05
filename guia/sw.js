// Service worker · Guía de Dublín (estática, sin servidor propio)
// Cambiar CACHE en cada versión publicada.
const CACHE = 'guia-dublin-v1';
const MAPA = 'viaje-dublin-mapa'; // teselas ya vistas (compartida con la app del viaje)
const BASE = ['./', './index.html', './datos.js', './manifest.webmanifest', '../icon-192.png', '../icon-512.png', '../apple-touch-icon.png',
  '../vendor/leaflet/leaflet.js', '../vendor/leaflet/leaflet.css'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(BASE)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(ks => Promise.all(ks.filter(k => k.startsWith('guia-dublin-') && k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

async function recortar(c, max) {
  const ks = await c.keys();
  for (let i = 0; i < ks.length - max; i++) await c.delete(ks[i]);
}

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);

  // Teselas del mapa (plano y aéreo): caché primero; se guardan las que se ven con conexión
  if (url.hostname === 'tile.openstreetmap.org' || url.hostname === 'server.arcgisonline.com') {
    e.respondWith(
      caches.open(MAPA).then(async c => {
        const hit = await c.match(req);
        if (hit) return hit;
        try {
          const r = await fetch(req);
          if (r.ok) { await c.put(req, r.clone()); if (Math.random() < 0.05) recortar(c, 2500); }
          return r;
        } catch (_) { return Response.error(); }
      })
    );
    return;
  }

  // Resto de dominios (traductor, etc.): no se tocan
  if (url.origin !== self.location.origin) return;

  // Archivos propios: red primero (4 s) y caché si falla
  e.respondWith((async () => {
    const c = await caches.open(CACHE);
    try {
      const ctrl = new AbortController();
      const t = setTimeout(() => ctrl.abort(), 4000);
      const r = await fetch(req, { signal: ctrl.signal });
      clearTimeout(t);
      if (r.ok) c.put(req, r.clone());
      return r;
    } catch (_) {
      const hit = await c.match(req, { ignoreSearch: true });
      if (hit) return hit;
      if (req.mode === 'navigate') return (await c.match('./index.html')) || Response.error();
      return Response.error();
    }
  })());
});
