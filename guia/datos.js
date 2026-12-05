// Datos de la guía de Dublín. Todo es estático: no hay conexión con Google Drive ni con ninguna hoja.
// Sin horarios ni planificación por días. Coordenadas WGS84. Hotel: Kilronan House.
const HOTEL = {nombre:'Kilronan House', direccion:'70 Adelaide Road, Dublin 2, D02 H316', lat:53.332846, lon:-6.260748,
  telefono:'+353 1 475 5266', web:'kilronanhouse.com', booking:'https://www.booking.com/hotel/ie/kilronan-house.es.html'};

const LG = (id,nombre,categoria,tipo,zona,direccion,lat,lon,precio,descripcion,web) =>
  ({id,nombre,categoria,tipo,zona,direccion,lat,lon,precio:precio||'',descripcion:descripcion||'',web:web||''});

const LUGARES = [
 LG('L01','Kilronan House','Hotel','Alojamiento','Adelaide Road','70 Adelaide Road, Dublin 2, D02 H316',53.332846,-6.260748,'','Nuestro hotel: casa georgiana familiar con desayuno (B&B). La parada Harcourt del Luas y del Dublin Express está a unos 150 m.','kilronanhouse.com'),
 // Visitas
 LG('L02','Guinness Storehouse','Visita','Museo / experiencia','Liberties',"Guinness Storehouse, St James's Gate, Dublin 8",53.341809,-6.286716,'desde 26 €','Historia de la Guinness y pinta en el Gravity Bar (7.ª planta). Luas Roja: James\'s. Conviene reservar franja.','guinness-storehouse.com'),
 LG('L03','Kilmainham Gaol','Visita','Cárcel histórica','Kilmainham','Kilmainham Gaol, Inchicore Road, Dublin 8',53.341793,-6.309142,'','Solo visita guiada con reserva (entradas en la web oficial 28 días antes). Parte es al aire libre.','kilmainhamgaolmuseum.ie'),
 LG('L04','EPIC, Museo de la Emigración','Visita','Museo','Docklands','EPIC The Irish Emigration Museum, CHQ Building, Custom House Quay, Dublin 1',53.348312,-6.248179,'~22 €','Muy interactivo. En los Docklands, junto al Famine Memorial y el barco Jeanie Johnston.','epicchq.com'),
 LG('L05','Trinity College y Book of Kells','Visita','Biblioteca histórica','Centro','Trinity College, College Green, Dublin 2',53.343793,-6.254572,'desde 25 €','Long Room y el Book of Kells. Confirmar apertura en Navidad.','visittrinity.ie'),
 LG('L06','National Gallery of Ireland','Visita','Museo de arte','Centro','National Gallery of Ireland, Merrion Square West, Dublin 2',53.340889,-6.252296,'Gratis','Pintura irlandesa y europea. Cierra del 24 al 26 de diciembre.','nationalgallery.ie'),
 LG('L07','Museo Nacional – Arqueología','Visita','Museo','Centro','National Museum of Ireland Archaeology, Kildare Street, Dublin 2',53.340223,-6.254921,'Gratis','Oro celta, vikingos y los cuerpos de los pantanos.','museum.ie'),
 LG('L08','Museo Nacional – Collins Barracks','Visita','Museo','Smithfield','National Museum of Ireland Collins Barracks, Benburb Street, Dublin 7',53.348940,-6.286365,'Gratis','Artes decorativas e historia. Luas Roja: Museum.','museum.ie'),
 LG('L09','Castillo de Dublín','Visita','Castillo','Centro','Dublin Castle, Dame Street, Dublin 2',53.342886,-6.267428,'Patio gratis','Sede de los conciertos de Nochevieja (NYF).','dublincastle.ie'),
 LG('L10','Chester Beatty Library','Visita','Museo','Centro','Chester Beatty, Dublin Castle, Dublin 2',53.342236,-6.267276,'Gratis','Manuscritos y arte de todo el mundo, dentro del recinto del Castillo.','chesterbeatty.ie'),
 LG('L11','Catedral de Christ Church','Visita','Catedral','Centro','Christ Church Cathedral, Christchurch Place, Dublin 8',53.343513,-6.271060,'De pago','Cripta medieval.'),
 LG('L12','Catedral de San Patricio','Visita','Catedral','Centro',"St Patrick's Cathedral, St Patrick's Close, Dublin 8",53.339515,-6.271477,'De pago','La catedral más grande de Irlanda.'),
 LG('L13','Temple Bar','Visita','Barrio','Centro','Temple Bar, Dublin 2',53.345608,-6.264143,'','Barrio de pubs y música. Animado y caro.'),
 LG('L14','Grafton Street','Visita','Calle comercial','Centro','Grafton Street, Dublin 2',53.341636,-6.260186,'','Calle peatonal con músicos callejeros y luces de Navidad.'),
 LG('L15',"St Stephen's Green",'Visita','Parque','Centro',"St Stephen's Green, Dublin 2",53.336953,-6.259999,'Gratis','Parque victoriano al final de Grafton Street.'),
 LG('L16',"Ha'penny Bridge",'Visita','Puente','Centro',"Ha'penny Bridge, Dublin 1",53.346328,-6.263097,'','Puente peatonal de hierro de 1816.'),
 LG('L17','Jeanie Johnston','Visita','Barco museo','Docklands','Jeanie Johnston Tall Ship, Custom House Quay, Dublin 1',53.347648,-6.246816,'','Réplica de barco de la hambruna, junto al EPIC.'),
 LG('L18','Little Museum of Dublin','Visita','Museo','Centro',"Little Museum of Dublin, 15 St Stephen's Green, Dublin 2",53.339642,-6.258404,'','Historia de Dublín en el siglo XX, visita guiada.'),
 LG('L19','Howth (puerto)','Visita','Excursión corta','Howth','Howth Harbour, Howth, County Dublin',53.388140,-6.070110,'DART','Pueblo pesquero y paseo por el acantilado. DART desde Connolly o Pearse.'),
 LG('L20','O\'Connell Street y GPO','Visita','Calle histórica','Centro','GPO, O\'Connell Street Lower, Dublin 1',53.349445,-6.260350,'','Avenida principal y Oficina de Correos del Alzamiento de 1916.'),
 LG('L21','Custom House','Visita','Edificio histórico','Docklands','Custom House, Custom House Quay, Dublin 1',53.348188,-6.250637,'','Edificio georgiano junto al Liffey.'),
 LG('L22','Famine Memorial','Visita','Monumento','Docklands','Famine Memorial, Custom House Quay, Dublin 1',53.348047,-6.250037,'Gratis','Esculturas en recuerdo de la Gran Hambruna, junto al EPIC.'),
 LG('L23','Samuel Beckett Bridge','Visita','Puente','Docklands','Samuel Beckett Bridge, Dublin',53.347521,-6.241138,'','Puente en forma de arpa sobre el Liffey.'),
 // Comer y beber
 LG('L30','Elephant & Castle (The Mayson)','Restaurante','Americano / europeo','Docklands','The Mayson, 82-83 North Wall Quay, Dublin 1',53.347271,-6.232456,'€€','Planta baja del hotel The Mayson, en los Docklands.'),
 LG('L31','MV Cill Airne','Restaurante','Barco-restaurante','Docklands','MV Cill Airne, North Wall Quay, Dublin 1',53.347071,-6.237960,'€€','Barco amarrado en el Liffey. Solo mayores de 18.'),
 LG('L32','The South Strand (Wetherspoon)','Pub','Pub barato con cocina','Grand Canal Dock','The South Strand, 1 Hanover Quay, Dublin 2',53.344397,-6.238083,'€','Lo más barato de la zona de los Docklands; cocina hasta tarde.','jdwetherspoon.com'),
 LG('L33','The Brazen Head','Pub','Pub histórico con comida y música','Liberties','The Brazen Head, 20 Bridge Street Lower, Dublin 8',53.344933,-6.276332,'€€','El pub más antiguo de Irlanda (1198). Música por la noche. Cerca del Guinness.','brazenhead.com'),
 LG('L34','Leo Burdock','Comida rápida','Fish & chips','Christchurch','Leo Burdock, 2 Werburgh Street, Dublin 8',53.343021,-6.270018,'€','El chipper clásico de Dublín desde 1913. Para llevar.','leoburdock.com'),
 LG('L35','1837 Bar & Brasserie','Restaurante','Cocina irlandesa','Liberties',"Guinness Storehouse, St James's Gate, Dublin 8",53.341809,-6.286716,'€€','Restaurante dentro del Guinness Storehouse.','guinness-storehouse.com'),
 LG('L36',"Gallagher's Boxty House",'Restaurante','Irlandés (boxty)','Temple Bar',"Gallagher's Boxty House, 20-21 Temple Bar, Dublin 2",53.345728,-6.262172,'€€ (≤30 €)','Cocina irlandesa tradicional; especialidad: boxty. Conviene reservar.','boxtyhouse.ie'),
 LG('L37','The Old Storehouse','Pub','Pub con comida y música','Temple Bar','The Old Storehouse, 3 Crown Alley, Dublin 2',53.345176,-6.262646,'€€','Música casi todo el día. No admite reservas: ir pronto.'),
 LG('L38','Porterhouse Temple Bar','Pub','Cervecería con cocina','Temple Bar','Porterhouse Temple Bar, 16-18 Parliament Street, Dublin 2',53.345088,-6.267418,'€€','Primera cervecería artesanal de Dublín (1996). Música en directo.','theporterhouse.ie'),
 LG('L39','The Bank on College Green','Restaurante','Pub-restaurante','Centro','The Bank on College Green, 20-22 College Green, Dublin 2',53.344115,-6.261496,'€€','Antiguo banco victoriano con un interior espectacular.','bankoncollegegreen.com'),
 LG('L40',"Bewley's Grafton Street",'Café','Café histórico','Centro',"Bewley's, 78-79 Grafton Street, Dublin 2",53.341800,-6.260682,'€–€€','Café de 1927 con vidrieras de Harry Clarke. Desayuno o merienda.','bewleys.com'),
 LG('L41','Brother Hubbard North','Café','Brunch','Capel Street','Brother Hubbard, 153 Capel Street, Dublin 1',53.347114,-6.268372,'€€','Brunch de inspiración mediterránea; cola los fines de semana.','brotherhubbard.ie'),
 LG('L42','Beshoff Bros Howth','Comida rápida','Fish & chips','Howth','Beshoff Bros, 12 Harbour Road, Howth, County Dublin',53.387869,-6.069375,'€','Fish & chips frente al puerto de Howth.'),
 LG('L43','The Bloody Stream','Pub','Pub con marisco','Howth','The Bloody Stream, Howth Railway Station, Howth, County Dublin',53.388939,-6.074221,'€€','Pub junto a la estación del DART, con chimenea.'),
 LG('L44','Parnell Street (asiáticos)','Comida rápida','Asiático barato','Norte','Parnell Street, Dublin 1',53.351830,-6.262905,'€','Calle con muchos asiáticos baratos (pho, coreano, chino).'),
 LG('L45','Urban Brewing','Restaurante','Cervecería con cocina','Docklands','Urban Brewing, CHQ Building, Custom House Quay, Dublin 1',53.349152,-6.248229,'€€ (≤30 €)','Cervezas propias en las bóvedas del CHQ, junto al EPIC. Conviene reservar.'),
 LG('L46','The Oval Bar','Pub','Pub victoriano con comida','Centro','The Oval Bar, 78 Middle Abbey Street, Dublin 1',53.348459,-6.260340,'€€','Pub de 1820 junto a O\'Connell Street, famoso por su Irish stew.'),
 LG('L47','Camden Street (zona de bares)','Restaurante','Zona de bares y restaurantes','Camden Street','Camden Street Lower, Dublin 2',53.3365,-6.2655,'€–€€','Calle cercana al hotel con muchos bares y restaurantes donde cenar o tomar algo.'),
 LG('L50',"Mulligan's",'Pub','Pub clásico','Centro',"Mulligan's, 8 Poolbeg Street, Dublin 2",53.346886,-6.255426,'','De las mejores Guinness de Dublín. Sin música ni televisión.','mulligans.ie'),
 LG('L51','The Cobblestone','Pub','Música tradicional','Smithfield','The Cobblestone, 77 North King Street, Dublin 7',53.349808,-6.277836,'','El mejor pub de música trad, junto a Collins Barracks. Sesiones las 7 noches.'),
 LG('L52',"O'Donoghue's",'Pub','Música tradicional','Centro',"O'Donoghue's, 15 Merrion Row, Dublin 2",53.338208,-6.254229,'','Donde empezaron The Dubliners. Música casi todas las noches.'),
 LG('L53',"The Stag's Head",'Pub','Pub victoriano','Centro',"The Stag's Head, 1 Dame Court, Dublin 2",53.343823,-6.263659,'','Uno de los pubs victorianos mejor conservados.'),
 LG('L54','The Long Hall','Pub','Pub victoriano','Centro',"The Long Hall, 51 South Great George's Street, Dublin 2",53.341835,-6.265206,'','Pub clásico de madera y espejos.'),
 LG('L55','The Celt','Pub','Música','Norte','The Celt, Talbot Street, Dublin 1',53.350563,-6.255005,'','Pub con música en directo, cerca de Connolly.'),
 // Transporte (cerca del hotel y puntos clave)
 LG('L65','Harcourt (Luas Verde · Dublin Express · bus)','Transporte','Luas, bus al aeropuerto y autobuses','Harcourt Street','Harcourt Luas Stop, Dublin 2',53.33364,-6.26271,'','Parada del Luas Línea Verde, del Dublin Express 784 al aeropuerto (parada 1074, Charlotte Way) y de varias líneas de Dublin Bus. A unos 150 m del hotel.'),
 LG('L66','Charlemont (Luas Verde)','Transporte','Tranvía (Línea Verde)','Portobello','Charlemont Luas Stop, Dublin 2',53.33073,-6.25869,'','Segunda parada del Luas Verde cerca del hotel, a unos 300 m.'),
 LG('L67','Estación Pearse (DART)','Transporte','Tren / DART','Centro','Pearse Station, Pearse Street, Dublin 2',53.34329,-6.25029,'','DART hacia Howth y hacia el sur (Dalkey, Bray).'),
 LG('L63','Estación Connolly','Transporte','Tren / DART','Centro','Connolly Station, Amiens Street, Dublin 1',53.351976,-6.248481,'','DART a Howth y trenes a otras ciudades.'),
 LG('L60','Luas Spencer Dock','Transporte','Tranvía (Línea Roja)','Docklands','Spencer Dock Luas Stop, Dublin 1',53.348782,-6.237127,'','Parada de la Línea Roja en los Docklands.'),
 LG('L61','Dublin Express (North Wall Quay)','Transporte','Bus al aeropuerto','Docklands','North Wall Quay, Samuel Beckett Bridge, Dublin 1',53.346972,-6.241235,'','Otra parada del Dublin Express 784 hacia el aeropuerto.'),
 LG('L64',"Estación de Luas James's",'Transporte','Tranvía (Línea Roja)','Liberties',"James's Luas Stop, Dublin 8",53.341938,-6.293428,'','Parada del Guinness Storehouse.'),
 LG('L62','Aeropuerto de Dublín','Transporte','Aeropuerto','Aeropuerto','Dublin Airport, County Dublin',53.426080,-6.239120,'',''),
 // Excursiones recomendadas (día completo; coordenadas aproximadas)
 LG('L71','Wicklow Gap','Excursión','Paisaje de montaña','Wicklow','Wicklow Gap, County Wicklow',53.0430,-6.4060,'','Puerto de montaña en Wicklow (coordenadas aproximadas).'),
 LG('L72','Glendalough','Excursión','Monasterio y lagos','Wicklow','Glendalough, County Wicklow',53.0106,-6.3277,'','Conjunto monástico del s. VI, torre redonda y dos lagos.'),
 LG('L73','Kilkenny (castillo)','Excursión','Ciudad medieval','Kilkenny','Kilkenny Castle, Kilkenny',52.6503,-7.2490,'','Castillo y Medieval Mile.')
];

