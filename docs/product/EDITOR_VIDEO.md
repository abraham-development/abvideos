# Editor de video de ABVideos

El usuario podrá seleccionar un tramo del video y editarlo a mano o escribir qué quiere cambiar. El agente de ABVideos, Codex o Claude Code también podrán editar el montaje por su cuenta.

**Desarrollo por fases.** La primera entrega cubrirá la edición profesional y la exportación con material existente. Después se incorporarán el análisis con IA bajo demanda y la generación de variantes visuales. El plan propone probar la primera entrega localmente, sin activar servicios de pago.

## Alcance

- Sustituir Historial en el menú por una sección independiente llamada Editor.
- Usar la imagen compartida como referencia para la vista previa, la línea de tiempo con miniaturas, la selección de un intervalo y el campo de instrucciones.
- Combinar en un editor híbrido profesional el montaje multipista, cortes, transiciones, efectos, mezcla de audio y subtítulos con la modificación o regeneración de fragmentos mediante IA.
- Permitir el control manual y las instrucciones en lenguaje natural sobre una selección.
- Exponer las acciones de edición para los agentes mediante MCP y preparar su uso posterior desde la CLI.

## Un ejemplo de edición

El usuario marca del segundo 10 al 20. Hay un corte en el segundo 14. Escribe «Haz que llueva en los dos planos, suaviza el cambio entre ellos y conserva la voz». Como propuesta, el Editor mostraría una vista previa de los cuatro segundos finales del primer plano y los seis iniciales del segundo con la transición. La voz, la música y los subtítulos conservarían sus tiempos. Se requiere distinguir los cambios de montaje del material que necesita generación.

El [montaje actual](../../prototypes/faro/montaje.mjs) concatena clips. El [registro de medios](../../prototypes/estudio/medios.mjs) conserva la posición y la duración de cada clip en fotogramas. Permite ubicar los fragmentos del ejemplo cuando ya hay un montaje.

## Quién interpreta las instrucciones

**Agente integrado.** ABVideos interpretará las instrucciones escritas en el Editor aunque Codex y Claude Code estén cerrados. El usuario podrá seleccionar un tramo, describir el cambio y revisar el resultado en ese mismo proyecto.

**Agentes externos.** Codex y Claude Code podrán realizar las mismas ediciones desde sus propias conversaciones mediante MCP. Podrán indicar un intervalo por su cuenta sin esperar a que el usuario lo seleccione en pantalla.

Hoy el [agente interno](../../prototypes/estudio/agente.mjs) está simulado y el [servidor MCP](../../prototypes/mcp/servidor.mjs) responde a herramientas que invoca un cliente. Para admitir ambos flujos se propone que el editor manual, el agente integrado y MCP compartan las operaciones de edición de la API de ABVideos.

**Traspaso propuesto.** Si Codex retoma una regeneración que solicitó el agente integrado, debe consultar la misma orden y reutilizar su reserva. La orden identifica la revisión, las pistas, los clips y los fotogramas seleccionados. Si el montaje cambió mientras se procesaba, el resultado se conserva como alternativa para revisar. Las [solicitudes MCP](../../prototypes/estudio/operaciones.mjs) ya reconocen reintentos con el mismo identificador. Falta extender esa protección a la edición compartida.

## Duración y sincronización

**Sincronización inteligente.** Un cambio visual o una transición respeta la duración del intervalo seleccionado y conserva la narración, la música y los subtítulos en sus posiciones. Si el usuario pide expresamente acortar o ampliar una escena, el Editor ajusta automáticamente las pistas relacionadas. La regla se aplica tanto a la edición manual como a los agentes.

En el ejemplo de la lluvia, el tramo sigue durando diez segundos y el contenido posterior comienza en el segundo 20. El [montaje actual](../../prototypes/faro/montaje.mjs) calcula los tiempos de los subtítulos a partir de la posición de cada clip. Para verificar el cambio, comparar la vista previa con el MP4 y el archivo SRT.

**Caso límite propuesto.** Si un fundido necesita imágenes que no existen a ambos lados del corte, ofrecer una transición compatible antes de alterar la duración o generar material adicional. Si un recorte interrumpe una frase, señalar el conflicto antes de cortar la voz.

