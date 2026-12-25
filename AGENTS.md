# Cómo se trabaja en este proyecto

App personal de entrenamiento, en español. El dueño es diseñador UX: decide el producto y la interfaz, y no tiene por qué leer código. Se le habla sin jerga.

Antes de tocar nada, lee `GLOSARIO.md` y `DECISIONES.md`, y usa esas palabras.

## Cambios pequeños

Un texto, un espaciado, mover algo o un fallo claro: se hacen directamente.

## Cambios grandes: primero la entrevista

Es grande si añade una sección o un tipo de dato, cambia cómo se guarda o se calcula algo, afecta a otras personas o es difícil de deshacer.

1. Averigua por tu cuenta todo lo que esté en el código o en los datos. Eso no se pregunta.
2. Pregunta solo decisiones, como mucho cuatro por ronda. Cada una lleva **tu respuesta recomendada** y el porqué en una línea, redactada para que baste con decir "sí".
3. Lo que dependa de otra respuesta va en la ronda siguiente.
4. Resume lo acordado en pocas líneas y espera el visto bueno antes de programar.
5. Anota en `DECISIONES.md` lo que cueste deducir después, y en `GLOSARIO.md` las palabras nuevas.

Si pide que decidas tú, decide y di qué has decidido.

## Pantallas nuevas: primero el prototipo

Si hay más de una forma razonable de resolver una pantalla:

1. Haz un solo archivo HTML en `prototipos/`, con 2 o 3 versiones **distintas de verdad** (otra estructura, no otro color) y un selector para cambiar de una a otra.
2. Usa los colores, tipografías y ejercicios de la app, a tamaño de móvil. Los datos son inventados y no se guarda nada.
3. Enseña también el caso vacío y el caso con mucho contenido.
4. Di cuál elegirías y por qué.
5. Cuando haya una elegida, se programa bien en `public/`, se anota la decisión y se borra el prototipo.

## Antes de subir

1. `python pruebas/todo.py` tiene que acabar en "Todo bien".
2. Cada función nueva trae su prueba. Si arreglas un fallo, añade primero la prueba que lo reproduce.
3. Mira las capturas de `pruebas/.capturas/`: las pruebas no ven si algo queda feo.
4. Sube el número `aula-vN` de `public/sw.js`.
5. No subas copias CSV ni claves secretas. Las pruebas nunca usan la base de datos real.

Al subir a `main`, Vercel despliega solo. La versión de Claude se genera aparte: `python herramientas/version_claude.py <carpeta>`.
