"""La barra de secciones: se esconde al bajar y no sale dentro de un ejercicio."""

from comun import *

URL, _ = servir()
from playwright.sync_api import sync_playwright

errs = []
with sync_playwright() as p:
    b = p.chromium.launch()
    c = b.new_context(viewport={"width": 393, "height": 700}, is_mobile=True, has_touch=True, device_scale_factor=1.5)
    pg = c.new_page()
    pg.on("pageerror", lambda e: errs.append(str(e)))
    cd = c.new_cdp_session(pg)
    pg.goto(URL + "#entreno")
    pg.wait_for_timeout(300)
    J = pg.evaluate

    def drag(d):
        cd.send("Input.synthesizeScrollGesture", {"x": 200, "y": 450, "yDistance": d, "speed": 900})
        pg.wait_for_timeout(500)

    hid = lambda: J("(n=>!n.offsetHeight||n.getBoundingClientRect().top>=innerHeight)(document.querySelector('#nav'))")
    fab = lambda s: J(f"innerHeight-document.querySelector('{s}').getBoundingClientRect().bottom")
    for t in ["entreno", "biblioteca"]:
        pg.tap("#t-" + t)
        ok(t + " visible arriba", not hid())
        drag(-250)
        ok(t + " oculta al bajar", hid(), J("scrollY"))
        drag(60)
        ok(t + " vuelve al subir", not hid(), J("scrollY"))
    drag(300)
    pg.locator(".ecard").nth(1).tap()
    pg.wait_for_timeout(650)  # la barra queda debajo de la pantalla que entra hasta que termina
    ok("detalle sin barra", hid())
    drag(-300)
    ok("detalle oculta", hid(), fab("#pickbtn"))
    pg.tap("#backbtn")
    pg.wait_for_timeout(500)
    pg.tap("#t-entreno")
    pg.locator('.pl-list [data-pls="1"]').tap()
    pg.wait_for_timeout(650)
    ok("registro sin barra al entrar", hid(), fab("#listbtn"))
    drag(-250)
    W = lambda: J("Math.round(document.querySelector('#nextbox button').getBoundingClientRect().width)")
    ok("registro oculta", hid(), fab("#listbtn"))
    ok("solo flecha", W() == 56, W())
    pg.screenshot(path=CAP / "b1.png")
    pg.locator("#nextbox button").tap()
    pg.wait_for_timeout(500)
    ok("siguiente: visible y con texto", hid() and W() > 100, W())
    pg.screenshot(path=CAP / "b3.png")
    J("scrollTo(0,99999)")
    pg.wait_for_timeout(400)
    ok("final de página: oculta", hid())
    drag(-100)
    ok("sigue oculta", hid())
    drag(80)
    ok("al subir vuelve el texto", W() > 100 and hid(), W())
    drag(-100)
    pg.screenshot(path=CAP / "b2.png")
    pg.evaluate("scrollTo(0,0)")
    pg.tap("#backbtn")
    pg.wait_for_timeout(600)
    ok("al volver hay barra", not hid())
    pg.set_viewport_size({"width": 1280, "height": 700})
    pg.wait_for_timeout(300)
    ok("escritorio: barra fija", J("document.querySelector('#nav').getBoundingClientRect().top") == 0)
    b.close()
ok("sin errores de JavaScript", not errs, errs)