## Revisión de cambios

El [motor local](../../prototypes/motor/motor.mjs) guarda revisiones y comprueba créditos consumidos y reservados. Se propone separar la autorización de gasto de la elección creativa. Generar una variante puede consumir créditos del presupuesto autorizado incluso si el usuario conserva el original. Volver a una versión anterior debería reutilizar su material guardado.

**Edición dirigida por el usuario.** Cuando el usuario pide un cambio puntual, podrá comparar el original con la variante antes de aplicarla. También podrá descartarla o pedir otra generación, sujeta al presupuesto.

**Montaje delegado.** Cuando el usuario delega la producción completa, el agente podrá aplicar cambios automáticamente dentro del encargo y del presupuesto autorizado. El usuario podrá intervenir o pausar la producción. La autonomía depende del encargo, tanto para el agente integrado como para Codex o Claude Code.

**Presentación propuesta de los créditos.** Junto a la instrucción se mostrará la estimación antes de generar. Durante el trabajo se distinguirán los créditos reservados, los consumidos y los disponibles del proyecto. El usuario verá los créditos de ABVideos y el avance de la tarea. Los datos del proveedor quedarán en la administración. Si la reserva excede el saldo o el tope autorizado, se detendrá la operación antes de enviarla.

## Vista de la línea de tiempo

El Editor se abrirá en **vista compacta** con la vista previa grande, una tira de miniaturas y el campo de instrucciones. «Mostrar pistas» desplegará las pistas debajo del video. «Ocultar pistas» devolverá el espacio a la vista previa.

La [maqueta de las dos vistas](editor-vistas.html) muestra un intervalo fijo de 00:10 a 00:20 y pistas de voz, música y subtítulos como ejemplo. Se propone conservar la selección, la posición del reproductor y el texto al cambiar de vista.

## Versiones y exportaciones

Hoy [Historial](../../prototypes/estudio/public/secciones.js) permite consultar versiones, revisar el estado de las exportaciones y descargar MP4 y subtítulos SRT. La [restauración actual](../../prototypes/estudio/public/app.js) recupera las escenas y el contexto completos en una nueva revisión. Se propone trasladar estas funciones a «Versiones y exportaciones» dentro del Editor y redirigir los enlaces anteriores.

**Recuperación inteligente por fragmentos.** El usuario y los agentes podrán recuperar escenas, intervalos, pistas individuales o versiones completas. Recuperar solo la imagen de 00:10 a 00:20 debe conservar la mezcla de música posterior, la voz, los subtítulos y el video fuera de ese intervalo.

Se propone guardar la relación entre cada tramo y su material original, reutilizar los archivos guardados y crear una nueva revisión al restaurar. Si un corte o cambio de duración impide identificar el tramo con certeza, mostrar el conflicto antes de aplicar la restauración. La prueba debe incluir un tramo que cruce un corte y comprobar que se puede deshacer la recuperación.

## Material de origen

El [estudio actual](../../prototypes/estudio/public/app.js) permite ensayar con los recursos guardados de «El faro de arena». En la [API del estudio](../../prototypes/estudio/servidor.mjs) no se encontró una función general para importar archivos del usuario.

**Edición de videos externos.** Se podrá iniciar un proyecto directamente desde un video, por ejemplo un MP4 de 30 minutos, sin guion ni escenas previas. También se podrán incorporar clips, imágenes, música y narraciones a proyectos existentes. El usuario y los agentes podrán combinar esos recursos con material generado en ABVideos. Los formatos admitidos deberán especificarse y probarse.

**Audio de origen.** El [montaje actual](../../prototypes/faro/montaje.mjs) mezcla narración y música en una sola pista de audio al exportar el MP4. Al importar, se propone conservar las pistas que realmente contiene el archivo. Si el audio está mezclado, aislar voz y música requiere un procesamiento adicional y puede dejar sonidos residuales. Conservar el original para comparar y recuperar.

