"""Nada se sale por la derecha y las palancas caben en una línea, también en móviles pequeños."""

from playwright.sync_api import sync_playwright

from comun import *

URL, _ = servir()
PALANCAS = """async () => {
  const mal = [];
  for (const e of EX) {
    document.querySelector('#t-biblioteca').click();
    document.querySelector(`[data-lib="${e.id}"]`).click();
    for (const v of [0, 500, 1000]) {
      const r = document.querySelector('#rep');
      r.value = v; r.dispatchEvent(new Event('input'));
      await new Promise(f => setTimeout(f, 15));
      const l = document.querySelector('.levrow');
      if (l.scrollWidth > l.clientWidth || l.offsetHeight > 50) mal.push(e.id + ' ' + v);
    }
  }
  return mal;
}"""
with sync_playwright() as p:
    b = p.chromium.launch()
    for ancho in (320, 393, 1280):
        pg = b.new_context(viewport={"width": ancho, "height": 760}).new_page()
        pg.goto(URL + "#entreno")
        pg.wait_for_timeout(300)
        # imita iPhone: el campo de fecha no baja de su ancho propio. Una vez ensanchó toda la página
        pg.add_style_tag(content="#rg-date,#pw-date{min-width:130px!important}")
        cabe = lambda: pg.evaluate("document.documentElement.scrollWidth<=innerWidth")
        for t in ("inicio", "biblioteca", "entreno", "dieta", "peso"):
            pg.click("#t-" + t)
            pg.wait_for_timeout(80)
            ok(f"{ancho} {t}", cabe())
        pg.click("#t-entreno")
        pg.locator('.pl-list [data-pls="1"]').click()
        pg.wait_for_timeout(300)
        ok(f"{ancho} ejercicio", cabe())
        mal = pg.evaluate(PALANCAS)
        ok(f"{ancho} palancas en una línea", not mal, mal)
    b.close()
