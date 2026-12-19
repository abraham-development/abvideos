# ADR 012 · ElevenLabs y APIMART como proveedores candidatos

18/12/2026. Solo documentación. Sin cuentas, claves, pagos, envíos de texto ni cambios en el código o en el panel. Se suman a [fal y OpenRouter](005-agregadores.md). El [paso 4](../PLAN_IMPLEMENTACION.md) sigue pendiente de autorización. Fuentes consultadas el 18/12/2026.

## Qué es cada uno

- **[ElevenLabs](https://elevenlabs.io/pricing/api)** es proveedor directo de voz. Su [lista de precios de la API](https://elevenlabs.io/pricing/api) fija US$ 0,08 por 1000 caracteres en Eleven v4, v3 y Multilingual v2, y US$ 0,04 en Flash y Turbo. Los [modelos](https://elevenlabs.io/docs/overview/models/) `eleven_multilingual_v2` y `eleven_flash_v2_5` incluyen español (España y México). El límite por solicitud de Multilingual v2 es de 10 000 caracteres. El acento latinoamericano y la calidad de las voces siguen sin escucharse.
- **[APIMART](https://apimart.ai/)** es un agregador compatible con OpenAI que opera [APIMART PTE. LTD.](https://apimart.ai/privacy) (Singapur). Ofrece imagen, video, texto y algo de audio (música y transcripción), pero **no lista voz sintetizada**. Su [API](https://docs.apimart.ai/en/quickstart) es asíncrona: se envía a `/v1/images/generations` o `/v1/videos/generations` y se consulta `/v1/tasks/{id}`. Cobra créditos propios, con niveles Gold, Platinum y Diamond.

## Precios comparables

Afirmación comercial del proveedor, salvo la fila medida. Ninguna se verificó con una solicitud facturada.

|Partida|fal|APIMART|ElevenLabs directo|
|---|---|---|---|
|Voz Multilingual v2, por 1000 caracteres|0,10 ([ADR 005](005-agregadores.md))|No ofrece|[0,08](https://elevenlabs.io/pricing/api)|
|Clip MiniMax H3 Max de 5 s a 768P|**0,40 medido** con la [estimación de cuenta](011-estimacion-fal-escenas.md) (0,08 por segundo)|[0,05712 por segundo](https://apimart.ai/model/minimax-h3-max) en nivel Gold, 0,2856 por 5 s|No ofrece|
|Imagen FLUX.2 Klein 4B|0,005 por MP, sin estimación de cuenta|No lo lista. Tiene FLUX.3 Image Klein a 0,008 y FLUX.2 Pro a 0,03|No ofrece|

Para 4250 caracteres de voz, ElevenLabs directo cuesta 0,34 frente a 0,425 en fal. Corrección del 18/12/2026 según el desglose de la ficha de H3 Max. La tarifa anterior de 0,0377 corresponde a 480P. A 768P el ahorro teórico de APIMart Gold en video es del 28,6 %. La equivalencia de calidad sigue sin verificarse. El catálogo simulado conserva su valor anterior. Ver el [presupuesto de las dos muestras](../product/muestras/00-Guia.md). FLUX.3 Image Klein es otro modelo, así que no sustituye a FLUX.2 Klein 4B sin una prueba de calidad.

## Condiciones y riesgos

- **APIMART es un revendedor.** Sus [términos](https://apimart.ai/terms) dicen que conservas los derechos de entradas y salidas y que no entrena con ellas. Pero muestrea y retiene de forma acotada solicitudes marcadas como riesgosas. Los archivos generados y los registros de tareas [caducan a los 3 días](https://docs.apimart.ai/en/api-reference/images/seedream-5-5/generation). Su política indica que los créditos [pueden ajustarse dinámicamente](https://apimart.ai/privacy), así que el precio puede cambiar. Hay que revisar si las licencias y los términos de cada modelo de origen se trasladan a un producto propio. No transferir saldo ni claves.
- **ElevenLabs** exige revisar el uso de voces y los derechos para contenido comercial antes de publicar. Los precios excluyen impuestos.
- Perú no figura en ninguna de las listas consultadas. Falta verificar facturación y tarjetas peruanas para ambos.
- Ambos se suman a la política vigente: solo material ficticio autorizado, recarga automática desactivada, límite local y conciliación por solicitud.

## Propuesta

1. **Hecho el 18/12/2026, con autorización.** Ambos proveedores se agregaron al catálogo del panel simulado con estas tarifas fechadas: ElevenLabs con Eleven Multilingual v2 y Eleven Flash v2.5, y APIMART con FLUX.3 Image Klein y MiniMax H3 Max. Los paneles existentes los reciben una sola vez y sin cambiar los modelos principales. Pruebas en `tests/panel.mjs` y `tests/panel-web.mjs`. Ver la [guía del panel](../PANEL_IA.md). Las autorizaciones de los puntos 2 y 3 siguen pendientes.
2. Para voz, comparar ElevenLabs directo contra fal y OpenRouter con un guion ficticio y el mismo texto, valorando acento y costo por escena aprobada.
3. Para video, considerar APIMART solo si una prueba autorizada confirma identidad del modelo, calidad y precio facturado. Mantener una sola integración hasta que una segunda demuestre ahorro neto.