**Análisis inteligente bajo demanda.** Importar un archivo permite empezar a editar sin lanzar un análisis completo de IA. La instrucción determina qué pistas e intervalos analizar. Para «baja la música mientras habla la narradora entre 00:10 y 00:20», usar las pistas disponibles y procesar solo el tramo necesario si hay que aislar la voz. Para «encuentra todas las pausas de la entrevista», analizar el audio completo.

Se reutilizarán los resultados compatibles dentro del proyecto, respetando los permisos y el presupuesto. Para comprobarlo, importar un video sin iniciar análisis de IA, solicitar dos veces el mismo análisis de un intervalo y verificar que el segundo pedido aprovecha el primero sin duplicar consumos. Al reemplazar el archivo, comprobar que el análisis anterior no se aplica al nuevo material.

## Primera entrega y prueba de aceptación

La [API de producción](../../prototypes/estudio/operaciones.mjs) ya consulta revisiones, trabajos y presupuestos simulados. Hoy guarda escenas y contexto. Se propone guardar también el montaje por pistas en cada revisión. La interfaz, el agente interno y MCP usarían la misma operación de edición. La CLI podrá incorporarse después.

Para probar el recorrido completo, importar un MP4, dividirlo en dos planos, seleccionar de 00:10 a 00:20 y pedir «suaviza el corte del segundo 14 y conserva la voz».

1. El Editor o el cliente MCP envía a la API el proyecto, la revisión, la pista de video, el intervalo, el corte elegido y la transición. El agente integrado traduce las instrucciones admitidas a esa operación.
2. La API valida la revisión, identifica los dos clips afectados y prepara una vista previa. El [montaje actual](../../prototypes/faro/montaje.mjs) concatena video sin procesar la imagen. Para el fundido se necesita componer los fotogramas de la transición.
3. Comprobar en la vista previa y en el MP4 que la voz sigue sincronizada, que se conserva la duración y que puede recuperarse el tramo original.

La primera entrega incluirá importar, dividir, recortar, mover, ajustar volumen, editar subtítulos, aplicar fundidos a negro y disoluciones entre planos, deshacer y exportar. En el ejemplo de la lluvia, esta entrega permitirá suavizar el corte. Cambiar el clima de la imagen requiere la fase generativa.

## Plan de implementación propuesto

Las fases 1 a 4 forman la primera entrega local. Cada una debe dejar un resultado comprobable antes de pasar a la siguiente.

### 1. Motor de edición y medios

Guardar en cada revisión las pistas y sus clips con identificadores estables, origen, entrada, salida, posición y duración. Mantener intactos los originales. Registrar por separado las transiciones y los vínculos entre imagen, audio y subtítulos. Usar una base de tiempo común y definir el final de un intervalo como exclusivo para evitar duplicar fotogramas.

Iniciar el montaje desde escenas con medios existentes o desde archivos importados. Validar el contenido, aislar los recursos por proyecto y comunicar formatos incompatibles. Probar primero MP4 con video H.264 y audio AAC, imágenes PNG y JPEG, audio WAV y MP3 y subtítulos SRT. Los agentes usarán identificadores de recursos autorizados.

**Prueba.** Abrir un proyecto anterior y otro sin guion. Dividir, mover y recortar un clip. Guardar y reabrir. Comprobar posiciones, vínculos, originales intactos y rechazo de recursos de otro proyecto.

**Estado: hecha el 19/12/2026.** Decisiones, API y límites en la [ADR 018](../decisions/018-montaje-recursos.md). Prueba en `tests/editor.mjs`. Dos precisiones respecto de este plan: una operación que superpondría clips se rechaza en lugar de desplazar los demás, y los subtítulos no se parten al dividir.

### 2. Vista previa y exportación

Usar la misma descripción del montaje para la vista previa por intervalos y el procesamiento con FFmpeg. Incluir transiciones, mezcla, volumen y subtítulos. Para videos largos, preparar miniaturas por tramos y reutilizar las vistas previas que no cambiaron.

**Prueba.** Ejecutar el ejemplo del segundo 14 con material suficiente para la disolución y repetirlo sin fotogramas adicionales. Verificar los puntos de corte, la duración total, el audio y los tiempos del SRT. Comparar fotogramas antes, durante y después de la transición. Medir la respuesta al navegar y exportar un video de una hora.

