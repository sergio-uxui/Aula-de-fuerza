"""La nota plegada: se guarda, no se pierde al plegar y se ve si ya hay una."""

from comun import *

URL, _ = servir()
from playwright.sync_api import sync_playwright

errs = []
with sync_playwright() as p:
    b = p.chromium.launch()
    pg = b.new_context(viewport={"width": 393, "height": 760}, is_mobile=True, has_touch=True, device_scale_factor=1.5).new_page()
    pg.on("pageerror", lambda e: errs.append(str(e)))
    pg.goto(URL + "#entreno")
    pg.wait_for_timeout(300)
    V = lambda: pg.is_visible("#rg-more")
    S = lambda: pg.evaluate("localStorage['aula-fuerza-pend-v1']||''")
    pg.locator(".pl-list button").first.tap()
    pg.wait_for_timeout(300)
    ok("plegada", not V())
    pg.screenshot(path=CAP / "n1.png")
    pg.tap("[data-rgnota]")
    pg.wait_for_timeout(500)  # se despliega y se pliega poco a poco
    ok("despliega", V(), pg.inner_text(".rg-tip"))
    pg.evaluate("scrollTo(0,140)")
    pg.wait_for_timeout(300)
    pg.screenshot(path=CAP / "n2.png")
    f = pg.locator(".rg-row input")
    f.nth(0).fill("41")
    f.nth(1).fill("10")
    pg.fill("[data-f=nota]", "Agarre ancho")
    pg.wait_for_timeout(1200)
    ok("guarda la nota", "Agarre ancho" in S())
    pg.tap("[data-rgadd]")
    pg.wait_for_timeout(900)
    ok("sigue abierta al añadir serie", V())
    pg.tap("[data-rgnota]")
    pg.wait_for_timeout(500)  # se despliega y se pliega poco a poco
    ok("se pliega", not V())
    pg.wait_for_timeout(900)
    ok("plegarla no borra la nota", "Agarre ancho" in S())
    pg.locator("#nextbox button").tap()
    pg.wait_for_timeout(300)
    ok("otro ejercicio plegada", not V())
    pg.locator("#strip button").first.tap()
    pg.wait_for_timeout(300)
    ok("con nota se ve", V(), pg.input_value("[data-f=nota]") + " / " + pg.inner_text("[data-rgnota]"))
    pg.set_viewport_size({"width": 320, "height": 568})
    ok("320 sin desbordar", pg.evaluate("document.documentElement.scrollWidth<=innerWidth"))
    b.close()
ok("sin errores de JavaScript", not errs, errs)
