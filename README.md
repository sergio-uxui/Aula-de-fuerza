# Aula de fuerza

Cuatro secciones: inicio con el resumen y los avances, biblioteca de ejercicios con palancas y músculos, entreno con el plan PPLB x2 o rutinas propias, con la animación y el registro en la misma pantalla, y peso corporal. Es una web estática: no hay que compilar nada.

## Stack

```mermaid
flowchart TB
  claude["<b>Claude</b><br/>Programa y pasa las pruebas"] --> github["<b>GitHub</b><br/>Guarda el código original"]
  github --> vercel["<b>Vercel</b><br/>Publica cada cambio"]
  vercel --> app
  subgraph app["La app en el móvil"]
    direction LR
    html["<b>HTML y CSS</b><br/>Pantallas y diseño"]
    js["<b>JavaScript</b><br/>Registro y cálculos"]
    dibujo["<b>Canvas y SVG</b><br/>Muñeco y gráficas"]
    pwa["<b>PWA</b><br/>Icono y sin conexión"]
    local["<b>localStorage</b><br/>Copia en el móvil"]
    html ~~~ js
    dibujo ~~~ pwa
  end
  app <--> supabase
  subgraph supabase["Supabase"]
    direction LR
    pg["<b>Postgres</b><br/>Entrenos y pesajes"]
    auth["<b>Auth</b><br/>Usuario y contraseña"]
    pg ~~~ auth
  end
```

| Pieza | Qué hace |
|---|---|
| Claude | Escribe el código. Lo prueba con Python y Playwright, que usan la app en un móvil simulado |
| GitHub | Guarda el original: código, historial, pruebas y documentos |
| Vercel | Publica cada cambio de `main`. No ve los registros |
| HTML y CSS | Estructura, diseño y modos claro y oscuro. Tipografías de Google Fonts |
| JavaScript | Series, rutinas y cálculos de fuerza. Sin framework ni compilación |
| Canvas y SVG | Canvas mueve el muñeco; SVG pinta gráficas, iconos y el cuerpo |
| PWA | Permite instalarla como icono y abrirla sin conexión |
| localStorage | Memoria del navegador: todo se guarda ahí primero y luego sube |
| Supabase Postgres | Base de datos con una sola tabla; cada usuario ve solo lo suyo |
| Supabase Auth | Comprueba el correo y la contraseña |

## Desplegar en Vercel

1. En vercel.com, **Add New > Project** e importa este repositorio.
2. Deja la configuración como viene (`vercel.json` ya indica la carpeta `public`) y pulsa **Deploy**.
3. Cada `git push` a `main` vuelve a desplegar.

## Instalar en el móvil

- **iPhone:** abre la dirección en Safari, Compartir > Añadir a pantalla de inicio.
- **Android:** abre la dirección en Chrome, menú > Instalar aplicación o Añadir a pantalla de inicio.

## Dónde se guardan los datos

En Supabase, si `public/config.js` tiene la dirección y la clave pública del proyecto y has entrado en Menú > Tu cuenta. La tabla y sus permisos están en `supabase/esquema.sql`. Sin conexión se guarda en el dispositivo y se envía después.

Sin configurar o sin entrar, solo en el propio dispositivo (`localStorage`). La clave pública puede estar en el repositorio; la secreta (`sb_secret_…`) y las copias en CSV, no.

## Archivos

| Archivo | Qué contiene |
|---|---|
| `public/index.html` | Interfaz, fichas, test y calculadoras |
| `public/ejercicios.js` | Rutina, posturas, músculos y consejos |
| `public/sim.js` | Motor de la animación y cálculo de palancas |
| `public/plan.js` | Plan de 6 microciclos y descarga, sacado del Excel |
| `public/registro.js` | Registro, gráficas y copias |
| `public/inicio.js` | Resumen: semana, fuerza, marcas, peso y plan |
| `public/rutinas.js` | Crear, editar y elegir rutinas |
| `public/nube.js` | Sesión y sincronización con Supabase |
| `public/config.js` | Dirección y clave pública de Supabase |
| `public/sw.js` | Uso sin conexión |

## Documentos

- [`GLOSARIO.md`](GLOSARIO.md): qué significa cada palabra (microciclo, vuelta, entreno hecho…).
- [`DECISIONES.md`](DECISIONES.md): qué se decidió y por qué.
- [`AGENTS.md`](AGENTS.md): cómo se trabaja, para cualquier persona o IA que toque el proyecto.

## Probar en local

```
python -m http.server -d public
```

Ojo: usa la base de datos real si entras con tu cuenta.

## Pruebas

```
pip install -r pruebas/requirements.txt
playwright install chromium
python pruebas/todo.py
```

Abren la app en un móvil simulado y la usan como una persona. Tardan unos 4 minutos y no tocan la base de datos real. `python pruebas/todo.py rutinas nube` pasa solo esas.
