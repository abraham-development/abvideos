# ADR 011 · Estimación de precios de fal.ai para el plan de escenas

18/12/2026. Consulta autorizada sin gasto de inferencia sobre la [cotización por escena](010-cotizacion-escenas.md) y el [acceso de consulta](007-fal-consulta.md). Documentación oficial consultada el 18/12/2026: [Model API Pricing](https://fal.ai/docs/documentation/model-apis/pricing), [FLUX.2 Klein 4B API](https://fal.ai/models/fal-ai/flux-2/klein/4b/api) y [MiniMax H3 Max API](https://fal.ai/models/minimax/h3-max/image-to-video/api).

## Decisión

El diálogo **Plan de generación con IA** abre por defecto con las tarifas simuladas del panel, sin consultar la red. El botón **Precios de fal.ai** llama a `/api/cotizar-fal` con confirmación explícita y permisos de administrador.

- **Minimización de datos**: según los esquemas vigentes de ambos modelos, el precio depende del formato de imagen (`1024 × 576`, 1 imagen PNG) y de la duración y resolución del clip (`5` s a `768P`), no del texto del prompt. `estimarPlanFal` en `prototypes/estudio/fal.mjs` envía una única solicitud de dos elementos a `https://api.fal.ai/v1/models/pricing/estimate?expand=account_pricing` con textos fijos sintéticos (`Ilustracion` y `Movimiento`) y `https://example.com/1.png`. Ningún texto del guion ni el número de escenas sale del equipo.
- **Conversión exacta**: `usdAMicro` en `prototypes/estudio/public/tarifas.js` convierte cadenas decimales en USD de hasta doce decimales a millonésimas enteras mediante `BigInt`, sin coma flotante. Si quedan fracciones menores a una millonésima, redondea hacia arriba para nunca subestimar el costo del proveedor. Rechaza cero y formatos inválidos.
- **Evaluación por modelo**: cada elemento exige `pricing: "account"`, `currency: "USD"`, `status: "complete"`, ausencia de errores y advertencias (`discount_unavailable`, `quantity_unavailable`) y confianza distinta de `unavailable`. `tarifasFal` en `prototypes/estudio/secuencia.mjs` nunca sustituye una estimación ausente o parcial por un precio simulado del panel, y sigue respetando la pausa del proveedor o del modelo. Los créditos internos cubren como mínimo la meta de margen de la organización y los créditos configurados en el panel.

## Medición observada y límites

En la consulta real autenticada del 18/12/2026 contra la cuenta configurada en `.env`:

- `minimax/h3-max/image-to-video` (5 s, `768P`) devolvió `status: "complete"`, `confidence: "exact"` y `cost_total: "0.400000000"` (US$ 0,40 por clip de 5 s, a razón de US$ 0,08/s; equivale a 80 créditos internos con valor de US$ 0,01 y meta de 50 %).
- `fal-ai/flux-2/klein/4b` (1024 × 576, 1 PNG) devolvió `status: "unavailable"` con `error.type: "not_supported"` porque el estimador de fal aún no admite ese endpoint. En modo de estimación real, el modelo queda en **Costo pendiente · sin estimación en fal.ai** y el envío permanece bloqueado.

Validación ejecutada:

- `node --test tests/secuencia.mjs tests/fal.mjs tests/motor.mjs tests/panel.mjs`: 37 de 37 pruebas aprobadas sin red, incluidas conversión decimal sin coma flotante, mezcla prohibida entre precios reales y simulados, descuentos sin confirmar y respuestas parciales.
- `node tests/estudio.mjs --ensayo` y `node tests/panel-web.mjs`: aprobadas sin conexiones externas.
- Consulta puntual verificada contra `/api/cotizar-fal` en el servidor local activo (`127.0.0.1:4173`).

Una estimación de fal no congela la tarifa ni habilita inferencias. La generación externa sigue desactivada hasta contar con precio completo para todos los modelos del plan, presupuesto autorizado, derechos aprobados, reserva y conciliación persistente por solicitud.
