"""Genera los iconos de la PWA (trébol blanco sobre verde Irlanda)."""
from PIL import Image, ImageDraw
import sys, os

def icono(tam, ruta, margen_seguro=False):
    s = 4  # supermuestreo para bordes suaves
    T = tam * s
    im = Image.new("RGBA", (T, T), (22, 155, 98, 255))
    d = ImageDraw.Draw(im)
    esc = 0.78 if margen_seguro else 1.0  # iconos "maskable": dibujo dentro de la zona segura
    cx, cy = T / 2, T * 0.47
    r = T * 0.15 * esc
    off = T * 0.135 * esc
    blanco = (255, 255, 255, 255)
    for dx, dy in [(0, -off), (-off * 0.95, off * 0.55), (off * 0.95, off * 0.55)]:
        d.ellipse([cx + dx - r, cy + dy - r, cx + dx + r, cy + dy + r], fill=blanco)
    d.ellipse([cx - r * 0.6, cy - r * 0.6, cx + r * 0.6, cy + r * 0.6], fill=blanco)
    w = T * 0.028 * esc
    d.line([(cx, cy + off * 0.6), (cx + T * 0.07 * esc, cy + T * 0.33 * esc)], fill=blanco, width=int(w * 2))
    im.resize((tam, tam), Image.LANCZOS).save(ruta)

out = sys.argv[1] if len(sys.argv) > 1 else "."
icono(192, os.path.join(out, "icon-192.png"))
icono(512, os.path.join(out, "icon-512.png"))
icono(512, os.path.join(out, "icon-maskable-512.png"), margen_seguro=True)
icono(180, os.path.join(out, "apple-touch-icon.png"))
print("iconos ok")
