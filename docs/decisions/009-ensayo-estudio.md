# ADR 009 · Plan de escenas y ensayo de fal en el estudio

18/12/2026. Alcance local. Se conservan los permisos de consulta de la ADR 007 y los archivos del piloto de la ADR 008. El permiso del piloto no se extiende a historias nuevas.

## Decisión

El servidor deriva el plan de la revisión guardada. Usa la narración, el personaje asignado y la descripción visual. Omite las descripciones de ejemplo al crear historias propias. El JSON descargable contiene texto del proyecto. El usuario decide dónde guardarlo. La selección de clips para nuevas historias solo se guarda en esa descarga.

Se proponen [FLUX.2 Klein 4B](https://fal.ai/models/fal-ai/flux-2/klein/4b/api) y [MiniMax H3 Max](https://fal.ai/models/minimax/h3-max/image-to-video/api) para ensayar la [cola de fal](https://fal.ai/docs/documentation/model-apis/inference/queue). Fuentes consultadas el 18/12/2026. Los modelos de las imágenes originales varían según la [ADR 008](008-piloto-fal.md).

El SDK usa credenciales ficticias y respuestas locales. La aplicación bloquea cualquier segundo envío de una operación. Vincula el modo de ensayo a la organización y cotización. El montaje reconoce exclusivamente los identificadores del piloto, adapta los clips originales de 124 cuadros a 24 fps a la narración y omite su audio. El caché incorpora el hash del archivo de origen. Los créditos del motor siguen siendo simulados.

## Validación y límites

- `node --test tests/secuencia.mjs tests/fal.mjs tests/motor.mjs tests/panel.mjs` cubre separación, reservas, fallo 503 sin reenvío y recepción del resultado.
- `node tests/estudio.mjs --ensayo` requiere los originales locales de la ADR 008. Comprueba el montaje de seis escenas, dos clips, un MP4 de 35,07 s y SRT. Sin ese parámetro se prueba el editor sin exigir los originales. Se corrigieron una colisión con la tabla de ensayos del panel y la posición inicial del foco en la prueba.
- Antes de habilitar inferencias faltan autorización para enviar el texto, [precios completos](https://fal.ai/docs/documentation/model-apis/pricing), presupuesto aprobado, registro persistente de cada solicitud externa, conciliación de costos y descarga verificada de resultados. La prueba local no acredita el comportamiento de los modelos remotos.
