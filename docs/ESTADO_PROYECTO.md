# Estado al 31 de diciembre de 2026

**31/12/2026 · main sobre b005a52.** [Hostinger y Dokploy](decisions/038-hostinger.md). Preparación local del contenedor, cuentas y medios persistentes, integraciones externas con reserva de créditos, título HyperFrames y entrega. Grokbuilt publicará el código y el propietario desplegará. Quedan por verificar la imagen Linux y el VPS, los clientes desde otra red y los servicios de pago. Tailscale privado activo sin publicación.

**30/12/2026 · main · Fase 7 aprobada para guardar en local sobre 95093eb.** [Editor para agentes](decisions/037-editor-agentes.md) con decisiones y vista previa en vivo, panel de cuenta y administración. [Funnel](decisions/036-ensayo-funnel-minipc.md) recibió 500 MB en 125 bloques y se comprobó su cierre. Codex conectó por el relé desde la mini PC. El propietario confirmó la pantalla de acceso desde datos móviles. Falta la verificación de Codex en otra computadora.

**29/12/2026 · main f07c651 · Fase 5 aprobada y confirmada en local. Fase 6 en revisión.** Revisadas las rutas web y MCP, con sesiones por origen, cuerpos acotados, límites por cuenta y cierre de descargas tras revocar. Solo laboratorios locales. [Hallazgos](decisions/035-revision-seguridad-minipc.md).

**29/12/2026 · main e2dfd56 · Fase 4 aprobada y confirmada en local. Fase 5 en revisión.** MCP por HTTP, tokens por cuenta y conexión desde Mi cuenta. Importación, recorte, actualización en vivo y exportación privada probados con dos cuentas ficticias. Codex y Claude Code conectaron en localhost. Ver [ADR 034](decisions/034-mcp-http-minipc.md).

**29/12/2026 · main c97b5d5 · Fase 3 aprobada y confirmada en local. Fase 4 en revisión.** Origen HTTPS configurable, entregas con sesión, cuotas de carga y cola, comprobación de disco y registros mínimos. Solo laboratorios locales. Ver [ADR 033](decisions/033-origen-y-limites-minipc.md).

**28/12/2026 · main 9442710 · Fase 2 aprobada y confirmada localmente. Fase 3 en revisión.** Panel del titular en /admin con invitaciones, abonos idempotentes, uso de medios, trabajos, pausa, reanudación y recuperación. Migración probada con una copia sintética. Sin base real, AWS ni túneles. Ver [ADR 032](decisions/032-invitados-minipc.md).

**28/12/2026 · main 61d9c11 · Fase 1 aprobada y confirmada localmente. Fase 2 en revisión.** Cuentas por invitación, recuperación, sesión y control de rutas en modo servidor. El modo local habitual conserva su comportamiento. Ver [ADR 031](decisions/031-cuentas-minipc.md). Solo laboratorios temporales. Sin túnel ni cuentas reales.

**28/12/2026 · main 4221850 · Mini PC, fase 1 en revisión local.** Propietario explícito, alta transaccional de organizaciones, contextos y avisos aislados y dos turnos globales. Ver [plan](PLAN_SERVIDOR_MINIPC.md) y [prueba](../tests/servidor-aislamiento.mjs). Sin acceso externo. HyperFrames instalado de forma independiente.

**28/12/2026 · main · Piloto en AWS desmontado.** Por decisión del propietario se eliminó la app `web-abraham-abvideos` en Amplify Gen 3 (`us-east-1`) y los 3 roles IAM de ABVideos (más 2 roles `AFCR-*`). Verificado: 0 apps en Amplify Gen 3 y solo roles internos de AWS en IAM. Siguiente dirección: servir el estudio completo desde la mini PC local para los invitados.

