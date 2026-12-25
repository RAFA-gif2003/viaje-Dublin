# VIAJE PREVIO (compañeros de Rafa, 20–23/12/2026): hotel Kilronan House, sin programación con horas.
import json, re, os
g=json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'guia.json'),encoding='utf-8'))
lug=g['LUGARES']
for l in lug: l['lat']=str(l['lat']); l['lon']=str(l['lon']); l.setdefault('horario','')
ids={l['id']:l for l in lug}
DIAS=[
 dict(id='D1',titulo='Centro georgiano, a pie desde el hotel',texto='Todo queda cerca de Kilronan House: parque, museos gratuitos, Trinity y las calles comerciales, para acabar en Temple Bar.',
  items=[('L15',''),('L18','o'),('L06',''),('L07','o'),('L05','r'),('L14',''),('L13',''),('L16','')],comer=['L40','L39','L52','L47']),
 dict(id='D2',titulo='Dublín medieval y Guinness',texto='Las dos catedrales y el castillo se recorren andando. Para la Guinness y Kilmainham conviene el autobús o el Luas.',
  items=[('L12',''),('L11',''),('L09',''),('L10',''),('L02','r'),('L03','ro'),('L08','o')],comer=['L34','L33','L54','L53']),
 dict(id='D3',titulo='Orilla norte y Docklands, o salida a Howth',texto="De O'Connell Street al río y los muelles nuevos. Si el día sale bueno, Howth es media jornada de costa en DART.",
  items=[('L20',''),('L21',''),('L22',''),('L04','r'),('L17','o'),('L23',''),('L19','o')],comer=['L46','L45','L41','L50'])]
PROG=[]
for d in DIAS:
    for n,(i,m) in enumerate(d['items']):
        l=ids[i]; PROG.append(dict(id='V%s%02d'%(d['id'][1],n+1),fecha=d['id'],hora='',actividad=l['nombre'],lugar=l['nombre'],lugarId=i,tipo='visita',estado='',precio=l['precio'],notas='',ambiente='',reserva='r' in m,opcional='o' in m))
    for i in d['comer']: assert i in ids
    d.pop('items')
DATOS=dict(ok=True,actualizado='17/12/2026',programa=PROG,dias=DIAS,transporte=g['TRANSPORTE'],
  info=[dict(seccion=x['s'],dato=x['d'],valor=x['v']) for x in g['INFO']],checklist=[],diario=[],lugares=lug,
  comer=[dict(tipo=c['tipo'],fecha='',momento='',titulo=c['titulo'],texto=c['texto'],lugares=c.get('lugares','')) for c in g['COMER']],
  frases=[f if isinstance(f,dict) else dict(categoria=f[0],es=f[1],en=f[2],pronunciacion=f[3]) for f in g['FRASES']])
txt=json.dumps(DATOS,ensure_ascii=False)
for mal in ('Samuel Hotel','Boluda','Ryanair','ALC','script.google'): assert mal not in txt, mal

