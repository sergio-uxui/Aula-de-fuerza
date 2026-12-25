"""Evolución e historial de un ejercicio dentro del entreno."""

from comun import *

URL, _ = servir()
from playwright.sync_api import sync_playwright

errs = []
with sync_playwright() as p:
    b = p.chromium.launch()
    pg = b.new_context(viewport={"width": 393, "height": 760}, is_mobile=True, has_touch=True, device_scale_factor=1.5).new_page()
    pg.on("pageerror", lambda e: errs.append(str(e)))
    pg.goto(URL + "#entreno")
    pg.evaluate(
        """()=>{const o={};[[1,1,1,38,'2026-12-01'],[1,2,1,40,'2026-12-10'],[1,1,5,30,'2026-12-05']].forEach(([r,m,s,k,d])=>{const ex=PLAN[0].ex.find(e=>PLAN[4].ex.some(x=>x.id===e.id)).id;o[`series/p${r}-${m}-${s}_${ex}`]={d,ex,sets:[{kg:k,r:10},{kg:k,r:9}],nota:'',run:r,m,s}});localStorage['aula-fuerza-pend-v1']=JSON.stringify(o);window.X=Object.values(o)[0].ex;sessionStorage.x=X}"""
    )
    ex = pg.evaluate("sessionStorage.x")
    pg.reload()
    pg.wait_for_timeout(300)
    pg.evaluate("document.querySelector('[data-plm=\"3\"]').click()")
    pg.locator('.pl-list [data-pls="1"]').click()
    pg.wait_for_timeout(200)
    pg.evaluate(f"document.querySelector('#strip [data-go={ex}]').click()")
    pg.wait_for_timeout(200)
    print([x for x in pg.locator(".fila summary").all_inner_texts() if x])
    pg.locator("#evo summary").tap()
    pg.wait_for_timeout(200)
    n = lambda: pg.locator("#evo tbody tr").count()
    ok("gráfica e historial", pg.locator("#evo .plot svg").count() == 1 and n() == 2, n())
    pg.locator("[data-rgscope]").tap()
    ok("incluye otras sesiones", n() == 3, n())
    pg.locator("[data-rgmet=vol]").tap()
    ok("volumen", pg.get_attribute("[data-rgmet=vol]", "aria-pressed") == "true")
    f = pg.locator(".rg-row input")
    f.nth(0).fill("44")
    f.nth(1).fill("10")
    pg.wait_for_timeout(1000)
    ok("se actualiza al apuntar", n() == 4, n())
    pg.evaluate("document.querySelector('#evo').scrollIntoView({block:'end'})")
    pg.wait_for_timeout(300)
    pg.screenshot(path=CAP / "ev.png")
    pg.locator("#nextbox button").click()
    pg.wait_for_timeout(300)
    ok("sigue abierta en otro ejercicio", pg.evaluate("document.querySelector('#evo').open") and n() == 0)
    pg.evaluate(f"document.querySelector('#strip [data-go={ex}]').click()")
    pg.wait_for_timeout(200)
    pg.locator("[data-rggo]").last.click()
    pg.wait_for_timeout(300)
    print("ir a sesión:", pg.inner_text("#dt-t"))
    pg.evaluate("document.querySelector('#t-biblioteca').click();document.querySelector('[data-lib=jalon]').click()")
    pg.wait_for_timeout(200)
    ok("no sale en Biblioteca", not pg.is_visible("#evo"))
    b.close()
ok("sin errores de JavaScript", not errs, errs)
