"""Dieta: macros comparados con una cuenta hecha aparte, tipo de día, opciones, comida libre, días pasados y tarjeta de Inicio."""

import json
import re

from playwright.sync_api import sync_playwright

from comun import *

URL, _ = servir()
# plan con las primeras opciones: (gramos, proteína, hidratos, grasa por 100 g)
LECHE, PAN, JAMON, FRUTA = (6, 4.6, 0.2), (10, 38, 2.9), (28.8, 0.2, 12.6), (0.8, 8.6, 0.2)
VERD, POLLO, ARROZ, ACEITE, YOG = (2.2, 3.5, 0.3), (23.1, 0, 1.2), (7, 78, 0.8), (0, 0, 100), (10, 3.1, 0.2)
E1 = [
    [(300, LECHE), (40, (7.5, 84, 0.9)), (180, (0.3, 12, 0.2))],
    [(55, PAN), (50, JAMON), (150, FRUTA)],
    [(200, VERD), (140, POLLO), (40, ARROZ), (4.6, ACEITE)],
    [(20, (78, 7, 6)), (30, (7.5, 80, 1)), (100, (1.2, 20, 0.3))],
    [(150, VERD), (140, POLLO), (40, ARROZ), (4.6, ACEITE)],
]
D1 = [
    [(230, (10.5, 0.7, 0.1)), (10, (0.6, 6.1, 0.6)), (10, (9, 22, 50))],
    [(55, PAN), (50, JAMON), (80, (1.1, 10.6, 0.5))],
    [(200, VERD), (100, (7.5, 15.5, 1.5)), (55, (12.5, 0.5, 11.1)), (120, YOG), (4.6, ACEITE)],
    [(300, LECHE), (25, (13, 60, 7)), (150, FRUTA)],
    [(150, VERD), (150, (19.5, 0, 12)), (150, (1.2, 21, 0.3))],
]
SECOS = (18, 13, 54)
E = [
    [(300, LECHE), (60, (7.5, 84, 0.9)), (180, (0.3, 12, 0.2))],
    [(55, PAN), (60, JAMON), (150, FRUTA), (15, SECOS)],
    [(200, VERD), (180, POLLO), (70, ARROZ), (9.2, ACEITE)],
    [(25, (78, 7, 6)), (40, (7.5, 80, 1)), (100, (1.2, 20, 0.3))],
    [(150, VERD), (160, POLLO), (60, ARROZ), (9.2, ACEITE)],
]
D = [
    [(230, (10.5, 0.7, 0.1)), (55, PAN), (4.6, ACEITE), (10, (0.6, 6.1, 0.6)), (10, (9, 22, 50))],
    [(55, PAN), (60, JAMON), (80, (1.1, 10.6, 0.5)), (20, SECOS)],
    [(200, VERD), (200, (7.5, 15.5, 1.5)), (110, (12.5, 0.5, 11.1)), (120, YOG), (4.6, ACEITE)],
    [(300, LECHE), (40, (13, 60, 7)), (150, FRUTA)],
    [(150, VERD), (170, (19.5, 0, 12)), (250, (1.2, 21, 0.3)), (4.6, ACEITE)],
]
mac = lambda c: [sum(g * a[j] / 100 for g, a in c) for j in range(3)]
kc = lambda m: round(4 * m[0] + 4 * m[1] + 9 * m[2])
mil = lambda n: re.sub(r"^(\d)(\d{3})$", r"\1.\2", str(n))
tot = lambda cs: mac([x for c in cs for x in c])

