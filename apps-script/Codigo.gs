/**
 * Viaje Dublín 2026 · backend de la app (Apps Script ligado a la hoja)
 * v3 · 5/12/2026
 *   - v2: lat, lon y origen de la ubicación en el Diario
 *   - v3: pestañas Lugares, Comer y Frases; coordenadas automáticas de los
 *         lugares a partir de la dirección; traducción (?accion=traducir)
 *
 * GET  ?clave=XXXX                                   → JSON con todas las pestañas
 * GET  ?clave=XXXX&accion=traducir&texto=…&de=es&a=en → {ok, traduccion}
 * POST (text/plain, JSON)                            → guarda comentario y foto en Drive + Diario
 *
 * La clave NO está en este código: está guardada en Propiedades del script.
 */

const CARPETA_FOTOS_ID = '1r3JWjoN5zIwuQYvF3QrHj-7mtrJ1Bn87';
const ZONA = 'Europe/Madrid';
// Zona válida para las coordenadas (Dublín y alrededores, incluido Howth y el aeropuerto)
const CAJA = { latMin: 53.20, latMax: 53.50, lonMin: -6.55, lonMax: -5.95 };

// ---------- Ejecutar a mano desde el editor ----------

/** Solo si hay que cambiar la clave: escríbela, ejecuta y vuelve a borrarla. */
function configurarClave() {
  const clave = 'xxxx';
  if (clave === 'xxxx' || clave.length < 4) throw new Error('Escribe antes la clave nueva (4 o más caracteres)');
  PropertiesService.getScriptProperties().setProperty('CLAVE', clave);
  Logger.log('Clave guardada');
}

/** Concede los permisos (Drive, hoja, mapas y traductor). Ejecutar una vez tras pegar el código. */
function autorizar() {
  const carpeta = DriveApp.getFolderById(CARPETA_FOTOS_ID);
  const f = carpeta.createFile('prueba.txt', 'ok');
  f.setTrashed(true);
  SpreadsheetApp.getActive().getSheetByName('Diario').getLastRow();
  Logger.log('Traductor: ' + LanguageApp.translate('Hola', 'es', 'en'));
  const g = Maps.newGeocoder().setRegion('ie').geocode('Trinity College, Dublin');
  Logger.log('Mapas: ' + (g.results && g.results.length ? 'OK' : 'sin resultado'));
  Logger.log('Permisos OK');
}

/** Rellena ya las coordenadas de todos los lugares sin lat/lon y muestra el resultado. */
function geocodificarLugares() {
  const r = geocodificarPendientes_(SpreadsheetApp.getActive(), 100);
  Logger.log(JSON.stringify(r, null, 1));
}

// ---------- Lectura ----------

function doGet(e) {
  try {
    const p = (e && e.parameter) || {};
    comprobarClave_(p.clave);
    if (p.accion === 'traducir') return json_(traducir_(p));
    const ss = SpreadsheetApp.getActive();
    try { geocodificarPendientes_(ss, 10); } catch (_) {} // como mucho 10 por visita
    return json_({
      ok: true,
      actualizado: Utilities.formatDate(new Date(DriveApp.getFileById(ss.getId()).getLastUpdated()), ZONA, "yyyy-MM-dd HH:mm"),
      programa: leerTabla_(ss, 'Programa'),
      info: leerTabla_(ss, 'Info'),
      checklist: leerTabla_(ss, 'Checklist'),
      diario: leerTabla_(ss, 'Diario'),
      lugares: leerTabla_(ss, 'Lugares'),
      comer: leerTabla_(ss, 'Comer'),
      frases: leerTabla_(ss, 'Frases')
    });
  } catch (err) {
    return json_({ ok: false, error: String(err.message || err) });
  }
}

// ---------- Traducción ----------

function traducir_(p) {
  const texto = String(p.texto || '').slice(0, 1500).trim();
  if (!texto) return { ok: true, traduccion: '' };
  const idiomas = ['es', 'en', 'ga', 'fr', 'it', 'pt', 'de'];
  const de = idiomas.indexOf(p.de) >= 0 ? p.de : '';
  const a = idiomas.indexOf(p.a) >= 0 ? p.a : 'en';
  return { ok: true, traduccion: LanguageApp.translate(texto, de, a) };
}

// ---------- Coordenadas de los lugares ----------

