"""Los tres puntos del recorrido en los 38 ejercicios."""

from comun import *

URL, _ = servir()
from playwright.sync_api import sync_playwright

errs = []
with sync_playwright() as p:
    b = p.chromium.launch()
    pg = b.new_context(viewport={"width": 393, "height": 760}, is_mobile=True, has_touch=True, device_scale_factor=2).new_page()
    pg.on("pageerror", lambda e: errs.append(str(e)))
    pg.goto(URL + "#biblioteca")
    pg.wait_for_timeout(300)
    r = pg.evaluate(
        """async()=>{const bad=[];for(const e of EX){document.querySelector('#t-biblioteca').click();document.querySelector(`[data-lib="${e.id}"]`).click();for(let i=0;i<3;i++){document.querySelectorAll('#ends button')[i].click();await new Promise(f=>setTimeout(f,620));const v=+document.querySelector('#rep').value,on=[...document.querySelectorAll('.rail .pt')].findIndex(x=>x.classList.contains('on'));if(v!==i*500||on!==i||document.querySelector('#point').textContent!==e.pts[i])bad.push([e.id,i,v,on])}}return bad}"""
    )
    ok("38 ejercicios x 3 puntos", r == [], r)
    pg.evaluate("document.querySelector('#t-biblioteca').click();document.querySelector('[data-lib=jalon]').click()")
    pg.tap("#ends button:nth-child(2)")
    pg.wait_for_timeout(700)
    print([x.inner_text() for x in pg.locator("#ends button").all()], pg.inner_text("#phase"))
    pg.locator(".screen").screenshot(path=CAP / "pu.png")
    q = pg.locator("#rep").bounding_box()
    pg.mouse.click(q["x"] + q["width"] * 0.9, q["y"] + 16)
    pg.wait_for_timeout(100)
    v = int(pg.input_value("#rep"))
    ok("tocar la barra", 850 < v < 980, v)
    pg.tap("#play")
    pg.wait_for_timeout(900)
    v1 = pg.input_value("#rep")
    pg.wait_for_timeout(500)
    ok("el play sigue", v1 != pg.input_value("#rep"))
    print("alto", pg.evaluate("document.querySelector('.screen').offsetHeight"))
    b.close()
ok("sin errores de JavaScript", not errs, errs)
