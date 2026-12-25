"""Inicio: los cálculos de fuerza, peso y semana se comparan con una cuenta hecha aparte en Python."""

from comun import *

URL, _ = servir()
from playwright.sync_api import sync_playwright
import json, datetime as D, random

errs = []
U = URL
iso = lambda d: d.isoformat()


def pdate(i, start):  # i-ésimo entreno: L M J V
    w, k = divmod(i, 4)
    return start + D.timedelta(days=7 * w + [0, 1, 3, 4][k])


with sync_playwright() as p:
    b = p.chromium.launch()

    def page(now, data, w=393):
        c = b.new_context(
            viewport={"width": w, "height": 760}, is_mobile=w < 800, has_touch=True, device_scale_factor=1.5, timezone_id="Europe/Madrid"
        )
        pg = c.new_page()
        pg.on("pageerror", lambda e: errs.append(str(e)))
        pg.clock.set_fixed_time(now)
        pg.goto(U)
        pg.evaluate("o=>localStorage['aula-fuerza-pend-v1']=JSON.stringify(o)", data)
        pg.reload()
        pg.wait_for_timeout(300)
        return pg

    T = lambda pg: pg.inner_text("#in-home").replace("\n", " ")
    # vacío
    pg = page("2026-12-25T10:00:00+01:00", {})
    ok("se abre en Inicio", pg.is_visible("#v-inicio"))
    print("VACÍO:", T(pg))
    pg.screenshot(path=CAP / "i0.png", full_page=True)
    pg.tap("[data-inses]")
    pg.wait_for_timeout(300)
    ok("abre el entreno", pg.is_visible("#logbox"), pg.inner_text("#dt-t"))
    pg.tap("#backbtn")
    pg.wait_for_timeout(600)
    ok("la flecha vuelve a Inicio", pg.is_visible("#v-inicio"))
    pg.tap("[data-inses]")
    pg.wait_for_timeout(300)
    pg.go_back()
    pg.wait_for_timeout(400)
    ok("gesto atrás vuelve a Inicio", pg.is_visible("#v-inicio"))
    # a mitad del plan
    PLAN = pg.evaluate("PLAN.map(p=>p.ex.map(e=>[e.id,e.p.map(x=>x[0].split(' ').reduce((a,y)=>a+ +y.split('x')[0],0))]))")
    random.seed(4)
    st = D.date(2027, 1, 4)
    data = {}
    recs = {}
    hist = []
    N = 20
    base = {}
    for i in range(N):
        m, s = i // 8 + 1, i % 8 + 1
        d = pdate(i, st)
        for ex, ns in PLAN[s - 1]:
            bw = ex in ("dominada", "fondos")
            k0 = base.setdefault((s, ex), 0 if bw else random.choice([20, 30, 40, 60]))
            kg = k0 + (m - 1) * random.choice([0, 1, 2.5, -1]) if not bw else (m - 1) * 2.5
            r = random.choice([8, 9, 10, 11])
            sets = [{"kg": kg, "r": r}] * ns[m - 1]
            data[f"series/p1-{m}-{s}_{ex}"] = {"d": iso(d), "ex": ex, "sets": sets, "nota": "", "run": 1, "m": m, "s": s}
            hist.append((d, m, s, ex, kg, r))
    last = pdate(N - 1, st)
    W = {}
    for j in range(0, (last - st).days + 1, 3):
        dd = st + D.timedelta(days=j)
        W[dd] = round(84.5 - j * 0.06 + random.uniform(-0.3, 0.3), 1)
        data["peso/" + iso(dd)] = {"d": iso(dd), "kg": W[dd]}
    data["ajustes/peso"] = {"meta": 80}
    now = last
    print("último entreno", last, last.strftime("%A"))
    # ---- cálculo aparte
    ws = sorted(W.items())
    bw = sum(v for _, v in ws[-3:]) / 3
    e = lambda ex, kg, r: (kg + (bw if ex in ("dominada", "fondos") else 0)) * (1 + r / 30)
    E = {(m, s, ex): e(ex, kg, r) for d, m, s, ex, kg, r in hist}
    cmpm = {}
    for (m, s, ex), v in E.items():
        if (m - 1, s, ex) in E and E[m - 1, s, ex] > 0:
            cmpm.setdefault(m, []).append((v / E[m - 1, s, ex] - 1) * 100)
    cl = lambda l: sum(max(-25, min(25, x)) for x in l) / len(l)
    M = max(cmpm)
    acc = 1
    for m in cmpm:
        acc *= 1 + cl(cmpm[m]) / 100
    q = [(d, v) for d, v in ws if (now - d).days <= 28]
    X = [(d - q[0][0]).days for d, _ in q]
    Y = [v for _, v in q]
    mx, my = sum(X) / len(X), sum(Y) / len(Y)
    sl = sum((x - mx) * (y - my) for x, y in zip(X, Y)) / sum((x - mx) ** 2 for x in X)
    nowkg = my + sl * (X[-1] - mx)
    eta = q[-1][0] + D.timedelta(days=round((80 - nowkg) / sl))
    pg = page(iso(now) + "T20:00:00+01:00", data)
    o = pg.evaluate(f"INICIO.calc('{iso(now)}')")
    ok(
        "fuerza",
        abs(o["fza"]["pc"] - cl(cmpm[M])) < 1e-6 and o["fza"]["m"] == M and len(o["fza"]["l"]) == len(cmpm[M]),
        (round(o["fza"]["pc"], 3), round(cl(cmpm[M]), 3), len(cmpm[M])),
    )
    ok("acumulado", abs(o["fza"]["acc"] - (acc - 1) * 100) < 1e-6, round(o["fza"]["acc"], 2))
    ok("sube/baja", o["fza"]["up"] == sum(x > 0.5 for x in cmpm[M]) and o["fza"]["dn"] == sum(x < -0.5 for x in cmpm[M]))
    ok("peso por semana", abs(o["kg"]["sem"] - sl * 7) < 1e-6, round(sl * 7, 3))
    ok("fecha objetivo", o["kg"]["eta"] == iso(eta), (o["kg"]["eta"], iso(eta)))
    ok("semana", o["sem"] == 4 and o["plan"]["done"] == N, (o["sem"], o["reg"], o["plan"]))
    ok("siguiente", o["next"]["m"] == N // 8 + 1 and o["next"]["s"] == N % 8 + 1)
    print("MITAD:", T(pg))
    pg.screenshot(path=CAP / "i1.png", full_page=True)
    pg.locator(".in-det summary").tap()
    ok("detalle", pg.locator(".in-det li").count() == len(cmpm[M]))
    # comidas
    fri = now if now.weekday() == 4 else None
    if pg.locator("[data-com]").count():
        pg.locator('[data-com="2"]').tap()
        pg.wait_for_timeout(100)
        ok("apunta comida", f'"ajustes/comida-{iso(now)}":{{"v":2}}' in pg.evaluate("localStorage['aula-fuerza-pend-v1']"))
        ok("detalle sigue abierto", pg.evaluate("document.querySelector('.in-det').open"))
    data2 = json.loads(pg.evaluate("localStorage['aula-fuerza-pend-v1']"))
    sun = now + D.timedelta(days=(6 - now.weekday()))
    pg = page(iso(sun) + "T21:00:00+01:00", data2)
    print("DOMINGO:", T(pg)[:420])
    pg.screenshot(path=CAP / "i2.png", full_page=True)
    pg.locator("[data-comd]").nth(1).tap()
    pg.locator('[data-com="0"]').tap()
    pg.locator('[data-com="1"]').tap()
    print("  tras apuntar:", pg.inner_text(".in-com").replace("\n", " "))
    d3 = json.loads(pg.evaluate("localStorage['aula-fuerza-pend-v1']"))
    mon = sun + D.timedelta(days=1)
    pg = page(iso(mon) + "T08:00:00+01:00", d3)
    print("LUNES:", T(pg)[:330])
    pg2 = page(iso(mon + D.timedelta(days=1)) + "T08:00:00+01:00", d3)
    ok("martes sin comidas", pg2.locator(".in-com").count() == 0)
    with_dl = pg.evaluate("1")
    # plan terminado, y extremos
    dfin = dict(d3)
    [dfin.__setitem__(f"ajustes/fin-1-{m}-{s}", {"fin": "2027-04-10"}) for m in range(1, 8) for s in range(1, 9)]
    pg = page("2027-04-11T10:00:00+02:00", dfin)
    print("FIN:", T(pg)[:200])
    for w in (320, 1280):
        pg = page(iso(now) + "T20:00:00+01:00", data, w)
        ok(f"ancho {w}", pg.evaluate("document.documentElement.scrollWidth<=innerWidth"))
        pg.screenshot(path=CAP / f"i{w}.png")
    b.close()
ok("sin errores de JavaScript", not errs, errs)
