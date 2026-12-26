# Aula de fuerza

Cinco secciones: inicio con el resumen y los avances, biblioteca de ejercicios con palancas y músculos, entreno con el plan PPLB x2 o rutinas propias, con la animación y el registro en la misma pantalla, dieta con los macros de cada comida, y peso corporal. Es una web estática: no hay que compilar nada.

## Stack

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/stack-oscuro.svg">
  <img src="docs/stack-claro.svg" width="720" alt="Esquema del stack. 1: Claude escribe el código, GitHub lo guarda y Vercel lo publica. 2: la app se usa en el móvil con HTML y CSS, JavaScript, Canvas y SVG, PWA y localStorage. 3: los registros se guardan en Supabase, con Postgres y Auth.">
</picture>

<sub>El dibujo sale de <code>herramientas/esquema.py</code>: si cambia el stack, se edita ahí y se vuelve a ejecutar.</sub>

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

En Supabase, si `public/config.js` tiene la dirección y la clave pública del proyecto y has iniciado sesión. Con Supabase configurado, sin sesión solo se ven la pantalla de entrada y la biblioteca de ejercicios. La tabla y sus permisos están en `supabase/esquema.sql`. Para restaurar la cuenta de demostración, `supabase/demo.sql`. Sin conexión se guarda en el dispositivo y se envía después.

Sin configurar, no hay cuentas y se guarda solo en el propio dispositivo (`localStorage`). La clave pública puede estar en el repositorio; la secreta (`sb_secret_…`) y las copias en CSV, no.

## Archivos

| Archivo | Qué contiene |
|---|---|
| `public/index.html` | Interfaz, fichas, test y calculadoras |
| `public/ejercicios.js` | Rutina, posturas, músculos y consejos |
| `public/sim.js` | Motor de la animación y cálculo de palancas |
| `public/cuerpo.js` | Da volumen al muñeco y al equipo |
| `public/camara.js` | Cámara que gira alrededor y dibujo en 3D |
| `public/movimiento.js` | Animaciones: cambio de pantalla, hojas, menú, barra y toques |
| `public/plan.js` | Plan de 6 microciclos y descarga, sacado del Excel |
| `public/registro.js` | Registro, gráficas y copias |
| `public/inicio.js` | Resumen: semana, fuerza, marcas, peso y plan |
| `public/rutinas.js` | Crear, editar y elegir rutinas |
| `public/dieta.js` | Plan de comidas, macros y seguimiento |
| `public/plato.js` | Editor del plato: buscar, escribir lo comido y crear alimentos |
| `public/alimentos.js` | Lista de alimentos con sus macros |
| `public/escaner.js` | Lector de códigos de barras y consulta a Open Food Facts |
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
