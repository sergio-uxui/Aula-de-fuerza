# Aula de fuerza

Tres secciones: biblioteca de ejercicios con palancas y músculos, entreno por microciclos con la animación y el registro en la misma pantalla, y peso corporal. Es una web estática: no hay que compilar nada.

## Desplegar en Vercel

1. En vercel.com, **Add New > Project** e importa este repositorio.
2. Deja la configuración como viene (`vercel.json` ya indica la carpeta `public`) y pulsa **Deploy**.
3. Cada `git push` a `main` vuelve a desplegar.

## Instalar en el móvil

- **iPhone:** abre la dirección en Safari, Compartir > Añadir a pantalla de inicio.
- **Android:** abre la dirección en Chrome, menú > Instalar aplicación o Añadir a pantalla de inicio.

## Dónde se guardan los datos

En esta versión, en el propio dispositivo (`localStorage`). No se sincronizan entre dispositivos ni con la versión de Claude, y en iPhone la app instalada y Safari guardan datos por separado. Usa siempre el icono y descarga una copia de vez en cuando desde Registro > Tus datos. No subas esas copias al repositorio.

## Archivos

| Archivo | Qué contiene |
|---|---|
| `public/index.html` | Interfaz, fichas, test y calculadoras |
| `public/ejercicios.js` | Rutina, posturas, músculos y consejos |
| `public/sim.js` | Motor de la animación y cálculo de palancas |
| `public/plan.js` | Plan de 6 microciclos y descarga, sacado del Excel |
| `public/registro.js` | Registro, gráficas y copias |
| `public/sw.js` | Uso sin conexión |

## Probar en local

```
npx serve public
```
