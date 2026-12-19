# Conexión de ABVideos con Codex y Claude Code

El usuario podrá dirigir la producción de un video desde Codex o Claude Code, ver el avance en ABVideos y tomar el control en cualquier momento. El proyecto, sus versiones y el presupuesto permanecerán en ABVideos para poder cambiar de agente sin empezar de nuevo.

El [plan técnico en cinco fases](CONEXION_AGENTES_FASES.md) detalla las herramientas, los archivos y las pruebas. La [guía de uso y límites](../decisions/017-mcp-produccion.md) describe la implementación local del 19/12/2026. El recorrido se verificó con dos clientes de prueba. Falta la prueba entre las aplicaciones reales.

## Alcance

- La primera versión será para uso personal en la computadora del propietario. El diseño debe permitir que, en una fase posterior, cada cliente conecte su agente y trabaje con sus propios proyectos y créditos.
- Dar a ambos agentes control de la producción completa. Podrán crear y retomar proyectos, escribir y editar el guion, gestionar personajes, escenas y clips, trabajar con imágenes, video, voces, música y subtítulos, consultar costos en créditos y exportar el resultado.
- Probar la experiencia como cliente. El usuario aprueba una vez el alcance y el presupuesto máximo en créditos por proyecto. El agente continúa hasta la exportación dentro de ese límite. La experiencia de producción omite nombres de proveedores y detalles internos.
- Preparar la integración con proveedores reales con autorización del usuario antes de enviar contenido o gastar. Elegir este alcance no autoriza consumos, envíos ni publicaciones.
- Mantener la gestión de usuarios, saldos, tarifas y configuración de proveedores fuera de las herramientas de producción.
- Conectar primero Codex y Claude Code mediante MCP local. El editor y MCP compartirán las operaciones de producción del servidor. La interfaz de comandos (CLI) queda para una fase posterior y podrá reutilizar esas operaciones.

## Arquitectura elegida

```text
Codex o Claude Code → MCP local ─┐
Editor de ABVideos ──────────────┼→ API de ABVideos → Motor → Proyecto y créditos
CLI futura ──────────────────────┘                      └───→ Generación autorizada
```

**MCP local primero.** Los dos agentes podrán descubrir las mismas herramientas. El servidor de ABVideos aplicará los permisos, el control de versiones, la pausa y el presupuesto sin depender del historial de una conversación. Las herramientas de producción tendrán acceso solo a las operaciones autorizadas para el proyecto.

**Una API interna compartida.** El editor ya llama a la API de ABVideos. Por ejemplo, al abrir un proyecto usa `POST /api/abrir`. El servidor MCP traducirá la herramienta `abrir_proyecto` y la futura CLI traducirá el comando de apertura a una solicitud a esa misma API. Cada cliente tendrá sus propios permisos. Cambiar el texto de una escena solo guarda el cambio. Generar su voz puede requerir otra llamada desde el motor a una API externa, sujeta al presupuesto y al permiso de envío.

