// Service worker · Dublín · VIAJE PREVIO
// Cambiar CACHE en cada versión publicada.
const CACHE = 'vp1-1';
const PREFIJO = 'vp1-';
const MAPA = 'viaje-dublin-mapa'; // teselas ya vistas o descargadas (compartida con las otras versiones)
const BASE = ['./', './index.html', './manifest.webmanifest', '../icon-192.png', '../icon-512.png', '../apple-touch-icon.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(BASE)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(ks => Promise.all(ks.filter(k => k.startsWith(PREFIJO) && k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);

  // Teselas del mapa: caché primero; se guardan las que se ven con conexión (máx. 2500)
  if (url.hostname === 'tile.openstreetmap.org' || url.hostname === 'server.arcgisonline.com') {
    e.respondWith(
      caches.open(MAPA).then(async c => {
        const hit = await c.match(req);
        if (hit) return hit;
        try {
          const r = await fetch(req);
          if (r.ok) { await c.put(req, r.clone()); if (Math.random() < 0.05) recortar(c, 2500); }
          return r;
        } catch (_) {
          return Response.error();
        }
      })
    );
    return;
  }

  // Otros dominios (Apps Script, Open-Meteo, traductor…): no se tocan
  if (url.origin !== self.location.origin) return;

  // Página: red primero con 4 s de espera; si falla, caché
  if (req.mode === 'navigate') {
    e.respondWith(redPrimero(req, 4000, './index.html'));
    return;
  }
  e.respondWith(redPrimero(req, 4000));
});

async function recortar(c, max) {
  const ks = await c.keys();
  for (let i = 0; i < ks.length - max; i++) await c.delete(ks[i]);
}

async function redPrimero(req, ms, alternativa) {
  const c = await caches.open(CACHE);
  try {
    const r = await Promise.race([
      fetch(req),
      new Promise((_, rej) => setTimeout(() => rej(new Error('tiempo')), ms))
    ]);
    if (r && r.ok) c.put(req, r.clone());
    return r;
  } catch (_) {
    return (await c.match(req, { ignoreSearch: true })) ||
           (alternativa && await c.match(alternativa)) ||
           Response.error();
  }
}