// Consejos, platos y tipos de local (lugares = ids de LUGARES)
const COMER = [
 {tipo:'Consejo',titulo:'🕐 Horarios',texto:'Se come antes que en España: comida de 12:30 a 14:00 y cena de 18:00 a 20:00. Muchas cocinas de pub cierran hacia las 21:00.'},
 {tipo:'Consejo',titulo:'💶 Propinas',texto:'No son obligatorias. Con servicio de mesa, lo normal es un 10–12,5 % si la cuenta no incluye cargo de servicio. En la barra del pub no se deja propina.'},
 {tipo:'Consejo',titulo:'🍺 En el pub',texto:'Se pide y se paga en la barra. A veces la comida también: pregunta «Do you do table service?».'},
 {tipo:'Consejo',titulo:'💧 Agua',texto:'El agua del grifo es buena y gratis: pide «tap water, please».'},
 {tipo:'Consejo',titulo:'🎉 31/12 y 1/01',texto:'En Nochevieja, reservar con tiempo. El 1 de enero es festivo: muchos sitios cierran o abren tarde; confirmar antes de ir.'},
 {tipo:'Consejo',titulo:'💰 Para ahorrar',texto:'Chippers (fish & chips para llevar), Wetherspoon, asiáticos de Parnell Street y supermercados (Tesco, Lidl, Spar) para tentempiés.'},
 {tipo:'Plato',titulo:'Irish stew',texto:'Guiso de cordero o ternera con patata y zanahoria.',lugares:'L46'},
 {tipo:'Plato',titulo:'Fish & chips',texto:'Pescado blanco rebozado con patatas fritas; se aliña con sal y vinagre de malta.',lugares:'L34'},
 {tipo:'Plato',titulo:'Boxty',texto:'Tortita de patata rallada, a menudo rellena. Especialidad de Gallagher\'s.',lugares:'L36'},
 {tipo:'Plato',titulo:'Seafood chowder',texto:'Sopa cremosa de marisco, servida con pan de soda.'},
 {tipo:'Plato',titulo:'Dublin coddle',texto:'Guiso dublinés de salchichas, bacon y patata.'},
 {tipo:'Plato',titulo:'Beef & Guinness pie',texto:'Pastel de ternera guisada con Guinness.'},
 {tipo:'Plato',titulo:'Full Irish breakfast',texto:'Huevos, bacon, salchichas, black y white pudding, alubias y tomate.'},
 {tipo:'Plato',titulo:'Postres',texto:'Sticky toffee pudding, apple crumble, scones con mermelada y nata.'},
 {tipo:'Plato',titulo:'Para beber',texto:'Guinness, Irish coffee, whiskey irlandés (Jameson, Powers) y sidra.'},
 {tipo:'Local',titulo:'Cerca del hotel (Camden Street)',texto:'Calle con muchos bares y restaurantes a pocos minutos a pie del hotel.',lugares:'L47'},
 {tipo:'Local',titulo:'Gastropub',texto:'Comida casera de pub, entre 15 y 25 € el plato. La opción más habitual.',lugares:'L33,L37,L38'},
 {tipo:'Local',titulo:'Pub con música tradicional',texto:'Para después de cenar. La música suele empezar a partir de las 21:00.',lugares:'L51,L52,L55'},
 {tipo:'Local',titulo:'Pub clásico',texto:'Para una pinta tranquila en un pub con historia.',lugares:'L50,L53,L54'},
 {tipo:'Local',titulo:'Chipper',texto:'Fish & chips para llevar, unos 10–15 €.',lugares:'L34,L42'},
 {tipo:'Local',titulo:'Café / brunch',texto:'Desayunos tardíos, bollos y café.',lugares:'L40,L41'},
 {tipo:'Local',titulo:'Barato',texto:'Cadena de pubs Wetherspoon y asiáticos de Parnell Street.',lugares:'L32,L44'}
];

