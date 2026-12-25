"""El botón flotante de Entreno: sitio, texto según el momento y cuándo no debe salir."""

from comun import *

URL, _ = servir()
from playwright.sync_api import sync_playwright

errs = []
with sync_playwright() as p:
    b = p.chromium.launch()
    c = b.new_context(viewport={"width": 393, "height": 760}, is_mobile=True, has_touch=True, device_scale_factor=1.5)
    pg = c.new_page()
    cd = c.new_cdp_session(pg)
    pg.on("pageerror", lambda e: errs.append(str(e)))
    pg.goto(URL + "#entreno")
    pg.wait_for_timeout(400)
    J = pg.evaluate
    R = lambda q: J(f"(r=>[r.top,r.bottom,r.right])(document.querySelector('{q}').getBoundingClientRect())")
    ok("encima de la barra", R("#efab")[1] < R("#nav")[0], (R("#efab"), R("#nav")))
    pg.screenshot(path=CAP / "ef1.png")
    ok("centrado", J("(r=>Math.abs((r.left+r.right)/2-innerWidth/2)<1)(document.querySelector('#efab .fab').getBoundingClientRect())"))
    ok("no bloquea los lados", J("!document.elementFromPoint(40,655).closest('#efab')"))
    for t in ["inicio", "biblioteca", "dieta", "peso"]:
        pg.tap("#t-" + t)
        pg.wait_for_timeout(80)
        ok("no sale en " + t, not pg.is_visible("#efab"))
    pg.tap("#t-entreno")
    pg.wait_for_timeout(100)
    ok("sale en Entreno", pg.is_visible("#efab"))
    cd.send("Input.synthesizeScrollGesture", {"x": 150, "y": 450, "yDistance": -260, "speed": 900})
    pg.wait_for_timeout(500)
    ok("baja con la barra", R("#efab")[1] > 730 and R("#efab")[1] < 760, R("#efab"))
    J("scrollTo(0,99999)")
    pg.wait_for_timeout(400)
    ok("no tapa el último enlace", R("[data-plfree]")[1] <= R("#efab")[0], (R("[data-plfree]")[1], R("#efab")[0]))
    pg.screenshot(path=CAP / "ef2.png")
    pg.tap("#efab .fab")
    pg.wait_for_timeout(400)
    ok("abre", pg.is_visible("#logbox") and not pg.is_visible("#efab"), pg.inner_text("#dt-t"))
    f = pg.locator(".rg-row input")
    f.nth(0).fill("40")
    f.nth(1).fill("10")
    pg.wait_for_timeout(900)
    J("scrollTo(0,0)")
    pg.tap("#backbtn")
    pg.wait_for_timeout(600)
    ok("a medias", pg.inner_text("#efab") == "Seguir con Pull 1", pg.inner_text("#efab"))
    J(
        """()=>{const o={};for(let s=1;s<9;s++)o[`ajustes/fin-1-1-${s}`]={fin:'2026-12-20'};localStorage['aula-fuerza-pend-v1']=JSON.stringify(o)}"""
    )
    pg.reload()
    pg.wait_for_timeout(300)
    print("micro 2:", pg.inner_text("#efab"))
    J("document.querySelector('[data-plm=\"1\"]').click()")
    print("viendo micro 1:", pg.inner_text("#efab"))
    pg.tap("#efab .fab")
    print("tras pulsar:", pg.inner_text("#efab"))
    J("document.querySelector('[data-plm=\"5\"]').click()")
    ok("micro futuro sin flotante", not pg.is_visible("#efab"))
    b.close()
ok("sin errores de JavaScript", not errs, errs)
