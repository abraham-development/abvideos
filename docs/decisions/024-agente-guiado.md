# 024 · Inicio guiado del Agente

19 de diciembre de 2026. Se conserva la caja del chat, la entrevista clásica y la confirmación previa a reemplazar clips. La guía usa el mismo contrato de inicio y las fases existentes. La selección de estilo y formato ocurre localmente. Al revisar la ficha se conserva el borrador en el proyecto, con control de revisión. El proyecto cambia de estructura solo al confirmar.

«Continuar en el chat» pliega la tarjeta sin enviar datos ni exigir una idea. El chat muestra el estilo y un acceso a los ajustes con minutos y formato. La flecha o Enter envían la historia para preparar la ficha. Antes de ese envío los ajustes se mantienen en la vista actual.

Los seis intervalos proponen 3, 8, 15, 25, 35 y 45 minutos. Se puede escribir de 1 a 60 minutos enteros. El modo bíblico mantiene narrador y seis clips por minuto. En el modo clásico la entrevista parte del límite superior del intervalo y permite revisar la duración. Las sugerencias pertenecen a cada estilo. Dos tarjetas reproducen videos locales y las otras cuatro muestran ilustraciones animadas bajo demanda.

La idea alimenta la ficha como sinopsis. El guion pegado se reparte por palabras entre los clips y se puede corregir después. La estimación de narración continua usa 150 palabras por minuto, sin sumar diálogos. La biblia recibe el estilo, la paleta, la voz y las exclusiones. Las variantes de vestuario son notas por personaje. La selección de referencias y el desarrollo narrativo siguen siendo manuales. Los parámetros de dirección se incorporan como texto, sin traducción automática.

La resolución es un objetivo de planificación. El modelo indica una posición en la tabla simulada ordenada por costo, sin reservar ni ejecutar generaciones. La interfaz muestra créditos y mantiene privados proveedores y costos internos. Las recomendaciones de voz y música no sustituyen el motor local. El Editor conserva el flujo de importación del montaje existente.

Pruebas en [motor](../../tests/agente.mjs), [Agente en Chrome](../../tests/agente-web.mjs) y [secciones](../../tests/secciones-web.mjs).

**Vista de conversación (19/12/2026).** El inicio del Agente se ve como un hilo: la portada es una columna con desplazamiento, el campo queda fijo abajo, el Director IA y las tarjetas de estilo son mensajes del agente, y la pregunta del usuario aparece como burbuja. Los ajustes y la lógica no cambian. En móvil el hilo respeta la barra inferior de navegación.

**Entrevista con opciones de clic (19/12/2026).** Cada pregunta de la entrevista es una burbuja del agente seguida de opciones pulsables (.chip): la sugerida se marca y «Otra opción» abre un campo de texto. Si la pregunta es libre o numérica, aparece un campo con «Enviar» (y «Omitir» en lo opcional). Las respuestas se convierten en burbujas que se pueden tocar para volver a responder desde ese punto. Al completar la ronda aparece «Listo.» con «Continuar». Los estilos de concepto también son chips. La lógica de datos no cambia: el envío sigue usando vanzar({tipo:'respuestas'}). Pruebas en [Agente en Chrome](../../tests/agente-web.mjs), con capturas de la entrevista en escritorio y en móvil.

**Guía de pasos (19/12/2026).** Para que la persona sepa siempre dónde va, la portada muestra «Paso X de 5» con lo que sigue, y la conversación del agente muestra «Paso X de N · fase» justo antes de las opciones. La guía solo orienta: no cambia la lógica ni el orden de las fases. Pruebas en [Agente en Chrome](../../tests/agente-web.mjs).
