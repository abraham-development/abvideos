# Implementación de la conexión de ABVideos en cinco fases

Este desglose acompaña al [plan de conexión](CONEXION_AGENTES.md). La [ADR 017](../decisions/017-mcp-produccion.md) recoge la implementación local, las pruebas y sus límites. Se usó Node sin dependencias nuevas. Los cambios de base son aditivos en el esquema que ya carga el motor. La aprobación del plan local no habilita cargos, publicación ni envíos de material a terceros.

## Recorrido de una petición

El usuario dice «Cambia la narración del segundo clip de la escena 3». El agente consulta la estructura para identificar la escena narrativa y el clip, porque el [modelo del estudio](../../prototypes/estudio/modelo.mjs) los distingue. Después envía solo el cambio a ABVideos.

| Interfaz | Ejemplo ilustrativo |
|---|---|
| Herramienta MCP | `editar_clip(proyecto, clip, revision, narracion, solicitud)` |
| Comando futuro | `abvideos clip editar …` |
| Operación común | El servidor verifica acceso, pausa y revisión, valida el texto, guarda y devuelve la revisión nueva. |
| Resultado para el usuario | «Se guardó la narración. La pista de voz está pendiente de actualización». |

El agente conserva la capacidad de redactar el guion y decidir el contenido creativo. El motor mantiene proyectos, tareas y créditos. Cerrar una conversación conserva lo guardado y permite que continúen los trabajos que el servidor ya aceptó. Para tomar nuevas decisiones creativas hace falta un agente conectado.

## 1. Editar una escena desde ambos agentes

**Resultado.** Un primer recorrido local prueba la conexión y el traspaso de un proyecto sin generar medios.

- Extraer las operaciones de lectura y edición de [servidor.mjs](../../prototypes/estudio/servidor.mjs) hacia `prototypes/estudio/operaciones.mjs`. Reutilizar la validación del modelo y el control de versiones de [motor.mjs](../../prototypes/motor/motor.mjs). Mantener una única autoridad para el estado en el servidor del estudio.
- Crear `prototypes/mcp/servidor.mjs` y `prototypes/mcp/cliente-estudio.mjs`. El proceso MCP recibe solicitudes por stdio y llama a operaciones autorizadas de la API local. Conservar las comprobaciones de origen del navegador. Dar al agente una identidad limitada al proyecto de prueba, sin acceso a la sesión administrativa, a SQLite ni a credenciales de proveedores a través de herramientas.
- Preparar configuración de proyecto en `.codex/config.toml` y `.mcp.json` sin modificar perfiles ni reemplazar los servidores existentes. Si el estudio está apagado, indicar cómo iniciarlo y evitar crear otra base. Usar datos de prueba locales.
- Herramientas iniciales propuestas en `prototypes/mcp/herramientas.mjs` — `listar_proyectos`, `abrir_proyecto`, `listar_escenas`, `editar_clip`. Las lecturas devuelven solo datos permitidos y admiten paginación. Cada escritura indica revisión esperada e identificador de solicitud. Repetir la misma petición devuelve el resultado previo sin duplicar la acción. Una revisión antigua devuelve un conflicto.

