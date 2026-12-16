// Service worker · Viaje Dublín 2026
// Cambiar CACHE en cada versión publicada.
const CACHE = 'vd7-beta-1'; // versión nueva (en pruebas)
const FOTOS = 'viaje-dublin-fotos'; // no cambia entre versiones: conserva las miniaturas
const COMPARTIDO = 'viaje-dublin-compartido'; // foto recibida desde «Compartir»
const MAPA = 'viaje-dublin-mapa'; // teselas de OpenStreetMap ya vistas (no cambia entre versiones)
const BASE = ['./', './index.html', './app.css', './app.js', './manifest.webmanifest', './icon-192.png', './icon-512.png', './apple-touch-icon.png',
  './fonts/fraunces.woff2', './fonts/atkinson-400.woff2', './fonts/atkinson-700.woff2',
  './vendor/leaflet/leaflet.js', './vendor/leaflet/leaflet.css'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(BASE)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(ks => Promise.all(ks.filter(k => k.startsWith('vd7-') && k !== CACHE).map(k => caches.delete(k)))) // no toca las cachés de la v6
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', e => {
  const req = e.request;
  const url = new URL(req.url);

  // Foto recibida desde «Compartir» (Web Share Target): se guarda y se abre la app
  if (req.method === 'POST' && url.origin === self.location.origin && url.pathname.endsWith('/compartir')) {
    e.respondWith(recibirCompartido(req));
    return;
  }

  if (req.method !== 'GET') return;

  // Miniaturas de Drive: caché primero (así se ven sin conexión las ya vistas)
  if (url.hostname === 'drive.google.com' && url.pathname.startsWith('/thumbnail')) {
    e.respondWith(
      caches.open(FOTOS).then(async c => {
        const hit = await c.match(req);
        if (hit) return hit;
        try {
          const r = await fetch(req, { mode: 'no-cors' });
          await c.put(req, r.clone());
          recortar(c, 120); // las respuestas opacas ocupan mucha cuota: guardar solo las últimas
          return r;
        } catch (_) {
          return Response.error();
        }
      })
    );
    return;
  }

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

async function recibirCompartido(req) {
  const destino = new URL('./?compartido=1', self.registration.scope).href;
  try {
    const fd = await req.formData();
    const foto = fd.getAll('foto').find(f => f && typeof f !== 'string');
    const texto = [fd.get('title'), fd.get('text')].filter(Boolean).join(' ').slice(0, 500);
    if (foto) {
      const c = await caches.open(COMPARTIDO);
      await c.put('compartido-foto', new Response(foto, { headers: {
        'Content-Type': foto.type || 'image/jpeg',
        'X-Nombre': encodeURIComponent(foto.name || 'foto.jpg'),
        'X-Texto': encodeURIComponent(texto)
      }}));
    }
  } catch (_) {}
  return Response.redirect(destino, 303);
}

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
