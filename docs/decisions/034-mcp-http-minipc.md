# 034 · Edición desde Claude Code y Codex

29/12/2026 · Fase 5 en revisión sobre main e2dfd56. [Plan del servidor](../PLAN_SERVIDOR_MINIPC.md).

## Recorrido

El invitado inicia sesión en ABVideos, abre **Mi cuenta → Conectar agente** y genera un token con nombre. Configura su propio Claude Code o Codex con la dirección que aparece en esa pantalla. Puede descargar `SKILL.md` con la dirección del estudio. La integración HTTP no requiere instalar el estudio en la computadora del invitado.

El invitado importa un video al Editor, comparte el proyecto y le pide al agente un cambio como «recorta este clip a un segundo». El agente lee la revisión, aplica el cambio y el Editor lo muestra en vivo. Un borrador local abierto conserva su contenido y ofrece una comparación. El agente puede previsualizar y exportar, y el dueño abre los archivos con su sesión web. El proceso abarca el montaje y los efectos locales. La regeneración de planos con IA queda como posible ampliación por definir.

## Transporte y acceso

El modo servidor monta `/mcp` con Streamable HTTP. Responde por JSON y deja los avisos del Editor en su canal existente. Admite la revisión 2026-07-28 con descubrimiento y validación de metadatos, y las revisiones HTTP 2025-03-26, 2025-06-18 y 2025-11-25 con `initialize`. No requiere una sesión MCP aparte del Bearer. El proyecto existente conserva el transporte por `stdio`. Ambos despachan al mismo catálogo y a las operaciones de producción del estudio. [Streamable HTTP vigente](https://modelcontextprotocol.io/specification/2026-07-28/basic/transports/streamable-http) y [revisión anterior](https://modelcontextprotocol.io/specification/2025-11-25/basic/transports).

El servidor valida Host y Origin con las reglas de la fase 4. Una cookie web no autentica `/mcp` y un token MCP no inicia una sesión web. La cuenta y organización salen del token, y el permiso de edición requiere un proyecto compartido. Los cambios aceptan un identificador de solicitud que evita repetir una escritura. Las entregas usan el origen configurado y exigen cookie del dueño.

Se permiten cinco tokens activos por cuenta, con vigencia de 7, 30 o 90 días y 60 peticiones por minuto por token. El secreto, generado con 32 bytes aleatorios y prefijo `abv_`, se devuelve al crear el token. SQLite guarda una huella SHA-256 y los metadatos de gestión. La recuperación y la pausa revocan los tokens previos. Una cuenta reanudada emite un token nuevo. Mantener el secreto fuera de Git y evitar exponerlo en el historial de terminal. [Conexión de Codex](https://developers.openai.com/codex/mcp) y [conexión de Claude Code](https://code.claude.com/docs/en/mcp).

## Evidencia y pendientes

- [Prueba HTTP y navegador](../../tests/mcp-http.mjs). Dos cuentas ficticias, negociación moderna y anterior, separación entre web y MCP, aislamiento entre proyectos, edición en vivo con navegador dueño, una sola escritura ante reintento, recorte y exportación MP4. Coteja cupo, último uso, caducidad, frecuencia, recuperación y revocación.
- [Clientes instalados](../../tests/mcp-http-clientes.mjs). Codex enumeró el catálogo de ABVideos y Claude Code confirmó la conexión. Se usaron configuraciones aisladas, tokens ficticios y localhost. La prueba de edición completa se ejecutó con el cliente de la prueba HTTP.
- El acceso desde otra computadora y HTTPS real se verifican en la fase de publicación, después de la revisión de seguridad y con autorización del propietario.