**28/12/2026 · main 4a316a1 · Inicio con barra lateral, espacio de trabajo y panel de administración en preview v9o2fsecjp.** El piloto abre en Inicio (cuenta conectada, rol, proyectos y créditos o invitados). Crear o abrir un proyecto entra al espacio de trabajo (Escenas, Guion, Personajes) sin pasos obligatorios; la guía solo se abre desde Agente. El titular cuenta con Panel de administración (Invitados y créditos, Modelos, Proveedores, Comparar y Consumo) compartido con el estudio local (`panel-datos.js`, `panel-ia.js`) y migración `20261227184500_panel_ia.sql` (`panel_ia` y `pruebas_panel` exclusivas del titular, costos simulados). Los archivos publicados llevan versión en el nombre y `preview.mjs` verifica lo publicado con y sin compresión. Flujo acordado: revisión en local, commit en `main` sin GitHub y despliegue a preview solo a pedido. Producción sin cambios. Ver [PROGRESO.md](../PROGRESO.md) y [ADR 029](decisions/029-piloto-aws.md).

**27/12/2026 · main e1a8f9b · Administración en preview 6lsilibdwj.** Panel del propietario y migración de invitaciones, pausas y abonos publicados. Sesión del propietario verificada en Chrome. Sin invitados ni abonos reales. Alta de autenticación separada por CLI, sin registro abierto. Pruebas de invitado solo locales por decisión del propietario. Ver [ADR 029](decisions/029-piloto-aws.md).

**27/12/2026 · main e1a8f9b · Aislamiento de lectura verificado en preview.** Dos cuentas sintéticas guardaron y leyeron sus proyectos por separado. Cada consulta cruzada por ID devolvió cero filas. Ambas bajas verificadas y política temporal retirada. Ver [ADR 029](decisions/029-piloto-aws.md).

**27/12/2026 · main e1a8f9b · Sesión real verificada en preview.** Tras la recuperación de contraseña, se reinició Chrome con restauración de pestañas. La nueva ventana mostró Mis proyectos y la sesión guardada de la misma cuenta sin pedir credenciales. Se abrió Prueba AWS · Atardecer en Miraflores con cinco escenas, seis clips, 9:16 y un minuto. Sin editar ni duplicar el proyecto.

**26/12/2026 · main e1a8f9b · Sesión persistente.** Se renovó el rol limitado y se publicó z4qqv1rwc8 (archivos de acceso versionados tras una carga incompleta de 3n8lu411xo) en preview. Los cuatro archivos públicos modificados coinciden por HTTPS con el paquete local. Pasaron tests/aws.mjs, tests/aws-preview.mjs y tests/aws-cuenta.mjs con API simulada y reinicio real de Chrome aislado. Se corrigió una carrera al mostrar el formulario durante la carga. Sin cambios en producción, sin procesos nuevos activos ni commit. Ver [ADR 029](decisions/029-piloto-aws.md).

