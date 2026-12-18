# Candidatos y precios de referencia · 18/12/2026
Tarifas públicas en USD antes de impuestos. Los precios de intermediario solo aplican al canal indicado. Sin inferencias, reservas ni pruebas de calidad. La última columna identifica lo que debe decidir el ensayo, no una clasificación medida. Las [condiciones de uso](../security/LICENCIAS.md) forman parte de esta matriz.

## Guion y continuidad
Precios estándar por millón de tokens de entrada sin caché / salida. Texto en español sujeto a revisión nativa. Resolución y duración no aplican. Para las API el cliente solo requiere CPU y red. Verificar cuotas de la cuenta y región antes de dimensionar.

|Candidato y fuente|Acceso y tarifa|Prueba de elección|
|---|---|---|
|[DeepSeek Flash](https://api-docs.deepseek.com/quick_start/pricing)|API deepseek-flash, 0,15 / 0,60 fuera de punta o 0,30 / 1,20 en punta. Contexto 1 M, máximo de salida 384 mil según tabla.|Probar JSON, contradicciones y modismos. El alias cambia de versión. Congelar respuesta y metadatos.|
|[GPT-5.4 mini](https://developers.openai.com/api/docs/models/gpt-5.4-mini)|API 0,75 / 4,50. Contexto 400 mil y salida hasta 128 mil.|Comparar corrección de escenas con esquema estricto. Medir tokens de razonamiento y rechazos.|
|[Claude Haiku 4.5](https://platform.claude.com/docs/en/about-claude/pricing)|API 1 / 5. Caché y lotes tienen otra tarifa.|Prueba ciega de diálogo, registro regional y fidelidad al texto.|
|[Gemini 3.5 Flash-Lite](https://cloud.google.com/model-garden/pricing)|API Google global 0,30 / 2,50. Distinguir modalidad regional.|Contrastar comprensión de imágenes de referencia y economía de revisiones.|
|[Qwen3-8B](https://huggingface.co/Qwen/Qwen3-8B)|Pesos Apache-2.0, inferencia propia. Sin tarifa fija por token. Solo pesos a 16 bits ≈16 GB antes de caché y ejecución.|Menor dependencia de API. Medir rendimiento en español, cuantización, operación y costo GPU ociosa.|

## Imagen
|Candidato|Acceso y costo|Identidad, límites y escala|
|---|---|---|
|[FLUX.2 klein 4B](https://huggingface.co/black-forest-labs/FLUX.2-klein-4B)|[API BFL](https://help.bfl.ai/articles/7986977817-what-are-the-costs-associated-with-using-your-models) desde 0,014 por 1 MP, 0,015 por 2 MP según ejemplo. Pesos Apache-2.0, ficha ≈13 GB VRAM.|Primera prueba por referencias múltiples y alternativa local. Validar encuadre panorámico, límite de entradas y cobro real de edición.|
|[Stable Diffusion 3.5 Medium](https://huggingface.co/stabilityai/stable-diffusion-3.5-medium)|Autoalojamiento sujeto a licencia. Sin precio fijo de cómputo. No se confirmó tarifa ni cupo de una API vigente para esta variante.|Medir memoria y calidad a ≈1 MP, deriva de rasgos y necesidad de adaptadores. Riesgo contractual para servicio API.|
|[GPT-Image-2.6 Flare](https://developers.openai.com/api/docs/guides/image-generation)|API comercial, dimensiones personalizables como 1536×864. Tarifa efectiva por imagen y referencias pendiente de cotización.|Probar edición dirigida y composición con referencias. Mayor dependencia del servicio. Excluir [Image 1.5 retirado](https://developers.openai.com/api/docs/models/gpt-image-1.5).|

Las imágenes no tienen duración. Comparar indicaciones es-419 y traducción controlada conservando nombres. No atribuir soporte lingüístico al modelo sin la prueba.

## Video opcional
|Candidato|Canal y límites publicados|Decisión pendiente|
|---|---|---|
|[Wan2.2 TI2V 5B](https://github.com/Wan-Video/Wan2.2)|Ejecución propia. El ejemplo usa al menos 24 GB VRAM con descarga a CPU y 1280×704. Costo por GPU-segundo a medir.|Probar fotograma inicial, movimiento y recorte a 16:9. Sin máximo operativo verificado. Comparar utilización sostenida antes de alquilar.|
|[Kling v3 Standard](https://fal.ai/learn/tools/seedance-2-0-vs-kling-3-0)|API fal, artículo de referencia 0,168/s con audio, 3–15 s. Verificar perfil de resolución al cotizar.|[Inicio y fin condicionados](https://blog.fal.ai/kling-3-0-is-now-available-on-fal/). Evaluar continuidad y costo por segundo aceptado.|
|[Seedance 2.5 Flash](https://fal.ai/seedance-2.5)|API fal, estimación 0,1345/s a 480p y 0,3024/s a 720p. [Comparativa](https://fal.ai/learn/devs/seedance-2-5-flash-vs-seedance-2-5) de 4–30 s.|Probar referencias para acciones complejas. Revalidar según entrada y duración.|
|[Veo 3.1 Fast](https://docs.cloud.google.com/gemini/platform/models/veo/3-1-generate)|[API de fal](https://fal.ai/models/fal-ai/veo3.1/fast) 0,10/s sin audio o 0,15/s con audio a 720p o 1080p. Ficha de Google indica 4, 6 u 8 s.|Referencia económica de texto a video. Verificar de nuevo para imagen a video. Revisar deriva, manos y cortes. Prescindir del diálogo generado para preservar voz.|

En las tres API de video el intermediario añade dependencia, políticas, colas y retención. Medir espera y generación por separado. Probar comprensión de movimiento en español, con narración externa. No extrapolar un clip corto a una hora.

## Voz
|Candidato|Tarifa y acceso|Validación en español|
|---|---|---|
|[Chirp 3 HD](https://cloud.google.com/text-to-speech/pricing)|API 30 por millón de caracteres en tramo facturado. [Límite general](https://cloud.google.com/text-to-speech/quotas) 5 000 bytes por solicitud. Confirmar modalidad.|[es-US-Chirp3-HD-Aoede](https://cloud.google.com/text-to-speech/docs/list-voices-and-types) como muestra. Escuchar acento, montos en soles, topónimos, pausas y estabilidad. es-US no implica acento peruano.|
|[ElevenLabs Flash / Turbo](https://elevenlabs.io/pricing/api)|API muestra 0,04 por mil caracteres. Confirmar plan, idioma, concurrencia y derechos. No asumir voz clonada.|Comparar naturalidad y pronunciación con voz de catálogo autorizada. Dependencia de identificador y cambios de catálogo.|
|[Chatterbox es-MX LatAm](https://huggingface.co/ResembleAI/Chatterbox-Multilingual-es-mx-latam)|Pesos MIT. Inferencia local, costo y VRAM por medir. Sin API contratada.|Comparar con oyentes de Perú y México. Revisar procedencia y permisos de voz antes de aportar muestra.|

Las voces no tienen resolución de imagen. Duración efectiva según texto, velocidad y cuotas. Crear bloques revisables. No se verificaron los máximos de cada cuenta ni la latencia por región.

## Selección experimental
Primera comparación propuesta con DeepSeek y GPT-5.4 mini, FLUX, Chirp y Chatterbox, montaje FFmpeg. Sustituir por alternativas ante condiciones incompatibles. Usar diez guiones propios en cada modalidad, conservar versión, región, intentos, rechazos, costo, p50 y p95 de espera y cómputo. Empezar por 30 segundos. Comparar a ciegas estilo, errores por mil palabras, rasgos, inteligibilidad y minutos aprobados por dólar. Repetir con mayor muestra para estimar colas extremas. Licencia, protección de datos y presupuesto son requisitos de admisión. Calidad, tiempo y costo se comparan únicamente entre admisibles. Ningún candidato aprobado todavía.
