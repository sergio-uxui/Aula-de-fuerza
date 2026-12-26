"""Genera, desde public/, los archivos de la versión que vive en Claude: sin Supabase, sin icono ni modo sin conexión.

Uso: python herramientas/version_claude.py <carpeta de salida>
"""

import pathlib
import re
import shutil
import sys

WEB = pathlib.Path(__file__).resolve().parent.parent / "public"
SALIDA = pathlib.Path(sys.argv[1])
SALIDA.mkdir(parents=True, exist_ok=True)
for f in ("ejercicios.js", "sim.js", "movimiento.js", "cuerpo.js", "camara.js", "plan.js", "registro.js", "inicio.js", "rutinas.js", "dieta.js", "alimentos.js", "plato.js"):
    shutil.copy(WEB / f, SALIDA / f)

h = (WEB / "index.html").read_text(encoding="utf-8")
sobra = [
    r'<meta name="(?:description|robots|theme-color|mobile-web-app-capable|apple-mobile-web-app-[a-z-]+)"[^>]*>\n',
    r'<link rel="(?:manifest|icon|apple-touch-icon)"[^>]*>\n',
    r'<script src="/(?:config|nube|escaner|app)\.js"></script>\n',
]
for patron in sobra:
    h, n = re.subn(patron, "", h)
    assert n, "No aparece en index.html: " + patron
BUSCA = (
    "App de entrenamiento en español con rutinas propias, biblioteca de ejercicios con un muñeco animado que enseña palancas "
    "y músculos, plan de 6 microciclos y descarga, registro de series, dieta con macros por comida, peso corporal y un inicio con los avances. "
    "Parecida a un diario de gimnasio con simulador de biomecánica."
)
titulo = "<title>Aula de fuerza</title>\n"
assert h.count(titulo) == 1
h = h.replace(titulo, titulo + f'<meta name="claude:search" content="{BUSCA}">\n')
(SALIDA / "index.html").write_text(h, encoding="utf-8")
print("Listo en", SALIDA)
