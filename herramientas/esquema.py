"""Dibuja el esquema del stack que se ve en el README, en claro y en oscuro.

Uso: python3 herramientas/esquema.py   ->  docs/stack-claro.svg y docs/stack-oscuro.svg
"""
from pathlib import Path

W, H = 720, 1130
MODOS = {
    'claro': dict(fondo='#f6f3ee', caja='#ffffff', borde='#ddd6cb', txt='#1d1a17', sec='#5f574e', acc='#c93a1a', suave='#fbe3dc'),
    'oscuro': dict(fondo='#151311', caja='#211e1b', borde='#3a3530', txt='#f5f0e8', sec='#b8aea2', acc='#ff7a5c', suave='#3b211a'),
}
# iconos propios, en una cuadrícula de 24
ICO = {
    'codigo': '<path d="M8 7l-5 5 5 5M16 7l5 5-5 5M13.5 4.5l-3 15"/>',
    'ramas': '<circle cx="6" cy="5" r="2.4"/><circle cx="6" cy="19" r="2.4"/><circle cx="18" cy="8" r="2.4"/><path d="M6 7.4v9.2M18 10.4c0 4-12 2.600-12 6.200"/>',
    'nube': '<path d="M7 18a4.500 4.500 0 01-.5-9 6 6 0 0111.300 1.200A4 4 0 0117.500 18M12 21v-9M8.800 15l3.200-3.200 3.200 3.200"/>',
    'pantalla': '<rect x="3" y="4" width="18" height="16" rx="2.500"/><path d="M3 9h18M9 9v11"/>',
    'rayo': '<path d="M13 2.500L5 13.500h6l-1 8 8-11h-6z"/>',
    'grafica': '<path d="M3 20h18M5 16l5-6 4 3 6-8"/><circle cx="20" cy="5" r="1.300"/>',
    'icono': '<rect x="4" y="4" width="16" height="16" rx="4.500"/><path d="M12 8v7M9 12.300l3 3 3-3"/>',
    'guardar': '<path d="M4 7.500L7 4h10l3 3.500V20H4zM4 8h16M12 11v5M9.700 14l2.300 2.300 2.300-2.300"/>',
    'datos': '<ellipse cx="12" cy="5.500" rx="7.500" ry="2.800"/><path d="M4.500 5.500v13c0 1.500 3.400 2.800 7.500 2.800s7.500-1.300 7.500-2.800v-13M4.500 12c0 1.500 3.400 2.800 7.500 2.800s7.500-1.300 7.500-2.800"/>',
    'candado': '<rect x="5" y="10.500" width="14" height="10" rx="2.500"/><path d="M8 10.500V7.500a4 4 0 018 0v3M12 14.500v2.500"/>',
}


