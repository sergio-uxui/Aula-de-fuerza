# Decisiones

Qué se decidió y por qué, para no deshacerlo sin querer. Lo más reciente va al final. Si una decisión cambia, se anota la nueva y se marca la antigua como sustituida.

1. **Web estática, sin framework ni compilación.** Se edita `public/` y se despliega tal cual. Para una persona y siete archivos, un framework añadiría mantenimiento sin aportar nada.
2. **Se guarda solo, sin botón Guardar.** En el gimnasio se apunta deprisa y con el móvil bloqueándose. Todo va primero al dispositivo y después a la nube.
3. **La fuerza se compara por entreno, no por semana.** Un mismo ejercicio puede ir en dos entrenos con cargas distintas (multipower y mancuernas), y comparar semanas los mezclaría.
4. **Media con tope del 25 % por ejercicio.** Así un peso mal escrito no dispara el porcentaje. Con menos de 4 ejercicios comparados se enseña el microciclo anterior.
5. **Sin rachas que vuelvan a cero.** Se muestra "10 de las últimas 12 semanas": un fallo no borra lo conseguido.
6. **Una sola tabla en Supabase** (`registros`: usuario, id, contenido). Los datos son pocos y todos del mismo tipo. Añadir una función no obliga a cambiar la base de datos.
7. **Seguridad en la base de datos, no en la app.** La clave de `config.js` es pública. Lo que protege son las reglas por usuario de `supabase/esquema.sql`.
8. **Cuentas creadas a mano y registro cerrado.** El correo de serie de Supabase no llega a gente de fuera del proyecto. Abrir el registro está hablado y aplazado (código de invitación, perfil y borrar cuenta).
9. **Al entrar por primera vez en un dispositivo, si hay choque manda la nube.** Lo local se guarda aparte en `aula-fuerza-pend-v1-antes-nube`.
10. **Las rutinas propias llevan `run = 1000 + número`.** Así usan el mismo registro, las mismas gráficas y la misma copia que el PPLB. Los números no se reutilizan.
11. **Cada día de una rutina tiene un número fijo (`k`).** Reordenar o quitar días no mezcla su historial.
12. **Borrar una rutina la marca, no la elimina,** para que el historial conserve los nombres.
13. **Al editar una rutina, los días ya hechos de la vuelta se cierran antes.** Si no, añadir un ejercicio los volvería a dejar pendientes.
14. **Dentro de un ejercicio no hay barra de secciones.** Se sale con la flecha o deslizando. El espacio es para el muñeco y las series.
15. **El muñeco es una estimación** con proporciones medias. Sirve para ver dónde cuesta más, no para comparar ejercicios entre sí. La app lo dice en "Músculos que trabajan".
16. **El repositorio es el original** (desde diciembre de 2026). La versión de Claude se genera con `herramientas/version_claude.py`.
17. **La dieta se marca; pesar es opcional.** Seguir el plan cuesta un toque. Solo si se come otra cosa se edita el plato.
18. **Los macros son una estimación nuestra.** El plan original no los trae. Salen de etiquetas de producto y tablas de composición, y la app avisa de un margen del 10 %. Las legumbres son cocidas y 6–8 claras se cuentan como 7.
19. **Cada día guarda la versión del plan y cada comida su tipo de día.** Al cambiar la dieta se añade otra versión en `PLANES`, sin tocar la anterior: así los días pasados no cambian de macros.
20. **La sección Dieta sustituye a la tarjeta "Comidas del finde" de Inicio.** Lo apuntado allí (`ajustes/comida-<fecha>`) se conserva, sale en su día y va en la copia.
21. **El plan 2 da unas 2.240 kcal todos los días** (desde el 25 de diciembre de 2026; el 1 daba 1.681 y 1.523). Gasto estimado de 2.700–2.900 kcal con Mifflin-St Jeor por 1,5–1,6, y un recorte cercano al 20 %, para perder 0,4–0,6 kg por semana con unos 2 g/kg de proteína. Es una estimación: se revisa con la tendencia de peso a las 3 semanas.
22. **El fin de semana no lleva más comida.** Se pensó en añadirla, pero en las personas que mantienen el peso perdido comer igual toda la semana se asocia a mejores resultados (Gorin, 2004; Jorge, 2019). Lo que sí va en sábado o domingo es la comida libre.
23. **"Todo guardado" es un icono, no un texto.** Una nube junto al menú. El texto solo aparece cuando hay algo que saber: sin conexión, sesión caducada o datos solo en este dispositivo.
24. **Sin sesión solo hay dos pestañas: Entrar y Biblioteca.** La biblioteca de ejercicios, sus fuentes y el test son públicos; lo personal y las series del plan, no. Antes se podía usar la web sin cuenta y era fácil no saber si algo se estaba sincronizando. Lo que hubiera apuntado sin cuenta se conserva y se sube al entrar.
25. **Una sesión caducada no echa a nadie.** Puede pasar a mitad de un entreno y sin cobertura. Se avisa, se sigue apuntando en el dispositivo y se vuelve a entrar desde el menú.
26. **La cuenta de demostración es una cuenta normal, no un administrador.** Se comparte con amigos para que prueben la app y no ve los datos de nadie más. `supabase/demo.sql` la devuelve a su estado inicial con datos inventados. La contraseña no se guarda en el repositorio.
27. **Editar el plato, no empezar de cero.** Al abrir una comida solo se leen sus alimentos y gramos, en una línea; todo cambio, también elegir entre pollo o pavo, va en la pantalla de "Editar". Esa pantalla parte de lo que pone el plan, porque casi siempre cambia solo una parte. Dentro, un único campo sirve para buscar un alimento o escribir varios.
28. **El texto libre se entiende sin IA.** Es gratis, funciona sin conexión y no manda a nadie lo que se come. Lo que no reconoce lo dice; nunca lo adivina en silencio. La foto con IA se descartó por imprecisa.
29. **Lo apuntado no cambia.** Los alimentos propios se copian enteros en cada registro. En `alimentos.js` no se renombran ni se borran id, y los valores de los alimentos del plan no se tocan.
30. **Fuentes de los alimentos.** BEDCA (hay que citarla, y se cita en la app), etiquetas y valores de referencia para platos y procesados. `pruebas/plato.py` compara las calorías con las de BEDCA.
31. **Añadir un alimento es una hoja que sube sobre el plato, no otra pantalla.** Buscador arriba, listado debajo (recientes primero) y dos iconos: escanear y crear a mano. El buscador también entiende "2 huevos y 60 g de pan", aunque no se anuncia. No abre el teclado sola, para que se vea la lista.
32. **Escanear es leer el código de barras, no la tabla nutricional.** Los datos vienen de Open Food Facts (licencia ODbL, se cita en la pantalla) y siempre se enseñan antes de guardar, porque los rellenan usuarios: si las calorías no cuadran con los macros, avisa. El producto queda guardado con su código y la segunda vez no hace falta conexión.
33. **El lector de códigos es zxing-wasm 3.1.9, copiado en `public/vendor/zxing`.** Safari no trae uno. Se carga solo al abrir la cámara. No va en la versión de Claude.
34. **La cámara gira; el muñeco no.** `ejercicios.js` sigue dando posturas planas y de ahí salen palancas y músculos. `cuerpo.js` solo añade la anchura y `camara.js` mira desde otro ángulo. `pruebas/giro.py` lo vigila. Los anchos de cuerpo, agarre y equipo son estimados y no entran en ningún cálculo.
35. **3D propio con WebGL, sin librería.** Bastan cápsulas, elipsoides, cajas y cilindros. Si el móvil no pinta 24 imágenes por segundo, baja la nitidez y, como último recurso, dibuja en plano; también se puede girar.
36. **Girar es arrastrar sobre el muñeco.** En vertical se desplaza la página y desde el borde izquierdo se vuelve atrás. Cada ejercicio se abre desde donde mejor se ve. Las palancas se apagan de lado, porque ahí su longitud engaña; respaldos y plataformas se vuelven translúcidos si tapan el cuerpo.
37. **Cada movimiento significa una cosa.** Entrar empuja desde la derecha y la pantalla anterior cede un 28 %; volver hace lo contrario, también con el dedo. Desde la Biblioteca, la tarjeta se convierte en la pantalla y al volver se recoge. Las hojas suben, el menú sale de su botón. Entre secciones solo se desliza la cápsula de la barra. La referencia es la app de Revolut.
38. **El movimiento nunca retrasa lo que se toca.** Por dentro el cambio es inmediato y `movimiento.js` solo pinta el recorrido con las pantallas reales; si se toca otra cosa, se corta. Dura menos de medio segundo. Con "Reducir movimiento" en el teléfono no hay ninguno, y en pantallas anchas no hay empujes.
39. **No se usa la función de transiciones del navegador (View Transitions).** Retrasa el cambio, bloquea los toques mientras dura y no sirve para seguir al dedo.
40. **Todos los acordeones se mueven igual.** El hueco crece, el contenido aparece dentro y la flecha gira, entre 0,3 y 0,5 segundos según lo que haya que abrir, sin rebote. Si se toca a medias, sigue desde donde está. Está en `movimiento.js`: los `<details>` lo llevan solos; un bloque con `hidden` usa `MOV.muestra` y una lista que se redibuja, `MOV.plano`.
41. **El buscador de la Biblioteca dice qué ha encontrado y por qué.** Distingue "trabajan el glúteo" de "llevan «remo» en el nombre", porque no es lo mismo: *Jalón al pecho* no trabaja el pecho. Entiende plurales y nombres de gimnasio (pecho, espalda, gemelos…), y pone en cada tarjeta el músculo buscado el primero.
42. **El grupo Core tiene seis ejercicios, uno por cada cosa que hace el core.** Doblar el tronco (encogimiento en polea, rodillas colgado, inverso inclinado), impedir que se arquee (rueda), que se incline (plancha lateral) y que gire (Pallof). Se eligieron por actividad medida (Escamilla 2006 y 2016) y por ser fáciles de progresar. No están en ninguna rutina. El press Pallof apenas tiene estudios, y su ficha lo dice. La plancha frontal quedó fuera: activa menos la parte alta del recto que un encogimiento y es difícil de progresar con peso.
43. **La columna del muñeco se dobla por un punto, `co`.** Solo en las posturas que lo dan; en las demás el tronco sigue recto y nada cambió. La plancha lateral se monta de pie y luego se tumba. Los pesos de músculo del core son estimaciones, como en el resto.
44. **Al bajar en un ejercicio, el reproductor se encoge.** Pasa del 48 % al 33 % de la pantalla. El muñeco conserva su tamaño al apuntar series; se reducen el consejo, el play y la barra, y se ocultan la curva y los centímetros de palanca, que vuelven al subir. Sigue al dedo, sin saltos. Se descartaron los controles sobre la imagen (24 %) y las dos columnas (18 %).

