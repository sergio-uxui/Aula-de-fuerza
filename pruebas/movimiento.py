"""Los movimientos: que cada paso use el suyo, que no dejen restos y que nunca retrasen lo que se toca."""
from comun import *
from playwright.sync_api import sync_playwright

U, _ = servir()
RESTOS = """()=>{const m=[];if(/\\bmv/.test(document.body.className))m.push('body '+document.body.className);
  document.querySelectorAll('[data-view]').forEach(v=>{if(/mv-/.test(v.className)||v.style.cssText.trim()||v.hasAttribute('aria-hidden'))m.push(v.id+' '+v.className+' '+v.style.cssText)});
  const c=document.querySelectorAll('.mv-copia').length;if(c)m.push(c+' copias');return m}"""
VIS = "[...document.querySelectorAll('[data-view]')].filter(v=>!v.hidden).map(v=>v.id).join()"

with sync_playwright() as p:
    b = p.chromium.launch(); c = b.new_context(**MOVIL); g = c.new_page(); er = []
    g.on("pageerror", lambda e: er.append(str(e))); J = g.evaluate
    g.goto(U + "#biblioteca"); g.wait_for_timeout(600)

    # la cápsula
    cap = "(()=>{const s=getComputedStyle(document.querySelector('.tabs'),'::before'),b=document.querySelector('.tab[aria-selected=true]').getBoundingClientRect(),x=5+new DOMMatrix(s.transform).e;return Math.abs(x+parseFloat(s.width)/2-(b.left+b.width/2))})()"
    ok("La cápsula está bajo su sección", J(cap) < 1.5, J(cap))
    g.locator("#t-peso").tap(); g.wait_for_timeout(60); d = J(cap)
    g.wait_for_timeout(700); ok("…se desliza hasta la nueva y se para en ella", d > 5 and J(cap) < 1.5, [d, J(cap)])
    g.locator("#t-biblioteca").tap(); g.wait_for_timeout(600)

    # abrir y volver: el cambio es inmediato y al acabar no queda nada
    J("scrollTo(0,300)"); g.wait_for_timeout(200)
    r = J("()=>{document.querySelectorAll('.ecard')[5].click();return [MOV.activo(),!!document.querySelector('body>.mv-copia.ecard')]}")
    ok("Desde la Biblioteca, la tarjeta se convierte en la pantalla", r == [True, True], r)
    ok("Por dentro ya se está en el ejercicio", J(VIS) == "v-ejercicio" and J("scrollY") == 0)
    ok("La biblioteca se sigue viendo detrás", J("getComputedStyle(document.querySelector('#v-biblioteca')).display") == "block")
    g.wait_for_timeout(900); ok("No quedan restos al abrir", J(RESTOS) == [], J(RESTOS))
    J("scrollTo(0,200)"); g.wait_for_timeout(100); y0 = J("document.querySelector('#player').getBoundingClientRect().top")
    y1 = J("()=>new Promise(r=>{addEventListener('hashchange',()=>{const p=document.querySelector('#player');r(p.getBoundingClientRect().top)},{once:true});document.querySelector('#backbtn').click()})")
    ok("El reproductor, pegado arriba, no salta al salir", abs(y0 - y1) < 2, [y0, y1])
    ok("Se vuelve a la misma altura de la lista", abs(J("scrollY") - 300) < 2, J("scrollY"))
    g.wait_for_timeout(900); ok("No quedan restos al volver", J(RESTOS) == [], J(RESTOS))

    # prisas: abrir y volver sin esperar
    for i in range(4):
        J("document.querySelectorAll('.ecard')[2].click()"); g.wait_for_timeout(90)
        J("document.querySelector('#backbtn').click()"); g.wait_for_timeout(110)
    g.wait_for_timeout(1000); ok("Tocar deprisa no rompe nada", J(VIS) == "v-biblioteca" and J(RESTOS) == [], [J(VIS), J(RESTOS)])

    # empuje, y pantallas dentro de pantallas
    g.locator("#t-entreno").tap(); g.wait_for_timeout(600)
    J("document.querySelector('.pl-list button').click()"); g.wait_for_timeout(60)
    t = J("new DOMMatrix(getComputedStyle(document.querySelector('#v-ejercicio')).transform).e"), J("new DOMMatrix(getComputedStyle(document.querySelector('#v-entreno')).transform).e")
    ok("Al entrar, la nueva viene de la derecha y la anterior cede a la izquierda", t[0] > 20 and t[1] < -1, t)
    g.wait_for_timeout(900)

    # con el dedo
    cd = c.new_cdp_session(g)
    def toca(k, x=None): cd.send("Input.dispatchTouchEvent", dict(type=k, touchPoints=[] if x is None else [dict(x=x, y=640)]))
    def arrastra(a, z):
        toca("touchStart", a)
        for x in range(a, z, 12): toca("touchMove", x); g.wait_for_timeout(16)
    arrastra(20, 110); g.wait_for_timeout(120)
    ok("Al arrastrar se ve debajo la pantalla anterior", J("getComputedStyle(document.querySelector('#v-entreno')).display") == "block" and J("document.querySelector('#nav').offsetHeight") > 0)
    toca("touchEnd"); g.wait_for_timeout(700); ok("Si no se llega, vuelve a su sitio", J(VIS) == "v-ejercicio" and J(RESTOS) == [], J(RESTOS))
    arrastra(20, 300); toca("touchEnd"); g.wait_for_timeout(1100)
    ok("Si se llega, se vuelve sin restos", J(VIS) == "v-entreno" and J(RESTOS) == [], [J(VIS), J(RESTOS)])

    # menú y hojas
    J("document.querySelector('#v-entreno [data-menu]').click()"); g.wait_for_timeout(700)
    m = g.locator("#menu").bounding_box(); ok("El menú cabe y queda arriba a la derecha", m["x"] >= 0 and m["x"] + m["width"] <= 393 and m["y"] < 20 and m["height"] < 750, m)
    x = g.locator("#mclose").bounding_box(); h = J("(()=>{const r=document.querySelector('#v-entreno [data-menu]').getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2]})()")
    ok("La cruz queda donde estaba el botón", abs(x["x"] + x["width"] / 2 - h[0]) < 16 and abs(x["y"] + x["height"] / 2 - h[1]) < 16, [x, h])
    r = J("()=>{document.querySelector('#mclose').click();return [document.querySelector('#menu').open,document.querySelectorAll('.mv-copia').length]}")
    ok("Al cerrarlo ya está cerrado y una copia se recoge", r[0] is False and r[1] == 2, r)
    g.wait_for_timeout(500); ok("La copia desaparece", J(RESTOS) == [], J(RESTOS))

    # acordeones: crecen poco a poco, se pueden cortar a medias y al final no queda nada fijado
    J("location.hash='biblioteca'"); g.wait_for_timeout(700); J("document.querySelectorAll('.ecard')[0].click()"); g.wait_for_timeout(900)
    D = "[...document.querySelectorAll('details.fila')].filter(d=>d.offsetHeight)[1]"
    H = f"{D}.getBoundingClientRect().height"; toca2 = f"{D}.querySelector('summary').click()"
    h0 = J(H); J(toca2); hs = []
    for i in range(8): g.wait_for_timeout(30); hs.append(J(H))
    g.wait_for_timeout(600); h1 = J(H)
    ok("El acordeón se abre creciendo, sin saltos ni pasarse", h1 > h0 + 40 and any(h0 + 3 < h < h1 - 3 for h in hs) and hs == sorted(hs) and max(hs) <= h1 + 1, [h0, hs, h1])
    J(toca2); g.wait_for_timeout(110); m = J(H); J(toca2); m2 = J(H); g.wait_for_timeout(700)
    ok("Si se toca a medio cerrar, vuelve a abrirse desde ahí", h0 < m < h1 and abs(m2 - m) < 25 and abs(J(H) - h1) < 1 and J(D + ".open"), [m, m2, J(H)])
    J(toca2); g.wait_for_timeout(700)
    ok("Al cerrarse queda como al principio", abs(J(H) - h0) < 1 and not J(D + ".open") and J(D + ".style.cssText") == "" and J(D + ".className") == "fila", [J(H), J(D + ".style.cssText")])
    J("document.querySelector('#backbtn').click()"); g.wait_for_timeout(800)
    g.locator("#t-dieta").tap(); g.wait_for_timeout(500)
    L = "[...document.querySelectorAll('.di-list>li')].map(l=>l.getBoundingClientRect().height)"
    n = J("document.querySelectorAll('.di-det').length"); a = J(L); ab = J("[...document.querySelectorAll('.di-ab')].findIndex(b=>b.getAttribute('aria-expanded')==='true')"); o = 3 if ab != 3 else 1
    r = J(f"()=>{{document.querySelectorAll('.di-ab')[{o}].click();return {L}}}"); g.wait_for_timeout(120); md = J(L); g.wait_for_timeout(700); z = J(L)
    ok("En Dieta, una comida se cierra mientras otra se abre", max(abs(p - q) for p, q in zip(a, r)) < 2 and z[ab] < md[ab] < a[ab] and a[o] < md[o] < z[o], [a, r, md, z])
    ok("…y solo queda un detalle", n == 1 and J("document.querySelectorAll('.di-det').length") == 1 and J(RESTOS) == [], J(RESTOS))
    g.locator("#t-entreno").tap(); g.wait_for_timeout(600)

    # al tocar
    q = g.locator(".pl-list button").nth(1).bounding_box(); g.mouse.move(q["x"] + 100, q["y"] + 20); g.mouse.down(); g.wait_for_timeout(180)
    e = J("new DOMMatrix(getComputedStyle(document.querySelectorAll('.pl-list button')[1]).transform).a"); g.mouse.move(5, 5); g.mouse.up(); g.wait_for_timeout(600)
    ok("Lo que se toca cede un poco y vuelve", .9 < e < 1 and J("getComputedStyle(document.querySelectorAll('.pl-list button')[1]).transform") == "none", e)
    ok("Sin errores", not er, er[:3])

    # quien pide menos movimiento no lo tiene
    c2 = b.new_context(**MOVIL, reduced_motion="reduce"); g = c2.new_page(); g.on("pageerror", lambda e: er.append(str(e))); g.goto(U + "#biblioteca"); g.wait_for_timeout(500)
    r = g.evaluate("()=>{document.querySelectorAll('.ecard')[1].click();return [MOV.activo(),document.getAnimations().filter(a=>a.playState==='running').length]}")
    ok("Con 'reducir movimiento' cambia al instante", r == [False, 0] and not er, [r, er[:2]])
    b.close()
