'use strict';
/* Dublín 2026 · versión nueva (misma hoja y mismo backend v3 que la v6).
   Escrita sin «?.» ni «??» para que también arranque en tabletas antiguas. */
const VERSION = 'v7 beta 1';
setTimeout(()=>{const v=document.getElementById('version');if(v)v.textContent=VERSION},0);
const API = 'https://script.google.com/macros/s/AKfycbzwwBjAP5Y0G41DBLqovdEUf5z4i1osepNFQsc-7ApB-ijw4s-DOuYlmWj1R2IsMaBO/exec';
const HOTEL_DEF = [53.348029, -6.236798];
const FACTOR_CALLE = 1.2; // línea recta → recorrido a pie (ajustado con Guinness: ~4 km reales)
const LS = { datos:'vd_datos', autor:'vd_autor', clave:'vd_clave', dia:'vd_dia', trad:'vd_trad', capa:'vd_capa', tema:'vd_tema', tiempo:'vd_tiempo' };

let datos = leerJSON(LS.datos) || null;
let cola = [];
let dia = null;
let miPos = null, miPosT = 0;
let filtroMapa = 'Todos', filtroComer = 'Todos', textoFrases = '', tradDir = 'es-en';
let capa = null, sucio = false;
let lupas = {}, lupaN = 0;

