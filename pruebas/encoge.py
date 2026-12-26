"""Al bajar por un ejercicio el reproductor se pliega solo: lo hace el navegador, no el código."""
from comun import *
from playwright.sync_api import sync_playwright

U, _ = servir()
FILAS = "['.screen','#point','.ctl'].map(q=>{const r=document.querySelector(q).getBoundingClientRect();return [r.top,r.height]})"
VIGILA = """()=>{window.L=[];window.M=[];const r=q=>document.querySelector(q).getBoundingClientRect(),
  f=()=>{L.push([scrollY,r('.screen').top,r('#point').top,r('.ctl').top,r('.screen').height,r('#point').height,r('.ctl').height,r('#logbox').top+scrollY]);requestAnimationFrame(f)};f();
  new MutationObserver(l=>l.forEach(m=>M.push((m.target.id||m.target.className)+' '+m.attributeName))).observe(document.querySelector('#v-ejercicio'),{attributes:true,attributeFilter:['style','class','width','height'],subtree:true})}"""

with sync_playwright() as p:
    b = p.chromium.launch(); er = []
    for w, h, muesca, barra in ((393, 852, 0, 0), (393, 852, 47, 0), (393, 760, 0, 1), (375, 667, 0, 0), (320, 568, 0, 0)):
        c = b.new_context(viewport={"width": w, "height": h}, is_mobile=True, has_touch=True); g = c.new_page(); J = g.evaluate; cd = c.new_cdp_session(g)
        g.on("pageerror", lambda e: er.append(str(e)))
        g.goto(U + "#entreno"); g.wait_for_timeout(500)
        if muesca: g.add_style_tag(content=f"main.wrap{{padding-top:{16 + muesca}px!important}}#v-ejercicio{{--arr:{muesca}px!important}}")
        if barra: g.add_style_tag(content='#v-ejercicio{--a:167px!important}')  # en Safari svh no cambia con la barra; aquí sí
        g.locator(".pl-list button").first.tap(); g.wait_for_timeout(900)
        t = f"{w}x{h}{' con muesca' if muesca else ''}{' con barra de Safari' if barra else ''}: "
        J("document.querySelector('#play').click()"); g.wait_for_timeout(100)
        entero = J("document.querySelector('#ends').getBoundingClientRect().bottom-document.querySelector('.screen').getBoundingClientRect().top")
        J(VIGILA)
        toca = lambda k, y=None: cd.send("Input.dispatchTouchEvent", dict(type=k, touchPoints=[] if y is None else [dict(x=w / 2, y=y)]))
        for vuelta in (1, -1):
            y0 = h - 40 if vuelta > 0 else h - 40 - 45 * 8; toca("touchStart", y0)
            for i in range(1, 46):
                toca("touchMove", y0 - vuelta * i * 8); g.wait_for_timeout(16)
                if barra and i == 20: g.set_viewport_size({"width": w, "height": 852 if vuelta > 0 else h}); g.wait_for_timeout(60)
            toca("touchEnd"); g.wait_for_timeout(300)
            if vuelta > 0:
                f = J(FILAS); y = J("scrollY")
                ok(t + "muñeco, consejo y mando quedan pegados uno bajo otro", y > 250 and abs(f[0][0] - muesca) < 1 and all(abs(q[0] - (o[0] + o[1])) <= 1.6 for o, q in zip(f, f[1:])), [y, f])
                alto = f[2][0] + f[2][1] - f[0][0]
                ok(t + "ocupa mucho menos que entero", alto < entero * .75 and alto / h < .43, [round(entero), round(alto), f"{alto / h:.0%}"])
                ok(t + "lo demás queda escondido detrás", J("""()=>['#phase','.levrow','.curva','#ends'].every(q=>{const r=document.querySelector(q).getBoundingClientRect(),s=document.querySelector('.screen').getBoundingClientRect(),e=document.elementFromPoint(r.left+r.width/2,Math.max(s.top+1,r.top+r.height/2));return !e||!e.closest(q)})"""))
                g.screenshot(path=CAP / f"encoge-{w}{'m' if muesca else ''}{'b' if barra else ''}.png")
                q = g.locator("#play").bounding_box(); g.touchscreen.tap(q["x"] + 4, q["y"] + 22); g.wait_for_timeout(150)
                ok(t + "el play funciona plegado", g.locator("#play").get_attribute("aria-label") == "Pausar" and q["height"] >= 44); J("document.querySelector('#play').click()")
                r = g.locator("#rep").bounding_box(); g.mouse.click(r["x"] + r["width"] * .5, r["y"] + r["height"] / 2); g.wait_for_timeout(150)
                ok(t + "la barra también", 350 < int(g.input_value("#rep")) < 650, g.input_value("#rep"))
                J("()=>{L.length=0;M.length=0}") if barra == 0 else None
        L, M = J("L"), J("M")
        # el muñeco parado no se repinta: cualquier cambio de estilo durante el gesto sería código moviendo cosas
        malos = [m for m in M if not m.startswith(("play", "cv", "fill", "phase", "rep")) and "line" not in m]
        ok(t + "al desplazar, el código no toca ni un estilo", barra or not malos, malos[:6])
        ok(t + "ninguna fila cambia de alto", all(max(x[i] for x in L) - min(x[i] for x in L) < .6 for i in (4, 5, 6)), [[min(x[i] for x in L), max(x[i] for x in L)] for i in (4, 5, 6)])
        ok(t + "la página no se recoloca", max(x[7] for x in L) - min(x[7] for x in L) < 1.1, [min(x[7] for x in L), max(x[7] for x in L)])
        c.close()
    # todos los consejos caben, y el salto a otro ejercicio empieza arriba y entero
    for w in (430, 393, 375):
        g = b.new_context(viewport={"width": w, "height": 760}, is_mobile=True, has_touch=True).new_page(); g.on("pageerror", lambda e: er.append(str(e)))
        g.goto(U + "#biblioteca"); g.wait_for_timeout(400); g.locator(".ecard").nth(3).click(); g.wait_for_timeout(900)
        mal = g.evaluate("()=>{const t=document.querySelector('#point'),o=t.textContent,m=[];EX.forEach(e=>e.pts.forEach(x=>{t.textContent=x;if(t.scrollHeight>t.clientHeight+1)m.push(e.id+': '+x.length)}));t.textContent=o;return m}")
        ok(f"Todos los consejos caben a {w}", not mal, mal)
        g.evaluate("scrollTo(0,300)"); g.wait_for_timeout(150)
        ok(f"Desde la Biblioteca el consejo no queda tapado a {w}", g.evaluate("(()=>{const r=document.querySelector('#point').getBoundingClientRect();return [r.top+8,r.bottom-8].every(y=>document.elementFromPoint(40,y).id==='point')})()")); g.evaluate("scrollTo(0,0)")
        z = g.evaluate("()=>{const r=q=>document.querySelector(q).getBoundingClientRect(),c=r('#curve'),l=r('.rail .line');return [c.left-l.left,c.right-l.right]}")
        ok(f"La curva va alineada con la barra a {w}", all(abs(v) < 1 for v in z), z)
    g.evaluate("scrollTo(0,400)"); g.wait_for_timeout(200); g.evaluate("document.querySelector('#backbtn').click()"); g.wait_for_timeout(900); g.locator(".ecard").nth(5).click(); g.wait_for_timeout(900)
    ok("El siguiente ejercicio se abre entero", not g.evaluate("/plegado|cerrado|stuck/.test(document.body.className)") and g.evaluate("scrollY") == 0)
    ok("Sin errores", not er, er[:3])
    b.close()
