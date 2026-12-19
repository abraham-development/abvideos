# ADR 017 · MCP local para la producción de ABVideos

Fecha del 19 de diciembre de 2026. [Plan aprobado](../product/CONEXION_AGENTES.md) y [desglose por fases](../product/CONEXION_AGENTES_FASES.md).

## Cómo probarlo

1. Desde la raíz ejecuta `npm.cmd start`. Abre [el estudio local](http://127.0.0.1:4173/) y elige un proyecto de prueba. El botón **MCP** de la barra superior permite compartirlo. Los proyectos existentes empiezan privados.
2. Inicia una sesión de Codex o Claude Code en esta carpeta y comprueba que aparezca **abvideos** entre los servidores MCP. Claude Code puede pedir aprobación para la configuración de proyecto. La configuración de Codex contiene la ruta de este equipo. Si mueves la carpeta, actualiza el directorio y la ruta al servidor en el archivo del proyecto.
3. Prueba con «Usa el MCP abvideos. Lista mis proyectos compartidos y abre el que se llama Camino al mar. Antes de editar, dime cuántos clips tiene». Si prefieres empezar de cero, pide «Crea un proyecto de prueba con dos clips sobre el amanecer en la costa. Dame el enlace al estudio». Las creaciones por MCP nacen compartidas. Compartir permite facilitar contenido al asistente elegido. Evita material privado o sin autorización.
4. Para producir, pide una cotización y una solicitud de aprobación. Abre **Aprobar créditos** en el estudio y fija un máximo. El permiso cubre solo la producción local simulada del proyecto durante 30 días. El agente no puede conceder ni ampliar ese permiso mediante MCP.
5. Usa **Compartido** para pausar, corregir y reanudar. Cuando una edición reemplaza una revisión con tareas pendientes, se retiran las pendientes antiguas. Pide al agente que lea el nuevo estado y continúe. Los resultados ya enviados pueden consumir créditos una sola vez. Los trabajos ya aceptados dependen del servidor, aunque cierres el chat.
6. Para probar el traspaso, abre otra conversación. Pide «Consulta el estado, la revisión y el presupuesto del proyecto. Usa los recursos disponibles y exporta el MP4 y los subtítulos». Revisa el video en Historial. Al terminar puedes dejar de compartir el proyecto. Apaga el servidor con Ctrl+C.

## Decisión y límites

El [servidor MCP](../../prototypes/mcp/servidor.mjs) usa Node y stdio para herramientas JSON-RPC. El [cliente](../../prototypes/mcp/cliente-estudio.mjs) solo dirige solicitudes a la API de ABVideos en 127.0.0.1. El puerto habitual es 4173. Las pruebas usan `ABVIDEOS_PUERTO` para aislar sus servidores. La [configuración de Codex](../../.codex/config.toml) y la [de Claude Code](../../.mcp.json) son locales al proyecto. No se cambiaron dependencias ni perfiles personales.

El editor conserva las rutas web existentes. MCP llama a `POST /api/produccion/<herramienta>` en el mismo servidor. [Operaciones](../../prototypes/estudio/operaciones.mjs) valida el catálogo, el acceso por proyecto, las revisiones y el presupuesto. [Edición](../../prototypes/estudio/edicion.mjs) reutiliza las reglas del modelo. Las solicitudes de escritura llevan un identificador único y las ediciones indican la revisión esperada. El motor guarda el resultado y el cambio juntos. Reutilizar un identificador para otra acción es un error.

| Área | Herramientas de referencia | Verificación |
|---|---|---|
| Proyectos y plantilla | `crear_proyecto`, `elegir_plantilla`, `guardar_plan` | Guion general y estructura bíblica |
| Escenas, guion y personajes | `listar_escenas`, `editar_clip`, `actualizar_guion`, `guardar_personaje`, `asignar_personajes` | Conservación de otros clips y versiones |
| Dirección y entrega | `revisar_produccion`, `leer_entregable` | Prompts, guion y validación por plantilla |
| Control | `solicitar_aprobacion`, `consultar_presupuesto`, `consultar_estado` | Reservas, pausa, intervención manual y conflicto |
| Audio y video | `generar_imagenes`, `generar_narracion`, `generar_clips`, `exportar_video` | Caché local, montaje horizontal narrado y vertical sin voz |
| Historial | `comparar_versiones`, `restaurar_version`, `consultar_entregas` | Restauración como revisión nueva y enlaces locales |
| Editor de video ([ADR 021](021-instrucciones-mcp-editor.md)) | `consultar_montaje`, `instruir_montaje`, `editar_montaje`, `restaurar_montaje`, `previsualizar_montaje`, `exportar_montaje`, `estado_montaje` | Mismo resultado que la interfaz, pausa, conflicto y reconexión |

El [catálogo completo](../../prototypes/mcp/herramientas.mjs) define los campos aceptados. Para la futura CLI se pueden reutilizar las operaciones HTTP. Los [eventos de producción](../../prototypes/estudio/eventos.mjs) envían una instantánea al conectar y después solo cuando cambia el estado. El [editor](../../prototypes/estudio/public/conexion.js) conserva el borrador ante conflictos. La comparación muestra narración y descripción visual. Los cambios no se fusionan automáticamente.

El piloto usa una única organización local de confianza. La separación de permisos cubre las herramientas MCP. Un programa con acceso general a la terminal o a los archivos del equipo queda fuera de esa protección. La API web existente sigue siendo local y requiere autenticación independiente, aprobación humana verificable y aislamiento por cuenta antes de exponerla a clientes o habilitar gastos reales. Los enlaces de medios funcionan en el equipo local mientras el servidor esté activo.

Los créditos son simulados. La creación local utiliza ilustraciones del estudio, narración disponible en Windows y FFmpeg. El modo `ensayo` solo sirve con los recursos guardados de El faro de arena y transporte simulado. El video sin voz tiene pista silenciosa o música y un SRT sin entradas. La dirección creativa se conserva para los prompts. El montaje local no sintetiza escenas fotorrealistas ni voces de proveedores. No se habilitó ninguna llamada de generación de pago.

## Cómo verificar los cambios

- `node tests/abvideos-mcp.mjs` inicia dos clientes de prueba por stdio, valida herramientas y comprueba recuperación, permisos e historial.
- `node tests/produccion-en-vivo.mjs` usa Chrome de prueba, dos clientes y renderizado local. Requiere el [entorno audiovisual](../ENTORNO.md).
- `node --test tests/motor.mjs` incluye reservas simultáneas, pausa y recibos tardíos. `node tests/codex.mjs` verifica el descubrimiento real en Codex. `node tests/mcp.mjs` mantiene las comprobaciones de los servidores de investigación.
- En una sesión autorizada de Claude Code, verifica el traspaso real entre aplicaciones por separado. Los dos clientes de prueba cubren el protocolo y el estado compartido.

Referencias de diseño consultadas el 18/12/2026. [Herramientas MCP](https://modelcontextprotocol.io/specification/latest/server/tools), [transportes](https://modelcontextprotocol.io/specification/latest/basic/transports), [Codex](https://developers.openai.com/codex/mcp/) y [Claude Code](https://code.claude.com/docs/en/mcp).