**Conexión propuesta.** Iniciar MCP como un proceso local por entrada y salida estándar (stdio). Tanto [Codex](https://developers.openai.com/codex/mcp/) como [Claude Code](https://code.claude.com/docs/en/mcp) admiten este mecanismo y conexiones remotas por HTTP. Documentación consultada el 18/12/2026. La sesión fija del prototipo sirve para uso local. Antes de conectar clientes habrá que identificar a cada usuario y verificar sus permisos en cada operación.

## Punto de partida antes de implementar

El [servidor del estudio](../../prototypes/estudio/servidor.mjs) ya permite abrir y guardar proyectos, cotizar, seguir el montaje y descargar archivos. La [prueba del estudio](../../tests/estudio.mjs) muestra cómo solicitar un montaje desde Node. Algunas ediciones, como cambiar un personaje o un clip, todavía se preparan en el [navegador](../../prototypes/estudio/public/app.js). La generación con proveedores externos está desactivada.

## Presupuesto por proyecto

**Experiencia del cliente.** El agente prepara el plan. El usuario revisa lo que recibirá, el costo estimado, su saldo y el máximo que autoriza. La aprobación cubre el procesamiento externo del contenido indicado para esa producción. Los nombres de proveedores, las tarifas internas y los detalles técnicos quedan fuera del resumen, el chat, los mensajes de error y las respuestas de las herramientas de producción.

La [ficha](../../prototypes/estudio/public/agente.js) muestra créditos simulados. El [detalle de cotización](../../prototypes/motor/plan.mjs) contiene datos internos que se filtran antes de devolver la cotización al cliente. El modo de ensayo técnico para proyectos privados conserva sus opciones anteriores.

Ejemplo ilustrativo con créditos simulados.

> **Moisés · 30 minutos**
> Incluye imágenes, narración, música, subtítulos y video final.
> Se procesarán el guion y las referencias visuales con servicios externos de IA.
> Estimación de 800 créditos. Tienes 1 500 disponibles.
> **Autorizar hasta 1 000 créditos y producir el video**

**Un límite compartido.** Si Codex consumió 600 créditos y hay 100 reservados, Claude Code dispone de hasta 300 al retomar ese proyecto. El límite incluye las operaciones iniciadas desde el editor. Si la siguiente operación excedería el máximo, se pausa antes de ejecutarla. El agente no puede ampliar el límite ni aprobar por el usuario.

El [motor local](../../prototypes/motor/motor.mjs) comprueba la versión del proyecto, la tarifa, la vigencia de la cotización, el tope y el saldo. Evita duplicar el mismo trabajo al repetir una confirmación. Hoy quien solicita el montaje puede indicar el tope. Los [límites diarios y mensuales](../../prototypes/motor/administracion.mjs) corresponden a simulaciones.

**Propuesta de control.** Separar la autorización del proyecto de las cotizaciones por trabajo. El servidor comprobaría la autorización y reservaría los créditos de cada operación en una sola transacción. Una nueva cotización dentro del alcance aprobado no requeriría otra intervención. Si cambia el alcance autorizado, se solicitaría una nueva aprobación. Ante un cobro incierto, se mantendría la reserva hasta conciliar el resultado. La administración conservaría el detalle de costos reales y proveedores para control interno.

## Seguimiento en tiempo real e intervención

**Decisión.** El estudio abierto muestra los avances del agente en tiempo real sin recargar la página. El usuario puede pausar la producción, editar el proyecto y pedir que continúe desde la versión corregida.

**Ejemplo.** Codex está creando las escenas. El usuario pausa, corrige la narración de la escena 3 y guarda. Al reanudar, el agente lee el texto nuevo, conserva los recursos que siguen vigentes y actualiza solo lo afectado dentro del presupuesto restante.

El [editor](../../prototypes/estudio/public/app.js) guarda el proyecto completo y el motor rechaza versiones antiguas. Si el agente guarda un cambio mientras el usuario escribe, volver a abrir el proyecto puede hacerle perder su borrador. El [trabajador](../../prototypes/motor/trabajador.mjs) ya distingue entre enviar una tarea nueva y verificar el resultado de una anterior. La cancelación actual descarta las tareas pendientes.

**Propuesta para la pausa.**

- El servidor registra la pausa por proyecto y bloquea nuevos envíos, reintentos, montajes y escrituras del agente, incluso tras reiniciar. Conserva el avance y las reservas. El usuario mantiene el control del editor.
- Las solicitudes ya enviadas pueden terminar y consumir créditos. El servidor registra cada cobro una sola vez y guarda el resultado en su revisión original para proteger la corrección del usuario.
- Cuando hay cambios locales sin guardar, el editor conserva el borrador y permite comparar las versiones antes de reemplazarlo.
- Al reanudar, el agente vuelve a leer el proyecto, revisa las tareas pendientes y comprueba el presupuesto. Si cambió el alcance autorizado o faltan créditos, pide aprobación antes de continuar.

## Alternativas evaluadas

La misma petición de corregir la narración de la escena 3 permite comparar las opciones. En todos los casos ABVideos debe gestionar el guardado, la pausa y el presupuesto en el servidor para que el proyecto sea el mismo en ambas aplicaciones.

| Opción | Cómo se haría la corrección | Implicación inicial |
|---|---|---|
| MCP local | El agente descubre la herramienta de edición y la llama con el proyecto, la escena y el texto. | Una interfaz para ambos agentes. Requiere configurar la conexión en cada uno. |
| CLI local | El agente ejecuta un comando documentado desde la terminal. | Útil para scripts y pruebas manuales. El agente necesita conocer los comandos y poder ejecutarlos. |
| Ambas | La herramienta y el comando invocan la misma operación. | Permite usar la terminal desde el inicio y exige mantener y probar dos interfaces. |

## Prueba propuesta de continuidad

Con créditos simulados, Codex inicia un proyecto y el usuario autoriza su presupuesto en el estudio. El usuario ve el progreso, pausa, corrige la escena 3 y guarda. Tras cerrar Codex, le pide a Claude Code que continúe el mismo proyecto desde otra conversación.

La prueba pasa si Claude Code reconoce la corrección, distingue las tareas terminadas de las pendientes y respeta los créditos consumidos y reservados. El MP4 y los subtítulos deben reflejar el cambio, sin repetir tareas vigentes ni exponer datos internos. Se debe comprobar también el recorrido inverso.
