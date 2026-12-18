# ADR 010 · Cotización por escena sin red

18/12/2026. Alcance local y sin gasto. Se aplica sobre el [plan de escenas](009-ensayo-estudio.md) y el [panel simulado](006-panel-simulado.md). No amplía la [consulta de fal](007-fal-consulta.md) ni autoriza inferencias.

## Decisión

El plan de IA de cada escena incluye una cotización con dos importes separados. El costo del proveedor se expresa en millonésimas de USD y los créditos internos corresponden al cobro simulado. `cotizarPlan` en `prototypes/estudio/public/tarifas.js` hace el cálculo y lo comparten el servidor y el editor. Al cambiar entre imagen y clip, el total se recalcula sin consultar al servidor.

- Las tarifas se toman del panel del proveedor fal.ai por nombre de modelo: **FLUX.2 Klein 4B** para imagen y **MiniMax H3 Max** para video. El modelo y su proveedor deben estar activos y con credencial simulada.
- Las unidades se derivan de las mismas entradas que usa la cola. Una imagen de 1024 × 576 cuenta como 1 MP y un clip de 5 s cuenta como 5 segundos.
- Si falta la tarifa, está pausada, tiene un estado distinto de `completa` o no tiene precio o créditos positivos, la línea, la escena y el total quedan en `null`. El editor muestra **Costo pendiente** y el JSON descargado conserva ese estado. Un costo pendiente nunca se trata como cero.
- `exigirPrecio` bloquea antes de cualquier envío si hay costos pendientes. El modo `fal` del servidor aplica primero esa comprobación y después mantiene la generación externa desactivada.

El panel inicial no contiene MiniMax H3 Max. Por eso los clips de El faro de arena aparecen pendientes. El ensayo con archivos guardados sigue disponible porque no envía solicitudes ni genera costos del proveedor.

## Validación y límites

- `node --test tests/secuencia.mjs tests/fal.mjs tests/motor.mjs tests/panel.mjs`: 33 de 33. Con datos ficticios se probaron una imagen, una imagen con clip, cuatro variantes de tarifa incompleta sin llamar al transporte y la lectura de tarifas desde el panel, incluida una credencial pausada.
- `node tests/estudio.mjs --ensayo` verifica en el navegador el costo por escena, el aviso de bloqueo al elegir un clip, el JSON descargado y el rechazo del modo `fal` con costo pendiente. `node tests/panel-web.mjs` pasó sin conexiones externas.
- Las tarifas del panel son simuladas. La resolución de 768P se cotiza con la unidad de 720p del panel. Una tarifa real requiere consultar la [estimación de fal](https://fal.ai/docs/documentation/model-apis/pricing) con el modelo y la entrada exactos, y obtener autorización para esa consulta. La cotización no reserva créditos. La reserva y la conciliación siguen a cargo del motor al confirmar una exportación.
