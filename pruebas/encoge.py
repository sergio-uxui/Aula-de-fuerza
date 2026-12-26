"""El reproductor se encoge al bajar por un ejercicio y vuelve a crecer al subir, sin saltos."""
from comun import *
from playwright.sync_api import sync_playwright

U, _ = servir()
with sync_playwright() as p:
    b = p.chromium.launch(); er = []
    for w, h in ((393, 852), (375, 667), (320, 568)):
        g = b.new_context(viewport={"width": w, "height": h}, is_mobile=True, has_touch=True).new_page(); J = g.evaluate
        g.on("pageerror", lambda e: er.append(str(e)))
        g.goto(U + "#entreno"); g.wait_for_timeout(400); g.locator(".pl-list button").first.tap(); g.wait_for_timeout(900)
        t = f"{w}x{h}: "
        J("document.querySelector('#play').click()"); J("scrollTo(0,0)")
        alto = lambda: J("document.querySelector('#player').offsetHeight")
        a0, doc = alto(), J("document.documentElement.scrollHeight"); cv0 = J("document.querySelector('#cv').offsetHeight")
        ps = []
        for y in range(0, 460, 20):
            J(f"scrollTo(0,{y})"); g.wait_for_timeout(35)
            ps.append(J("()=>{const p=document.querySelector('#player').getBoundingClientRect(),l=document.querySelector('#logbox').getBoundingClientRect();return [scrollY,p.height,l.top-p.bottom,p.top]}"))
        ok(t + "se encoge poco a poco", all(x[1] >= z[1] - .6 for x, z in zip(ps, ps[1:])) and alto() < a0 * .75, [a0, alto()])
        ok(t + "la página no salta ni cambia de alto", [x[0] for x in ps] == list(range(0, 460, 20)) and abs(J("document.documentElement.scrollHeight") - doc) <= 2, [doc, J("document.documentElement.scrollHeight")])
        ok(t + "el contenido sube pegado, sin huecos", all(x[2] <= ps[0][2] + 1.5 for x in ps), [round(x[2]) for x in ps])
        ok(t + "el muñeco no mengua", abs(J("document.querySelector('#cv').offsetHeight") - cv0) <= 1, [cv0, J("document.querySelector('#cv').offsetHeight")])
        g.screenshot(path=CAP / f"encoge-{w}.png")
        f = J("(()=>{const e=document.querySelector('#point');return [e.getBoundingClientRect().height/e.offsetHeight,document.querySelector('#phase').checkVisibility({visibilityProperty:true})]})()")
        ok(t + "el consejo se reduce y lo secundario se oculta", abs(f[0] - .875) < .01 and not f[1], f)
        z = J("""()=>{const r=q=>document.querySelector(q).getBoundingClientRect(),p=r('#player'),m=r('#point'),c=r('.ctl'),s=r('.screen');return [m.top-s.bottom,c.top-m.bottom,p.bottom-c.bottom,innerWidth-r('#rep').right]}""")
        ok(t + "nada se pisa ni se sale", all(v >= -1 for v in z), z)
        q = g.locator("#play").bounding_box(); g.touchscreen.tap(q["x"] - 3, q["y"] + q["height"] / 2); g.wait_for_timeout(200)
        ok(t + "el play se toca bien aunque sea pequeño", g.locator("#play").get_attribute("aria-label") == "Pausar"); J("document.querySelector('#play').click()")
        r = g.locator("#rep").bounding_box(); g.mouse.click(r["x"] + r["width"] * .5, r["y"] + r["height"] / 2); g.wait_for_timeout(150)
        ok(t + "la barra funciona", 350 < int(g.input_value("#rep")) < 650, g.input_value("#rep"))
        J("scrollTo(0,0)"); g.wait_for_timeout(150)
        ok(t + "al subir vuelve entero", alto() > a0 * .9 and J("document.querySelector('#player').style.height") == "" and g.is_visible("#point"), [a0, alto()])
        g.context.close()
    # todos los consejos caben en dos líneas pequeñas
    g = b.new_context(viewport={"width": 375, "height": 760}, is_mobile=True, has_touch=True).new_page(); g.goto(U + "#biblioteca"); g.wait_for_timeout(400)
    g.on("pageerror", lambda e: er.append(str(e))); g.locator(".ecard").nth(3).click(); g.wait_for_timeout(900); a0 = g.evaluate("document.querySelector('#cv').offsetHeight")
    g.evaluate("scrollTo(0,400)"); g.wait_for_timeout(200)
    mal = g.evaluate("()=>{const t=document.querySelector('#point'),o=t.textContent,m=[];EX.forEach(e=>e.pts.forEach(x=>{t.textContent=x;if(t.scrollHeight>t.clientHeight+2)m.push(e.id+': '+x.length)}));t.textContent=o;return m}")
    ok("Todos los consejos caben", not mal, mal)
    ok("Desde la Biblioteca, donde el muñeco es más grande, también se ajusta", 136 <= g.evaluate("document.querySelector('#cv').offsetHeight") < a0, a0)
    g.screenshot(path=CAP / "encoge-biblioteca.png")
    # cambiar de ejercicio encogido, y salir
    g.evaluate("document.querySelector('#backbtn').click()"); g.wait_for_timeout(900); g.locator(".ecard").nth(5).click(); g.wait_for_timeout(900)
    ok("El siguiente ejercicio se abre entero", g.evaluate("document.querySelector('#player').style.height") == "" and g.is_visible("#point"))
    # con el dedo, fotograma a fotograma: con la muesca del iPhone y con la barra de Safari escondiéndose a mitad
    for nombre, muesca, barra in (("con muesca", 47, 0), ("con la barra de Safari", 0, 1)):
        c = b.new_context(viewport={"width": 393, "height": 760}, is_mobile=True, has_touch=True); g = c.new_page(); cd = c.new_cdp_session(g)
        g.on("pageerror", lambda e: er.append(str(e))); g.goto(U + "#entreno"); g.wait_for_timeout(500)
        # la muesca se imita con los mismos dos valores que la usan
        if muesca: g.add_style_tag(content=f"main.wrap{{padding-top:{16 + muesca}px!important}}.player{{top:{muesca}px!important}}")
        g.locator(".pl-list button").first.tap(); g.wait_for_timeout(900)
        g.evaluate("""()=>{window.L=[];const q=s=>document.querySelector(s).getBoundingClientRect(),f=()=>{const p=q('#player');L.push([p.top,p.height,q('#logbox').top-p.bottom]);requestAnimationFrame(f)};f()}""")
        toca = lambda k, y=None: cd.send("Input.dispatchTouchEvent", dict(type=k, touchPoints=[] if y is None else [dict(x=200, y=y)]))
        for vuelta in (1, -1):
            y0 = 720 if vuelta > 0 else 330; toca("touchStart", y0)
            for i in range(1, 45):
                toca("touchMove", y0 - vuelta * i * 9); g.wait_for_timeout(16)
                if barra and i == 18: g.set_viewport_size({"width": 393, "height": 852 if vuelta > 0 else 760}); g.wait_for_timeout(60)
            toca("touchEnd"); g.wait_for_timeout(300)
        L = g.evaluate("L"); mn = min(x[1] for x in L)
        ok(nombre + ": mientras se pliega, el contenido va pegado", all(abs(x[2] - L[0][2]) < 2 for x in L if x[1] > mn + 1), [round(x[2]) for x in L if x[1] > mn + 1 and abs(x[2] - L[0][2]) >= 2][:8])
        ok(nombre + ": el alto cambia sin saltos", all(abs(p[1] - q[1]) <= 28 for p, q in zip(L, L[1:])) and mn < 290, max(abs(p[1] - q[1]) for p, q in zip(L, L[1:])))
        c.close()
    ok("Sin errores", not er, er[:3])
    b.close()
