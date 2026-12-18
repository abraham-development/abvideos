# ABVideos · Traspaso de desarrollo

**Corte del 18 de diciembre de 2026 · Rama `main` · Último cambio funcional `cf499d7`**

El último trabajo fue documentar este traspaso. Solo se tocaron archivos Markdown. El árbol estaba limpio antes de iniciarlo. Al retomar, compara la referencia de código con el historial actual y revisa [AGENTS.md](AGENTS.md) y el [estado por fases](docs/ESTADO_PROYECTO.md).

## En qué punto estamos

Queremos que una persona escriba una historia, elija cómo ilustrarla y obtenga un video largo narrado. ABVideos administraría modelos, costos y créditos desde Perú. Elegimos JavaScript y fal como primer agregador para explorar una sola integración con varios modelos. La [comparación de proveedores](docs/decisions/005-agregadores.md) explica la elección.

El laboratorio local llega hasta el paso 3a del [plan](docs/PLAN_IMPLEMENTACION.md), con ensayos acotados de fal. **El editor ya exporta MP4 y SRT. La inferencia de pago sigue bloqueada.** La muestra comprobada dura 35,07 segundos. Quedan pendientes las pruebas de 3 y 5 minutos, la continuidad de personajes, la voz latinoamericana y la viabilidad comercial.

|Hito|Qué se verificó|Límite|
|---|---|---|
|[Motor](docs/NUCLEO_LOCAL.md) y [estudio](docs/ESTUDIO_WEB.md)|SQLite, proyectos, revisiones, narración, música, subtítulos, edición selectiva, cancelación y recuperación.|La creación desde una idea usa plantillas. El montaje normal usa ilustraciones locales.|
|`d091423` · [Panel](docs/decisions/006-panel-simulado.md)|Dos proveedores y diez opciones, tarifas, límites, reservas y créditos por organización.|Los saldos y cargos del laboratorio son ficticios.|
|`09298c0` · [Consulta de fal](docs/decisions/007-fal-consulta.md)|La clave se autenticó en una consulta de estimación sin gasto.|La tarifa de FLUX Dev fue incompleta. Una estimación parcial no equivale a costo cero.|
|`ff74463` · [Piloto](docs/decisions/008-piloto-fal.md)|Se obtuvieron 7 imágenes y 2 clips reales en la interfaz de fal Agent para *El faro de arena*. Se montaron 6 escenas localmente.|La autorización gratuita fue específica de esa historia. El saldo monetario observado entonces fue US$ 0,00. Verificar antes de asumir disponibilidad.|
|`cf499d7` · [Ensayo del editor](docs/decisions/009-ensayo-estudio.md)|Plan JSON por escena, propuesta de FLUX.2 Klein 4B y MiniMax H3 Max, SDK con transporte simulado y montaje con archivos previos.|No se generaron medios nuevos por API. Las opciones de clips de guiones propios solo se conservan en el JSON descargado.|

## Retomar en este equipo

1. Abre PowerShell en `D:\Proyectos\abvideos`. Comprueba la rama y los cambios locales. El entorno probado usa Node 26.13.1, SQLite integrado, Chrome for Testing, voz de Windows y FFmpeg. Consulta [Entorno](docs/ENTORNO.md) si falta algo.
2. El servidor quedó iniciado en [el estudio](http://127.0.0.1:4173/). Comprueba si sigue activo. Si está detenido, ejecuta `npm.cmd start` una sola vez desde la raíz. El [panel](http://127.0.0.1:4173/admin#proveedores) comparte el mismo proceso.
3. Para reproducir el último ensayo abre **El faro de arena → Exportar → Revisar plan de IA → Ensayar con archivos guardados → Montar ensayo**. El montaje usa créditos simulados y guarda una exportación local. Para probar sin cambiar el proyecto personal, usa las pruebas aisladas de abajo.
4. Para una historia propia usa **Proyectos → Nuevo proyecto → Crear y revisar plan de IA**. Abre cada escena, elige imagen o clip y descarga el JSON antes de cerrar. El archivo incluye el guion. Mantenlo local.

### Datos que una copia de Git no incluye

|Ubicación local|Contenido y cuidado|
|---|---|
|`.tools/motor/estudio/motor.sqlite`|Proyectos y saldos del estudio de este equipo. Evita usar esa base para pruebas o reinicializarla.|
|`.tools/faro/fal1/`|Originales del piloto. El ensayo usa PNG 1, 2, 3, 4, 5 y 7 y MP4 3 y 5. Si faltan, prueba el editor sin `--ensayo`. No vuelvas a solicitar esos medios automáticamente.|
|`entregas/`|Últimas muestras locales `el-faro-de-arena-ia.mp4`, `el-faro-de-arena-ia-subtitulado.mp4` y `el-faro-de-arena-ia.srt`.|
|`.env`|El servidor reconoce `FAL_KEY`. No mostrar, copiar ni registrar su valor. El ensayo local funciona sin esa clave.|

## Verificación disponible

Resultados del último cambio funcional, sin llamadas externas de generación. En este traspaso documental se revisaron las rutas y diferencias de Git. No se repitieron las pruebas de aplicación.

|Comando desde la raíz|Último resultado|
|---|---|
|`node --test tests/secuencia.mjs tests/fal.mjs tests/motor.mjs tests/panel.mjs`|29 de 29. Incluye aislamiento, reservas, recuperación y bloqueo de un segundo envío tras un error 503.|
|`node tests/estudio.mjs --ensayo`|Pasó con medios locales. MP4 H.264, audio AAC, SRT, selección de clips en el JSON, rechazo de modo externo y recuperación tras reinicio sin duplicar el pedido.|
|`node tests/panel-web.mjs`|Pasó el flujo del panel y del estudio sin conexiones externas.|

Para el editor sin los originales usa `node tests/estudio.mjs`. El script `npm.cmd test` solo ejecuta la prueba MCP. `npm.cmd run fal:verificar` sí consulta un servicio externo y queda fuera de la comprobación local.

## Próxima tarea propuesta

**Preparar una cotización por escena que pueda probarse sin red.** Antes de implementar, contrasta el pedido vigente con el alcance autorizado. El siguiente agente puede empezar siguiendo el plan desde [secuencia.mjs](prototypes/estudio/secuencia.mjs) hasta [servidor.mjs](prototypes/estudio/servidor.mjs) y comparando la consulta de [fal.mjs](prototypes/estudio/fal.mjs) con las reservas del [motor](prototypes/motor/motor.mjs).

- Separar el costo del proveedor en USD de los créditos internos. Probar con datos ficticios una imagen, una imagen con clip y una tarifa incompleta. Si falta la tarifa o está incompleta, mostrar que el costo está pendiente y bloquear el envío.
- Antes de una generación real faltan autorización explícita para el contenido y el gasto máximo, derechos y términos aprobados, precio completo, reserva, registro persistente de cada solicitud, conciliación y descarga validada. Si un envío queda en estado incierto, detenerse y conciliar sin repetir el cargo.
- Siguen pendientes de aprobación el resto del paso 4, la implementación integral, infraestructura, publicación y cobros. El traspaso no amplía permisos.

Al cerrar la siguiente sesión, actualiza este archivo según [las instrucciones de cierre](AGENTS.md#cierre-de-cada-sesión).