EXTRA=r"""
// ===== VIAJE PREVIO: recomendaciones por días, sin horas ni usuario =====
function autor(){return almacen.getItem(LS.autor)||'Yo'}
function lejos(c){const m=distancia(hotel(),c);return m>5000?'a '+Math.round(m/1000)+' km (en transporte)':aPie(hotel(),c)}
function pintarHoy(){
  let h='<section class="portada">'+ABANICO+'<div class="dia"><b>VIAJE PREVIO</b> · del 20 al 23 de diciembre</div><h1>Dublín</h1><div class="tiempo">Hotel Kilronan House, 70 Adelaide Road. Las distancias se miden desde el hotel.</div></section>';
  h+='<div class="rapidas"><button data-accion="camara"><span>📷</span>Foto</button><button data-accion="gasto"><span>💶</span>Gasto</button>'+
    '<a href="https://www.google.com/maps/dir/?api=1&destination='+hotel()[0]+','+hotel()[1]+'&travelmode=walking" target="_blank" rel="noopener"><span>🏨</span>Al hotel</a>'+
    '<button data-ir="mas/ingles"><span>🗣️</span>Traducir</button></div>';
  const fs=['2026-12-20','2026-12-21','2026-12-22','2026-12-23'].filter(f=>f>=hoyISO()&&tiempoDia(f));
  if(fs.length)h+='<div class="tarjeta"><b>El tiempo en Dublín</b>'+fs.map(f=>'<div class="info-fila"><div class="k">'+esc(fechaCorta(f))+'</div><div class="crece">'+htmlTiempo(f)+'</div></div>').join('')+'</div>';
  h+='<h2 class="tit">Tres días de visitas</h2><p class="entrada">Son recomendaciones sin horas: cambiad el orden de los días según el tiempo y vuestros vuelos.</p>';
  h+=datos.dias.map((d,i)=>{const n=programa().filter(p=>p.fecha===d.id).length;
    return'<button class="acceso" style="width:100%;margin-bottom:10px" data-dprev="'+d.id+'">'+htmlArco({e:String(i+1),c:['#1F4E8C','#A8322A','#1F6B45'][i]})+'<span><b>'+esc(d.titulo)+'</b><small>'+esc(d.texto)+' '+n+' sitios.</small></span></button>'}).join('');
  h+='<div class="botones"><button class="btn" data-ir="mas/transporte">🚋 Transporte público</button><button class="btn" data-ir="mas/comer">🍽️ Dónde comer</button></div>';
  $('contenido').innerHTML=h;
}
function pintarPlan(){
  const ds=datos.dias;if(!dia||!ds.some(d=>d.id===dia))dia=ds[0].id;
  const d=ds.filter(x=>x.id===dia)[0],lista=programa().filter(p=>p.fecha===dia);
  let h='<div class="dias" id="dias">'+ds.map((x,i)=>'<button data-d="'+x.id+'" class="'+(x.id===dia?'act':'')+'">Día<b>'+(i+1)+'</b></button>').join('')+'</div>'+
    '<h1 class="tit">'+esc(d.titulo)+'</h1><p class="entrada">'+esc(d.texto)+'</p>';
  h+='<ol class="linea">'+lista.map((p,i)=>{const l=lugarPorId(p.lugarId),c=coords(l);
    return'<li>'+htmlArco(cat(l.categoria))+'<div class="cuerpo"><span class="orden">'+(i+1)+' de '+lista.length+'</span><div class="que">'+esc(l.nombre)+'</div>'+
    (p.reserva?'<span class="et e-pendiente">Mejor con reserva</span>':'')+(p.opcional?'<span class="et e-opcional">Si hay tiempo</span>':'')+
    '<div class="meta">'+esc([l.tipo,l.precio].filter(Boolean).join(' · '))+'</div>'+(l.descripcion?'<div class="notas">'+esc(l.descripcion)+'</div>':'')+
    (c?'<div class="notas">🏨 Desde el hotel: <b>'+lejos(c)+'</b></div>':'')+
    '<div class="botones"><button class="btn peq" data-vermapa="'+esc(l.id)+'">🗺️ En el mapa</button><a class="btn peq" href="'+esc(comoLlegar(l))+'" target="_blank" rel="noopener">📍 Cómo llegar</a>'+
    '<button class="btn peq" data-rec="'+esc(p.id)+'">📷 Foto</button></div>'+htmlFotosPaso(p)+'</div></li>'}).join('')+'</ol>';
  h+='<h2 class="tit">Para comer por la zona</h2><div class="tarjeta"><div class="enlaces">'+d.comer.map(lugarPorId).filter(Boolean).map(l=>'<button class="btn peq" data-vermapa="'+esc(l.id)+'">'+cat(l.categoria).e+' '+esc(l.nombre)+'</button>').join('')+'</div></div>'+
    '<p class="entrada" style="margin-top:14px">Comprobad horarios y cierres antes de ir: no se incluyen aquí. Las distancias a pie son estimadas.</p>';
  $('contenido').innerHTML=h;
}
function opcionesActividad(sel){
  let h='<option value="">Ninguna en concreto</option>';
  datos.dias.forEach((d,i)=>{h+='<optgroup label="Día '+(i+1)+'">'+programa().filter(p=>p.fecha===d.id).map(p=>'<option value="'+esc(p.id)+'"'+(p.id===sel?' selected':'')+'>'+esc(p.actividad)+'</option>').join('')+'</optgroup>'});
  return h;
}
function pintarTransporte(){
  $('contenido').innerHTML=cabSub('Transporte público')+datos.transporte.map((b,i)=>'<details class="tarjeta"'+(i<2?' open':'')+'><summary>'+esc(b.t)+'</summary>'+b.l.map(x=>'<div class="item">'+esc(x)+'</div>').join('')+'</details>').join('')+
    '<p class="entrada">Precios y líneas orientativos: confirmadlos antes de viajar.</p>';
}
function pintarReservas(){
  const ds=docs(),k=registrarLupa(ds);
  $('contenido').innerHTML=cabSub('Entradas y reservas')+'<p class="entrada">Guarda aquí la foto o la captura de cada entrada. Se queda solo en este dispositivo y se ve sin conexión.</p>'+
    '<button class="btn prim ancho" data-accion="doc" style="margin-bottom:12px">Guardar una entrada o reserva</button>'+
    (ds.length?'<div class="docs">'+ds.map((d,i)=>'<button class="doc" data-lupa="'+k+'|'+i+'"><div class="im"><img src="'+esc(d.foto_url)+'" alt=""></div><div class="pie">'+esc(d.comentario||'Entrada')+'</div></button>').join('')+'</div>':'<p class="vacio">Sin entradas guardadas.</p>');
}
function pintarMas(sub){
  const f={comer:pintarComer,ingles:pintarIngles,gastos:pintarGastos,reservas:pintarReservas,info:pintarInfo,transporte:pintarTransporte,ajustes:pintarAjustes}[sub];
  if(f){f();return}
  const g=gastos(),tot=g.reduce((s,x)=>s+x.importe,0);
  const a=(r,e,c,t,s)=>'<button class="acceso" data-ir="mas/'+r+'">'+htmlArco({e:e,c:c},true)+'<span><b>'+t+'</b><small>'+s+'</small></span></button>';
  $('contenido').innerHTML='<h1 class="tit">Más</h1><div class="rejilla">'+
    a('comer','🍽️','#C98B12','Comer','Sitios, platos y consejos')+a('transporte','🚋','#4C5B66','Transporte','Aeropuerto, Luas, bus y Leap')+
    a('ingles','🗣️','#1F4E8C','Inglés','Traductor y frases')+a('gastos','💶','#B4562A','Gastos',g.length?euros(tot):'Apunta lo que pagáis')+
    a('reservas','🎫','#B67F1D','Entradas y reservas',docs().length+' guardadas')+a('info','ℹ️','#4C5B66','Información','Hotel y teléfonos')+
    a('ajustes','⚙️','#5B3E8C','Ajustes','Aspecto y nombre')+'</div>'+
    '<p class="pie-app">VIAJE PREVIO · datos del '+esc(datos.actualizado)+'. Fotos, gastos y entradas se guardan solo en este dispositivo.</p>';
}
document.body.addEventListener('click',e=>{const el=e.target.closest('[data-dprev]');if(el){dia=el.dataset.dprev;ir('plan')}});
"""
def parche(js,h):
    def R(a,b):
        nonlocal js
        assert a in js, a[:60]; js=js.replace(a,b)
    R("if(!autor()){pintarAlta();return}","")
    R("$('sub').textContent='2026';","$('sub').textContent='';")
    R("const VERSION = 'v7 sin Drive';","const VERSION = 'Viaje previo';")
    R("Bienvenido al viaje. Tu nombre se usa en los gastos y las fotos.","Tu nombre se usa en los gastos y las fotos.")
    R("<div class=\"dia\">29 de diciembre a 3 de enero</div><h1>Fáilte</h1>","<div class=\"dia\">VIAJE PREVIO</div><h1>Tu nombre</h1>")
    js,k=re.subn(r"'<div class=\"tarjeta\"><b>Probar un día del viaje</b>.*?Ver la prueba</button></div></div>'\+\n","",js,flags=re.S); assert k==1
    marca="\n// ---------- Arranque ----------"; assert marca in js
    js=js.replace(marca,EXTRA+marca)
    js=js.replace("'vd_","'vp_").replace("'viaje-dublin'","'viaje-previo'")
    assert 'HOTEL_DEF = [53.348029' in js
    js=js.replace('const HOTEL_DEF = [53.348029, -6.236798];','const HOTEL_DEF = [53.332846, -6.260748];')
    a='<title>Dublín 2026</title>'; assert a in h; h=h.replace(a,'<title>Dublín · VIAJE PREVIO</title>')
    a='<div class="barra-der">'; assert a in h; h=h.replace(a,'<div class="barra-der"><span class="pastilla aviso">VIAJE PREVIO</span>')
    return js,h
if __name__=='__main__': print(len(txt),len(PROG))
