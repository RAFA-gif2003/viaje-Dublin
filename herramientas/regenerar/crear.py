# Regenera la app de /familia/ (por defecto) o de /previo/ (python3 crear.py previo)
# a partir de beta/ y de los datos. Escribe directamente en el repositorio.
import re, json, base64, os, sys
AQUI=os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0,AQUI)
RAIZ=os.path.abspath(os.path.join(AQUI,'..','..'))
PREVIO='previo' in sys.argv
DRIVE=True
GITHUB=True
API={'previo':'https://script.google.com/macros/s/AKfycbxEOzLu5wsO5kz7cNIYKhECn4ZLzzmjHeqjzC5jeXBtSbxfjzLxMdV2BGEJrtyxV4Q9EQ/exec',
     'familia':'https://script.google.com/macros/s/AKfycbyyAqvvc2ajRtjz6KMlRGiTjEAn8mdvidSA7pdFKBooJvqTnLQ9fyaVd_FUPmxiWAsfWQ/exec'}
if PREVIO: from datos_previo import DATOS, parche
else: from datos import DATOS
B=os.path.join(RAIZ,'beta')+'/'
js=open(B+'app.js',encoding='utf-8').read(); css=open(B+'app.css',encoding='utf-8').read(); h=open(B+'index.html',encoding='utf-8').read()
lcss=open(B+'vendor/leaflet/leaflet.css',encoding='utf-8').read(); ljs=open(B+'vendor/leaflet/leaflet.js',encoding='utf-8').read()
def R(a,b,n=1):
    global js
    assert js.count(a)>=1, a[:70]
    js=js.replace(a,b) if n==0 else js.replace(a,b,n)
def RX(pat,b):
    global js
    js,k=re.subn(pat,lambda m:b,js,count=1,flags=re.S); assert k==1, pat[:60]
R("const VERSION = 'v7 beta 1';","const VERSION = 'v7 sin Drive';\nconst DATOS_FIJOS = "+json.dumps(DATOS,ensure_ascii=False)+";")
RX(r"const API = '[^']+';","")
R("let datos = leerJSON(LS.datos) || null;","let datos = DATOS_FIJOS;\n(function(){const h=leerJSON('vd_hechas')||{};datos.checklist.forEach((c,i)=>{if(h[i])c.hecho='Sí'})})();")
# Todo se queda en el dispositivo: no hay subida ni descarga
RX(r"let subiendo=false;\nasync function subirCola\(\)\{.*?\n\}\n","function subirCola(){}\n")
RX(r"async function cargarDatos\(silencioso\)\{.*?\n\}\n","async function cargarDatos(){if(capa){sucio=true;return}pintar()}\n")
R("function pintarPendientes(){const p=$('pendientes');p.hidden=!cola.length;p.textContent=cola.length+' sin subir'}","function pintarPendientes(){}")
R("const loc=cola.map(r=>Object.assign({},r,{_p:true,foto_url:r.miniatura,fecha_hora:'ahora'}));","const loc=cola.slice().sort((a,b)=>b.creado-a.creado).map(r=>{const d=new Date(r.creado);return Object.assign({},r,{_p:true,foto_url:r.miniatura,fecha_hora:isoDe(d)+' '+dos(d.getHours())+':'+dos(d.getMinutes())})});")
R("function fotoGrande(r){return r._p?r.foto_url:","function fotoGrande(r){return r._p?(r.foto&&r.foto.base64?'data:image/jpeg;base64,'+r.foto.base64:r.foto_url):")
R("(r._p?'<span class=\"sello d\">sin subir</span>':'')","''")
R("(r._p?' <span class=\"pend\">sin subir</span>':'')","''",0)
R("[r.autor,r._p?'sin subir':r.fecha_hora,act]","[r.autor,r.fecha_hora,act]")
R("'¿Quitar esta entrada para todos?':'¿Quitar esta foto de la app para todos? (El archivo sigue en Drive.)'","'¿Borrar esta entrada?':'¿Borrar esta foto de la app? No se puede deshacer.'")
R("aviso(n>1?n+' fotos guardadas. Se suben solas.':","aviso(n>1?n+' fotos guardadas en este dispositivo':")
R("Haz una foto o sube la captura con el código. Queda guardada para todos.","Haz una foto o elige la captura con el código. Se guarda solo en este dispositivo.")
R("Las entradas guardadas se pueden abrir sin conexión una vez vistas con ella.","Las entradas se guardan solo en este dispositivo y se ven sin conexión.")
R("Todavía no hay fotos. Sube varias a la vez desde la galería: cada una guarda su sitio y su día.","Todavía no hay fotos. Añade varias a la vez desde la galería: cada una guarda su sitio y su día. Se quedan solo en este dispositivo.")
R("🖼️ Subir de la galería","🖼️ Añadir de la galería")
R("(n>1?'Subir '+n+' fotos':n?'Subir foto':'Guardar nota')","(n>1?'Guardar '+n+' fotos':n?'Guardar foto':'Guardar nota')")
# Traducción sin Apps Script
RX(r"const url=API\+'\?clave='.*?const r=await \(await fetch\(url\)\)\.json\(\);\n  if\(!r\.ok\)throw new Error\(r\.error\|\|'No se pudo traducir'\);",
 "const j=await (await fetch('https://api.mymemory.translated.net/get?q='+encodeURIComponent(texto)+'&langpair='+de+'|'+a)).json();\n  if(!j||!j.responseData||!j.responseData.translatedText||j.responseStatus>=400)throw new Error('No se pudo traducir');\n  const r={traduccion:j.responseData.translatedText};")