**Estado: hecha el 19/12/2026.** Decisiones, API, mediciones y límites en la [ADR 019](../decisions/019-salida-montaje.md). Pruebas en `tests/editor-salida.mjs` y medición en `tests/editor-hora.mjs`. Sin material sobrante, la disolución repite el último o el primer cuadro disponible y avisa antes de componer, sin alterar la duración.

### 3. Editor y recuperación

Reemplazar Historial por Editor en la navegación. Integrar «Versiones y exportaciones» en la cabecera del Editor. Permitir seleccionar el intervalo arrastrando sus extremos o ingresando tiempos con el teclado. Conservar el texto y la selección al desplegar pistas. Añadir deshacer, rehacer y restauración parcial.

**Prueba.** Entrar desde el antiguo enlace de Historial, consultar versiones anteriores y descargar una exportación. Restaurar solo la imagen entre los segundos 10 y 20 después de editar la música. Verificar que se conserva la mezcla, incluso al recargar. Probar teclado, foco visible y pantalla estrecha.

**Estado: hecha el 19/12/2026.** Decisiones y límites en la [ADR 020](../decisions/020-vista-editor.md). Prueba en `tests/editor-web.mjs`. El campo de instrucciones ya se muestra y conserva su texto. Su interpretación queda para la fase 4.

### 4. Instrucciones y control por MCP

Ofrecer una primera interpretación local de instrucciones de montaje compatibles en español. Si el pedido es ambiguo, solicitar el dato faltante. Si requiere generación, explicar qué parte queda pendiente antes de aplicar cambios parciales. Exponer por MCP la consulta del montaje, selección, edición, vista previa, recuperación y exportación mediante la misma API. Mostrar los cambios en vivo y permitir que la persona pause e intervenga.

**Prueba.** Repetir la transición manualmente, desde el campo de instrucciones y con un cliente MCP sin selección previa. Comparar los tres resultados desde la misma revisión inicial. Probar solicitudes repetidas, edición simultánea, pausa y reconexión. Ejecutar las pruebas de motor, estudio, secciones, agente, producción en vivo, [Codex](../../tests/codex.mjs), [MCP](../../tests/mcp.mjs) y [MCP de ABVideos](../../tests/abvideos-mcp.mjs). Registrar por separado cualquier cliente real pendiente de aprobación.

**Estado: hecha el 19/12/2026.** Con esta fase queda completa la primera entrega local. Decisiones, herramientas MCP y límites en la [ADR 021](../decisions/021-instrucciones-mcp-editor.md). Pruebas en `tests/editor-instrucciones.mjs` y `tests/editor-agentes.mjs`. `tests/codex.mjs` no se pudo ejecutar porque `codex.exe` no está en el PATH. El traspaso con Codex y Claude Code reales sigue pendiente de una sesión autorizada.

### 5. Análisis y edición generativa

**Avance local del 19/12/2026.** La [ADR 022](../decisions/022-analisis-editor.md) describe lo disponible en tramos de hasta 60 s, los efectos simulados y la prueba de transcripción local. Siguen pendientes la generación externa y el análisis semántico.

Incorporar detección de escenas, transcripción, análisis visual y separación de audio según el pedido. Añadir generación por intervalos, comparación con el original, aplicación según el encargo y recuperación. Activar servicios externos, enviar contenido o gastar créditos reales requiere autorización independiente.

**Prueba.** Ensayar primero con respuestas simuladas. Solicitar lluvia entre 00:10 y 00:20, comprobar una única reserva ante reintentos y verificar que se conserva el contenido fuera del intervalo. Probar descarte, presupuesto insuficiente, pausa y llegada tardía de una variante tras otra edición. La calidad generativa requiere una prueba real autorizada.

### 6. CLI

Ofrecer los mismos comandos a través de una CLI que consuma la API de ABVideos. Verificar que un montaje iniciado desde MCP se pueda consultar, continuar y exportar desde la terminal con los mismos permisos y límites.
