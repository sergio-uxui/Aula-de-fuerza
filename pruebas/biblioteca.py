"""El nombre del ejercicio en la cabecera de la Biblioteca, y que se actualiza al cambiar de ejercicio."""

from playwright.sync_api import sync_playwright

from comun import *

URL, _ = servir()
errs = []
with sync_playwright() as p:
    b = p.chromium.launch()
    pg = b.new_context(**MOVIL).new_page()
    pg.on("pageerror", lambda e: errs.append(str(e)))
    pg.goto(URL + "#biblioteca")
    pg.wait_for_timeout(300)
    titulo = lambda: pg.evaluate("document.querySelector('#dt-t').textContent")
    mal = pg.evaluate("""() => EX.filter(e => {
      document.querySelector('#t-biblioteca').click();
      document.querySelector(`[data-lib="${e.id}"]`).click();
      return document.querySelector('#dt-t').textContent !== e.n;
    }).map(e => e.id)""")
    ok("los 32 ejercicios muestran su nombre", not mal and pg.evaluate("EX.length") == 32, mal)
    pg.tap("#pickbtn")
    fila = pg.locator("#exers .pick").first
    nombre = fila.locator("span").first.evaluate("e => e.firstChild.textContent")
    fila.tap()
    pg.wait_for_timeout(300)
    ok("con Cambiar", titulo() == nombre, titulo())
    pg.locator(".fila summary").nth(3).click()
    pg.locator(".mbar").first.click()
    otro = pg.locator("#uses button").first
    nombre = otro.inner_text()
    otro.click()
    pg.wait_for_timeout(300)
    ok("desde un músculo", titulo() == nombre, titulo())
    pg.fill("#lib-q", "") if pg.is_visible("#lib-q") else None
    b.close()
ok("sin errores de JavaScript", not errs, errs)