# Lista marcable
R("hechas. Se marcan en la hoja de cálculo.","hechas. Toca una tarea para marcarla.")
R("return'<div class=\"check'+(s?' ok':'')+'\">","return'<div class=\"check'+(s?' ok':'')+'\" data-check=\"'+l.indexOf(c)+'\" role=\"button\">")
R("  if((el=t.closest('[data-anular]')))","  if((el=t.closest('[data-check]'))){const c=datos.checklist[+el.dataset.check];c.hecho=/^s/i.test(c.hecho)?'No':'Sí';const h={};datos.checklist.forEach((x,i)=>{if(/^s/i.test(x.hecho))h[i]=1});guardar('vd_hechas',JSON.stringify(h));pintarLista();return}\n  if((el=t.closest('[data-anular]')))")
# Mapa sin conexión y actualización: necesitan la app instalada
if not GITHUB: R("<button class=\"btn\" data-ir=\"mas/ajustes\">⬇️ Mapa sin conexión</button>","")
if not GITHUB: RX(r"'<div class=\"tarjeta\"><b>Mapa sin conexión</b>.*?Guardar el plano del centro</button></div></div>'\+\n","")
R("<button class=\"btn\" data-accion=\"usuario\">Cambiar usuario o clave</button><button class=\"btn\" data-accion=\"actualizar\">Actualizar datos</button>","<button class=\"btn\" data-accion=\"usuario\">Cambiar nombre</button>")
if not GITHUB: R("a('ajustes','⚙️','#5B3E8C','Ajustes','Tema, mapa sin conexión')","a('ajustes','⚙️','#5B3E8C','Ajustes','Aspecto y nombre')")
# Entrada: solo el nombre
if not (GITHUB and not PREVIO): R("'<label for=\"altaClave\">Clave del viaje</label><input type=\"password\" id=\"altaClave\" autocomplete=\"off\">'+","")
if not (GITHUB and not PREVIO): R("const n=$('altaNombre').value.trim(),c=$('altaClave').value.trim();\n    if(!n||!c){$('altaErr').textContent='Escribe tu nombre y la clave';return}\n    guardar(LS.autor,n);guardar(LS.clave,c);$('contenido').innerHTML='<p class=\"vacio\">Entrando…</p>';\n    await cargarDatos();subirCola();",
      "const n=$('altaNombre').value.trim();\n    if(!n){$('altaErr').textContent='Escribe tu nombre';return}\n    guardar(LS.autor,n);pintar();")