// Transporte público (sin horarios: se consultan en la app TFI Go, luas.ie o dublinbus.ie)
const TRANSPORTE = [
 {t:'🎫 Leap Card y billetes', l:[
  'La Leap Card sirve en Luas, Dublin Bus y DART. Se «toca» al subir (y, en el Luas y el DART, también al bajar).',
  'Con Leap, los viajes hechos en menos de 90 minutos cuestan 2 € en total; el tope diario es de 6 €.',
  'Leap Visitor (para turistas): 8 € (24 h), 18 € (72 h) o 24 € (7 días). Tarjeta Leap normal: se compra en tiendas con el logo Leap.',
  'El Dublin Express y el Aircoach NO admiten Leap: se paga a parte.']},
 {t:'✈️ Aeropuerto ⇄ hotel', l:[
  '🚌 Dublin Express 784 (la más cómoda): hay parada en «Harcourt Luas» (parada 1074, Charlotte Way/Camden Street), a unos 150 m del hotel. Desde unos 9 € la ida; se compra online o al conductor. No admite Leap.',
  '🚌 Aircoach 700 (24 h): para en Leeson Street Lower y Kildare Street, a unos 10–15 min a pie del hotel. De vuelta al aeropuerto sale desde St Stephen\'s Green.',
  '🚌 Dublin Bus 16: la opción más barata (admite Leap), pero más lenta; para en O\'Connell Street y sigue hacia el sur. Comprobar la parada más cercana al hotel en la app TFI Go.',
  '🚕 Taxi: unos 30–45 €, mejor desde la cola oficial de la terminal.']},
 {t:'🚋 Luas (tranvía)', l:[
  'Línea Verde: la parada Harcourt está a unos 150 m del hotel (Charlemont, a unos 300 m).',
  'Hacia el centro: St Stephen\'s Green, Dawson, Trinity, Westmoreland y O\'Connell GPO (junto a Abbey Street, donde conecta con la Línea Roja).',
  'Línea Roja (Docklands, Smithfield, Museum, Guinness): cambio en Abbey Street. Para el Guinness Storehouse, parada James\'s.']},
 {t:'🚌 Dublin Bus', l:[
  'Cerca del hotel paran varias líneas en Adelaide Road y en Charlotte Way/Harcourt Street (según luas.ie: 14, 15, 44, 61, 74…). Los números pueden cambiar: confirmar en la app TFI Go.',
  'Se paga con Leap o con monedas exactas (el conductor no da cambio).',
  'Al pedir parada, pulsar el botón y subir por la puerta delantera.']},
 {t:'🚆 DART y tren', l:[
  'Pearse Station (a unos 1,6 km del hotel) y Connolly: DART a Howth y hacia el sur (Dalkey, Bray).',
  'Howth: DART desde Pearse o Connolly hasta la estación de Howth; paseo por el puerto y el acantilado.',
  'Kilkenny: tren desde Heuston Station (en torno a hora y media).']},
 {t:'🏞️ Excursiones de un día', l:[
  'Wicklow + Glendalough + Kilkenny: lo más cómodo es un tour organizado desde el centro (suele costar unos 40–45 € por persona). Elegir uno con cancelación gratuita.',
  'Por libre: a Glendalough hay un autobús (St Kevin\'s) desde Dublín, pero comprobar si funciona en invierno; a Kilkenny, tren desde Heuston.']},
 {t:'🧭 Consejos', l:[
  'App TFI Go (gratuita): horarios en tiempo real de bus, Luas y DART, y compra de billetes.',
  'Tarifas y horarios cambian: comprobarlos en tfi.ie, luas.ie, dublinbus.ie y dublinexpress.ie antes de ir.',
  'Es una ciudad muy andable: el centro (Grafton Street, Trinity, Temple Bar) está a unos 15–20 min a pie del hotel.']}
];