**Dependencias.** Revisar el entorno de [Node y SQLite](../ENTORNO.md), la disponibilidad local de los clientes y el [SDK oficial de MCP](https://modelcontextprotocol.io/docs/sdk) para JavaScript/TypeScript. El [manifiesto actual](../../package.json) no declara ese SDK directamente. Antes de añadir dependencias aplicar la revisión de [AGENTS.md](../../AGENTS.md), fijar versiones y revisar el archivo de bloqueo. No instalar herramientas globales ni descargar paquetes al iniciar.

**Prueba de salida.** En `tests/abvideos-mcp.mjs`, comprobar el descubrimiento y la invocación de herramientas por stdio con dos clientes aislados. Cambiar un clip, comprobar la revisión desde el otro cliente y abrirla en el editor. Rechazar acceso a otro proyecto, una revisión antigua y operaciones administrativas. Comprobar aparte el descubrimiento desde cada cliente real disponible. Una simulación no acredita la prueba en Codex o Claude Code.

## 2. Cubrir el trabajo creativo del estudio

**Depende de la fase 1.** El agente podrá crear un proyecto desde una idea, editarlo y dejarlo listo para cotizar. Registrar una tabla de acciones manuales, herramienta equivalente y prueba para cada sección.

| Área | Herramientas propuestas | Código que se reutiliza |
|---|---|---|
| Proyectos, plantillas y agente | `crear_proyecto`, `elegir_plantilla`, `consultar_produccion`, `guardar_plan` | [agente.mjs](../../prototypes/estudio/agente.mjs), [plantillas.js](../../prototypes/estudio/public/plantillas.js) y [produccion.js](../../prototypes/estudio/public/produccion.js) |
| Guion y personajes | `actualizar_guion`, `guardar_personaje`, `asignar_personajes` | [secciones.js](../../prototypes/estudio/public/secciones.js) y [modelo.mjs](../../prototypes/estudio/modelo.mjs) |
| Escenas y clips | `guardar_escena`, `editar_clip`, `ordenar_clips` | [app.js](../../prototypes/estudio/public/app.js) y el modelo |
| Audio y subtítulos | `configurar_voz`, `configurar_musica`, `configurar_subtitulos` | [secciones.js](../../prototypes/estudio/public/secciones.js) y [medios.mjs](../../prototypes/estudio/medios.mjs) |
| Historial | `listar_versiones`, `comparar_versiones`, `restaurar_version` | [motor.mjs](../../prototypes/motor/motor.mjs) y el editor |

Mover las reglas que hoy solo aplica el navegador a las operaciones compartidas. Guardar el trabajo del agente externo sin forzarlo a usar las respuestas del agente simulado. Conservar los identificadores de personajes, escenas y clips. Al restaurar una versión, crear una revisión nueva y mantener los consumos anteriores.

**Prueba de salida.** Crear proyectos de ambas plantillas, editar una escena con varios clips, cambiar un personaje y restaurar la versión anterior. Comparar el resultado en el editor y en MCP. Incluir guiones largos y probar que el tercer clip de montaje no se confunda con la tercera escena narrativa. Ampliar `tests/abvideos-mcp.mjs` y los recorridos de agente y secciones.

## 3. Autorizar y controlar el presupuesto acumulado

**Depende de las fases 1 y 2.** El usuario aprueba en el estudio un límite por proyecto. MCP ofrece `cotizar_proyecto`, `solicitar_aprobacion` y `consultar_presupuesto`. Solo el usuario puede aprobar, ampliar o revocar la autorización desde un canal separado de las herramientas del agente.

- Añadir en [esquema.sql](../../prototypes/motor/esquema.sql) y [base.mjs](../../prototypes/motor/base.mjs) una migración compatible con proyectos existentes. Registrar organización, usuario, proyecto, alcance aprobado, límite, vigencia y estado. Distinguir el permiso de proyecto de la cotización temporal de cada trabajo.
- En [motor.mjs](../../prototypes/motor/motor.mjs) y [plan.mjs](../../prototypes/motor/plan.mjs), comprobar y reservar en una transacción. El margen será el menor entre saldo disponible y máximo del proyecto menos créditos consumidos y reservados. Rechazar costos incompletos o inciertos antes de iniciar una tarea. Conciliar los envíos ya realizados sin duplicarlos.
- Crear una respuesta de cliente común para el editor y MCP. Adaptar [agente.js](../../prototypes/estudio/public/agente.js) y [app.js](../../prototypes/estudio/public/app.js). Incluir estimación, límite, consumo, reservas y saldo en créditos. Filtrar datos internos también en errores y resultados descargables. Mantener el detalle de costos en administración.

**Prueba de salida.** Ampliar [tests/motor.mjs](../../tests/motor.mjs) con dos solicitudes simultáneas que juntas excedan el límite, un cambio de agente, una repetición tras reinicio, una autorización revocada y un intento de autoaprobación. Verificar el caso de 1 000 créditos del plan y comprobar que ninguna respuesta del cliente revele proveedores ni precios internos. Solo créditos simulados.

## 4. Ver avances, pausar y corregir

**Depende de las fases 1 a 3.** El estudio recibe los avances mientras el agente trabaja. El usuario conserva el control aunque cierre la conversación o se reinicie el servidor.

- Crear `prototypes/estudio/eventos.mjs` para avisos del servidor al editor por proyecto. Proponer eventos enviados por el servidor (SSE) con secuencia, revisión y progreso. Al reconectar, recuperar el estado actual si faltan avisos. MCP podrá consultar `consultar_estado` sin mantener abierta una llamada durante todo el montaje.
- Añadir controles y avisos accesibles a [app.js](../../prototypes/estudio/public/app.js), [secciones.js](../../prototypes/estudio/public/secciones.js) y [estudio.css](../../prototypes/estudio/public/estudio.css). Preservar foco, texto sin guardar y selección. Ofrecer comparación cuando haya conflicto.
- Persistir la pausa en el motor. Comprobarla al tomar tareas en [trabajador.mjs](../../prototypes/motor/trabajador.mjs) y antes de montar en el servidor. Distinguir `pausar_produccion`, `reanudar_produccion` y `cancelar_trabajo`. Una pausa manual solo se levanta por indicación del usuario. Revisar la autorización y las entradas de cada recurso al continuar.

**Prueba de salida.** En `tests/produccion-en-vivo.mjs`, abrir el estudio y dos clientes. Pausar con una tarea pendiente y otra enviada, corregir una frase, recibir un resultado tardío, desconectar y reanudar. Comprobar que la pausa sobrevive al reinicio, el texto permanece, las reservas se ajustan una sola vez y la versión anterior no reemplaza la nueva. Revisar el recorrido con teclado y los avisos de progreso.

## 5. Producir y verificar el video completo

**Depende de las fases anteriores.** Ofrecer `generar_imagenes`, `generar_clips`, `generar_narracion`, `exportar_video` y `consultar_entregas`. Devolver identificadores de trabajo para seguir el avance y accesos a las entregas del proyecto. El agente podrá reutilizar recursos válidos o solicitar una regeneración dentro del presupuesto.

- Integrar [secuencia.mjs](../../prototypes/estudio/secuencia.mjs), [proveedor.mjs](../../prototypes/motor/proveedor.mjs) y [medios.mjs](../../prototypes/estudio/medios.mjs) con la cola compartida. Ensayar primero con recursos locales, voz, música y subtítulos. Comprobar el estilo y la proporción de pantalla de cada proyecto y resolver la discrepancia entre la opción sin voz y el montaje actual.
- Preparar los adaptadores externos detrás de la misma interfaz y probarlos con respuestas simuladas. Mantener las claves en el servidor. La prueba real queda pendiente de autorización expresa para el contenido y el gasto, con tarifa comprobada y capacidad de consultar una solicitud incierta antes de repetirla.

**Prueba de salida.** Ejecutar el [traspaso entre agentes](CONEXION_AGENTES.md#prueba-propuesta-de-continuidad) en ambos sentidos con el montaje local. Verificar MP4 y SRT, duración, audio, texto corregido, sincronización, permisos de descarga y saldo final. Diferenciar en el informe qué se probó con medios guardados, qué se simuló y qué pasó por cada cliente real. Una demostración local no valida la calidad ni el cobro de un servicio externo.

## Verificación y traspaso en cada fase

- Ejecutar las pruebas nuevas de la fase. Para MCP ejecutar además `node tests/codex.mjs` y `node tests/mcp.mjs`. Las pruebas actuales comprueban las herramientas de investigación existentes. Hay que añadir la comprobación específica de ABVideos.
- Según los cambios ejecutar `npm.cmd run test:motor`, `npm.cmd run test:agente`, `node tests/secciones-web.mjs` y `npm.cmd run test:estudio`. Al entregar medios incluir `npm.cmd run test:voz` y el recorrido `node tests/estudio.mjs --ensayo`. Mantener entornos aislados en `.tools/` y cerrar los procesos de prueba.
- Actualizar [PROGRESO.md](../../PROGRESO.md), el [estado del proyecto](../ESTADO_PROYECTO.md), la decisión técnica correspondiente y el mapa si cambian las rutas. Dejar la revisión, las pruebas aprobadas, omitidas o fallidas y la siguiente comprobación reproducible. Validar enlaces y `git diff --check`.
- Dejar para otra etapa la CLI, la conexión remota de clientes y la publicación del servicio. Las pruebas locales no autorizan activar producción.

Referencias técnicas consultadas el 18/12/2026 para el diseño del adaptador y sus pruebas. Ver [herramientas MCP](https://modelcontextprotocol.io/specification/latest/server/tools), [transportes MCP](https://modelcontextprotocol.io/specification/latest/basic/transports), [Codex](https://developers.openai.com/codex/mcp/) y [Claude Code](https://code.claude.com/docs/en/mcp).
