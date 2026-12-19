# Plantillas en la portada del agente

Plan aprobado e implementado el 18/12/2026. Ver [ADR 015](../decisions/015-portada-plantillas.md). El objetivo es que quien inicia un video descubra las dos plantillas y vea qué contexto usará el agente al recibir la idea.

## Diseño solicitado

Mostrar las tarjetas **Cinematográfica general** e **Historias bíblicas narradas** debajo del compositor de mensajes. La caja de texto sigue siendo el lugar donde se escribe la idea o se pega el guion.

**Selección de plantilla.** Al pulsar «Usar plantilla» aparece una etiqueta dentro del compositor, por ejemplo `[Historias bíblicas ×]`. Se puede quitar con × o reemplazar al elegir otra tarjeta. Se conservan el borrador, la duración y el agente. Solo al pulsar «Enviar» se pasa la plantilla como contexto y comienza la entrevista. El servidor ya recibe la plantilla por separado del texto en [agente.mjs](../../prototypes/estudio/agente.mjs).

**Selección automática.** Al enviar una idea o un guion sin etiqueta, el agente analiza el texto y elige el enfoque adecuado entre las plantillas disponibles. Quitar la etiqueta con × devuelve al modo automático. Una elección manual tiene prioridad. Por ejemplo, «Moisés cruza el mar Rojo» corresponde a Historias bíblicas narradas y «Una astronauta descubre una ciudad en Marte» a Cinematográfica general.

**Ideas ambiguas.** Si el usuario envía una idea sin etiqueta y hay varias interpretaciones posibles, el agente conserva el texto y hace una pregunta breve antes de elegir. Por ejemplo, ante «Una historia sobre el bien y el mal» puede preguntar «¿Quieres narrar un relato bíblico o crear una historia original?». Espera la respuesta y continúa la entrevista con la plantilla correspondiente sin pedir que se repita la idea.

Cada tarjeta debe mostrar un fragmento de un video de muestra propio de esa plantilla. Quien está eligiendo podrá comparar el estilo, el movimiento y el ritmo antes de escribir o enviar su idea.

**Reproducción manual.** La muestra solo comienza al activar el botón ▶ Reproducir con el mouse, el teclado o la pantalla táctil. Permanece en pausa al abrir la página, pasar el cursor o enfocar la tarjeta. Reproducir la muestra conserva el borrador y la plantilla activa.

## Implementación local

El agente usa reglas locales y permite corregir la plantilla al regresar a la portada durante la sesión. Sin texto ni etiqueta se ofrecen sugerencias. El texto de ambas plantillas admite 2800 caracteres. Solo el título se abrevia a 90.

Las muestras de El faro de arena (5 s) y La estrella de Belén (6 s) arrancan en silencio al pulsar ▶. Se puede activar el sonido, pausar y ampliar. No consumen créditos. Queda pendiente la revisión de derechos comerciales.

## Comprobaciones

Probar la selección por teclado y en móvil, cambiar de plantilla con un guion largo y verificar que el agente reciba el contexto elegido una sola vez. Comprobar que ver una muestra no seleccione la plantilla, inicie una entrevista ni altere el borrador.

Probar una idea bíblica, una general y una ambigua sin etiqueta. En el caso ambiguo, comprobar que el agente espere la respuesta y conserve el texto con cualquiera de las dos opciones. Verificar que elegir manualmente otra plantilla anule la selección automática y que quitar la etiqueta la reactive.
