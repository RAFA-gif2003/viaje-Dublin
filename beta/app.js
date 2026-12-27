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
  const grupos=['Todos','Hotel','Visitas','Comer','Pubs','Luas','Bus','Transporte','Excursión','Recuerdos'];
  $('contenido').innerHTML='<div class="filtros" id="filtrosMapa">'+grupos.map(g=>'<button data-f="'+g+'" class="'+((g===filtroMapa||(filtroMapa!=='Todos'&&tieneFiltro(g)))?'act':'')+'">'+g+'</button>').join('')+'</div><div id="busSel"></div>'+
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
  montarBus();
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
// Autobuses que paran a menos de 500 m del hotel. Recorridos y paradas: OpenStreetMap, 27/12/2026.
// «ida» = desde la parada del hotel hacia el destino; «vuelta» = hasta la parada del hotel
const BUS=[{"l":"G1","d":"Red Cow Luas","i":{"via":[[53.34735,-6.2369],[53.34824,-6.25155],[53.34818,-6.25542],[53.34789,-6.25745],[53.3473,-6.25735],[53.34606,-6.26296],[53.34536,-6.26745],[53.34498,-6.27209],[53.34408,-6.27177],[53.34286,-6.27179],[53.34328,-6.27432],[53.34327,-6.27488],[53.3428,-6.27797],[53.34284,-6.27934],[53.34331,-6.28213],[53.34354,-6.28542],[53.34355,-6.28678],[53.34341,-6.28876],[53.34314,-6.29057],[53.34156,-6.29733],[53.34072,-6.30335],[53.34058,-6.30985],[53.34069,-6.31288],[53.34009,-6.31688],[53.33937,-6.31985],[53.33953,-6.32105],[53.34087,-6.32008],[53.34147,-6.31913],[53.34162,-6.31931],[53.34148,-6.32327],[53.34164,-6.32426],[53.34194,-6.32524],[53.3421,-6.32816],[53.34232,-6.33021],[53.34327,-6.33486],[53.34329,-6.33574],[53.34314,-6.33684],[53.34275,-6.33816],[53.34207,-6.33967],[53.34183,-6.34133],[53.34189,-6.34245],[53.34236,-6.34435],[53.34248,-6.34554],[53.34235,-6.34838],[53.34207,-6.34877],[53.34227,-6.34923],[53.34218,-6.35282],[53.34289,-6.36176],[53.34181,-6.36181],[53.33972,-6.36157],[53.33589,-6.36009],[53.33547,-6.36385],[53.33549,-6.36487],[53.3357,-6.36598],[53.33567,-6.36624],[53.3358,-6.36632],[53.33638,-6.3679],[53.33672,-6.36925],[53.33693,-6.3709],[53.33702,-6.37199],[53.33695,-6.37225],[53.33763,-6.37405],[53.33796,-6.3754],[53.33815,-6.37739],[53.3381,-6.37863],[53.33798,-6.37882],[53.33673,-6.37885],[53.33626,-6.37856],[53.33624,-6.37832],[53.33613,-6.37829],[53.33608,-6.37859],[53.33539,-6.38005],[53.33456,-6.37879],[53.33199,-6.37416],[53.33201,-6.37383],[53.33182,-6.37383],[53.33012,-6.37089],[53.3295,-6.37025],[53.32897,-6.36992],[53.32847,-6.36981],[53.32759,-6.36996],[53.32811,-6.37315],[53.32802,-6.3734],[53.3282,-6.37357],[53.32842,-6.3756],[53.32812,-6.37904],[53.32829,-6.38311],[53.32823,-6.38356],[53.32804,-6.38391],[53.32742,-6.38371],[53.32604,-6.38263],[53.32461,-6.38063],[53.3243,-6.38011],[53.32429,-6.37987],[53.32417,-6.37989],[53.32196,-6.37665],[53.32191,-6.37641],[53.32148,-6.37728],[53.32099,-6.37779],[53.31972,-6.37863],[53.3192,-6.37882],[53.31885,-6.37822],[53.31864,-6.37758],[53.31813,-6.37511],[53.31814,-6.37427],[53.318,-6.37421],[53.31792,-6.3744],[53.31729,-6.37401],[53.3166,-6.37343],[53.31635,-6.37289],[53.31631,-6.37267],[53.31656,-6.37173],[53.31642,-6.37087],[53.31699,-6.37049],[53.31713,-6.3706],[53.31669,-6.371]],"p":[["North Wall Quay","7611",53.34727,-6.2366],["Convention Centre","7398",53.34745,-6.23961],["Guild Street","7397",53.34771,-6.24326],["CHQ","6252",53.34792,-6.2471],["Eden Quay","303",53.34808,-6.25585],["Burgh Quay","7889",53.34715,-6.25781],["Wellington Quay","7891",53.34543,-6.26655],["Wood Quay","1443",53.34511,-6.26964],["Winetavern Street","7888",53.34456,-6.27191],["High Street","13",53.34295,-6.27282],["Thomas Street","1938",53.34288,-6.27673],["Bridgefoot Street","1939",53.343,-6.28076],["Watling  Street","1940",53.34344,-6.28562],["Steeven's Lane","",53.3433,-6.28925],["Saint James Hospital","1942",53.34222,-6.29446],["Mount Brown","",53.34138,-6.29831],["Old Kilmainham","",53.34065,-6.30348],["Inchicore Library","1945",53.34053,-6.30964],["Emmet Rd, Richmond Park","1946",53.34011,-6.31621],["Kilmainham, Camac Close","1947",53.33977,-6.3179],["Grattan Crescent","2642",53.34123,-6.31972],["Sarsfield Road","2643",53.34151,-6.3211],["Sarsfield Medical","2644",53.34202,-6.32739],["Longmeadows","2709",53.34299,-6.33345],["Ballyfermot Road","2710",53.3421,-6.33945],["Markievicz Park","2711",53.34179,-6.34163],["Saint Gabriel's School","2712",53.34243,-6.34548],["Ballyfermot Parade","2655",53.34211,-6.35283],["Ballyfermot","2656",53.34256,-6.35869],["Clifden Road","2657",53.34151,-6.36169],["Oranmore Road","2658",53.33973,-6.36143],["Clifden Drive","2666",53.3372,-6.36045],["Cherry Orchard Avenue","2660",53.33577,-6.36048],["Cherry Orchard Drive","2661",53.33548,-6.36513],["Cherry Orchard Way","2662",53.3368,-6.37032],["Saint Ultans School","2909",53.33751,-6.37386],["Parada sin nombre","",53.3373,-6.3788],["Parada sin nombre","",53.33559,-6.37949],["Park West Avenue","6027",53.33454,-6.37858],["Park West","6029",53.33249,-6.37488],["Nangor Road","6149",53.32826,-6.37482],["Yellow Meadows Road","4551",53.32641,-6.38287],["Woodford Walk","",53.32383,-6.37923],["Woodford Hill","",53.32049,-6.378],["Monastery Gate","7781",53.31831,-6.37579],["Red Cow Luas","7886",53.31668,-6.37091]]},"v":{"via":[[53.31669,-6.371],[53.31647,-6.37116],[53.31655,-6.37191],[53.31637,-6.3724],[53.31623,-6.37236],[53.31619,-6.37257],[53.31667,-6.37351],[53.31807,-6.37459],[53.31864,-6.37758],[53.31885,-6.37822],[53.3192,-6.37882],[53.31923,-6.37909],[53.31937,-6.37911],[53.31981,-6.37856],[53.32099,-6.37779],[53.32143,-6.37735],[53.32181,-6.37667],[53.32196,-6.37665],[53.32353,-6.37885],[53.32417,-6.37989],[53.32417,-6.38013],[53.3243,-6.38011],[53.32604,-6.38263],[53.32742,-6.38371],[53.3283,-6.38392],[53.32812,-6.37904],[53.32842,-6.3756],[53.3282,-6.37357],[53.32828,-6.37329],[53.32811,-6.37315],[53.32782,-6.37091],[53.32766,-6.3704],[53.32783,-6.3699],[53.32847,-6.36981],[53.32897,-6.36992],[53.3295,-6.37025],[53.33012,-6.37089],[53.33182,-6.37383],[53.33183,-6.37414],[53.33199,-6.37416],[53.33456,-6.37879],[53.33539,-6.38005],[53.33608,-6.37859],[53.33673,-6.37885],[53.33798,-6.37882],[53.33812,-6.37899],[53.3382,-6.37884],[53.3381,-6.37863],[53.33814,-6.37708],[53.33793,-6.37525],[53.33706,-6.37235],[53.33715,-6.37209],[53.33702,-6.37199],[53.3368,-6.3697],[53.3365,-6.3683],[53.3358,-6.36632],[53.33587,-6.36606],[53.3357,-6.36598],[53.33549,-6.36487],[53.33547,-6.36385],[53.33589,-6.36009],[53.33972,-6.36157],[53.34181,-6.36181],[53.34289,-6.36176],[53.34217,-6.3524],[53.34227,-6.34923],[53.34257,-6.34888],[53.3425,-6.34854],[53.34235,-6.34838],[53.34248,-6.34554],[53.34236,-6.34435],[53.34189,-6.34245],[53.34183,-6.34133],[53.34207,-6.33967],[53.34275,-6.33816],[53.34314,-6.33684],[53.34329,-6.33574],[53.34327,-6.33486],[53.34229,-6.32998],[53.34214,-6.32543],[53.34186,-6.32501],[53.34148,-6.32327],[53.34166,-6.31921],[53.34154,-6.319],[53.34087,-6.32008],[53.33953,-6.32105],[53.33937,-6.31985],[53.34009,-6.31688],[53.34069,-6.31288],[53.34058,-6.30985],[53.34072,-6.30335],[53.34163,-6.29696],[53.3419,-6.29572],[53.34254,-6.29362],[53.34346,-6.28916],[53.34358,-6.28699],[53.34354,-6.28542],[53.34331,-6.28213],[53.34284,-6.27934],[53.3428,-6.27797],[53.34282,-6.27742],[53.34335,-6.27508],[53.3434,-6.27449],[53.34295,-6.2718],[53.34407,-6.27183],[53.34558,-6.27221],[53.34607,-6.26809],[53.34639,-6.26433],[53.34796,-6.2574],[53.34829,-6.25495],[53.34828,-6.25104],[53.34735,-6.2369]],"p":[["Red Cow Luas","7886",53.31668,-6.37091],["Monastery Gate","7782",53.31811,-6.37515],["Woodford Hill","",53.32002,-6.37854],["Woodford Walk","",53.32319,-6.37849],["Yellow Meadows Road","4674",53.32599,-6.38265],["Nangor Road","6153",53.32838,-6.37457],["Park West","6030",53.33295,-6.37605],["Park West Avenue","6028",53.33455,-6.37894],["Parada sin nombre","",53.33582,-6.37924],["Parada sin nombre","",53.33728,-6.37895],["Saint Ultan's School","7507",53.33762,-6.37381],["Croftwood Crescent,","2663",53.33695,-6.37039],["Cherry Orchard Drive","2664",53.33557,-6.3651],["Croftwood Park","2665",53.33592,-6.36038],["Clifden Drive","2666",53.33776,-6.36086],["Clifden Road","2667",53.34074,-6.36184],["Ballyfermot","2696",53.34272,-6.35877],["Ballyfermot Parade","2697",53.3423,-6.3532],["Saint Gabriel's School","2713",53.34248,-6.34707],["Markievicz Park","2714",53.34188,-6.34185],["Ballyfermot Road","2715",53.3426,-6.3386],["Sarsfield Road","2716",53.34285,-6.33234],["Sarsfield Medical","2718",53.34223,-6.32776],["Woodfield Place","2719",53.34165,-6.32005],["Emmet Road","1989",53.33964,-6.31902],["Myra Cottages","1990",53.34044,-6.31471],["Inchicore Library","1992",53.34066,-6.30906],["Old Kilmainham","1993",53.34081,-6.30465],["Mount Brown","1994",53.34136,-6.29936],["Basin Street Lower","1995",53.34268,-6.29315],["James's Gate, James Street","1996",53.34356,-6.28843],["Watling Street","1997",53.3436,-6.28538],["Bridgefoot Street","1998",53.34312,-6.28051],["Thomas Street, John Street","1999",53.34302,-6.2768],["High Street","2001",53.34331,-6.27366],["Ormond Quay","7883",53.34605,-6.26861],["Eden Quay","7359",53.34788,-6.25808],["Custom House","407",53.34834,-6.25388],["IFSC","2498",53.34827,-6.25026],["CHQ","2499",53.34806,-6.24724],["Beckett Bridge","2500",53.34773,-6.24213],["Spencer Place","2501",53.34737,-6.23634]]}},{"l":"G2","d":"Liffey Valley","i":{"via":[[53.34735,-6.2369],[53.34824,-6.25155],[53.34818,-6.25542],[53.34789,-6.25745],[53.3473,-6.25735],[53.34606,-6.26296],[53.34536,-6.26745],[53.34498,-6.27209],[53.34408,-6.27177],[53.34286,-6.27179],[53.34328,-6.27432],[53.34327,-6.27488],[53.3428,-6.27797],[53.34284,-6.27934],[53.34331,-6.28213],[53.34354,-6.28542],[53.34355,-6.28678],[53.34341,-6.28876],[53.34314,-6.29057],[53.34156,-6.29733],[53.34072,-6.30335],[53.34058,-6.30985],[53.34069,-6.31288],[53.34009,-6.31688],[53.33937,-6.31985],[53.33953,-6.32105],[53.34087,-6.32008],[53.34147,-6.31913],[53.34164,-6.31945],[53.34148,-6.32327],[53.34164,-6.32426],[53.34194,-6.32524],[53.3421,-6.32816],[53.34232,-6.33021],[53.34313,-6.33383],[53.3433,-6.33547],[53.34306,-6.33721],[53.34275,-6.33816],[53.34207,-6.33967],[53.34183,-6.34133],[53.34189,-6.34245],[53.34236,-6.34435],[53.34248,-6.34554],[53.34235,-6.34838],[53.34207,-6.34877],[53.34227,-6.34923],[53.34217,-6.3524],[53.34242,-6.3562],[53.34374,-6.37186],[53.34429,-6.376],[53.34488,-6.37848],[53.34558,-6.37992],[53.3456,-6.38071],[53.34575,-6.38135],[53.34605,-6.38223],[53.34699,-6.38416],[53.34728,-6.38541],[53.3476,-6.38895],[53.34783,-6.39298],[53.34793,-6.3975],[53.3478,-6.39778],[53.3463,-6.39813],[53.34503,-6.39833],[53.34493,-6.39817],[53.34484,-6.39837],[53.3429,-6.39864],[53.34279,-6.3985],[53.34268,-6.3987],[53.34073,-6.39953],[53.34061,-6.39943],[53.34053,-6.39965],[53.33938,-6.39992],[53.33839,-6.40004],[53.33808,-6.39982],[53.33797,-6.40002],[53.33765,-6.40009],[53.33616,-6.40016],[53.33531,-6.40067],[53.33473,-6.40145],[53.33512,-6.40185],[53.33593,-6.40377],[53.3377,-6.40641],[53.33789,-6.40704],[53.33788,-6.40801],[53.33978,-6.40813],[53.34197,-6.40779],[53.3482,-6.40557],[53.3486,-6.40573],[53.34899,-6.4053],[53.3509,-6.40459],[53.35312,-6.40416],[53.35382,-6.40439],[53.35399,-6.40394],[53.35379,-6.40313],[53.35375,-6.40096],[53.35382,-6.40032],[53.35372,-6.3997],[53.35362,-6.39597],[53.35426,-6.39466],[53.3546,-6.39427],[53.35482,-6.39359],[53.35435,-6.39275]],"p":[["North Wall Quay","7611",53.34727,-6.2366],["Convention Centre","7398",53.34745,-6.23961],["Guild Street","7397",53.34771,-6.24326],["CHQ","6252",53.34792,-6.2471],["Eden Quay","303",53.34808,-6.25585],["Burgh Quay","7889",53.34715,-6.25781],["Wellington Quay","7891",53.34543,-6.26655],["Wood Quay","1443",53.34511,-6.26964],["Winetavern Street","7888",53.34456,-6.27191],["High Street","13",53.34295,-6.27282],["Thomas Street","1938",53.34288,-6.27673],["Bridgefoot Street","1939",53.343,-6.28076],["Watling  Street","1940",53.34344,-6.28562],["Steeven's Lane","",53.3433,-6.28925],["Saint James Hospital","1942",53.34222,-6.29446],["Mount Brown","",53.34138,-6.29831],["Old Kilmainham","",53.34065,-6.30348],["Inchicore Library","1945",53.34053,-6.30964],["Emmet Rd, Richmond Park","1946",53.34011,-6.31621],["Kilmainham, Camac Close","1947",53.33977,-6.3179],["Grattan Crescent","2642",53.34123,-6.31972],["Sarsfield Road","2643",53.34151,-6.3211],["Sarsfield Medical","2644",53.34202,-6.32739],["Longmeadows","2709",53.34299,-6.33345],["Ballyfermot Road","2710",53.3421,-6.33945],["Markievicz Park","2711",53.34179,-6.34163],["Saint Gabriel's School","2712",53.34243,-6.34548],["Ballyfermot Parade","2655",53.34211,-6.35283],["Ballyfermot","2656",53.34256,-6.35869],["Blackditch Drive","2668",53.34295,-6.36324],["Cleggan Park","2672",53.34334,-6.36774],["Cherry Orchard Industrial Estate","2673",53.34379,-6.3729],["Cherry Orchard Hospital","2206",53.34413,-6.37538],["Coldcut Road","4798",53.34557,-6.38093],["Sports Club","",53.3475,-6.38913],["Harelawn","2675",53.34778,-6.39551],["Neilstown Road","2124",53.34693,-6.39793],["Harelawn Green","2125",53.34557,-6.39818],["Rowlagh","2126",53.34394,-6.39837],["Collinstown College","2127",53.34156,-6.39903],["Neilstown Avenue","2128",53.33962,-6.39976],["Moorfield Drive","2129",53.33574,-6.40029],["Parada sin nombre","",53.33704,-6.40549],["Fonthill Road North","",53.33901,-6.40822],["Fonthill Road North","2681",53.34174,-6.40796],["Fonthill Road North","4691",53.34353,-6.40741],["Fonthill Road North","2682",53.34558,-6.40664],["Fonthill Retail Park","4796",53.34742,-6.40596],["Fonthihill Retail Park","4690",53.34954,-6.40519],["Shancastle Park","4411",53.35099,-6.40467],["Clayton Hotel","7754",53.35379,-6.40119],["Liffey Valley","8029",53.35441,-6.39267]]},"v":{"via":[[53.35437,-6.39231],[53.35494,-6.39335],[53.35435,-6.39397],[53.35419,-6.39452],[53.35349,-6.39579],[53.35355,-6.39977],[53.35347,-6.40039],[53.35358,-6.40107],[53.35362,-6.40336],[53.35353,-6.40387],[53.35312,-6.40416],[53.35113,-6.40453],[53.34895,-6.40532],[53.34855,-6.40517],[53.34817,-6.40559],[53.34197,-6.40779],[53.34007,-6.40811],[53.3383,-6.40806],[53.33803,-6.40765],[53.33783,-6.40671],[53.33759,-6.40621],[53.33593,-6.40377],[53.33512,-6.40185],[53.33473,-6.40145],[53.33531,-6.40067],[53.33639,-6.4001],[53.33797,-6.40002],[53.33807,-6.40017],[53.33817,-6.39998],[53.33878,-6.40003],[53.34053,-6.39965],[53.34064,-6.3998],[53.34073,-6.39953],[53.34118,-6.39928],[53.34268,-6.3987],[53.34281,-6.39886],[53.3429,-6.39864],[53.34484,-6.39837],[53.34493,-6.39849],[53.34503,-6.39833],[53.3478,-6.39778],[53.34795,-6.398],[53.34809,-6.39781],[53.34806,-6.39759],[53.34793,-6.3975],[53.34779,-6.39075],[53.34728,-6.38541],[53.34705,-6.38412],[53.34652,-6.3829],[53.34623,-6.38261],[53.34575,-6.38135],[53.34558,-6.38054],[53.34559,-6.37958],[53.34523,-6.37925],[53.345,-6.37884],[53.34429,-6.376],[53.34374,-6.37186],[53.34242,-6.3562],[53.34216,-6.35214],[53.34227,-6.34923],[53.34257,-6.34888],[53.3425,-6.34854],[53.34235,-6.34838],[53.34248,-6.34554],[53.34236,-6.34435],[53.34189,-6.34245],[53.34183,-6.34133],[53.34207,-6.33967],[53.34275,-6.33816],[53.34306,-6.33721],[53.3433,-6.33547],[53.34313,-6.33383],[53.34229,-6.32998],[53.34214,-6.32543],[53.34186,-6.32501],[53.34148,-6.32327],[53.34166,-6.31921],[53.34154,-6.319],[53.34087,-6.32008],[53.33953,-6.32105],[53.33937,-6.31985],[53.34009,-6.31688],[53.34069,-6.31288],[53.34058,-6.30985],[53.34072,-6.30335],[53.34163,-6.29696],[53.3419,-6.29572],[53.34254,-6.29362],[53.34346,-6.28916],[53.34358,-6.28699],[53.34354,-6.28542],[53.34331,-6.28213],[53.34284,-6.27934],[53.3428,-6.27797],[53.34282,-6.27742],[53.34335,-6.27508],[53.3434,-6.27449],[53.34295,-6.2718],[53.34407,-6.27183],[53.34558,-6.27221],[53.34607,-6.26809],[53.34639,-6.26433],[53.34796,-6.2574],[53.34829,-6.25495],[53.34828,-6.25104],[53.34735,-6.2369]],"p":[["Liffey Valley","8061",53.3543,-6.39239],["Clayton Hotel","7755",53.35353,-6.40126],["Shancastle Park","4688",53.35045,-6.40464],["Fonthill Retail Park","4689",53.34773,-6.40561],["Kennelsfort Road","4410",53.34524,-6.40649],["Fonthill Road North","2678",53.34349,-6.40712],["Balgaddy Road","2679",53.3415,-6.40774],["Fonthill Road North","2680",53.33881,-6.40795],["Wood Avens","2676",53.33663,-6.40471],["Neilstown Road","2118",53.33568,-6.40051],["Saint Peter's School","2119",53.33705,-6.40018],["Collinstown College","2120",53.34117,-6.39941],["Rowlagh","2121",53.34387,-6.39855],["Saint Mark's Avenue","2123",53.34717,-6.39803],["Coldcut Road","2685",53.34796,-6.39583],["Sports Club","2686",53.34764,-6.38872],["Cloverhill Road","7510",53.34718,-6.38452],["Ballyfermot Road","4799",53.34516,-6.37896],["Cherry Orchard Hospital","2205",53.34459,-6.37704],["Cherry Orchard Industrial Estate","2687",53.34395,-6.37293],["Cleggan Park","2688",53.34349,-6.36816],["Blackditch Drive","2689",53.34312,-6.36374],["Ballyfermot","2696",53.34272,-6.35877],["Ballyfermot Parade","2697",53.3423,-6.3532],["Saint Gabriel's School","2713",53.34248,-6.34707],["Markievicz Park","2714",53.34188,-6.34185],["Ballyfermot Road","2715",53.3426,-6.3386],["Sarsfield Road","2716",53.34285,-6.33234],["Sarsfield Medical","2718",53.34223,-6.32776],["Woodfield Place","2719",53.34165,-6.32005],["Emmet Road","1989",53.33964,-6.31902],["Myra Cottages","1990",53.34044,-6.31471],["Inchicore Library","1992",53.34066,-6.30906],["Old Kilmainham","1993",53.34081,-6.30465],["Mount Brown","1994",53.34136,-6.29936],["Basin Street Lower","1995",53.34268,-6.29315],["James's Gate, James Street","1996",53.34356,-6.28843],["Watling Street","1997",53.3436,-6.28538],["Bridgefoot Street","1998",53.34312,-6.28051],["Thomas Street, John Street","1999",53.34302,-6.2768],["High Street","2001",53.34331,-6.27366],["Ormond Quay","7883",53.34605,-6.26861],["Eden Quay","7359",53.34788,-6.25808],["Custom House","407",53.34834,-6.25388],["IFSC","2498",53.34827,-6.25026],["CHQ","2499",53.34806,-6.24724],["Beckett Bridge","2500",53.34773,-6.24213],["Spencer Place","2501",53.34737,-6.23634]]}},{"l":"N4","d":"Blanchardstown","i":{"via":[[53.34896,-6.23524],[53.35021,-6.23502],[53.35498,-6.22921],[53.35788,-6.23421],[53.35983,-6.23171],[53.36036,-6.23076],[53.36072,-6.22978],[53.36108,-6.22816],[53.36122,-6.22485],[53.36137,-6.22386],[53.36193,-6.22271],[53.36268,-6.22211],[53.36314,-6.22193],[53.36415,-6.22784],[53.36425,-6.22775],[53.36608,-6.22356],[53.36663,-6.222],[53.36677,-6.22105],[53.36681,-6.21894],[53.36718,-6.2175],[53.36727,-6.2154],[53.36779,-6.2132],[53.36884,-6.21055],[53.37095,-6.20672],[53.37109,-6.20681],[53.37232,-6.20829],[53.37341,-6.21071],[53.37384,-6.21231],[53.37488,-6.21732],[53.37586,-6.21955],[53.37645,-6.22163],[53.37766,-6.22612],[53.37893,-6.23237],[53.3805,-6.23687],[53.38199,-6.24311],[53.38811,-6.25985],[53.38968,-6.26772],[53.39048,-6.27922],[53.39032,-6.2795],[53.3905,-6.27977],[53.39057,-6.28196],[53.39044,-6.28693],[53.38974,-6.29436],[53.39015,-6.29906],[53.3899,-6.30187],[53.38977,-6.30776],[53.3901,-6.31166],[53.38989,-6.31225],[53.38921,-6.31244],[53.39085,-6.31967],[53.39136,-6.31931],[53.39175,-6.31963],[53.39318,-6.32296],[53.39391,-6.32365],[53.39427,-6.32423],[53.39527,-6.32791],[53.39562,-6.32878],[53.39755,-6.33197],[53.39807,-6.33227],[53.39822,-6.33277],[53.39794,-6.3343],[53.39794,-6.33703],[53.39733,-6.33988],[53.39712,-6.34214],[53.39705,-6.34389],[53.3972,-6.34511],[53.39783,-6.34699],[53.3982,-6.34962],[53.39884,-6.35176],[53.3993,-6.35251],[53.40104,-6.35408],[53.40276,-6.35646],[53.40322,-6.35724],[53.40359,-6.35876],[53.40328,-6.35971],[53.40191,-6.36209],[53.39997,-6.36706],[53.39897,-6.36923],[53.39735,-6.37207],[53.39561,-6.3744],[53.39486,-6.3727],[53.39481,-6.37224],[53.39491,-6.37122],[53.39482,-6.37071],[53.3944,-6.36947],[53.39431,-6.3687],[53.39387,-6.36803],[53.39344,-6.36801],[53.39222,-6.36878],[53.39192,-6.36936],[53.39187,-6.37021],[53.39106,-6.37045],[53.39074,-6.37017],[53.3906,-6.36977],[53.38856,-6.37181],[53.38723,-6.36969],[53.38701,-6.36908],[53.38709,-6.36892],[53.38705,-6.36868],[53.38693,-6.36863],[53.38683,-6.3688],[53.38576,-6.36829],[53.38549,-6.36664],[53.3853,-6.36619],[53.38476,-6.36601],[53.38434,-6.36649],[53.38508,-6.36857],[53.38466,-6.36977],[53.38462,-6.37052],[53.38562,-6.37316],[53.38591,-6.37498],[53.38646,-6.37661],[53.38749,-6.3787],[53.38795,-6.37936],[53.39012,-6.38153],[53.39159,-6.38228],[53.39228,-6.383],[53.39266,-6.38403],[53.39279,-6.38508],[53.39268,-6.38522],[53.39268,-6.3855],[53.3929,-6.38561],[53.39361,-6.3874],[53.39498,-6.38971],[53.39509,-6.39017],[53.39405,-6.39195]],"p":[["New Wapping Street","2502",53.34906,-6.23525],["East Road","",53.35343,-6.23121],["East Wall Road","7834",53.35639,-6.23176],["Eastpoint","",53.36052,-6.2305],["Clontarf Road Pitches","1738",53.36345,-6.22387],["Howth Road","525",53.36496,-6.22627],["Copeland Grove","526",53.36683,-6.22114],["Ashbrook","527",53.36799,-6.21273],["Howth Road","529",53.37057,-6.20761],["Collins Avenue East","",53.37165,-6.20766],["Clanawley Road","4792",53.37283,-6.20958],["Clanmoyle Road","",53.37387,-6.2127],["Parnell Park","",53.37425,-6.21442],["Malahide Road","",53.37515,-6.21814],["Oak Road","1185",53.37636,-6.22152],["Belton Park Road","1186",53.37764,-6.22631],["Celtic Park Road","1187",53.37866,-6.23135],["Grace Park Heights","1188",53.38001,-6.23563],["Whitehall Colmcille","7831",53.3812,-6.24001],["Swords Road","237",53.38203,-6.24352],["Collins Avenue West","206",53.38352,-6.24747],["Saint Aidan's School","1643",53.38479,-6.251],["DCU Collins Avenue","1644",53.38687,-6.25657],["Albert College Park","1605",53.38827,-6.26081],["Glasnevin Avenue","128",53.38928,-6.26574],["Glasnevin Drive","129",53.38989,-6.27143],["Glasnevin Park","130",53.39009,-6.2742],["Willow Park Road","131",53.39037,-6.27841],["Beneavin Park","131",53.39052,-6.28274],["Grove Park Road","",53.39041,-6.28651],["Collins Drive","7458",53.39001,-6.29067],["Glasanaon Road","",53.38973,-6.29421],["St Canice's GNS","979",53.38991,-6.29706],["Finglas","7845",53.3901,-6.29944],["Finglas Sports Centre","980",53.3898,-6.30307],["Finglas Garda Station","981",53.38977,-6.30708],["Cappagh Road","1576",53.38931,-6.31306],["Abbotstown Road","1577",53.38991,-6.31572],["Ratoath Drive","1578",53.39038,-6.31799],["Cappagh Hospital","4364",53.39291,-6.32252],["Heathfield Avenue","1579",53.3947,-6.32607],["Cappagh Cross","1580",53.39787,-6.33434],["Stadium Business Park","7237",53.39711,-6.3415],["Barnlodge","7241",53.39772,-6.34688],["Ballycoolin Road","7247",53.39879,-6.35178],["Rosemount Business Park","7243",53.40333,-6.35785],["Indoor Arena","7334",53.40133,-6.36328],["Aquatic Centre","6274",53.39763,-6.37146],["Waterville Road","1838",53.396,-6.37376],["Mill Road","6179",53.38947,-6.3708],["Connolly Hospital","7297",53.388,-6.37076],["Blanchardstown Village","1813",53.3857,-6.37423],["Ramor Park","1814",53.38755,-6.37898],["Westend Office Park","661",53.39236,-6.38342],["Blanchardstown Shopping Centre","7025",53.394,-6.39192]]},"v":{"via":[[53.39415,-6.392],[53.39509,-6.39017],[53.39526,-6.39015],[53.39527,-6.3899],[53.39498,-6.38971],[53.39347,-6.38711],[53.3929,-6.38561],[53.39299,-6.38529],[53.39279,-6.38508],[53.39259,-6.38374],[53.39201,-6.38246],[53.39151,-6.38205],[53.39012,-6.38153],[53.38795,-6.37936],[53.38749,-6.3787],[53.38646,-6.37661],[53.38591,-6.37498],[53.38562,-6.37316],[53.38462,-6.37052],[53.3847,-6.36959],[53.38515,-6.36889],[53.38522,-6.36843],[53.38512,-6.36779],[53.38443,-6.36628],[53.38485,-6.36599],[53.3853,-6.36619],[53.38549,-6.36664],[53.38573,-6.36845],[53.38683,-6.3688],[53.38729,-6.3698],[53.38856,-6.37181],[53.3906,-6.36977],[53.39074,-6.37017],[53.39106,-6.37045],[53.39187,-6.37021],[53.39192,-6.36936],[53.39222,-6.36878],[53.39344,-6.36801],[53.39387,-6.36803],[53.39431,-6.3687],[53.3944,-6.36947],[53.39482,-6.37071],[53.39491,-6.37122],[53.39481,-6.37224],[53.39486,-6.3727],[53.39561,-6.3744],[53.39735,-6.37207],[53.39838,-6.37036],[53.39974,-6.36761],[53.40208,-6.36174],[53.40328,-6.35971],[53.40398,-6.3593],[53.40407,-6.35889],[53.40353,-6.3581],[53.40314,-6.35708],[53.40276,-6.35646],[53.40084,-6.35385],[53.3993,-6.35251],[53.39867,-6.35138],[53.3982,-6.34962],[53.39783,-6.34699],[53.3972,-6.34511],[53.39705,-6.34389],[53.39731,-6.33998],[53.39794,-6.33703],[53.39798,-6.33395],[53.39822,-6.33277],[53.39848,-6.33267],[53.39852,-6.33219],[53.39829,-6.33198],[53.39807,-6.33227],[53.39755,-6.33197],[53.39598,-6.32947],[53.39536,-6.3282],[53.39427,-6.32423],[53.39391,-6.32365],[53.39318,-6.32296],[53.39175,-6.31963],[53.39136,-6.31931],[53.39085,-6.31967],[53.38921,-6.31244],[53.38989,-6.31225],[53.3901,-6.31166],[53.38981,-6.30786],[53.3899,-6.30187],[53.39015,-6.29906],[53.38974,-6.29436],[53.39048,-6.28627],[53.39058,-6.28325],[53.3905,-6.27977],[53.39065,-6.27949],[53.39048,-6.27922],[53.38977,-6.26857],[53.38959,-6.26702],[53.38826,-6.26042],[53.38791,-6.25921],[53.38199,-6.24311],[53.3805,-6.23687],[53.37893,-6.23237],[53.37766,-6.22612],[53.37645,-6.22163],[53.37586,-6.21955],[53.37488,-6.21732],[53.37384,-6.21231],[53.37341,-6.21071],[53.37232,-6.20829],[53.37139,-6.20727],[53.37099,-6.20637],[53.37089,-6.20687],[53.36857,-6.2111],[53.36779,-6.2132],[53.36727,-6.2154],[53.36718,-6.2175],[53.36681,-6.21894],[53.36677,-6.22105],[53.36663,-6.222],[53.36608,-6.22356],[53.36425,-6.22775],[53.36415,-6.22784],[53.36384,-6.22529],[53.36363,-6.22534],[53.36212,-6.22846],[53.36111,-6.22798],[53.36072,-6.22978],[53.36016,-6.23117],[53.35788,-6.23421],[53.35498,-6.22921],[53.35021,-6.23502],[53.34747,-6.2355]],"p":[["Blanchardstown Shopping Centre","2959",53.3942,-6.39208],["Blanchardstown Shopping Centre","2960",53.39433,-6.3885],["Westend Office Park","1545",53.39276,-6.38434],["Ramor Park","1840",53.38797,-6.37929],["Blanchardstown Village","1841",53.38611,-6.37548],["Old Navan Road, Castleknock Road","1842",53.38497,-6.37132],["Connolly Hospital","7298",53.38759,-6.37032],["Mill Road","2294",53.39011,-6.37032],["Parada sin nombre","7849",53.39341,-6.36811],["Waterville Road","6171",53.39601,-6.37407],["Aquatic Centre","4974",53.39897,-6.36943],["Indoor Arena","4976",53.40196,-6.36227],["Rosemount Business Park","2510",53.40217,-6.35556],["Ballycoolin Road","7242",53.39836,-6.35],["Barnlodge","",53.39719,-6.34461],["Stadium Business Park","7224",53.39779,-6.33842],["Cappagh Cross","1581",53.39807,-6.3339],["Heathfield Avenue","1582",53.39518,-6.32741],["Avila Park","4793",53.39224,-6.32079],["Ratoath Drive","6068",53.39027,-6.31709],["Abbotstown Road","1584",53.38987,-6.31512],["Mellowes Road","983",53.3901,-6.31096],["Finglas Garda Station","984",53.38988,-6.30679],["Finglas Sports Centre","985",53.3899,-6.30386],["Finglas","987",53.39022,-6.2993],["St Canice's GNS","988",53.38986,-6.29577],["St. Canice's BNS","138",53.38993,-6.29232],["Grove Park Road","139",53.39052,-6.28656],["Beneavin Park","140",53.39062,-6.28243],["Willow Park Road","141",53.39045,-6.27811],["Glasnevin Park","142",53.39018,-6.274],["Willow Park Avenue","143",53.38986,-6.26925],["Collins Avenue Extension","1645",53.38904,-6.26397],["DCU Collins Avenue","1646",53.38717,-6.25694],["Collins Avenue","",53.38426,-6.24917],["Collins Avenue West","212",53.38321,-6.24634],["Collins Ave, The Thatch Road","215",53.38185,-6.24244],["Whitehall Colmcille","7830",53.38074,-6.23769],["Grace Park Heights","1190",53.38015,-6.23575],["Celtic Park Road","1192",53.37858,-6.23059],["Grace Park Meadows","1193",53.37798,-6.22744],["Belton Park Road","1194",53.37746,-6.22517],["Oak Road","1195",53.3764,-6.2213],["Parnell Park","674",53.37463,-6.21592],["Clontarf Golf Club","",53.37345,-6.21066],["Railway Bridge","4390",53.37188,-6.20769],["Castle Grove","609",53.36993,-6.20849],["Howth Road","610",53.36836,-6.21145],["Howth Road","611",53.36674,-6.21884],["Copeland Avenue","612",53.36577,-6.22416],["Marino Crescent Park","613",53.36462,-6.22677],["Clontarf Station","1740",53.36411,-6.22682],["Clontarf Road Station","",53.36301,-6.22651],["Eastpoint","7852",53.36023,-6.23083],["East Road","7514",53.35424,-6.23005],["East Road","2279",53.35296,-6.2316],["East Road","",53.35075,-6.23426],["New Wapping Street","7841",53.34758,-6.23537]]}},{"l":"60","d":"Red Cow Luas","i":{"via":[[53.34591,-6.23721],[53.34624,-6.24134],[53.34649,-6.24148],[53.34762,-6.24119],[53.34824,-6.25155],[53.34762,-6.25173],[53.34739,-6.25197],[53.34741,-6.25654],[53.34575,-6.2648],[53.34536,-6.26745],[53.34498,-6.27209],[53.34528,-6.27587],[53.34618,-6.28051],[53.34632,-6.28179],[53.34652,-6.28414],[53.34669,-6.28919],[53.34688,-6.29087],[53.34678,-6.29111],[53.34625,-6.29148],[53.34617,-6.2917],[53.34597,-6.29312],[53.3456,-6.29822],[53.34471,-6.30354],[53.34377,-6.30603],[53.34329,-6.30775],[53.34313,-6.30792],[53.34208,-6.30785],[53.34235,-6.31362],[53.34202,-6.31526],[53.34167,-6.31855],[53.34147,-6.31913],[53.34164,-6.31945],[53.34146,-6.32301],[53.34201,-6.32599],[53.3422,-6.32893],[53.34157,-6.32928],[53.34154,-6.32974],[53.34207,-6.33258],[53.34183,-6.33274],[53.34154,-6.33332],[53.34033,-6.34013],[53.33895,-6.34668],[53.33785,-6.34631],[53.33759,-6.3476],[53.34207,-6.34877],[53.34227,-6.34923],[53.34257,-6.34888],[53.34338,-6.34914],[53.34407,-6.34963],[53.345,-6.35092],[53.34575,-6.35148],[53.34538,-6.35246],[53.34405,-6.35453],[53.34294,-6.35586],[53.34242,-6.3562],[53.34321,-6.36544],[53.34246,-6.36564],[53.34162,-6.36628],[53.34152,-6.36595],[53.34022,-6.36678],[53.34116,-6.37197],[53.33978,-6.37238],[53.33775,-6.37447],[53.33807,-6.37609],[53.33814,-6.37708],[53.3381,-6.37863],[53.33798,-6.37882],[53.33673,-6.37885],[53.33626,-6.37856],[53.33624,-6.37832],[53.33613,-6.37829],[53.33608,-6.37859],[53.33539,-6.38005],[53.33771,-6.38302],[53.33804,-6.3842],[53.33803,-6.38501],[53.3379,-6.38534],[53.33733,-6.38537],[53.33703,-6.38573],[53.33673,-6.38709],[53.33658,-6.38939],[53.33601,-6.39163],[53.33577,-6.39216],[53.33476,-6.39353],[53.33419,-6.394],[53.33208,-6.39508],[53.33118,-6.39587],[53.33058,-6.39689],[53.3301,-6.39811],[53.32933,-6.39727],[53.32878,-6.397],[53.32786,-6.39562],[53.32735,-6.39528],[53.32651,-6.39504],[53.32349,-6.39552],[53.32328,-6.39515],[53.32324,-6.39406],[53.32297,-6.3935],[53.32193,-6.39299],[53.32146,-6.3932],[53.32124,-6.39303],[53.32124,-6.39163],[53.32013,-6.38624],[53.31925,-6.38004],[53.31929,-6.37913],[53.31943,-6.37887],[53.31913,-6.37872],[53.31872,-6.3779],[53.31813,-6.37511],[53.31814,-6.37427],[53.318,-6.37421],[53.31792,-6.3744],[53.31765,-6.37426],[53.31667,-6.37351],[53.31643,-6.37311],[53.31631,-6.37267],[53.31655,-6.37191],[53.31647,-6.37116]],"p":[["John Rogerson's Quay","7512",53.34586,-6.23722],["Guild Street","7397",53.34771,-6.24326],["CHQ","6252",53.34792,-6.2471],["George's Quay","1502",53.34738,-6.2542],["Burgh Quay","7889",53.34715,-6.25781],["Wellington Quay","7891",53.34543,-6.26655],["Wood Quay","1443",53.34511,-6.26964],["Merchant's Quay","1444",53.34505,-6.27416],["Usher's Quay","7855",53.34598,-6.27978],["Victoria Quay","4407",53.34649,-6.28516],["Heuston Station","2637",53.34586,-6.29433],["Inchicore Road","2640",53.34206,-6.30926],["Camac Court","2641",53.34195,-6.3154],["Sarsfield Road","2643",53.34151,-6.3211],["Sarsfield Medical","2644",53.34202,-6.32739],["Lally Road","2645",53.3417,-6.33068],["Decies Road","2646",53.34146,-6.33362],["Markievicz Park","2647",53.34065,-6.33796],["Ramillies Road","2648",53.33964,-6.34275],["Thomond Road","2649",53.33904,-6.34578],["Landen Road","2650",53.33773,-6.34664],["Kylemore Avenue","2652",53.33886,-6.34813],["Ballyfermot Crescent","2653",53.34015,-6.34846],["Ballyfermot Road","2654",53.34122,-6.34869],["Ninth Lock Road","7875",53.32725,-6.39515],["Convent Lawns","4414",53.34431,-6.35002],["Kylemore College","7874",53.34545,-6.35221],["Ballyfermot","2656",53.34256,-6.35869],["Blackditch Drive","2668",53.34295,-6.36324],["Parada sin nombre","",53.34036,-6.36755],["Spiddal Road","2910",53.34104,-6.37166],["Cherry Orchard Park","2911",53.33888,-6.37322],["Parada sin nombre","",53.3373,-6.3788],["Parada sin nombre","",53.33559,-6.37949],["Station Road","2130",53.32968,-6.39755],["Oakfield","2158",53.32543,-6.39514],["Clondalkin Garda Station","2159",53.32322,-6.39387],["Clondalkin Village","4409",53.32234,-6.39311],["Monastery Road","1972",53.32099,-6.39008],["Monastery Road","",53.32007,-6.38566],["Monastery Road","1974",53.31955,-6.38182],["Monastery Gate","7781",53.31831,-6.37579]]},"v":{"via":[[53.31647,-6.37116],[53.31655,-6.37191],[53.31637,-6.3724],[53.31621,-6.37239],[53.3162,-6.3726],[53.31667,-6.37351],[53.31807,-6.37459],[53.31872,-6.3779],[53.31929,-6.37913],[53.31925,-6.38004],[53.3201,-6.38607],[53.32127,-6.3919],[53.3212,-6.39274],[53.32057,-6.39431],[53.32049,-6.39476],[53.32117,-6.39519],[53.32332,-6.39552],[53.32639,-6.39505],[53.32696,-6.3951],[53.32786,-6.39562],[53.32871,-6.39692],[53.32933,-6.39727],[53.3301,-6.39811],[53.33058,-6.39689],[53.33118,-6.39587],[53.33208,-6.39508],[53.33419,-6.394],[53.33476,-6.39353],[53.33577,-6.39216],[53.33601,-6.39163],[53.33658,-6.38939],[53.33673,-6.38709],[53.33703,-6.38573],[53.33718,-6.38546],[53.33744,-6.38535],[53.33764,-6.38543],[53.33789,-6.38584],[53.33804,-6.3858],[53.33804,-6.3842],[53.33771,-6.38302],[53.33539,-6.38005],[53.33608,-6.37859],[53.33673,-6.37885],[53.33798,-6.37882],[53.33816,-6.37897],[53.33807,-6.37609],[53.33775,-6.37447],[53.33978,-6.37238],[53.34116,-6.37197],[53.34022,-6.36678],[53.34152,-6.36595],[53.34162,-6.36628],[53.34246,-6.36564],[53.34321,-6.36544],[53.34242,-6.3562],[53.34294,-6.35586],[53.34405,-6.35453],[53.34538,-6.35246],[53.34575,-6.35148],[53.345,-6.35092],[53.34389,-6.34946],[53.34257,-6.34888],[53.3425,-6.34854],[53.34235,-6.34838],[53.34207,-6.34877],[53.33759,-6.3476],[53.33785,-6.34631],[53.33895,-6.34668],[53.34033,-6.34013],[53.34154,-6.33332],[53.34183,-6.33274],[53.34207,-6.33258],[53.34154,-6.32974],[53.34157,-6.32928],[53.3422,-6.32893],[53.34222,-6.3285],[53.34214,-6.32543],[53.34194,-6.32524],[53.34164,-6.32426],[53.34146,-6.32301],[53.34183,-6.31691],[53.34198,-6.31669],[53.34301,-6.31683],[53.34347,-6.31023],[53.34393,-6.30715],[53.34389,-6.30607],[53.34483,-6.30359],[53.34506,-6.30265],[53.34567,-6.2984],[53.34602,-6.29354],[53.34624,-6.29186],[53.34638,-6.2915],[53.34746,-6.29058],[53.34714,-6.28874],[53.34692,-6.28288],[53.34662,-6.28025],[53.34589,-6.27642],[53.34557,-6.27242],[53.34639,-6.26433],[53.3479,-6.25768],[53.34819,-6.25575],[53.3483,-6.25477],[53.34831,-6.25162],[53.34762,-6.24119],[53.34632,-6.24129],[53.34613,-6.24047],[53.34596,-6.23802],[53.34427,-6.23838],[53.3441,-6.23622],[53.34582,-6.23587],[53.34591,-6.23721]],"p":[["Monastery Gate","7782",53.31811,-6.37515],["Monastery Road","1968",53.31947,-6.38207],["Monastery Road","1969",53.31978,-6.38426],["Monastery Road","",53.32071,-6.38934],["Monastery Road","1971",53.32112,-6.39122],["Ninth Lock Road","",53.32428,-6.39555],["Oakfield","2115",53.32574,-6.39527],["Michael Collins Park","2116",53.32821,-6.39635],["Station Road","2117",53.32983,-6.39795],["Parada sin nombre","",53.33582,-6.37924],["Parada sin nombre","",53.33728,-6.37895],["Blackditch Road","2906",53.33892,-6.37335],["Orchard Lawns","2907",53.34053,-6.37218],["Blackditch Drive","2689",53.34312,-6.36374],["Ballyfermot","2696",53.34272,-6.35877],["Kylemore College","7873",53.34547,-6.35241],["Convent Lawns","5007",53.34415,-6.34965],["Ballyfermot Road","2700",53.34123,-6.34848],["Ballyfermot Crescent","2701",53.34018,-6.34825],["Kylemore Avenue","2702",53.33809,-6.34764],["Landen Road","",53.33812,-6.34647],["Thomond Road","2704",53.33926,-6.34549],["Garryowen Road","2706",53.34001,-6.34164],["O'Hogan Road","6070",53.34085,-6.33715],["Decies Road","2708",53.3418,-6.33285],["Lally Road","5134",53.34166,-6.33013],["Sarsfield Medical","2718",53.34223,-6.32776],["Woodfield Place","2719",53.34165,-6.32005],["Memorial Gardens","7435",53.34317,-6.31565],["Con Colbert Road","2722",53.34342,-6.31148],["Heuston Station","",53.3462,-6.29272],["Sarsfield Quay","1476",53.34709,-6.28473],["Arran Quay","7453",53.34633,-6.27845],["Four Courts","7856",53.34563,-6.27314],["Ormond Quay","7883",53.34605,-6.26861],["Eden Quay","7359",53.34788,-6.25808],["Custom House","407",53.34834,-6.25388],["IFSC","2498",53.34827,-6.25026],["CHQ","2499",53.34806,-6.24724],["Beckett Bridge","2500",53.34773,-6.24213],["Hanover Quay","7557",53.3442,-6.2367],["John Rogerson's Quay","7512",53.34586,-6.23722]]}},{"l":"53","d":"Talbot St (centro)","i":{"via":[[53.35237,-6.23706],[53.35265,-6.23768],[53.35279,-6.23772],[53.3539,-6.23638],[53.355,-6.23885],[53.35543,-6.23877],[53.35611,-6.23852],[53.35728,-6.23756],[53.35854,-6.23536],[53.36062,-6.23903],[53.35863,-6.24117],[53.35516,-6.24618],[53.35238,-6.24929],[53.35142,-6.25004],[53.35087,-6.25365]],"p":[["Church Road","",53.35233,-6.23709],["Church Road, Russell Avenue","",53.35371,-6.23674],["St Mary's Road, St Joseph's Church","",53.35484,-6.23857],["West Road, Strangford Gardens","",53.35686,-6.23801],["West Road, East Wall Road","2283",53.35831,-6.23592],["North Strand Road, Annesley Bridge","616",53.35991,-6.23955],["North Strand Road, Strandville Avenue","617",53.35795,-6.24196],["North Strand Road, Newcomen Bridge","618",53.35584,-6.24514],["Amiens Street","619",53.35421,-6.24708],["Amiens Street, Connolly Station","675",53.3528,-6.24862],["Talbot Street, Gardiner Street","1184",53.35077,-6.25389]]},"v":{"via":[[53.35083,-6.25392],[53.35074,-6.25441],[53.34942,-6.25339],[53.34939,-6.25181],[53.34967,-6.25124],[53.35215,-6.2495],[53.35495,-6.24642],[53.35863,-6.24117],[53.35932,-6.24042],[53.35946,-6.24058],[53.36111,-6.24048],[53.36048,-6.23875],[53.35854,-6.23536],[53.35728,-6.23756],[53.35611,-6.23852],[53.35506,-6.23886],[53.3539,-6.23638],[53.35279,-6.23772],[53.35265,-6.23768],[53.35198,-6.23617],[53.35176,-6.23518]],"p":[["Talbot Street, Gardiner Street","1184",53.35077,-6.25389],["Beresford Place, Busáras","496",53.34946,-6.25217],["Amiens Street, Connolly Station","497",53.3505,-6.25072],["Amiens Street, Portland Row","515",53.35438,-6.24719],["North Strand Road, Newcomen Bridge","516",53.35574,-6.24555],["North Strand Road, Bayview Avenue","4384",53.35767,-6.2427],["North Strand Road, Waterloo Avenue","518",53.35887,-6.24098],["East Wall Road, Annesley Bridge","",53.36017,-6.23805],["West Road, Portside Court","",53.3583,-6.23569],["West Road, Seaview Avenue","",53.35727,-6.23749],["St Mary's Road, St Joseph's Church","",53.35478,-6.23826],["Church Road, Russell Avenue","",53.35356,-6.23669],["Church Road, Kilane Road","2260",53.3518,-6.23517]]}},{"l":"784","d":"Aeropuerto T2","i":{"via":[[53.34768,-6.24204],[53.34674,-6.22852],[53.34686,-6.2276],[53.3473,-6.22719],[53.34881,-6.22697],[53.34969,-6.22702],[53.35016,-6.2268],[53.35224,-6.22526],[53.35321,-6.22385],[53.35373,-6.2234],[53.3544,-6.22344],[53.35492,-6.22397],[53.35527,-6.22486],[53.35608,-6.2279],[53.35671,-6.22952],[53.35811,-6.23166],[53.35925,-6.23292],[53.36108,-6.23404],[53.36595,-6.23482],[53.3668,-6.23507],[53.36783,-6.23565],[53.36877,-6.23649],[53.36955,-6.23747],[53.37134,-6.24087],[53.37194,-6.2418],[53.37297,-6.24295],[53.37416,-6.24386],[53.37528,-6.24434],[53.37725,-6.24452],[53.3817,-6.24407],[53.38419,-6.24357],[53.39204,-6.24161],[53.3945,-6.24068],[53.39573,-6.23997],[53.39765,-6.23853],[53.40701,-6.22944],[53.40932,-6.22757],[53.41325,-6.22513],[53.42221,-6.22036],[53.42502,-6.21895],[53.42556,-6.21882],[53.42623,-6.21899],[53.42696,-6.21971],[53.42749,-6.2209],[53.42779,-6.22257],[53.42811,-6.22817],[53.42785,-6.22947],[53.42815,-6.23066],[53.42818,-6.23172],[53.42802,-6.2323],[53.42765,-6.23288],[53.42578,-6.23451],[53.42565,-6.23476],[53.42555,-6.23553],[53.4258,-6.23711],[53.42702,-6.24106],[53.42684,-6.24166],[53.42688,-6.24198],[53.42808,-6.24422]],"p":[["Beckett Bridge","2500",53.34773,-6.24213],["East Wall Rd, 3 Arena","7623",53.34685,-6.2289],["Dublin Airport T2","",53.42648,-6.23952],["Airport Zone 14, Stop 14","",53.42834,-6.24242]]},"v":{"via":[[53.42808,-6.24422],[53.42846,-6.24446],[53.42921,-6.2439],[53.42941,-6.24351],[53.4295,-6.24272],[53.42932,-6.24042],[53.42838,-6.23328],[53.42821,-6.23294],[53.42784,-6.23263],[53.42605,-6.23419],[53.42575,-6.23485],[53.42568,-6.2356],[53.42581,-6.23624],[53.42612,-6.23694],[53.42724,-6.24051],[53.42768,-6.2405],[53.42906,-6.23918],[53.42908,-6.23855],[53.42854,-6.23473],[53.42831,-6.23069],[53.4286,-6.22952],[53.42823,-6.2283],[53.42778,-6.21866],[53.42792,-6.21758],[53.42762,-6.21638],[53.42715,-6.21595],[53.42663,-6.21623],[53.42614,-6.21714],[53.42567,-6.21771],[53.42267,-6.21966],[53.41158,-6.22567],[53.40881,-6.22751],[53.40714,-6.22895],[53.39811,-6.23778],[53.39693,-6.23885],[53.39562,-6.23976],[53.3934,-6.24086],[53.39025,-6.24182],[53.38494,-6.24308],[53.38003,-6.2439],[53.3767,-6.24413],[53.37542,-6.24396],[53.37463,-6.24366],[53.37369,-6.2431],[53.37236,-6.2418],[53.37135,-6.24029],[53.36956,-6.23678],[53.36852,-6.23553],[53.36763,-6.2348],[53.36678,-6.23435],[53.36569,-6.23408],[53.36279,-6.23409],[53.36148,-6.23394],[53.36053,-6.23358],[53.35967,-6.23304],[53.3583,-6.23169],[53.35731,-6.23021],[53.35641,-6.22805],[53.35534,-6.22456],[53.35495,-6.22369],[53.35433,-6.22319],[53.35375,-6.22316],[53.3531,-6.22367],[53.35213,-6.22509],[53.34981,-6.22675],[53.3467,-6.22738],[53.34776,-6.24324]],"p":[["Aeropuerto de Dublín (T1 y T2)","",53.42808,-6.24422],["The Point, Docklands","7399",53.34846,-6.22694],["Guild Street","7397",53.34771,-6.24326]]}}];
let capaBus=null, marcasBus={}, busLinea='G1', busSent='iv', busPuntos=false;
const ZOOM_BUS=15;
function busElegido(){return filtroMapa!=='Todos'&&tieneFiltro('Bus')}
function montarBus(){
  capaBus=L.layerGroup().addTo(mapaL);
  mapaL.on('zoomend',function(){
    verNombresBus();
    if(filtroMapa==='Todos'&&(mapaL.getZoom()>=ZOOM_BUS)!==busPuntos)ponerBus();
  });
}
function verNombresBus(){mapaL.getContainer().classList.toggle('bus-nombres',busElegido()&&mapaL.getZoom()>=16)}
function busLineasDe(p){
  const r=[];
  BUS.forEach(function(b){[['i','→ '+b.d],['v','→ hotel']].forEach(function(s){if(b[s[0]].p.some(function(q){return q[2]===p[2]&&q[3]===p[3]}))r.push([b.l,s[0],s[1]])})});
  return r;
}
function marcaBus(p,sent,hot,chico,nombre){
  const n=hot?26:chico?11:16, pos=[p[2],p[3]];
  const m=L.marker(pos,{zIndexOffset:hot?1200:1050,icon:L.divIcon({className:'',html:'<div class="bus-p bus-'+sent+(hot?' bus-hot':'')+'">'+(hot?'🏨':'')+'</div>',iconSize:[n,n],iconAnchor:[n/2,n/2],popupAnchor:[0,-n/2]})});
  m.bindPopup(function(){return '<div class="pop"><div class="pop-tit">🚌 '+esc(p[0])+'</div>'+(p[1]?'<div class="meta">Parada nº '+esc(p[1])+'</div>':'')+
    busLineasDe(p).map(function(x){return '<div><span class="bus-num bus-'+x[1]+'">'+x[0]+'</span> '+(x[0]==='784'?(x[1]==='i'?'Al aeropuerto (día 3)':'Llegada (día 29) → hotel'):(x[1]==='i'?'Salir del hotel ':'Volver al hotel')+(x[1]==='i'?esc(x[2]):''))+'</div>'}).join('')+
    htmlDist({categoria:'Transporte',_c:pos})+'<div class="botones"><a class="btn peq" href="'+esc(comoLlegar({nombre:p[0]+' bus stop '+p[1],lat:p[2],lon:p[3],_c:pos}))+'" target="_blank" rel="noopener">📍 Cómo llegar</a></div></div>'});
  if(nombre)m.bindTooltip(nombre,{permanent:true,direction:sent==='i'?'top':'bottom',offset:[0,sent==='i'?-n/2:n/2],className:'nombre-bus bus-'+sent+(hot?' fija':'')});
  m.addTo(capaBus);return m;
}
function ponerBus(encuadrar){
  capaBus.clearLayers();marcasBus={};busPuntos=false;
  const solo=filtroMapa==='Bus', sel=$('busSel');
  mapaL.getContainer().classList.toggle('solo-bus',solo);
  if(sel)pintarBusSel(sel);
  verNombresBus();
  if(!tieneFiltro('Bus'))return;
  if(filtroMapa==='Todos'){
    // En «Todos», todas las paradas como circulitos, al acercar el mapa
    if(mapaL.getZoom()<ZOOM_BUS)return;
    busPuntos=true;const visto={};
    BUS.forEach(function(b){['i','v'].forEach(function(s){b[s].p.forEach(function(p){const k=p[2]+','+p[3];if(!visto[k]){visto[k]=1;marcaBus(p,s,false,true)}})})});
    return;
  }
  const b=BUS.filter(function(x){return x.l===busLinea})[0];
  ['v','i'].forEach(function(s){
    if(busSent.indexOf(s)<0)return;
    L.polyline(b[s].via,{color:'#fff',weight:s==='i'?8:7,opacity:.85,interactive:false}).addTo(capaBus);
    L.polyline(b[s].via,{color:s==='i'?'#1565C0':'#E65100',weight:s==='i'?5:4,dashArray:s==='v'?'8 7':null,interactive:false}).addTo(capaBus);
  });
  ['v','i'].forEach(function(s){
    if(busSent.indexOf(s)<0)return;
    b[s].p.forEach(function(p,i){
      const hot=i===(s==='i'?0:b[s].p.length-1);
      marcasBus[s+i]=marcaBus(p,s,hot,false,'<b>'+b.l+'</b> '+esc(p[0]));
    });
  });
  if(solo&&encuadrar)mapaL.setView([53.3482,-6.2440],14,{animate:false});
  verNombresBus();
}
function pintarBusSel(el){
  if(!busElegido()){el.innerHTML='';return}
  const b=function(a,v,t){return '<button type="button" data-'+a+'="'+v+'" class="'+((a==='l'?busLinea:busSent)===v?'act':'')+'">'+t+'</button>'};
  el.innerHTML='<div class="filtros">'+BUS.map(function(x){return b('l',x.l,x.l==='784'?'✈️ 784':x.l)}).join('')+'</div>'+
    '<div class="filtros">'+b('s','iv','Ambas')+b('s','i',busLinea==='784'?'🔵 Al aeropuerto (3)':'🔵 Salir del hotel')+b('s','v',busLinea==='784'?'🟠 Llegada (29)':'🟠 Volver al hotel')+'</div>';
  el.onclick=function(e){const t=e.target.closest('button');if(!t)return;
    if(t.dataset.l)busLinea=t.dataset.l;else busSent=t.dataset.s;
    mapaL.closePopup();ponerBus();if(filtroMapa==='Bus')listaBus()};
}
function listaBus(){
  const el=$('listaMapa'), b=BUS.filter(function(x){return x.l===busLinea})[0];
  const bloque=function(s,tit){
    if(busSent.indexOf(s)<0)return '';
    return '<h3 class="bus-tit bus-'+s+'">'+tit+'</h3><ol class="bus-lista bus-'+s+'">'+b[s].p.map(function(p,i){const hot=i===(s==='i'?0:b[s].p.length-1);
      return '<li><button type="button" data-bus="'+s+i+'"><span class="bus-p bus-'+s+(hot?' bus-hot':'')+'">'+(hot?'🏨':'')+'</span><span>'+esc(p[0])+(p[1]?' <small>nº '+esc(p[1])+'</small>':'')+'</span></button></li>'}).join('')+'</ol>';
  };
  el.innerHTML='<h2 class="tit">Bus '+b.l+(b.l==='784'?' · Dublin Express (aeropuerto)':'')+'</h2><p class="bus-leyenda">🔵 Salir del hotel: círculo azul, línea continua. 🟠 Volver: círculo blanco con borde naranja, línea discontinua. 🏨 parada junto al hotel. Recorridos de OpenStreetMap (27/12): confirma horarios y paradas en el cartel o en la app TFI Live.</p>'+
    (b.l==='784'?'<p class="bus-leyenda"><b>Al llegar:</b> cógelo en el aeropuerto (T1 o T2) y baja en North Wall Quay, parada 7397. Pasa cada 30 min aprox. por la tarde (horario de octubre 2026; no dice si cambia en festivos).</p>':'')+
    bloque('i',b.l==='784'?'Domingo 3: del hotel al aeropuerto':'Salir del hotel hacia '+esc(b.d))+bloque('v',b.l==='784'?'Martes 29: del aeropuerto al hotel':'Volver al hotel');
  el.onclick=function(e){const t=e.target.closest('[data-bus]');if(!t)return;const m=marcasBus[t.dataset.bus];
    mapaL.setView(m.getLatLng(),16,{animate:false});m.openPopup();$('mapa').scrollIntoView({block:'center'})};
}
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
  const H=hotel(),pts=puntosMapa().filter(p=>tieneFiltro(cat(p.categoria).g)||((filtroMapa==='Luas'||filtroMapa==='Bus')&&p.categoria==='Hotel'));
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
  ponerBus(encuadrar);
  pintarListaMapa();
}
function pintarListaMapa(){
  if(!$('listaMapa'))return;
  if(filtroMapa==='Luas'){listaLuas();return}
  if(filtroMapa==='Bus'){listaBus();return}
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
