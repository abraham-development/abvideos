# 038 · Hostinger y Dokploy

31/12/2026. El propietario eligió una instalación nueva sobre su KVM 4 compartido. Grokbuilt gestiona el repositorio remoto. El propietario elige el dominio y ejecuta el [despliegue](../../DESPLIEGUE_DOKPLOY.md). La mini PC conserva Tailscale privado. No se requiere Funnel.

## Datos y procesos

Una sola instancia de Node usa SQLite WAL y medios locales en un volumen dedicado. No hay migración remota ni segunda réplica concurrente. Se conserva el aislamiento por organización, el registro de abonos del administrador y la aprobación humana de cada presupuesto. Host y Origin deben corresponder al origen HTTPS configurado. El servicio escucha en la red interna del contenedor. El modo de desarrollo permanece en localhost.

El Dockerfile usa Node 26 y paquetes de Debian para multimedia y voz de borrador, y Chrome estable desde el repositorio firmado de Google. Las versiones del sistema base y Chrome son móviles. Registrar el identificador de la imagen que supere las pruebas antes de promoverla. Las dependencias npm se resuelven con bloqueo y sin opcionales ni scripts. Se conserva el bloqueo independiente de HyperFrames 0.10.80 ya revisado en [Herramientas](../HERRAMIENTAS.md). La integración actual renderiza una plantilla propia de título, no HTML arbitrario. Si se omite la ruta al CLI, se capturan los fotogramas con Playwright y se codifican con FFmpeg.

**Compose en lugar de Application.** El perfil seccomp predeterminado de Docker impide crear espacios de nombres sin privilegios, por lo que Chrome no puede iniciar su aislamiento. [Playwright](https://playwright.dev/docs/docker) documenta el perfil ampliado. Swarm descarta `security_opt`, de modo que se usa [docker-compose.yml](../../docker-compose.yml) con [seccomp.json](../../seccomp.json), derivado de moby/profiles 9ee3204 más clone, setns y unshare. Se prefirió a quitar el aislamiento de Chrome o usar modo privilegiado. Contrapartida: los procesos del contenedor pueden crear espacios de nombres de usuario. La [verificación en GitHub Actions](../../.github/workflows/docker.yml) construye y prueba la imagen sin claves ni despliegue.

## Generación externa

La herramienta MCP generar_recurso reserva saldo de la cuenta y margen del proyecto en la transacción de solicitudes. El envío comienza después de la transacción. La consulta de estado separada evita mantener abierta una petición durante la generación. Un trabajo de recursos a la vez para todo el servidor. Los montajes tienen su propia cola. El texto se devuelve al agente. Voz y video pasan por la validación de archivos del Editor y se incorporan como recursos, sin alterar la línea de tiempo hasta que alguien los inserte. La transcripción de un intervalo requiere confirmación en el Editor y distribuye el texto en tiempos aproximados. El agente puede transcribir un MP3 o WAV ya importado.

Una solicitud sin enviar puede fallar sin gasto. Si el resultado es incierto, la reserva sigue bloqueada en conciliar. El administrador contrasta la factura antes de reconocer el cargo o liberar la reserva. No hay reintentos automáticos ni conciliación automática con facturas. Las tarifas internas no garantizan un tope en dólares. Los modelos, permisos de las cuentas y dominios de descarga deben comprobarse con una prueba real autorizada. Ver [contratos simulados](../../tests/dokploy.mjs).

Referencias de integración revisadas para este cambio: [Vercel AI Gateway](https://vercel.com/docs/ai-gateway/sdks-and-apis), [ElevenLabs voz](https://elevenlabs.io/docs/api-reference/text-to-speech/convert), [transcripción](https://elevenlabs.io/docs/api-reference/speech-to-text/convert), [Wan en fal](https://fal.ai/models/fal-ai/wan/v2.7/text-to-video/api) y [Kling en APIMart](https://docs.apimart.ai/cn/api-reference/videos/kling-v4.5-preview/generation).

## Estado de la entrega

El laboratorio usa datos ficticios. Las pruebas de Chrome y los clientes nativos de MCP son locales. El ensayo de carga simula el origen público. La construcción real de la imagen, los límites de recursos en convivencia con otras aplicaciones y la restauración sobre un volumen Docker independiente siguen pendientes. Ver [traspaso](../../TRASPASO_GROKBUILT.md).
