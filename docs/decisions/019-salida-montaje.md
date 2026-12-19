# ADR 019 · Vista previa y exportación del montaje

19/12/2026. Fase 2 del [Editor de video](../product/EDITOR_VIDEO.md), aprobada por el usuario. Parte del [montaje por pistas](018-montaje-recursos.md). Todo es local con FFmpeg, sin servicios externos ni créditos: componer el montaje no consume saldo.

## Decisión

- **Una sola descripción.** `planificarSalida(montaje, recursos, {inicio, fin})` en [`public/montaje.js`](../../prototypes/estudio/public/montaje.js) convierte el montaje en piezas contiguas de video, clips de audio y subtítulos. La exportación usa el montaje completo y la vista previa, un intervalo. Las dos producen los mismos cuadros: la prueba compara el cuadro 420 de ambas.
- **Capas de video.** Una pista de video posterior cubre a las anteriores. Donde no hay imagen se muestra negro. Una transición tapada por otra pista no se aplica y se avisa.
- **Disolución centrada en el corte.** Una disolución de `d` cuadros ocupa `[corte − ⌊d/2⌋, corte + ⌈d/2⌉)` y mezcla el material del clip anterior más allá de su salida con el del siguiente antes de su entrada. La duración total no cambia y el audio no se mueve. Si no hay material sobrante, se repite el último cuadro disponible del clip anterior o el primero del siguiente, y el plan lo avisa con los cuadros afectados. Esta es la «transición compatible» del plan, sin alterar la duración. El fundido a negro se aplica dentro del clip, sin material adicional.
- **Piezas en caché.** [`render-montaje.mjs`](../../prototypes/estudio/render-montaje.mjs) compone cada pieza una vez con FFmpeg, guardada por la huella de lo que la define: recursos por su huella, tramo, fundidos, tamaño y subtítulos que caen en ella. Una edición vuelve a componer solo las piezas que cambian. Cambiar un volumen no recompone imágenes. Las piezas se unen sin recodificar.
- **Fundidos exactos en piezas recortadas.** El fundido se calcula con la posición del cuadro dentro de la pieza completa, así una vista previa que empieza en medio de un fundido muestra el mismo brillo que la exportación.
- **Audio.** Cada recurso con sonido se decodifica una vez a PCM estéreo de 48 kHz. Los clips de las pistas de audio se suman con su volumen en bloques de un segundo y llegan a FFmpeg por un conducto, sin archivos intermedios del tamaño de la mezcla. Un limitador evita saturar. A diferencia del montaje anterior no se normaliza la sonoridad, para que la vista previa y la exportación suenen igual y el volumen elegido se respete. Los clips de la pista de video no aportan sonido: el de un video importado está en «Audio original».
- **Subtítulos.** Se queman en la imagen si el proyecto tiene activados los subtítulos (sección Audio). El SRT se entrega siempre aparte.
- **Formato.** 1280 × 720, 720 × 1280 o 720 × 720 según la ficha, a 30 cps, H.264 y AAC. Cada recurso se ajusta sin deformarse y con bandas negras si hace falta.

## Cola y API

- `plan-montaje` devuelve la duración, la cantidad de piezas y los avisos antes de componer.
- `exportar-montaje` y `previa-montaje` (hasta 60 s) guardan un pedido fijo y lo encolan. El mismo pedido en curso o terminado devuelve el mismo trabajo. Exportaciones y vistas previas tienen turnos separados, así una vista previa no espera a que termine una exportación larga.
- Cada render corre en un proceso Node aparte. Un corte del servidor devuelve los trabajos en curso a la cola. `cancelar-montaje` detiene el trabajo.
- `estado-montaje` lista los últimos 20 trabajos del proyecto con avance y resumen. Los archivos se sirven en `/montajes/<trabajo>.mp4|srt` solo si el trabajo es de la organización y terminó.
- **Miniaturas.** Al importar o armar el montaje desde una exportación se prepara, en segundo plano, una miniatura de 192 px cada 2 s de cada video o imagen. `miniaturas-montaje` devuelve qué miniatura corresponde a cada posición del montaje. Se sirven en `/miniaturas/<proyecto>/<recurso>/<n>.jpg` solo dentro de su proyecto.

## Verificación

`node --test --test-concurrency=1 tests/editor-salida.mjs` (`npm.cmd run test:editor`) cubre:

- **Planificador:** disolución centrada con y sin material, recorte a un intervalo y a un tramo dentro de la disolución, fundido a negro, hueco negro, imagen fija, capa superior que tapa el corte y subtítulos.
- **Corte en el segundo 14 con material sobrante**, con un clip rojo seguido de uno azul. Se comprobó:
  - los 600 cuadros y los 20 s de audio;
  - rojo puro en el cuadro 405, mezcla 127/0/128 en el 420 y azul en el 435;
  - el fundido a negro al final;
  - el tono hasta el segundo 14 y silencio desde el 14,05;
  - el SRT exacto;
  - que el mismo pedido devuelve el mismo trabajo y que cambiar solo el volumen reutiliza las tres piezas de imagen y baja 6 dB;
  - que la vista previa de 00:10 a 00:20 coincide con la exportación;
  - los límites del intervalo.
- **El mismo corte sin material**, con un aviso y los 600 cuadros, además de la cancelación y las miniaturas aisladas por proyecto.
- **Un proyecto narrado exportado por el estudio**, convertido en montaje y vuelto a exportar con la misma duración, voz, música y subtítulos.

`node tests/editor-hora.mjs` mide un video de una hora. No forma parte de las pruebas rápidas.

Medición del 19/12/2026 en este equipo. El original es sintético: patrón de prueba de 640 × 360 con tono, H.264 y AAC, de 466 MB. El montaje tiene 11 cortes con disolución, así que son 23 piezas.

|Paso|Tiempo|
|---|---|
|Importar y analizar|2,8 s|
|Agregar al montaje|0,01 s|
|Dividir y añadir una disolución (media de 11)|0,015 s|
|Planificar la hora completa|0,01 s|
|Pedir la tira de miniaturas cada 10 s|0,02 s|
|Tener lista la última miniatura de la hora|12,8 s|
|Vista previa de 10 s en el minuto 30|4,1 s|
|Exportar la hora completa a 1280 × 720|600 s (6 veces más rápido que el tiempo real)|
|Reexportar tras cambiar solo un volumen|84 s, con las 23 piezas reutilizadas|

El MP4 exportado pesa 1381 MB, porque el patrón de prueba se comprime mal con la calidad CRF 17. Editar y navegar responde al instante. La exportación inicial es el cuello de botella.

## Límites

- La disolución usa un único efecto de mezcla. Todavía no hay otras transiciones ni efectos de imagen.
- Las piezas en caché y el audio decodificado se acumulan en `.tools/faro/cache/` sin purga automática. Una hora de audio estéreo decodificado ocupa unos 690 MB.
- El primer render de un video largo recompone todas las piezas.
- No hay una vista del Editor todavía (fase 3), ni control por instrucciones o MCP (fase 4).
