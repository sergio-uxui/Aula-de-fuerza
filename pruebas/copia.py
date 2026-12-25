"""Tus datos: los de versiones anteriores se conservan, la copia CSV los recupera y la app abre sin conexión."""

import json

from playwright.sync_api import sync_playwright

from comun import *

URL, parar = servir(sin_conexion=True)
VIEJOS = {
    "series/p1-1-1_jalon": {
        "d": "2026-12-24",
        "ex": "jalon",
        "sets": [{"kg": 41, "r": 10}, {"kg": 41, "r": 10}],
        "nota": "bien",
        "run": 1,
        "m": 1,
        "s": 1,
    },
    "series/2026-12-20_pendular": {"d": "2026-12-20", "ex": "pendular", "sets": [{"kg": 60, "r": 8}], "nota": ""},
    "ajustes/comida-2026-12-18": {"v": 1},
    "ajustes/alimento-2": {"n": "Barrita; \"mía\"", "q": [30.5, 40, 10], "u": 60},
    "ajustes/plato-1": {"n": "Tostada", "l": [{"a": "barra", "g": 60}, {"n": "Barrita", "q": [30.5, 40, 10], "u": 60, "g": 60}]},
    "ajustes/dieta-2026-12-26": {"p": 2, "t": "d", "m": [{"v": 1, "o": [], "t": "d", "l": [{"a": "huevo", "g": 110}]}, {"v": 0, "o": []}, {"v": 0, "o": []}, {"v": 0, "o": []}, {"v": 0, "o": []}], "x": [{"a": "cerveza", "g": 200}]},
    "ajustes/dieta-2026-12-22": {"p": 1, "t": "e", "m": [{"v": 1, "o": [1, 0, 1], "t": "e"}, {"v": 2, "o": [], "t": "e"}, {"v": 0, "o": []}, {"v": 0, "o": []}, {"v": 0, "o": []}]},
    "peso/2026-12-23": {"d": "2026-12-23", "kg": 82.4},
}
errs = []
with sync_playwright() as p:
    b = p.chromium.launch()
    c = b.new_context(**MOVIL, accept_downloads=True)
    pg = c.new_page()
    pg.on("pageerror", lambda e: errs.append(str(e)))
    pg.on("dialog", lambda d: d.accept())
    datos = lambda: json.loads(pg.evaluate("localStorage['aula-fuerza-pend-v1']||'{}'"))
    pg.goto(URL + "icon-192.png")
    # tal como los dejaba una versión antigua, con ajustes de pantalla que ya no existen
    pg.evaluate(
        """o => {
          localStorage['aula-fuerza-pend-v1'] = JSON.stringify(o);
          localStorage['aula-fuerza-pend-v1-ui'] = JSON.stringify({sec:'peso', range:'all', metric:'vol'});
          localStorage['aula-fuerza-v1'] = JSON.stringify({tab:'registro', ex:'katana', day:'brazo', known:{}, read:{}, missed:[], best:3});
        }""",
        VIEJOS,
    )
    pg.goto(URL + "#entreno")
    pg.wait_for_timeout(1500)
    pg.tap('.pl-list [data-pls="1"]')
    pg.wait_for_timeout(300)
    pg.locator("#strip button").first.tap()
    pg.wait_for_timeout(200)
    campos = [x.input_value() for x in pg.locator(".rg-row input").all()]
    ok("se ven las series antiguas", campos == ["41", "10", "41", "10"], campos)
    ok("abrir la app no cambia los datos", datos() == VIEJOS)

    menu = lambda: (pg.evaluate("document.querySelector('[data-menu]').click()"), pg.wait_for_timeout(300))
    menu()
    with pg.expect_download() as d:
        pg.tap("#dl-btn")
    d.value.save_as(TMP / "copia.csv")
    pg.evaluate("localStorage.clear()")
    pg.reload()
    pg.wait_for_timeout(400)
    ok("sin datos antes de recuperar", datos() == {})
    menu()
    pg.set_input_files("#up-file", TMP / "copia.csv")
    pg.wait_for_timeout(500)
    ok("la copia lo recupera todo igual", datos() == VIEJOS)

    pg.wait_for_timeout(1000)
    parar()
    c.set_offline(True)
    pg.reload()
    pg.wait_for_timeout(800)
    pg.evaluate("document.querySelector('#t-entreno').click()")
    pg.tap('.pl-list [data-pls="2"]')
    pg.wait_for_timeout(300)
    ok("sin conexión se puede entrenar", pg.is_visible("#logbox"), pg.inner_text("#dt-t"))
    b.close()
ok("sin errores de JavaScript", not errs, errs)
