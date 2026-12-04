// Service worker · Viaje Dublín 2026
// Cambiar CACHE en cada versión publicada.
const CACHE = 'viaje-dublin-v1';
const FOTOS = 'viaje-dublin-fotos'; // no cambia entre versiones: conserva las miniaturas
const BASE = ['./', './index.html', './manifest.webmanifest', './icon-192.png', './icon-512.png', './apple-touch-icon.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(BASE)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(ks => Promise.all(ks.filter(k => k !== CACHE && k !== FOTOS).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);

  // Miniaturas de Drive: caché primero (así se ven sin conexión las ya vistas)
  if (url.hostname === 'drive.google.com' && url.pathname.startsWith('/thumbnail')) {
    e.respondWith(
      caches.open(FOTOS).then(async c => {
        const hit = await c.match(req);
        if (hit) return hit;
        try {
          const r = await fetch(req, { mode: 'no-cors' });
          await c.put(req, r.clone());
          recortar(c, 80); // las respuestas opacas ocupan mucha cuota: guardar solo las últimas
          return r;
        } catch (_) {
          return Response.error();
        }
      })
    );
    return;
  }

  // Otros dominios (Apps Script, Maps…): no se tocan
  if (url.origin !== self.location.origin) return;

  // Página: red primero con 4 s de espera; si falla, caché
  if (req.mode === 'navigate') {
    e.respondWith(redPrimero(req, 4000, './index.html'));
    return;
  }

  // Resto de archivos propios: red primero, caché si no hay conexión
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
