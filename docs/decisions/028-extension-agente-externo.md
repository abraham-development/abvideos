# 028 · ABVideos como extensión visual y motor MCP/CLI para agentes externos

20 de diciembre de 2026. Reorienta la sección [Agente](027-agente-subsecciones.md) y el [MCP local](017-mcp-produccion.md).

## Decisión

En lugar de mantener un agente conversacional interno propio (Director IA en la web), ABVideos pasa a operar como **extensión visual, motor de producción audiovisual y control de presupuesto** subordinado al agente externo del usuario (**Codex**, **Claude Code** o compatible) desde su carpeta local, mediante **MCP** y **CLI**.

- **Protocolo bidireccional en SQLite y MCP:** se agregan las tablas aditivas `decisiones_agente` y `pedidos_usuario` en [esquema.sql](../../prototypes/motor/esquema.sql) y cuatro herramientas nuevas en [herramientas.mjs](../../prototypes/mcp/herramientas.mjs) y [operaciones.mjs](../../prototypes/estudio/operaciones.mjs):
  - `pedir_decision` y `consultar_decision`: el agente externo publica tarjetas interactivas en la web (`opciones`, `estilos`, `texto`, `numero`, `confirmar`) para que el usuario responda a punta de clic o texto; la web responde vía `POST /api/responder-decision` y se actualiza en vivo por SSE ([eventos.mjs](../../prototypes/estudio/eventos.mjs)).
  - `leer_pedidos_usuario` y `resolver_pedido_usuario`: cuando el usuario selecciona un clip, fragmento de guion, personaje o tramo del Editor en [asistencia.js](../../prototypes/estudio/public/asistencia.js) y envía un cambio (`POST /api/crear-pedido-agente`), el pedido queda en el buzón del proyecto con sus identificadores exactos para que el agente externo lo aplique.
- **Centro de conexión y tarjetas bidireccionales:** [centro-agente.js](../../prototypes/estudio/public/centro-agente.js) reemplaza la portada de chat interno en [agente.js](../../prototypes/estudio/public/agente.js). Muestra el estado MCP/CLI, activación en un clic, prompt y comando de inicio copiables, la tarjeta activa del agente externo, el mapa de avance del video y la bandeja de pedidos pendientes. En las demás subsecciones aparece un banner global (`#banner-decision`) si el agente espera una respuesta.
- **Director IA interno retirado de la UI:** [servidor.mjs](../../prototypes/estudio/servidor.mjs) desactiva por defecto el cliente del Director IA en el estudio local (`lab === 'estudio'`, salvo `ABVIDEOS_DIRECTOR_INTERNO=1`), conservando la protección de `.env` y el aislamiento de credenciales.
- **CLI local:** [abvideos.mjs](../../prototypes/cli/abvideos.mjs) (registrado en `bin` de [package.json](../../package.json)) reutiliza [cliente-estudio.mjs](../../prototypes/mcp/cliente-estudio.mjs) para operar el estudio desde terminal (`proyectos`, `abrir`, `estado`, `pedidos`, `decision pedir`, `decision leer --esperar`, `tool`, `tools` e `init [carpeta]` para generar `.mcp.json`, `.codex/config.toml` y `.abvideos/SKILL.md` sin tocar perfiles globales).
- **Kit del director experto:** [SKILL.md](../../skills/abvideos-director/SKILL.md) traslada la secuencia paso a paso (Formato primero → Estilo según formato → Duración → Público/Objetivo/Voz → Guion → Personajes → Escenas → Audio → Editor) como guía portable para Codex y Claude Code.

## Límites

- Sigue siendo un entorno local (`127.0.0.1:4173`) con créditos simulados. Ninguna herramienta MCP o comando CLI puede autoaprobar créditos ni activar generación externa de pago.
- El usuario conserva edición manual completa en Escenas, Guion, Personajes, Audio y Editor, además de la pausa manual que detiene al agente externo.

## Verificación

- [tests/abvideos-mcp.mjs](../../tests/abvideos-mcp.mjs) cubre decisiones bidireccionales, respuestas web, buzón de pedidos y aislamiento por proyecto.
- [tests/cli.mjs](../../tests/cli.mjs) verifica `tools`, `tool`, `proyectos`, `abrir`, `estado`, `decision leer --esperar`, `pedidos` e `init` en carpeta aislada.
- [tests/agente-web.mjs](../../tests/agente-web.mjs) verifica en Chrome el centro de conexión, tarjetas de formato y estilo por SSE, banner en Escenas y buzón granular desde «Editar con el Agente».
