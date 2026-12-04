# Viaje Dublín 2026

PWA con el programa del viaje familiar (29/12/2026 – 3/01/2027).

- App: https://rafa-gif2003.github.io/viaje-Dublin/
- Datos: hoja de Google «Programa Viaje Dublín 2026» (privada), servida por Apps Script con clave familiar.
  Pestañas: Programa, Info, Checklist, Diario, Lugares, Comer, Frases.
- `apps-script/Codigo.gs`: copia del backend (la clave NO está aquí; va en Propiedades del script).
- `vendor/leaflet/`: Leaflet 1.9.4 (licencia BSD-2, ver LICENSE) para el mapa. Mapa base © OpenStreetMap.
- `herramientas/iconos.py`: genera los iconos.

Al publicar una versión: subir `VERSION` en `index.html` y `CACHE` en `sw.js`.
