# ABVideos · Traspaso de desarrollo

**19/12/2026 · Editor, fase 4 (instrucciones y MCP), sobre `708ccb1`. Primera entrega local del Editor completa.** El usuario pidió continuar. Decisiones, herramientas y límites en la [ADR 021](docs/decisions/021-instrucciones-mcp-editor.md).

- `public/instrucciones.js`: intérprete local sin IA.
  - **Reconoce:** suavizar o disolver un corte, fundido a negro, cortar, quitar un tramo, volumen por pista y tramo, subtítulos, mover y recuperar versiones. Acepta tiempos en formato reloj, en segundos, con rangos y con la selección.
  - **Pregunta** cuando falta un dato.
  - **Deja pendiente** lo que requiere generar o analizar (fase 5) y solo lo aplica en parcial con permiso.
- `public/montaje.js`: `aplicarPasos` resuelve pasos por posición contra el montaje que va quedando, y los guarda todos en una sola versión. Operaciones nuevas `vaciar` y `volumenTramo`.
- `editor.mjs`: operación `instruir-montaje`. Editor: botón **Aplicar instrucción** (y Ctrl+Intro), respuesta con lo aplicado, la pregunta, lo pendiente y las notas, y **Aplicar solo lo posible**.
- MCP: siete herramientas nuevas sobre la misma API: `consultar_montaje`, `estado_montaje`, `instruir_montaje`, `editar_montaje`, `restaurar_montaje`, `previsualizar_montaje` y `exportar_montaje`. Respetan el proyecto compartido, la solicitud única, la revisión esperada y la pausa. Los enlaces de vista previa y exportación vuelven completos. La [ADR 017](docs/decisions/017-mcp-produccion.md) suma la fila del Editor.
- Pruebas:
  - `tests/editor-instrucciones.mjs` (4) cubre el intérprete y los pasos.
  - `tests/editor-agentes.mjs` es la aceptación: la misma disolución a mano, por instrucción y por MCP sin selección produce montajes iguales. También verifica la solicitud repetida, el cambio en vivo en el estudio, la instrucción mixta explicada y luego aplicada en parcial, la pregunta, la pausa con intervención manual, el conflicto, la edición simultánea, la reconexión y la vista previa con enlace.
  - `npm.cmd run test:editor` ejecuta las 16 unitarias y los dos recorridos del Editor.
  - Pasaron 66 pruebas unitarias, `tests/mcp.mjs` y los recorridos de MCP de ABVideos, secciones, agente, cuenta, panel, producción en vivo, Editor, agentes y estudio con ensayo.
  - Omitida `tests/codex.mjs`, porque `codex.exe` no está en el PATH de esta terminal.
- **Corregido durante la sesión:**
  - En «entre 00:10» las «00» se leían como segundos.
  - «Del segundo 14» se perdía y «de 2 a 4» solo tomaba el 4.
  - «Mientras habla la narradora» elegía también la pista de voz.
  - «Mover» priorizaba la música sobre la imagen.
  - «Fundido al final» apuntaba al final de la música.
- **Pendiente con autorización:** traspaso real con Codex y Claude Code (Claude Code pidió aprobar el servidor del proyecto), fase 5 (análisis y generación con servicios externos) y fase 6 (CLI). Sin generación, gastos ni envíos.
- **Servidor:** el estudio quedó activo en 4173 con el código de esta entrega (PID 9056 al cierre). `/api/inicio` abrió El faro de arena y `/editor-video.js` respondió 200. `instrucciones.js` no se sirve al navegador a propósito: el intérprete corre en el servidor.

