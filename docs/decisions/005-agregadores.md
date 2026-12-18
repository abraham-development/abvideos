# ADR 005 · Comparación de agregadores para ABVideos

Propuesta documental del 18/12/2026. Todas las fuentes se consultaron en esa fecha. Sin cuentas nuevas, claves, pagos, envíos de guiones ni pruebas de inferencia. El [paso 4](../PLAN_IMPLEMENTACION.md) sigue pendiente de autorización.

## Elección propuesta

Para un piloto de historias ilustradas con público adulto, probar primero **fal** como única integración de IA, con montaje propio. Permite empezar con saldo pequeño y su tarifa de generación de imágenes es favorable para relatos que usan pocos clips. La ruta [OpenRouter de fal](https://fal.ai/models/openrouter/router) factura el texto por tokens en fal. Su [API](https://fal.ai/models/openrouter/router/api) usa la credencial de fal. Esto añade un intermediario para el guion. No se comprobó paridad de precio ni de opciones con OpenRouter directo.

**OpenRouter directo** también cubre [texto, imagen, voz y video](https://openrouter.ai/support) con una cuenta. Puede convenir como primera opción si se usa mucha animación, si el equipo ya tiene saldo allí o si la voz económica aprueba el ensayo de calidad. En ambos casos cada modalidad exige parámetros y manejo de errores propios.

**Replicate** ofrece [FLUX](https://replicate.com/black-forest-labs/flux-2-klein-4b) y [Veo](https://replicate.com/google/veo-3.1-fast). La [retención de predicciones de API](https://replicate.com/docs/topics/predictions/data-retention) es de una hora por defecto. Es interesante si se prioriza una ventana corta de almacenamiento. No se pudo verificar en sus fichas públicas consultadas una tarifa equivalente para todo el conjunto. Queda fuera de la clasificación por precio.

## Lista de precios en USD

|Partida|fal|OpenRouter Standard|
|---|---|---|
|FLUX.2 klein 4B, generar 1 MP|[0,005](https://fal.ai/models/fal-ai/flux-2/klein/4b)|[0,014](https://openrouter.ai/black-forest-labs/flux.2-klein-4b)|
|Eleven Multilingual v2 por 1000 caracteres|[0,10](https://fal.ai/models/fal-ai/elevenlabs/tts/multilingual-v2)|[0,08](https://openrouter.ai/elevenlabs/eleven-multilingual-v2)|
|Veo 3.1 Fast por segundo a 720p sin audio|[0,10](https://fal.ai/models/fal-ai/veo3.1/fast/image-to-video)|[Desde 0,08 según desglose sin audio](https://openrouter.ai/google/veo-3.1-fast)|
|Alternativa de voz Kokoro por 1000 caracteres|[0,02](https://fal.ai/models/fal-ai/kokoro/spanish)|[0,00099](https://openrouter.ai/hexgrad/kokoro-82m)|
|Recarga mínima publicada|[1](https://fal.ai/learn/tools/how-to-generate-ai-videos-with-an-api)|[5](https://openrouter.ai/terms) más [comisión mínima de 0,80](https://openrouter.ai/blog/announcements/simplifying-our-platform-fee/)|

La ficha de Veo en OpenRouter muestra 0,10 en la cabecera y 0,08 en la sección de video sin sonido a 720p. Antes de aceptar trabajos, comprobar el precio específico con el [catálogo de video](https://openrouter.ai/docs/guides/overview/multimodal/video-generation) y el [estimador de fal](https://fal.ai/docs/documentation/model-apis/pricing). Si solo se obtiene 0,10 en OpenRouter, fal gana en los tres escenarios con Eleven. La [edición con referencias en fal](https://fal.ai/models/fal-ai/flux-2/klein/4b/edit) tiene otra tarifa, 0,01 por MP. Recalcular para personajes recurrentes.

## Proyección reproducible y pruebas

Cinco minutos, 32 imágenes nuevas de 1 MP, 4250 caracteres, misma familia de voz Eleven y s segundos de clips selectivos. Es un subtotal de medios. Excluye guion, reintentos, edición, infraestructura, impuestos, conversión de moneda, comisiones de la tarjeta y costos de venta. No sumar a la [proyección anterior](../business/ANALISIS_COSTOS.md), que usa otros proveedores. El costo de voz cambia con cada catálogo y falta escuchar el acento.

- fal según tarifas publicadas, sin añadir cargos de recarga no verificados. F = 32 × 0,005 + 4,25 × 0,10 + 0,10 × s.
- OpenRouter con recarga de R dólares aprovechada por completo. O = (32 × 0,014 + 4,25 × 0,08 + 0,08 × s) × (1 + máximo(0,80 / R, 0,055)). La [comisión Standard](https://openrouter.ai/pricing/) se reparte entre los consumos una sola vez.

|Segundos animados|fal|OpenRouter con R = 5|OpenRouter con R = 20|
|---:|---:|---:|---:|
|0|0,5850|0,9141|0,8313|
|12|1,7850|2,0277|1,8441|
|18|2,3850|2,5845|2,3505|
|30|3,5850|3,6981|3,3633|

Se verificaron con Node las ocho comparaciones y el cruce aproximado a 45,71 s con R = 5 y 15,79 s con R = 20. El cruce es matemático. Para clips de seis segundos los primeros puntos favorables a OpenRouter son 48 y 18 segundos respectivamente. El beneficio puede desaparecer con una sola repetición facturable. Medir costo por escena aprobada, continuidad, acento y tiempo de espera. Mantener una sola integración hasta que una segunda demuestre ahorro neto.

## Condiciones antes de operar desde Perú

- [Google](https://ai.google.dev/gemini-api/docs/available-regions) y [OpenAI](https://help.openai.com/en/articles/5347006-openai-api-supported-countries-and-territories) incluyen a Perú en sus listas generales. Esto no confirma el acceso a cada modelo vía intermediario, ni la aceptación de tarjetas peruanas. Verificar disponibilidad, facturación, moneda, derechos y condiciones por ruta.
- Los [términos de fal](https://fal.ai/legal/terms-of-service) contemplan integración en un producto propio, exigen mayoría de edad para sus usuarios y prohíben exponer la API directamente. Revisar las [licencias por modelo y errores facturables](https://fal.ai/docs/documentation/model-apis/faq). Los [términos de OpenRouter](https://openrouter.ai/terms) exigen trasladar las obligaciones de cada modelo a los clientes. Los créditos de ABVideos medirían servicios propios. Nunca transferir saldo ni claves de proveedores.
- [fal](https://fal.ai/docs/documentation/model-apis/media-expiration) conserva entradas y salidas de solicitudes 90 días por defecto. Desactivar historial de contenido y configurar por separado la caducidad y el acceso a los archivos. Revisar también [OpenRouter y sus proveedores](https://openrouter.ai/docs/guides/privacy/data-collection). Deshabilitar rutas no aprobadas. Empezar solo con material ficticio autorizado, recarga automática desactivada, límite local y conciliación de cada solicitud.
