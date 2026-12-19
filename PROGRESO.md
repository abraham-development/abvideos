# ABVideos · Traspaso de desarrollo

**19/12/2026 · Fase 5 y gateway sobre 9619cef, en un commit posterior.** Codex dejó el trabajo sin confirmar. El usuario decidió confirmarlo en un solo commit tras verificarlo. Ese commit es el primero después de `9619cef`.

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