def dibuja(c):
    o = []
    a = o.append

    def t(x, y, s, tam=18, col='sec', peso=400, anc='start'):
        a(f'<text x="{x}" y="{y}" font-size="{tam}" font-weight="{peso}" fill="{c[col]}" text-anchor="{anc}">{s}</text>')

    def caja(x, y, w, h, r=16, f='caja'):
        a(f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="{r}" fill="{c[f]}" stroke="{c["borde"]}" stroke-width="1.5"/>')

    def ico(n, x, y, lado=44):
        e = lado * .6 / 24
        m = lado * .2
        a(f'<rect x="{x}" y="{y}" width="{lado}" height="{lado}" rx="12" fill="{c["suave"]}"/>')
        a(f'<g transform="translate({x + m:g} {y + m:g}) scale({e:g})" fill="none" stroke="{c["acc"]}" stroke-width="1.900" stroke-linecap="round" stroke-linejoin="round">{ICO[n]}</g>')

    def flecha(d):
        a(f'<path d="{d}" fill="none" stroke="{c["acc"]}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>')

    def paso(n, y, s):
        a(f'<circle cx="46" cy="{y - 8}" r="16" fill="{c["acc"]}"/>')
        a(f'<text x="46" y="{y - 1.5}" font-size="18" font-weight="700" fill="{c["fondo"]}" text-anchor="middle">{n}</text>')
        t(74, y, s, 24, 'txt', 700)

    a(f'<rect width="{W}" height="{H}" rx="24" fill="{c["fondo"]}"/>')

    # 1. construir
    paso(1, 58, 'Se construye')
    for i, (n, ic, l) in enumerate([
        ('Claude', 'codigo', ('Escribe el código', 'y pasa las pruebas')),
        ('GitHub', 'ramas', ('Guarda el original', 'y su historial')),
        ('Vercel', 'nube', ('Publica la web', 'con cada cambio'))]):
        x = 30 + i * 230
        caja(x, 84, 200, 160)
        ico(ic, x + 18, 102)
        t(x + 74, 132, n, 23, 'txt', 700)
        t(x + 18, 182, l[0])
        t(x + 18, 208, l[1])
        if i:
            flecha(f'M{x - 25} 164h18m-7 -7l7 7-7 7')
    flecha('M590 252v38m-8 -8l8 8 8-8')

    # 2. la app
    paso(2, 328, 'Se usa en el móvil')
    caja(30, 354, 660, 480, 20)
    a(f'<rect x="56" y="382" width="206" height="424" rx="30" fill="{c["fondo"]}" stroke="{c["txt"]}" stroke-width="4"/>')
    a(f'<rect x="130" y="394" width="58" height="9" rx="4.500" fill="{c["txt"]}"/>')
    a(f'<rect x="72" y="418" width="174" height="170" rx="14" fill="{c["suave"]}"/>')
    # muñeco con barra
    a(f'<g fill="none" stroke="{c["txt"]}" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"><path d="M159 490v44M159 534l-17 20 4 24M159 534l17 20-4 24M159 494l-27-8 5-28M159 494l27-8-5-28"/></g>')
    a(f'<circle cx="159" cy="471" r="11" fill="{c["txt"]}"/>')
    a(f'<path d="M92 454h134" stroke="{c["acc"]}" stroke-width="5" stroke-linecap="round"/><g fill="{c["acc"]}"><rect x="98" y="434" width="9" height="40" rx="4"/><rect x="211" y="434" width="9" height="40" rx="4"/></g>')
    # series y gráfica
    for i, s in enumerate(('60 kg × 10', '60 kg × 9')):
        y = 600 + i * 44
        caja(72, y, 174, 36, 10)
        t(86, y + 24, s, 16, 'txt', 600)
        flecha(f'M218 {y + 18}l5 5 9-10')
    caja(72, 690, 174, 60, 10)
    flecha('M86 736l34-12 32 5 36-20 42-6')
    for i in range(4):
        a(f'<circle cx="{93 + i * 44}" cy="776" r="6" fill="{c["acc" if i == 2 else "borde"]}"/>')
    for i, (n, ic, d) in enumerate([
        ('HTML y CSS', 'pantalla', 'Pantallas y modo claro u oscuro'),
        ('JavaScript', 'rayo', 'Series, rutinas y cálculos'),
        ('Canvas y SVG', 'grafica', 'Muñeco animado y gráficas'),
        ('PWA', 'icono', 'Icono propio y uso sin conexión'),
        ('localStorage', 'guardar', 'Copia guardada en el móvil')]):
        y = 382 + i * 88
        ico(ic, 292, y + 6, 52)
        t(362, y + 28, n, 22, 'txt', 700)
        t(362, y + 54, d)
        if i < 4:
            a(f'<path d="M362 {y + 73}h302" stroke="{c["borde"]}" stroke-width="1.500"/>')
    flecha('M344 844v44m-8 -8l8 8 8-8M376 888v-44m-8 8l8-8 8 8')
    t(400, 873, 'Sube y baja tus registros')

    # 3. guardar
    paso(3, 930, 'Se guarda en Supabase')
    for i, (n, ic, l) in enumerate([
        ('Postgres', 'datos', ('Entrenos y pesajes.', 'Cada usuario ve solo lo suyo')),
        ('Auth', 'candado', ('Comprueba el correo', 'y la contraseña'))]):
        x = 30 + i * 340
        caja(x, 956, 320, 144)
        ico(ic, x + 20, 974)
        t(x + 78, 1004, n, 23, 'txt', 700)
        t(x + 20, 1050, l[0])
        t(x + 20, 1076, l[1])
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}" width="{W}" height="{H}" role="img" '
            'aria-label="Esquema del stack de Aula de fuerza" font-family="-apple-system,BlinkMacSystemFont,\'Segoe UI\',Helvetica,Arial,sans-serif">\n'
            + '\n'.join(o) + '\n</svg>\n')


if __name__ == '__main__':
    d = Path(__file__).resolve().parent.parent / 'docs'
    d.mkdir(exist_ok=True)
    for n, c in MODOS.items():
        (d / f'stack-{n}.svg').write_text(dibuja(c), encoding='utf-8')
