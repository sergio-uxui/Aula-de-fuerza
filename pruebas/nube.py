"""Sincronización con Supabase (simulado) entre dos dispositivos: choques, sin red, sesión caducada y cierre."""

from comun import *
import json, subprocess, time, urllib.parse
from playwright.sync_api import sync_playwright
from navegador import CONTRASTE

errs = []
DB = {}
S = {"n": 0, "valid": set(), "ref": {}, "down": False, "bad": []}
CORS = {"access-control-allow-origin": "*", "access-control-allow-headers": "*", "access-control-allow-methods": "*"}


def tok():
    S["n"] += 1
    a = f"a{S['n']}"
    r = f"r{S['n']}"
    S["valid"].add(a)
    S["ref"][r] = 1
    return {"access_token": a, "refresh_token": r, "expires_in": 3600, "user": {"id": "u1", "email": "s@x.es"}}


def h(route):
    q = route.request
    u = urllib.parse.urlparse(q.url)
    g = urllib.parse.parse_qs(u.query)
    R = lambda s, b="": route.fulfill(
        status=s, headers=CORS, body=b if isinstance(b, str) else json.dumps(b), content_type="application/json"
    )
    if q.method == "OPTIONS":
        return R(200)
    if S["down"]:
        return route.abort()
    if q.headers.get("apikey") != "sb_publishable_x":
        S["bad"].append(q.url)
        return R(401)
    if u.path == "/auth/v1/token":
        b = json.loads(q.post_data)
        if g["grant_type"][0] == "password":
            return R(200, tok()) if b["password"] == "bien" else R(400, {"error_code": "invalid_credentials"})
        if S["ref"].pop(b["refresh_token"], 0):
            return R(200, tok())
        return R(400, {})
    if u.path == "/auth/v1/logout":
        return R(204)
    if q.headers.get("authorization", "")[7:] not in S["valid"]:
        return R(401)
    if q.method == "GET":
        L = sorted(DB.items())
        o = int(g["offset"][0])
        return R(200, [{"id": k, "data": v} for k, v in L[o : o + 1000]])
    if q.method == "POST":
        b = json.loads(q.post_data)
        assert "merge-duplicates" in q.headers["prefer"] and g["on_conflict"][0] == "user_id,id"
        DB[b["id"]] = b["data"]
        return R(201)
    if q.method == "DELETE":
        DB.pop(g["id"][0][3:], None)
        return R(204)


def dev(b):
    c = b.new_context(
        viewport={"width": 393, "height": 760}, is_mobile=True, has_touch=True, device_scale_factor=1.5, service_workers="block"
    )
    c.route("https://prueba.supabase.co/**", h)
    pg = c.new_page()
    pg.on("pageerror", lambda e: errs.append(str(e)))
    return c, pg


U, _ = servir("window.AULA_SUPABASE={url:'https://prueba.supabase.co',key:'sb_publishable_x'};")


def menu(pg, on=True):
    if pg.is_visible("#menu") != on:
        pg.evaluate("document.querySelector('#v-peso .menubtn').click()" if on else "document.querySelector('#menu').close()")
        pg.wait_for_timeout(300)


dentro_de_acceso = lambda pg: pg.is_visible("#acceso")


def login(pg, pw="bien", ir=True):
    if not dentro_de_acceso(pg):
        menu(pg)
        pg.tap("#nb-in")
    pg.fill("#nb-mail", "s@x.es")
    pg.fill("#nb-pass", pw)
    pg.tap("#nb-form [type=submit]")
    pg.wait_for_timeout(1500)
    if ir and not dentro_de_acceso(pg):
        pg.evaluate("location.hash='peso'")
        pg.wait_for_timeout(100)


