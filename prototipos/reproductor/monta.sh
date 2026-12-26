#!/bin/sh
# Uso: sh prototipos/reproductor/monta.sh <carpeta>. Copia la app de la versión de Claude y le añade el prototipo.
set -e
d=$(dirname "$0"); python3 "$d/../../herramientas/version_claude.py" "$1"; cp "$d/reproductor.js" "$1/"
python3 - "$1/index.html" <<'P'
import sys,re
p=sys.argv[1];s=open(p,encoding='utf-8').read()
s=re.sub(r'<title>.*?</title>','<title>Reproductor compacto: 3 diseños</title>',s,count=1)
s=s.replace('</title>',"</title>\n<script>try{localStorage.setItem('aula-fuerza-giro','1')}catch(e){}</script>",1)
i=s.rindex('</body>');s=s[:i]+"<script src=\"reproductor.js\"></script>\n"+s[i:]
open(p,'w',encoding='utf-8').write(s)
P