/** Busca lat/lon de las filas de Lugares que tengan dirección y no tengan coordenadas. */
function geocodificarPendientes_(ss, max) {
  const hoja = ss.getSheetByName('Lugares');
  if (!hoja || hoja.getLastRow() < 2) return { hechos: 0 };
  const datos = hoja.getDataRange().getDisplayValues();
  const cab = datos[0].map(h => String(h).trim());
  const cDir = cab.indexOf('direccion'), cLat = cab.indexOf('lat'), cLon = cab.indexOf('lon');
  if (cDir < 0 || cLat < 0 || cLon < 0) return { error: 'Faltan columnas direccion/lat/lon' };
  const geo = Maps.newGeocoder().setRegion('ie').setLanguage('es');
  const res = { hechos: 0, fuera_de_zona: [], sin_resultado: [] };
  for (let i = 1; i < datos.length && res.hechos < max; i++) {
    const dir = String(datos[i][cDir]).trim();
    if (!dir || String(datos[i][cLat]).trim() || String(datos[i][cLon]).trim()) continue;
    const r = geo.geocode(dir);
    const loc = r && r.results && r.results[0] && r.results[0].geometry.location;
    if (!loc) { res.sin_resultado.push(dir); hoja.getRange(i + 1, cLat + 1).setValue('?'); continue; }
    if (loc.lat < CAJA.latMin || loc.lat > CAJA.latMax || loc.lng < CAJA.lonMin || loc.lng > CAJA.lonMax) {
      res.fuera_de_zona.push(dir); hoja.getRange(i + 1, cLat + 1).setValue('?'); continue;
    }
    hoja.getRange(i + 1, cLat + 1, 1, 2).setValues([["'" + loc.lat.toFixed(6), "'" + loc.lng.toFixed(6)]]);
    res.hechos++;
  }
  return res;
}

function leerTabla_(ss, nombre) {
  const hoja = ss.getSheetByName(nombre);
  if (!hoja || hoja.getLastRow() < 2) return [];
  const datos = hoja.getDataRange().getDisplayValues();
  const cab = datos.shift().map(h => String(h).trim());
  return datos
    .filter(fila => fila.some(c => String(c).trim() !== ''))
    .map(fila => {
      const o = {};
      cab.forEach((h, i) => { if (h) o[h] = String(fila[i]).trim(); });
      return o;
    });
}

// ---------- Escritura (comentario + foto) ----------

function doPost(e) {
  const lock = LockService.getScriptLock();
  try {
    const d = JSON.parse(e.postData.contents);
    comprobarClave_(d.clave);
    if (!d.registro_id) throw new Error('Falta registro_id');
    if (!d.comentario && !(d.foto && d.foto.base64)) throw new Error('Nada que guardar');

    lock.waitLock(20000);
    const hoja = SpreadsheetApp.getActive().getSheetByName('Diario');

    // Duplicados: si el registro ya existe, se devuelve OK sin volver a guardarlo
    const ids = hoja.getLastRow() > 1 ? hoja.getRange(2, 1, hoja.getLastRow() - 1, 1).getValues().flat() : [];
    const pos = ids.indexOf(d.registro_id);
    if (pos >= 0) {
      return json_({ ok: true, duplicado: true, registro_id: d.registro_id, foto_url: hoja.getRange(pos + 2, 8).getValue() });
    }

    const ahora = new Date();
    let fotoUrl = '', fotoId = '';
    if (d.foto && d.foto.base64) {
      const mime = d.foto.mime || 'image/jpeg';
      const nombre = [
        limpio_(d.fecha_viaje || 'sin-fecha'),
        limpio_(d.actividad_id || 'libre'),
        limpio_(d.autor || 'anonimo'),
        Utilities.formatDate(ahora, ZONA, 'yyyyMMdd_HHmmss')
      ].join('_') + '.jpg';
      const blob = Utilities.newBlob(Utilities.base64Decode(d.foto.base64), mime, nombre);
      const f = DriveApp.getFolderById(CARPETA_FOTOS_ID).createFile(blob);
      f.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW); // para verla en la app
      fotoId = f.getId();
      fotoUrl = 'https://drive.google.com/thumbnail?id=' + fotoId + '&sz=w1000';
    }

    hoja.appendRow([
      texto_(d.registro_id),
      Utilities.formatDate(ahora, ZONA, 'yyyy-MM-dd HH:mm'),
      texto_(d.autor),
      texto_(d.fecha_viaje),
      texto_(d.actividad_id),
      texto_(d.actividad),
      texto_(d.comentario),
      fotoUrl,
      fotoId,
      coord_(d.lat, 90),
      coord_(d.lon, 180),
      ['foto', 'actual'].indexOf(d.ubicacion) >= 0 ? d.ubicacion : ''
    ]);
    return json_({ ok: true, registro_id: d.registro_id, foto_url: fotoUrl });
  } catch (err) {
    return json_({ ok: false, error: String(err.message || err) });
  } finally {
    try { lock.releaseLock(); } catch (_) {}
  }
}

// ---------- Utilidades ----------

function comprobarClave_(clave) {
  const buena = PropertiesService.getScriptProperties().getProperty('CLAVE');
  if (!buena) throw new Error('Clave no configurada en el script');
  if (String(clave || '') !== buena) throw new Error('Clave incorrecta');
}

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

/** Evita que un texto que empiece por = + - @ se interprete como fórmula. */
function texto_(v) {
  const s = String(v == null ? '' : v).slice(0, 5000);
  return /^[=+\-@]/.test(s) ? "'" + s : s;
}

/** Coordenada válida con 6 decimales, guardada como TEXTO (con ') para que la
 *  configuración regional española no la convierta en otro número. */
function coord_(v, max) {
  const n = Number(v);
  return (v !== null && v !== '' && isFinite(n) && Math.abs(n) <= max) ? "'" + n.toFixed(6) : '';
}

function limpio_(v) {
  return String(v).normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^A-Za-z0-9-]/g, '').slice(0, 20) || 'x';
}