**23/12/2026 · main e1a8f9b · Acceso por invitación en [preview](https://preview-b23q--web-abraham-abvideos.amplify.app/).** La CLI local y AWS Core principal confirmaron por STS la sesión de abraham_1 con despliegue-abraham-abvideos. IAM confirmó la confianza exclusiva con MFA. IAM confirmó la eliminación definitiva de operador-abraham-abvideos. Se verificó el rol por CLI tras la eliminación. Alta inicial comprobada por CLI en preview/source-upload. Se descartó la contraseña inicial y se solicitó un OTP real. IAM eliminó la política temporal de Connect antes del límite de 15 minutos. Tras un intervalo en que la lectura siguió funcionando, la consulta directa de la rama devolvió denegación de Connect. Se confirmó el ingreso de la cuenta verificada y la lectura inicial de la biblioteca vacía. En preview se guardó una sola versión de «Prueba AWS · Atardecer en Miraflores» y se reabrió desde Mis proyectos. Coincidieron el nombre, la ficha y el contenido de las cinco escenas con seis clips de un minuto en total. Amplify Basic en us-east-1 aplicó la migración de proyectos privados en 5ppyncxkjc y publicó el acceso en 4xyarl1djb. Sin cambios en producción.

**Autenticación en preparación.** Formulario de invitación, OTP, recuperación y proyectos privados con migración PostgreSQL en infra/aws/piloto. Prueba de interfaz simulada correcta. AWS rechazó UpdateApp al intentar activar el backend desde el operador. Sigue vigente el piloto con llave local.

**Primer preview en Amplify Basic.** Aplicación web-abraham-abvideos en us-east-1, despliegue 2n2es05tcb confirmado por CLI y consola. Producción vacía. El piloto permite preparar y descargar un plan de escenas con un guion propio. El acceso al contenido depende de un archivo local. Faltan identidad por invitación, OTP, API remota, almacenamiento y generación. Ver [ADR 029](decisions/029-piloto-aws.md).

**Registro bloqueado por etiquetado.** La CLI se renovó desde el operador y STS confirmó el rol. CreateApp devolvió AccessDeniedException para amplifygen3:TagResource sobre la aplicación. GetApp confirmó que no existe. Se preparó la corrección local. No se publicaron archivos.

**Lecturas de Amplify.** Con el rol asumido desde el operador en us-east-1, desapareció la denegación de ListApps. La consola todavía muestra un error al consultar el plan. Se probó localmente la preparación de CreateApp con roles existentes. Registro pendiente.

**Sesión de despliegue.** Se amplió el máximo del rol de 1 a 12 horas. IAM confirmó 12 horas en ambos campos de duración al recargar. Falta comprobar la vigencia efectiva de la próxima conexión de la CLI y de AWS Core.

**AWS Core y permisos de preview.** STS verificó la CLI local 2.44.5 con el rol exclusivo. Excepción temporal de MFA hasta el 22/12/2026 a las 10:26:49 UTC. Roles y política de prueba creados en IAM. Amplify confirmó que todavía no existe la aplicación en us-east-1.

**Preparación del piloto AWS ([ADR 029](decisions/029-piloto-aws.md)).** Inicio vacío optativo, separación de sesión y voz locales, inventario web, validaciones de cuenta y costos.

**Reconfiguración hacia extensión visual para agentes externos ([ADR 028](decisions/028-extension-agente-externo.md)).** ABVideos pasó a operar como estudio visual, motor de producción y puente **MCP + CLI** subordinado al agente externo del usuario (**Codex** o **Claude Code**). Se retiró el chat Director IA interno de la UI principal y se reemplazó la sección Agente por un centro de conexión con tarjetas interactivas bidireccionales (`pedir_decision` / `consultar_decision`), buzón de pedidos granulares desde las cinco subsecciones (`leer_pedidos_usuario` / `resolver_pedido_usuario`), CLI local ([abvideos.mjs](../prototypes/cli/abvideos.mjs)) con `init` y `--esperar`, y skill portable ([SKILL.md](../skills/abvideos-director/SKILL.md)). Total actual: 50 herramientas MCP locales sin gasto externo.

El paso 7 anterior ofrecía «Tengo un guion» y «Ayúdame a construir mi guion». La redacción con IA admite correcciones por parte, edición manual y aprobación antes de Personajes. El límite de texto del plan es de 60 000 caracteres.

El [Agente y sus subsecciones](decisions/027-agente-subsecciones.md) comparten la navegación y la edición por selección. La guía tiene nueve pasos. Admite respuestas escritas junto con las opciones interactivas y pregunta por personajes después del guion. El Director requiere confirmación de uso y la propuesta se revisa antes de aplicar. Se verificó con transporte simulado.

La [guía interactiva](decisions/026-formato-primero.md) filtra los estilos por formato. En vertical se ofrecen únicamente Shorts y Reels, Marketing y ventas y Estilo libre. Las cinco herramientas muestran avances del borrador durante la guía. Se confirma la duración antes de público, objetivo, voz y guion. La última pantalla es el plan. La portada inicia únicamente la guía de nueve pasos. Las entrevistas antiguas se pueden retomar desde su fase guardada.

El [Director IA](decisions/025-director-ia.md) está disponible bajo demanda en el onboarding. Se validó una consulta real con una idea inventada. Los cambios de ficha requieren intervención humana.

La [guía del Agente](decisions/024-agente-guiado.md) conservó la caja de chat e introdujo seis estilos, intervalos con ajuste exacto, sugerencias, ficha reversible y narración continua. Al continuar, la configuración se pliega y puede reabrirse desde el chat. Se mantiene la entrevista clásica.

Se agregó [Vercel AI Gateway y un piloto manual de edición con fal.ai](decisions/023-gateway-piloto.md). Con autorización expresa se envió una sola vez la muestra de Belén de 5 s a 480p. El resultado conserva la escena y añade lluvia. Queda pendiente confirmar el cobro real en la cuenta. Cualquier generación adicional requiere nueva autorización.

**Fase 5 en curso.** El [análisis local del Editor](decisions/022-analisis-editor.md) detecta cortes y silencios, estima color, transcribe voz en español y permite comparar efectos simulados por intervalo. Codex detectó 46 herramientas de ABVideos. Las tres nuevas permiten solicitar análisis, consultar resultados y resolver propuestas. La generación externa sigue desactivada.

El [MCP local de producción](decisions/017-mcp-produccion.md) expone 46 herramientas de la API de ABVideos, incluidas las siete del [Editor](decisions/021-instrucciones-mcp-editor.md). Se implementó el recorrido local de las [cinco fases](product/CONEXION_AGENTES_FASES.md) con créditos simulados. Codex descubrió las herramientas y dos clientes de prueba completaron el traspaso. Claude Code detectó la configuración y espera aprobación. Quedan pendientes el traspaso entre aplicaciones reales y la activación autorizada de proveedores.

El [Editor](decisions/020-vista-editor.md) reemplazó Historial en el menú y conserva «Versiones y exportaciones». Guion, Personajes y Audio mantienen [vistas propias](decisions/016-secciones-estudio.md). Se corrigió la interpretación de subtítulos y peticiones de análisis, se protegieron los tramos ante órdenes ambiguas y se vinculó la confirmación parcial a la selección revisada.

Se prepararon [dos muestras de 10 s en fase de guion](product/muestras/00-Guia.md) con prompts y estimaciones. Están pendientes de generación. Las tarjetas aún muestran los clips locales de 5 y 6 s.

Para retomar el desarrollo, consulta el [traspaso de la última sesión](../PROGRESO.md) y el [mapa del repositorio](../AGENTS.md).

La [portada del agente](decisions/015-portada-plantillas.md) ofrece dos muestras locales con reproducción manual, selección de plantilla y una pregunta de aclaración cuando las reglas locales detectan ambigüedad. Sin consumo de proveedores.

El [ensayo de IA en el estudio](decisions/009-ensayo-estudio.md) permite descargar un plan por escena y montar El faro de arena con medios guardados. El plan incluye [cotización por escena](decisions/010-cotizacion-escenas.md) y consulta bajo demanda de [estimación de cuenta en fal.ai](decisions/011-estimacion-fal-escenas.md) sin enviar el guion. Cola del SDK simulada, generación externa desactivada y sin gastos.

|Fase|Resultado y límite|
|---|---|
|0|Carpeta inicialmente vacía, Git inicializado en main. Herramientas del equipo y permisos en [Entorno](ENTORNO.md).|
|1|Dependencias y configuración locales. CLI de prueba reconoce tres servidores. REA 2/2. Navegación, captura y tiempos aprobados. Codex temporal 13 operaciones. Reabrir la sesión habitual.|
|2|Matriz documental y recorridos en research/magiclight. Sin automatización del servicio ni validación autenticada.|
|3|Motor incremental y sincronización especificados. Se comprobó el montaje de muestras locales en la continuación.|
|4|Comparativa de candidatos y tarifas fechada. Faltan pruebas nativas, autorizaciones, cuotas por cuenta y revisión contractual final.|
|5|Arquitectura y ADR propuestos. Seguridad, licencias y privacidad pendientes de validación de implementación y revisión legal.|
|6|Contratos de datos y duración definidos. Se probaron medios breves y reanudación local. Falta validar duraciones largas.|
|7|Memoria de personajes, eventos y protocolo de evaluación definidos. Consistencia aún sin medir.|
|8|Calculadora local verificada para siete duraciones y tres modalidades. No hay costos de inferencia medidos.|
|9|Propuestos créditos y escenarios comerciales desde Perú. Sin precios finales, contratación ni cobros.|
|10|Mapa de pantallas, identidad provisional y criterios de accesibilidad definidos. Editor local probado en la continuación.|
|11|PRD, alcance MVP y secuencia de validación listos para decisión. Sin producción autorizada.|

## Continuación
El 18/12/2026 se ejecutaron tres etapas locales autorizadas sin gasto.

- [Primer ensayo de medios](ENSAYO_AUDIOVISUAL.md). Seis escenas, 38,33 s y una corrección selectiva comprobada.
- [Núcleo persistente](NUCLEO_LOCAL.md). Proyectos, membresías, revisiones, cola, saldos y proveedores simulados. Pasaron 14 pruebas. Se verificó el corte de un trabajador después de cobrar sin duplicar el gasto simulado al recuperar. La edición reutilizó 11 de 12 recursos. Se eligió [SQLite para este ensayo](decisions/003-nucleo-local.md).

- [Estudio web local](ESTUDIO_WEB.md). Proyectos, creación por plantilla o guion, edición de escenas, personajes, audio, presupuesto simulado, seguimiento, vista previa y descarga MP4 y SRT. Se exportaron seis escenas de 35,07 s en total. Se verificaron la edición selectiva, la cancelación y la recuperación tras reiniciar. [ADR 004](decisions/004-estudio-local.md).

Se compararon [fal, OpenRouter y Replicate](decisions/005-agregadores.md) con tarifas públicas. Se propone fal para el primer ensayo ilustrado con usuarios adultos. OpenRouter directo puede convenir con más animación. No hubo integración ni consumo.

Como ampliación autorizada del paso 3, el [panel de administración de IA](PANEL_IA.md) ya permite operar con dos proveedores iniciales y diez opciones simuladas. Tarifas, créditos, límites y margen se guardan por organización. Pruebas económicas y exportaciones comparten los topes del día y del mes. Se comprobaron 20 pruebas del motor y el panel, dos flujos web y la conservación del proyecto original. Ver [ADR 006](decisions/006-panel-simulado.md). No hay credenciales reales, pagos ni conexiones con modelos externos.

El 18/12/2026 se autorizó [conectar fal.ai únicamente para consultas sin gasto](decisions/007-fal-consulta.md). La clave se autenticó en el servicio de estimación. FLUX Dev devolvió una tarifa incompleta. El resto del panel y la generación se mantienen simulados.

Se realizó el [piloto gratuito en fal Agent](decisions/008-piloto-fal.md) con permiso para enviar descripciones de la historia y usar hasta 12 imágenes y 2 videos gratuitos. Se usaron 7 imágenes y 2 videos. Montaje local de 35,07 s, con dos versiones MP4 y SRT. El estudio sigue en simulación y la API sigue limitada a cotizaciones.

Después se añadió la [cotización por escena sin red](decisions/010-cotizacion-escenas.md) y la [estimación de precios de fal.ai para el plan](decisions/011-estimacion-fal-escenas.md). El plan separa el costo del proveedor en USD de los créditos internos, permite alternar entre tarifas simuladas y estimación real de cuenta sin enviar el guion, y bloquea el envío ante cualquier tarifa pendiente. MiniMax H3 Max devolvió US$ 0,40 por clip de 5 s a 768P y FLUX.2 Klein 4B devolvió `not_supported`, por lo que permanece pendiente.

Se incorporaron [ElevenLabs y APIMART](decisions/012-elevenlabs-apimart.md) como candidatos. Con autorización, se agregaron al panel simulado con tarifas públicas fechadas: 4 proveedores y 14 modelos. Sin cuentas, claves ni envíos.

Se añadió el [panel de usuario «Mi cuenta»](decisions/013-panel-usuario.md) en `/cuenta`. Incluye proyectos con archivo no destructivo, videos, créditos por exportación, preferencias para proyectos nuevos, descarga de datos y ayuda. Es un perfil local sin inicio de sesión. PowerShell 7.6.9 nunca estuvo instalado en Windows. Venía dentro del paquete de Codex (`OpenAI.CodexPrimaryRuntime`) y solo estaba en el PATH de sus terminales. Ahora `voz.ps1` también funciona con el Windows PowerShell 5.1 del sistema y conserva las claves de caché. Se verificó una exportación de un proyecto nuevo sin PowerShell 7.

El proyecto pasó a ser la base de la aplicación. Dentro de cada proyecto están Agente, Escenas, Guion, Personajes, Audio e Historial. El [agente director](decisions/014-agente-director.md) entrevista, propone ideas y organiza videos de hasta 60 minutos en escenas, clips y tomas con las plantillas general y bíblica. Compone prompts en inglés y valida continuidad y reglas. Escribe en las mismas revisiones que el editor manual, así que la persona puede tomar el control y volver al agente cuando quiera. El agente es simulado: no hay modelo de lenguaje real, envíos ni gasto.

El 19/12/2026 el usuario aprobó empezar el [Editor de video](product/EDITOR_VIDEO.md) por la fase 1. Se implementó el [montaje por pistas y los recursos del proyecto](decisions/018-montaje-recursos.md). Se pueden importar MP4 H.264 con AAC, PNG, JPEG, WAV, MP3 y SRT, o armar el montaje desde una exportación anterior. Luego se divide, mueve, recorta y ajusta el volumen sin repetir cuadros, con vínculos y transiciones. Los originales quedan intactos y el motor rechaza recursos de otro proyecto. Después se hizo la fase 2: la [vista previa y la exportación del montaje](decisions/019-salida-montaje.md) con FFmpeg, con capas, disoluciones centradas en el corte, fundidos, mezcla con volúmenes, subtítulos, piezas en caché y miniaturas. Exportar una hora tardó 10 minutos. Reexportarla tras cambiar un volumen, 84 s. La fase 3 agregó la [vista del Editor](decisions/020-vista-editor.md), que reemplaza a Historial en el menú. Incluye tira de miniaturas, selección por arrastre o teclado, pistas desplegables, herramientas por clip, vista previa, exportación, deshacer y rehacer, y la restauración de un tramo de algunas pistas. Versiones y exportaciones se abre desde su cabecera. Con la fase 4 quedó completa la primera entrega local. El Editor [interpreta instrucciones en español sin IA](decisions/021-instrucciones-mcp-editor.md): pregunta cuando falta un dato y deja pendiente lo que requiere generación. Además, expone siete herramientas MCP sobre la misma API. A mano, por instrucción y por MCP se obtiene el mismo montaje. El análisis local de la fase 5 ya está disponible. El envío a servicios externos y la CLI (fase 6) requieren autorización aparte.

El resto del paso 4 del [plan](PLAN_IMPLEMENTACION.md) requiere autorización, presupuesto, derechos y condiciones aprobadas. Mantener bloqueadas la implementación integral, los gastos, la nube, otros envíos y el lanzamiento hasta autorización expresa.

Los riesgos principales siguen siendo deriva de identidad y voz, costo de reintentos, límites de proveedores, términos por modelo y licencias multimedia. El laboratorio no demuestra calidad de video ni rentabilidad.
