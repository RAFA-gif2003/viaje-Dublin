# Datos de la app de la familia (/familia/). Se editan en datos_familia.json
# (o con desde_hoja.py a partir de la hoja de Google). No llevan claves.
import json, os
_F=os.path.join(os.path.dirname(os.path.abspath(__file__)),'datos_familia.json')
DATOS=json.load(open(_F,encoding='utf-8'))
