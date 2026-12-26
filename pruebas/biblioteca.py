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
    ok("los 38 ejercicios muestran su nombre", not mal and pg.evaluate("EX.length") == 38, mal)
    pg.tap("#pickbtn")
    fila = pg.locator("#exers .pick").first
    nombre = fila.locator("span").first.evaluate("e => e.firstChild.textContent")
    fila.tap()
    pg.wait_for_timeout(300)
    ok("con Cambiar", titulo() == nombre, titulo())
    vis = pg.evaluate("[...document.querySelectorAll('.fila summary')].filter(x=>x.offsetHeight).map(x=>x.textContent)")
    ok("sin lo de la rutina", vis == ["Dónde cuesta más", "Músculos que trabajan", "Para saber más"], vis)
    pg.locator(".fila summary", has_text="Músculos que trabajan").click()
    # las barras dicen cuánto es lo que enseñan
    r = pg.evaluate("""()=>{const mal=[],set=v=>{const r=document.querySelector('#rep');r.value=v;r.dispatchEvent(new Event('input',{bubbles:true}));};let topes=0;
      for(let v=0;v<=1000;v+=25){set(v);document.querySelectorAll('.mbar').forEach(b=>{const n=parseInt(b.querySelector('.mb-v').textContent),x=new DOMMatrix(getComputedStyle(b.querySelector('i')).transform).a*100;
        if(!(n>=0&&n<=100)||n%5||Math.abs(n-x)>2.6)mal.push([v,n,x]);if(n===100)topes++;});}return {mal,topes,n:document.querySelectorAll('.mbar').length}}""")
    ok("el porcentaje cuadra con la barra y va de 5 en 5", not r["mal"] and r["n"] > 0, r["mal"][:3])
    ok("cada músculo dice su papel y su punto más duro", pg.evaluate("[...document.querySelectorAll('.mbar small')].every(x=>/^(Principal|Secundario|Apoyo) · (lo más duro: .+|igual en todo el recorrido)$/.test(x.textContent))"))
    pg.locator(".mbar").first.click()
    otro = pg.locator("#uses button").first
    nombre = otro.inner_text()
    otro.click()
    pg.wait_for_timeout(300)
    ok("desde un músculo", titulo() == nombre, titulo())
    # el buscador dice qué ha encontrado y por qué, y lo que dice cuadra con lo que se ve
    pg.goto("about:blank")
    pg.goto(URL + "#biblioteca")
    pg.wait_for_timeout(400)

    def busca(t):
        pg.fill("#lib-q", t)
        return pg.inner_text("#lib-msg"), pg.locator("#lib .ecard").count()

    trabajan = lambda *m: pg.evaluate("m=>EX.filter(e=>e.mu.some(x=>m.includes(x[0]))).length", list(m))
    ok("sin buscar no hay aviso", not pg.is_visible("#lib-msg"))
    r = busca("glúteo")
    ok("músculo", r == (f"{r[1]} ejercicios trabajan el glúteo mayor.", trabajan("Glúteo mayor")), r)
    ok("el músculo buscado se ve en cada tarjeta", pg.evaluate("[...document.querySelectorAll('#lib .ecard')].every(c=>c.querySelector('mark').textContent==='Glúteo mayor')"))
    ok("sin tilde y en plural", busca("gluteos") == r, busca("gluteos"))
    n = pg.evaluate("EX.filter(e=>/remo/i.test(e.n)).length")
    r = busca("remo")
    ok("nombre", r == (f"{n} ejercicios llevan «remo» en el nombre.", n), r)
    n = trabajan("Pectoral mayor")
    r = busca("pecho")
    ok("como se dice en el gimnasio", r == (f"{n} ejercicios trabajan el pecho. Otro lleva «pecho» en el nombre.", n + 1), r)
    ok("…y el que no lo trabaja va el último, aparte", pg.locator("#lib h3").last.inner_text().lower() == "solo en el nombre" and pg.locator("#lib .ecard").last.get_attribute("data-lib") == "jalon")
    r = busca("sóleo")
    ok("singular", r == ("1 ejercicio trabaja el sóleo.", 1), r)
    r = busca("<b>zz")
    ok("sin resultados lo explica, y lo escrito se trata como texto", r[1] == 0 and "«<b>zz»" in r[0] and "Prueba" in r[0], r)
    r = busca("abdomen")
    ok("primero el grupo donde es el músculo principal", pg.locator("#lib h3").first.inner_text().lower() == "core" and "trabajan el abdomen" in r[0], r)
    busca("sóleo")
    pg.tap('#lib-days [data-lday="push"]')
    pg.wait_for_timeout(100)
    ok("si está en otro grupo, lo dice", "Nada en Push" in pg.inner_text("#lib-msg"), pg.inner_text("#lib-msg"))
    pg.tap("#lib-msg button")
    pg.wait_for_timeout(100)
    ok("…y lleva a él", pg.locator("#lib .ecard").count() == 1)
    busca("")
    ok("al borrar vuelven todos", pg.locator("#lib .ecard").count() == 38 and not pg.is_visible("#lib-msg"))
    b.close()
ok("sin errores de JavaScript", not errs, errs)
