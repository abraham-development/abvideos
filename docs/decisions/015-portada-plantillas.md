# ADR 015 · Tarjetas de muestra y selección de plantilla

18/12/2026. Actualiza la portada de la [ADR 014](014-agente-director.md). El usuario aprobó el [plan de interacción](../product/PLANTILLAS_AGENTE.md). La selección y la reproducción se resuelven en `public/portada.js`. Elegir una tarjeta conserva el texto, la duración y el agente. El botón de reproducción funciona de forma independiente.

## Decisión

Las reglas locales de la portada resuelven la plantilla antes de iniciar la entrevista. La elección manual tiene prioridad. Si hay indicios de ambas plantillas, una expresión ambigua reconocida o muy poco contexto, se pregunta. Si el usuario responde, se usa el texto original. Un mensaje vacío en modo automático abre la entrevista con sugerencias. El servidor conserva su validación de la plantilla y recibe una sola petición de inicio. La detección por palabras clave puede equivocarse. Es posible regresar desde la primera ronda y elegir otra tarjeta. La portada guarda el borrador solo en memoria durante la sesión del proyecto.

Ambas plantillas admiten hasta 2800 caracteres en la portada. Se conserva el texto de la historia bíblica personalizada en la ficha y se acorta únicamente el título a 90 caracteres.

## Muestras locales

- La escena de la carrera proviene de la [película del piloto](008-piloto-fal.md), entre los segundos 12 y 17.
- La estrella de Belén es una animación original de seis segundos con narración local inspirada en Mateo 2, 9–10. Ilustra la temática. No acredita la calidad de un modelo generativo.
- Para regenerar los archivos con el entorno preparado y el original en `entregas/el-faro-de-arena-ia.mp4`, ejecutar `node prototypes/estudio/muestras.mjs` desde la raíz. El proceso usa Chrome de pruebas sin red, voz de Windows y FFmpeg. Escribe MP4, portadas y cuadros intermedios en `.tools/estudio/muestras/`. Estos archivos quedan fuera de Git. No se generan al arrancar el servidor.
- El servidor admite solo los dos nombres de muestra y sus extensiones MP4 y JPG. No se publica el directorio de entregas. El reproductor empieza en silencio y permite activar sonido, pausar y ampliar. Revisar derechos y voz antes de cualquier publicación.

## Pruebas

Ejecutar `node --test tests/agente.mjs` y `node tests/agente-web.mjs --muestras` después de generar los archivos. La variante sin la opción de muestras verifica el recorrido sin necesitar los videos. Validar escritorio, móvil, teclado, selección manual, clasificación, aclaración y conservación del texto. Durante el desarrollo se corrigió una colisión de nombres entre el borrador de portada y el editor de clips y se ajustó la prueba del cursor para apuntar fuera del botón de reproducción.
