# ABVideos · Traspaso de desarrollo

**Corte del 18 de diciembre de 2026 · Rama `main` · Último cambio funcional `290b2fa` · Árbol limpio**

En esta sesión se completaron e integraron dos pasos verificados: la [cotización por escena sin red](docs/decisions/010-cotizacion-escenas.md) (`21ad3e3`) y la [estimación bajo demanda de precios de cuenta en fal.ai](docs/decisions/011-estimacion-fal-escenas.md) (`290b2fa`). Al retomar, compara la referencia de código con el historial actual y revisa [AGENTS.md](AGENTS.md) y el [estado por fases](docs/ESTADO_PROYECTO.md).

## En qué punto estamos

Queremos que una persona escriba una historia, elija cómo ilustrarla y obtenga un video largo narrado. ABVideos administraría modelos, costos y créditos desde Perú. Elegimos JavaScript y fal como primer agregador para explorar una sola integración con varios modelos. La [comparación de proveedores](docs/decisions/005-agregadores.md) explica la elección.

El laboratorio local llega hasta el paso 3a del [plan](docs/PLAN_IMPLEMENTACION.md), con ensayos acotados y consulta de precios de fal. **El editor exporta MP4 y SRT, cotiza cada escena con tarifas simuladas o con la API de estimación de fal.ai sin enviar el guion, y mantiene bloqueada la inferencia de pago.** La muestra comprobada dura 35,07 segundos. Quedan pendientes las pruebas de 3 y 5 minutos, la continuidad de personajes, la voz latinoamericana y la viabilidad comercial.

|Hito|Qué se verificó|Límite|
|---|---|---|
|[Motor](docs/NUCLEO_LOCAL.md) y [estudio](docs/ESTUDIO_WEB.md)|SQLite, proyectos, revisiones, narración, música, subtítulos, edición selectiva, cancelación y recuperación.|La creación desde una idea usa plantillas. El montaje normal usa ilustraciones locales.|
|`d091423` · [Panel](docs/decisions/006-panel-simulado.md)|Dos proveedores y diez opciones, tarifas, límites, reservas y créditos por organización.|Los saldos y cargos del laboratorio son ficticios.|
|`09298c0` · [Consulta de fal](docs/decisions/007-fal-consulta.md)|La clave se autenticó en una consulta de estimación sin gasto.|La tarifa de FLUX Dev fue incompleta. Una estimación parcial no equivale a costo cero.|
|`ff74463` · [Piloto](docs/decisions/008-piloto-fal.md)|Se obtuvieron 7 imágenes y 2 clips reales en la interfaz de fal Agent para *El faro de arena*. Se montaron 6 escenas localmente.|La autorización gratuita fue específica de esa historia. El saldo monetario observado entonces fue US$ 0,00. Verificar antes de asumir disponibilidad.|
|`cf499d7` · [Ensayo del editor](docs/decisions/009-ensayo-estudio.md)|Plan JSON por escena, propuesta de FLUX.2 Klein 4B y MiniMax H3 Max, SDK con transporte simulado y montaje con archivos previos.|No se generaron medios nuevos por API. Las opciones de clips de guiones propios solo se conservan en el JSON descargado.|
|`21ad3e3` · [Cotización por escena](docs/decisions/010-cotizacion-escenas.md)|Costo del proveedor en millonésimas de USD separado de los créditos internos, por escena y en total. Una tarifa ausente o incompleta muestra **Costo pendiente** y bloquea el envío.|El panel inicial no incluye MiniMax H3 Max, por lo que los clips simulados aparecen pendientes salvo alta manual.|
|`290b2fa` · [Estimación en fal.ai](docs/decisions/011-estimacion-fal-escenas.md)|`/api/cotizar-fal` consulta precios de cuenta con entradas sintéticas fijas (sin enviar el guion) y convierte USD a millonésimas con `BigInt`. MiniMax H3 Max devolvió US$ 0,40 por clip de 5 s (80 créditos).|FLUX.2 Klein 4B devolvió `not_supported` en el estimador de fal, por lo que queda pendiente y bloquea cualquier envío real.|

Después se registraron [ElevenLabs y APIMART](docs/decisions/012-elevenlabs-apimart.md) como proveedores candidatos. Es solo investigación documental fechada. No se tocó el código ni el panel y no hay claves ni gasto. Pendiente de decisión: agregarlos al panel simulado y qué pruebas autorizar.

## Cambios de esta sesión

- `prototypes/estudio/public/tarifas.js`: `usdAMicro` convierte importes decimales en USD a millonésimas enteras sin coma flotante y redondea fracciones submillonésimas hacia arriba. `cotizarPlan` calcula líneas, escenas y totales y propaga cualquier tarifa pendiente como `null`.
- `prototypes/estudio/fal.mjs`: `especificacionPlan` fija las entradas sintéticas de imagen (`1024 × 576`, 1 PNG) y clip (`5` s a `768P`). `estimarPlanFal` consulta `pricing/estimate?expand=account_pricing` sin texto del usuario, sin redirecciones ni reintentos, y evalúa cada modelo por separado.
- `prototypes/estudio/secuencia.mjs`: `tarifasPlan` usa el panel simulado y `tarifasFal` combina la estimación real en USD con la meta de margen y las pausas de la organización sin mezclar precios simulados con reales. `exigirPrecio` bloquea cuando hay modelos pendientes.
- `prototypes/estudio/servidor.mjs` y `prototypes/estudio/public/app.js`: ruta `/api/cotizar-fal` protegida por rol de administrador y confirmación explícita; botón **Precios de fal.ai** en el diálogo del plan con alternancia a **Tarifas simuladas**, desglose por modelo y exportación en `plan-ia.json`.
- Documentación: [ADR 010](docs/decisions/010-cotizacion-escenas.md), [ADR 011](docs/decisions/011-estimacion-fal-escenas.md), [guía del panel](docs/PANEL_IA.md), [estudio web](docs/ESTUDIO_WEB.md) y [estado](docs/ESTADO_PROYECTO.md).