## Tropiezos que ya costaron tiempo

- **iPhone aleja toda la página si algo se sale por la derecha.** Pasó con el campo de fecha, que tiene un ancho mínimo propio. Lo vigila `pruebas/ancho.py`.
- **Guardar justo al salir de un campo repinta la pantalla y se pierde el toque.** Por eso se espera 300 ms.
- **Nombres de clase cortos que ya existían.** El editor del plato usó `.pl` y estiró los días de "Tu semana" en Inicio a la altura de la pantalla. Antes de estrenar una clase o un atributo `data-`, buscar si ya se usa. `pruebas/inicio.py` mide la altura de cada bloque.
- **Si algo pegado arriba cambia de alto al desplazar, el navegador recoloca la página y deshace el cambio.** Por eso `#v-ejercicio` lleva `overflow-anchor:none` y el hueco se devuelve como margen.
- **En el iPhone, lo pegado arriba se pega bajo la muesca, no en 0.** El reproductor empezaba a plegarse 47 puntos tarde. Y esconder la barra de Safari cambia `innerHeight`: las medidas que no deben saltar van en `svh`. `pruebas/encoge.py` imita las dos cosas.
- **Las pruebas no tienen tarjeta gráfica.** El 3D va lento ahí y altera los gestos. `comun.py` sirve la app con el muñeco plano; `giro.py` prueba el 3D de verdad.
- **Lo que va fijo a la ventana se descoloca dentro de una pantalla que se mueve.** Un `transform` cambia de quién depende `position:fixed`. Los botones flotantes de dentro se esconden mientras dura y aparecen al acabar.
- **Al volver atrás, el navegador mueve la página antes que la app.** Por eso `scrollRestoration` está en manual y la altura la guarda `scr`.
- **Las claves de `localStorage` no se renombran.** Son `aula-fuerza-v1`, `aula-fuerza-pend-v1`, `aula-fuerza-pend-v1-ui`, `aula-fuerza-nube-v1`, `aula-fuerza-sesion-v1`, `aula-fuerza-modo` y `aula-fuerza-giro`. Cambiarlas dejaría sin datos a quien ya usa la app.
- **Si cambia algo de `public/`, hay que subir el número `aula-vN` de `sw.js`.** Si se añade un archivo, también va en su lista.
