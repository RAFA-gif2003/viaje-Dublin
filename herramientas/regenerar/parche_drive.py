# Capa «Drive»: la página la sirve Apps Script y TODO (fotos, gastos, notas, entradas y lista) se guarda en Drive.
SERV = r"""
// ---------- Servidor (Apps Script): todo se guarda en las carpetas de Drive del viaje ----------
let regsServ=[],subiendo=false,cargando=false,grandes={};
function hayServidor(){return typeof google!=='undefined'&&google.script&&google.script.run}
function llamar(accion,datos){return new Promise((ok,ko)=>{
  if(!hayServidor()){ko(new Error('Sin servidor'));return}
  google.script.run.withSuccessHandler(r=>{if(r&&r.ok)ok(r);else ko(new Error((r&&r.error)||'Error del servidor'))})
    .withFailureHandler(e=>ko(new Error(String((e&&e.message)||e||'Sin conexión')))).api(accion,datos||{})})}
function aRegistro(f){const m=f.meta||{};return Object.assign({actividad_id:'',actividad:'',comentario:'',autor:'',fecha_viaje:'',fecha_hora:'',lat:'',lon:'',ubicacion:''},m,
  {registro_id:f.id,foto_id:f.imagen?f.id:'',foto_url:f.mini||'',_srv:true})}
function pendientes(){return cola.filter(r=>r.actividad_id!=='ANULA')}
function pintarPendientes(){const n=pendientes().length,p=$('pendientes');if(!p)return;p.hidden=!n;p.textContent=(subiendo?'Subiendo… ':'')+n+' sin subir'}
function repintarSuave(){if(capa){sucio=true;return}const r=ruta();if(r.s==='mapa'&&mapaL){ponerMarcas(false);return}if(r.sub==='ingles')return;pintar()}
function aplicarLista(h){if(!h||!datos.checklist)return;datos.checklist.forEach((c,i)=>{c.hecho=h[i]?'Sí':'No'});guardar(CLAVE_LISTA,JSON.stringify(h))}
async function cargarServidor(){
  if(cargando||!hayServidor())return;cargando=true;
  try{const r=await llamar('listar',{});regsServ=(r.registros||[]).map(aRegistro);if(r.lista)aplicarLista(r.lista);$('estadoRed').textContent='';repintarSuave()}
  catch(e){$('estadoRed').textContent=navigator.onLine?'Sin servidor':'Sin conexión'}
  finally{cargando=false}
}
async function subirCola(){
  if(subiendo||!hayServidor())return;
  const pend=pendientes().sort((a,b)=>a.creado-b.creado);if(!pend.length)return;
  subiendo=true;pintarPendientes();let hechas=0;
  try{
    for(const r of pend){
      const d=new Date(r.creado);
      try{const res=await llamar('guardar',{base64:r.foto?r.foto.base64:'',mini:String(r.miniatura||'').split(',')[1]||'',
        meta:{autor:r.autor,fecha_viaje:r.fecha_viaje,fecha_hora:isoDe(d)+' '+dos(d.getHours())+':'+dos(d.getMinutes()),actividad_id:r.actividad_id,actividad:r.actividad,
          comentario:r.comentario,lat:r.lat,lon:r.lon,ubicacion:r.ubicacion}});
        if(res.registro)regsServ.unshift(aRegistro(res.registro))}
      catch(e){if(navigator.onLine)aviso('No se pudo guardar en Drive: '+e.message);break}
      await colaOp('readwrite',s=>s.delete(r.registro_id));cola=cola.filter(x=>x.registro_id!==r.registro_id);hechas++;pintarPendientes();
    }
  }finally{subiendo=false;pintarPendientes()}
  if(hechas){aviso(hechas>1?hechas+' cosas guardadas en Drive':'Guardado en Drive');repintarSuave()}
}
function b64aBlob(b){const s=atob(b),u=new Uint8Array(s.length);for(let i=0;i<s.length;i++)u[i]=s.charCodeAt(i);return new Blob([u],{type:'image/jpeg'})}
async function grande(r){if(!grandes[r.foto_id])grandes[r.foto_id]=(await llamar('ver',{id:r.foto_id})).base64;return grandes[r.foto_id]}
async function compartir(r){
  try{
    const b=b64aBlob(r._srv?await grande(r):r.foto.base64),f=new File([b],'dublin-'+(r.fecha_viaje||'foto')+'.jpg',{type:'image/jpeg'});
    if(navigator.canShare&&navigator.canShare({files:[f]}))await navigator.share({files:[f],text:r.comentario||''});
    else{const a=document.createElement('a');a.href=URL.createObjectURL(b);a.download=f.name;document.body.appendChild(a);a.click();a.remove();aviso('Foto descargada')}
  }catch(e){if(!e||e.name!=='AbortError')aviso('No se pudo compartir la foto')}
}
"""
def parche_drive(js, previo, github=False):
    def R(a,b,n=1):
        nonlocal js
        assert a in js, a[:90]
        js=js.replace(a,b) if n==0 else js.replace(a,b,n)
    clave="'vp_hechas'" if previo else "'vd_hechas'"
    R("function subirCola(){}\n","const CLAVE_LISTA="+clave+";\n"+SERV)
    R("function pintarPendientes(){}\n","")
    R("const todos=loc.concat(((datos&&datos.diario)||[]).slice().reverse());","const todos=loc.concat(regsServ);")
    # Lupa: foto grande desde Drive, compartir y quitar
    R("(!r._p?'<button class=\"btn peq\" data-accion=\"compartir\">Compartir</button>':'')","(r.foto_id||(r._p&&r.foto)?'<button class=\"btn peq\" data-accion=\"compartir\">Compartir</button>':'')")
    R("  $('lupa').classList.add('ver');abrirCapa('lupa');\n}",
      "  if(r._srv&&r.foto_id){const k0=lupaK,i0=lupaI;grande(r).then(b=>{if(lupaK===k0&&lupaI===i0&&$('lupa').classList.contains('ver')){const im=$('lupa').querySelector('.im img');if(im)im.src='data:image/jpeg;base64,'+b}}).catch(()=>{})}\n  $('lupa').classList.add('ver');abrirCapa('lupa');\n}")
    R("function compartir(r){\n  const url=r.foto_id?","function compartirViejo(r){\n  const url=r.foto_id?")
    # Quitar: lo guardado en Drive va a la papelera; lo pendiente se borra del móvil
    R("  if(r._p){await colaOp(","  if(r._srv){try{await llamar('quitar',{id:r.registro_id});regsServ=regsServ.filter(x=>x.registro_id!==r.registro_id)}catch(e){aviso('No se pudo quitar: '+e.message);return}}\n  else if(r._p){await colaOp(")
    R("'¿Borrar esta entrada?':'¿Borrar esta foto de la app? No se puede deshacer.'","'¿Quitar esta entrada para todos? Irá a la papelera de Drive.':'¿Quitar esta foto para todos? Irá a la papelera de Drive (30 días para recuperarla).'")
    R("'¿Anular este gasto de '+euros(g.importe)+'?'","'¿Anular este gasto de '+euros(g.importe)+'? Irá a la papelera de Drive.'")
    # Lista de antes de salir: también en Drive
    R("guardar('vd_hechas',JSON.stringify(h));pintarLista();" if not previo else "guardar('vp_hechas',JSON.stringify(h));pintarLista();",
      "guardar(CLAVE_LISTA,JSON.stringify(h));pintarLista();if(hayServidor())llamar('guardarLista',{hechas:h}).catch(()=>aviso('No se pudo guardar la lista en Drive'));")
    # Textos
    R("aviso(n>1?n+' fotos guardadas en este dispositivo':n?'Foto guardada':'Nota guardada')","aviso(n>1?'Subiendo '+n+' fotos a Drive…':n?'Subiendo la foto a Drive…':'Guardando la nota en Drive…')")
    R("aviso('Gasto guardado: '+euros(imp))","aviso('Gasto de '+euros(imp)+': guardando en Drive…')")
    R("aviso('Entrada guardada')","aviso('Guardando la entrada en Drive…')")
    R("No se pudo guardar en el dispositivo: ","No se pudo preparar: ")
    R("Haz una foto o elige la captura con el código. Se guarda solo en este dispositivo.","Haz una foto o elige la captura con el código. Se guarda en Drive para todos.")
    R("Las entradas se guardan solo en este dispositivo y se ven sin conexión.","Las entradas se guardan en la carpeta de Drive del viaje, para todos.")
    if previo: R("Se queda solo en este dispositivo y se ve sin conexión.","Se guarda en la carpeta de Drive del viaje, para todos.")
    R("Se quedan solo en este dispositivo.","Se guardan en la carpeta de Drive del viaje.")
    R("Fotos, gastos y entradas se guardan solo en este dispositivo.","Todo (fotos, gastos, notas y entradas) se guarda en Drive.",0)
    if 'hechas. Toca una tarea para marcarla.' in js: R("hechas. Toca una tarea para marcarla.","hechas. Toca una tarea para marcarla: se guarda en Drive para todos.")
    # Arranque y refresco
    R("  await cargarCola();\n  pintar();","  await cargarCola();\n  pintar();\n  cargarServidor().then(subirCola);\n  setInterval(()=>{if(!document.hidden&&!capa)cargarServidor()},120000);")
    R("document.addEventListener('visibilitychange',()=>{if(!document.hidden){subirCola();","document.addEventListener('visibilitychange',()=>{if(!document.hidden){subirCola();cargarServidor();")
    if not previo: R("const VERSION = 'v7 sin Drive';","const VERSION = 'Versión Drive';")
    if github:
        # La página se sirve desde GitHub Pages: habla con Apps Script por fetch (POST text/plain, sin CORS previo)
        R("function hayServidor(){return typeof google!=='undefined'&&google.script&&google.script.run}",
          "const API='__API_URL__';\nfunction hayServidor(){return /^https:\\/\\/script\\.google\\.com\\//.test(API)}")
        i=js.index("function llamar(accion,datos){"); j=js.index("function aRegistro(")
        js=js[:i]+'''async function llamar(accion,datos){
  if(!hayServidor())throw new Error('Sin servidor');
  let r;
  try{const res=await fetch(API,{method:'POST',headers:{'Content-Type':'text/plain;charset=utf-8'},
    body:JSON.stringify({accion:accion,datos:datos||{},clave:almacen.getItem(LS.clave)||''})});r=await res.json()}
  catch(e){throw new Error(navigator.onLine?'No responde el servidor':'Sin conexión')}
  if(!r||!r.ok){const m=(r&&r.error)||'Error del servidor';if(/clave/i.test(m)&&CON_CLAVE&&!capa)pintarAlta(m);throw new Error(m)}
  return r;
}
'''+js[j:]
        R("const CLAVE_LISTA=","const CON_CLAVE="+('false' if previo else 'true')+";\nconst CLAVE_LISTA=")
        if not previo:
            js=js.replace("'vd_","'vf_").replace("indexedDB.open('viaje-dublin'","indexedDB.open('viaje-familia'")
            R("const VERSION = 'Versión Drive';","const VERSION = 'Versión 1';")
            R("await cargarDatos();subirCola();","await cargarDatos();cargarServidor().then(subirCola);")
            R("Bienvenido al viaje. Tu nombre se usa en los gastos y las fotos.","Tu nombre se usa en los gastos y las fotos. La clave te la da Rafa.")
        assert 'google.script' not in js
        assert "indexedDB.open('viaje-dublin'" not in js
    for k in ('solo en este dispositivo','en este dispositivo'):
        assert k not in js, k
    return js
