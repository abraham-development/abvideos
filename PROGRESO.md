# ABVideos · Traspaso de desarrollo

**01/01/2027 · Inicio vacío del editor sin «Crear proyecto».** En modo servidor, la pantalla «Tu editor de video» conserva las tarjetas de Claude Code y Codex y deja de mostrar el botón secundario «Crear proyecto», porque primero hay que elegir y conectar un agente. El modo local vacío, el menú «Nuevo proyecto», `/?nuevo`, la API y MCP siguen pudiendo crear proyectos. Pasaron `node --check`, `node --test tests/inicio-agentes.mjs` (6/6), `node --test tests/motor.mjs tests/panel.mjs` (23/23), `node --test tests/editor-instrucciones.mjs` (7/7), `tests/cuenta.mjs`, `tests/credenciales.mjs`, `tests/limpieza-cache.mjs`, `tests/dokploy.mjs`, `tests/abvideos-mcp.mjs`, `tests/cli.mjs`, `tests/servidor-seguridad.mjs`, `node --test tests/agente.mjs tests/secuencia.mjs tests/fal.mjs` (28/28), `tests/director.mjs`, `node tests/entrega-git.mjs` (0 alertas) y `git diff --check`. Omitidas: `tests/mcp-http.mjs`, `tests/inicio-vacio.mjs` y el resto de pruebas que buscan `/usr/bin/google-chrome-stable`, FFmpeg o `codex.exe`, porque no están instalados; `tests/mcp.mjs` porque Playwright y DevTools buscan Chrome en `.tools/browsers/chrome-win64/chrome.exe`; imagen Linux porque `nube` no usa el socket de Docker. Sin cambios en Dokploy, sin despliegue manual y sin consumo de IA. Siguiente acción verificable: abrir el editor vacío con una cuenta, confirmar que solo aparecen las tarjetas de agentes y crear un proyecto desde Claude Code o Codex.

**01/01/2027 · Revisión de Grok Build sobre 78543b7.** Se integró el commit de Antigravity (62a4694) con las tarjetas de Claude Code y Codex en el inicio vacío del editor en modo servidor. Cada tarjeta abre `/cuenta?agente=claude#mcp` o `/cuenta?agente=codex#mcp` y muestra la configuración con `ABVIDEOS_TOKEN`. Se corrigió [tests/inicio-agentes.mjs](tests/inicio-agentes.mjs), cuya prueba HTTP no llegaba a ejecutarse por importaciones consecutivas sin separador. El grupo de tarjetas queda anunciado con `role="group"` y el botón de cada tarjeta admite el ajuste del texto en pantallas estrechas. Pasaron `node --check`, `node --test tests/inicio-agentes.mjs` (6/6, incluida la prueba HTTP de invitado y propietario), `node --test tests/motor.mjs tests/panel.mjs` (23/23), `node --test tests/editor-instrucciones.mjs` (7/7), `tests/cuenta.mjs`, `tests/credenciales.mjs`, `tests/limpieza-cache.mjs`, `tests/dokploy.mjs`, `tests/abvideos-mcp.mjs`, `tests/cli.mjs`, `tests/servidor-seguridad.mjs`, `node tests/entrega-git.mjs` (0 alertas), `git diff --check` y una revisión con Chromium local de las tarjetas, las pestañas y el diseño en escritorio y móvil para invitado y propietario. El modo local vacío conservó «Crear proyecto». Omitidas: `tests/mcp-http.mjs` y el resto de pruebas del proyecto que buscan `/usr/bin/google-chrome-stable` o FFmpeg del sistema, porque no están instalados; imagen Linux porque `nube` no usa el socket de Docker. Sin cambios en Dokploy, sin despliegue manual y sin consumo de IA. Siguiente acción verificable: que Abraham, ya con cuenta, abra el editor vacío, conecte Claude Code o Codex y cree un proyecto de prueba sin claves de pago.

