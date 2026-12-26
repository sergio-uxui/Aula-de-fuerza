"""Editor del plato: valores frente a BEDCA, texto libre, cambios sobre el plan, algo más, comida libre, platos y alimentos propios."""

import json
from pathlib import Path

from playwright.sync_api import sync_playwright

from comun import *
from navegador import CONTRASTE

URL, _ = servir()
BEDCA = json.loads((Path(__file__).parent / "bedca.json").read_text())
# lo que se escribe -> [id, gramos] y lo que no se entiende
FRASES = [
    ("2 huevos, 60 g de pan de barra y un plátano", [["huevo", 110], ["barra", 60], ["platano", 100]], []),
    ("dos huevos 60 gramos de pan un plátano", [["huevo", 110], ["barra", 60], ["platano", 100]], []),
    ("tres rebanadas de pan con 50 g de jamón, media pizza, 1 caña", [["pan", 84], ["jamon", 50], ["pizza", 175], ["cerveza", 200]], []),
    ("200 g de arroz y 150g pollo", [["arrozc", 200], ["pollo", 150]], []),
    ("70 g de arroz", [["arroz", 70]], []),
    ("un café con leche y 4 galletas maría", [["cafel", 150], ["galleta", 24]], []),
    ("una lata de atún con 2 tomates", [["atun", 56], ["tomate", 240]], []),
    ("1 cucharada de aceite, 5 nueces", [["aceite", 9.2], ["nuez", 25]], []),
    ("un vaso de leche entera", [["entera", 250]], []),
    ("una hamburguesa, 1 ración de patatas fritas y 2 cañas", [["hambc", 220], ["fritas", 150], ["cerveza", 400]], []),
    ("un yogur griego y 30 g de almendras", [["griego", 125], ["almendras", 30]], []),
    ("medio aguacate, 1,5 kg de sandía", [["aguacate", 75], ["sandia", 1500]], []),
    ("un filete de ternera con patatas fritas", [["ternera", 150], ["fritas", 150]], []),
    ("2 lonchas de queso y 33 cl de cerveza", [["curado", 40], ["cerveza", 330]], []),
    ("un plato de lentejas", [["lenteja", 250]], []),
    ("100 g de pollo a la plancha muy hecho y ajiaco", [["pollo", 100]], ["ajiaco"]),
    ("dos copas de vino tinto, un trozo de turrón", [["tinto", 300], ["turron", 30]], []),
    ("uno y medio plátano", [["platano", 150]], []),
    ("1 rebanada de pan de molde integral, 20 g de queso fresco", [["pan", 28], ["fresco", 20]], []),
]
BUSCA = {"arroz": "arroz", "huev": "huevo", "platanos": "platano", "queso": "curado", "salmon": "salmon", "pan": "barra", "leche": "leche", "nueces": "nuez", "cerveza": "cerveza", "coca cola": "cola", "tortilla": "tortilla", "atun": "atun"}

