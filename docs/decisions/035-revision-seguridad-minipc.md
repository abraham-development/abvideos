# 035 · Revisión de seguridad de la mini PC

29/12/2026 · Fase 6 en revisión sobre `main` `f07c651`. [Plan del servidor](../PLAN_SERVIDOR_MINIPC.md).

## Hallazgos y correcciones

| Prioridad | Hallazgo | Resultado |
|---|---|---|
| Alta | El cierre de sesión detenía avisos y futuras peticiones, mientras una descarga ya autorizada podía continuar. | La entrega comprueba vigencia antes de iniciar y cada 500 ms durante la transferencia. Los avisos se cierran al perder la sesión. Los bytes recibidos previamente quedan en el cliente. |
| Alta | La API web tenía límites por cuerpo pero carecía de un límite general por cuenta. Las miniaturas podían arrancar en paralelo y las cargas pequeñas podían retener conexiones simultáneas. | 180 POST de API por cuenta y minuto. Una carga y una síntesis simultáneas por cuenta, con máximos globales de tres cargas y cuatro síntesis. Cuatro canales de avisos y seis medios simultáneos por cuenta. Las miniaturas se forman de una en una, con hasta 32 pendientes y deduplicación por archivo. |
| Media | Los dos modos HTTP y HTTPS usaban cookies con nombres distintos, mientras la sesión persistida carecía de origen asociado. | La base asocia la sesión al origen público HTTPS exacto o al modo local. La migración asigna las sesiones anteriores solo a local. Tras migrar, corresponde volver a iniciar sesión por HTTPS. |
| Media | Los cuerpos de la API web se contaban en caracteres y algunos JSON mal formados seguían llegando al despachador. | Límites por bytes y lectura UTF-8 estricta con objetos JSON. El servidor impone 16 KiB de cabeceras, 15 s para recibirlas, 5 min para la solicitud y 128 conexiones simultáneas. |
| Media | Una incidencia de lectura en los avisos podía afectar al temporizador común. Los procesos hijos podían volcar errores sin filtrar a la consola del servidor. | Se aísla el canal afectado. En modo servidor los procesos de composición y análisis mantienen mensajes operativos genéricos. La vista de voz admite hasta 1400 caracteres, los SRT hasta 2 MiB y los videos importados tienen un límite de dimensiones y píxeles. |

