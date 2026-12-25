"""Escáner: lee un código de barras con una cámara simulada y completa el alimento con Open Food Facts (también simulado)."""

import io
import json

from PIL import Image, ImageDraw
from playwright.sync_api import sync_playwright

from comun import *

URL, _ = servir()
COD = "8480000106995"


def ean(c):
    """dibuja un EAN-13 sobre fondo blanco"""
    L = "0001101 0011001 0010011 0111101 0100011 0110001 0101111 0111011 0110111 0001011".split()
    P = "LLLLLL LLGLGG LLGGLG LLGGGL LGLLGG LGGLLG LGGGLL LGLGLG LGLGGL LGGLGL".split()
    R = ["".join("10"[int(b)] for b in x) for x in L]
    G = [x[::-1] for x in R]
    izq = "".join((L if p == "L" else G)[int(d)] for p, d in zip(P[int(c[0])], c[1:7]))
    bits = "101" + izq + "01010" + "".join(R[int(d)] for d in c[7:]) + "101"
    im = Image.new("RGB", (640, 480), "#d8d4cc")
    d = ImageDraw.Draw(im)
    d.rectangle((120, 130, 520, 350), fill="white")
    for i, b in enumerate(bits):
        if b == "1":
            d.rectangle((178 + i * 3, 160, 180 + i * 3, 320), fill="black")
    b = io.BytesIO()
    im.save(b, "JPEG", quality=92)
    return b.getvalue()


vid = TMP / "codigo.mjpeg"
vid.write_bytes(ean(COD) * 30)
BASE = {"product_name_es": "Leche sin lactosa", "brands": "Hacendado, Mercadona", "serving_quantity": 250, "nutriments": {"proteins_100g": 3.1, "carbohydrates_100g": 4.6, "fat_100g": 3.6, "energy-kcal_100g": 63}}
off = {"r": (200, {"status": 1, "product": BASE}), "urls": []}
errs = []


def ficha(route):
    off["urls"].append(route.request.url)
    if off["r"] is None:
        return route.abort()
    s, j = off["r"]
    route.fulfill(status=s, body=json.dumps(j), content_type="application/json", headers={"access-control-allow-origin": "*"})


with sync_playwright() as p:
    b = p.chromium.launch(args=["--use-fake-device-for-media-stream", "--use-fake-ui-for-media-stream", f"--use-file-for-fake-video-capture={vid}"])

    def abre(permiso=True):
        c = b.new_context(**MOVIL, timezone_id="Europe/Madrid", device_scale_factor=1.5, permissions=["camera"] if permiso else [])
        if not permiso:
            c.add_init_script("navigator.mediaDevices.getUserMedia=()=>Promise.reject(new DOMException('x','NotAllowedError'))")
        c.route("https://world.openfoodfacts.org/**", ficha)
        g = c.new_page()
        g.set_default_timeout(8000)
        g.on("pageerror", lambda e: errs.append(str(e)))
        g.goto(URL)
        g.tap("#t-dieta")
        g.tap('[data-die="x"]')
        g.wait_for_timeout(400)
        return g

    datos = lambda g: {k: v for k, v in json.loads(g.evaluate("localStorage['aula-fuerza-pend-v1']||'{}'")).items() if v}
    g = abre()
    ok("el lector no se carga hasta que hace falta", g.evaluate("!window.ZXingWASM"))
    g.tap("[data-plscan]")
    g.wait_for_selector("#pl-form", timeout=15000)
    ok("lee el código y lo busca", COD in off["urls"][0] and "product_name" in off["urls"][0], off["urls"][0])
    ok("apaga la cámara", g.evaluate("!document.querySelector('#es-v')"))
    ok("rellena la ficha", [g.input_value(f'[data-plc="{k}"]') for k in "n012"] == ["Leche sin lactosa Hacendado", "3,1", "4,6", "3,6"])
    ok("sin aviso si cuadra", "Compáralos" in g.inner_text("#pl-form") and not g.locator("#pl-form p.pl-av").first.inner_text())
    g.screenshot(path=CAP / "es_ficha.png")
    g.tap("#mo-pie [type=submit]")
    ok("va al plato con su ración", g.input_value('[data-plg="0"]') == "250" and "Leche sin lactosa" in g.inner_text("#pl-pl"))
    al = [v for k, v in datos(g).items() if "alimento-" in k]
    ok("se guarda con su código", len(al) == 1 and al[0]["c"] == COD, al)
    n = len(off["urls"])
    g.tap("[data-plmas]")
    g.tap("[data-plscan]")
    g.wait_for_function("document.querySelector('[data-plg=\"0\"]')&&document.querySelector('[data-plg=\"0\"]').value==='350'", timeout=15000)
    ok("la segunda vez lo reconoce sin conexión", len(off["urls"]) == n)

    # sin permiso: se escribe el número
    g = abre(False)
    g.tap("[data-plscan]")
    g.wait_for_timeout(300)
    ok("sin permiso lo explica", "permiso" in g.inner_text("#es-msg") and not g.is_visible(".pl-cam"))
    g.fill("#es-n", "8480000106994")
    g.tap("#es-form button")
    ok("rechaza un código mal escrito", "no es correcto" in g.inner_text("#es-msg"))

    def a_mano(c="8480000106995"):
        g.fill("#es-n", c)
        g.tap("#es-form button")
        g.wait_for_timeout(300)

    off["r"] = None
    a_mano()
    ok("sin conexión lo dice", "Revisa la conexión" in g.inner_text("#es-msg") and g.is_visible("#es-msg [data-plscan]"), g.inner_text("#es-msg"))
    off["r"] = (404, {"status": 0})
    a_mano()
    ok("si no está, se crea a mano", "no está en Open Food Facts" in g.inner_text("#pl-form") and g.input_value('[data-plc="n"]') == "")
    g.tap(".mo-atras")
    ok("la flecha vuelve a la lista", g.is_visible("#pl-tx"))
    g.tap("[data-plscan]")
    off["r"] = (200, {"status": 1, "product": {**BASE, "nutriments": {**BASE["nutriments"], "energy-kcal_100g": 250}}})
    a_mano("8480000106995 ")
    ok("avisa si no cuadran las calorías", "250 kcal" in g.inner_text("#pl-form") and "suman 63" in g.inner_text("#pl-form"))
    g.tap(".mo-atras")
    g.tap("[data-plscan]")
    off["r"] = (200, {"status": 1, "product": {"product_name": "<img src=x onerror=alert(1)>", "nutriments": {"proteins_100g": "7"}}})
    a_mano()
    ok("pide lo que falta", "faltan datos" in g.inner_text("#pl-form") and [g.input_value(f'[data-plc="{k}"]') for k in "012"] == ["7", "", ""] and g.locator("#anadir img").count() == 0)
    b.close()

    # la pantalla con la cámara encendida
    b = p.chromium.launch(args=["--use-fake-device-for-media-stream", "--use-fake-ui-for-media-stream"])
    g = abre()
    g.tap("[data-plscan]")
    g.wait_for_timeout(1500)
    ok("la cámara se ve", g.evaluate("document.querySelector('#es-v').videoWidth>0"))
    g.screenshot(path=CAP / "es_camara.png")
    g.evaluate("window.pista=document.querySelector('#es-v').srcObject.getTracks()[0]")
    g.tap(".mo-atras")
    ok("al volver se apaga", g.evaluate("window.pista.readyState") == "ended")
    b.close()
ok("sin errores de JavaScript", not errs, errs)