## Verificación

|Comando desde la raíz|Resultado|
|---|---|
|`node --test tests/secuencia.mjs tests/fal.mjs tests/motor.mjs tests/panel.mjs`|37 de 37 sin red. Cubre conversión decimal con `BigInt`, entradas sintéticas fijas, bloqueo por `not_supported` / `discount_unavailable` / `partial`, margen y pausas.|
|`node tests/estudio.mjs --ensayo`|Pasó sin conexiones externas. Ensayo de 35,07 s, costo por escena, bloqueo de `/api/cotizar-fal` sin confirmación, respuesta simulada tras reinicio y captura en `.tools/estudio/e2e-*/plan-ia.png`.|
|`node tests/panel-web.mjs`|Pasó sin conexiones externas.|
|Consulta puntual a `http://127.0.0.1:4173/api/cotizar-fal`|Autenticada sin gasto: `MiniMax H3 Max` devolvió `costo: 400000` (US$ 0,40 · 80 créditos) y `FLUX.2 Klein 4B` devolvió `pendiente` (`not_supported`).|
|`git diff --check` y revisión de enlaces|Sin errores.|

Omitidas: `node tests/codex.mjs` no encontró `codex.exe` en el PATH de esta sesión; `node tests/mcp.mjs` no se ejecutó porque no se modificó MCP.

## Retomar en este equipo

1. Abre PowerShell en `D:\Proyectos\abvideos`. Comprueba `git status --short --branch` y `git log -5 --oneline`. El entorno probado usa Node 26.13.1, SQLite integrado, Chrome for Testing, voz de Windows y FFmpeg. Consulta [Entorno](docs/ENTORNO.md) si falta algo.
2. **El servidor quedó activo** en [el estudio](http://127.0.0.1:4173/) (proceso `node prototypes/estudio/servidor.mjs`, reiniciado con el código de `290b2fa`). Si está detenido, ejecuta `npm.cmd start` una sola vez desde la raíz. El [panel](http://127.0.0.1:4173/admin#proveedores) comparte el mismo proceso.
3. Abre **El faro de arena → Exportar → Revisar plan de IA** y pulsa **Precios de fal.ai** para ver la estimación real de cuenta, o **Tarifas simuladas** para volver al panel. Para simular los clips en el panel local, agrega en **Admin. IA → Modelos** un video de fal.ai llamado `MiniMax H3 Max`.

### Datos que una copia de Git no incluye

|Ubicación local|Contenido y cuidado|
|---|---|
|`.tools/motor/estudio/motor.sqlite`|Proyectos, saldos y panel del estudio de este equipo. Evita usar esa base para pruebas o reinicializarla.|
|`.tools/faro/fal1/`|Originales del piloto. El ensayo usa PNG 1, 2, 3, 4, 5 y 7 y MP4 3 y 5. Si faltan, prueba el editor sin `--ensayo`. No vuelvas a solicitar esos medios automáticamente.|
|`entregas/`|Últimas muestras locales `el-faro-de-arena-ia.mp4`, `el-faro-de-arena-ia-subtitulado.mp4` y `el-faro-de-arena-ia.srt`.|
|`.env`|El servidor reconoce `FAL_KEY`. No mostrar, copiar ni registrar su valor.|

## Próxima tarea propuesta

**Evaluar cómo cubrir la tarifa pendiente de imagen en fal.ai y preparar el registro persistente de solicitudes antes de cualquier piloto pagado.**

- Como `pricing/estimate` aún devuelve `not_supported` para `fal-ai/flux-2/klein/4b`, decidir (y consultar en la documentación vigente de fal) si se evalúa un modelo de imagen cuyo endpoint sí devuelva `status: "complete"` en `pricing/estimate?expand=account_pricing` o si se consulta `GET /v1/models/pricing?endpoint_id=fal-ai/flux-2/klein/4b` verificando primero que su unidad de cobro cubra el formato `1024 × 576` sin componentes ocultos. Cualquier consulta nueva a APIs externas requiere verificar alcance autorizado.
- En local y sin red, diseñar en el motor (`prototypes/motor/`) la tabla o estado persistente para reconciliar solicitudes externas por `request_id` de cola antes de habilitar envíos reales: si un `submit` queda en estado incierto, persistir la reserva y conciliar sin repetir el cargo.
- Antes de una generación real faltan autorización explícita para enviar texto de historias y para el gasto máximo, derechos y términos por modelo aprobados, precio completo en todos los recursos del plan, reserva vinculada a USD, conciliación y descarga validada. Siguen pendientes el resto del paso 4, infraestructura, publicación y cobros.

Al cerrar la siguiente sesión, actualiza este archivo según [las instrucciones de cierre](AGENTS.md#cierre-de-cada-sesión).