errs = []
with sync_playwright() as p:
    b = p.chromium.launch()
    c = b.new_context(**MOVIL, timezone_id="Europe/Madrid", device_scale_factor=1.5)
    pg = c.new_page()
    pg.on("pageerror", lambda e: errs.append(str(e)))
    J = pg.evaluate
    datos = lambda: json.loads(J("localStorage['aula-fuerza-pend-v1']||'{}'"))
    big = lambda: pg.inner_text(".di-big")
    foto = lambda n: (J("document.activeElement.blur();scrollTo(0,0)"), pg.screenshot(path=CAP / f"di_{n}.png", full_page=True))
    pg.clock.set_fixed_time("2026-12-25T10:00:00+01:00")  # viernes
    pg.goto(URL)
    J("localStorage['aula-fuerza-pend-v1']=JSON.stringify({'ajustes/comida-2026-12-20':{v:1}})")
    pg.reload()
    pg.wait_for_timeout(300)
    ok("Inicio enseña la dieta", f"0 de {mil(kc(tot(E)))} kcal" in pg.inner_text('#in-home [data-goto="dieta"]'))
    pg.tap("#t-dieta")
    pg.wait_for_timeout(150)

    # macros de cada comida y totales
    for v, t, plan in ((1, "e", E1), (1, "d", D1), (2, "e", E), (2, "d", D)):
        bien = all(abs(x - y) < 1e-9 for i in range(5) for x, y in zip(J(f"DIETA.macros({v},'{t}',{i})"), mac(plan[i])))
        ok(f"macros de cada comida (plan {v}, {t})", bien)
        if v == 1:
            continue
        ok(f"total del día ({t})", J(f"DIETA.kcal(DIETA.total('{t}'))") == kc(tot(plan)), kc(tot(plan)))
    tabla = pg.inner_text(".di-tab")
    media = [(4 * x + 3 * y) / 7 for x, y in zip(tot(E), tot(D))]
    ok("resumen de la dieta", all(mil(kc(m)) in tabla for m in (tot(E), tot(D), media)), tabla.replace("\n", " "))
    ok("viernes es día de entreno", pg.get_attribute('[data-dit="e"]', "aria-pressed") == "true" and mil(kc(tot(E))) in big())
    ok("mirar no guarda nada", list(datos()) == ["ajustes/comida-2026-12-20"])
    foto("0")

    # marcar y elegir
    pg.tap('[data-dik="0"]')
    ok("suma al marcar", big().startswith(str(kc(mac(E[0])))), big())
    ok("se abre la siguiente", pg.get_attribute('[data-dia="1"]', "aria-expanded") == "true")
    pg.tap('[data-dia="2"]')
    pg.tap('[data-die="2"]')
    pg.select_option('[data-plw="2"]', label="Patata")
    pg.tap("[data-plok]")
    ok("elegir otra opción es seguir el plan", "Distinta" not in pg.inner_text('[data-dia="2"]') and datos()["ajustes/dieta-2026-12-25"]["m"][2]["o"] == [0, 0, 2, 0])
    patata = [(200, VERD), (180, POLLO), (350, (2, 16, 0.1)), (9.2, ACEITE)]
    ok("cuenta la opción elegida", big().startswith(mil(kc(tot([E[0], patata])))), big())
    foto("1")

    # cambiar el tipo de día respeta lo comido
    pg.tap('[data-dit="d"]')
    ok("lo comido no cambia", big().startswith(mil(kc(tot([E[0], patata])))), big())
    ok("el resto pasa a no entreno", mil(kc(tot([E[0], D[1], E[2], D[3], D[4]]))) in big(), big())
    pg.reload()
    pg.wait_for_timeout(300)
    ok("se conserva al recargar", big().startswith(mil(kc(tot([E[0], patata])))) and pg.get_attribute('[data-dit="d"]', "aria-pressed") == "true")
    pg.tap('[data-dit="e"]')

    ok("entre semana no hay comida libre", pg.locator("[data-dil]").count() == 0)

    # días anteriores al plan 2
    pg.tap('[data-did="2026-12-24"]')
    ok("ayer sigue con el plan 1", mil(kc(tot(E1))) in big() and "plan anterior" in pg.inner_text(".di-res >> nth=0"), big())
    pg.tap('[data-dik="1"]')
    ok("se puede completar un día pasado", datos()["ajustes/dieta-2026-12-24"]["m"][1]["v"] == 1)
    pg.tap('[data-dik="1"]')
    pg.wait_for_timeout(50)
    ok("desmarcar deja el día vacío", datos()["ajustes/dieta-2026-12-24"] is None)

    # semanas y días futuros
    pg.tap('[data-did="2026-12-26"]')
    ok("sábado es no entreno", pg.get_attribute('[data-dit="d"]', "aria-pressed") == "true")
    ok("un día futuro no se marca", pg.is_disabled('[data-dik="0"]') and pg.locator("[data-dil]").count() == 0)
    ok("no hay semana futura", pg.is_disabled('[data-diw="7"]'))
    pg.tap('[data-diw="-7"]')
    pg.tap('[data-did="2026-12-20"]')
    ok("se ve lo apuntado antes en findes", "a medias" in pg.inner_text(".di-res >> nth=0"))

    # comida libre: una, en sábado o domingo
    pg.clock.set_fixed_time("2026-12-27T10:00:00+01:00")
    pg.reload()
    pg.wait_for_timeout(300)
    pg.tap('[data-dik="0"]')
    pg.tap('[data-dia="4"]')
    pg.tap('[data-dil="4"]')
    ok("la libre cuenta como hecha", "2 de 5" in pg.get_attribute('[data-did="2026-12-27"]', "aria-label"))
    ok("la libre no suma ni se espera", mil(kc(tot(D[:4]))) in big() and "Sin contar" in pg.inner_text(".di-res >> nth=0"), big())
    pg.tap('[data-dia="1"]')
    ok("ni otra el mismo día", "otra comida de este día" in pg.inner_text("#di-det"))
    pg.tap('[data-did="2026-12-26"]')
    ok("no hay segunda libre esa semana", pg.locator("[data-dil]").count() == 0 and "usada el domingo" in pg.inner_text("#di-det"))
    pg.tap("#t-inicio")
    x = pg.inner_text('#in-home [data-goto="dieta"]').replace("\n", " ")
    ok("Inicio al día", "2 de 5" in x and "Siguiente: almuerzo" in x and "2 de 30 comidas" in x, x)
    foto("inicio")
    pg.tap('#in-home [data-goto="dieta"]')
    ok("la tarjeta abre Dieta en hoy", pg.is_visible("#v-dieta") and "Hoy" in J("document.querySelector('.di-h').textContent"))

    # el día del cambio de plan: lo ya marcado con el 1 no se mueve
    pg.clock.set_fixed_time("2026-12-25T18:00:00+01:00")
    J(
        "o=>localStorage['aula-fuerza-pend-v1']=JSON.stringify(o)",
        {"ajustes/dieta-2026-12-25": {"p": 1, "t": "e", "m": [{"v": 1, "o": [0, 0, 0], "t": "e"}] + [{"v": 0, "o": []}] * 4}},
    )
    pg.reload()
    pg.wait_for_timeout(300)
    mezcla = f"{kc(mac(E1[0]))} de {mil(kc(tot([E1[0]] + E[1:])))} kcal"
    ok("lo marcado con el plan 1 se conserva", big() == mezcla, big())
    pg.tap('[data-dik="1"]')
    pg.reload()
    pg.wait_for_timeout(300)
    ok("y sigue igual al guardar", big().startswith(str(kc(tot([E1[0], E[1]])))) and datos()["ajustes/dieta-2026-12-25"]["m"][0]["p"] == 1, big())
    foto("cambio")

    # dato roto: se ignora sin romper la pantalla
    J("""o=>localStorage['aula-fuerza-pend-v1']=JSON.stringify(o)""", {"ajustes/dieta-2026-12-25": {"p": 9, "t": "e", "m": [None, {"v": 7, "o": [99, "x"]}, {"v": 1, "o": [0, 0, 8]}]}})
    pg.reload()
    pg.wait_for_timeout(300)
    ok("aguanta un dato raro", "1 de 5" in pg.get_attribute('[data-did="2026-12-25"]', "aria-label"))
    b.close()
ok("sin errores de JavaScript", not errs, errs)
