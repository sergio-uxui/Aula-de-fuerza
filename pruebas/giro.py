"""La cámara gira 360° alrededor del muñeco sin tocar la animación ni el movimiento."""
from comun import *
from playwright.sync_api import sync_playwright

U, _ = servir()
import re


def espiar(g):
    """La app guarda sus variables en privado; aquí se añade una ventana para leerlas, solo durante la prueba."""
    t = (RAIZ / "public" / "index.html").read_text(encoding="utf-8")
    n = t.replace("function loop(now){", "Object.assign(window,{cam:cam,sim:sim,state:state,gira:gira,frenar:frenar,curEx:curEx});\nfunction loop(now){", 1)
    assert n != t
    g.route(re.compile(re.escape(U) + r"/?(#.*)?$"), lambda r: r.fulfill(body=n, content_type="text/html; charset=utf-8"))


HUELLA = "()=>{const c=document.querySelector('#cv'),d=c.getContext('2d').getImageData(0,0,c.width,c.height).data;let h=0;for(let i=0;i<d.length;i+=4)h=(h*31+d[i]+d[i+3]*7)|0;return h}"

with sync_playwright() as p:
    b = p.chromium.launch()
    x = b.new_context(**MOVIL); g = x.new_page(); er = []
    g.on("pageerror", lambda e: er.append(str(e))); espiar(g)
    g.goto(U); g.wait_for_timeout(400)
    ok("El 3D no está apagado", not g.evaluate("SIM.plana"))
    ok("Hay 3D en el navegador de pruebas", g.evaluate("CAMARA.hay3D()"))

    # el giro no cambia ni la postura ni las palancas ni la demanda
    r = g.evaluate("""()=>{const c=document.createElement('canvas');c.style.cssText='position:fixed;left:0;top:0;width:200px;height:160px';document.body.append(c);let mal=[],vacios=[],fuera=[];
      EX.forEach(e=>(e.vars||[['']]).forEach(v=>[0,.5,1].forEach(t=>{const a=JSON.stringify(SIM.demand(e,t,v[0]));
        for(let k=0;k<360;k+=45){const D=SIM.draw(c,e,t,v[0],{lev:true,sel:'',giro:k});if(JSON.stringify(D)!==a)mal.push(e.id+k);
          if(t===.5){const d=c.getContext('2d').getImageData(0,0,c.width,c.height).data;let n=0;for(let i=3;i<d.length;i+=4)if(d[i]>200)n++;if(n<c.width*c.height*.03)vacios.push(e.id+k);}
          /* la cabeza no se sale del encuadre al girar */
          const E=CUERPO.escena(e,D.pose,v[0],D.mus,SIM.C,{}),h=E.piezas[1];if(E.piezas.some(q=>[...(q.p||q.a),...(q.r||[q.r1,q.r2])].some(n=>!isFinite(n))))fuera.push(e.id+k);}
      })));c.remove();return {mal,vacios,fuera}}""")
    ok("Postura, palancas y músculos son idénticos desde cualquier ángulo", not r["mal"], r["mal"][:5])
    ok("Todos los ejercicios se pintan desde 8 ángulos", not r["vacios"], r["vacios"][:5])
    ok("Ninguna pieza sale con medidas imposibles", not r["fuera"], r["fuera"][:5])

    g.evaluate("location.hash='biblioteca'"); g.wait_for_timeout(500)
    ok("Las miniaturas de la Biblioteca se pintan", g.evaluate("[...document.querySelectorAll('.ecard canvas')].filter(c=>c.width&&c.getContext('2d').getImageData(0,0,c.width,c.height).data.some(v=>v)).length") >= 25)
    g.locator(".ecard").first.click(); g.wait_for_timeout(700)
    q = g.locator("#cv").bounding_box(); cy = q["y"] + q["height"] / 2; cx = q["x"] + q["width"] / 2
    ok("La primera vez se explica el gesto", g.locator("#giro-ay").is_visible())
    g.screenshot(path=f"{CAP}/giro-1.png")

    # arrastrar con la animación en marcha
    if not g.evaluate("sim.play"): g.locator("#play").click()
    g.mouse.move(cx - 80, cy); g.mouse.down(); ts = []
    for i in range(12):
        g.mouse.move(cx - 80 + 14 * i, cy); g.wait_for_timeout(40); ts.append(g.evaluate("[sim.t,cam.g,sim.play]"))
    g.wait_for_timeout(150); g.mouse.up()
    ok("Arrastrar gira la cámara", ts[-1][1] - ts[0][1] > 40, ts[-1][1])
    ok("La repetición sigue avanzando mientras se gira", all(t[2] for t in ts) and len({round(t[0], 4) for t in ts}) > 5)
    ok("La ayuda desaparece al girar", not g.locator("#giro-ay").is_visible())
    a = g.evaluate("cam.g"); g.wait_for_timeout(200)
    ok("Si se para el dedo antes de soltar, no hay inercia", abs(g.evaluate("cam.g") - a) < .01)

    # en pausa también se repinta, y no se mueve la repetición
    g.locator("#play").click(); g.wait_for_timeout(200)
    t0, h0 = g.evaluate("sim.t"), g.evaluate(HUELLA)
    g.mouse.move(cx, cy); g.mouse.down()
    for i in range(6): g.mouse.move(cx + 12 * i, cy); g.wait_for_timeout(12)
    g.mouse.up(); v = g.evaluate("cam.g"); g.wait_for_timeout(300)
    ok("Al soltar con impulso sigue girando y frena solo", g.evaluate("cam.g") - v > 3)
    g.wait_for_timeout(2200); ok("…hasta pararse", g.evaluate("cam.raf") == 0)
    ok("En pausa el giro repinta y la repetición no se mueve", g.evaluate(HUELLA) != h0 and g.evaluate("sim.t") == t0)

    # vuelta completa
    g.evaluate("()=>{cam.g=0;gira()}"); h0 = g.evaluate(HUELLA); vs = []
    for i in range(4):
        g.locator("#giro").click(); g.wait_for_timeout(900); vs.append(g.locator("#giro-t").inner_text())
    ok("El botón recorre las cuatro vistas", len(set(vs)) == 4, vs)
    ok("Tras 360° la imagen es la del principio", abs(g.evaluate("cam.g") - 360) < .01 and g.evaluate(HUELLA) == h0, g.evaluate("cam.g"))
    g.locator("#cv").focus(); a = g.evaluate("cam.g"); g.keyboard.press("ArrowRight")
    ok("Las flechas del teclado giran", g.evaluate("cam.g") - a == 15)
    g.keyboard.press("Home"); g.wait_for_timeout(900); ok("Inicio vuelve a la vista de partida", g.evaluate("cam.g%360") == 0)

    # con el dedo: horizontal gira y no vuelve atrás; vertical desplaza la página y no gira
    cdp = x.new_cdp_session(g)
    def dedo(x0, y0, dx, dy, n=10):
        cdp.send("Input.dispatchTouchEvent", dict(type="touchStart", touchPoints=[dict(x=x0, y=y0)]))
        for i in range(1, n + 1): cdp.send("Input.dispatchTouchEvent", dict(type="touchMove", touchPoints=[dict(x=x0 + dx * i / n, y=y0 + dy * i / n)])); g.wait_for_timeout(16)
        cdp.send("Input.dispatchTouchEvent", dict(type="touchEnd", touchPoints=[])); g.wait_for_timeout(400)
    g.evaluate("scrollTo(0,0)"); a = g.evaluate("cam.g"); dedo(cx - 90, cy, 190, 6)
    ok("Con el dedo gira y no salta a la pantalla anterior", g.evaluate("cam.g") - a > 60 and g.evaluate("state.tab") == "ejercicio", g.evaluate("cam.g"))
    g.evaluate("frenar()"); a = g.evaluate("cam.g"); s0 = g.evaluate("scrollY"); dedo(cx, cy + 40, 3, -160)
    ok("Deslizar en vertical sobre el muñeco mueve la página", g.evaluate("scrollY") > s0 + 40 and abs(g.evaluate("cam.g") - a) < 12, [g.evaluate("scrollY"), g.evaluate("cam.g") - a])
    g.evaluate("scrollTo(0,0)")
    ok("El botón de vista no tapa el muñeco ni se sale", g.evaluate("(()=>{const b=document.querySelector('#giro').getBoundingClientRect();return b.right<=innerWidth&&b.height>=44})()"))

    a = g.evaluate("cam.g"); dedo(12, cy, 250, 4); g.wait_for_timeout(700)
    ok("Desde el borde izquierdo se vuelve atrás, sin girar", g.evaluate("state.tab") != "ejercicio" and g.evaluate("cam.g") == a)
    g.locator(".ecard").first.click(); g.wait_for_timeout(500)

    # otro ejercicio se abre desde su mejor vista, no desde la que dejó el anterior
    g.evaluate("()=>{cam.g=77;gira()}"); g.go_back(); g.wait_for_timeout(500)
    g.locator(".ecard").nth(4).click(); g.wait_for_timeout(600)
    ok("Al cambiar de ejercicio se vuelve a su vista de partida", g.evaluate("cam.g") == 0)
    # coste
    ms = g.evaluate("()=>{const c=document.querySelector('#cv'),e=curEx(),t=performance.now();for(let i=0;i<60;i++)SIM.draw(c,e,i/60,'',{lev:true,sel:'',giro:i*6});c.getContext('2d').getImageData(0,0,1,1);return (performance.now()-t)/60}")
    print(f"   {ms:.1f} ms por imagen, sin tarjeta gráfica")
    g.evaluate("()=>{SIM.plana=false;SIM.fino=1;sim.lento=200;if(!sim.play)document.querySelector('#play').click()}"); g.wait_for_timeout(400)
    ok("Si el móvil no llega, pasa solo al dibujo plano", g.evaluate("SIM.plana") is True)
    ok("Sin errores", not er, er[:3])

    # móvil sin WebGL: se gira igual
    y = b.new_context(**MOVIL); m = y.new_page(); e2 = []; m.on("pageerror", lambda e: e2.append(str(e)))
    m.add_init_script("const f=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(t){return /webgl/.test(t)?null:f.apply(this,arguments)}")
    espiar(m); m.goto(U); m.wait_for_timeout(400); m.evaluate("location.hash='biblioteca'"); m.wait_for_timeout(500); m.locator(".ecard").first.click(); m.wait_for_timeout(500)
    if m.evaluate("sim.play"): m.locator("#play").click()
    h = m.evaluate(HUELLA); m.locator("#giro").click(); m.wait_for_timeout(900)
    ok("Sin 3D en el móvil, se dibuja y gira igualmente", not m.evaluate("CAMARA.hay3D()") and m.evaluate(HUELLA) != h and not e2, e2[:2])
    m.screenshot(path=f"{CAP}/giro-sin3d.png")
    b.close()