// ---------- Utilidades ----------
function $(id){return document.getElementById(id)}
function esc(s){return String(s == null ? '' : s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
function leerJSON(k){try{return JSON.parse(localStorage.getItem(k))}catch(_){return null}}
function guardar(k,v){try{localStorage.setItem(k,v)}catch(_){}}
function dos(n){return String(n).padStart(2,'0')}
function ahora(){let s=null;try{s=sessionStorage.getItem('vd_sim')}catch(_){}const d=s?new Date(s):null;return d&&!isNaN(d)?d:new Date()}
function simulando(){try{return !!sessionStorage.getItem('vd_sim')}catch(_){return false}}
function isoDe(d){return d.getFullYear()+'-'+dos(d.getMonth()+1)+'-'+dos(d.getDate())}
function hoyISO(){return isoDe(ahora())}
function horaHM(){const d=ahora();return dos(d.getHours())+':'+dos(d.getMinutes())}
const DIAS=['Dom','Lun','Mar','Mié','Jue','Vie','Sáb'], DIAS_L=['Domingo','Lunes','Martes','Miércoles','Jueves','Viernes','Sábado'];
const MESES=['ene','feb','mar','abr','may','jun','jul','ago','sep','oct','nov','dic'], MESES_L=['enero','febrero','marzo','abril','mayo','junio','julio','agosto','septiembre','octubre','noviembre','diciembre'];
function fechaD(iso){const p=String(iso).split('-').map(Number);return new Date(p[0],(p[1]||1)-1,p[2]||1,12)}
function fechaLarga(iso){const d=fechaD(iso);return DIAS_L[d.getDay()]+' '+d.getDate()+' de '+MESES_L[d.getMonth()]}
function fechaCorta(iso){const d=fechaD(iso);return DIAS[d.getDay()]+' '+d.getDate()}
/** Acepta 2026-12-30, 30/12/2026 y «2026-12-30 11:00»; devuelve AAAA-MM-DD o ''. */
function normFecha(s){s=String(s||'');let m=s.match(/(\d{4})-(\d{1,2})-(\d{1,2})/);if(m)return m[1]+'-'+dos(m[2])+'-'+dos(m[3]);
  m=s.match(/(\d{1,2})\/(\d{1,2})\/(\d{4})/);return m?m[3]+'-'+dos(m[2])+'-'+dos(m[1]):''}
function euros(n){return Number(n||0).toLocaleString('es-ES',{minimumFractionDigits:2,maximumFractionDigits:2})+' €'}
function claseEstado(e){e=String(e).toLowerCase();
  if(e.indexOf('reserv')===0)return'e-reservado'; if(e.indexOf('pend')===0)return'e-pendiente';
  if(e.indexOf('confirm')>=0)return'e-confirmar'; if(e.indexOf('decid')>=0)return'e-decidir';
  if(e.indexOf('opcion')===0)return'e-opcional'; return'e-libre'}
function porHacer(e){return /pend|decid|confirm/i.test(String(e||''))}
function buscarMapa(lugar){return'https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(lugar+(/dubl|alicante|howth|county|glendalough|kilkenny|wicklow/i.test(lugar)?'':', Dublin'))}
function coords(o){const a=parseFloat(o.lat),b=parseFloat(o.lon);return(isFinite(a)&&isFinite(b))?[a,b]:null}
function comoLlegar(l){const c=coords(l);
  return c?'https://www.google.com/maps/dir/?api=1&destination='+c[0]+','+c[1]+'&travelmode=walking':buscarMapa(l.direccion||l.nombre)}
function distancia(a,b){const R=6371000,r=x=>x*Math.PI/180,dl=r(b[0]-a[0]),dg=r(b[1]-a[1]);
  const h=Math.pow(Math.sin(dl/2),2)+Math.cos(r(a[0]))*Math.cos(r(b[0]))*Math.pow(Math.sin(dg/2),2);return 2*R*Math.asin(Math.sqrt(h))}
function ordenMomento(m){m=String(m||'').toLowerCase();return m.indexOf('desa')===0?'1':m.indexOf('brunch')===0?'2':m.indexOf('comida')===0?'3':m.indexOf('merienda')===0?'4':m.indexOf('cena')===0?'5':'6'}
function aPie(a,b){const m=distancia(a,b)*FACTOR_CALLE,min=Math.max(1,Math.round(m/80));
  const t=min<60?min+' min':Math.floor(min/60)+' h '+(min%60?dos(min%60)+' min':'');
  return '≈ '+(Math.round(m/10)*10).toLocaleString('es-ES')+' m, '+t+' a pie'}
function textoDist(m){return m<1000?Math.round(m/10)*10+' m':(m/1000).toFixed(1).replace('.',',')+' km'}
function hotel(){const h=((datos&&datos.lugares)||[]).filter(l=>l.categoria==='Hotel'&&coords(l))[0];return h?coords(h):HOTEL_DEF}
function autor(){return localStorage.getItem(LS.autor)||''}
function aviso(t){const el=$('tostada');el.textContent=t;el.hidden=false;clearTimeout(aviso.t);aviso.t=setTimeout(()=>{el.hidden=true},3200)}

const CAT={
  'Hotel':{e:'🏨',c:'#A8322A',g:'Hotel'},'Visita':{e:'🏛️',c:'#1F4E8C',g:'Visitas'},
  'Restaurante':{e:'🍽️',c:'#B4562A',g:'Comer'},'Café':{e:'☕',c:'#7A5A45',g:'Comer'},
  'Comida rápida':{e:'🍟',c:'#D69A1F',g:'Comer'},'Pub':{e:'🍺',c:'#1F6B45',g:'Pubs'},
  'Transporte':{e:'🚋',c:'#4C5B66',g:'Transporte'},'Excursión':{e:'🏞️',c:'#6D4C41',g:'Excursión'},
  'Recuerdo':{e:'📸',c:'#B67F1D',g:'Recuerdos'}};
function cat(n){return CAT[n]||{e:'📍',c:'#55645C',g:'Otros'}}
const TIPO={transporte:{e:'🚌',c:'#4C5B66'},hotel:{e:'🏨',c:'#A8322A'},paseo:{e:'🚶',c:'#1F6B45'},comida:{e:'🍽️',c:'#C98B12'},
  visita:{e:'🏛️',c:'#1F4E8C'},ocio:{e:'🎵',c:'#5B3E8C'},'excursión':{e:'🏞️',c:'#B4562A'},libre:{e:'☕',c:'#7A8A80'}};
function tipo(p){const t=TIPO[String(p.tipo||'').toLowerCase()]||{e:'📍',c:'#55645C'};
  return /vuelo/i.test(p.actividad||'')?{e:'✈️',c:t.c}:t}
const CATG={'Comida':{e:'🍽️',c:'#C98B12'},'Transporte':{e:'🚌',c:'#4C5B66'},'Entradas':{e:'🎟️',c:'#1F4E8C'},'Compras':{e:'🛍️',c:'#5B3E8C'},'Otros':{e:'✨',c:'#B4562A'}};

// ---------- Tema ----------
function aplicarTema(){
  const pref=localStorage.getItem(LS.tema)||'auto';
  const osc=pref==='oscuro'||(pref==='auto'&&window.matchMedia&&matchMedia('(prefers-color-scheme: dark)').matches);
  document.documentElement.setAttribute('data-tema',osc?'oscuro':'claro');
  $('metaTema').setAttribute('content',osc?'#14100D':'#E6EBE7');
}
if(window.matchMedia){const mq=matchMedia('(prefers-color-scheme: dark)');if(mq.addEventListener)mq.addEventListener('change',aplicarTema)}

// ---------- Rutas, hojas y lupa (el botón «atrás» del móvil cierra lo abierto) ----------
function ruta(){const h=location.hash.replace(/^#/,'').split('/');const s=['hoy','plan','mapa','fotos','mas'].indexOf(h[0])>=0?h[0]:'hoy';return{s:s,sub:h[1]||''}}
function ir(r){if(location.hash==='#'+r)pintar();else location.hash=r}
function abrirCapa(t){if(!capa)history.pushState({capa:1},'');capa=t}
function cerrarCapa(){if(capa)history.back()}
window.addEventListener('popstate',()=>{if(!capa)return;$('velo').classList.remove('ver');$('lupa').classList.remove('ver');$('lupa').innerHTML='';capa=null;if(sucio){sucio=false;pintar()}});
window.addEventListener('hashchange',()=>{if(capa){capa=null;$('velo').classList.remove('ver');$('lupa').classList.remove('ver')}
  if(mapaL&&ruta().s!=='mapa'){mapaL.remove();mapaL=null}pintar();window.scrollTo(0,0)});
function abrirHoja(html){$('hoja').innerHTML=html;$('velo').classList.add('ver');$('hoja').scrollTop=0;abrirCapa('hoja')}

// ---------- Cola en IndexedDB (compartida con la v6) ----------
function bd(){return new Promise((ok,ko)=>{const r=indexedDB.open('viaje-dublin',1);
  r.onupgradeneeded=()=>r.result.createObjectStore('cola',{keyPath:'registro_id'});
  r.onsuccess=()=>ok(r.result);r.onerror=()=>ko(r.error)})}
async function colaOp(modo,fn){const db=await bd();return new Promise((ok,ko)=>{const t=db.transaction('cola',modo);const r=fn(t.objectStore('cola'));
  t.oncomplete=()=>ok(r&&r.result);t.onerror=()=>ko(t.error)})}
async function cargarCola(){try{cola=(await colaOp('readonly',s=>s.getAll()))||[]}catch(_){cola=[]}pintarPendientes()}
function pintarPendientes(){const p=$('pendientes');p.hidden=!cola.length;p.textContent=cola.length+' sin subir'}
async function encolar(r){await colaOp('readwrite',s=>s.put(r));cola.push(r);pintarPendientes()}
function nuevoRegistro(extra){return Object.assign({registro_id:Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,8),creado:Date.now(),
  autor:autor(),fecha_viaje:hoyISO(),actividad_id:'',actividad:'',comentario:'',foto:null,miniatura:'',lat:'',lon:'',ubicacion:''},extra)}
let subiendo=false;
async function subirCola(){
  if(subiendo||!cola.length||!navigator.onLine)return;
  subiendo=true;
  try{
    for(const r of cola.slice().sort((a,b)=>a.creado-b.creado)){
      const cuerpo=Object.assign({},r,{clave:localStorage.getItem(LS.clave)});delete cuerpo.miniatura;delete cuerpo.creado;
      let res;
      try{res=await (await fetch(API,{method:'POST',headers:{'Content-Type':'text/plain;charset=utf-8'},body:JSON.stringify(cuerpo)})).json()}
      catch(_){break}
      if(res.ok){await colaOp('readwrite',s=>s.delete(r.registro_id));cola=cola.filter(x=>x.registro_id!==r.registro_id);pintarPendientes()}
      else{console.warn('Servidor:',res.error);if(/clave/i.test(res.error))pintarAlta(res.error);break}
    }
  }finally{subiendo=false}
  if(!cola.length)cargarDatos(true);
}

// ---------- Datos ----------
async function cargarDatos(silencioso){
  const clave=localStorage.getItem(LS.clave);
  if(!clave){pintar();return}
  if(!silencioso)$('estadoRed').textContent='Actualizando…';
  try{
    const ctrl=new AbortController();const t=setTimeout(()=>ctrl.abort(),25000);
    const res=await (await fetch(API+'?clave='+encodeURIComponent(clave)+'&t='+Date.now(),{signal:ctrl.signal})).json();
    clearTimeout(t);
    if(!res.ok){if(/clave/i.test(res.error)){pintarAlta(res.error);return}throw new Error(res.error)}
    datos=res;guardar(LS.datos,JSON.stringify(res));
    $('estadoRed').textContent='';
  }catch(e){
    $('estadoRed').textContent=navigator.onLine?'Sin servidor':'Sin conexión';
  }
  const r=ruta();
  if(capa){sucio=true;return}
  if(r.s==='mapa'&&mapaL){ponerMarcas(false);return}
  if(r.sub==='ingles'&&$('tradTexto'))return;
  pintar();
  precargarDocs();
}

// ---------- Registros del diario: recuerdos, gastos y documentos ----------
function registros(){
  const loc=cola.map(r=>Object.assign({},r,{_p:true,foto_url:r.miniatura,fecha_hora:'ahora'}));
  const todos=loc.concat(((datos&&datos.diario)||[]).slice().reverse());
  const anul={};todos.forEach(r=>{if(r.actividad_id==='ANULA')anul[r.actividad]=1});
  return todos.filter(r=>r.actividad_id!=='ANULA'&&!anul[r.registro_id]);
}
function esGasto(r){return r.actividad_id==='GASTO'}
function esDoc(r){return r.actividad_id==='DOC'}
function recuerdos(){return registros().filter(r=>!esGasto(r)&&!esDoc(r))}
function gastos(){return registros().filter(esGasto).map(r=>{const p=String(r.actividad||'').split('|');
  return Object.assign({},r,{importe:parseFloat(String(p[0]).replace(',','.'))||0,cat:CATG[p[1]]?p[1]:'Otros',concepto:p.slice(2).join('|'),dia:normFecha(r.fecha_viaje)||normFecha(r.fecha_hora)||hoyISO()})})}
function docs(){return registros().filter(esDoc)}
function fotoGrande(r){return r._p?r.foto_url:String(r.foto_url||'').replace(/sz=w\d+/,'sz=w2000')}
let docsPre=false;
function precargarDocs(){ // deja las entradas en la caché de fotos para verlas sin conexión
  if(docsPre||!navigator.onLine)return;docsPre=true;
  docs().filter(d=>!d._p&&d.foto_url).slice(0,30).forEach(d=>{new Image().src=d.foto_url;new Image().src=fotoGrande(d)});
}
async function anular(r,pregunta){
  if(!confirm(pregunta))return;
  if(r._p){await colaOp('readwrite',s=>s.delete(r.registro_id));cola=cola.filter(x=>x.registro_id!==r.registro_id);pintarPendientes()}
  else await encolar(nuevoRegistro({actividad_id:'ANULA',actividad:r.registro_id,comentario:'Anulado'}));
  if(capa){sucio=true;cerrarCapa()}else pintar();
  subirCola();
}

// ---------- Tiempo (Open-Meteo, sin clave) ----------
const WMO=[[0,'☀️','Despejado'],[2,'🌤️','Poco nuboso'],[3,'☁️','Nublado'],[48,'🌫️','Niebla'],[57,'🌦️','Llovizna'],[67,'🌧️','Lluvia'],[77,'🌨️','Nieve'],[82,'🌧️','Chubascos'],[86,'🌨️','Nieve'],[99,'⛈️','Tormenta']];
async function cargarTiempo(){
  const t=leerJSON(LS.tiempo);
  if((t&&Date.now()-t.t<3*3600e3)||!navigator.onLine)return;
  try{
    const r=await (await fetch('https://api.open-meteo.com/v1/forecast?latitude=53.35&longitude=-6.26&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,sunrise,sunset&timezone=Europe%2FDublin&forecast_days=16')).json();
    if(r&&r.daily&&r.daily.time){guardar(LS.tiempo,JSON.stringify({t:Date.now(),d:r.daily}));if(!capa&&(ruta().s==='hoy'||ruta().s==='plan'))pintar()}
  }catch(_){}
}
function tiempoDia(iso){
  const t=leerJSON(LS.tiempo);if(!t||!t.d)return null;
  const i=t.d.time.indexOf(iso);if(i<0)return null;
  const cod=(t.d.weather_code||t.d.weathercode||[])[i],w=WMO.filter(x=>cod<=x[0])[0]||WMO[2];
  const hm=s=>String(s||'').slice(11,16);
  return{e:w[1],txt:w[2],max:Math.round(t.d.temperature_2m_max[i]),min:Math.round(t.d.temperature_2m_min[i]),
    pp:(t.d.precipitation_probability_max||[])[i],pone:hm((t.d.sunset||[])[i])};
}
function htmlTiempo(iso){
  const w=tiempoDia(iso);
  if(!w)return'<span>La previsión del tiempo aparece unos 15 días antes.</span>';
  return w.e+' <b>'+w.max+'°</b> / '+w.min+'° '+esc(w.txt)+(w.pp!=null?', lluvia '+w.pp+' %':'')+(w.pone?'. Anochece a las '+w.pone:'');
}

// ---------- Programa ----------
function programa(){return(datos&&datos.programa)||[]}
function diasDelViaje(){const v={};programa().forEach(p=>{if(p.fecha)v[p.fecha]=1});return Object.keys(v).sort()}
function progDia(f){return programa().filter(p=>p.fecha===f).sort((a,b)=>(a.hora||'99').localeCompare(b.hora||'99'))}
function lugarPorId(id){return((datos&&datos.lugares)||[]).filter(l=>l.id===String(id).trim())[0]}
function htmlAmbiente(p){const a=String(p.ambiente||'').toLowerCase();
  if(a.indexOf('ruid')>=0)return'<span class="et amb fuerte">🔊 Ruido y mucha gente</span>';
  if(a.indexOf('gente')>=0)return'<span class="et amb fuerte">👥 Mucha gente</span>';
  if(a.indexOf('tranq')>=0)return'<span class="et amb calma">🌿 Tranquilo</span>';
  return''}
function htmlArco(k,peq){return'<div class="arco'+(peq?' peq':'')+'" style="background:'+k.c+'" aria-hidden="true">'+k.e+'</div>'}
function botonesPaso(p){
  const ds=docs().filter(d=>d.actividad===p.id);
  let h=p.lugar?'<a class="btn peq" href="'+esc(buscarMapa(p.lugar))+'" target="_blank" rel="noopener">📍 Cómo llegar</a>':'';
  if(ds.length){const k=registrarLupa(ds);h+='<button class="btn peq oro" data-lupa="'+k+'|0">🎫 Entrada'+(ds.length>1?' ('+ds.length+')':'')+'</button>'}
  h+='<button class="btn peq" data-rec="'+esc(p.id)+'">📷 Foto</button>';
  return'<div class="botones">'+h+'</div>';
}
function htmlPasoGrande(p,rotulo,esAhora){
  return'<div class="paso'+(esAhora?' ahora':'')+'">'+htmlArco(tipo(p))+'<div class="crece">'+
    '<div class="cuando">'+esc(rotulo)+(p.hora?' las '+esc(p.hora):'')+'</div><div class="que">'+esc(p.actividad)+'</div>'+
    (p.estado&&!/libre/i.test(p.estado)?'<span class="et '+claseEstado(p.estado)+'">'+esc(p.estado)+'</span>':'')+htmlAmbiente(p)+
    (p.notas?'<div class="notas">'+esc(p.notas)+'</div>':'')+botonesPaso(p)+'</div></div>';
}

// ---------- Pantalla: Hoy ----------
const ABANICO='<svg class="abanico" viewBox="0 0 200 200" aria-hidden="true"><circle cx="100" cy="100" r="96"/><circle cx="100" cy="100" r="62"/><circle cx="100" cy="100" r="26"/>'+
  [0,22.5,45,67.5,90,112.5,135,157.5].map(a=>'<path d="M100 100L'+(100+96*Math.cos(a*Math.PI/90)).toFixed(1)+' '+(100+96*Math.sin(a*Math.PI/90)).toFixed(1)+'"/>').join('')+'</svg>';
function pintarHoy(){
  const dias=diasDelViaje(),hoy=hoyISO(),ini=dias[0]||'2026-12-29',fin=dias[dias.length-1]||'2027-01-03';
  let h=simulando()?'<div class="sim"><span>Vista de prueba: '+esc(fechaCorta(hoy))+', '+horaHM()+'</span><button data-accion="finsim">Salir</button></div>':'';
  if(hoy<ini){
    const n=Math.round((fechaD(ini)-fechaD(hoy))/864e5);
    h+='<section class="portada">'+ABANICO+'<div class="dia">Del '+fechaD(ini).getDate()+' de '+MESES_L[fechaD(ini).getMonth()]+' al '+fechaD(fin).getDate()+' de '+MESES_L[fechaD(fin).getMonth()]+'</div>'+
      '<h1>'+(n===1?'Mañana nos vamos':'Faltan '+n+' días')+'</h1><div class="tiempo">'+(tiempoDia(ini)?'El día de llegada: '+htmlTiempo(ini):htmlTiempo(ini))+'</div></section>';
    const pend=programa().filter(p=>porHacer(p.estado));
    h+='<h2 class="tit">Por reservar o decidir</h2>';
    h+=pend.length?'<div class="tarjeta">'+pend.map(p=>'<div class="item"><div class="fila">'+htmlArco(tipo(p),true)+'<div class="crece"><b>'+esc(p.actividad)+'</b>'+
      '<div class="meta">'+esc(fechaCorta(p.fecha))+(p.hora?', '+esc(p.hora):'')+(p.precio?' · '+esc(p.precio):'')+'</div>'+
      '<span class="et '+claseEstado(p.estado)+'">'+esc(p.estado)+'</span>'+(p.notas?'<div class="meta">'+esc(p.notas)+'</div>':'')+'</div></div></div>').join('')+'</div>'
      :'<p class="vacio">Todo reservado.</p>';
    const l=(datos.checklist||[]),ok=l.filter(c=>/^s/i.test(c.hecho)).length;
    h+='<div class="rejilla"><button class="acceso" data-ir="mas/lista">'+htmlArco({e:'✅',c:'#1F6B45'},true)+'<span><b>Antes de salir</b><small>'+ok+' de '+l.length+' hechas</small></span></button>'+
      '<button class="acceso" data-ir="mas/reservas">'+htmlArco({e:'🎫',c:'#B67F1D'},true)+'<span><b>Entradas</b><small>'+docs().length+' guardadas</small></span></button></div>'+
      '<div class="botones"><button class="btn" data-accion="sim">Ver cómo será un día del viaje</button></div>';
  }else if(hoy<=fin){
    const lista=progDia(hoy),hm=horaHM();let iA=-1;lista.forEach((p,i)=>{if((p.hora||'')<=hm)iA=i});
    const n=dias.indexOf(hoy)+1;
    h+='<section class="portada">'+ABANICO+'<div class="dia">Día '+n+' de '+dias.length+'</div><h1>'+DIAS_L[fechaD(hoy).getDay()]+' '+fechaD(hoy).getDate()+'</h1><div class="tiempo">'+htmlTiempo(hoy)+'</div></section>';
    h+='<div class="rapidas"><button data-accion="camara"><span>📷</span>Foto</button><button data-accion="gasto"><span>💶</span>Gasto</button>'+
      '<a href="https://www.google.com/maps/dir/?api=1&destination='+hotel()[0]+','+hotel()[1]+'&travelmode=walking" target="_blank" rel="noopener"><span>🏨</span>Al hotel</a>'+
      '<button data-ir="mas/ingles"><span>🗣️</span>Traducir</button></div>';
    if(!lista.length)h+='<p class="vacio">Hoy no hay nada programado.</p>';
    if(iA>=0)h+=htmlPasoGrande(lista[iA],'Ahora, desde',true);
    if(lista[iA+1])h+=htmlPasoGrande(lista[iA+1],iA<0?'Lo primero, a':'Después, a',false);
    const resto=lista.length-(iA+2);
    if(lista.length)h+='<div class="botones" style="margin-bottom:8px"><button class="btn" data-ir="plan">'+(resto>0?'Ver el día entero (quedan '+resto+' más)':'Ver el día entero')+'</button></div>';
    const ideas=(datos.comer||[]).filter(c=>c.tipo==='Idea'&&c.fecha===hoy).sort((a,b)=>ordenMomento(a.momento).localeCompare(ordenMomento(b.momento)));
    if(ideas.length)h+='<h2 class="tit">Para comer hoy</h2><div class="tarjeta">'+ideas.map(htmlIdea).join('')+'</div>';
  }else{
    const g=gastos(),tot=g.reduce((s,x)=>s+x.importe,0);
    h+='<section class="portada">'+ABANICO+'<div class="dia">Viaje terminado</div><h1>Sláinte</h1><div class="tiempo">'+recuerdos().filter(r=>r.foto_url).length+' fotos y '+euros(tot)+' apuntados.</div></section>'+
      '<div class="botones"><button class="btn" data-ir="fotos">Ver las fotos</button><button class="btn" data-ir="mas/gastos">Ver los gastos</button></div>';
  }
  $('contenido').innerHTML=h;
}

// ---------- Pantalla: Plan ----------
function pintarPlan(){
  const dias=diasDelViaje(),hoy=hoyISO();
  if(!dia||dias.indexOf(dia)<0){const g=localStorage.getItem(LS.dia);dia=dias.indexOf(hoy)>=0?hoy:(dias.indexOf(g)>=0?g:dias[0])}
  const lista=progDia(dia),hm=horaHM();let iA=-1;if(dia===hoy)lista.forEach((p,i)=>{if((p.hora||'')<=hm)iA=i});
  let h='<div class="dias" id="dias">'+dias.map(f=>{const d=fechaD(f);return'<button data-d="'+f+'" class="'+(f===dia?'act':'')+(f===hoy?' hoy':'')+'">'+DIAS[d.getDay()]+'<b>'+d.getDate()+'</b></button>'}).join('')+'</div>'+
    '<h1 class="tit">'+esc(dia?fechaLarga(dia):'')+'</h1><p class="entrada">'+htmlTiempo(dia)+'</p>';
  if(!lista.length)h+='<p class="vacio">Sin actividades este día.</p>';
  h+='<ol class="linea">'+lista.map((p,i)=>'<li class="'+(dia<hoy||(dia===hoy&&i<iA)?'pasado':'')+(dia===hoy&&i===iA?' ahora':'')+'">'+htmlArco(tipo(p))+'<div class="cuerpo">'+
    '<span class="orden">'+(i+1)+' de '+lista.length+'</span><div class="hora">'+esc(p.hora||'Sin hora')+(dia===hoy&&i===iA?' · ahora':'')+'</div><div class="que">'+esc(p.actividad)+'</div>'+
    (p.estado&&!/libre/i.test(p.estado)?'<span class="et '+claseEstado(p.estado)+'">'+esc(p.estado)+'</span>':'')+htmlAmbiente(p)+
    (p.precio?'<span class="meta">'+esc(p.precio)+'</span>':'')+(p.notas?'<div class="notas">'+esc(p.notas)+'</div>':'')+botonesPaso(p)+htmlFotosPaso(p)+'</div></li>').join('')+'</ol>';
  const ideas=(datos.comer||[]).filter(c=>c.tipo==='Idea'&&c.fecha===dia).sort((a,b)=>ordenMomento(a.momento).localeCompare(ordenMomento(b.momento)));
  if(ideas.length)h+='<h2 class="tit">Para comer ese día</h2><div class="tarjeta">'+ideas.map(htmlIdea).join('')+'</div>';
  h+='<p class="entrada" style="margin-top:14px">El plan es orientativo: lo adaptamos sobre la marcha.</p>';
  $('contenido').innerHTML=h;
  const a=document.querySelector('#dias .act');if(a&&a.scrollIntoView)a.scrollIntoView({inline:'center',block:'nearest'});
}
function htmlFotosPaso(p){
  const rs=recuerdos().filter(r=>r.actividad_id===p.id&&r.foto_url);if(!rs.length)return'';
  const k=registrarLupa(rs);
  return'<div class="tira">'+rs.slice(0,8).map((r,i)=>'<button class="foto" data-lupa="'+k+'|'+i+'"><img src="'+esc(r.foto_url)+'" alt="" loading="lazy"></button>').join('')+'</div>';
}
function htmlIdea(i){
  const ls=String(i.lugares||'').split(',').map(lugarPorId).filter(Boolean);
  return'<div class="item"><span class="mom">'+esc(i.momento||'')+'</span><b>'+esc(i.titulo||'')+'</b><div class="notas">'+esc(i.texto||'')+'</div>'+
    (ls.length?'<div class="enlaces">'+ls.map(l=>'<button class="btn peq" data-vermapa="'+esc(l.id)+'">'+cat(l.categoria).e+' '+esc(l.nombre)+'</button>').join('')+'</div>':'')+'</div>';
}
function htmlLugar(l,conDist){
  const k=cat(l.categoria),c=coords(l);
  const d=(conDist&&miPos&&c)?'<span class="dist">'+textoDist(distancia(miPos,c))+'</span>':'';
  return'<div class="tarjeta lugar">'+htmlArco(k,true)+'<div class="crece"><div class="fila"><b class="crece">'+esc(l.nombre)+'</b>'+d+'</div>'+
    '<div class="meta">'+esc([l.tipo,l.zona,l.precio].filter(Boolean).join(' · '))+'</div>'+(l.horario?'<div class="meta">🕒 '+esc(l.horario)+'</div>':'')+
    (l.descripcion?'<div class="notas">'+esc(l.descripcion)+'</div>':'')+
    '<div class="botones">'+(c?'<button class="btn peq" data-vermapa="'+esc(l.id)+'">🗺️ En el mapa</button>':'')+
    '<a class="btn peq" href="'+esc(comoLlegar(l))+'" target="_blank" rel="noopener">📍 Cómo llegar</a>'+
    enlacesWeb(l)+'</div></div></div>';
}

// ---------- Pantalla: Mapa ----------
let mapaL=null, capaMarcas=null, marcaYo=null, marcasPorId={}, capaPlano=null, capaAerea=null;
let aerea = localStorage.getItem(LS.capa)==='aerea';
function ponerCapa(a){
  aerea=a;guardar(LS.capa,a?'aerea':'plano');
  if(!mapaL)return;
  (a?capaPlano:capaAerea).remove();(a?capaAerea:capaPlano).addTo(mapaL);
  const b=$('btnCapa');if(b)b.textContent=a?'🗺️ Ver plano':'🛰️ Vista aérea';
}
function htmlDist(p){
  if(p.categoria==='Recuerdo'||p.categoria==='Hotel')return'';
  const c=p._c,H=hotel();let h='';
  if(p.categoria==='Excursión')return'<div class="dd">🏨 Hotel: a '+Math.round(distancia(H,c)/1000)+' km (en bus o coche)</div>';
  h+='<div class="dd">🏨 Hotel: <b>'+aPie(H,c)+'</b></div>';
  if(miPos){const edad=Math.round((Date.now()-miPosT)/60000);
    h+='<div class="dd">📍 Tú: <b>'+aPie(miPos,c)+'</b>'+(edad>=2?' <small>(posición de hace '+edad+' min)</small>':'')+'</div>'}
  else h+='<div class="dd"><button class="btn peq" data-calc="1">📍 Calcular desde mi posición</button></div>';
  return h;
}
function puntosMapa(){
  const ls=((datos&&datos.lugares)||[]).filter(l=>coords(l)).map(l=>Object.assign({},l,{_c:coords(l)}));
  const rec=recuerdos().filter(r=>coords(r)).map((r,i)=>({id:'R'+i,nombre:r.comentario||'Recuerdo',categoria:'Recuerdo',
    tipo:(r.autor||'')+(r.fecha_hora?' · '+r.fecha_hora:''),foto:r.foto_url,_c:coords(r)}));
  return ls.concat(rec);
}
function enlacesWeb(p){
  const a=(u,t)=>'<a class="btn peq" href="'+esc(u)+'" target="_blank" rel="noopener">'+t+'</a>';
  const q=encodeURIComponent, donde=p.categoria==='Excursión'?' Irlanda':' Dublín';
  let h=p.web?a('https://'+p.web.replace(/^https?:\/\//,''),'🌐 Web oficial'):'';
  if(['Restaurante','Pub','Café','Comida rápida'].includes(p.categoria))
    h+=a('https://www.google.com/maps/search/?api=1&query='+q(p.nombre+', '+(p.direccion||'Dublin')),'🍽️ Carta y reservas');
  else{
    h+=a('https://www.google.com/search?hl=es&q='+q(p.nombre+donde),'🔎 Información');
    if(p.categoria==='Visita'||p.categoria==='Excursión')h+=a('https://es.wikipedia.org/w/index.php?search='+q(p.nombre),'📖 Wikipedia');
  }
  return h;
}
function pintarMapa(){
  const grupos=['Todos','Hotel','Visitas','Comer','Pubs','Luas','Transporte','Excursión','Recuerdos'];
  $('contenido').innerHTML='<div class="filtros" id="filtrosMapa">'+grupos.map(g=>'<button data-f="'+g+'" class="'+((g===filtroMapa||(filtroMapa!=='Todos'&&tieneFiltro(g)))?'act':'')+'">'+g+'</button>').join('')+'</div>'+
    '<div id="mapa"></div><div class="botones"><button class="btn" id="btnYo">📍 Mi posición</button><button class="btn" id="btnCapa"></button><button class="btn" data-ir="mas/ajustes">⬇️ Mapa sin conexión</button></div>'+
    '<p class="entrada" style="margin-top:10px">Las distancias a pie son estimadas.</p><div id="listaMapa"></div>';
  if(typeof L==='undefined'){$('mapa').innerHTML='<p class="vacio">No se pudo cargar el mapa.</p>';return}
  if(mapaL){mapaL.remove();mapaL=null}
  mapaL=L.map('mapa',{zoomControl:true}).setView(hotel(),14);
  const verNombres=()=>mapaL.getContainer().classList.toggle('con-nombres',mapaL.getZoom()>=ZOOM_NOMBRES);
  mapaL.on('zoomend',verNombres);
  capaPlano=L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:19,crossOrigin:true,
    attribution:'© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'});
  capaAerea=L.layerGroup([
    L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',{maxZoom:19,maxNativeZoom:18,crossOrigin:true,
      attribution:'Imágenes © Esri, Maxar, Earthstar Geographics'}),
    L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}',{maxZoom:19,maxNativeZoom:18,crossOrigin:true})]);
  let fallos=0;
  capaAerea.getLayers()[0].on('tileerror',()=>{if(++fallos===6&&aerea&&navigator.onLine){ponerCapa(false);aviso('No se pudo cargar la vista aérea. Se vuelve al plano.')}});
  ponerCapa(aerea);
  $('btnCapa').onclick=()=>ponerCapa(!aerea);
  capaMarcas=L.layerGroup().addTo(mapaL);
  montarLuas();
  ponerMarcas(true);
  verNombres();
  marcaYo=null;
  if(miPos)ponerYo();
  seguirPosicion();
  mapaL.on('popupopen',e=>{const el=e.popup.getElement(),b=el&&el.querySelector('[data-calc]');
    if(b)b.onclick=()=>{b.disabled=true;b.textContent='Buscando…';pedirPosicion(()=>{ponerYo();e.popup.update();pintarListaMapa()},()=>{b.disabled=false;b.textContent='📍 Calcular desde mi posición'})}});
  $('filtrosMapa').onclick=e=>{const b=e.target.closest('button');if(!b)return;alternarFiltro(b.dataset.f);
    [].forEach.call(document.querySelectorAll('#filtrosMapa button'),x=>x.classList.toggle('act',x.dataset.f===filtroMapa||(filtroMapa!=='Todos'&&tieneFiltro(x.dataset.f))));ponerMarcas(true)};
  $('btnYo').onclick=()=>!enViaje()?aviso('Tu ubicación saldrá en el mapa a partir del martes 29'):pedirPosicion(()=>{ponerYo();mapaL.setView(miPos,15);pintarListaMapa()});
  const este=mapaL;setTimeout(()=>{if(mapaL===este)este.invalidateSize()},200);
}
// ---------- Luas Línea Roja: vía © OpenStreetMap; paradas de TII (data.tii.ie), 27/12/2026 ----------
const LUAS_VIA=[[[53.2847,-6.43773],[53.28455,-6.43633],[53.28457,-6.43342],[53.28446,-6.43302],[53.28409,-6.43237],[53.28401,-6.43024],[53.28416,-6.42868],[53.28422,-6.42531],[53.28439,-6.42314],[53.28458,-6.42276],[53.28642,-6.42085],[53.28831,-6.4183],[53.28861,-6.41765],[53.29444,-6.39147],[53.29633,-6.38366],[53.29641,-6.3829]],[[53.29641,-6.3829],[53.29743,-6.37825],[53.29772,-6.3775],[53.2985,-6.3762]],[[53.2985,-6.3762],[53.2988,-6.37571]],[[53.2988,-6.37571],[53.29914,-6.37515]],[[53.29914,-6.37515],[53.29946,-6.37463]],[[53.29946,-6.37463],[53.30019,-6.37354],[53.30063,-6.37322],[53.30195,-6.37036],[53.30277,-6.36821],[53.30419,-6.36389],[53.30523,-6.36146]],[[53.30523,-6.36146],[53.30604,-6.35969],[53.30637,-6.35917],[53.30698,-6.35882],[53.30758,-6.35898],[53.30919,-6.36071],[53.31209,-6.36304],[53.31332,-6.36469],[53.3154,-6.36694],[53.31595,-6.36903],[53.31618,-6.36954],[53.31744,-6.37012]],[[53.31744,-6.37012],[53.31773,-6.37012]],[[53.31773,-6.37012],[53.31782,-6.37006]],[[53.31782,-6.37006],[53.31804,-6.3699]],[[53.31804,-6.3699],[53.31845,-6.36951],[53.31871,-6.36889]],[[53.31871,-6.36889],[53.31888,-6.36823]],[[53.31888,-6.36823],[53.319,-6.36712],[53.31902,-6.36585],[53.3192,-6.36495],[53.32571,-6.34683],[53.32699,-6.34233],[53.3285,-6.33606],[53.32887,-6.33487],[53.33013,-6.33208],[53.33067,-6.33131],[53.33165,-6.33021],[53.33356,-6.32891],[53.33396,-6.32858],[53.33415,-6.32823],[53.33456,-6.32541],[53.33678,-6.3063]],[[53.33678,-6.3063],[53.33692,-6.30574]],[[53.33692,-6.30574],[53.33715,-6.30443],[53.33852,-6.29201]],[[53.33852,-6.29201],[53.33864,-6.29143],[53.33892,-6.29096],[53.33931,-6.29074],[53.33968,-6.29081]],[[53.33968,-6.29081],[53.34136,-6.29189]],[[53.34136,-6.29189],[53.34155,-6.29216],[53.34149,-6.29285],[53.34158,-6.29314],[53.34238,-6.29358],[53.34254,-6.29339],[53.343,-6.29132]],[[53.343,-6.29132],[53.34319,-6.29103],[53.34364,-6.29125]],[[53.34364,-6.29125],[53.34596,-6.29164]],[[53.34596,-6.29164],[53.34627,-6.29173]],[[53.34627,-6.29173],[53.34716,-6.29182]],[[53.34716,-6.29182],[53.34728,-6.29183]],[[53.34728,-6.29183],[53.34765,-6.29189]],[[53.34765,-6.29189],[53.34778,-6.29189]],[[53.34778,-6.29189],[53.34796,-6.29149],[53.34799,-6.28993],[53.34784,-6.28534],[53.34719,-6.28006],[53.34716,-6.27883]],[[53.34716,-6.27883],[53.34711,-6.27532],[53.34681,-6.27252],[53.3474,-6.26749],[53.34797,-6.26365],[53.34845,-6.25921]],[[53.34845,-6.25921],[53.34905,-6.25546],[53.34947,-6.25387],[53.34956,-6.25303]],[[53.34956,-6.25303],[53.34967,-6.25272],[53.35015,-6.25238]],[[53.35015,-6.25238],[53.35024,-6.25196],[53.35002,-6.25106]],[[53.35002,-6.25106],[53.35002,-6.25104]],[[53.35002,-6.25104],[53.34994,-6.25]],[[53.34994,-6.25],[53.3497,-6.24943],[53.34963,-6.24901]],[[53.34963,-6.24901],[53.34961,-6.24869]],[[53.34961,-6.24869],[53.34958,-6.24813]],[[53.34958,-6.24813],[53.34907,-6.24063]],[[53.34907,-6.24063],[53.34902,-6.23999]],[[53.34902,-6.23999],[53.34886,-6.23777]],[[53.34886,-6.23777],[53.34845,-6.23087]],[[53.34845,-6.23087],[53.34839,-6.23011]],[[53.34839,-6.23011],[53.34831,-6.22879]],[[53.28748,-6.37463],[53.28726,-6.37591]],[[53.28726,-6.37591],[53.28728,-6.37621]],[[53.28728,-6.37621],[53.28734,-6.37651]],[[53.28734,-6.37651],[53.2874,-6.37673]],[[53.2874,-6.37673],[53.28748,-6.37693]],[[53.28748,-6.37693],[53.28758,-6.37714]],[[53.28758,-6.37714],[53.28896,-6.37839],[53.29013,-6.37977],[53.29406,-6.38508],[53.29469,-6.38516],[53.29579,-6.38457],[53.29618,-6.38394],[53.29641,-6.3829]],[[53.35002,-6.25104],[53.35006,-6.25057],[53.35064,-6.25014]],[[53.35064,-6.25014],[53.35091,-6.24996]]];
const LUAS_PARADAS=[["The Point",53.34835,-6.22926,"f"],["Spencer Dock",53.34882,-6.23715,"h"],["Mayor Square - NCI",53.34925,-6.24339,""],["George's Dock",53.34953,-6.24758,""],["Connolly",53.35092,-6.24994,"t"],["Busáras",53.35008,-6.25145,"t"],["Abbey Street",53.34859,-6.25817,"t"],["Jervis",53.34769,-6.26533,""],["Four Courts",53.34686,-6.27344,""],["Smithfield",53.34713,-6.27773,""],["Museum",53.34787,-6.28671,""],["Heuston",53.34665,-6.29181,"t"],["James's",53.34194,-6.29336,"g"],["Fatima",53.33844,-6.29255,""],["Rialto",53.33791,-6.29724,""],["Suir Road",53.33662,-6.30721,""],["Goldenbridge",53.33589,-6.31357,""],["Drimnagh",53.33536,-6.31816,""],["Blackhorse",53.33426,-6.32739,""],["Bluebell",53.3293,-6.33379,""],["Kylemore",53.32666,-6.34344,""],["Red Cow",53.31683,-6.36987,""],["Kingswood",53.30369,-6.36525,""],["Belgard",53.29929,-6.37489,""],["Cookstown",53.29351,-6.3844,""],["Hospital",53.28937,-6.37885,""],["Tallaght",53.28749,-6.37459,"f"],["Fettercairn",53.29352,-6.39555,""],["Cheeverstown",53.29098,-6.40685,""],["Citywest Campus",53.28783,-6.41891,""],["Fortunestown",53.28425,-6.4246,""],["Saggart",53.28468,-6.43776,"f"]];
const LUAS_TIPO={h:{i:'🏨',t:'La parada del hotel'},g:{i:'🍺',t:'Guinness Storehouse'},t:{i:'⇄',t:'Enlace con tren, bus o Línea Verde'},f:{i:'🏁',t:'Final de línea'},'':{i:'',t:'Parada'}};
let capaLuas=null, marcasLuas=[];
function montarLuas(){
  capaLuas=L.layerGroup().addTo(mapaL);
  const c=mapaL.getContainer();
  mapaL.on('zoomend',verNombresLuas);
  // El + y − se ocultan mientras hay una ventana abierta, para que no la tapen
  mapaL.on('popupopen',function(){c.classList.add('con-popup')});
  mapaL.on('popupclose',function(){c.classList.remove('con-popup')});
}
function verNombresLuas(){mapaL.getContainer().classList.toggle('luas-nombres',mapaL.getZoom()>=(filtroMapa!=='Todos'&&tieneFiltro('Luas')?14:ZOOM_NOMBRES))}
function ponerLuas(encuadrar){
  capaLuas.clearLayers();marcasLuas=[];
  const c=mapaL.getContainer(), solo=filtroMapa==='Luas';
  c.classList.toggle('solo-luas',solo);
  verNombresLuas();
  if(!tieneFiltro('Luas')&&!tieneFiltro('Transporte'))return;
  L.polyline(LUAS_VIA,{color:'#fff',weight:8,opacity:.9,interactive:false}).addTo(capaLuas);
  L.polyline(LUAS_VIA,{color:'#D7141A',weight:5,interactive:false}).addTo(capaLuas);
  LUAS_PARADAS.forEach(function(p,i){
    // En «Todos» van como circulitos pequeños, por encima de los sitios para que se vean
    const t=filtroMapa==='Todos'?'':p[3], n=t?24:14, pos=[p[1],p[2]];
    const m=L.marker(pos,{zIndexOffset:t?1100:1000,icon:L.divIcon({className:'',html:'<div class="luas-p luas-'+(t||'n')+'">'+LUAS_TIPO[t].i+'</div>',iconSize:[n,n],iconAnchor:[n/2,n/2],popupAnchor:[0,-n/2]})});
    m.bindPopup(function(){return '<div class="pop"><div class="pop-tit">🚋 '+esc(p[0])+'</div><div class="meta">Luas Línea Roja · '+LUAS_TIPO[p[3]].t+'</div>'+
      htmlDist({categoria:'Transporte',_c:pos})+'<div class="botones"><a class="btn peq" href="'+esc(comoLlegar({nombre:p[0]+' Luas stop',lat:p[1],lon:p[2],_c:pos}))+'" target="_blank" rel="noopener">📍 Cómo llegar</a></div></div>'});
    const arriba=i%2===0;
    m.bindTooltip(esc(p[0]),{permanent:true,direction:arriba?'top':'bottom',offset:[0,arriba?-n/2:n/2],className:'nombre-luas'+(t==='h'||t==='g'?' fija':'')});
    m.addTo(capaLuas);marcasLuas.push(m);
  });
  if(solo&&encuadrar)mapaL.setView([53.3484,-6.2440],14,{animate:false});
  verNombresLuas();
}
function listaLuas(){
  const el=$('listaMapa');
  el.innerHTML='<h2 class="tit">Luas · Línea Roja</h2><p class="luas-leyenda">🏨 parada del hotel · 🍺 Guinness · ⇄ enlace · 🏁 final. En Belgard se divide: Tallaght o Saggart. Toca una parada para verla en el mapa.</p><ol class="luas-lista">'+
    LUAS_PARADAS.map(function(p,i){return '<li><button type="button" data-luas="'+i+'"><span class="luas-p luas-'+(p[3]||'n')+'">'+LUAS_TIPO[p[3]].i+'</span>'+esc(p[0])+(p[0]==='Cookstown'?' <small>(ramal Tallaght)</small>':p[0]==='Fettercairn'?' <small>(ramal Saggart)</small>':'')+'</button></li>'}).join('')+'</ol>';
  el.querySelector('ol').onclick=function(e){const b=e.target.closest('[data-luas]');if(!b)return;const m=marcasLuas[+b.dataset.luas];
    mapaL.setView(m.getLatLng(),15,{animate:false});m.openPopup();$('mapa').scrollIntoView({block:'center'})};
}
// Filtros del mapa: se pueden combinar. filtroMapa = 'Todos' o 'Hotel|Visitas|…'
function tieneFiltro(g){return filtroMapa==='Todos'||filtroMapa.split('|').indexOf(g)>=0}
function alternarFiltro(f){
  if(f==='Todos'){filtroMapa='Todos';return}
  const s=filtroMapa==='Todos'?[]:filtroMapa.split('|'), i=s.indexOf(f);
  if(i<0)s.push(f);else s.splice(i,1);
  filtroMapa=s.join('|')||'Todos';
}
function nombreFiltro(){return filtroMapa==='Todos'?'Todos los sitios':filtroMapa.split('|').join(' + ')}
const ZOOM_NOMBRES=16;
function ponerMarcas(encuadrar){
  capaMarcas.clearLayers();marcasPorId={};
  const H=hotel(),pts=puntosMapa().filter(p=>tieneFiltro(cat(p.categoria).g)||(filtroMapa==='Luas'&&p.categoria==='Hotel'));
  pts.forEach(p=>{
    const k=cat(p.categoria);
    const m=L.marker(p._c,{icon:L.divIcon({className:'',html:'<div class="marca" style="background:'+k.c+'">'+k.e+'</div>',iconSize:[30,34],iconAnchor:[15,17],popupAnchor:[0,-16]})});
    const enlace=p.categoria==='Recuerdo'?'':'<div class="botones"><a class="btn peq" href="'+esc(comoLlegar(p))+'" target="_blank" rel="noopener">📍 Cómo llegar (Google Maps)</a>'+enlacesWeb(p)+'</div>';
    m.bindPopup(()=>'<div class="pop"><div class="pop-tit">'+esc(p.nombre)+'</div><div class="meta">'+esc([p.tipo,p.precio].filter(Boolean).join(' · '))+'</div>'+
      (p.horario?'<div class="meta">🕒 '+esc(p.horario)+'</div>':'')+(p.descripcion?'<div>'+esc(p.descripcion)+'</div>':'')+
      htmlDist(p)+(p.foto?'<img src="'+esc(p.foto)+'" alt="">':'')+enlace+'</div>');
    if(p.categoria!=='Recuerdo')m.bindTooltip(esc(p.nombre),{permanent:true,direction:'bottom',offset:[0,14],className:'nombre-sitio'});
    m.addTo(capaMarcas);marcasPorId[p.id]=m;
  });
  const amplio=filtroMapa!=='Todos'&&(tieneFiltro('Excursión')||tieneFiltro('Transporte'));
  let enc=amplio?pts:pts.filter(p=>p.categoria==='Recuerdo'||distancia(H,p._c)<=6000);
  if(!enc.length)enc=pts;
  if(encuadrar&&enc.length)mapaL.fitBounds(L.latLngBounds(enc.map(p=>p._c)).pad(.15),{maxZoom:15,animate:false});
  ponerLuas(encuadrar);
  pintarListaMapa();
}
function pintarListaMapa(){
  if(!$('listaMapa'))return;
  if(filtroMapa==='Luas'){listaLuas();return}
  if(filtroMapa==='Recuerdos'){$('listaMapa').innerHTML='';return}
  let ls=((datos&&datos.lugares)||[]).filter(l=>tieneFiltro(cat(l.categoria).g));
  if(miPos)ls=ls.slice().sort((a,b)=>(coords(a)?distancia(miPos,coords(a)):9e9)-(coords(b)?distancia(miPos,coords(b)):9e9));
  $('listaMapa').innerHTML='<h2 class="tit">'+esc(nombreFiltro())+' ('+ls.length+')</h2>'+ls.map(l=>htmlLugar(l,true)).join('');
}
// Mi ubicación en el mapa: solo desde el día del viaje, y se actualiza sola mientras el mapa está abierto
const DIA_VIAJE='2026-12-29';
function enViaje(){return hoyISO()>=DIA_VIAJE}
let seguimiento=null;
function seguirPosicion(){
  if(seguimiento!==null||!enViaje()||!navigator.geolocation)return;
  seguimiento=navigator.geolocation.watchPosition(p=>{
    const primera=!marcaYo;miPos=[p.coords.latitude,p.coords.longitude];miPosT=Date.now();
    ponerYo();if(primera)pintarListaMapa();
  },e=>{if(e.code===1){dejarSeguir();aviso('Sin permiso de ubicación: actívalo en los ajustes del navegador')}},
  {enableHighAccuracy:true,maximumAge:15000});
}
function dejarSeguir(){if(seguimiento===null)return;navigator.geolocation.clearWatch(seguimiento);seguimiento=null}
function ponerYo(){
  if(!mapaL||!miPos||!enViaje())return;
  if(marcaYo&&mapaL.hasLayer(marcaYo)){marcaYo.setLatLng(miPos);return}
  marcaYo=L.marker(miPos,{icon:L.divIcon({className:'',html:'<div class="yo"></div>',iconSize:[22,22],iconAnchor:[11,11]})}).addTo(mapaL).bindPopup('Estás aquí');
}
function pedirPosicion(hecho,fallo){
  if(!navigator.geolocation){aviso('Este dispositivo no permite pedir la ubicación');if(fallo)fallo();return}
  navigator.geolocation.getCurrentPosition(p=>{miPos=[p.coords.latitude,p.coords.longitude];miPosT=Date.now();if(hecho)hecho()},
    e=>{if(fallo)fallo();aviso(e.code===1?'Sin permiso de ubicación: actívalo en los ajustes del navegador':'No se pudo obtener la posición')},
    {enableHighAccuracy:true,timeout:20000,maximumAge:60000});
}
function verEnMapa(id){
  const abrir=()=>{const l=lugarPorId(id),c=l&&coords(l);if(c&&mapaL){window.scrollTo(0,0);mapaL.setView(c,17);setTimeout(()=>{if(marcasPorId[id])marcasPorId[id].openPopup()},250)}};
  if(ruta().s==='mapa'&&mapaL){abrir();return}
  filtroMapa='Todos';
  if(capa){capa=null;$('velo').classList.remove('ver')}
  location.hash='mapa';setTimeout(abrir,350);
}
/** Descarga el plano del centro (zoom 12–16, unas 300 teselas) a la caché del service worker. */
function teselasCentro(){
  const B={s:53.326,n:53.362,o:-6.305,e:-6.225},out=[];
  for(let z=12;z<=16;z++){const n=Math.pow(2,z);
    const x=lon=>Math.floor((lon+180)/360*n),y=lat=>{const r=lat*Math.PI/180;return Math.floor((1-Math.log(Math.tan(r)+1/Math.cos(r))/Math.PI)/2*n)};
    for(let i=x(B.o);i<=x(B.e);i++)for(let j=y(B.n);j<=y(B.s);j++)out.push('https://tile.openstreetmap.org/'+z+'/'+i+'/'+j+'.png')}
  return out;
}
let bajando=false;
async function descargarMapa(){
  if(bajando)return;
  const est=$('mapaEstado'),barra=$('mapaBarra');
  if(!navigator.onLine){est.textContent='Hace falta conexión (mejor con wifi).';return}
  if(!('serviceWorker' in navigator)||!navigator.serviceWorker.controller){est.textContent='Cierra la app, vuelve a abrirla y repite: aún no puede guardar el mapa.';return}
  bajando=true;const urls=teselasCentro();let hechas=0,fallos=0,i=0;
  const obrero=async()=>{while(i<urls.length){const u=urls[i++];try{const r=await fetch(u);if(!r.ok)fallos++}catch(_){fallos++}
    hechas++;if(barra)barra.style.width=Math.round(hechas/urls.length*100)+'%';if(est)est.textContent='Guardando '+hechas+' de '+urls.length+'…'}};
  await Promise.all([obrero(),obrero(),obrero()]);
  bajando=false;
  if(!fallos)guardar('vd_mapa_ok',hoyISO());
  if(est)est.textContent=fallos?'Terminado con '+fallos+' fallos. Repite para completar.':'Plano del centro guardado. Ya se ve sin conexión.';
}

// ---------- Pantalla: Fotos ----------
function registrarLupa(lista){const k='l'+(++lupaN);lupas[k]=lista;return k}
function pintarFotos(){
  const rs=recuerdos();
  let h='<h1 class="tit">Fotos del viaje</h1><div class="botones" style="margin-bottom:12px"><button class="btn prim" data-accion="galeria">🖼️ Subir de la galería</button><button class="btn" data-accion="camara">📷 Hacer foto</button></div>';
  if(!rs.length){$('contenido').innerHTML=h+'<p class="vacio">Todavía no hay fotos. Sube varias a la vez desde la galería: cada una guarda su sitio y su día.</p>';return}
  const grupos={};rs.forEach(r=>{const f=r._p?(normFecha(r.fecha_viaje)||hoyISO()):(normFecha(r.fecha_viaje)||normFecha(r.fecha_hora)||'');(grupos[f]=grupos[f]||[]).push(r)});
  Object.keys(grupos).sort().reverse().forEach(f=>{
    const con=grupos[f].filter(r=>r.foto_url),sin=grupos[f].filter(r=>!r.foto_url),k=registrarLupa(con);
    h+='<h2 class="tit">'+(f?esc(fechaLarga(f)):'Sin fecha')+'</h2>';
    if(con.length)h+='<div class="galeria">'+con.map((r,i)=>'<button class="foto" data-lupa="'+k+'|'+i+'"><img src="'+esc(r.foto_url)+'" alt="'+esc(r.comentario||'Foto de '+(r.autor||''))+'" loading="lazy">'+
      (coords(r)?'<span class="sello">📍</span>':'')+(r._p?'<span class="sello d">sin subir</span>':'')+'</button>').join('')+'</div>';
    h+=sin.map(r=>'<div class="nota-rec">'+esc(r.comentario||'')+'<div class="meta">'+esc(r.autor||'')+(r._p?' <span class="pend">sin subir</span>':'')+'</div></div>').join('');
  });
  $('contenido').innerHTML=h;
}
let lupaK=null,lupaI=0;
function abrirLupa(k,i){
  const l=lupas[k];if(!l||!l[i])return;lupaK=k;lupaI=i;const r=l[i],c=coords(r),act=r.actividad_id&&!esDoc(r)&&!esGasto(r)?(programa().filter(p=>p.id===r.actividad_id)[0]||{}).actividad:'';
  $('lupa').innerHTML='<button class="cerrar" data-accion="cerrar" aria-label="Cerrar">✕</button><div class="im"><img src="'+esc(fotoGrande(r))+'" alt=""></div>'+
    '<div class="pie">'+(r.comentario?'<div>'+esc(r.comentario)+'</div>':'')+'<div class="meta">'+esc([r.autor,r._p?'sin subir':r.fecha_hora,act].filter(Boolean).join(' · '))+(l.length>1?' · '+(i+1)+' de '+l.length:'')+'</div>'+
    '<div class="botones">'+(l.length>1?'<button class="btn peq" data-accion="lupaAnt">‹ Anterior</button><button class="btn peq" data-accion="lupaSig">Siguiente ›</button>':'')+
    (c?'<a class="btn peq" href="https://www.google.com/maps?q='+c[0]+','+c[1]+'" target="_blank" rel="noopener">📍 Dónde</a>':'')+
    (!r._p?'<button class="btn peq" data-accion="compartir">Compartir</button>':'')+'<button class="btn peq" data-accion="ocultar">Quitar</button></div></div>';
  $('lupa').classList.add('ver');abrirCapa('lupa');
}
function moverLupa(d){const l=lupas[lupaK];if(l&&l.length>1)abrirLupa(lupaK,(lupaI+d+l.length)%l.length)}
function compartir(r){
  const url=r.foto_id?'https://drive.google.com/file/d/'+r.foto_id+'/view':r.foto_url;
  if(navigator.share)navigator.share({title:'Dublín 2026',text:r.comentario||'Foto del viaje',url:url}).catch(()=>{});
  else if(navigator.clipboard)navigator.clipboard.writeText(url).then(()=>aviso('Enlace copiado'));
  else window.open(url,'_blank');
}

// ---------- Fotos nuevas: lectura, reducción y EXIF ----------
function reducir(file,max,calidad){
  max=max||1600;calidad=calidad||.8;
  return new Promise((ok,ko)=>{
    const url=URL.createObjectURL(file);const img=new Image();
    img.onload=()=>{const k=Math.min(1,max/Math.max(img.width,img.height));
      const c=document.createElement('canvas');c.width=Math.round(img.width*k);c.height=Math.round(img.height*k);
      c.getContext('2d').drawImage(img,0,0,c.width,c.height);URL.revokeObjectURL(url);
      const grande=c.toDataURL('image/jpeg',calidad);
      const k2=Math.min(1,240/Math.max(c.width,c.height));const m=document.createElement('canvas');
      m.width=Math.round(c.width*k2);m.height=Math.round(c.height*k2);m.getContext('2d').drawImage(c,0,0,m.width,m.height);
      ok({grande:grande,mini:m.toDataURL('image/jpeg',.7)})};
    img.onerror=()=>{URL.revokeObjectURL(url);ko(new Error('No se pudo leer la foto'))};
    img.src=url;
  });
}
function leerBuffer(blob){return blob.arrayBuffer?blob.arrayBuffer():new Promise((ok,ko)=>{const fr=new FileReader();fr.onload=()=>ok(fr.result);fr.onerror=()=>ko(fr.error);fr.readAsArrayBuffer(blob)})}
/** Ubicación y fecha guardadas en la foto (hay que leerlas antes de reducirla). */
async function leerExif(file){
  try{
    const v=new DataView(await leerBuffer(file.slice(0,512*1024)));
    if(v.byteLength<4||v.getUint16(0)!==0xFFD8)return{};
    let o=2;
    while(o+4<=v.byteLength){
      const m=v.getUint16(o);if((m&0xFF00)!==0xFF00||m===0xFFDA)break;
      const len=v.getUint16(o+2);
      if(m===0xFFE1&&o+10<=v.byteLength&&v.getUint32(o+4)===0x45786966)return exifTIFF(v,o+10);
      o+=2+len;
    }
  }catch(_){}
  return{};
}
function exifTIFF(v,t){
  const le=v.getUint16(t)===0x4949,u16=p=>v.getUint16(p,le),u32=p=>v.getUint32(p,le);
  const txt=(e)=>{const n=u32(e+4),p=n>4?t+u32(e+8):e+8;let s='';for(let i=0;i<n-1&&p+i<v.byteLength;i++)s+=String.fromCharCode(v.getUint8(p+i));return s};
  const ifd0=t+u32(t+4);let gps=0,sub=0,fecha='';
  for(let i=0,n=u16(ifd0);i<n;i++){const e=ifd0+2+i*12,tag=u16(e);if(tag===0x8825)gps=t+u32(e+8);else if(tag===0x8769)sub=t+u32(e+8);else if(tag===0x0132)fecha=txt(e)}
  if(sub&&sub+2<v.byteLength)for(let i=0,n=u16(sub);i<n;i++){const e=sub+2+i*12;if(e+12>v.byteLength)break;if(u16(e)===0x9003)fecha=txt(e)}
  const out={};const mf=fecha.match(/^(\d{4}):(\d{2}):(\d{2})/);if(mf&&mf[1]>'2000')out.fecha=mf[1]+'-'+mf[2]+'-'+mf[3];
  if(!gps)return out;
  const g={};
  for(let i=0,n=u16(gps);i<n;i++){
    const e=gps+2+i*12,tag=u16(e),tp=u16(e+2),cuenta=u32(e+4);
    if(tp===2)g[tag]=String.fromCharCode(v.getUint8(e+8));
    else if(tp===5&&cuenta===3){const p=t+u32(e+8);g[tag]=[0,1,2].map(k=>{const d=u32(p+k*8+4);return d?u32(p+k*8)/d:0})}
  }
  if(!g[2]||!g[4])return out;
  const dms=a=>a[0]+a[1]/60+a[2]/3600;
  const lat=dms(g[2])*(g[1]==='S'?-1:1),lon=dms(g[4])*(g[3]==='W'?-1:1);
  if(isFinite(lat)&&isFinite(lon)&&!(lat===0&&lon===0)&&Math.abs(lat)<=90&&Math.abs(lon)<=180)out.gps={lat:lat,lon:lon};
  return out;
}
function esImagen(f){return /^image\//.test(f.type||'')||/\.(jpe?g|png|webp|heic|heif)$/i.test(f.name||'')}

// ---------- Hojas: menú, foto, gasto y documento ----------
let form={}, destino='foto';
function hojaMenu(){
  abrirHoja('<h2>Añadir</h2><div class="menu">'+
    '<button data-accion="galeria">'+htmlArco({e:'🖼️',c:'#1F4E8C'},true)+'<span><b>Fotos de la galería</b><small>Varias a la vez, con su sitio y su día</small></span></button>'+
    '<button data-accion="camara">'+htmlArco({e:'📷',c:'#1F6B45'},true)+'<span><b>Hacer una foto</b><small>Guarda dónde estás</small></span></button>'+
    '<button data-accion="gasto">'+htmlArco({e:'💶',c:'#C98B12'},true)+'<span><b>Gasto</b><small>Con foto del tique si quieres</small></span></button>'+
    '<button data-accion="doc">'+htmlArco({e:'🎫',c:'#B67F1D'},true)+'<span><b>Entrada o reserva</b><small>Foto o captura para verla sin conexión</small></span></button>'+
    '<button data-accion="nota">'+htmlArco({e:'✏️',c:'#5B3E8C'},true)+'<span><b>Nota</b><small>Un comentario sin foto</small></span></button></div>');
}
function opcionesActividad(sel){
  const prog=programa().slice().sort((a,b)=>(a.fecha+(a.hora||'99')).localeCompare(b.fecha+(b.hora||'99')));
  let h='<option value="">Ninguna en concreto</option>',f='';
  prog.forEach(p=>{if(p.fecha!==f){if(f)h+='</optgroup>';f=p.fecha;h+='<optgroup label="'+esc(fechaLarga(f))+'">'}
    h+='<option value="'+esc(p.id)+'"'+(p.id===sel?' selected':'')+'>'+esc((p.hora?p.hora+' · ':'')+p.actividad)+'</option>'});
  return h+(f?'</optgroup>':'');
}
function nuevaFoto(idAct,conTexto){form={tipo:'foto',fotos:[],act:idAct||'',texto:'',ubi:'',lugar:'',actual:null,nota:!!conTexto,err:''};destino='foto'}
function hojaFoto(){
  const f=form,n=f.fotos.length,con=f.fotos.filter(x=>x.gps).length,sin=n-con;
  let h='<h2>'+(f.nota&&!n?'Nota':n>1?n+' fotos':'Foto')+'</h2>';
  if(n)h+='<div class="tira">'+f.fotos.map((x,i)=>'<div class="foto"><img src="'+x.mini+'" alt="">'+(x.gps?'<span class="sello">📍</span>':'')+'<button class="quitar" data-quitar="'+i+'" aria-label="Quitar">✕</button></div>').join('')+'</div>';
  if(!f.nota||n)h+='<div class="botones"><button class="btn peq" data-accion="masGaleria">🖼️ Galería</button><button class="btn peq" data-accion="masArchivos">📁 Archivos</button><button class="btn peq" data-accion="masCamara">📷 Cámara</button></div>';
  if(n){
    h+='<div class="rotulo">Dónde se hicieron</div><div class="meta">'+(con===n?'Todas traen su ubicación.':con?con+' de '+n+' traen su ubicación.':'No traen ubicación.')+
      (sin?' Si salen sin ella desde la galería, prueba «Archivos».':'')+'</div>';
    if(sin)h+='<div class="opciones" style="margin-top:8px"><button data-ubi="actual" class="'+(f.ubi==='actual'?'act':'')+'">📍 Donde estoy ahora</button>'+
      '<button data-ubi="lugar" class="'+(f.ubi==='lugar'?'act':'')+'">🏛️ Un sitio del viaje</button><button data-ubi="" class="'+(f.ubi===''?'act':'')+'">Sin ubicación</button></div>'+
      (f.ubi==='lugar'?'<select data-campo="lugar" style="margin-top:6px"><option value="">Elige el sitio</option>'+((datos&&datos.lugares)||[]).filter(coords).map(l=>'<option value="'+esc(l.id)+'"'+(l.id===f.lugar?' selected':'')+'>'+esc(l.nombre)+'</option>').join('')+'</select>':'')+
      (f.ubi==='actual'?'<div class="meta" style="margin-top:6px">'+(f.actual?'Posición lista (±'+Math.round(f.actual.precision||0)+' m).':'Buscando tu posición…')+'</div>':'');
  }
  h+='<label for="fAct">Actividad del plan</label><select id="fAct" data-campo="act">'+opcionesActividad(f.act)+'</select>'+
    '<label for="fTexto">Comentario</label><textarea id="fTexto" data-campo="texto">'+esc(f.texto)+'</textarea>'+
    '<div class="err" id="hErr">'+esc(f.err||'')+'</div><div class="acciones"><button class="btn" data-accion="cerrar">Cancelar</button>'+
    '<button class="btn prim" data-accion="guardarFoto">'+(n>1?'Subir '+n+' fotos':n?'Subir foto':'Guardar nota')+'</button></div>';
  abrirHoja(h);
}
async function recibirArchivos(lista){
  const fs=[].slice.call(lista||[]).filter(esImagen).slice(0,20);if(!fs.length){if(lista&&lista.length)aviso('Ese archivo no es una foto');return}
  if(destino!=='foto'){
    try{const r=await reducir(fs[0]);form.foto=r;form.err=''}catch(e){form.err=e.message}
    if(form.tipo==='gasto')hojaGasto();else hojaDoc();return;
  }
  if(form.tipo!=='foto')nuevaFoto('');
  form.err='Preparando '+(fs.length>1?fs.length+' fotos':'la foto')+'…';hojaFoto();
  let malas=0;
  for(const f of fs){try{const ex=await leerExif(f),r=await reducir(f);form.fotos.push({grande:r.grande,mini:r.mini,gps:ex.gps||null,fecha:ex.fecha||''})}catch(_){malas++}}
  form.err=malas?malas+' no se pudieron leer (formato no admitido).':'';
  if(form.camara&&!form.fotos.some(x=>x.gps)){form.ubi='actual';buscarActual()}
  form.camara=false;hojaFoto();
}
function buscarActual(){
  if(!navigator.geolocation){form.ubi='';form.err='Este dispositivo no permite pedir la ubicación';return}
  navigator.geolocation.getCurrentPosition(
    p=>{form.actual={lat:p.coords.latitude,lon:p.coords.longitude,precision:p.coords.accuracy};miPos=[form.actual.lat,form.actual.lon];miPosT=Date.now();if(capa==='hoja'&&form.tipo==='foto')hojaFoto()},
    e=>{if(form.tipo!=='foto')return;form.ubi='';form.err=e.code===1?'Sin permiso de ubicación: actívalo en los ajustes del navegador':'No se pudo obtener la posición';if(capa==='hoja')hojaFoto()},
    {enableHighAccuracy:true,timeout:30000,maximumAge:60000});
}
async function guardarFoto(){
  const f=form,texto=String(f.texto||'').trim();
  if(!f.fotos.length&&!texto){f.err='Añade una foto o escribe un comentario';hojaFoto();return}
  const sin=f.fotos.some(x=>!x.gps);
  if(sin&&f.ubi==='actual'&&!f.actual){f.err='Esperando tu posición… (o elige «Sin ubicación»)';hojaFoto();return}
  if(sin&&f.ubi==='lugar'&&!f.lugar){f.err='Elige el sitio';hojaFoto();return}
  const p=programa().filter(x=>x.id===f.act)[0],lug=f.ubi==='lugar'?lugarPorId(f.lugar):null,cl=lug&&coords(lug);
  const base={actividad_id:f.act||'',actividad:p?p.actividad:'',comentario:texto};
  try{
    if(!f.fotos.length)await encolar(nuevoRegistro(base));
    for(const x of f.fotos){
      const u=x.gps?{lat:x.gps.lat,lon:x.gps.lon,m:'foto'}:(f.ubi==='actual'&&f.actual)?{lat:f.actual.lat,lon:f.actual.lon,m:'actual'}:cl?{lat:cl[0],lon:cl[1],m:'lugar'}:null;
      await encolar(nuevoRegistro(Object.assign({},base,{fecha_viaje:x.fecha||hoyISO(),foto:{mime:'image/jpeg',base64:x.grande.split(',')[1]},miniatura:x.mini,
        lat:u?u.lat:'',lon:u?u.lon:'',ubicacion:u?u.m:''})));
    }
  }catch(err){f.err='No se pudo guardar en el dispositivo: '+err.message;hojaFoto();return}
  const n=f.fotos.length;form={};sucio=true;cerrarCapa();aviso(n>1?n+' fotos guardadas. Se suben solas.':n?'Foto guardada':'Nota guardada');subirCola();
}
function nombres(){const v={};[autor()].concat(registros().map(r=>r.autor)).forEach(n=>{if(n)v[n]=1});return Object.keys(v)}
function nuevoGasto(){form={tipo:'gasto',importe:'',cat:'Comida',concepto:'',quien:autor(),foto:null,err:''};destino='gasto'}
function hojaGasto(){
  const f=form;
  abrirHoja('<h2>Gasto</h2><label for="gImp">Importe en euros</label><input class="importe" id="gImp" type="text" inputmode="decimal" placeholder="0,00" data-campo="importe" value="'+esc(f.importe)+'">'+
    '<div class="rotulo">Tipo</div><div class="opciones">'+Object.keys(CATG).map(c=>'<button data-gcat="'+c+'" class="'+(c===f.cat?'act':'')+'">'+CATG[c].e+' '+c+'</button>').join('')+'</div>'+
    '<label for="gCon">Qué es</label><input type="text" id="gCon" data-campo="concepto" value="'+esc(f.concepto)+'" placeholder="Cena en The Brazen Head">'+
    '<label for="gQuien">Quién paga</label><select id="gQuien" data-campo="quien">'+nombres().map(n=>'<option'+(n===f.quien?' selected':'')+'>'+esc(n)+'</option>').join('')+'</select>'+
    '<div class="rotulo">Tique</div>'+(f.foto?'<div class="tira"><div class="foto"><img src="'+f.foto.mini+'" alt=""><button class="quitar" data-accion="quitarFoto" aria-label="Quitar">✕</button></div></div>':
      '<div class="botones"><button class="btn peq" data-accion="masCamara">📷 Hacer foto</button><button class="btn peq" data-accion="masGaleria1">🖼️ Galería</button></div>')+
    '<div class="err">'+esc(f.err||'')+'</div><div class="acciones"><button class="btn" data-accion="cerrar">Cancelar</button><button class="btn prim" data-accion="guardarGasto">Guardar gasto</button></div>');
}
async function guardarGasto(){
  const f=form,imp=parseFloat(String(f.importe).replace(/\s|€/g,'').replace(',','.'));
  if(!isFinite(imp)||imp<=0){f.err='Escribe el importe';hojaGasto();return}
  const con=String(f.concepto||'').replace(/\|/g,'/').trim();
  try{await encolar(nuevoRegistro({autor:f.quien||autor(),actividad_id:'GASTO',actividad:imp.toFixed(2)+'|'+f.cat+'|'+con,
    comentario:'💶 '+euros(imp)+' · '+f.cat+(con?' · '+con:''),foto:f.foto?{mime:'image/jpeg',base64:f.foto.grande.split(',')[1]}:null,miniatura:f.foto?f.foto.mini:''}))}
  catch(err){f.err='No se pudo guardar: '+err.message;hojaGasto();return}
  form={};sucio=true;cerrarCapa();aviso('Gasto guardado: '+euros(imp));subirCola();
}
function nuevoDoc(){form={tipo:'doc',titulo:'',act:'',foto:null,err:''};destino='doc'}
function hojaDoc(){
  const f=form;
  abrirHoja('<h2>Entrada o reserva</h2><p class="meta">Haz una foto o sube la captura con el código. Queda guardada para todos.</p>'+
    (f.foto?'<div class="tira"><div class="foto"><img src="'+f.foto.mini+'" alt=""><button class="quitar" data-accion="quitarFoto" aria-label="Quitar">✕</button></div></div>':
      '<div class="botones"><button class="btn" data-accion="masGaleria1">🖼️ Captura o foto de la galería</button><button class="btn" data-accion="masCamara">📷 Hacer foto</button></div>')+
    '<label for="dTit">Nombre</label><input type="text" id="dTit" data-campo="titulo" value="'+esc(f.titulo)+'" placeholder="Entradas del concierto">'+
    '<label for="dAct">Actividad del plan</label><select id="dAct" data-campo="act">'+opcionesActividad(f.act)+'</select>'+
    '<div class="err">'+esc(f.err||'')+'</div><div class="acciones"><button class="btn" data-accion="cerrar">Cancelar</button><button class="btn prim" data-accion="guardarDoc">Guardar entrada</button></div>');
}
async function guardarDoc(){
  const f=form;if(!f.foto){f.err='Falta la foto o la captura';hojaDoc();return}
  const p=programa().filter(x=>x.id===f.act)[0],tit=String(f.titulo||'').trim()||(p?p.actividad:'Entrada');
  try{await encolar(nuevoRegistro({actividad_id:'DOC',actividad:f.act||'',comentario:tit,foto:{mime:'image/jpeg',base64:f.foto.grande.split(',')[1]},miniatura:f.foto.mini}))}
  catch(err){f.err='No se pudo guardar: '+err.message;hojaDoc();return}
  form={};sucio=true;cerrarCapa();aviso('Entrada guardada');subirCola();
}

// ---------- Pantalla: Más ----------
function cabSub(t){return'<button class="volver" data-ir="mas">‹ Más</button><h1 class="tit">'+t+'</h1>'}
function pintarMas(sub){
  const f={comer:pintarComer,ingles:pintarIngles,gastos:pintarGastos,reservas:pintarReservas,info:pintarInfo,lista:pintarLista,ajustes:pintarAjustes}[sub];
  if(f){f();return}
  const g=gastos(),tot=g.reduce((s,x)=>s+x.importe,0),l=datos.checklist||[],ok=l.filter(c=>/^s/i.test(c.hecho)).length;
  const a=(r,e,c,t,s)=>'<button class="acceso" data-ir="mas/'+r+'">'+htmlArco({e:e,c:c},true)+'<span><b>'+t+'</b><small>'+s+'</small></span></button>';
  $('contenido').innerHTML='<h1 class="tit">Más</h1><div class="rejilla">'+
    a('comer','🍽️','#C98B12','Comer','Sitios, platos y consejos')+a('ingles','🗣️','#1F4E8C','Inglés','Traductor y frases')+
    a('gastos','💶','#B4562A','Gastos',g.length?euros(tot):'Apunta lo que pagáis')+a('reservas','🎫','#B67F1D','Entradas y reservas',docs().length+' guardadas')+
    a('info','ℹ️','#4C5B66','Información','Vuelos, hotel y teléfonos')+a('lista','✅','#1F6B45','Antes de salir',ok+' de '+l.length+' hechas')+
    a('ajustes','⚙️','#5B3E8C','Ajustes','Tema, mapa sin conexión')+'</div>'+
    '<p class="pie-app">'+esc(VERSION)+(datos.actualizado?' · programa del '+esc(datos.actualizado):'')+'</p>';
}
function pintarComer(){
  const c=datos.comer||[];
  const bloque=(tp,tit,abierto)=>{const l=c.filter(x=>x.tipo===tp);if(!l.length)return'';
    return'<details class="tarjeta"'+(abierto?' open':'')+'><summary>'+tit+'</summary>'+l.map(x=>{
      const ls=String(x.lugares||'').split(',').map(lugarPorId).filter(Boolean);
      return'<div class="item"><b>'+esc(x.titulo)+'</b><div class="notas">'+esc(x.texto)+'</div>'+(ls.length?'<div class="enlaces">'+ls.map(l=>'<button class="btn peq" data-vermapa="'+esc(l.id)+'">'+cat(l.categoria).e+' '+esc(l.nombre)+'</button>').join('')+'</div>':'')+'</div>'}).join('')+'</details>'};
  const grupos=['Todos','Restaurante','Pub','Café','Comida rápida'];
  let ls=(datos.lugares||[]).filter(l=>grupos.indexOf(l.categoria)>0&&(filtroComer==='Todos'||l.categoria===filtroComer));
  if(miPos)ls=ls.slice().sort((a,b)=>(coords(a)?distancia(miPos,coords(a)):9e9)-(coords(b)?distancia(miPos,coords(b)):9e9));
  $('contenido').innerHTML=cabSub('Comer')+'<p class="entrada">Las ideas de cada día están en Hoy y en Plan.</p>'+
    bloque('Consejo','Consejos prácticos',true)+bloque('Plato','Platos típicos')+bloque('Local','Tipos de local')+
    '<h2 class="tit">Sitios recomendados</h2><div class="filtros" id="filtrosComer">'+grupos.map(g=>'<button data-f="'+g+'" class="'+(g===filtroComer?'act':'')+'">'+g+'</button>').join('')+'</div>'+
    '<div class="botones" style="margin:0 0 10px"><button class="btn peq" id="btnCerca">📍 Ordenar por cercanía</button></div>'+
    (ls.map(l=>htmlLugar(l,true)).join('')||'<p class="vacio">Sin sitios.</p>');
  $('filtrosComer').onclick=e=>{const b=e.target.closest('button');if(!b)return;filtroComer=b.dataset.f;pintarComer()};
  $('btnCerca').onclick=()=>pedirPosicion(pintarComer);
}

// ---------- Inglés ----------
const Reconocimiento=window.SpeechRecognition||window.webkitSpeechRecognition;
let voces=[];
function cargarVoces(){if('speechSynthesis' in window)voces=speechSynthesis.getVoices()}
if('speechSynthesis' in window){cargarVoces();speechSynthesis.onvoiceschanged=cargarVoces}
function hablar(texto,idioma){
  if(!('speechSynthesis' in window)||!texto)return;
  speechSynthesis.cancel();
  const u=new SpeechSynthesisUtterance(texto);
  const pref=idioma==='en'?['en-IE','en-GB','en-US','en']:['es-ES','es'];
  const v=pref.map(p=>voces.filter(x=>x.lang&&x.lang.replace('_','-').indexOf(p)===0)[0]).filter(Boolean)[0];
  if(v)u.voice=v;u.lang=v?v.lang:(idioma==='en'?'en-GB':'es-ES');u.rate=idioma==='en'?.9:1;
  speechSynthesis.speak(u);
}
function pintarIngles(){
  const de=tradDir.split('-')[0],a=tradDir.split('-')[1];
  $('contenido').innerHTML=cabSub('Inglés')+
    '<div class="tarjeta"><b>Conversación</b><p class="meta" style="margin:4px 0 10px">Pulsa, habla y la app traduce y lo dice en voz alta. Necesita conexión.</p>'+
    '<div class="conv"><button class="b-es" id="hablaEs">🎤 Yo hablo<br><small>español a inglés</small></button><button class="b-en" id="hablaEn">🎤 Me hablan<br><small>inglés a español</small></button></div>'+
    '<div class="trad-orig" id="convOrig"></div><div class="trad-res" id="convRes"></div><div class="botones" id="convBotones" hidden><button class="btn peq" id="convRepetir">🔊 Repetir</button></div>'+
    (Reconocimiento?'':'<div class="err">Este navegador no reconoce la voz. Usa el traductor escrito.</div>')+'</div>'+
    '<div class="tarjeta"><div class="fila"><b class="crece">Traducir texto</b><button class="btn peq" id="tradCambiar">'+(de==='es'?'Español a inglés':'Inglés a español')+' ⇄</button></div>'+
    '<textarea id="tradTexto" style="margin-top:8px" aria-label="Texto para traducir"></textarea><div class="botones"><button class="btn prim" id="tradBtn">Traducir</button>'+
    (Reconocimiento?'<button class="btn" id="tradMic">🎤 Dictar</button>':'')+'<button class="btn" id="tradOir" disabled>🔊 Escuchar</button></div>'+
    '<div class="trad-res" id="tradRes"></div><div class="err" id="tradErr"></div></div>'+
    '<h2 class="tit">Frases útiles</h2><input type="search" id="buscaFrase" placeholder="Buscar una frase" value="'+esc(textoFrases)+'" style="margin-bottom:10px"><div id="listaFrases"></div>';
  pintarFrases();
  $('tradCambiar').onclick=()=>{tradDir=tradDir==='es-en'?'en-es':'es-en';pintarIngles()};
  $('tradBtn').onclick=async()=>{
    const t=$('tradTexto').value.trim();if(!t)return;
    $('tradErr').textContent='';$('tradRes').textContent='Traduciendo…';$('tradOir').disabled=true;
    try{const r=await traducir(t,de,a);$('tradRes').textContent=r;$('tradOir').disabled=false;$('tradOir').dataset.t=r}
    catch(e){$('tradRes').textContent='';$('tradErr').textContent=e.message}
  };
  $('tradOir').onclick=()=>hablar($('tradOir').dataset.t,a);
  if($('tradMic'))$('tradMic').onclick=()=>escuchar(de==='es'?'es-ES':'en-IE',$('tradMic'),txt=>{$('tradTexto').value=txt;$('tradBtn').click()});
  $('hablaEs').onclick=()=>conversar('es','en',$('hablaEs'));
  $('hablaEn').onclick=()=>conversar('en','es',$('hablaEn'));
  $('convRepetir').onclick=()=>hablar($('convRes').textContent,$('convRes').dataset.lang);
  $('buscaFrase').oninput=e=>{textoFrases=e.target.value;pintarFrases()};
}
function pintarFrases(){
  const frases=datos.frases||[],q=textoFrases.toLowerCase().trim(),v={};
  frases.forEach(f=>{v[f.categoria||'Otras']=1});
  $('listaFrases').innerHTML=Object.keys(v).map(c=>{const l=frases.filter(f=>(f.categoria||'Otras')===c&&(!q||(f.es+' '+f.en).toLowerCase().indexOf(q)>=0));if(!l.length)return'';
    return'<details class="tarjeta"'+(q?' open':'')+'><summary>'+esc(c)+' ('+l.length+')</summary>'+l.map(f=>'<div class="frase"><button class="altavoz" data-oir="'+esc(f.en)+'" aria-label="Escuchar">🔊</button>'+
      '<div><div class="en">'+esc(f.en)+'</div><div class="es">'+esc(f.es)+'</div>'+(f.pronunciacion?'<div class="pr">'+esc(f.pronunciacion)+'</div>':'')+'</div></div>').join('')+'</details>'}).join('')||'<p class="vacio">Ninguna frase coincide.</p>';
}
async function traducir(texto,de,a){
  const cache=leerJSON(LS.trad)||{},k=de+'|'+a+'|'+texto.toLowerCase();
  if(cache[k])return cache[k];
  if(!navigator.onLine)throw new Error('Sin conexión: la traducción necesita internet. Mira las frases guardadas.');
  const url=API+'?clave='+encodeURIComponent(localStorage.getItem(LS.clave)||'')+'&accion=traducir&de='+de+'&a='+a+'&texto='+encodeURIComponent(texto);
  const r=await (await fetch(url)).json();
  if(!r.ok)throw new Error(r.error||'No se pudo traducir');
  const ks=Object.keys(cache);if(ks.length>200)delete cache[ks[0]];
  cache[k]=r.traduccion;guardar(LS.trad,JSON.stringify(cache));
  return r.traduccion;
}
function escuchar(lang,boton,alTerminar){
  if(!Reconocimiento)return;
  const rec=new Reconocimiento();rec.lang=lang;rec.interimResults=false;rec.maxAlternatives=1;
  boton.classList.add('escuchando');
  rec.onresult=e=>alTerminar(e.results[0][0].transcript);
  rec.onerror=e=>{boton.classList.remove('escuchando');if(e.error==='not-allowed')aviso('Sin permiso de micrófono: actívalo en los ajustes del navegador')};
  rec.onend=()=>boton.classList.remove('escuchando');
  try{rec.start()}catch(_){boton.classList.remove('escuchando')}
}
function conversar(de,a,boton){
  escuchar(de==='es'?'es-ES':'en-IE',boton,async txt=>{
    $('convOrig').textContent=(de==='es'?'🇪🇸 ':'🇮🇪 ')+txt;$('convRes').textContent='Traduciendo…';$('convBotones').hidden=true;
    try{const r=await traducir(txt,de,a);$('convRes').textContent=r;$('convRes').dataset.lang=a;$('convBotones').hidden=false;hablar(r,a)}
    catch(e){$('convRes').textContent='';$('convOrig').textContent+=' — '+e.message}
  });
}

// ---------- Gastos ----------
function pintarGastos(){
  const g=gastos(),tot=g.reduce((s,x)=>s+x.importe,0);
  let h=cabSub('Gastos');
  if(!g.length){$('contenido').innerHTML=h+'<p class="vacio">Sin gastos todavía. Apunta cada pago con su tique y aquí verás el total, por persona y por tipo.</p><button class="btn prim ancho" data-accion="gasto">Apuntar un gasto</button>';return}
  const suma=(clave)=>{const v={};g.forEach(x=>{v[x[clave]]=(v[x[clave]]||0)+x.importe});return Object.keys(v).map(k=>[k,v[k]]).sort((a,b)=>b[1]-a[1])};
  const barras=(l,color)=>l.map(x=>'<div class="reparto"><span class="n">'+esc(x[0])+'</span><span class="b"><i style="width:'+Math.round(x[1]/tot*100)+'%;background:'+color(x[0])+'"></i></span><span class="v">'+euros(x[1])+'</span></div>').join('');
  h+='<div class="tarjeta"><div class="meta">Total apuntado</div><div class="total">'+euros(tot)+'</div><div class="meta" style="margin-top:4px">'+g.length+' gastos</div></div>'+
    '<button class="btn prim ancho" data-accion="gasto" style="margin-bottom:10px">Apuntar un gasto</button>'+
    '<div class="tarjeta"><b>Quién ha pagado</b>'+barras(suma('autor'),()=>'var(--verde-t)')+'</div>'+
    '<div class="tarjeta"><b>En qué</b>'+barras(suma('cat').map(x=>[CATG[x[0]].e+' '+x[0],x[1],x[0]]),n=>{const k=n.split(' ').slice(1).join(' ');return(CATG[k]||CATG.Otros).c})+'</div>';
  const dias={};g.forEach(x=>{(dias[x.dia]=dias[x.dia]||[]).push(x)});
  const conFoto=g.filter(x=>x.foto_url),kL=registrarLupa(conFoto);
  Object.keys(dias).sort().reverse().forEach(f=>{
    h+='<h2 class="tit">'+esc(fechaLarga(f))+' <span class="meta">'+euros(dias[f].reduce((s,x)=>s+x.importe,0))+'</span></h2><div class="tarjeta">'+dias[f].map(x=>
      '<div class="gasto">'+htmlArco(CATG[x.cat],true)+'<div class="crece"><b>'+esc(x.concepto||x.cat)+'</b><div class="meta">'+esc(x.autor||'')+(x._p?' <span class="pend">sin subir</span>':'')+
      ' <button class="btn peq peligro" style="min-height:28px;padding:2px 8px;margin-left:4px" data-anular="'+esc(x.registro_id)+'">Anular</button></div></div>'+
      '<span class="imp">'+euros(x.importe)+'</span>'+(x.foto_url?'<img class="tique" src="'+esc(x.foto_url)+'" alt="Tique" data-lupa="'+kL+'|'+conFoto.indexOf(x)+'">':'')+'</div>').join('')+'</div>';
  });
  $('contenido').innerHTML=h;
}

// ---------- Entradas y reservas ----------
function pintarReservas(){
  const ds=docs(),k=registrarLupa(ds);
  let h=cabSub('Entradas y reservas')+'<p class="entrada">Las entradas guardadas se pueden abrir sin conexión una vez vistas con ella.</p>'+
    '<button class="btn prim ancho" data-accion="doc" style="margin-bottom:12px">Guardar una entrada o reserva</button>';
  if(ds.length)h+='<div class="docs">'+ds.map((d,i)=>'<button class="doc" data-lupa="'+k+'|'+i+'"><div class="im"><img src="'+esc(d.foto_url)+'" alt=""></div><div class="pie">'+esc(d.comentario||'Entrada')+(d._p?' <span class="pend">sin subir</span>':'')+'</div></button>').join('')+'</div>';
  const con=programa().filter(p=>p.estado&&!/^(libre|opcional)/i.test(p.estado)).sort((a,b)=>(a.fecha+(a.hora||'')).localeCompare(b.fecha+(b.hora||'')));
  const grupo=(t,l)=>l.length?'<h2 class="tit">'+t+' ('+l.length+')</h2><div class="tarjeta">'+l.map(p=>'<div class="item"><b>'+esc(p.actividad)+'</b><div class="meta">'+esc(fechaCorta(p.fecha))+(p.hora?', '+esc(p.hora):'')+(p.precio?' · '+esc(p.precio):'')+'</div>'+
    '<span class="et '+claseEstado(p.estado)+'">'+esc(p.estado)+'</span>'+(p.notas?'<div class="meta">'+esc(p.notas)+'</div>':'')+'</div>').join('')+'</div>':'';
  h+=grupo('Falta reservar o decidir',con.filter(p=>porHacer(p.estado)))+grupo('Ya reservado',con.filter(p=>!porHacer(p.estado)));
  $('contenido').innerHTML=h;
}

// ---------- Información, lista y ajustes ----------
function pintarInfo(){
  const secs={},orden=[];(datos.info||[]).forEach(i=>{const s=i.seccion||'Otros';if(!secs[s]){secs[s]=[];orden.push(s)}secs[s].push(i)});
  $('contenido').innerHTML=cabSub('Información')+orden.map(s=>'<h2 class="tit">'+esc(s)+'</h2><div class="tarjeta">'+secs[s].map(i=>'<div class="info-fila"><div class="k">'+esc(i.dato)+'</div><div class="crece">'+esc(i.valor)+'</div></div>').join('')+'</div>').join('');
}
function pintarLista(){
  const l=datos.checklist||[],ok=l.filter(c=>/^s/i.test(c.hecho)).length;
  $('contenido').innerHTML=cabSub('Antes de salir')+'<p class="entrada">'+ok+' de '+l.length+' hechas. Se marcan en la hoja de cálculo.</p><div class="tarjeta">'+
    l.map(c=>{const s=/^s/i.test(c.hecho);return'<div class="check'+(s?' ok':'')+'"><span class="cuadro">'+(s?'✓':'')+'</span><span class="t">'+esc(c.tarea)+'</span><span class="r">'+esc(c.responsable||'')+'</span></div>'}).join('')+'</div>';
}
function pintarAjustes(){
  const t=localStorage.getItem(LS.tema)||'auto',n=teselasCentro().length,ok=localStorage.getItem('vd_mapa_ok');
  $('contenido').innerHTML=cabSub('Ajustes')+
    '<div class="tarjeta"><b>Aspecto</b><div class="opciones" style="margin-top:8px">'+[['auto','Automático'],['claro','Claro'],['oscuro','Oscuro']].map(x=>'<button data-ptema="'+x[0]+'" class="'+(t===x[0]?'act':'')+'">'+x[1]+'</button>').join('')+'</div></div>'+
    '<div class="tarjeta"><b>Mapa sin conexión</b><p class="meta" style="margin:4px 0 0">Guarda el plano del centro de Dublín ('+n+' trozos, unos 8 MB) para verlo sin datos. Hazlo con wifi antes de salir.'+(ok?' Guardado el '+esc(fechaCorta(ok))+'.':'')+'</p>'+
    '<div class="barra-prog"><i id="mapaBarra"></i></div><div class="meta" id="mapaEstado" style="margin-top:6px"></div><div class="botones"><button class="btn prim" data-accion="bajarMapa">Guardar el plano del centro</button></div></div>'+
    '<div class="tarjeta"><b>Usuario</b><p class="meta" style="margin:4px 0 0">Entras como '+esc(autor()||'(sin nombre)')+'.</p><div class="botones"><button class="btn" data-accion="usuario">Cambiar usuario o clave</button><button class="btn" data-accion="actualizar">Actualizar datos</button></div></div>'+
    '<div class="tarjeta"><b>Probar un día del viaje</b><p class="meta" style="margin:4px 0 0">Enseña la pantalla Hoy como si fuese el 30 de diciembre a mediodía.</p><div class="botones"><button class="btn" data-accion="sim">Ver la prueba</button></div></div>'+
    '<p class="pie-app">'+esc(VERSION)+'</p>';
}
function pintarAlta(error){
  document.body.classList.add('alta');$('nav').hidden=true;$('fab').hidden=true;
  $('contenido').innerHTML='<section class="portada" style="margin-top:8px">'+ABANICO+'<div class="dia">29 de diciembre a 3 de enero</div><h1>Fáilte</h1><div class="tiempo">Bienvenido al viaje. Solo se pide la primera vez.</div></section>'+
    '<div class="tarjeta"><label for="altaNombre" style="margin-top:0">¿Quién eres?</label><input type="text" id="altaNombre" autocomplete="given-name" value="'+esc(autor())+'">'+
    '<label for="altaClave">Clave del viaje</label><input type="password" id="altaClave" autocomplete="off">'+
    '<div class="err" id="altaErr">'+(error?(/incorrecta/i.test(error)?'Clave incorrecta':esc(error)):'')+'</div><button class="btn prim ancho" id="altaOk" style="margin-top:8px">Entrar</button></div>';
  $('altaOk').onclick=async()=>{
    const n=$('altaNombre').value.trim(),c=$('altaClave').value.trim();
    if(!n||!c){$('altaErr').textContent='Escribe tu nombre y la clave';return}
    guardar(LS.autor,n);guardar(LS.clave,c);$('contenido').innerHTML='<p class="vacio">Entrando…</p>';
    await cargarDatos();subirCola();
  };
}

// ---------- Pintado general ----------
function pintar(){
  aplicarTema();
  if(!localStorage.getItem(LS.clave)){pintarAlta();return}
  const r=ruta();lupas={};lupaN=0;
  if(r.s!=='mapa')dejarSeguir();
  $('nav').hidden=false;
  [].forEach.call(document.querySelectorAll('#nav button'),b=>b.classList.toggle('act',b.dataset.s===r.s));
  $('fab').hidden=r.s==='mapa'||r.sub==='ingles';
  $('sub').textContent='2026';
  if(!navigator.onLine)$('estadoRed').textContent='Sin conexión';
  if(!datos){$('contenido').innerHTML='<p class="vacio">Sin datos todavía. Abre la app con conexión.</p>';return}
  if(r.s==='plan')pintarPlan();else if(r.s==='mapa')pintarMapa();else if(r.s==='fotos')pintarFotos();else if(r.s==='mas')pintarMas(r.sub);else pintarHoy();
}

// ---------- Eventos ----------
$('nav').onclick=e=>{const b=e.target.closest('button');if(b)ir(b.dataset.s)};
$('fab').onclick=hojaMenu;
$('pendientes').onclick=()=>{aviso(navigator.onLine?'Subiendo lo pendiente…':'Se subirá solo al recuperar la conexión');subirCola()};
$('velo').onclick=e=>{if(e.target===$('velo'))cerrarCapa()};
['inCamara','inGaleria','inArchivos'].forEach(id=>{$(id).onchange=e=>{const fs=[].slice.call(e.target.files||[]);e.target.value='';recibirArchivos(fs)}});
document.addEventListener('input',e=>{const c=e.target.dataset&&e.target.dataset.campo;if(c)form[c]=e.target.value});
document.addEventListener('change',e=>{const c=e.target.dataset&&e.target.dataset.campo;if(c)form[c]=e.target.value});
let tx=0;
$('lupa').addEventListener('touchstart',e=>{tx=e.touches[0].clientX},{passive:true});
$('lupa').addEventListener('touchend',e=>{const d=e.changedTouches[0].clientX-tx;if(Math.abs(d)>60)moverLupa(d<0?1:-1)},{passive:true});
function abrirSelector(id,dest){if(dest)destino=dest;$(id).click()}
const ACCIONES={
  cerrar:()=>cerrarCapa(),
  camara:()=>{nuevaFoto('');form.camara=true;abrirSelector('inCamara','foto')},
  galeria:()=>{nuevaFoto('');abrirSelector('inGaleria','foto')},
  nota:()=>{nuevaFoto('',true);hojaFoto()},
  gasto:()=>{nuevoGasto();hojaGasto()},
  doc:()=>{nuevoDoc();hojaDoc()},
  masGaleria:()=>abrirSelector('inGaleria'),
  masGaleria1:()=>abrirSelector('inGaleria'),
  masArchivos:()=>abrirSelector('inArchivos'),
  masCamara:()=>{if(form.tipo==='foto')form.camara=true;abrirSelector('inCamara')},
  quitarFoto:()=>{form.foto=null;if(form.tipo==='gasto')hojaGasto();else hojaDoc()},
  guardarFoto:guardarFoto,guardarGasto:guardarGasto,guardarDoc:guardarDoc,
  lupaAnt:()=>moverLupa(-1),lupaSig:()=>moverLupa(1),
  compartir:()=>compartir(lupas[lupaK][lupaI]),
  ocultar:()=>{const r=lupas[lupaK][lupaI];anular(r,esDoc(r)?'¿Quitar esta entrada para todos?':'¿Quitar esta foto de la app para todos? (El archivo sigue en Drive.)')},
  bajarMapa:descargarMapa,
  usuario:()=>pintarAlta(),
  actualizar:()=>{aviso('Actualizando…');cargarDatos();subirCola()},
  sim:()=>{try{sessionStorage.setItem('vd_sim','2026-12-30T12:45:00')}catch(_){}dia=null;ir('hoy')},
  finsim:()=>{try{sessionStorage.removeItem('vd_sim')}catch(_){}dia=null;pintar()}
};
document.body.addEventListener('click',e=>{
  const t=e.target;let el;
  if((el=t.closest('[data-accion]'))){const f=ACCIONES[el.dataset.accion];if(f){e.preventDefault();f()}return}
  if((el=t.closest('[data-ir]'))){ir(el.dataset.ir);return}
  if((el=t.closest('[data-d]'))){dia=el.dataset.d;guardar(LS.dia,dia);pintarPlan();return}
  if((el=t.closest('[data-rec]'))){nuevaFoto(el.dataset.rec);hojaFoto();return}
  if((el=t.closest('[data-vermapa]'))){verEnMapa(el.dataset.vermapa);return}
  if((el=t.closest('[data-oir]'))){hablar(el.dataset.oir,'en');return}
  if((el=t.closest('[data-lupa]'))){const p=el.dataset.lupa.split('|');abrirLupa(p[0],+p[1]);return}
  if((el=t.closest('[data-quitar]'))){form.fotos.splice(+el.dataset.quitar,1);hojaFoto();return}
  if((el=t.closest('[data-ubi]'))){form.ubi=el.dataset.ubi;if(form.ubi==='actual'&&!form.actual)buscarActual();hojaFoto();return}
  if((el=t.closest('[data-gcat]'))){form.cat=el.dataset.gcat;hojaGasto();return}
  if((el=t.closest('[data-ptema]'))){guardar(LS.tema,el.dataset.ptema);pintar();return}
  if((el=t.closest('[data-anular]'))){const g=gastos().filter(x=>x.registro_id===el.dataset.anular)[0];if(g)anular(g,'¿Anular este gasto de '+euros(g.importe)+'?');return}
});
window.addEventListener('online',()=>{$('estadoRed').textContent='';cargarDatos(true);subirCola();cargarTiempo()});
window.addEventListener('offline',()=>{$('estadoRed').textContent='Sin conexión'});
document.addEventListener('visibilitychange',()=>{if(document.hidden)dejarSeguir();else if(ruta().s==='mapa'&&mapaL)seguirPosicion()});
document.addEventListener('visibilitychange',()=>{if(!document.hidden){subirCola();cargarTiempo();const r=ruta();if(r.s!=='mapa'&&r.sub!=='ingles'&&!capa)cargarDatos(true)}});
setInterval(subirCola,60000);
setInterval(()=>{if(!capa&&ruta().s==='hoy'&&!document.hidden)pintar()},5*60000);

// ---------- Arranque ----------
(async()=>{
  try{const m=location.search.match(/[?&]sim=([^&]+)/);if(m){sessionStorage.setItem('vd_sim',decodeURIComponent(m[1]));history.replaceState(null,'',location.pathname+location.hash)}}catch(_){}
  aplicarTema();
  if('serviceWorker' in navigator)navigator.serviceWorker.register('sw.js').catch(()=>{});
  if(navigator.storage&&navigator.storage.persist)navigator.storage.persist().catch(()=>{});
  await cargarCola();
  pintar();
  cargarTiempo();
  await cargarDatos();
  subirCola();
})();
