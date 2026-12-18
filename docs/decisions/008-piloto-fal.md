# ADR 008 · Primera historia con medios de fal Agent

Prueba del 18/12/2026. El permiso cubrió las descripciones ficticias de El faro de arena y un máximo de 12 imágenes y dos videos, sin pagos. Se usó la interfaz de [fal Agent](https://fal.ai/agent) en la cuenta indicada. La cuota gratuita es específica de la cuenta y del momento. La [API de modelos](https://fal.ai/docs/documentation/model-apis/pricing) conserva su propio régimen de precios. No se ejecutaron inferencias desde el servidor del estudio.

## Resultado

El contador del [panel de fal](https://fal.ai/dashboard/build) pasó de 12 imágenes y dos videos a cinco imágenes y cero videos. Saldo monetario mostrado antes y después de US$ 0,00. Las generaciones se marcaron como gratuitas. Sin compra, tarjeta ni recarga. Las creaciones permanecen en la cuenta de fal. El navegador guardó los originales y los ZIP en Descargas. Se utilizaron copias dentro del proyecto y no se publicaron archivos.

|Plano|Imagen de partida|Montaje|
|---|---|---|
|1. Dunas|FLUX.3 Klein|Acercamiento al faro|
|2. Farol apagado|FLUX.3 Klein|Detalle de la linterna|
|3. Carrera|FLUX.3 Klein|MiniMax H3 Max de imagen a video|
|4. Lente|FLUX.3 Klein|Anillos iluminados|
|5. Barca|FLUX.2 Klein 9B|MiniMax H3 Max de imagen a video|
|6. Amanecer|FLUX.2 Klein 9B|Segunda propuesta con una sola barca y la trenza de Elena|

La primera solicitud conjunta de cinco imágenes se detuvo por el límite del modelo. Se separaron los grupos según sus cupos. Se observó variación en el faro, la ropa y el cabello de Elena. La imagen 6 se conservó como alternativa y se usó la 7 en la película. El clip de la barca tenía cuatro pulsos de luz. Se recortaron los primeros 25 cuadros y se adaptó la velocidad para conservar tres pulsos y la duración de la voz. El audio de los clips se excluyó. La narración local de Microsoft Helena en español de España, la música original y los tiempos de subtítulos provienen del ensayo del estudio. No se validaron derechos comerciales ni acento latinoamericano.

## Reproducción en este equipo

Ejecutar desde la raíz con los originales locales en `.tools/faro/fal1` (1 a 7 en PNG, 3 y 5 en MP4), el plan y los audios del [estudio](../ESTUDIO_WEB.md). Usar `node prototypes/faro/piloto-fal.mjs`. Se omiten los archivos binarios en Git. El montaje usa 4 ilustraciones con movimiento de cámara y 2 planos animados, a partir de imágenes de 1024 × 576 y clips de 1344 × 768 a 24 fps. Las versiones de entrega se conservan en `entregas/el-faro-de-arena-ia.mp4` y `entregas/el-faro-de-arena-ia-subtitulado.mp4`, con subtítulos externos en `entregas/el-faro-de-arena-ia.srt`.

Se decodificaron los dos MP4 sin errores. Pasaron `node tests/piloto-fal.mjs` y `node tests/faro.mjs`. Se verificaron 1052 cuadros H.264 a 30 fps, 1280 × 720, audio AAC estéreo a 48 kHz, 35,07 s, 12 subtítulos, integridad de los medios y tres destellos en la zona de la barca. Diferencia máxima medida entre picos luminosos e inicio de las notas de señal de 0,196 s. Una primera lectura de píxeles superó el búfer por defecto. Se corrigió el muestreo y se validaron ambos archivos. La prueba visual y técnica no establece costos por API ni calidad para relatos largos.