Los límites se aplican en modo servidor. El ingreso y la activación conservan sus propios límites y el MCP conserva 60 solicitudes por minuto por token. [Opciones HTTP de Node.js](https://nodejs.org/api/http.html#httpcreateserveroptions-requestlistener), [autorización por solicitud](https://cheatsheetseries.owasp.org/cheatsheets/Authorization_Cheat_Sheet.html) y [transporte MCP](https://modelcontextprotocol.io/specification/2026-07-28/basic/transports/streamable-http).

## Inventario por frontera de acceso

| Rutas | Identidad y aislamiento | Límites y respuesta de error |
|---|---|---|
| GET `/salud`, `/acceso`, `/acceso.html` y recursos visuales de acceso | Lista exacta de recursos públicos, con Host y Origin verificados. Salud devuelve 204. | Cabeceras, tiempo y conexiones del servidor. Los recursos públicos se leen del inventario fijo. |
| POST `/api/acceso/entrar`, `/api/acceso/activar` | Origen exacto y credenciales o invitación válida. Las respuestas de ingreso fallido no distinguen cuenta inexistente, pausada o clave errónea. | 4 KiB. Límite global y por correo para ingreso. Dos derivaciones de contraseña simultáneas. |
| POST `/api/acceso/salir`, `/api/acceso/tokens`, GET `/cuenta/SKILL.md` | Sesión web vigente y vinculada al origen. El token pertenece a la cuenta de la sesión. La descarga contiene instrucciones y dirección configurada. | 4 KiB para POST y frecuencia por cuenta. Un secreto MCP se muestra al crearlo. Las listas devuelven solo metadatos. |
| `/admin`, activos de administración, `/api/panel`, invitaciones y créditos, director y verificaciones de proveedor | Solo titular. El identificador de un invitado no permite saltar el control. | 4 KiB en operaciones de acceso y 200 000 bytes en las demás, con frecuencia por cuenta. Las APIs externas de prueba requieren configuración local y acciones autorizadas. |
| `/api/inicio`, cuenta, preferencias, datos, proyectos, agente, decisiones, cotización y trabajos | Cookie web. El servidor obtiene la organización de la sesión. Las consultas y las escrituras del motor usan organización y proyecto. Se excluye el detalle de proveedores en las cotizaciones de invitados. | API general de 200 000 bytes, con 4 000 000 para guardar. Frecuencia por cuenta, cuota y cola para trabajo nuevo. Los errores internos se reducen a mensajes del estudio. |
| `/api/importar`, `/api/escuchar`, edición y análisis | Cookie web y proyecto de la organización. Los recursos se validan por proyecto también al guardar el montaje. Se vuelve a comprobar la sesión antes de publicar una carga o servir la escucha. | Tamaño, disco y concurrencia según el tipo. Procesos pesados ordenados y parámetros de FFmpeg limitados a formatos y archivos admitidos. Los temporales de subidas abortadas se retiran. |
| `/medios`, `/montajes`, `/miniaturas`, `/ensayos-editor`, `/muestras` | Cookie vigente. Para medios privados, acceso por registro de organización, proyecto y trabajo o recurso. Las muestras usan un catálogo fijo. | Límites de transferencias, validación de rango y 404 si el registro privado o el archivo hace falta. Se corta la transmisión al revocar la sesión. |
| `/eventos-produccion` | Sesión por cuenta y proyecto propio. Se revalida antes de emitir. | Límite de canales por cuenta y global, con control de contrapresión. Una lectura fallida cierra el canal afectado. |
| `/mcp` y `/api/produccion/*` | En modo servidor, solo `/mcp` con Bearer. Se revalida después de leer el cuerpo, y el motor exige proyecto compartido. La API stdio de producción queda en el modo personal. | 256 000 bytes por solicitud y 60 solicitudes por minuto por token. Se mantienen las cuotas y la idempotencia de las herramientas. Token y cookie tienen alcances distintos. |
| Rutas restantes y métodos no admitidos | La puerta exige sesión antes de entrar en rutas privadas o desconocidas. | 401 sin identidad, 403 al faltar permiso y 404 si no existe la ruta. |

Los puntos de control están en [puerta](../../prototypes/estudio/puerta.mjs), [servidor](../../prototypes/estudio/servidor.mjs), [límites HTTP](../../prototypes/estudio/solicitudes-http.mjs) y [tránsito MCP](../../prototypes/mcp/http.mjs).

## Evidencia y límites de la revisión

- La [prueba nueva](../../tests/servidor-seguridad.mjs) usa un titular y dos invitados ficticios. Comprueba origen de sesión, acceso a rutas privadas, rechazo por rol, cuerpos en bytes, independencia de los límites, limpieza de carga y revocación de avisos y descargas. [Aislamiento del servidor](../../tests/servidor-aislamiento.mjs) y [MCP](../../tests/mcp-http.mjs) repiten el aislamiento de edición y entregas.
- Inspección por patrones de credenciales en archivos rastreados y los dos registros históricos `estudio-local-*.log`, con nombres de archivo como única posible salida. No aparecieron coincidencias. También se verificó que los registros de prueba excluyen secretos, correos y contenido de proyectos. La revisión no incluyó perfiles personales, contenidos de bases reales ni el gestor de secretos.
- La cuota de disco todavía comprueba admisión. Un render ya iniciado y las cachés de FFmpeg pueden escribir más de lo previsto. Para el piloto externo queda pendiente acordar un límite operativo de disco y medirlo con archivos grandes. Los pedidos de producción en `.tools/faro/` guardan datos necesarios para recuperación. Su retención y los permisos de respaldo quedan para la fase de operación.
- La publicación requiere probar el proxy con HTTPS real, autenticación desde otra red, subidas largas, rangos y avisos. La presente revisión se ejecutó en localhost con laboratorios temporales.
