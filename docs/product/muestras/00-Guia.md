# ABVideos · Dos muestras de diez segundos

18/12/2026 · Preproducción · Horizontal 16:9 · Una generación por muestra

Se adaptaron los documentos originales a dos escenas autónomas. Las instrucciones de producción están en inglés. Los diálogos y la narración están en español latinoamericano. Los archivos numerados contienen únicamente el texto para el campo correspondiente. No se han generado ni aprobado imágenes, videos o voces.

## Cómo usar los archivos

1. Genera cada hoja 01, 02 y 03 por separado en Seedream 4.5, una imagen horizontal 16:9 por archivo, objetivo 4K. En [APIMart](https://apimart.ai/model/seedream-4-5) usa `size=16:9`, `resolution=4K`, `n=1`. En [fal](https://fal.ai/models/fal-ai/bytedance/seedream/v4.5/text-to-image/api) solicita 3840 × 2160 y comprueba las dimensiones del resultado.
2. Revisa cada hoja. Conserva solo una versión aprobada de cada una. Comprueba anatomía, vistas, materiales, semblante y ausencia de texto. Si falla, detente y vuelve a evaluar el costo.
3. En MiniMax H3 Max usa referencias de imagen, duración 10, resolución 768P y relación 16:9. Para el video 04 adjunta las imágenes de 01 y 02 en ese orden. Para el video 05 inicia otra solicitud y adjunta únicamente la imagen de 03. Las hojas orientan la identidad y el espacio. No las uses como primer fotograma.
4. En [APIMart](https://apimart.ai/model/minimax-h3-max) usa `MiniMax-H3-Max` con `image_urls`. En [fal](https://fal.ai/models/minimax/h3-max/reference-to-video/api) usa `minimax/h3-max/reference-to-video` con `reference_image_urls`. En fal propongo `prompt_expansion_mode=disabled` para preservar el texto y los cortes. Mantén activas las protecciones del servicio.
5. Usa 06 solo en el sintetizador de voz para la escena bíblica. Mezcla la voz después del render. Revisa la duración real y ajusta el montaje a 10,00 s. fal indica que el archivo puede exceder en unos 0,7 s lo solicitado. Comprueba que ningún corte elimine la última acción o palabra.

## 01 · El faro que respondió

Referencia de trabajo: MASTER PROMPT 60 MIN VIDEO.docx. Se elige una sola estética para los tres planos. La plantilla general admite varios estilos, pero esta muestra demuestra continuidad de cine fotorrealista. Es una escena nueva con Elena adulta. El faro de origen permanece encendido y la señal procede de un segundo faro oculto en la niebla.

**CHAR_01_WARDROBE_A_sheet**. Elena, farera peruana de 32 años, observadora y contenida. Pasa de la vigilancia al reconocimiento. Un solo vestuario para la escena de turno nocturno. Voz fija en inglés para el modelo: low warm slightly husky alto, coastal Peruvian Spanish, measured pace, restrained wonder, a breath before the first word. [Prompt de personaje](01-CHAR_01_WARDROBE_A_sheet.txt).

**ENV_01_DUSK_sheet**. Galería exterior del faro, puerta al este y baranda al oeste. El mar queda a la izquierda de Elena en pantalla. Oleaje y viento constantes. El destello distante es luz en la niebla, sin objeto de mano ni utilería que requiera una hoja adicional. [Prompt de entorno](02-ENV_01_DUSK_sheet.txt).

CLIP 01-01
Timecode: 00:00:00 – 00:00:10   Duration: 10s
Story beat: A keeper recognizes a signal from a lighthouse that has been dark for years.
Cut type from previous clip: NEW SCENE
REFERENCE SHEETS TO ATTACH: Image 1 = CHAR_01_WARDROBE_A_sheet. Image 2 = ENV_01_DUSK_sheet.
STORY STATE AT START: Elena is alert and uninjured beside the east door, both hands empty, walking left toward the rail in offshore wind at blue hour. Steady warm tower light, no music, surf and wind.
VIDEO PROMPT (copy-paste block): [04 · Video cinematográfico](04-video-general.txt).
STORY STATE AT END: Elena is at the west rail, left hand gripping iron, transfixed by the last two pulses. Distant light dark again. Steady tower light and wind unchanged. Cello has faded into surf.

Control de aceptación. Se deben ver un destello, una reacción y dos destellos de respuesta en la misma dirección. Comprobar que Elena diga una sola vez «Ese faro lleva años apagado» con sincronía labial. Los tres planos deben ocupar toda la pantalla.

## 02 · Moisés ante el mar

Referencia de trabajo: BIBLICAL STORYTELLING PRODUCTION SYSTEM.docx. Adaptación breve de [Éxodo 14:21](https://www.biblegateway.com/passage/?search=Exod.14.21&version=RVA-2015). La narración es una paráfrasis. Se muestra el comienzo del paso, condensando un proceso que el relato sitúa a lo largo de la noche.

CHUNK 01
TIME: 00:00–00:10
STORY FUNCTION: Climax
SCRIPTURE BASIS: Exodus 14:21
NARRATION: Moisés extendió su mano sobre el mar. El Señor envió un viento del este, y las aguas se dividieron.
WORD COUNT: 19
SHOT PLAN: Wide view from behind Israel → hard cut to a close-up of Moses → hard cut to an elevated wide reveal of the seabed.
DIALOGUE: None
VISUAL INTENT: Establish the intact sea and the extended hand, register the force of the wind on a human face, then reveal the effect on the water.

CHARACTERS REQUIRING REFERENCE SHEETS: 1. Moses, elderly leader of Israel, chunk 01. Background families remain unfeatured.

CHARACTER SHEET 1 — Moses, age 80
[Prompt de personaje](03-Character-Sheet-1.txt)
Rename the Character Sheet 1.

LOCKED CHARACTER DESCRIPTORS: Moses, an eighty-year-old lean Hebrew man with weathered olive-brown skin, deep-set brown eyes, shoulder-length wavy silver hair, a full forked gray beard, a sand-colored linen tunic, a brown woven sash, a worn umber wool mantle and leather sandals, holds a crooked tamarisk staff in his left hand.

LOCKED WORLD DESCRIPTORS: Exodus-era shore of the Sea of Reeds at night, low dark ridges, coarse sand and ochre gravel, cold moonlight through broken cloud, muted bronze firelight from camp behind the people, an east wind driving spray landward.

RECONSTRUCTIONS: The face, hair, mantle, garment colors, staff shape and grip, camp lighting, shoreline and camera geography are artistic staging choices. The precise crossing location is unspecified. No visible figure represents God.

[05 · Prompt de video bíblico](05-video-biblico.txt). Mantener el ambiente y los efectos. Si se oye música o voz generada, corregir la pista antes de mezclar. Nunca pegar la narración en el generador de video.

[06 · Narración independiente](06-narracion-biblica.txt). Un narrador adulto en tercera persona, español latinoamericano, registro grave y sereno, sin impostar. Dejar una pausa tras «mar». Buscar una lectura de 9 a 9,5 segundos, con espacio al final para oír el agua. Comprobar que el mar empiece a abrirse al oír «las aguas se dividieron».

## Presupuesto comparado

Tarifas públicas consultadas el 18/12/2026 en USD. Se usan las tarifas Gold publicadas por APIMart. No se verificó el nivel ni el descuento de una cuenta. No incluye impuestos, recarga mínima, suscripciones, reintentos, almacenamiento ni publicación.

|Concepto|APIMart Gold|fal.ai|
|---|---:|---:|
|Seedream 4.5 por hoja|0,026|0,04|
|Tres hojas|0,078|0,12|
|H3 Max por segundo a 768p|0,05712|0,08|
|Un video de 10 s a 768p|0,57120|0,80|
|Ambos videos de 10 s a 768p|1,14240|1,60|
|General con dos hojas a 768p|0,62320|0,88|
|Bíblico con una hoja a 768p y voz externa|0,60512|0,84792|
|**Total a 768p con hojas y voz**|**1,22832**|**1,72792**|
|H3 Max por segundo a 1080p|0,128|0,16|
|**Total a 1080p con hojas y voz**|**2,64592**|**3,32792**|

El cálculo considera dos solicitudes independientes de diez segundos. [APIMart H3 Max](https://apimart.ai/model/minimax-h3-max) incluye las primeras dos referencias de imagen por solicitud. La tarifa de 0,03768 USD por segundo es de 480p. [fal H3 Max](https://fal.ai/models/minimax/h3-max/reference-to-video) incluye 4096 tokens por solicitud. Dos imágenes 16:9 consumen 3648 tokens, una consume 1824. No se adjuntan videos ni audios de referencia. La preparación de las tres hojas se cobra aparte en [APIMart Seedream 4.5](https://apimart.ai/model/seedream-4-5) o [fal Seedream 4.5](https://fal.ai/models/fal-ai/bytedance/seedream/v4.5/text-to-image).

Ambas columnas incluyen el mismo consumo teórico de [ElevenLabs Multilingual v2](https://elevenlabs.io/pricing/api) para la voz bíblica, 99 caracteres × 0,08 USD / 1000 = 0,00792 USD. Si usas voz propia, resta ese importe. La línea de Elena se solicita en el audio generado por el modelo de video.

Empezar en 768p. Si se exige una segunda tanda en 1080p, sumar el costo de ambos renders nuevos, reutilizando hojas y voz. Los precios corresponden a escenarios alternativos, sin garantía de calidad ni de que los dos proveedores produzcan la misma interpretación. Revisar los derechos de uso y las tarifas reales antes de enviar contenido o publicar.
