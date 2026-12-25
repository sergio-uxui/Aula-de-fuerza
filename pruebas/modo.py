"""Modo claro y oscuro: se recuerda y el contraste de todos los textos llega a AA."""

from comun import *

URL, _ = servir()
from playwright.sync_api import sync_playwright

errs = []
from navegador import CONTRASTE as CON
import json, random

with sync_playwright() as p:
    b = p.chromium.launch()
    c = b.new_context(viewport={"width": 393, "height": 760}, is_mobile=True, has_touch=True, device_scale_factor=1.4)
    pg = c.new_page()
    pg.on("pageerror", lambda e: errs.append(str(e)))
    pg.goto(URL)
    pg.wait_for_timeout(300)
    J = pg.evaluate
    J(
        """()=>{const o={'ajustes/peso':{meta:80},'ajustes/comida-2026-12-25':{v:1}};{const h=new Date(),z=n=>('0'+n).slice(-2);o['ajustes/dieta-'+h.getFullYear()+'-'+z(h.getMonth()+1)+'-'+z(h.getDate())]={p:1,t:'e',m:[{v:1,o:[1,0,0],t:'e'},{v:2,o:[],t:'e'},{v:0,o:[]},{v:0,o:[]},{v:0,o:[]}]}};for(let i=0;i<9;i++){const d=new Date(Date.now()-i*3*864e5).toISOString().slice(0,10);o['peso/'+d]={d,kg:84-(8-i)*.3}}for(const m of [1,2])for(let s=1;s<=m*-6+14;s++)PLAN[s-1].ex.forEach(e=>{const d=new Date(Date.now()-(m==1?20:3)*864e5).toISOString().slice(0,10);o[`series/p1-${m}-${s}_${e.id}`]={d,ex:e.id,sets:Array(5).fill({kg:40+m,r:10}),nota:m==1?'Nota de prueba':'',run:1,m,s}});localStorage['aula-fuerza-pend-v1']=JSON.stringify(o)}"""
    )
    pg.reload()
    pg.wait_for_timeout(300)
    ok("empieza en oscuro", J("getComputedStyle(document.body).backgroundColor") == "rgb(14, 16, 20)")
    for t in ["inicio", "biblioteca", "entreno", "dieta", "peso"]:
        pg.tap("#t-" + t)
        ok("menú en " + t, pg.locator(f"#v-{t} .menubtn").is_visible())
    pg.locator("#v-peso .menubtn").tap()
    pg.wait_for_timeout(350)
    ok("abre panel", pg.is_visible("#menu"))
    pg.screenshot(path=CAP / "m0.png")
    pg.tap("#modo")
    pg.wait_for_timeout(300)
    ok(
        "claro",
        J("getComputedStyle(document.body).backgroundColor") == "rgb(241, 242, 245)"
        and pg.get_attribute("#modo", "aria-checked") == "false",
    )
    pg.screenshot(path=CAP / "m1.png")
    pg.tap("#mclose")
    pg.wait_for_timeout(100)
    ok("cierra", not pg.is_visible("#menu"))
    pg.reload()
    pg.wait_for_timeout(300)
    ok("se recuerda", J("document.documentElement.dataset.modo") == "claro")

    def rec(tag):
        R = {}
        for t in ["inicio", "biblioteca", "entreno", "dieta", "peso"]:
            J(f"document.querySelector('#t-{t}').click();scrollTo(0,0)")
            pg.wait_for_timeout(250)
            J("document.querySelectorAll('[data-view]:not([hidden]) details').forEach(d=>d.open=true)")
            pg.wait_for_timeout(250)
            R[t] = J(CON)
            pg.screenshot(path=CAP / f"m_{tag}_{t}.png", full_page=t in ("inicio", "dieta", "peso"))
        J("document.querySelector('#t-entreno').click();document.querySelector('.pl-list [data-pls=\"3\"]').click()")
        pg.wait_for_timeout(300)
        J("document.querySelectorAll('.fila').forEach(d=>d.open=true);document.querySelector('.mbar').click()")
        pg.wait_for_timeout(500)
        J("scrollTo(0,0)")
        R["ejercicio"] = J(CON)
        pg.screenshot(path=CAP / f"m_{tag}_ej.png", full_page=True)
        J("document.querySelector('#listbtn').click()")
        pg.wait_for_timeout(300)
        R["lista"] = J(CON)
        J(
            "document.querySelector('#sheet').close();document.querySelector('#t-biblioteca').click();document.querySelector('[data-goto=test]').click()"
        )
        pg.wait_for_timeout(200)
        R["test"] = J(CON)
        pg.screenshot(path=CAP / f"m_{tag}_test.png")
        for k, v in R.items():
            ok(f"contraste {tag} {k}", not v, v)

    rec("claro")
    J("localStorage['aula-fuerza-modo']='oscuro'")
    pg.goto(URL)
    pg.reload()
    pg.wait_for_timeout(300)
    rec("oscuro")
    b.close()
ok("sin errores de JavaScript", not errs, errs)
