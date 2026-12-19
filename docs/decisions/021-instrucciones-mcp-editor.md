# ADR 021 · Instrucciones y control por MCP del Editor

19/12/2026. Fase 4 del [Editor de video](../product/EDITOR_VIDEO.md), aprobada por el usuario. Con ella queda completa la primera entrega local: fases 1 a 4. Todo es local, sin IA externa, envíos ni gasto.

## Decisión

- **Intérprete local, sin IA.** [`public/instrucciones.js`](../../prototypes/estudio/public/instrucciones.js) divide la instrucción en cláusulas, reconoce pedidos de montaje en español por palabras clave y tiempos, y los convierte en **pasos por posición**:
  - suavizar un corte o hacer una disolución, con duración rápida, normal, lenta o en segundos;
  - fundido a negro;
  - cortar en un segundo;
  - quitar un tramo de algunas pistas;
  - subir, bajar o silenciar una pista en un tramo;
  - añadir un subtítulo entre comillas;
  - mover el clip de un segundo a otro;
  - recuperar una versión, completa o por tramo y pistas.

  «Conserva la voz» se registra como nota sin cambio.
- **Tiempos.** Acepta `00:14`, `00:14:15` (con cuadros), «segundo 14», «de 10 a 20 segundos», «entre 00:10 y 00:20» y «minuto 2». Sin tiempos en la cláusula, usa la selección del Editor, o `inicio` y `fin` en MCP.
- **Nunca supone.** Si falta un dato o hay varias opciones, devuelve una pregunta y no aplica nada. Por ejemplo: dos cortes en la selección, ningún corte cerca del segundo pedido, subtítulo sin texto, versión sin número o tramo sin indicar.
- **Generación y análisis, primero explicados.** Cambiar el contenido de la imagen o del sonido (lluvia, cielo, noche, personajes, voces nuevas, traducción) y detectar cosas en el material (pausas, cuándo habla alguien) quedan **pendientes para la fase 5**. Si la instrucción también tiene partes aplicables, el resultado es `confirmar`: se explica qué se aplicaría y qué queda pendiente, y solo se aplica con permiso para un cambio parcial. «Baja la música mientras habla la narradora entre 00:10 y 00:20» queda pendiente. Para bajar todo el tramo se debe pedir expresamente «Baja la música entre 00:10 y 00:20».
- **Pasos por posición.** `aplicarPasos` en [`public/montaje.js`](../../prototypes/estudio/public/montaje.js) resuelve cada paso contra el montaje que va quedando, de modo que un paso puede usar el resultado del anterior sin conocer identificadores. Todos se guardan en **una sola versión**. Se agregaron dos operaciones: `vaciar` (deja vacío un tramo de algunas pistas sin desplazar lo posterior) y `volumenTramo` (divide en los bordes y cambia el volumen solo dentro).
- **Una sola API para todos.** La interfaz, el campo de instrucciones y MCP usan `editar-montaje` e `instruir-montaje`. La prueba compara los tres caminos desde la misma versión y obtiene el mismo montaje.
- **Interfaz.** El campo de instrucciones aplica con el botón o con Ctrl+Intro. La respuesta muestra lo aplicado, la pregunta, lo pendiente y las notas. En `confirmar` ofrece **Aplicar solo lo posible**. Cada instrucción aplicada se puede deshacer.

## MCP

Hay siete herramientas nuevas en el [catálogo](../../prototypes/mcp/herramientas.mjs), con tiempos en cuadros de 30 por segundo y fin excluido:

|Herramienta|Uso|
|---|---|
|`consultar_montaje`|Pistas, clips, transiciones, vínculos, recursos autorizados y avisos.|
|`estado_montaje`|Vistas previas y exportaciones con avance y enlaces completos.|
|`instruir_montaje`|Instrucción en español. Sin selección previa, los tiempos van en la instrucción o en `inicio` y `fin`. `parcial` aplica lo posible cuando hay pendientes.|
|`editar_montaje`|Cualquier operación del Editor con los identificadores de `consultar_montaje`.|
|`restaurar_montaje`|Versión anterior completa, o un tramo de algunas pistas.|
|`previsualizar_montaje`|Vista previa de hasta 60 s.|
|`exportar_montaje`|MP4 y SRT locales sin créditos.|

Siguen las reglas de la [ADR 017](017-mcp-produccion.md):

- **Proyecto compartido.** Solo se puede usar con proyectos que la persona compartió.
- **Una solicitud por cambio.** Las escrituras exigen la revisión esperada y un identificador de solicitud único. Repetir la solicitud devuelve el mismo resultado sin crear otra versión.
- **Pausa.** Una pausa de la persona detiene las escrituras del agente, y ella puede editar a mano mientras tanto. Al volver, el agente recibe «La revisión cambió» y debe consultar antes de seguir.
- **Edición en vivo.** Los cambios llegan al estudio por el canal de eventos existente, sin recargar.

Las ediciones del montaje no esperan a que terminen los trabajos de escenas.

## Verificación

- `node --test tests/editor-instrucciones.mjs` (4 pruebas) cubre:
  - equivalencia con la operación manual;
  - duraciones de transición, pendientes de generación y análisis, e instrucciones no entendidas;
  - siete preguntas;
  - volumen por tramo, corte, tramo vacío, subtítulo, fundido al final de la imagen, mover, recuperar por tramo y un corte que ya no existe.
- `node tests/editor-agentes.mjs` es el recorrido de aceptación en Chrome for Testing con dos clientes MCP de prueba:
  - la misma disolución a mano, por instrucción y por MCP sin selección produce montajes iguales;
  - repetir una solicitud no crea otra versión;
  - el cambio por MCP aparece en vivo en el estudio;
  - una instrucción mixta se explica y luego se aplica en parcial;
  - una pregunta no aplica nada;
  - con la pausa, la persona edita a mano y el agente recibe el conflicto;
  - de dos ediciones simultáneas solo una gana;
  - tras reconectar, el agente lee el estado y obtiene una vista previa con enlace completo;
  - restaurar una versión inexistente se rechaza y la versión inicial se recupera.
- También pasaron `tests/mcp.mjs`, `tests/abvideos-mcp.mjs` y el resto de la batería. `tests/codex.mjs` no se pudo ejecutar porque `codex.exe` no está en el PATH de esta terminal. El traspaso real con Codex y Claude Code sigue pendiente de una sesión autorizada.

## Revisión del 19/12/2026 sobre 9619cef

- El intérprete protege el texto entre comillas antes de separar órdenes. Las palabras, los números y la puntuación de un subtítulo se conservan como contenido. Los intervalos aceptan segundos decimales con coma o punto.
- Pedir que se eliminen silencios, pausas o ruido requiere análisis. Se deja pendiente aun con permiso parcial. Para vaciar un tramo se pide una pista o una selección explícita si el destino es ambiguo.
- La interfaz vincula «Aplicar solo lo posible» a la instrucción, el proyecto, la revisión y el intervalo revisados. Cambiar esos datos invalida la propuesta.
- Pasaron 19 pruebas del Editor y ambos recorridos, incluida la verificación por MCP de que un pedido de análisis no crea una revisión. La prueba aislada de Codex detectó 43 herramientas de ABVideos.

## Límites

- El intérprete reconoce frases frecuentes y puede no entender otras formas de decir lo mismo. Cuando no entiende, lo dice y no aplica nada.
- No reconoce referencias como «el plano de la playa» ni elige clips por su contenido.
- No hay instrucciones para importar archivos. Los agentes solo usan recursos ya autorizados en el proyecto.
- La fase 5 (análisis y generación) requiere autorización aparte. La CLI corresponde a la fase 6.