errs = []
with sync_playwright() as p:
    b = p.chromium.launch()
    c = b.new_context(**MOVIL, timezone_id="Europe/Madrid", device_scale_factor=1.5)
    pg = c.new_page()
    pg.set_default_timeout(4000)
    pg.on("pageerror", lambda e: errs.append(str(e)))
    J = pg.evaluate
    datos = lambda: {k: v for k, v in json.loads(J("localStorage['aula-fuerza-pend-v1']||'{}'")).items() if v}
    hoy = lambda: datos().get("ajustes/dieta-2026-12-26", {})
    big = lambda: pg.inner_text("#di-home .di-big")
    tot = lambda: pg.inner_text(".pl-tot b")
    n = lambda s: int("".join(x for x in s.split("kcal")[0].split("de")[0] if x.isdigit()))
    foto = lambda x: (pg.wait_for_timeout(250), pg.screenshot(path=CAP / f"pl_{x}.png"))
    pg.clock.set_fixed_time("2026-12-26T14:00:00+01:00")  # sábado
    pg.goto(URL)
    pg.wait_for_timeout(300)
    pg.tap("#t-dieta")

    # la lista de alimentos
    malos = J("""k=>Object.keys(ALIMENTOS).filter(i=>{const a=ALIMENTOS[i],e=PLATO.kcal(PLATO.macros([{a:i,g:100}]));
      return !a[0]||a[1]+a[2]+a[3]+(a[6]||0)>101||(k[i]&&Math.abs(e-k[i])>Math.max(12,k[i]*.1))})""", BEDCA)
    ok("alimentos coherentes y con las calorías de BEDCA", not malos and len(BEDCA) > 100, malos)
    rep = J("(()=>{const v={},r=[];Object.values(ALIMENTOS).forEach(a=>{if(v[a[0]])r.push(a[0]);v[a[0]]=1});return r})()")
    ok("sin nombres repetidos", not rep, rep)

    # texto libre y buscador
    for t, esp, no in FRASES:
        r = J("t=>{const r=PLATO.lee(t);return [r.l.map(o=>[o.c[0].a,o.g]),r.no]}", t)
        ok(f"entiende: {t}", r == [esp, no], "" if r == [esp, no] else r)
    mal = {q: J("q=>(PLATO.busca(q)[0]||{}).a", q) for q in BUSCA}
    ok("el buscador acierta a la primera", mal == BUSCA, {k: v for k, v in mal.items() if v != BUSCA[k]})

    # abrir una comida: una línea por alimento, sin nada que elegir
    li = pg.inner_text("#di-det ul").replace("\t", " ").split("\n")
    li = [x for x in li if x.strip()]
    ok("la comida se lee en una lista limpia", li[:4] == ["Clara de huevo", "230 g", "Pan integral de molde", "55 g"] and pg.locator("#di-det ul button").count() == 0, li)
    ok("una línea por alimento", J("[...document.querySelectorAll('#di-det li')].every(e=>e.offsetHeight<56)"))

    # partir del plan
    base = n(pg.inner_text('[data-dia="0"] .di-n span'))
    pg.tap('[data-die="0"]')
    ok("sale la comida del plan", pg.locator(".pl-r").count() == 5 and n(tot()) == base and "Como el plan" in pg.inner_text("#pl-pie"), tot())
    foto("plan")
    pg.tap("[data-plok]")
    ok("guardar sin cambios es seguir el plan", hoy()["m"][0]["v"] == 1 and "l" not in hoy()["m"][0])
    pg.tap('[data-die="0"]')
    pg.tap('[data-pln="0,1"]')
    pg.fill('[data-plg="1"]', "100")
    ok("recalcula al escribir", "247" in pg.inner_text('[data-plk="1"]') or "218" in pg.inner_text('[data-plk="1"]'), pg.inner_text('[data-plk="1"]'))
    ok("dice la diferencia", "más que el plan" in pg.inner_text("#pl-pie"), pg.inner_text(".pl-tot span"))
    pg.tap("[data-plx]")
    ok("no sale sin avisar", pg.is_visible("#plato") and "sin guardar" in pg.inner_text(".pl-av"))
    pg.tap("[data-plx]")
    ok("a la segunda sale sin guardar", not pg.is_visible("#plato") and "l" not in hoy()["m"][0])

    # opciones del plan dentro del editor, también si una son dos alimentos
    pg.tap('[data-dit="e"]')
    pg.tap('[data-dia="3"]')
    ok("la creatina se ve", "Creatina" in pg.inner_text("#di-det"))
    pg.tap('[data-dik="0"]')
    pg.tap('[data-dia="0"]')
    pg.tap('[data-die="0"]')
    pg.select_option('[data-plw="0"]', index=1)
    ok("cambia una opción por dos alimentos", [pg.input_value(f'[data-plg="{k}"]') for k in range(4)] == ["300", "15", "60", "180"])
    foto("opciones")
    pg.select_option('[data-plw="0"]', index=0)
    ok("y al revés", pg.locator(".pl-r").count() == 3 and "Como el plan" in pg.inner_text("#pl-pie"))
    pg.select_option('[data-plw="2"]', index=1)
    pg.tap("[data-plok]")
    ok("cambiar de opción sigue el plan", hoy()["m"][0]["o"] == [0, 0, 1] and "l" not in hoy()["m"][0], hoy()["m"][0])
    pg.tap('[data-die="0"]')
    ok("recuerda la opción", pg.input_value('[data-plw="2"]') == "1")
    pg.tap("[data-plx]")
    pg.tap('[data-dik="0"]')
    pg.tap('[data-dit="d"]')
    pg.tap('[data-dik="0"]')

    # escribir varios
    pg.tap('[data-dia="2"]')
    pg.tap('[data-die="2"]')
    pg.tap("[data-plvac]")
    ok("vaciar", pg.locator(".pl-r").count() == 0 and pg.is_disabled("[data-plok]"))
    pg.tap("[data-plmas]")
    pg.fill("#pl-tx", "200 g de arroz, un filete de ternera y ajiaco")
    ok("muestra lo entendido y lo que no", pg.locator(".pl-r").count() == 2 and "ajiaco" in pg.inner_text(".pl-no"))
    foto("texto")
    pg.select_option('[data-palt="0"]', label="Arroz (en seco)")
    ok("se puede corregir el alimento", "682" in pg.inner_text('[data-plk="0"]') or "694" in pg.inner_text('[data-plk="0"]'), pg.inner_text('[data-plk="0"]'))
    pg.select_option('[data-palt="0"]', label="Arroz cocido")
    pg.tap("[data-plad]")
    pg.wait_for_timeout(350)
    ok("pasa al plato y avisa de lo que falta", pg.locator(".pl-r").count() == 2 and "ajiaco" in pg.inner_text(".pl-av"))
    # buscar uno: la hoja sube sobre el plato, sin taparlo del todo
    pg.tap("[data-plmas]")
    pg.wait_for_timeout(600)
    r = J("(()=>{const m=document.querySelector('#anadir').getBoundingClientRect(),p=document.querySelector('#plato');return [m.top,innerHeight-m.bottom,p.open&&p.offsetHeight>0]})()")
    ok("la hoja sube desde abajo y se ve el plato detrás", 40 < r[0] < 150 and abs(r[1]) <= 1 and r[2], r)
    ok("trae el listado entero", pg.locator("#pl-res .pl-f").count() >= 279 and "Todos los alimentos" in pg.inner_text("#pl-res"))
    ok("no salta el teclado", J("document.activeElement.id") == "mo-tit", J("document.activeElement.id"))
    ok("sin escáner no hay icono", pg.locator("[data-plscan]").count() == (1 if J("!!window.ESCANER") else 0) and pg.is_visible(".mo-bus [data-plcrear]"))
    foto("hoja")
    J("""()=>{const t=document.querySelector('#anadir .mo-asa'),m=(n,y)=>t.dispatchEvent(new TouchEvent(n,{bubbles:true,touches:n==='touchend'?[]:[new Touch({identifier:1,target:t,clientX:200,clientY:y})]}));m('touchstart',120);m('touchmove',180);m('touchmove',300);m('touchend')}""")
    pg.wait_for_timeout(100)
    ok("se cierra arrastrando hacia abajo", not pg.is_visible("#anadir") and pg.is_visible("#plato"))
    pg.tap("[data-plmas]")
    pg.keyboard.press("Escape")
    pg.wait_for_timeout(100)
    ok("Escape cierra solo la hoja", not pg.is_visible("#anadir") and pg.is_visible("#plato"))
    pg.tap("[data-plmas]")
    pg.wait_for_timeout(350)
    pg.fill("#pl-tx", "tomate")
    pg.tap('[data-plf="a:tomate"]')
    pg.tap('[data-plf="a:tomate"]')
    ok("dos toques son dos", "240 g" in pg.inner_text('[data-plf="a:tomate"]'))
    foto("buscar")
    ok("el plato se actualiza detrás", "240" in J("document.querySelector('#pl-pl').innerHTML"))
    pg.tap("#mo-pie [data-plvolver]")
    pg.check("#pl-g")
    pg.fill("#pl-nom", "Arroz con ternera")
    comida = n(tot())
    foto("plato")
    pg.tap("[data-plok]")
    ok("guarda la comida", [x["a"] for x in hoy()["m"][2]["l"]] == ["arrozc", "ternera", "tomate"] and hoy()["m"][2]["v"] == 1)
    ok("se ve distinta del plan", "Distinta del plan" in pg.inner_text('[data-dia="2"]') and n(pg.inner_text('[data-dia="2"] .di-n span')) == comida)
    ok("suma en el día", n(big()) == base + comida, big())
    ok("guarda el plato", datos()["ajustes/plato-1"]["n"] == "Arroz con ternera")

    # algo más, con alimento propio
    pg.tap('[data-die="x"]')
    pg.fill("#pl-tx", "2 cañas")
    pg.tap("[data-plad]")
    ok("el alcohol cuenta", n(tot()) == round(400 * (0.5 * 4 + 3.1 * 4 + 4 * 7) / 100), tot())
    pg.tap("[data-plmas]")
    pg.fill("#pl-tx", "barrita de mi gimnasio")
    pg.tap("#pl-res [data-plcrear]")
    ok("rellena el nombre", pg.input_value('[data-plc="n"]') == "Barrita de mi gimnasio")
    for k, v in (("0", "80"), ("1", "30"), ("2", "5")):
        pg.fill(f'[data-plc="{k}"]', v)
    pg.tap("#mo-pie [type=submit]")
    ok("rechaza una etiqueta imposible", "100" in pg.inner_text("#pl-err"))
    for k, v in (("0", "30,5"), ("1", "40"), ("2", "10"), ("u", "60")):
        pg.fill(f'[data-plc="{k}"]', v)
    ok("calcula las calorías", "372" in pg.inner_text("#pl-k"), pg.inner_text("#pl-k"))
    foto("crear")
    pg.tap("#mo-pie [type=submit]")
    ok("queda en el plato", "Barrita de mi gimnasio" in pg.inner_text("#pl-pl") and "1 unidad" in pg.inner_text("#pl-pl"))
    pg.tap("[data-plok]")
    ok("guarda algo más", len(hoy()["x"]) == 2 and hoy()["x"][1]["q"] == [30.5, 40, 10] and datos()["ajustes/alimento-1"]["u"] == 60)
    ok("algo más suma y no cuenta como comida", n(big()) > base + comida and "2 de 5" in pg.get_attribute('[data-did="2026-12-26"]', "aria-label"), big())
    J("document.activeElement.blur();scrollTo(0,0)")
    pg.screenshot(path=CAP / "pl_dieta.png", full_page=True)

    # recientes, mis platos y borrar sin tocar lo apuntado
    pg.tap('[data-dia="4"]')
    pg.tap('[data-dil="4"]')
    antes = big()
    pg.tap('[data-dia="4"]')
    pg.tap('[data-die="4"]')
    ok("recientes y mis platos", "Cerveza" in pg.inner_text("#pl-res") and "Arroz con ternera" in pg.inner_text("#pl-res"))
    foto("recientes")
    for m in ("claro", "oscuro"):
        J("m=>{document.documentElement.dataset.modo=m}", m)
        pg.wait_for_timeout(300)
        r = J(CONTRASTE)
        ok(f"contraste ({m})", not r, r)
    pg.locator("[data-ple]").first.click()
    pg.tap("[data-plbx]")
    pg.tap("[data-plbx]")
    ok("borrar un alimento propio", "ajustes/alimento-1" not in datos() and len(hoy()["x"]) == 2)
    pg.tap("[data-pmio]")
    ok("un toque pone el plato entero", pg.locator(".pl-r").count() == 3 and n(tot()) == comida)
    pg.tap("[data-plok]")
    ok("la comida libre calculada suma", "calculada" in pg.inner_text('[data-dia="4"]') and n(big()) == n(antes) + comida and hoy()["m"][4]["v"] == 2)
    pg.tap('[data-dir="4"]')
    ok("y se puede dejar sin calcular", big() == antes)

    # volver al plan, conservar al recargar y copia en Excel
    todo = datos()
    pg.reload()
    pg.wait_for_timeout(300)
    ok("se conserva al recargar", big() == antes and datos() == todo)
    pg.tap('[data-dia="2"]')
    pg.tap('[data-dir="2"]')
    ok("volver al plan", "l" not in hoy()["m"][2] and "Distinta" not in pg.inner_text('[data-dia="2"]'))

    # datos rotos y ancho en un móvil pequeño
    J("o=>localStorage['aula-fuerza-pend-v1']=JSON.stringify(o)", {"ajustes/dieta-2026-12-26": {"p": 2, "t": "d", "m": [{"v": 1, "o": [], "l": [{"a": "no-existe", "g": 5}, {"a": "constructor", "g": 5}, {"a": "huevo", "g": "x"}, {"n": "<b>x</b>", "q": [1, 2, 3], "g": 50}]}, None, {}, {}, {}], "x": "roto"}})
    pg.set_viewport_size({"width": 320, "height": 600})
    pg.reload()
    pg.wait_for_timeout(300)
    pg.tap('[data-dia="0"]')
    ok("aguanta datos raros", "<b>x</b>" in pg.inner_text("#di-det") and pg.locator("#di-det .di-li").count() == 1)
    pg.tap('[data-dia="1"]')
    pg.tap('[data-die="1"]')
    pg.tap("[data-plmas]")
    ok("cabe en 320 px", J("[...document.querySelectorAll('#plato .pl-b,#plato,#anadir,#anadir .pl-b,.mo-bus')].every(e=>e.scrollWidth<=e.clientWidth+1)"))
    ok("en 320 px nada se pisa", J("[...document.querySelectorAll('.pl-c')].every(c=>{const a=c.querySelector('.pl-u').getBoundingClientRect(),q=c.querySelector('.pl-q').getBoundingClientRect();return a.top>=q.bottom||a.right<=q.left})"))
    foto("320")
    b.close()
ok("sin errores de JavaScript", not errs, errs)