const INFO = [
 {s:'Hotel',d:'Nombre',v:'Kilronan House (B&B)'},
 {s:'Hotel',d:'Dirección',v:'70 Adelaide Road, Dublin 2, D02 H316'},
 {s:'Hotel',d:'Teléfono',v:'+353 1 475 5266'},
 {s:'Hotel',d:'Web',v:'kilronanhouse.com'},
 {s:'Emergencias',d:'Teléfono',v:'112 o 999'},
 {s:'Útil',d:'Enchufe',v:'Tipo G (británico): llevar adaptador'},
 {s:'Útil',d:'Tiempo',v:'Media de diciembre 5,6 °C, lluvia frecuente. Anochece pronto: llevar paraguas e impermeable'},
 {s:'Útil',d:'Moneda',v:'Euro'}
];

const FRASES = [
 ['Básicas','Hola / Buenos días','Hello / Good morning','jelóu / gud mórnin'],
 ['Básicas','Por favor','Please','pliis'],
 ['Básicas','Gracias / Muchas gracias','Thanks / Thank you very much','zanks / zánkiu véri mach'],
 ['Básicas','Perdone (para llamar la atención)','Excuse me','exkiús mi'],
 ['Básicas','Lo siento','Sorry','sóri'],
 ['Básicas','No hablo bien inglés',"I don't speak English very well",'ai dóunt spiik ínglish véri uél'],
 ['Básicas','¿Puede hablar más despacio, por favor?','Could you speak more slowly, please?','kud iu spiik mor slóuli, pliis'],
 ['Básicas','¿Puede repetirlo?','Could you say that again?','kud iu sei dat agén'],
 ['Básicas','¿Habla español?','Do you speak Spanish?','du iu spiik spánish'],
 ['Básicas','¿Dónde está el baño?','Where are the toilets?','uér ar de tóilets'],
 ['Restaurante y pub','Mesa para tres, por favor','A table for three, please','a téibol for zrii, pliis'],
 ['Restaurante y pub','Tenemos una reserva a nombre de…','We have a booking under the name…','ui jav a búking ánder de néim'],
 ['Restaurante y pub','¿Podemos ver la carta?','Could we see the menu, please?','kud ui sii de méniu, pliis'],
 ['Restaurante y pub','¿Qué nos recomienda?','What would you recommend?','uót uúd iu rekoménd'],
 ['Restaurante y pub','Tres pintas de Guinness, por favor','Three pints of Guinness, please','zrii páints of Gínes, pliis'],
 ['Restaurante y pub','Media pinta','A half pint / A glass','a jaf páint / a glas'],
 ['Restaurante y pub','Agua del grifo, por favor','Tap water, please','tap uóter, pliis'],
 ['Restaurante y pub','¿Atienden en mesa?','Do you do table service?','du iu du téibol sérvis'],
 ['Restaurante y pub','¿Hasta qué hora sirven comida?','Until what time do you serve food?','antíl uót táim du iu serv fud'],
 ['Restaurante y pub','Soy alérgico a…',"I'm allergic to…",'aim alérllik tu'],
 ['Restaurante y pub','La cuenta, por favor','Could we have the bill, please?','kud ui jav de bil, pliis'],
 ['Restaurante y pub','¿Puedo pagar con tarjeta?','Can I pay by card?','kan ai pei bai kard'],
 ['Restaurante y pub','Estaba todo buenísimo','That was delicious, thank you','dat uós dilíshos, zánkiu'],
 ['Transporte','¿Dónde está la parada del Luas?','Where is the Luas stop?','uér is de Lúas stop'],
 ['Transporte','¿Este tranvía va a…?','Does this tram go to…?','das dis tram gou tu'],
 ['Transporte','Un billete a…, por favor','A ticket to…, please','a tíket tu… pliis'],
 ['Transporte','¿Dónde me bajo para…?','Where do I get off for…?','uér du ai get of for'],
 ['Transporte','A Kilronan House, 70 Adelaide Road, por favor (taxi)','To Kilronan House, 70 Adelaide Road, please','tu Kilrónan Jaus, séventi Édeleid Roud, pliis'],
 ['Transporte','Al aeropuerto, por favor','To the airport, please','tu di érport, pliis'],
 ['Transporte','¿Cuánto cuesta?','How much is it?','jau mach is it'],
 ['Hotel','Tenemos una reserva','We have a reservation','ui jav a reservéishon'],
 ['Hotel','Necesitamos una cama doble y una individual','We need one double bed and one single bed','ui niid uan dábol bed and uan sínguel bed'],
 ['Hotel','¿Podemos dejar las maletas aquí?','Can we leave our luggage here?','kan ui liiv áuar láguich jir'],
 ['Hotel','¿A qué hora es el desayuno?','What time is breakfast?','uót táim is brékfast'],
 ['Hotel','¿Cuál es la contraseña del wifi?',"What's the wifi password?",'uóts de uáifai pásword'],
 ['Compras','Solo estoy mirando, gracias',"I'm just looking, thanks",'aim yast lúkin, zanks'],
 ['Compras','¿Tiene una talla más grande / pequeña?','Do you have a bigger / smaller size?','du iu jav a bíguer / smóler sais'],
 ['Compras','Me lo llevo',"I'll take it",'ail teik it'],
 ['Emergencias','Necesito ayuda','I need help','ai niid jelp'],
 ['Emergencias','Llame a una ambulancia','Please call an ambulance','pliis kol an ámbiulans'],
 ['Emergencias','¿Dónde está la farmacia más cercana?','Where is the nearest pharmacy (chemist)?','uér is de nírest fármasi (kémist)'],
 ['Emergencias','He perdido mi cartera / móvil',"I've lost my wallet / phone",'aiv lost mai uólet / foun'],
 ['Emergencias','Me he perdido',"I'm lost",'aim lost'],
 ['Irlandés coloquial','¡Salud! (brindis, en gaélico)','Sláinte!','sláancha'],
 ['Irlandés coloquial','Estupendo / bien (muy irlandés)','Grand','grand'],
 ['Irlandés coloquial','¿Qué tal? / ¿Qué se cuenta?',"What's the craic?",'uóts de krak'],
 ['Irlandés coloquial','Buen ambiente, diversión','Good craic','gud krak'],
 ['Irlandés coloquial','Gracias (informal)','Cheers','chiirs'],
 ['Irlandés coloquial','Una ronda (invitar a todos)',"It's my round",'its mai raund'],
 ['Irlandés coloquial','Bienvenidos (gaélico)','Fáilte','fólcha']
].map(f=>({categoria:f[0],es:f[1],en:f[2],pronunciacion:f[3]}));
