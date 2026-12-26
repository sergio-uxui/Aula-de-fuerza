"""Deslizar a la derecha para volver, sin molestar al scroll ni a la barra de la animación."""

from comun import *

URL, _ = servir()
from playwright.sync_api import sync_playwright

errs = []
with sync_playwright() as p:
    b = p.chromium.launch()
    c = b.new_context(viewport={"width": 393, "height": 760}, is_mobile=True, has_touch=True, device_scale_factor=2)
    pg = c.new_page()
    pg.on("pageerror", lambda e: errs.append(str(e)))
    cd = c.new_cdp_session(pg)
    pg.goto(URL + "#entreno")
    pg.wait_for_timeout(300)

    def sw(x0, y0, x1, y1, n=12, ms=16, hold=0, shot=None):
        cd.send("Input.dispatchTouchEvent", {"type": "touchStart", "touchPoints": [{"x": x0, "y": y0}]})
        for i in range(1, n + 1):
            cd.send(
                "Input.dispatchTouchEvent",
                {"type": "touchMove", "touchPoints": [{"x": x0 + (x1 - x0) * i / n, "y": y0 + (y1 - y0) * i / n}]},
            )
            pg.wait_for_timeout(ms)
        if shot:
            pg.screenshot(path=shot)
        pg.wait_for_timeout(hold)
        cd.send("Input.dispatchTouchEvent", {"type": "touchEnd", "touchPoints": []})
        pg.wait_for_timeout(900)

    vis = lambda: pg.evaluate("[...document.querySelectorAll('[data-view]')].find(v=>!v.hidden).id")
    tr = lambda: pg.evaluate("document.querySelector('#v-ejercicio').style.transform+document.body.className")
    J = pg.evaluate
    op = lambda s=1: (pg.locator(f'.pl-list [data-pls="{s}"]').tap(), pg.wait_for_timeout(300))
    J("scrollTo(0,150)")
    op()
    sw(30, 600, 300, 610, shot=CAP / "g1.png")
    ok("deslizar vuelve", vis() == "v-entreno", f"{J('scrollY')} [{tr()}]")
    op()
    ok("reabre limpio", vis() == "v-ejercicio" and "translate" not in tr())
    sw(30, 600, 110, 600, hold=200)
    ok("corto no vuelve", vis() == "v-ejercicio", tr())
    sw(20, 600, 120, 600, n=4, ms=8)
    ok("rápido vuelve", vis() == "v-entreno")
    op()
    sw(200, 650, 205, 300)
    ok("vertical hace scroll", vis() == "v-ejercicio" and J("scrollY") > 100, J("scrollY"))
    J("scrollTo(0,0)")
    r = pg.locator("#rep").bounding_box()
    sw(r["x"] + 10, r["y"] + r["height"] / 2, r["x"] + r["width"] - 20, r["y"] + r["height"] / 2)
    ok("la barra no vuelve", vis() == "v-ejercicio", pg.input_value("#rep"))
    sw(340, 600, 60, 600)
    ok("hacia la izquierda no", vis() == "v-ejercicio")
    f = pg.locator(".rg-row input")
    f.nth(0).tap()
    f.nth(0).fill("41")
    f.nth(1).tap()
    f.nth(1).fill("10")
    sw(20, 300, 300, 300)  # sobre el muñeco solo se vuelve desde el borde: en el resto, se gira
    ok("guarda al volver", vis() == "v-entreno" and '"r":10' in J("localStorage['aula-fuerza-pend-v1']"))
    op()
    pg.reload()
    pg.wait_for_timeout(500)
    sw(30, 600, 300, 600)
    ok("tras recargar", vis() == "v-entreno")
    pg.tap("#t-biblioteca")
    pg.locator(".ecard").nth(3).tap()
    pg.wait_for_timeout(300)
    sw(30, 600, 300, 600)
    ok("desde biblioteca", vis() == "v-biblioteca")
    b.close()
ok("sin errores de JavaScript", not errs, errs)
