# 029 · Piloto privado en AWS

20 de diciembre de 2026 · [Plan de ocho fases](https://chatgpt.com/space/page_8a7b20a21594819188f3c3b0fbd9177d). Primer despliegue de prueba el 21 de diciembre.

## Reintentos y alta automática · 27/12/2026

Cambios locales sin publicar. Si un abono queda sin respuesta, el [panel](../../infra/aws/piloto/invitados.js) consulta su UUID y lo reutiliza al reintentar. La clave primaria de abonos impide el duplicado. El UUID pendiente no se guarda al recargar la página.

El [servicio de alta](../../infra/aws/servicio-alta.mjs) está pensado para un servidor. Consulta con el JWT de quien llama, de modo que PostgreSQL decide si es el titular y qué invitación puede leer. Solo crea la identidad con invitación activa, descarta la contraseña aleatoria y comprueba el resultado con una lectura posterior. Dos altas simultáneas se agrupan solo dentro del mismo proceso. Entre procesos depende de que el proveedor rechace correos repetidos, lo que falta comprobar en AWS. Falta el adaptador de identidades: requiere decidir el alojamiento y un permiso acotado. El registro público sigue cerrado.

[aws-alta](../../tests/aws-alta.mjs) prueba el servicio con dobles. [aws-politicas](../../tests/aws-politicas.mjs) ejecuta las migraciones en un PostgreSQL desechable con funciones auth simuladas. Se omite si ABVIDEOS_PG_BIN no está definido y no acepta direcciones remotas. Aún no se ha ejecutado.

## Administración de invitados · 27/12/2026

Preview 6lsilibdwj aplicó [panel privado](../../infra/aws/piloto/migrations/20261227061000_panel_privado.sql). En el piloto existía un solo propietario de proyectos. La migración fija su ID una vez y exige además correo verificado coincidente con el resumen del titular. Sin propietario único no se inicializa el administrador. Para una base nueva o producción se debe preparar el alta explícita del administrador por ID verificado. No modificar la migración aplicada.

El [panel](../../infra/aws/piloto/invitados.js) registra el correo, permite abonar, pausar o reanudar el acceso a proyectos y revisar los últimos diez abonos. Las políticas de PostgreSQL conservan la separación por propietario. Solo el titular puede insertar abonos. No hay permisos de modificación o borrado de abonos para el cliente. UUID único por formulario y suma de abonos sin vencimiento. No hay débitos, generación de pago ni reservas. Pausar bloquea nuevas lecturas y guardados, sin cerrar la sesión ni retirar contenido ya cargado.

Para un invitado real, registrar su correo en el panel. Con autorización específica y Connect temporal en preview/source-upload, usar `node infra/aws/alta-invitado.mjs --preview` con ABVIDEOS_AWS_CUENTA configurada y el mismo correo. La [CLI](../../infra/aws/alta-invitado.mjs) crea la identidad por separado con contraseña aleatoria descartada. Retirar el permiso y comprobar denegación. El invitado usa «Activar mi invitación» para recibir el OTP y elegir su contraseña. El panel no envía correo ni crea identidades de AWS. La CLI no consulta la invitación, el acceso a proyectos sí la exige.

La [prueba local](../../tests/aws-cuenta.mjs) revisa el texto SQL y simula la API con Chrome. No ejecuta PostgreSQL. El usuario eligió solo pruebas locales adicionales. No ejecutar altas reales. Si hay nueva autorización, el modo --permisos-con-limpieza de la prueba de aislamiento usa un usuario sin invitación y exige rechazo por permisos al intentar abonar. No sustituye probar un invitado activo. Para repetir el flujo histórico con dos usuarios ahora se requieren invitaciones de prueba preregistradas y ABVIDEOS_PRUEBA_UUID. La baja de identidades no elimina las invitaciones.

## Aislamiento de lectura · 27/12/2026

La [prueba opcional](../../tests/aws-aislamiento.mjs) se ejecuta con `node tests/aws-aislamiento.mjs --preview-con-limpieza` únicamente con autorización nueva, cuenta configurada y Connect temporal limitado a preview/source-upload. Retirar la política al terminar y verificar la denegación tras la propagación. La CLI administra cuentas y el cliente de ABVideos usa sesiones independientes sin persistencia para las operaciones de proyectos.

Ambas bibliotecas empezaron vacías. Cada cuenta guardó un proyecto, listó solo el propio, recuperó su plan completo y obtuvo cero filas al consultar el ID contrario. Se verificó la ausencia de ambas cuentas. La eliminación de proyectos depende de [ON DELETE CASCADE](../../infra/aws/piloto/migrations/20261221181016_proyectos_privados.sql), sin recuento administrativo posterior. No se ensayó escritura cruzada.

## Sesión persistente · 26/12/2026

**27/12/2026 · main e1a8f9b · Sesión real verificada en preview.** Tras la recuperación de contraseña, se reinició Chrome con restauración de pestañas. La nueva ventana mostró Mis proyectos y la sesión guardada de la misma cuenta sin pedir credenciales. Se abrió Prueba AWS · Atardecer en Miraflores con cinco escenas, seis clips, 9:16 y un minuto. Sin editar ni duplicar el proyecto.

Publicado en preview con z4qqv1rwc8 (archivos de acceso versionados tras una carga incompleta de 3n8lu411xo), sin migraciones nuevas.

El piloto usa el [modo de token de Amplify](https://docs.aws.amazon.com/amplify/latest/userguide/backend-auth-sessions.html) entre hosts distintos. La opción de recordar el equipo conserva en localStorage la sesión de autenticación por backend. No persiste contraseña, OTP ni JWT de datos. Scripts del mismo origen pueden leerla. Mantener la CSP restrictiva. Se valida con get-session antes de listar proyectos. Al desmarcar la opción solo se conserva en memoria. Cerrar sesión elimina la copia local y solicita la revocación en AWS. La sesión previa en memoria requiere un nuevo ingreso.

## Antecedentes · 23/12/2026

**23/12/2026 · main e1a8f9b · Acceso por invitación en [preview](https://preview-b23q--web-abraham-abvideos.amplify.app/).** La CLI local y AWS Core principal confirmaron por STS la sesión de abraham_1 con despliegue-abraham-abvideos. IAM confirmó la confianza exclusiva con MFA. IAM confirmó la eliminación definitiva de operador-abraham-abvideos. Se verificó el rol por CLI tras la eliminación. Alta inicial comprobada por CLI en preview/source-upload. Se descartó la contraseña inicial y se solicitó un OTP real. IAM eliminó la política temporal de Connect antes del límite de 15 minutos. Tras un intervalo en que la lectura siguió funcionando, la consulta directa de la rama devolvió denegación de Connect. Se confirmó el ingreso de la cuenta verificada y la lectura inicial de la biblioteca vacía. En preview se guardó una sola versión de «Prueba AWS · Atardecer en Miraflores» y se reabrió desde Mis proyectos. Coincidieron el nombre, la ficha y el contenido de las cinco escenas con seis clips de un minuto en total. Amplify Basic en us-east-1 aplicó la migración de proyectos privados en 5ppyncxkjc y publicó el acceso en 4xyarl1djb. Sin cambios en producción.

La validación local exige el ARN de la sesión esperada del rol. Para renovar la CLI usar el rol desde el perfil de Chrome indicado por el propietario. El paquete solo usa configuración publicable de source-upload. Si backend info omite el identificador y el valor, se requiere una única clave publicable activa y se comprueba su identificador antes de empaquetar. El acceso anónimo a proyectos devolvió 401. Falta probar OTP real y aislamiento entre invitados.

## Historial previo a la activación

### Preparación del backend en preview

**23/12/2026.** El propietario autorizó las cinco acciones de permisosBackend. IAM confirmó la política integrada backend-abraham-abvideos junto a las cuatro anteriores. No repetir su creación. La sesión CLI venció. Se verificaron la condición MFA del rol, la excepción vencida y la ausencia de dispositivos asignados al operador. Mantener la confianza sin cambios salvo autorización nueva. La [guía de AWS sobre MFA](https://docs.aws.amazon.com/IAM/latest/UserGuide/id_credentials_mfa_enable_virtual.html) explica el registro del dispositivo. Verificar el ARN con preview.mjs antes de activar.

El operador recibió AccessDenied para UpdateApp al ejecutar `node infra/aws/preview.mjs activar`. No se creó despliegue. La función permisosBackend de permisos.mjs prepara las acciones propuestas por separado. UpdateApp tiene alcance de aplicación, también permite cambiar configuración web. Las demás acciones solo consultan la rama source-upload de preview y su configuración publicable o enumeran ramas de preview. No se solicita Connect ni acceso administrativo a datos. No instalar esta política sin autorización.

El flujo previsto usa `activar` para aplicar el [backend](../../infra/aws/piloto/amplify.jsonc) y la [migración](../../infra/aws/piloto/migrations/20261221181016_proyectos_privados.sql) conservando la interfaz con llave. Comprobar el resultado real y el estado de la rama antes de `node infra/aws/preview.mjs publicar-acceso`. Este último obtiene la URL y clave publicable de la rama mediante backend info. No imprimir la respuesta. Sustituye la interfaz con llave por un cliente web sin secretos. El cliente es público y las políticas de filas protegen los proyectos. El antiguo comando desplegar se bloquea para evitar eliminar el backend. No usar --allow-destroy.

El alta abierta está deshabilitada. Según la [guía de usuarios de AWS](https://docs.aws.amazon.com/amplify/latest/userguide/backend-users.html), las invitaciones se preparan con una cuenta y contraseña aleatoria desconocida y se activan con recuperación. Las rutas de [restablecimiento por OTP](https://better-auth.com/docs/plugins/email-otp) están implementadas en el cliente pero sin validar en el servicio de AWS. No confundir la prueba simulada con la entrega de correo real. El primer usuario y dos cuentas de prueba para validar el aislamiento requieren autorización y acceso administrativo independiente. No otorgar Connect al operador como parte de la actualización. 

Se confirmó Basic en la consola. IAM agregó únicamente la política integrada etiqueta-abraham-abvideos con la declaración EtiquetaProyecto de permisos.mjs. El operador registró web-abraham-abvideos con los roles existentes y la etiqueta Project=abraham-abvideos. La CLI del operador desplegó el [piloto](https://preview-b23q--web-abraham-abvideos.amplify.app/) en preview. La [versión inicial](https://2n2es05tcb--web-abraham-abvideos.amplify.app/) se conserva para comparación. El identificador del despliegue y los nombres de los entornos los asigna Amplify. Producción no tiene despliegues. No repetir el alta ni aplicar la plantilla completa.

El acceso inicial es público. Solo se sirven la pantalla de acceso, sus estilos, logotipo, lector y el paquete cifrado con AES-GCM. La llave binaria local .tools/aws/acceso-preview.abv no se envía ni se versiona. Quien tenga una copia puede abrir esta versión. No hay revocación individual ni cuentas en este piloto. Usar solo guiones de prueba. El planificador integra módulos de plantillas, producción, modelo y tarifas en el navegador. No enviar la llave por chat, no habilitar invitados todavía y no desplegar el servidor local. Falta implementar autenticación, autorización y persistencia aislada por usuario en AWS.

Con ABVIDEOS_AWS_CUENTA en el proceso y sesión de operador vigente, verificar con `node infra/aws/previo.mjs` y `node infra/aws/preview.mjs`. Si ListEnvironments se deniega, el control consulta preview directamente. Probar con `node tests/aws.mjs` y `node tests/aws-preview.mjs`. Solo con autorización para una nueva versión, `node infra/aws/preview.mjs desplegar` envía la carpeta public aislada. Verificar el estado de la versión antes de reintentar. No se necesita la sesión administrativa para este flujo. Conservar el archivo de acceso en almacenamiento privado y no sobrescribirlo.

## Punto de partida

**Registro del 21/12/2026.** Usar `node infra/aws/registro.mjs validar` sin red y `node infra/aws/registro.mjs registrar` solo tras comprobar la sesión y autorización. Se usa el modelo oficial de la CLI local bajo un nombre separado para invocar CreateApp directamente, con los roles existentes en modo SCOPED. El primer intento confirmó que [TagResource](https://docs.aws.amazon.com/service-authorization/latest/reference/list_amplifygen3.html) es necesario para la etiqueta incluso al crear la app. La nueva declaración EtiquetaProyecto está preparada en permisos.mjs. No aplicar la plantilla entera ni omitir la etiqueta. Comprobar el resultado con previo.mjs antes de cualquier reintento.

### Consola del operador · 21/12/2026

**Resultado desde el operador.** Amplify mostró Create app sin la denegación de ListApps. El error de carga del plan persistió al recargar y no identifica otra acción concreta. No inferir el plan de esta cuenta por el valor predeterminado. La [guía de AWS](https://docs.aws.amazon.com/amplify/latest/userguide/migrate-app.html) advierte que crear desde la consola puede publicar directamente en producción. El [preparador local](../../infra/aws/registro.mjs) genera exclusivamente los parámetros de CreateApp, sin código, con los dos roles existentes en modo SCOPED. No hace llamadas a AWS.

**Actualización.** El propietario autorizó ambas lecturas. IAM confirmó la creación manual de lectura-consola-abraham-abvideos en despliegue-abraham-abvideos junto a consulta y preview. No duplicar la política. Falta comprobar el acceso efectivo desde el operador.

Se verificó el rol de despliegue asumido por el operador. El máximo de sesión y la duración de inicio ya figuran en 12 horas. La consola denegó [ListApps](https://docs.aws.amazon.com/service-authorization/latest/reference/list_amplifygen3.html) y no pudo mostrar el [plan actual](https://docs.aws.amazon.com/amplify/latest/userguide/pricing.html). Esto no demuestra que GetApp esté bloqueado. La [propuesta de lectura](../../infra/aws/lectura-consola-abraham-abvideos.json) está separada de la plantilla y no se instala automáticamente. ListApps muestra otras aplicaciones de la región y [GetCurrentPlanDetails](https://docs.aws.amazon.com/service-authorization/latest/reference/list_user-subscriptions.html) permite consultar detalles de planes de la cuenta. Ninguna acción admite restringirse al ARN de ABVideos. No concede cambios de plan ni acceso a instrumentos de pago.

### CLI y permisos de prueba · 21/12/2026

CLI autenticada mediante el navegador del perfil solicitado. El lanzador muestra la URL de inicio para abrirla en esa sesión y recibe la respuesta en localhost. Tratar el enlace y la caché como privados. STS confirmó el rol y la cuenta. El control previo distingue aplicación encontrada (0), error (1) y aplicación inexistente (2). El código 2 no autoriza crear recursos.

**Actualización posterior a la aprobación del propietario.** Los roles web-preview-abraham-abvideos y web-production-abraham-abvideos se crearon en la consola IAM con la etiqueta del proyecto y sin políticas de datos. Cada uno confía en Amplify solo para su cuenta y entorno. Se agregó preview-abraham-abvideos al rol de Codex, conservando consulta-abraham-abvideos. IAM no mostró errores ni advertencias. La aplicación sigue sin publicar. Los pasos de CloudFormation descritos abajo son referencia del diseño inicial. No aplicar la plantilla encima de recursos ya existentes ni asumir que CloudFormation los administra.

STS confirmó el rol de consulta. GetApp devolvió ResourceNotFoundException para web-abraham-abvideos en us-east-1. Aún no se ha creado la aplicación. El rol de Codex carece de permisos para alterar IAM.

- [AWS CLI](https://docs.aws.amazon.com/cli/latest/userguide/getting-started-install.html) 2.44.5 extraída con msiexec /a en .tools/aws/cli-2.44.5. MSI oficial con firma válida de Amazon Web Services, Inc. y SHA-256 `3356561D3FACB30AE64CFC1A4765C3AAE331AD7B8DC778EFC1888917A8B6B9BF`. El [lanzador local](../../infra/aws/cli.mjs) valida el ejecutable, aísla configuración y caché en .tools/aws/sesion y evita importar credenciales ambientales. No compartir esa carpeta, subirla ni copiarla a la aplicación. Comprobar con `node infra/aws/cli.mjs`.
- Con ABVIDEOS_AWS_CUENTA definido en el proceso, `node infra/aws/permisos.mjs` genera .tools/aws/permisos-abraham-abvideos.json. Revisar el cambio en CloudFormation en us-east-1 con un administrador autorizado, nombre permisos-abraham-abvideos y etiqueta Project=abraham-abvideos. Comprobar que el rol esté todavía limitado al operador y las dos identidades propuestas no existan. La plantilla requiere CAPABILITY_NAMED_IAM. No concede administración IAM al rol. No ejecutar con raíz. Validar el conjunto de cambios antes de aplicar.
- La plantilla prepara dos [roles para Amplify](https://docs.aws.amazon.com/amplify/latest/userguide/add-IAM-roles.html) sin permisos de datos, uno para cada entorno obligatorio. Autoriza pasar solo esos roles al servicio. Registrar por CreateApp con ambos roles en modo SCOPED y etiqueta del proyecto. Evitar el aprovisionamiento automático de roles por la CLI. Solo preview admite nuevos despliegues. Las [operaciones de carga](https://docs.aws.amazon.com/service-authorization/latest/reference/list_amplifygen3.html) requieren alcance regional sin ARN de aplicación. Los permisos de [inicio de sesión local](https://docs.aws.amazon.com/aws-managed-policy/latest/reference/SignInLocalDevelopmentAccess.html) cubren clientes OAuth públicos. No publicar el estudio sin controles de acceso y autorización.
- Tras aplicar IAM, iniciar `node infra/aws/cli.mjs login` en terminal privada con el rol del piloto. Verificar con `node infra/aws/previo.mjs`. OAuth de AWS Core y sesión local son independientes. Antes de crear la aplicación, la última consulta puede indicar que aún no existe. La prueba local de formato de la solicitud de CloudFormation no valida los recursos en AWS.

Estado vigente al 21/12/2026. El propietario autorizó una excepción de MFA de 24 horas para asumir el rol únicamente desde operador-abraham-abvideos. La condición DateLessThan vence el 22/12/2026 a las 10:26:49 UTC. La regla de MFA original permanece. Se habilitaron AuthorizeOAuth2Access y CreateOAuth2Token exclusivamente para [AWS MCP](https://docs.aws.amazon.com/agent-toolkit/latest/userguide/oauth-authentication.html). Se verificaron las políticas y STS confirmó la identidad del rol tras reconectar la cuenta principal. Verificar siempre la identidad antes de actuar. No se revocaron otras conexiones.

Segunda verificación del 21/12/2026 tras autorización de IAM. Se crearon operador-abraham-abvideos y despliegue-abraham-abvideos, ambos con Project=abraham-abvideos. El rol solo confía en ese usuario con [MFA](https://docs.aws.amazon.com/IAM/latest/UserGuide/id_credentials_mfa_configure-api-require.html), máximo una hora. La política integrada consulta-abraham-abvideos permite [GetApp, GetEnvironment y GetDeployment](https://docs.aws.amazon.com/service-authorization/latest/reference/list_amplifygen3.html) para web-abraham-abvideos en us-east-1 y su entorno preview. No permite publicar ni enumerar otras aplicaciones. La política integrada forma parte del rol.

El propietario debe habilitar personalmente el acceso de consola y asignar MFA al operador desde IAM. No registrar contraseñas, códigos ni semillas. Iniciar sesión como operador y cambiar al rol. Verificar la identidad efectiva por separado en AWS Core y en la CLI. Crear el rol no sustituye la sesión raíz. La comprobación previa consulta solo la aplicación prevista, que aún no se ha creado en este trabajo.

Actualización del 21/12/2026. AWS Core confirmó mediante STS que coincide la cuenta solicitada. La conexión corresponde a la identidad raíz. GetRole devolvió NoSuchEntity para el nombre propuesto. El catálogo regional confirmó Amplify, Batch, Fargate y S3 en us-east-1. Quedan por validar la consola, las cuotas y Basic. No se modificó la cuenta.

Aplicar las [recomendaciones de AWS sobre la cuenta raíz](https://docs.aws.amazon.com/IAM/latest/UserGuide/root-user-best-practices.html). Se propone una sesión temporal del rol despliegue-abraham-abvideos sin claves permanentes. El control local de identidad en previo.mjs no modifica ni restringe el conector. Validar la confianza y los permisos antes de crear el rol. El [despliegue Gen 3](https://docs.aws.amazon.com/amplify/latest/userguide/deploy-with-ai-agents.html) requiere la CLI local y acceso a los archivos del proyecto.

El piloto comienza con un administrador y sin datos importados. El modo de prueba local se activa con el quinto argumento de iniciar, `{inicioVacio:true}`, y un laboratorio nuevo. Conserva proyectos y saldos existentes. La sesión local sigue siendo de confianza y escucha solo en loopback. Nunca exponer ese servidor a Internet.

El [inventario](../../prototypes/estudio/archivos-web.mjs) es compartido por el servidor y el [empaquetador](../../infra/aws/paquete.mjs). Desde la raíz, `node tests/aws.mjs` produce un directorio nuevo en .tools/aws con la interfaz para inspección. Rechaza archivos fuera de la lista, enlaces de archivo y algunos patrones de credenciales. Este filtro no sustituye la revisión de secretos. El paquete no contiene la API, la autenticación ni las rutas especiales /cuenta y /admin del servidor. No publicarlo por separado.

## Matriz de paridad

|Área|Evidencia local en tests/|Verificación pendiente en AWS|
|---|---|---|
|Inicio y cuenta|inicio-vacio.mjs, cuenta.mjs|Registro invitado, confirmación de contraseña, OTP inicial y recuperación. Aislar dos usuarios.|
|Escenas, guion, personajes y audio|agente.mjs, secciones-web.mjs|Guardar y volver a abrir las revisiones en PostgreSQL. Probar narración en Linux sin enviar datos a IA de pago.|
|Agentes y CLI|abvideos-mcp.mjs, codex.mjs, mcp.mjs, cli.mjs|OAuth individual, MCP remoto con cuatro clientes, revocación y acceso cruzado denegado.|
|Editor y versiones|editor-agentes.mjs, editor-web.mjs, editor-instrucciones.mjs|Importar desde S3 privado, editar un clip, restaurar un tramo y verificar concurrencia.|
|Análisis y MP4|editor-analisis.mjs, editor-salida.mjs|Sustituir transcripción local, probar FFmpeg en Batch, descargar tras desconexión y probar recuperación.|
|Créditos y proveedores|motor.mjs, credenciales.mjs|Validar límite global mensual cero, reservas por usuario y proyecto, saldo acumulable y permisos de administración. Pruebas simuladas hasta autorización de consumo.|

## Secuencia de salida

1. Conservar el inicio local predeterminado y las pruebas de referencia. Se separaron la [sesión local](../../prototypes/estudio/sesion-local.mjs) y la [voz de Windows](../../prototypes/estudio/voz-windows.mjs). Quedan SQL directo, disco, procesos hijos y transporte local en el prototipo. Sustituirlos en los adaptadores remotos antes de declarar paridad.
2. Conectar [AWS Core y Agent Toolkit](https://aws.amazon.com/es/products/developer-tools/agent-toolkit-for-aws/) con sesión temporal limitada al proyecto. Verificar identidad STS contra la cuenta completa indicada por el propietario y la consola del perfil elegido. Si hay CLI, [previo.mjs](../../infra/aws/previo.mjs) compara con ABVIDEOS_AWS_CUENTA en el entorno del proceso. Nunca imprimir credenciales. Verificar región, cuotas y permisos antes de crear recursos.
3. Revisar el inventario y la reversión. Sufijo obligatorio `-abraham-abvideos`, una etiqueta propia `Project=abraham-abvideos`. Documentar identificadores automáticos y recursos que no acepten etiquetas. Confirmar gastos antes de crear infraestructura. Probar acceso privado y autenticación de [Amplify Basic](https://aws.amazon.com/amplify/pricing/) antes de elegir Cognito.
4. Crear persistencia y API con autorización por usuario. Usar almacenamiento privado y conservar originales necesarios para reeditar. Ensayar restauración.
5. Aplicar reservas atómicas y bloqueo de pagos a todos los canales. El administrador asigna créditos a cada invitado.
6. Validar Codex, Claude Code, Cursor y Antigravity por separado con la API común.
7. Medir costo y calidad de un MP4 corto. Limitar concurrencia inicial a un trabajo. Ampliar a video largo solo tras medir.
8. Verificar el recorrido del propietario y la reversión al paquete anterior sin eliminar datos. Habilitar de uno a cinco invitados progresivamente.

## Presupuesto preliminar

El [cálculo local](../../infra/aws/costos.mjs) usa [Fargate Linux x86 en Virginia del Norte](https://aws.amazon.com/fargate/pricing/) como referencia al 20/12/2026. Con 4 vCPU y 8 GB, para 0, 30 y 120 trabajos mensuales de 900 segundos facturados se estiman US$0, US$1,48 y US$5,92 de CPU y memoria. Falta cotizar S3, ECR, red, IPv4, registros, API, secretos, respaldos e impuestos. El objetivo de US$5 adicionales no limita la factura. No cambiar de plan automáticamente.
