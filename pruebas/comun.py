"""Lo que comparten las pruebas: un servidor con la carpeta public/, y contar aciertos y fallos.

La app se sirve con config.js vacío, así ninguna prueba toca la base de datos real.
"""

import atexit
import http.server
import pathlib
import sys
import tempfile
import threading

RAIZ = pathlib.Path(__file__).resolve().parent.parent
CAP = RAIZ / "pruebas" / ".capturas"  # capturas de pantalla para revisar a ojo; no se suben
CAP.mkdir(exist_ok=True)
TMP = pathlib.Path(tempfile.mkdtemp())
MOVIL = dict(viewport={"width": 393, "height": 760}, is_mobile=True, has_touch=True)
fallos = []


def servir(config="window.AULA_SUPABASE={url:'',key:''};", sin_conexion=False):
    """Arranca un servidor local y devuelve (dirección, función para pararlo)."""

    class Manejador(http.server.SimpleHTTPRequestHandler):
        def __init__(self, *a, **k):
            super().__init__(*a, directory=str(RAIZ / "public"), **k)

        def do_GET(self):
            ruta = self.path.split("?")[0]
            if ruta == "/config.js":
                cuerpo = config.encode()
                self.send_response(200)
                self.send_header("Content-Type", "text/javascript")
                self.send_header("Content-Length", str(len(cuerpo)))
                self.end_headers()
                self.wfile.write(cuerpo)
            elif ruta in ("/", "/index.html"):
                # sin tarjeta gráfica el 3D va lento y altera los gestos: aquí el muñeco se pinta plano. giro.py sí prueba el 3D
                t = (RAIZ / "public" / "index.html").read_text(encoding="utf-8")
                marca = '<script src="sim.js"></script>'
                assert marca in t
                cuerpo = t.replace(marca, marca + "<script>SIM.plana=true</script>").encode()
                self.send_response(200)
                self.send_header("Content-Type", "text/html; charset=utf-8")
                self.send_header("Content-Length", str(len(cuerpo)))
                self.end_headers()
                self.wfile.write(cuerpo)
            elif ruta == "/sw.js" and not sin_conexion:
                self.send_error(404)  # la copia sin conexión solo se activa en la prueba que la necesita
            else:
                super().do_GET()

        def log_message(self, *a):
            pass

    s = http.server.ThreadingHTTPServer(("localhost", 0), Manejador)
    threading.Thread(target=s.serve_forever, daemon=True).start()

    def parar():
        s.shutdown()
        s.server_close()

    return f"http://localhost:{s.server_port}/", parar


def ok(nombre, bien, detalle=""):
    print("OK  " if bien else "MAL ", nombre, "" if bien and not str(detalle) else detalle)
    if not bien:
        fallos.append(nombre)


def _fin():
    import os

    if fallos:
        print(f"\n{len(fallos)} fallo(s): " + ", ".join(fallos))
        sys.stdout.flush()
        os._exit(1)


atexit.register(_fin)
