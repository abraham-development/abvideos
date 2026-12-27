# 027 · Guía conversacional y herramientas del Agente

20 de diciembre de 2026. Amplía [Formato primero](026-formato-primero.md) y [Director IA](025-director-ia.md).

## Decisiones de la guía

[Portada](../../prototypes/estudio/public/portada.js) muestra formato, estilo, duración, público, objetivo, voz, guion, personajes y plan. La pregunta y la ayuda del chat corresponden al mismo paso. Las opciones y las respuestas escritas usan los mismos controles. La guía reconoce respuestas directas en español, por ejemplo «tres minutos», y mantiene separados el guion y las respuestas a otras preguntas. La duración admite minutos enteros del 1 al 60. El Director mantiene su acción explícita de consejo. La portada ofrece un solo inicio. Se retiró la casilla para comenzar entrevistas de dos rondas. Los proyectos que ya estaban en una entrevista pueden continuarla. Volver al inicio abre la guía de nueve pasos.

En Personajes se pueden añadir hasta seis fichas o continuar sin agregarlas. Al confirmar el plan se preservan los personajes existentes con nombres coincidentes. El proyecto admite 24 en total. [Producción](../../prototypes/estudio/public/produccion.js) reparte la duración por clips y las palabras del guion entre ellos. Asigna personajes por coincidencia de nombre en el texto de cada clip. Hay que revisar homónimos, nombres divididos y referencias implícitas. Los proyectos previos que solo tienen tema se pueden abrir.

## Paso 7 · Guion

«Tengo un guion» acepta hasta 60 000 caracteres. «Ayúdame a construir mi guion» recoge la intención por separado y utiliza el Director IA con consentimiento. El [taller](../../prototypes/estudio/public/portada.js) mantiene partes de hasta cinco minutos con un máximo de 6000 caracteres por parte y 60 000 en conjunto. Cada parte y cada ajuste requiere una consulta. El navegador comprueba si quedan suficientes consultas para completar las partes. Nunca genera automáticamente la siguiente.

El [servidor](../../prototypes/estudio/director.mjs) incorpora las decisiones anteriores, la intención, la parte que se corrige y hasta 500 caracteres de cada parte vecina. Las notas de puesta en escena se muestran aparte del texto para narrar. La duración de lectura es orientativa. Se puede editar, pedir cambios o recuperar la versión previa de la parte seleccionada. El usuario debe aprobar el guion completo antes de pasar a Personajes. La redacción activa se conserva en memoria hasta la revisión del plan. El registro local del Director guarda los pedidos y respuestas dentro del límite del proyecto.

## Galería y avances durante la guía

El catálogo en [plantillas](../../prototypes/estudio/public/plantillas.js) decide las tarjetas visibles para cada formato. En vertical aparecen Shorts y Reels, Marketing y ventas y Estilo libre. La galería omite insignias de recomendación. Estilo libre admite una descripción de hasta 900 caracteres que llega al plan, las referencias y las indicaciones de cada clip. Los proyectos previos con otras combinaciones siguen siendo válidos.

La guía conserva las respuestas en memoria durante la navegación por el proyecto. El punto violeta señala que hay información que consultar. El formato aparece en Editor, el estilo aporta música, la duración confirmada genera la distribución de escenas y el guion se reparte con la misma función que usa la producción. Las fichas se muestran en Personajes. La edición del texto del borrador se refleja en el chat en los pasos 7 y 8. Revisar el plan guarda la ficha localmente. Confirmarlo incorpora los cambios al proyecto. El Editor distingue tiempos previstos y montaje con medios.

## Edición desde las herramientas

Escenas, Guion, Personajes, Audio y Editor comparten el grupo de navegación Agente. Mantienen sus direcciones y métodos manuales. [Asistencia](../../prototypes/estudio/public/asistencia.js) fija el destino antes de solicitar la propuesta. Se valida otra vez la selección y la revisión antes de escribir. Los cambios usan el guardado del estudio o el intérprete de montaje.

- Escenas ofrece tema visual y, cuando hay tomas, movimiento de cámara. El alcance inicial es un clip. Una escena completa aplica el mismo valor a todos los clips de ese grupo. Modifica la dirección de producción sin regenerar medios.
- Guion reemplaza la selección de una narración o la narración del clip activo. El guardado conserva la normalización habitual de frases.
- Personajes actualiza rasgos, vestuario o voz de la ficha guardada elegida.
- Audio ajusta ritmo de lectura, música o subtítulos del proyecto.
- Editor ofrece transiciones, fundido y ajustes de volumen predefinidos dentro del tramo. Conserva las instrucciones locales avanzadas del Editor.

[Director](../../prototypes/estudio/director.mjs) usa el límite compartido del proyecto. Cada propuesta requiere permiso y se envían el pedido, el campo, la selección textual y las opciones aplicables. La edición excluye los turnos anteriores y los archivos multimedia. El registro local conserva pedido y respuesta. El modelo solo sugiere un valor. La persona puede ajustarlo o cerrar sin aplicar.

## Verificación

Usar [guía](../../tests/agente-web.mjs), [director simulado](../../tests/director.mjs), [secciones](../../tests/secciones-web.mjs), [Editor](../../tests/editor-web.mjs) y [pruebas del agente](../../tests/agente.mjs). Las pruebas usan proyectos aislados sin consultas a servicios de pago.
