# Glosario

Las palabras del proyecto, con un solo significado cada una. Se usan igual en la app, en el código y al hablar. Si aparece un concepto nuevo, se añade aquí antes de programarlo.

## Entrenar

- **Rutina.** Conjunto ordenado de entrenos. Hay una *en uso*. Puede ser el PPLB x2 o una **rutina propia**.
- **PPLB x2.** La rutina que viene de serie: 8 entrenos (Pull, Push, Pierna y Brazo, dos veces), 6 microciclos y una descarga. Está en `plan.js` y no se edita desde la app.
- **Entreno.** Lo que se hace un día: una lista de ejercicios. En el código, *sesión* (`s`). En una rutina propia se llama **día**.
- **Microciclo.** Los 8 entrenos del PPLB hechos una vez. No es una semana: con 4 días de entreno ocupa dos.
- **Vuelta.** Lo mismo en una rutina propia: todos sus días hechos una vez. No tiene un número máximo de vueltas.
- **Descarga.** El microciclo 7 del PPLB, más suave. No cuenta para medir la fuerza.
- **Serie.** Peso y repeticiones de una tanda. Sin peso apuntado, el peso es 0 (en dominadas y fondos, sin lastre).
- **Ejercicio hecho.** Tiene apuntadas al menos las series que pide la rutina.
- **Entreno hecho.** Todos sus ejercicios están hechos, o se ha pulsado **Terminar**. Lo segundo guarda un *fin*.
- **Fuera de la rutina.** Ejercicio apuntado por fecha, sin pertenecer a ningún entreno.

## Medir

- **Fuerza.** Cambio medio del máximo estimado a una repetición, comparando cada ejercicio con el mismo entreno del microciclo o vuelta anterior.
- **Máximo estimado.** `peso × (1 + repeticiones / 30)` con la mejor serie, contando 20 repeticiones como máximo. En dominadas y fondos, el peso es el corporal más el lastre.
- **Mejor marca.** Una serie cuyo máximo estimado supera todos los anteriores de ese ejercicio en ese mismo entreno.
- **Semana cumplida.** De lunes a domingo, 4 días o más con algo apuntado.
- **Tendencia de peso.** En la gráfica, media de los 3 últimos pesajes. En Inicio, recta de las últimas 4 semanas.

## Comer

- **Dieta.** El plan de cinco comidas, distinto en **día de entreno** y **día sin entreno**. Está en `dieta.js` y no se edita desde la app.
- **Día de entreno.** Lunes, martes, jueves y viernes, salvo que se cambie a mano. No depende de si se ha apuntado un entreno. La natación cuenta como día sin entreno.
- **Comida hecha.** Marcada a mano. Suma los macros de las opciones elegidas.
- **Opción de referencia.** La primera de cada grupo a elegir. Con ellas se calcula el objetivo del día y el resumen de la dieta.
- **Comida libre.** Una por semana, en sábado o domingo. Cuenta como hecha, pero no suma macros y se descuenta del objetivo de ese día.
- **Plan 1 y plan 2.** Versiones de la dieta. Cada día usa la que estaba en vigor.
- **Distinta del plan.** Comida en la que se ha editado el plato. **Algo más:** lo que se come fuera de las cinco comidas; suma, pero no cuenta como comida hecha.
- **Mis platos.** Combinaciones guardadas para repetirlas de un toque.
- **Macros.** Gramos de proteína, hidratos y grasa. Las kcal salen de ellos: 4, 4 y 9 por gramo.

## Ver un ejercicio

- **Palanca.** Distancia entre la articulación y la línea de la carga. Cuanto mayor, más trabaja el músculo.
- **Puntos del recorrido.** Estirado, a mitad y contraído. Son tres en todos los ejercicios.
- **Variante.** Otra forma de hacer el mismo ejercicio que cambia el muñeco (por ejemplo, *más glúteo*).
- **Vista.** Desde dónde se mira al muñeco: lado, espalda, otro lado o frente. *Lado* es su derecha.

## Datos

- **Pendiente.** Cambio guardado en el dispositivo que aún no ha llegado a la nube.
- **Nube.** Supabase en la versión web; la base de datos de Claude en la versión de Claude. **No comparten datos.**
- **Sesión abierta, cerrada o caducada.** Abierta: se ve la app. Cerrada: solo las pestañas Entrar y Biblioteca. Caducada: se ve la app, pero no sincroniza hasta volver a entrar.
- **Copia.** El archivo CSV que se descarga desde el menú.
