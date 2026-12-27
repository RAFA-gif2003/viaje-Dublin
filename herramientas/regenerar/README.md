# Regenerar la app del viaje (/familia/)

> /previo/ se retiró de la web el 27/12/2026. **No volver a generarla ni publicarla.**
> Lo que sigue sobre «previo» queda solo como referencia.

Las apps de `familia/` y `previo/` llevan los datos **dentro** del `index.html`
(no leen la hoja en directo, a diferencia de la app principal v6 de la raíz).
Cuando cambie el programa en la hoja de Google, hay que regenerar `familia/`.

Necesita Python 3. No lleva claves: la clave de la familia solo está, como huella
SHA-256, en el Apps Script del servidor.

## Pasos (para Claude o para quien lo haga)

1. Leer de la hoja «Programa Viaje Dublín 2026»
   (`1rX5RWF3C_nhplYetgSyxX2MQKSfrSuTZMfLiBv9S1YE`) los rangos
   `Programa!A1:J200` y `Checklist!A1:C100`, y guardar cada respuesta tal cual
   (JSON con `values`) en `programa.json` y `checklist.json`.
2. `python3 herramientas/regenerar/desde_hoja.py programa.json checklist.json`
   (actualiza `datos_familia.json` y valida ids y fechas).
3. `python3 herramientas/regenerar/crear.py` → reescribe `familia/index.html`
   (con la URL del servidor ya puesta).
   `python3 herramientas/regenerar/crear.py previo` → reescribe `previo/index.html`.
4. Comprobar la página y publicar: `git add familia && git commit && git push`.
   GitHub Pages tarda 1–2 minutos. El service worker busca primero la red,
   así que los móviles cogen la versión nueva al abrir la app con conexión.

## Archivos

- `crear.py`: monta la página a partir de `beta/` (diseño, código, Leaflet y
  fuentes), los datos y los parches.
- `parche_drive.py`: conecta la página con el servidor Apps Script (guardar en Drive).
- `datos_familia.json`: datos de la familia (programa, checklist, lugares, comer,
  frases, info). Lugares, Comer y Frases solo se cambian editando este archivo.
- `datos_previo.py` + `guia.json`: datos del viaje previo (Kilronan House).
- `desde_hoja.py`: copia Programa y Checklist de la hoja al JSON.

## Servidores (Apps Script, web app con acceso «Cualquier usuario»)

- previo: proyecto `dublin-viaje-previo`, URL en `API['previo']` de `crear.py`.
- familia: proyecto `dublin-viaje-familia`, URL en `API['familia']`.
Su código está en Drive: `APLICACIONES_RAFA/dublin-viaje-*/servidor/Code.gs`.
Si se cambia el servidor, publicar como «Nueva versión» de la misma
implementación para que la URL no cambie.

Comprobado el 25/12/2026: regenerar sin cambios da exactamente los mismos
`index.html` publicados, y la hoja coincide con `datos_familia.json`.