R("Bienvenido al viaje. Solo se pide la primera vez.","Bienvenido al viaje. Tu nombre se usa en los gastos y las fotos.")
if not (GITHUB and not PREVIO): R("if(!localStorage.getItem(LS.clave)){pintarAlta();return}","if(!autor()){pintarAlta();return}")
if not GITHUB: R("  if('serviceWorker' in navigator)navigator.serviceWorker.register('sw.js').catch(()=>{});\n","")
R("(datos.actualizado?' · programa del '+esc(datos.actualizado):'')","' · datos del '+esc(datos.actualizado)+'. Fotos, gastos y entradas se guardan solo en este dispositivo.'")
# Almacén seguro (hay visores que no dejan usar localStorage)
# Ruta luces en el mapa
R("ponerMarcas(true);\n  verNombres();","ponerMarcas(true);\n  verNombres();\n  montarRutaLuces();")
js+='\n'+open(os.path.join(AQUI,'ruta_luces.js'),encoding='utf-8').read()
js=js.replace('localStorage.','almacen.')
js="const almacen=(function(){try{localStorage.setItem('vd_p','1');localStorage.removeItem('vd_p');return localStorage}catch(_){const m={};return{getItem:k=>(k in m?m[k]:null),setItem:(k,v)=>{m[k]=String(v)},removeItem:k=>{delete m[k]}}}})();\n"+js.replace("'use strict';\n","",1)
for mal in ('API','script.google','vd_clave\'),','subiendo','drive.google.com/thumbnail'): 
    if re.search(r'\b'+re.escape(mal)+r'\b' if mal=='API' else re.escape(mal),js): print('QUEDA:',mal,[m.start() for m in re.finditer(re.escape(mal),js)][:3])
if PREVIO: js,h=parche(js,h)
if DRIVE:
    from parche_drive import parche_drive
    js=parche_drive(js,PREVIO,GITHUB)
# CSS con las fuentes dentro
for f in ('fraunces','atkinson-400','atkinson-700'):
    a='url(fonts/%s.woff2)'%f; assert a in css
    css=css.replace(a,'url(data:font/woff2;base64,%s)'%base64.b64encode(open(B+'fonts/%s.woff2'%f,'rb').read()).decode())
lcss=re.sub(r'url\(images/[^)]+\)','none',lcss)
for t in ('</script','</style'): assert t not in js and t not in ljs and t not in css and t not in lcss
for l in ['<link rel="manifest" href="manifest.webmanifest">\n','<link rel="icon" href="icon-192.png">\n','<link rel="apple-touch-icon" href="apple-touch-icon.png">\n','<button class="pastilla aviso" id="pendientes" hidden></button>\n      ']:
    assert l in h,l; h=h.replace(l,'')
if GITHUB: h=h.replace('<link rel="stylesheet" href="vendor/leaflet/leaflet.css">','<link rel="manifest" href="manifest.webmanifest">\n<link rel="icon" href="../icon-192.png">\n<link rel="apple-touch-icon" href="../apple-touch-icon.png">\n<link rel="stylesheet" href="vendor/leaflet/leaflet.css">')
h=h.replace('<span class="pastilla" id="estadoRed"></span>','<button class="pastilla aviso" id="pendientes" hidden></button><span class="pastilla" id="estadoRed"></span>')
for a,b in [('<link rel="stylesheet" href="vendor/leaflet/leaflet.css">','<style>'+lcss+'</style>'),('<link rel="stylesheet" href="app.css">','<style>'+css+'</style>'),
            ('<script src="vendor/leaflet/leaflet.js"></script>','<script>'+ljs+'</script>'),('<script src="app.js"></script>','<script>'+js+'</script>')]:
    assert a in h; h=h.replace(a,b)
sal=os.path.join(RAIZ,'previo' if PREVIO else 'familia','index.html')
assert h.count('__API_URL__')==1
h=h.replace('__API_URL__',API['previo' if PREVIO else 'familia'])
open(sal,'w',encoding='utf-8').write(h)
print('Escrito',sal,len(h),'bytes')
