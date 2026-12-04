/**
 * Viaje Dublín 2026 · backend de la app (Apps Script ligado a la hoja)
 * v2 · 4/12/2026 (añade lat, lon y origen de la ubicación al Diario)
 *
 * GET  ?clave=XXXX            → JSON con programa, info, checklist y diario
 * POST (text/plain, JSON)     → guarda comentario y foto (opcional) en Drive + pestaña Diario
 *
 * La clave NO está en este código: se guarda en Propiedades del script
 * ejecutando una vez configurarClave() (ver instrucciones).
 */

const CARPETA_FOTOS_ID = '1r3JWjoN5zIwuQYvF3QrHj-7mtrJ1Bn87';
const ZONA = 'Europe/Madrid';

// ---------- Ejecutar a mano UNA vez desde el editor ----------

/** Cambia 'PON-AQUI-TU-CLAVE' por la clave familiar, ejecuta y vuelve a borrarla del código. */
function configurarClave() {
  const clave = 'PON-AQUI-TU-CLAVE';
  if (clave === 'PON-AQUI-TU-CLAVE' || clave.length < 4) throw new Error('Escribe antes una clave de 4 o más caracteres');
  PropertiesService.getScriptProperties().setProperty('CLAVE', clave);
  Logger.log('Clave guardada');
}

/** Concede los permisos de Drive y Sheets. */
function autorizarDrive() {
  const carpeta = DriveApp.getFolderById(CARPETA_FOTOS_ID);
  const f = carpeta.createFile('prueba.txt', 'ok');
  f.setTrashed(true);
  SpreadsheetApp.getActive().getSheetByName('Diario').getLastRow();
  Logger.log('Permisos OK. Carpeta: ' + carpeta.getName());
}

// ---------- Lectura ----------

function doGet(e) {
  try {
    comprobarClave_(e && e.parameter && e.parameter.clave);
    const ss = SpreadsheetApp.getActive();
    return json_({
      ok: true,
      actualizado: Utilities.formatDate(new Date(DriveApp.getFileById(ss.getId()).getLastUpdated()), ZONA, "yyyy-MM-dd HH:mm"),
      programa: leerTabla_(ss, 'Programa'),
      info: leerTabla_(ss, 'Info'),
      checklist: leerTabla_(ss, 'Checklist'),
      diario: leerTabla_(ss, 'Diario')
    });
  } catch (err) {
    return json_({ ok: false, error: String(err.message || err) });
  }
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