**31/12/2026 · Revisión de Grokbuilt.** El propietario pidió un repositorio público. Se revisaron los cambios de Codex, los archivos y el historial completo sin hallar credenciales, correos reales ni bases. Correcciones: el despliegue pasa de Application a [Docker Compose](docker-compose.yml) con [perfil seccomp](seccomp.json), porque Docker bloquea el aislamiento de Chrome y Swarm descarta esa opción; la voz de borrador usa el identificador oficial `es-419`; .dockerignore deja fuera pruebas y prototipos ajenos a la imagen. Se añadió la [verificación en Linux](.github/workflows/docker.yml), sin claves ni despliegue. En Windows pasaron dokploy, dokploy --grafico, entrega-git, motor, credenciales, panel, mcp-http y servidor-aislamiento, cuentas, limites, seguridad e invitados. Publicado en [abraham-development/abvideos](https://github.com/abraham-development/abvideos). La primera ejecución en Linux construyó la imagen y falló en tres pruebas porque el workflow les pasaba el origen público de ejemplo; se corrigió el workflow. El resultado vigente se consulta en GitHub Actions. Sin cambios en el VPS ni en Tailscale y sin consumo de IA. Siguiente acción, que el propietario despliegue con la [guía](DESPLIEGUE_DOKPLOY.md) cuando Actions esté en verde.

**31/12/2026 · main sobre b005a52.** Se implementaron en local las seis fases de preparación de Hostinger. [Grokbuilt](TRASPASO_GROKBUILT.md) publicará el código y el propietario realizará el [despliegue](DESPLIEGUE_DOKPLOY.md). Ver [ADR 038](docs/decisions/038-hostinger.md). No se subió a GitHub ni se cambió el VPS. Cambios locales sin commit, pendientes de revisión del propietario. Tailscale Running sin Serve ni Funnel. No hubo que alterar la red. Se utilizaron laboratorios SQLite aleatorios sin tocar la base real.

**Pruebas locales.** Pasaron entrega-git, dokploy con respuestas simuladas y --grafico con HyperFrames 0.10.80 y con Playwright, copia de SQLite y MP4, piloto-funnel --500mb (solo localhost), servidor-aislamiento, servidor-cuentas, servidor-limites, servidor-seguridad, servidor-invitados, mcp-http, mcp-http-clientes, codex, mcp, editor-web, editor-analisis, abvideos-mcp y credenciales. HyperFrames lint sin hallazgos. Chrome falló en el entorno restringido y pasó fuera de él. Se corrigió un falso positivo del detector por líneas vacías y una prueba que requería una tabla ajena al laboratorio. No se dejaron servicios de pruebas activos. Los medios sintéticos quedan en .tools. Se revisaron 355 enlaces locales. Una copia de los 294 archivos publicables sin .env cargó el servidor y pasó tests/dokploy.mjs usando las dependencias instaladas en el directorio superior. No equivale a una instalación npm nueva.

**Antes de producción.** Docker, Podman y WSL no están disponibles en esta máquina. Falta construir y probar la imagen Linux en un entorno separado, validar la voz de borrador, los permisos del volumen, la interfaz de conciliación y la recuperación tras redesplegar. Probar el proxy y Claude Code desde una segunda máquina por HTTPS. Los proveedores se probaron con dobles, sin gasto. No se verificaron claves, modelos comerciales, respuestas reales, calidad de transcripción ni tarifas. Se requiere autorización de datos y gasto antes de una solicitud real. Revisar el inventario y el historial antes del commit local y de entregar a Grokbuilt.

## Historial anterior a Hostinger

**28/12/2026 · main · Recursos de AWS eliminados por decisión del propietario.** Se eliminaron en vivo la app `web-abraham-abvideos` de Amplify Gen 3 (`us-east-1`, incluidos `preview`, `production`, backend PostgreSQL y usuarios de prueba) y los 5 roles IAM propios (`despliegue-abraham-abvideos`, `web-preview-abraham-abvideos`, `web-production-abraham-abvideos`, `AFCR-EC2-SSM-Role` con su instance profile y `AFCR-GitHub-Backend-Deploy`). Verificado: 0 apps en Amplify Gen 3 y solo los 5 `AWSServiceRoleFor*` en IAM. Siguiente etapa: preparar el estudio local para correr en la mini PC del propietario y permitir acceso seguro de invitados.

**28/12/2026 · main · Espacio de trabajo y panel de administración en preview v9o2fsecjp, confirmado en Git en local (sin remoto todavía).** Crear proyecto o abrir uno guardado lleva al [espacio de trabajo](infra/aws/piloto/espacio.js) con Escenas, Guion y Personajes. La guía solo se abre desde Agente, edita el mismo proyecto y se puede dejar a medias. Escenas es de lectura: se calcula del guion. Audio y Editor siguen en «Pronto».

En 7d05gx74y8 la web se vio sin estilos: la red de AWS ignora ?v= y entregaba el cuenta.css anterior en su copia comprimida. Desde v9o2fsecjp el paquete pone la versión en el nombre de cada archivo y preview.mjs compara lo publicado con lo enviado, con y sin compresión.

El titular tiene Panel de administración con Invitados y créditos, Modelos, Proveedores, Comparar y Consumo. Las reglas y la vista se comparten con el estudio local en panel-datos.js y panel-ia.js. La migración 20261227184500_panel_ia creó panel_ia y pruebas_panel, exclusivas del titular. Los costos son simulados. Sin cambios en producción.

Pasaron aws-politicas (PostgreSQL local), aws-paneles, aws-cuenta, aws-preview, aws, panel-web, interfaz-web y 35 unitarias del motor. Las tres últimas no se repitieron tras el espacio de trabajo, que no toca esos módulos. Lectura anónima de las tablas nuevas, 401. No se probó en AWS con una sesión real ni con un invitado.

Modo de trabajo decidido el 28/12/2026: primero todos los cambios se revisan en local; luego se confirman todos en Git en `main` y solo se despliegan al entorno preview de AWS cuando el propietario lo ordena. Sin GitHub por ahora. Antes de cualquier subida futura a un remoto, revisar secretos en todo el historial. Pendiente además: marco.js (escapar el nombre visible, rol real e iniciales), cobertura de navegador retirada de tests/director.mjs y procedencia de PostgreSQL 17.4 portátil. Siguiente acción, que el propietario confirme el espacio de trabajo y el panel con su cuenta, y hacer el inventario de lo que falta llevar a AWS.

## Políticas y prueba del Director

**27/12/2026 · main e1a8f9b · Políticas RLS verificadas en PostgreSQL 17.4 portátil y `tests/director.mjs` actualizado a la ADR 028.** Con autorización del propietario se descargó PostgreSQL 17.4-1 portátil de EnterpriseDB en `.tools/pg/pgsql/bin` (SHA-256 del zip `80BB49E80DF0100DD52E7B3C647896F8D8CFDE760B6473E5180819C8DF4B23C4`, ignorado por Git, sin instalación global) y se ejecutó `tests/aws-politicas.mjs` en instancia desechable local. Además, en `tests/director.mjs` se retiraron las interacciones de navegador con la guía interna eliminada en [ADR 028](docs/decisions/028-extension-agente-externo.md) y se verificó el contrato completo de `/api/director` y `director.mjs` por API HTTP con transporte simulado.

Pasaron `tests/aws-politicas.mjs` (con `ABVIDEOS_PG_BIN=D:\Proyectos\abvideos\.tools\pg\pgsql\bin`), `node tests/director.mjs`, `node --test tests/agente.mjs tests/credenciales.mjs tests/cuenta.mjs tests/motor.mjs tests/panel.mjs tests/secuencia.mjs tests/fal.mjs` (56/56), `tests/aws.mjs`, `tests/aws-preview.mjs`, `tests/aws-alta.mjs` (7/7), `tests/cli.mjs`, `tests/abvideos-mcp.mjs` y `git diff --check`. Omitidas: `tests/aws-aislamiento.mjs` (remota, requiere autorización) y pruebas de navegador ya aprobadas en el tramo anterior. Sin operaciones en AWS, gastos ni commit. Sin procesos nuevos activos. Cambios locales sin confirmar. Pendiente de autorización: permiso/despliegue del servicio de alta y commit en Git. Siguiente acción verificable: revisión visual de la nueva interfaz local ([ADR 030](docs/decisions/030-marco-interfaz.md)), adaptador de identidades en `infra/aws/servicio-alta.mjs` o commit en Git.

## Nueva interfaz local

**27/12/2026 · main e1a8f9b · Nueva interfaz local.** Barra lateral contraíble con grupos independientes, compartida por estudio, cuenta y administración. Iniciar sesión y Crear cuenta arriba a la derecha, con página /acceso que todavía no se conecta a ningún servicio de cuentas. Ver [ADR 030](docs/decisions/030-marco-interfaz.md).

Pasaron interfaz-web, estudio, secciones-web, agente-web, cuenta-web, panel-web, editor-web, inicio-vacio, produccion-en-vivo, aws, aws-preview y aws-cuenta. En agente-web se actualizó el selector del menú. Sin operaciones en AWS ni commit. El piloto publicado conserva su interfaz anterior. Estudio activo en 127.0.0.1:4173. Siguiente acción, revisión visual del propietario.

## Abonos y servicio de alta

**27/12/2026 · main e1a8f9b · Abonos sin duplicados y servicio de alta, solo en local.** El [panel](infra/aws/piloto/invitados.js) conserva el UUID de un abono sin confirmar, consulta si llegó a registrarse y reintenta con el mismo identificador. La protección vive en la memoria de la página: tras recargar hay que revisar los últimos abonos antes de repetir. El [servicio de alta](infra/aws/servicio-alta.mjs) valida al titular y la invitación activa, evita duplicados y recupera fallos parciales. No está conectado al panel ni desplegado y le falta el adaptador de identidades de AWS.

Pasaron tests/aws.mjs, aws-preview.mjs, aws-cuenta.mjs (respuesta perdida, reintento, invitado en pausa y reanudación con saldo), aws-alta.mjs, inicio-vacio.mjs, cli.mjs, abvideos-mcp.mjs, agente-web.mjs y produccion-en-vivo.mjs. tests/aws-politicas.mjs está escrita, pero **no se ejecutó** por falta de PostgreSQL. Falla tests/director.mjs: busca la guía interna que la [ADR 028](docs/decisions/028-extension-agente-externo.md) retiró de la vista Agente, y por eso tampoco llega a sus comprobaciones del servidor. No se ejecutó la suite completa.

Sin operaciones en AWS, correos, gastos ni commit. Los cambios del panel no están publicados. Pendiente de autorización: un PostgreSQL portátil en .tools, el permiso de AWS para el servicio de alta y su despliegue. Siguiente acción, ejecutar tests/aws-politicas.mjs con ABVIDEOS_PG_BIN. Sin procesos nuevos activos.

## Traspaso anterior

**27/12/2026 · main e1a8f9b · [Traspaso a Cursor](TRASPASO_CURSOR.md).** Se documentaron el panel de preview 6lsilibdwj, el alta manual, las restricciones de permisos y las pruebas pendientes. Se revisaron Git, exclusiones de secretos, enlaces y diferencias. Sin cambios funcionales, pruebas de aplicación repetidas ni operaciones remotas durante el traspaso. Sin errores bloqueantes. No se encontraron psql ni Docker en PATH. Solo pruebas locales autorizadas para el invitado. Siguiente acción, repetir tests/aws-cuenta.mjs y ampliar los casos de pausa y abonos duplicados. Sin procesos nuevos activos. Cambios locales sin confirmar, incluidos archivos esenciales sin seguimiento.

## Último despliegue

**27/12/2026 · main e1a8f9b · Panel privado en preview 6lsilibdwj.** Publicados el panel y la migración de invitaciones, pausa de proyectos y abonos exclusivos del administrador. Backend READY y web 200. Se abrió Administración en Chrome del propietario con cero invitados y abonos. Registro público cerrado. El alta de identidad requiere un paso aparte por [CLI](infra/aws/alta-invitado.mjs). No se habilitó Connect ni se crearon cuentas. Sin producción ni gastos de IA. Pasaron tests/aws-cuenta.mjs (contrato SQL y API simulada en Chrome, tras corregir un espacio en la expresión de prueba), comprobaciones de sintaxis y enlaces. Sin suite completa ni prueba negativa real de abonos por decisión del propietario. No ejecutar pruebas en AWS sin nueva autorización. Siguiente paso local, probar las políticas en PostgreSQL aislado cuando esté disponible. Sin procesos nuevos activos ni commit. Ver [ADR 029](docs/decisions/029-piloto-aws.md).

## Antecedentes del piloto

**23/12/2026 · main e1a8f9b · Acceso por invitación en [preview](https://preview-b23q--web-abraham-abvideos.amplify.app/).** La CLI local y AWS Core principal confirmaron por STS la sesión de abraham_1 con despliegue-abraham-abvideos. IAM confirmó la confianza exclusiva con MFA. IAM confirmó la eliminación definitiva de operador-abraham-abvideos. Se verificó el rol por CLI tras la eliminación. Alta inicial comprobada por CLI en preview/source-upload. Se descartó la contraseña inicial y se solicitó un OTP real. IAM eliminó la política temporal de Connect antes del límite de 15 minutos. Tras un intervalo en que la lectura siguió funcionando, la consulta directa de la rama devolvió denegación de Connect. Se confirmó el ingreso de la cuenta verificada y la lectura inicial de la biblioteca vacía. En preview se guardó una sola versión de «Prueba AWS · Atardecer en Miraflores» y se reabrió desde Mis proyectos. Coincidieron el nombre, la ficha y el contenido de las cinco escenas con seis clips de un minuto en total. Amplify Basic en us-east-1 aplicó la migración de proyectos privados en 5ppyncxkjc y publicó el acceso en 4xyarl1djb. Sin cambios en producción.

Pasaron tests/aws.mjs, tests/aws-cuenta.mjs, tests/aws-preview.mjs y registro.mjs validar. En AWS, salud y web 200, lectura anónima 401 y /.env 403. La ruta de acceso dio 504 durante las pruebas y luego 400 con cuerpo vacío, igual que ambas rutas OTP. La CLI omitió el valor publicable en backend info. [Preview](infra/aws/preview.mjs) resuelve la única clave publicable activa de la rama verificada. No repetir activar. Sin procesos nuevos activos. Cambios sin confirmar.

**23/12/2026 · Primer ingreso confirmado.** Tras el primer intento fallido, el propietario completó el acceso. Se comprobó Mis proyectos en Chrome sin abrir Gmail, reenviar códigos ni recargar la pestaña. La sesión termina al recargar. La prueba real de guardado y reapertura pasó en la misma sesión. La interfaz reconstruye las escenas desde la ficha leída de AWS. No se probó una sesión nueva ni se renderizó video. Pendientes recuperación y aislamiento entre cuentas. Sin nuevas ejecuciones de pruebas locales en esta comprobación visual. Sin procesos nuevos. Cambios sin confirmar. Ver [ADR 029](docs/decisions/029-piloto-aws.md).

## Antecedentes

**23/12/2026 · main e1a8f9b · Permisos del backend aplicados.** IAM confirmó backend-abraham-abvideos y las cuatro políticas anteriores. No volver a solicitar estas cinco acciones. La comprobación preview.mjs devolvió sesión CLI vencida. Se verificó en IAM que el operador no tiene MFA y la excepción venció el 22/12. Falta resolver con el propietario la autenticación del operador, renovar la CLI desde el perfil indicado con el rol exclusivo y ejecutar preview.mjs antes de activar el backend según [ADR 029](docs/decisions/029-piloto-aws.md). No se alteró la confianza del rol ni se desplegó en ningún entorno. Último preview conocido 2n2es05tcb.

Pasaron node tests/aws.mjs, node tests/aws-cuenta.mjs con API simulada y node tests/aws-preview.mjs. Faltan migración real, OTP de correo e aislamiento con dos cuentas en AWS. Sin correos enviados ni cuentas creadas. Sin procesos nuevos activos. Archivos sin confirmar.

**21/12/2026 · main e1a8f9b · Preview publicado.** [Piloto](https://preview-b23q--web-abraham-abvideos.amplify.app/) en Amplify Basic, us-east-1. IAM confirmó cuatro políticas tras agregar etiqueta-abraham-abvideos. El operador registró la app y desplegó 2n2es05tcb solo en preview. Consola sin despliegues de producción. ListEnvironments denegado, corregido el control previo con GetEnvironment. Ver [ADR 029](docs/decisions/029-piloto-aws.md) antes de retomar. No recrear ni volver a pedir permisos ya aplicados.

Pasaron tests/aws.mjs, tests/aws-preview.mjs, registro.mjs validar, previo.mjs, preview.mjs y git diff --check. Se verificaron los cinco archivos por HTTPS en ambas direcciones y se descifró el paquete localmente con la llave correcta. .env devolvió 403, llave, api/inicio y admin devolvieron 404 en la versión. Prueba local de acceso, nueve pasos, vista móvil y exportación del plan. Sin pruebas de medios, MCP ni generación real. Sin procesos locales nuevos activos. Cambios sin confirmar.

Próximo paso, validar el planificador con el propietario y preparar registro por invitación con OTP y API remota aislada antes de habilitar invitados. La interfaz inicial es pública y los módulos del planificador están cifrados. Sin acceso a datos del estudio local. No desplegar producción ni generar gastos adicionales sin autorización.

**21/12/2026 · main e1a8f9b · CLI renovada y alta bloqueada.** Autenticación en el perfil solicitado con el operador, STS y ListApps correctos. El registro por API con roles existentes falló por falta de amplifygen3:TagResource. GetApp confirmó que la aplicación no existe. No se subió código. Pasaron node tests/aws.mjs, node infra/aws/registro.mjs validar y git diff --check. Sin pruebas de medios ni procesos nuevos activos. Cambios sin confirmar. Pendiente aplicar con administrador la declaración de etiquetado según autorización y continuar con la CLI del operador solo en preview. Ver [ADR 029](docs/decisions/029-piloto-aws.md).

**21/12/2026 · main e1a8f9b · Rol verificado tras aplicar las lecturas.** La consola permite iniciar la creación en us-east-1, pero no muestra el plan tras recargar. No se subieron archivos ni se registró la aplicación. Se probó [prepararRegistro](infra/aws/registro.mjs) sin red. Pasó node tests/aws.mjs. Sin pruebas de medios ni procesos locales activos, cambios sin confirmar. Pendiente resolver el canal de registro y confirmar Basic antes de publicar. Ver [ADR 029](docs/decisions/029-piloto-aws.md).

**21/12/2026 · main e1a8f9b · Lecturas aplicadas.** IAM confirmó la creación de [lectura-consola-abraham-abvideos](infra/aws/lectura-consola-abraham-abvideos.json) en despliegue-abraham-abvideos y mostró las tres políticas. Siguiente paso en el perfil solicitado, ingresar como operador, asumir el rol y verificar ListApps en us-east-1 y el plan Basic antes del registro según [ADR 029](docs/decisions/029-piloto-aws.md). Sin cambios adicionales de IAM autorizados. Pasaron node tests/aws.mjs y git diff --check. Sin pruebas de medios ni despliegue. Sin procesos locales activos. Cambios sin confirmar.

**21/12/2026 · main e1a8f9b · Registro de preview pendiente.** Se consultó el asistente de Amplify Gen 3 en us-east-1 con la sesión administrativa previa. Sin creación, carga ni publicación. Continuar en el perfil indicado únicamente con operador-abraham-abvideos y asumir despliegue-abraham-abvideos. Verificar identidad y plan Basic antes de registrar con los roles existentes y la etiqueta de [ADR 029](docs/decisions/029-piloto-aws.md). El paquete local carece de autenticación y API. Pasó node tests/aws.mjs (30 archivos). La prueba inicio-vacio falló al iniciar Chrome de pruebas en el entorno aislado. Sin procesos de prueba activos. Cambios sin confirmar.

**21/12/2026 · main e1a8f9b · Duración del rol actualizada.** Tras verificar perfil de Chrome, administrador y cuenta, se amplió el máximo de `despliegue-abraham-abvideos` de 1 a 12 horas con autorización. Al recargar, IAM mostró 12 horas tanto en Maximum session duration como en Sign-in duration. Sin cambios a permisos ni a la excepción temporal de MFA. Próximo paso al retomar el despliegue con el operador, verificar identidad y vigencia efectiva de la nueva sesión de CLI. AWS Core sigue sin identidad confirmada. Evitar solicitudes repetidas de acceso. Sin despliegue ni pruebas de aplicación en este ajuste de IAM. Sin procesos locales iniciados. Cambios locales sin confirmar.

## Conexión inicial

**21/12/2026 · main e1a8f9b · CLI conectada.** Se verificó el operador en Chrome y se asumió el rol de ABVideos. El primer intento abrió otra ventana y se canceló. El modo remoto fue rechazado por requerir una terminal. Se completó el flujo web con retorno a localhost en el perfil indicado. La CLI guardó la autorización pero terminó sin configuración. Se vinculó el rol esperado en la configuración local ignorada y STS confirmó la identidad.

**Verificación.** Pasaron node tests/aws.mjs y git diff --check. La prueba real de [previo](infra/aws/previo.mjs) devolvió 2, cuenta y rol correctos, aplicación inexistente. Sin pruebas de medios ni MCP en este cambio. Sin procesos activos, cambios sin confirmar. Siguiente paso, revalidar sesión y revisar Basic y costos antes de autorizar el registro. No publicar el paquete local. No copiar la carpeta de sesión.

## Preparación de permisos

**21/12/2026 · main e1a8f9b · IAM aplicado en consola.** El administrador autorizó ambos roles de ejecución y la política integrada de preview. Verificado en IAM. No crear una pila duplicada. Ver [ADR 029](docs/decisions/029-piloto-aws.md). Pasaron node tests/aws.mjs y node infra/aws/cli.mjs. El registro de la aplicación y la publicación no se ejecutaron. Sin pruebas de medios ni cambios de código. Documentación sin confirmar. Pendiente verificar la sesión de CLI con el rol, sin usar la identidad administradora.

## Verificaciones anteriores

**21/12/2026 · main e1a8f9b · Verificación administrativa.** La consola del perfil indicado muestra la cuenta correcta, una identidad IAM con AdministratorAccess sin límite de permisos configurado y ocho roles. De ABVideos solo existe el rol de consulta. Sin cambios remotos, pruebas de aplicación ni procesos nuevos. Documentación sin confirmar. Pendiente confirmar en el momento de aplicar los permisos mediante la consola y verificar el resultado. La excepción de MFA para asumir el rol vence el 22/12/2026 a las 10:26:49 UTC. No publicar la aplicación.

**21/12/2026 · main e1a8f9b · Fase 2 parcial.** AWS CLI 2.44.5 en .tools/aws sin instalación global. [Lanzador](infra/aws/cli.mjs) y [plantilla de permisos](infra/aws/permisos.mjs) documentados en [ADR 029](docs/decisions/029-piloto-aws.md). STS confirmó el rol correcto. GetApp confirmó que falta la aplicación. El rol no puede modificar IAM.

**Pruebas.** Tras bloqueo de red y error 1601 de Windows Installer se repitió con permisos de ejecución. Firma y hash comprobados. Pasaron node infra/aws/cli.mjs, node tests/aws.mjs y comprobación local de argumentos CloudFormation. Previo se detuvo por falta de credenciales locales. No se validó la plantilla en la nube ni se ejecutaron pruebas de medios o MCP. Sin procesos activos, cambios sin confirmar. Sin escrituras en AWS esta sesión.

**Siguiente paso.** El usuario autorizó instalar y preparar los permisos de despliegue. Se necesita sesión administradora autorizada para revisar y aplicar la plantilla IAM, luego iniciar la CLI con el rol y verificar STS. No publicar ni registrar la app todavía. Revisar la excepción temporal de MFA antes de habilitar escrituras.

## Conexión anterior

**21/12/2026 · main e1a8f9b · AWS Core con rol de consulta verificado.** Tras autorización expresa se habilitaron OAuth para AWS MCP y la excepción de MFA para el operador hasta el 22/12/2026 a las 10:26:49 UTC. Verificadas ambas políticas. Añadir otra conexión dejó activa la raíz. Al reconectar la principal, STS confirmó la cuenta esperada y el rol despliegue-abraham-abvideos. La interfaz mostró otra conexión sin verificar ni revocar. No usar raíz para desplegar.

**Siguiente paso.** Revalidar STS antes de operar. El rol solo consulta la aplicación prevista. Faltan CLI, revisión de Basic y costos y autorización de escrituras antes de desplegar. Tras el vencimiento se exige MFA para nuevas sesiones del rol. Sin cambios de código, pruebas locales de aplicación ni procesos iniciados. Cambios de documentación sin confirmar.

## Antecedentes de configuración IAM

**21/12/2026 · main e1a8f9b · Fase 2 parcial.** Autorizado IAM. AWS Core sigue como raíz. Se crearon usuario operador y rol de consulta con MFA y sufijo del proyecto. Primer CreateRole falló al no reconocer al usuario recién creado. Tras verificar GetUser se completó y se comprobaron confianza, permisos, duración, etiquetas y cero claves. Sin publicación ni llamadas de pago a IA.

Se reforzó [previo.mjs](infra/aws/previo.mjs). Pasó node tests/aws.mjs, incluidos rechazos de raíz y rol o cuenta incorrectos. La comprobación local se detuvo por ausencia de AWS CLI. No se repitieron las pruebas de medios ni MCP, sin cambios en esos módulos. Sin procesos activos de esta tarea. Cambios sin confirmar.

**Para continuar**, activar personalmente acceso de consola y MFA, cambiar al rol y verificar STS. La CLI local sigue ausente. Previo consulta solo la aplicación prevista. Pendientes prueba efectiva del rol, plan Basic, costos y autorización antes de habilitar escrituras de despliegue. Ver [ADR 029](docs/decisions/029-piloto-aws.md).

## Preparación anterior

**20/12/2026 · main e1a8f9b · [Piloto AWS](docs/decisions/029-piloto-aws.md).** Cambios sin confirmar junto al trabajo previo de Cursor. Se conserva el inicio local. Prueba aislada de estudio vacío con cero créditos, creación y reapertura. Se extrajeron sesión, voz de Windows e inventario web. Paquete local de 30 archivos, reglas de nombres, cuenta y estimación en [infra/aws](infra/aws/).

**Verificación.** 54 pruebas locales aprobadas en dos tandas, detalladas en la matriz del ADR. Windows bloqueó inicialmente Chrome y MCP dentro del entorno restringido. Pasaron al repetirlas con permisos para procesos de prueba. Se repitió tests/aws.mjs con las comprobaciones de costo. Sin procesos iniciados por esta tarea en ejecución. No se ejecutó la suite completa, el render de una hora, pruebas de IA real ni pruebas remotas.

**Próximo paso de la preparación local.** Continuar con la verificación de AWS descrita arriba. Mantener los cambios locales y grokbot/.

## Antecedente del agente externo

**20/12/2026 · Base main e1a8f9b (sin confirmar en Git).** Se implementó [ADR 028](docs/decisions/028-extension-agente-externo.md): ABVideos ahora funciona como **extensión visual y motor MCP/CLI subordinado al agente externo del usuario (Codex o Claude Code)**, con interacción bidireccional en vivo. Conservar `grokbot/`.

## Estado actual

- **Protocolo bidireccional (Fase 1):** tablas aditivas `decisiones_agente` y `pedidos_usuario` en [esquema.sql](prototypes/motor/esquema.sql); cuatro herramientas nuevas en [herramientas.mjs](prototypes/mcp/herramientas.mjs) y [operaciones.mjs](prototypes/estudio/operaciones.mjs) (`pedir_decision`, `consultar_decision`, `leer_pedidos_usuario`, `resolver_pedido_usuario`, llegando a 50 herramientas MCP); rutas web `/api/responder-decision`, `/api/crear-pedido-agente` y `/api/descartar-pedido-agente`; emisión SSE automática en `estado(p)`.
- **Centro de agente externo y subsecciones (Fase 2):** [centro-agente.js](prototypes/estudio/public/centro-agente.js) reemplazó la portada del Director IA interno en [agente.js](prototypes/estudio/public/agente.js). Incluye conexión MCP en 1 clic, prompt/comando copiables, tarjetas interactivas de clic en vivo por SSE, mapa del video y bandeja de pedidos. [asistencia.js](prototypes/estudio/public/asistencia.js) envía pedidos granulares con IDs exactos al buzón del agente externo (y conserva edición manual). [app.js](prototypes/estudio/public/app.js) y [conexion.js](prototypes/estudio/public/conexion.js) muestran un banner global en subsecciones cuando el agente espera respuesta. El Director IA interno quedó desactivado por defecto en [servidor.mjs](prototypes/estudio/servidor.mjs) para `lab==='estudio'`.
- **CLI local (Fase 3):** [prototypes/cli/abvideos.mjs](prototypes/cli/abvideos.mjs) (registrado en `bin` de [package.json](package.json)) con `proyectos`, `abrir`, `estado`, `pedidos`, `decision pedir`, `decision leer --esperar`, `tool`, `tools` e `init [carpeta]`.
- **Skill portable (Fase 4):** [skills/abvideos-director/SKILL.md](skills/abvideos-director/SKILL.md) con el flujo paso a paso (Formato primero → Estilo según formato → Duración → Público/Objetivo/Voz → Guion → Personajes → Escenas → Audio → Editor).

## Verificación y límites

Pasaron: `node tests/abvideos-mcp.mjs`, `node tests/cli.mjs`, `node --test tests/agente.mjs tests/credenciales.mjs`, `node tests/agente-web.mjs`, `node tests/secciones-web.mjs` y `node tests/editor-web.mjs`. Sin llamadas a proveedores de pago ni modificaciones fuera del repositorio. Capturas revisadas en escritorio y móvil (`assets/centro-externo-*.png`).

**Siguiente acción verificable.** Probar un recorrido real desde una carpeta externa inicializada con `node prototypes/cli/abvideos.mjs init <carpeta>` conectando Codex o Claude Code al estudio local, y decidir cuándo confirmar en Git los cambios acumulados sobre `e1a8f9b`.

---

## Antecedente (traspaso previo del 20/12/2026)

**20/12/2026 · Base main e1a8f9b.** Hay cambios locales de Cursor y Codex sin confirmar, incluidos archivos nuevos. Conservar grokbot. Revisar [Estado](docs/ESTADO_PROYECTO.md), [mapa](AGENTS.md), [ADR 027](docs/decisions/027-agente-subsecciones.md) y diferencias locales.

## Estado actual

El [estudio local](http://127.0.0.1:4173/#agente) quedó activo con PID 24424. Se verificaron los trabajos pendientes antes del reinicio y la portada respondió 200. Si la pestaña ya estaba abierta, recargar tras guardar el trabajo. No reiniciar con consultas u operaciones en curso.

El paso 7 permite pegar un guion de hasta 60 000 caracteres o construirlo con el Director IA desde una explicación libre. Hay revisión por partes, ajustes, recuperación de la versión previa y aprobación antes de Personajes. Se separan la intención, la puesta en escena y la narración. Las notas de dirección se muestran en la revisión. **Recuperación de borradores (20/12/2026):** el borrador de la guía de 9 pasos (formato, estilo, duración, público, objetivo, voz, guion/pedido, personajes y partes del taller) se guarda por proyecto en `localStorage` (`abvideos.guia.<id>`), se restaura automáticamente al recargar antes del plan y se limpia al confirmar/iniciar el plan. La disponibilidad local del Director se verificó sin consultas externas.

## Verificación y límites

Pasaron 13 pruebas con node --test tests/agente.mjs tests/credenciales.mjs, además de node tests/agente-web.mjs --muestras y node tests/director.mjs en Chrome. Se probaron el guion largo, el cambio entre las dos opciones, el borrador en dos partes, ajuste, recuperación y aprobación con IA simulada. No se repitieron MCP ni exportaciones. Sin errores pendientes en esas pruebas.

No se usaron proveedores de pago. La autorización anterior para una prueba real ya se consumió. No hay autorización para enviar otra consulta ni para el piloto fal.ai. Mantener las credenciales fuera de Git y del navegador. La edición visual cambia indicaciones para producción, sin generar medios nuevos.

**Siguiente comprobación propuesta.** Evaluar guardar aparte las notas visuales por escena y confirmar en Git los cambios locales cuando el usuario lo apruebe. La conciliación de cobros sigue pendiente antes de abrir a clientes.

---

## Registro de Cursor anterior a la nueva guía

**19/12/2026 · Entrevista del Agente como formulario de clic (sin confirmar en Git).** Las preguntas de la entrevista ya no son un formulario de campos. Cada pregunta aparece como burbuja del agente seguida de opciones pulsables (`.chip`), con la sugerida marcada y «Otra opción» cuando aplica. Las respuestas quedan como burbujas que se pueden tocar para cambiarlas, y al completar la ronda aparece «Listo.» con el botón Continuar. Los estilos de concepto también son chips. Código: `prototypes/estudio/public/agente.js` (`entrevistaChat`, `pintarEntrevista`, `elegirOpcion`, `volverPregunta`, `enviarCampo`), `public/agente.css` (estilos de chat al final) y `tests/agente-web.mjs`.

**Pruebas.** `npm.cmd run test:agente` pasó, incluidas las capturas nuevas `entrevista` y `entrevista-movil`. `node tests/director.mjs` pasó. `git diff --check` no reporta errores (solo advertencias de fin de línea CRLF). La prueba de la ruta bíblica ahora cambia la historia y la duración desde las burbujas respondidas. Las capturas se revisaron en escritorio y en móvil.

**Guía de pasos (19/12/2026, tarde).** La portada muestra «Paso X de 5» con la instrucción siguiente. Se actualiza al elegir estilo, al abrir el formato, al escribir la idea y al continuar en el chat. El chat del agente muestra «Paso X de N · fase» con lo que sigue (N es 5 en la ruta con plantilla y 6 en la entrevista). Código: `public/portada.js` (`pintarSiguiente`), `public/agente.js` (`guiaPaso`, `siguientePaso`) y `public/agente.css` (clase `.siguiente`). `npm.cmd run test:agente` pasó con las nuevas comprobaciones. Capturas en `assets/guia-paso-*.png`.

**Flujo minimalista secuencial (19/12/2026, tarde).** El inicio del Agente ahora divide la configuración en pasos de uno en uno: **Estilo → Formato (16:9, 9:16, Cine, Cuadrado) → Duración (chips rápidos `1`, `5`, `10`, `20`, `30`, `45 min` o minutos exactos) → Idea o guion → Producción**. Al elegir un formato pasa directo a duración, y los campos secundarios (idioma, público, voz, alcance, máximo por clip y personalización) quedan plegados bajo «Ajustes avanzados». Código: `prototypes/estudio/public/portada.js`, `public/agente.js`, `public/agente.css` y `tests/agente-web.mjs`. `npm.cmd run test:agente` y `node tests/director.mjs` pasaron.

**Pendiente de autorización.** No se confirmó ningún commit de este cambio; se decide al revisarlo. `grokbot/` sigue sin rastrear y no se modificó.

**Propuesta anterior.** Revisar en el navegador la entrevista con una persona real (escritorio y móvil) y decidir si la vista posterior al inicio (charla y tablero) también pasa a chat. Antes de cambiarla, preguntar.

---

**Antecedente (commit e1a8f9b).** **19/12/2026 · Fase 5 y gateway sobre 9619cef, en un commit posterior.** Codex dejó el trabajo sin confirmar. El usuario decidió confirmarlo en un solo commit tras verificarlo. Ese commit es el primero después de `9619cef`.

**Qué quedó.**
- **Fase 5 local del Editor** ([ADR 022](docs/decisions/022-analisis-editor.md)): detección de cortes y silencios, estimación de color, transcripción en español con voz de Windows, estéreo aproximado y comparación de variantes con aplicar, descartar o recuperar. La lluvia, la noche y el blanco y negro son simulaciones locales. El MCP tiene 46 herramientas.
- **Vercel AI Gateway** ([ADR 023](docs/decisions/023-gateway-piloto.md)): proveedor en Administración. Solo el servidor lee `AI_GATEWAY_API_KEY`.
- **Director IA** ([ADR 025](docs/decisions/025-director-ia.md)): DeepSeek V4.1 Flash vía Vercel, restringido a Fireworks. Consumió una sola consulta real de US$ 0,00037785. Tope de 5, 10 o 20 consultas por proyecto, con reserva antes del envío. Falta conciliar cobros con el saldo del SaaS antes de abrirlo a terceros.
- **Piloto de fal.ai** ([ADR 023](docs/decisions/023-gateway-piloto.md), sección «Envío autorizado»): con autorización expresa, se envió una vez la muestra de Belén de 5 s a 480p, con estimación de US$ 0,30. El servicio devolvió resultado en unos 45 segundos. Se revisó un cuadro: aparece lluvia y se conservan la estrella, las luces, los edificios y el encuadre. La salida mide 852×478 y 4,71 s. No se conoce el costo cobrado; confirmarlo en la cuenta de fal.ai.
- **`.env`**: con `icacls` se verificó que solo tienen acceso SYSTEM, Administradores y el usuario. Está excluido en Git y en `.cursorignore`. Ningún archivo rastreado contiene claves. Sigue en texto plano.
- **Sección Agente**: seis estilos, duración por intervalos, onboarding de cinco pasos y referencias compactas. Cuatro estilos siguen con ilustraciones, no con muestras de video.

**Pruebas de esta verificación.** `tests/editor-analisis.mjs`, `tests/director.mjs`, `tests/credenciales.mjs`, `npm.cmd run test:agente`, `npm.cmd run test:editor`, `npm.cmd test` (MCP), `npm.cmd run test:motor` y `npm.cmd run test:analisis`. Todas pasaron. `git diff --check` limpio. No se ejecutó `tests/codex.mjs` porque `codex.exe` no está en el PATH.

**Lo que no se repitió ni se gastó.** Sin nuevas consultas al Director IA, sin más envíos a fal.ai y sin generación de la fase 5 con IA real.

**Pendiente de autorización.** Fase 5 con IA real (generación externa y envío de material), nuevas consultas al Director, y la conciliación de cobros.

**Hallazgos abiertos.** `public/produccion.js` calcula un total parcial si faltan voz o imágenes. `secuencia.mjs` usa acuarela 16:9 con anime 9:16. `servidor.mjs` exige narración en el montaje local aunque la ficha diga «Sin voz». Revisar con el usuario antes de conectar modelos.

**Próximo paso verificable.** Revisar en la cuenta de fal.ai el cobro real de la prueba de Belén. Después, decidir si se corrige la diferencia de resolución (852×478 frente a 854×480) antes de cualquier otra prueba.

---

**Archivo histórico de Cursor.** Las instrucciones de reanudación y tareas vigentes están arriba.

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