**Siguiente acción verificable:** probar el Editor con material propio en [el estudio](http://127.0.0.1:4173/#editor) y decidir si se autoriza la fase 5, la fase 6 o la prueba real con Codex y Claude Code.

**19/12/2026 · Editor, fase 3 (vista y recuperación), sobre `adac817`.** El usuario aprobó continuar. Decisiones y límites en la [ADR 020](docs/decisions/020-vista-editor.md).

- **Menú:** Editor reemplaza a Historial. Historial pasa a llamarse **Versiones y exportaciones** y se abre desde la cabecera del Editor. `#historial` sigue funcionando y marca Editor. Esa página suma los montajes exportados y **Restaurar solo el montaje**.
- `public/editor-video.js` y `editor-video.css`:
  - vista compacta con imagen grande, tira de miniaturas y selección con asas (arrastre, flechas de 1 s, Mayús + flecha de un cuadro, campos `mm:ss:cc`);
  - pistas desplegables con bloques por clip y herramientas: dividir, mover, ajustar, eliminar, volumen, disolución, fundido, subtítulos y desvincular;
  - importación múltiple, vista previa de la selección, exportación con avance, deshacer y rehacer (Ctrl+Z, Ctrl+Y), restauración por tramo y campo de instrucciones que conserva el texto.
- `public/montaje.js`: operación `restaurar` (montaje completo, o un tramo de algunas pistas sin tocar el resto). `editor.mjs` la valida contra versiones del mismo proyecto.
- `app.js`, `secciones.js` e `index.html`: menú, sección `editor`, opción **Editar mis videos** en Nuevo proyecto y atajos. Se actualizaron los textos de ayuda, del agente y de Mi cuenta que nombraban Historial.
- Pruebas:
  - `tests/editor-web.mjs` hace el recorrido de aceptación: enlace antiguo, importación, edición, música al 40 %, restauración solo de la imagen de 00:10 a 00:20 con la mezcla intacta tras recargar, deshacer y rehacer, vista previa, exportación, descarga, versiones y anchos de 1366, 390 y 320 px.
  - `tests/editor.mjs` suma la prueba de `restaurar`.
  - Se adaptaron `secciones-web`, `agente-web` y `estudio` al nuevo menú.
  - Pasaron 62 pruebas unitarias y los recorridos de MCP de ABVideos, secciones, agente, cuenta, panel, producción en vivo, Editor y estudio con ensayo. Omitidas `tests/codex.mjs` y `tests/mcp.mjs`, porque no cambió MCP.
- **Corregido durante la sesión:**
  - Escribir un inicio posterior al fin se rechazaba: ahora el otro extremo se desplaza.
  - La sombra de la selección oscurecía toda la página.
  - El enlace de descarga del montaje no tenía nombre de archivo.
- Sin generación, gastos ni servicios externos. Sigue activo en 4173 el proceso Node 12144 con código anterior a las fases 1 a 3: reiniciarlo para ver el Editor.

**Siguiente acción verificable: fase 4 del Editor (instrucciones y control por MCP).** Requiere aprobación. Hay que interpretar en español instrucciones de montaje compatibles sobre la selección, preguntar si son ambiguas y explicar qué parte requiere generación. También hay que exponer por MCP la consulta del montaje, la selección, la edición, la vista previa, la recuperación y la exportación con la misma API, y mostrar los cambios en vivo. Prueba: la misma transición por la vista, por instrucción y por un cliente MCP sin selección previa, con resultados iguales desde la misma versión.

**19/12/2026 · Editor, fase 2 (vista previa y exportación), sobre `9113167`.** El usuario aprobó continuar. Decisiones, API, mediciones y límites en la [ADR 019](docs/decisions/019-salida-montaje.md).

- `public/montaje.js`: `planificarSalida` convierte el montaje en piezas de video, audio y subtítulos para cualquier intervalo. Las capas de video se superponen. La disolución se centra en el corte y, si no hay material, repite cuadros y avisa sin cambiar la duración. Hay fundidos a negro y huecos negros. `miniaturasEn` ubica cada miniatura en el montaje.
- `render-montaje.mjs`: proceso aparte que compone cada pieza con FFmpeg y la guarda por su huella. Decodifica el audio una vez, lo mezcla por bloques con los volúmenes y lo une a la imagen sin archivos intermedios enormes. Quema subtítulos si el proyecto los tiene activos y siempre escribe el SRT.
- `editor.mjs` y servidor: operaciones `plan-montaje`, `exportar-montaje`, `previa-montaje` (hasta 60 s), `estado-montaje`, `cancelar-montaje` y `miniaturas-montaje`. Turnos separados para exportaciones y vistas previas, y un pedido repetido devuelve el mismo trabajo. Un corte del servidor reanuda los trabajos. Rutas `/montajes/<trabajo>.mp4|srt` y `/miniaturas/<proyecto>/<recurso>/<n>.jpg`, aisladas por organización y proyecto.
- Pruebas: `tests/editor-salida.mjs` (5) cubre el corte del segundo 14 con y sin material. Rojo puro en el cuadro 405, mezcla 127/0/128 en el 420 y azul en el 435. Tono hasta el segundo 14 y silencio después. También el SRT exacto, la reutilización de piezas, el volumen −6 dB, la coincidencia entre vista previa y exportación, la cancelación, las miniaturas y la reexportación de un proyecto narrado. `npm.cmd run test:editor` ejecuta las 11 del Editor. Pasaron las 50 unitarias restantes, MCP de ABVideos y los recorridos de secciones, agente, cuenta, panel, producción en vivo y estudio con ensayo. Omitidas `tests/codex.mjs` y `tests/mcp.mjs`, porque no cambió MCP.
- Medición de una hora (`node tests/editor-hora.mjs`): importar en 2,8 s, editar en unos 15 ms, la última miniatura en 12,8 s, una vista previa de 10 s en 4,1 s, la exportación completa en 600 s y la reexportación tras cambiar un volumen en 84 s, con 23 de 23 piezas reutilizadas.
- **Espacio en disco:** la medición dejó unos 5,7 GB en `.tools/` (caché de piezas y audio, dos MP4 de una hora y el original sintético). Quedan 645 GB libres. No hay purga automática. Borrarlos requiere autorización del usuario.
- Sin vista del Editor, generación, gastos ni servicios externos. Sigue activo en 4173 el proceso Node 12144 con código anterior a las fases 1 y 2.

**Siguiente acción verificable: fase 3 del Editor (vista y recuperación).** Requiere aprobación. Hay que reemplazar Historial por Editor con vista previa, tira de miniaturas, selección de intervalo por arrastre o teclado, pistas desplegables, «Versiones y exportaciones», deshacer y rehacer, y restauración parcial. Prueba: restaurar solo la imagen de 00:10 a 00:20 tras editar la música y comprobar que la mezcla se conserva al recargar.

**19/12/2026 · Editor, fase 1 (motor de edición y medios), sobre `a5a41ed`.** El usuario aprobó empezar la primera entrega del [Editor](docs/product/EDITOR_VIDEO.md) por la fase 1 y confirmar antes el trabajo pendiente de Codex (MCP, muestras y plan del Editor) como `a5a41ed`. Decisiones, API y límites en la [ADR 018](docs/decisions/018-montaje-recursos.md).

- `public/montaje.js`: modelo de pistas en cuadros de 30 cps con intervalos `[inicio, fin)` y operaciones compartidas (`agregar`, `dividir`, `mover`, `recortar`, `eliminar`, `volumen`, `vincular`, `desvincular`, `subtitulo`, `transicion`, `quitarTransicion`). `modelo.mjs` valida `contexto.montaje` y crea proyectos `tipo: 'video'`.
- `editor.mjs`: importación por flujo con huella, análisis con ffprobe y rechazos explicados. Guarda los originales inmutables en `.tools/faro/recursos/`, arma el montaje desde la última exportación (imagen, voz, música y subtítulos vinculados) y expone `editar-montaje`.
- Motor: tabla `recursos_proyecto`. Al guardar cualquier revisión, comprueba que los clips usen recursos del proyecto y dentro de su duración. `crear` comparte recursos al duplicar y la exportación de datos los lista.
- Servidor: `POST /api/importar` (binario, mismo control de origen, sin clientes MCP, máximo 2 GB), `recursos`, `editar-montaje` y `montaje-desde-render`. Sirve `/montaje.js` para la fase 3.
- Pruebas: `tests/editor.mjs` (`npm.cmd run test:editor`, 6 pruebas) con archivos generados por FFmpeg en `.tools/editor-pruebas/` y una exportación real de dos escenas. Pasaron 56 pruebas unitarias y los recorridos de MCP de ABVideos, secciones, agente, cuenta, panel, producción en vivo y estudio con ensayo. Omitidas `tests/codex.mjs` y `tests/mcp.mjs`, porque no cambió MCP.
- Durante el trabajo se corrigieron tres fallos. La tabla `recursos` ya existía como caché de proveedores, así que la nueva se renombró. ffprobe identifica las imágenes con extensión como `image2`. Y lanzar un error dentro del bucle de lectura cortaba la conexión, así que el exceso de tamaño ahora se informa al final.
- Sin vista del Editor, exportación del montaje, generación, gastos ni servicios externos. Sigue activo en 4173 el proceso Node 12144 que Codex dejó a pedido del usuario, con el código anterior a esta fase. Al reiniciarlo, la base real `.tools/motor/estudio/motor.sqlite` recibirá la tabla nueva sin alterar datos. Las pruebas usaron laboratorios temporales.

**Siguiente acción verificable: fase 2 del Editor (vista previa y exportación del montaje).** Requiere la aprobación del usuario. Hay que componer con FFmpeg, desde `contexto.montaje`, el video por pistas, las transiciones, la mezcla con volúmenes y los subtítulos. Prueba: exportar el ejemplo del corte del segundo 14 con disolución y sin material extra, y verificar cortes, duración, audio y SRT.

**19/12/2026 · Plan del Editor sobre 5f60a50, sin confirmar.** [Editor de video de ABVideos](docs/product/EDITOR_VIDEO.md). Se eligió avanzar por fases, primero con el motor profesional. Se propone una primera entrega local en cuatro fases para editar y exportar material existente desde la interfaz, instrucciones o MCP. El análisis bajo demanda, la regeneración visual y la CLI se incorporarán después. Próximo paso pendiente de aprobación del usuario: implementar la primera entrega local. Se verificaron enlaces y espacios en la documentación. La [maqueta](docs/product/editor-vistas.html) se probó en Chrome a 320 y 736 px, con teclado y conservación del texto. Prueba cerrada. El estudio desplegado no se modificó durante la planificación. Sin nuevas pruebas de aplicación, generaciones ni gastos.

**19/12/2026 · Despliegue local sobre 5f60a50 con cambios sin confirmar.** El estudio quedó activo en [127.0.0.1:4173](http://127.0.0.1:4173/) por pedido del usuario, proceso Node 12144. Respondieron el editor, la cuenta, la administración, la API de inicio y la consulta MCP de proyectos. La primera comprobación desde el entorno aislado agotó el tiempo y se repitió con éxito en el entorno del servidor. Sin nuevas generaciones, gastos ni cambios de permisos. Para retomar, comprobar que siga activo y evitar iniciar una segunda instancia. No se repitió la batería completa en este despliegue.

**19/12/2026 · MCP local de producción sobre 5f60a50, rama main.** [Guía de uso y decisiones](docs/decisions/017-mcp-produccion.md) y [cinco fases](docs/product/CONEXION_AGENTES_FASES.md). Hay 36 herramientas, acceso por proyecto, presupuesto acumulado de créditos simulados, pausa, revisiones, eventos y montaje local. Los permisos duran 30 días. La CLI sigue prevista para después. Sin nuevas dependencias.

Pasaron 50 pruebas unitarias, los recorridos de MCP, producción en vivo, secciones, agente, voz y estudio con ensayo. Codex detectó 36 herramientas. Dos clientes de prueba intercambiaron el proyecto en ambos sentidos y verificaron dos entregas, una horizontal narrada de 1,8 s y otra vertical sin voz de 2 s. Se validó el ensayo de 35,07 s con recursos guardados. La voz disponible es Helena de España. Las restricciones de inicio de procesos de Codex y Chrome se resolvieron al ejecutar las pruebas aisladas con autorización. Se corrigió la validación de texto y se ajustaron las esperas de guardado y de comparación en la prueba.

**Pendiente.** Claude Code identificó el servidor del proyecto y pidió aprobarlo. Tras la aprobación del usuario, comprobar un traspaso entre ambos clientes reales con un proyecto de prueba. El prototipo es local, con sesión web de confianza. Faltan autenticación multiusuario y autorización independiente antes de habilitar gastos. Sin generación externa, envíos de contenido ni publicación. Pruebas cerradas. No se dejó el estudio en ejecución. Cambios sin confirmar, incluidos los documentos de muestras y la corrección previa de ADR 012.

**18/12/2026 · Secciones del estudio.** [ADR 016](docs/decisions/016-secciones-estudio.md). Guion, Personajes, Audio e Historial tienen vista propia y enlaces por sección. Pasaron 48 pruebas unitarias y los recorridos de secciones y agente. El servidor del puerto 4173 se actualizó. Se conservan los documentos de preproducción anteriores sin confirmar. Sin llamadas a proveedores.

**18/12/2026 · Preproducción sobre 6c77612.** [Guía, prompts y costos para dos muestras](docs/product/muestras/00-Guia.md). Se eligió H3 Max como candidato y se corrigió la comparación documental de APIMart en ADR 012. Antes de presupuestar desde el panel, revisar la tarifa simulada de 0,0377 USD/s, que corresponde a 480p. Las muestras de diez segundos requieren generar y revisar primero las hojas. Sin autorizaciones nuevas para gasto, envíos o publicación. No se modificó la aplicación ni se cambiaron los videos actuales.

**18 de diciembre de 2026 · Rama main · Portada con tarjetas y selección automática sobre c9db00d**

Implementado el [plan de tarjetas](docs/product/PLANTILLAS_AGENTE.md) y documentado en la [ADR 015](docs/decisions/015-portada-plantillas.md). La plantilla manual prevalece y quitar la etiqueta activa las reglas locales. El agente pregunta si detecta una idea ambigua. La selección es heurística. La historia bíblica ya admite 2800 caracteres con un título abreviado. Las dos muestras están en .tools/estudio/muestras/ y se regeneran siguiendo la ADR.

Pasaron 48 pruebas unitarias, el recorrido del agente con --muestras y el del estudio con --ensayo. Verificados MP4 locales de 5 y 6 s con H.264 y AAC. No se hicieron llamadas a proveedores. Próximo paso sugerido: probar ideas propias y afinar las reglas si surgen falsos positivos.

## Antecedentes de la revisión de Cursor

Pasaron 47 pruebas locales con voz y los cuatro recorridos web de agente, cuenta, panel y estudio con ensayo de 35,07 s. Se validaron 448 combinaciones de minutos y duración de clip en estructuras generales, sin generar esos videos. El servidor existente en 4173 respondió en las tres vistas y se dejó intacto. No se consultaron proveedores.

Hallazgos pendientes de corrección. En `public/produccion.js` la ficha calcula un total parcial si faltan voz o imágenes (el fallo anterior con títulos bíblicos largos se corrigió en la ADR 015). En `secuencia.mjs` el plan de IA usa acuarela 16:9 incluso con anime 9:16. En `servidor.mjs` el montaje local exige narración incluso cuando la ficha permite «Sin voz». Antes de conectar modelos, revisar estos casos con el usuario. A continuación se conserva el traspaso anterior.

En esta sesión se integraron la [cotización por escena sin red](docs/decisions/010-cotizacion-escenas.md) (`21ad3e3`), la [estimación de precios de cuenta en fal.ai](docs/decisions/011-estimacion-fal-escenas.md) (`290b2fa`), el [panel «Mi cuenta»](docs/decisions/013-panel-usuario.md) (`91caf9d`), la voz compatible con PowerShell 5.1 (`0111e69`) y el [agente director](docs/decisions/014-agente-director.md). Al retomar, compara la referencia de código con el historial actual y revisa [AGENTS.md](AGENTS.md) y el [estado por fases](docs/ESTADO_PROYECTO.md).

## En qué punto estamos

Queremos que una persona escriba una historia, elija cómo ilustrarla y obtenga un video largo narrado. ABVideos administraría modelos, costos y créditos desde Perú. Elegimos JavaScript y fal como primer agregador para explorar una sola integración con varios modelos. La [comparación de proveedores](docs/decisions/005-agregadores.md) explica la elección.

El laboratorio local llega hasta el paso 3a del [plan](docs/PLAN_IMPLEMENTACION.md), con ensayos acotados y consulta de precios de fal. **El editor exporta MP4 y SRT, cotiza cada escena con tarifas simuladas o con la API de estimación de fal.ai sin enviar el guion, y mantiene bloqueada la inferencia de pago.** La muestra comprobada dura 35,07 segundos. Quedan pendientes las pruebas de 3 y 5 minutos, la continuidad de personajes, la voz latinoamericana y la viabilidad comercial.

|Hito|Qué se verificó|Límite|
|---|---|---|
|[Motor](docs/NUCLEO_LOCAL.md) y [estudio](docs/ESTUDIO_WEB.md)|SQLite, proyectos, revisiones, narración, música, subtítulos, edición selectiva, cancelación y recuperación.|La creación desde una idea usa plantillas. El montaje normal usa ilustraciones locales.|
|`d091423` · [Panel](docs/decisions/006-panel-simulado.md)|Dos proveedores y diez opciones, tarifas, límites, reservas y créditos por organización.|Los saldos y cargos del laboratorio son ficticios.|
|`09298c0` · [Consulta de fal](docs/decisions/007-fal-consulta.md)|La clave se autenticó en una consulta de estimación sin gasto.|La tarifa de FLUX Dev fue incompleta. Una estimación parcial no equivale a costo cero.|
|`ff74463` · [Piloto](docs/decisions/008-piloto-fal.md)|Se obtuvieron 7 imágenes y 2 clips reales en la interfaz de fal Agent para *El faro de arena*. Se montaron 6 escenas localmente.|La autorización gratuita fue específica de esa historia. El saldo monetario observado entonces fue US$ 0,00. Verificar antes de asumir disponibilidad.|
|`cf499d7` · [Ensayo del editor](docs/decisions/009-ensayo-estudio.md)|Plan JSON por escena, propuesta de FLUX.2 Klein 4B y MiniMax H3 Max, SDK con transporte simulado y montaje con archivos previos.|No se generaron medios nuevos por API. Las opciones de clips de guiones propios solo se conservan en el JSON descargado.|
|`21ad3e3` · [Cotización por escena](docs/decisions/010-cotizacion-escenas.md)|Costo del proveedor en millonésimas de USD separado de los créditos internos, por escena y en total. Una tarifa ausente o incompleta muestra **Costo pendiente** y bloquea el envío.|El panel inicial no incluye MiniMax H3 Max, por lo que los clips simulados aparecen pendientes salvo alta manual.|
|`290b2fa` · [Estimación en fal.ai](docs/decisions/011-estimacion-fal-escenas.md)|`/api/cotizar-fal` consulta precios de cuenta con entradas sintéticas fijas (sin enviar el guion) y convierte USD a millonésimas con `BigInt`. MiniMax H3 Max devolvió US$ 0,40 por clip de 5 s (80 créditos).|FLUX.2 Klein 4B devolvió `not_supported` en el estimador de fal, por lo que queda pendiente y bloquea cualquier envío real.|
|`91caf9d` · [Mi cuenta](docs/decisions/013-panel-usuario.md)|Página `/cuenta` con proyectos (abrir, renombrar, duplicar, archivar y restaurar), videos, créditos por exportación, preferencias para proyectos nuevos, descarga de datos y ayuda.|Perfil local sin inicio de sesión. El borrado definitivo, las cuentas reales y la facturación quedan fuera.|

Después se registraron [ElevenLabs y APIMART](docs/decisions/012-elevenlabs-apimart.md) como proveedores candidatos y, con autorización, se agregaron al panel simulado con tarifas públicas fechadas. No hay claves ni gasto. Falta decidir qué pilotos reales autorizar.

## Cambios anteriores de Cursor

**Agente director y proyecto como base (alcance local autorizado: agente simulado, plantillas general y bíblica, referencias en el repositorio)**

- Al entrar a un proyecto aparecen Agente, Escenas, Guion, Personajes, Audio e Historial. El agente y el editor manual escriben en las mismas revisiones: la persona puede tomar el control y volver al agente cuando quiera. Un proyecto nuevo empieza por defecto «Con el agente director».
- Modelo: los clips son las `escenas` del proyecto (hasta 720, narración vacía permitida mientras se construye). `contexto.grupos` guarda las escenas narrativas (hasta 120), `contexto.ficha` la ficha, `contexto.biblia` estilo, paleta, narrador, exclusiones, lugares y objetos, y `contexto.planos[id]` la dirección de cada clip. Los personajes admiten vestuario y voz. Narración total hasta 60 000 caracteres.
- `prototypes/motor/`: tabla `agentes` (estado de conversación no versionado, 200 000 caracteres), métodos `agente` y `dirigir` (estado y revisión en una transacción con control de versión) y exportación de datos con el estado del agente. `plan.mjs` acepta 720 escenas.
- `prototypes/estudio/agente.mjs` (fases y agente simulado), `public/produccion.js` (ficha, presupuesto, esqueleto, prompts en inglés, validador y entregables), `public/plantillas.js`, `public/agente.js` y `public/agente.css`. `app.js` e `index.html` agregan la sección Agente, los encabezados de escena en el guion gráfico, el botón **Tomas** del clip y la creación por tipo. `servidor.mjs` bloquea la exportación con clips sin narración y admite 4 MB en `/api/guardar`.
- **Portada anterior, reemplazada por ADR 015.** al abrir Agente sin conversación se ve una caja centrada («¿Qué video vamos a crear?») con la idea y, dentro de ella, tipo de video, duración (5, 10, 20, 30, 40 o 50 minutos) y agente de IA. Solo el agente simulado está disponible. «Modelo de lenguaje» aparece deshabilitado. La entrevista parte de lo anotado. La plantilla bíblica admite 30, 40 y 50 minutos. Pruebas: 46 unitarias y `tests/agente-web.mjs` actualizados.
- Referencias del usuario en `research/plantillas/`. Decisión en [ADR 014](docs/decisions/014-agente-director.md). Actualizados [estudio web](docs/ESTUDIO_WEB.md), [estado](docs/ESTADO_PROYECTO.md) y el mapa de [AGENTS.md](AGENTS.md).
- Pruebas nuevas en `tests/agente.mjs` y `tests/agente-web.mjs` (`npm.cmd run test:agente`). `tests/estudio.mjs` y `tests/cuenta-web.mjs` eligen el tipo «guion» y la validación de guardado usa una narración sin palabras.

**ElevenLabs y APIMART en el panel simulado (autorizado)**

- `prototypes/motor/administracion.mjs`: catálogo con ElevenLabs (Eleven Multilingual v2 a 80 000 y Eleven Flash v2.5 a 40 000 millonésimas por 1000 caracteres) y APIMART (FLUX.3 Image Klein a 8000 por imagen y MiniMax H3 Max a 37 700 por segundo). `completar()` agrega a los paneles existentes, una sola vez, los proveedores que falten. Si ya hay uno con el mismo nombre, lo omite. No toca los modelos principales y sube la versión del panel. Los nombres del catálogo quedan protegidos.
- `prototypes/estudio/public/admin.js`: etiquetas «Candidato · voz directa» y «Candidato · revendedor».
- Pruebas: `tests/panel.mjs` cubre el catálogo y la migración única. `tests/panel-web.mjs` pasa a 14 modelos y 5 proveedores. Documentación en la [guía del panel](docs/PANEL_IA.md) y el [ADR 012](docs/decisions/012-elevenlabs-apimart.md).

**Panel de usuario (`91caf9d`)**

- `prototypes/motor/esquema.sql` y `motor.mjs`: tablas aditivas `archivados` y `preferencias`. Métodos de sesión `renombrar`, `archivar` (sin borrar y conservando al menos un proyecto activo), `perfil`, `preferencias` (permiso `propio`, válido también para lectores), `movimientos` y `exportar`. `proyectos()` devuelve `archivado` y `editado`.
- `prototypes/estudio/modelo.mjs`: `preferencias()` valida nombre, ritmo, música y subtítulos. `nuevo()` las aplica a proyectos nuevos.
- `prototypes/estudio/servidor.mjs`: ruta `/cuenta` y operaciones `cuenta`, `renombrar`, `archivar`, `duplicar`, `preferencias` y `exportar-datos`. Las consultas de la URL ya no rompen las páginas estáticas.
- `prototypes/estudio/public/cuenta.html`, `cuenta.js` y `cuenta.css`: la nueva página. En `app.js` e `index.html`, el avatar lleva a la cuenta y muestra las iniciales del nombre visible. Se ocultan los archivados, se abre `/?proyecto=ID` y `/?nuevo`.
- Pruebas nuevas en `tests/cuenta.mjs` y `tests/cuenta-web.mjs` (`npm.cmd run test:cuenta`). Documentación en [ADR 013](docs/decisions/013-panel-usuario.md), [estudio web](docs/ESTUDIO_WEB.md), [estado](docs/ESTADO_PROYECTO.md) y el mapa de [AGENTS.md](AGENTS.md).

**Cotización y estimación (`21ad3e3`, `290b2fa`)**

- `prototypes/estudio/public/tarifas.js`: `usdAMicro` convierte importes decimales en USD a millonésimas enteras sin coma flotante y redondea fracciones submillonésimas hacia arriba. `cotizarPlan` calcula líneas, escenas y totales y propaga cualquier tarifa pendiente como `null`.
- `prototypes/estudio/fal.mjs`: `especificacionPlan` fija las entradas sintéticas de imagen (`1024 × 576`, 1 PNG) y clip (`5` s a `768P`). `estimarPlanFal` consulta `pricing/estimate?expand=account_pricing` sin texto del usuario, sin redirecciones ni reintentos, y evalúa cada modelo por separado.
- `prototypes/estudio/secuencia.mjs`: `tarifasPlan` usa el panel simulado y `tarifasFal` combina la estimación real en USD con la meta de margen y las pausas de la organización sin mezclar precios simulados con reales. `exigirPrecio` bloquea cuando hay modelos pendientes.
- `prototypes/estudio/servidor.mjs` y `prototypes/estudio/public/app.js`: ruta `/api/cotizar-fal` protegida por rol de administrador y confirmación explícita; botón **Precios de fal.ai** en el diálogo del plan con alternancia a **Tarifas simuladas**, desglose por modelo y exportación en `plan-ia.json`.
- Documentación: [ADR 010](docs/decisions/010-cotizacion-escenas.md), [ADR 011](docs/decisions/011-estimacion-fal-escenas.md), [guía del panel](docs/PANEL_IA.md), [estudio web](docs/ESTUDIO_WEB.md) y [estado](docs/ESTADO_PROYECTO.md).

## Verificación

|Comando desde la raíz|Resultado|
|---|---|
|`node --test tests/agente.mjs tests/cuenta.mjs tests/motor.mjs tests/panel.mjs tests/secuencia.mjs tests/fal.mjs`|45 de 45 sin red. Las 4 del agente cubren un recorrido general de 60 min (360 clips, cero errores), el bíblico de 5 min con sus reglas, aislamiento, rol de lector, conflictos de versión y proyectos manuales.|
|`node tests/agente-web.mjs`|Pasó sin conexiones externas ni errores de JavaScript: entrevista bíblica, ficha, estructura, biblia con personaje creado a mano, edición de clip, Escenas y Guion agrupados, bloqueo de exportación, descargas y recarga. Capturas en `.tools/estudio/agente-*`.|
|`node tests/voz.mjs`|Claves de Windows PowerShell 5.1 idénticas a las de PowerShell 7 en 3 pedidos, sin regenerar audio. Voz nueva con Microsoft Helena.|
|`node tests/cuenta-web.mjs`|Pasó sin conexiones externas en un laboratorio temporal, sin PowerShell 7 en el PATH. Prueba la exportación de un proyecto nuevo con voz generada por 5.1, preferencias, creación con valores predeterminados, renombrado, duplicado, archivo y restauración, video de ensayo (ver y descargar), créditos agrupados (56 reservados, 44 consumidos y 12 liberados), descarga de datos, teclado y anchos de 1366, 390 y 320 px. Capturas en `.tools/estudio/cuenta-*`.|
|`node tests/estudio.mjs --ensayo`|Pasó tras el cambio. El primer intento falló porque el botón de tomas bajaba el guion gráfico a 1280 × 720; se movió junto a **Regenerar imagen**. Ensayo de 35,07 s, edición selectiva y recuperación tras reinicio.|
|`node tests/panel-web.mjs`|Pasó sin conexiones externas tras el cambio.|
|Servidor real reiniciado en 4173|`/api/inicio` abrió El faro de arena, `/api/agente` respondió fase `inicio` sin escribir y `/agente.js` respondió 200. La tabla `agentes` se crea sin alterar los datos.|
|Consulta puntual a `http://127.0.0.1:4173/api/cotizar-fal`|Autenticada sin gasto: `MiniMax H3 Max` devolvió `costo: 400000` (US$ 0,40 · 80 créditos) y `FLUX.2 Klein 4B` devolvió `pendiente` (`not_supported`).|
|`git diff --check` y revisión de enlaces|Sin errores.|

Omitidas: `node tests/codex.mjs` no encontró `codex.exe` en el PATH en la sesión anterior y `node tests/mcp.mjs` no se ejecutó porque no se modificó MCP. No hubo prueba con lector de pantalla ni con usuarios.

**Voz local fuera de Codex: resuelto.** PowerShell 7.6.9 nunca se instaló en Windows. Venía dentro del paquete de Codex (`OpenAI.CodexPrimaryRuntime…\dependencies\native\powershell\pwsh.exe`), que lo añadía al PATH solo en sus terminales. Por eso, en otras terminales, un proyecto nuevo no podía escucharse ni exportarse. El usuario eligió la opción compatible:

- `prototypes/faro/voz.ps1` ahora funciona en Windows PowerShell 5.1 y 7. Calcula el hash con `SHA256.Create()` y `BitConverter`, escribe JSON sin BOM con `UTF8Encoding($false)` y el archivo lleva BOM UTF-8 para que 5.1 lea las tildes.
- `prototypes/estudio/medios.mjs` usa `pwsh.exe` si existe. Si no, usa `powershell.exe -ExecutionPolicy RemoteSigned` solo para ese proceso: es la política por defecto de PowerShell 7 y no cambia la configuración del sistema.
- `tests/voz.mjs` (`npm.cmd run test:voz`) comprobó que 5.1 produce exactamente las mismas claves que 3 pedidos anteriores de PowerShell 7, sin regenerar audio, y que genera voz nueva.
- `tests/cuenta-web.mjs` ahora exporta además un proyecto nuevo con voz generada sin PowerShell 7.

## Retomar en este equipo

1. Abre PowerShell en `D:\Proyectos\abvideos`. Comprueba `git status --short --branch` y `git log -5 --oneline`. El entorno probado usa Node 26.13.1, SQLite integrado, Chrome for Testing, voz de Windows y FFmpeg. Consulta [Entorno](docs/ENTORNO.md) si falta algo.
2. El [estudio local](http://127.0.0.1:4173/) comparte el puerto con [Mi cuenta](http://127.0.0.1:4173/cuenta) y el [panel](http://127.0.0.1:4173/admin). **Quedó activo** con el código de `de1b969`: proceso `node prototypes/estudio/servidor.mjs`, PID 9056 al cierre, iniciado con `npm.cmd start`. Es el único proceso que dejé abierto. Si está detenido, ejecuta `npm.cmd start` una sola vez. Para reiniciarlo, detén antes el proceso que escucha en el puerto 4173. Abre Proyectos → Nuevo proyecto → Con el agente director, o [el Editor](http://127.0.0.1:4173/#editor).
3. Abre **El faro de arena → Exportar → Revisar plan de IA** y pulsa **Precios de fal.ai** para ver la estimación real de cuenta, o **Tarifas simuladas** para volver al panel. Para simular los clips en el panel local, agrega en **Admin. IA → Modelos** un video de fal.ai llamado `MiniMax H3 Max`.

Notas de trabajo para quien continúe: la terminal es Windows PowerShell 5.1 (usa `;` y `$LASTEXITCODE`, no `&&`). Los commits de esta sesión usan `git -c user.name="Codex" -c user.email="codex@localhost" commit`. Para validar el Editor ejecuta `npm.cmd run test:editor` (16 unitarias y los recorridos del navegador y de MCP). Para el agente, `npm.cmd run test:agente`. `tests/codex.mjs` requiere `codex.exe` en el PATH. En `.tools/` (ignorado por Git) quedan `medir-agente.mjs`, que mide el tamaño de una revisión de 60 minutos, `enlaces.mjs`, que revisa enlaces relativos de Markdown, y `medir-salida.mjs`, que mide cuadros y volumen de los MP4 del Editor.

### Datos que una copia de Git no incluye

|Ubicación local|Contenido y cuidado|
|---|---|
|`.tools/motor/estudio/motor.sqlite`|Proyectos, saldos y panel del estudio de este equipo. Evita usar esa base para pruebas o reinicializarla.|
|`.tools/faro/fal1/`|Originales del piloto. El ensayo usa PNG 1, 2, 3, 4, 5 y 7 y MP4 3 y 5. Si faltan, prueba el editor sin `--ensayo`. No vuelvas a solicitar esos medios automáticamente.|
|`entregas/`|Últimas muestras locales `el-faro-de-arena-ia.mp4`, `el-faro-de-arena-ia-subtitulado.mp4` y `el-faro-de-arena-ia.srt`.|
|`.tools/faro/recursos/`|Originales importados del Editor, guardados por su huella y nunca modificados. Sin purga automática.|
|`.tools/faro/cache/` y `.tools/faro/montaje-*`|Piezas de imagen, audio decodificado, miniaturas y MP4 del Editor. La medición de una hora dejó unos 5,7 GB. Borrarlos requiere autorización.|
|`.tools/editor-pruebas/`|Archivos de prueba del Editor generados con FFmpeg, incluido `hora.mp4`. Se regeneran al ejecutar las pruebas.|
|`.env`|El servidor reconoce `FAL_KEY`. No mostrar, copiar ni registrar su valor.|

## Próxima tarea propuesta

**Probar el Editor con material propio del usuario en [el estudio](http://127.0.0.1:4173/#editor) y pedir su decisión.** La primera entrega local (fases 1 a 4 del [Editor de video](docs/product/EDITOR_VIDEO.md)) está completa y verificada en `de1b969`. Cualquiera de los pasos siguientes requiere autorización expresa:

- Prueba real con Codex y Claude Code sobre un proyecto de prueba compartido. Claude Code ya pidió aprobar el servidor MCP del proyecto.
- Fase 5: análisis y edición generativa, primero con respuestas simuladas. Los servicios externos, el envío de contenido y el gasto real requieren autorización independiente.
- Fase 6: CLI sobre la misma API.
- Límites conocidos que conviene revisar con el usuario antes de seguir: la pila de deshacer se pierde al recargar, la vista previa no se reproduce en vivo mientras se arrastra, no hay arrastre de clips dentro de las pistas, el intérprete solo reconoce frases frecuentes y la caché del Editor crece sin purga.

Tareas anteriores que siguen abiertas:

**Probar el agente con el usuario en un proyecto propio y decidir el modelo de lenguaje real.** El agente simulado no redacta narración ni acciones de tomas. Conectar un modelo exige autorización para enviar historias a un tercero, presupuesto y revisión de privacidad. Debe cumplir el contrato `responder(estado, entrada, proyecto)` y pasar por `preparar()` y `validar()`. Antes de un uso real de 60 minutos, compactar las revisiones: un esqueleto de 360 clips ya ocupa unos 195 KB por guardado.

Sigue pendiente qué pilotos reales autorizar con ElevenLabs y APIMART.

**Evaluar cómo cubrir la tarifa pendiente de imagen en fal.ai y preparar el registro persistente de solicitudes antes de cualquier piloto pagado.**

- Como `pricing/estimate` aún devuelve `not_supported` para `fal-ai/flux-2/klein/4b`, decidir (y consultar en la documentación vigente de fal) si se evalúa un modelo de imagen cuyo endpoint sí devuelva `status: "complete"` en `pricing/estimate?expand=account_pricing` o si se consulta `GET /v1/models/pricing?endpoint_id=fal-ai/flux-2/klein/4b` verificando primero que su unidad de cobro cubra el formato `1024 × 576` sin componentes ocultos. Cualquier consulta nueva a APIs externas requiere verificar alcance autorizado.
- En local y sin red, diseñar en el motor (`prototypes/motor/`) la tabla o estado persistente para reconciliar solicitudes externas por `request_id` de cola antes de habilitar envíos reales: si un `submit` queda en estado incierto, persistir la reserva y conciliar sin repetir el cargo.
- Antes de una generación real faltan autorización explícita para enviar texto de historias y para el gasto máximo, derechos y términos por modelo aprobados, precio completo en todos los recursos del plan, reserva vinculada a USD, conciliación y descarga validada. Siguen pendientes el resto del paso 4, infraestructura, publicación y cobros.

Al cerrar la siguiente sesión, actualiza este archivo según [las instrucciones de cierre](AGENTS.md#cierre-de-cada-sesión).
