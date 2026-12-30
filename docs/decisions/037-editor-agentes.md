# 037 · Editor para proyectos dirigidos por agentes

29/12/2026 · Mini PC · Fase 7 sobre `95093eb`.

## Uso

El usuario conversa con Codex o Claude Code. La [guía del agente](../../skills/abvideos-director/SKILL.md) describe cómo crear o abrir proyectos y compartir el enlace del Editor. Cada agente utiliza el token de su cuenta y opera sobre proyectos compartidos. Los enlaces a proyectos conservan el destino al iniciar sesión.

En modo servidor el [estudio](../../prototypes/estudio/public/app.js) abre el Editor. Cuando la biblioteca está vacía, busca el primer proyecto cada cinco segundos mientras la página está visible y el usuario tiene el diálogo de creación cerrado. Si ya hay un proyecto abierto, el usuario elige otro desde Mis proyectos o mediante su enlace. La navegación histórica sigue disponible en el entorno de desarrollo. Mi cuenta y Administración conservan sus propios permisos.

Antes del montaje, el usuario ve un borrador ilustrado con los clips y puede cambiar la narración, la descripción y los personajes asignados. La línea de tiempo se habilita al añadir recursos o convertir una exportación en pistas. Los avisos de producción sincronizan revisiones y trabajos. El reproductor ofrece la vista previa o exportación de la revisión vigente. Las preguntas del agente se responden en el Editor. «Enviar a mi agente» guarda el tramo, la revisión y el mensaje para la siguiente consulta de `leer_pedidos_usuario`.

## Operaciones

La [API de producción](../../prototypes/estudio/operaciones.mjs) valida acceso al proyecto, pausa, revisión y solicitud única. En el servidor los clientes externos llaman a `/mcp` mediante `tools/call`. La ruta de producción interna conserva sus controles de acceso.

- `crear_avatar` crea un personaje con identificador estable y lo asigna a los clips indicados que estén libres. La ilustración local usa una figura de diseño fijo y el color elegido. La descripción y voz son referencias. Se comprobó un video local de 104 cuadros con créditos ficticios.
- `preparar_montaje` convierte una exportación de escenas del proyecto en pistas editables, con protección ante un montaje existente. El agente puede continuar mediante `consultar_montaje`, `editar_montaje`, `previsualizar_montaje` y `exportar_montaje`.

La [prueba de Chrome y MCP](../../tests/mcp-http.mjs) cubre dos cuentas ficticias, apertura del primer proyecto, avatar, decisión, carga por bloques, cambios en vivo, pedido de un tramo, reproducción y revocación. La generación de avatares por IA externa y la integración de HyperFrames siguen pendientes.
