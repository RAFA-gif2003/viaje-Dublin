# Copia las pestañas Programa y Checklist de la hoja de Google a datos_familia.json.
# Uso: python3 desde_hoja.py programa.json checklist.json
# Cada .json es la respuesta de "get_values" del conector de Google Sheets
# (rangos Programa!A1:J200 y Checklist!A1:C100): {"values": [[cabecera...], [fila...], ...]}
import json, os, sys, datetime
AQUI=os.path.dirname(os.path.abspath(__file__)); F=os.path.join(AQUI,'datos_familia.json')
def filas(ruta, cab):
    v=json.load(open(ruta,encoding='utf-8')); v=v.get('values',v)
    assert [c.strip().lower() for c in v[0][:len(cab)]]==cab, ('Cabecera inesperada',v[0])
    return [dict(zip(cab,(list(r)+['']*len(cab))[:len(cab)])) for r in v[1:] if r and str(r[0]).strip()]
d=json.load(open(F,encoding='utf-8'))
prog=filas(sys.argv[1],['id','fecha','hora','actividad','lugar','tipo','estado','precio','notas','ambiente'])
chk=filas(sys.argv[2],['tarea','responsable','hecho'])
ids=[p['id'] for p in prog]; assert len(ids)==len(set(ids)), 'ids repetidos'
for p in prog: datetime.date.fromisoformat(p['fecha'])
d['programa']=prog; d['checklist']=chk
d['actualizado']=datetime.date.today().strftime('%d/%m/%Y')
json.dump(d,open(F,'w',encoding='utf-8'),ensure_ascii=False,indent=1)
print(len(prog),'actividades y',len(chk),'tareas copiadas. Ahora: python3 crear.py')