LS = lambda pg: json.loads(pg.evaluate("localStorage['aula-fuerza-pend-v1']||'{}'"))
st = lambda pg: pg.evaluate("document.querySelector('#v-entreno .rg-status').textContent")
nube = lambda pg: pg.is_visible("#v-peso .rg-ico")
aviso = lambda pg: pg.evaluate("document.querySelector('#v-peso .rg-status').offsetWidth>1")
with sync_playwright() as p:
    b = p.chromium.launch()
    ca, A = dev(b)
    A.goto(U + "icon-192.png")
    loc = {
        "series/p1-1-1_jalon": {
            "d": "2026-12-24",
            "ex": "jalon",
            "sets": [{"kg": 41, "r": 10}, {"kg": 41, "r": 10}],
            "nota": "",
            "run": 1,
            "m": 1,
            "s": 1,
        },
        "peso/2026-12-23": {"d": "2026-12-23", "kg": 82.4},
        "peso/2026-12-20": {"d": "2026-12-20", "kg": 83},
    }
    A.evaluate("o=>{localStorage['aula-fuerza-pend-v1']=JSON.stringify(o)}", loc)
    DB["peso/2026-12-20"] = {"d": "2026-12-20", "kg": 82.9}
    A.goto(U + "#peso")
    A.wait_for_timeout(600)
    ok("sin sesión solo se ve la entrada", dentro_de_acceso(A) and not A.is_visible("#v-peso"))
    pest = lambda g: g.evaluate("[...document.querySelectorAll('.tab')].filter(b=>b.offsetWidth).map(b=>b.innerText.trim())")
    ok("sin sesión hay dos pestañas", [x.lower() for x in pest(A)] == ["entrar", "biblioteca"], pest(A))
    ok("avisa de lo que hay sin subir", "3 cambios" in A.inner_text(".ac-pend"), A.inner_text(".ac-pend"))
    ok("abrir la entrada no pierde nada", LS(A) == loc)
    for modo in ("oscuro", "claro"):
        A.evaluate(f"document.documentElement.dataset.modo='{modo}'")
        A.wait_for_timeout(300)
        A.screenshot(path=CAP / f"nb_entrada_{modo}.png")
        ok(f"contraste de la entrada ({modo})", not A.evaluate(CONTRASTE), A.evaluate(CONTRASTE))
    A.evaluate("delete document.documentElement.dataset.modo")
    # la biblioteca es pública; lo demás no se alcanza ni con la dirección
    A.tap("#t-biblioteca")
    ok("la biblioteca es pública", A.is_visible("#v-biblioteca") and not dentro_de_acceso(A) and A.locator("#lib [data-lib]").count() + A.locator("#lib button").count() > 20)
    A.screenshot(path=CAP / "nb_biblioteca.png")
    A.locator("#lib button").first.click()
    A.wait_for_timeout(400)
    ok("se abre un ejercicio, sin las series del plan", A.is_visible("#v-ejercicio") and not A.is_visible("#planblk") and not A.is_visible("#logbox"))
    A.screenshot(path=CAP / "nb_ejercicio.png")
    A.tap("#backbtn")
    A.wait_for_timeout(500)
    ok("se vuelve a la biblioteca", A.is_visible("#v-biblioteca"))
    for x in ("inicio", "entreno", "dieta", "peso", "rutinas"):
        A.evaluate("h=>{location.hash=h}", x)
        A.wait_for_timeout(100)
        ok(f"#{x} lleva a entrar", dentro_de_acceso(A) and not A.is_visible(f'[data-view="{x}"]'))
    A.tap("#t-biblioteca")
    A.locator("#v-biblioteca .menubtn").click()
    ok("menú sin sesión", A.is_visible("#nb-in") and not A.is_visible("#dl-btn") and A.is_visible("#modo"))
    A.tap("#nb-in")
    ok("el menú lleva a entrar", dentro_de_acceso(A) and not A.is_visible("#menu"))
    A.fill("#nb-pass", "x")
    A.tap("#nb-ver")
    ok("se puede ver la contraseña", A.get_attribute("#nb-pass", "type") == "text")
    A.tap("#nb-ver")
    login(A, "mal")
    ok("contraseña mala", "no son correctos" in A.inner_text("#nb-msg") and dentro_de_acceso(A))
    login(A)
    A.wait_for_timeout(800)
    ok("con sesión vuelven las cinco pestañas", len(pest(A)) == 5 and "entrar" not in " ".join(pest(A)).lower(), pest(A))
    ok("sube lo local", set(DB) == set(loc) and not LS(A) and not dentro_de_acceso(A))
    ok("cuenta lo que ha subido", A.is_visible("#menu") and "2 registros" in A.inner_text("#nb-aviso"), A.inner_text("#nb-aviso"))
    ok("manda la nube en el choque", DB["peso/2026-12-20"]["kg"] == 82.9)
    ok("copia de lo local", "83" in A.evaluate("localStorage['aula-fuerza-pend-v1-antes-nube']"))
    ok("estado", st(A) == "Todo guardado")
    menu(A, False)
    A.wait_for_timeout(700)
    ok("guardado: solo la nube", nube(A) and not aviso(A) and not A.locator("#v-peso .rg-ico.sube").count())
    J = "(r=>[r.width,r.height])(document.querySelector('#v-peso .rg-ico').getBoundingClientRect())"
    ok("la nube es pequeña", max(A.evaluate(J)) <= 24, A.evaluate(J))
    for modo in ("oscuro", "claro"):
        A.evaluate(f"document.documentElement.dataset.modo='{modo}'")
        A.screenshot(path=CAP / f"nb_ico_{modo}.png")
    menu(A)
    A.locator("#nube").screenshot(path=CAP / "nb2.png")
    ok("contraseña no guardada", "bien" not in A.evaluate("JSON.stringify(localStorage)"))
    cb, B = dev(b)
    B.goto(U + "#peso")
    B.wait_for_timeout(400)
    login(B)
    ok("segundo dispositivo lo ve", "82,4" in B.inner_text("#pw-table") and not B.is_visible("#menu"))
    menu(B, False)
    B.fill("#pw-kg", "81,9")
    B.tap("#pw-form .btn")
    B.wait_for_timeout(500)
    ok("guarda desde B", any(v.get("kg") == 81.9 for v in DB.values()))
    A.evaluate("window.dispatchEvent(new Event('online'))")
    A.wait_for_timeout(500)
    ok("A se actualiza", "81,9" in A.inner_text("#pw-table"))
    menu(B, False)
    B.locator("[data-pwdel]").first.click()
    B.wait_for_timeout(200)
    print("tras un toque:", B.locator("[data-pwdel]").first.inner_text())
    B.locator("[data-pwdel]").first.click()
    B.wait_for_timeout(500)
    ok("borrar se sincroniza", not any(v.get("kg") == 81.9 for v in DB.values()))
    B.evaluate("REG.rut.save(1,{n:'Mía',dias:[{k:1,n:'A',ex:[{id:'jalon',s:3,r:'8-12'}]}]});REG.rut.use(1)")
    B.wait_for_timeout(500)
    A.evaluate("window.dispatchEvent(new Event('online'))")
    A.wait_for_timeout(500)
    ok("la rutina llega al otro dispositivo", A.evaluate("REG.rut.active()===1&&REG.rut.get(1).n==='Mía'"))
    S["down"] = True
    A.reload()
    A.wait_for_timeout(700)
    ok("sin red se ve lo guardado", "82,4" in A.inner_text("#pw-table"), st(A))
    menu(A, False)
    A.fill("#pw-kg", "81,1")
    A.tap("#pw-form .btn")
    A.wait_for_timeout(500)
    ok("sin red se apunta", len(LS(A)) == 1)
    ok("sin red vuelve el aviso", not nube(A) and aviso(A) and "Sin conexión" in st(A))
    menu(A)
    A.tap("#nb-out")
    A.wait_for_timeout(300)
    ok("no deja salir con pendientes", A.locator("#nb-out").count() == 1 and "sin subir" in A.inner_text("#nb-aviso"))
    S["down"] = False
    A.evaluate("window.dispatchEvent(new Event('online'))")
    A.wait_for_timeout(1200)
    ok("al volver la red sube", any(v.get("kg") == 81.1 for v in DB.values()) and not LS(A), st(A))
    S["valid"].clear()
    menu(A, False)
    A.fill("#pw-date", "2026-12-22")
    menu(A, False)
    A.fill("#pw-kg", "81,3")
    A.tap("#pw-form .btn")
    A.wait_for_timeout(700)
    ok("renueva la sesión sola", any(v.get("kg") == 81.3 for v in DB.values()))
    S["valid"].clear()
    S["ref"].clear()
    menu(A, False)
    A.fill("#pw-date", "2026-12-21")
    menu(A, False)
    A.fill("#pw-kg", "81,5")
    A.tap("#pw-form .btn")
    A.wait_for_timeout(700)
    ok("sesión caducada: avisa y conserva", len(LS(A)) == 1 and "caducado" in st(A), st(A))
    ok("sesión caducada: no echa", A.is_visible("#v-peso") and not dentro_de_acceso(A))
    menu(A)
    A.tap("#nb-in")
    ok("se vuelve a entrar desde el menú", dentro_de_acceso(A) and A.input_value("#nb-mail") == "s@x.es")
    A.screenshot(path=CAP / "nb_caducada.png")
    A.tap("#nb-no")
    ok("se puede dejar para luego", A.is_visible("#v-peso") and not dentro_de_acceso(A))
    login(A)
    A.wait_for_timeout(500)
    ok("al entrar otra vez sube", DB.get("peso/2026-12-21", {}).get("kg") == 81.5)
    for i in range(1300):
        DB[f"series/2020-01-01_x{i:04d}"] = {"d": "2020-01-01", "ex": "jalon", "sets": [{"kg": 1, "r": 1}], "nota": ""}
    A.reload()
    A.wait_for_timeout(1200)
    ok("más de 1000 filas", A.evaluate("Object.keys(JSON.parse(localStorage['aula-fuerza-nube-v1']).rows).length") == len(DB))
    otra = ca.new_page()
    otra.goto(U)
    otra.wait_for_timeout(600)
    ok("con sesión se ve la app", otra.is_visible("#v-inicio") and not dentro_de_acceso(otra))
    menu(A)
    A.tap("#nb-out")
    A.wait_for_timeout(800)
    ok("cerrar sesión lleva a la entrada", dentro_de_acceso(A) and not A.is_visible("#v-peso") and not A.is_visible("#menu"))
    ok("cerrar sesión limpia", "82,4" not in A.evaluate("document.querySelector('#pw-table').textContent+JSON.stringify(localStorage)"))
    ok("y cierra las otras pestañas", dentro_de_acceso(otra))
    A.go_back()
    A.wait_for_timeout(600)
    ok("volver atrás no enseña la app", not A.is_visible("#v-inicio") and not A.is_visible("#v-peso"), A.url)
    A.goto(U)
    A.wait_for_timeout(400)
    login(A, ir=False)
    ok("al entrar se empieza en Inicio", A.is_visible("#v-inicio") and not A.is_visible("#menu"))
    ok("cuenta fuera de Peso", A.locator("#v-peso #nube").count() == 0 and A.locator("#menu #nube").count() == 1)
    # sin configurar: igual que hoy
    c, D = dev(b)
    D.route("**/config.js", lambda r: r.fulfill(body="window.AULA_SUPABASE={url:'',key:''};", content_type="text/javascript"))
    D.goto(U + "#peso")
    D.wait_for_timeout(400)
    ok("sin configurar no cambia nada", D.locator("#nube").count() == 0 and D.is_visible("#v-peso"), st(D))
    b.close()
ok("sin errores de JavaScript", not errs and not S["bad"], (errs, S["bad"]))
