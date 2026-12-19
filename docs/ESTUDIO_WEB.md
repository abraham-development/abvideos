# Estudio web local de ABVideos

## Secciones del proyecto

Abre [Guion](http://127.0.0.1:4173/#guion) para escribir desde el índice de escenas. [Personajes](http://127.0.0.1:4173/#personajes) permite editar y asignar fichas sin salir de la página. En [Audio](http://127.0.0.1:4173/#audio) selecciona la escena para escuchar el ritmo. En [Editor](http://127.0.0.1:4173/#editor) importa videos, imágenes, audio y subtítulos, o parte de la última exportación, y edita el montaje por pistas con vista previa del tramo seleccionado ([ADR 020](decisions/020-vista-editor.md)). También puedes escribir lo que quieres, por ejemplo «suaviza el corte del segundo 14» ([ADR 021](decisions/021-instrucciones-mcp-editor.md)), o pedírselo a Codex o Claude Code por MCP en un proyecto compartido. Desde su cabecera, [Versiones y exportaciones](http://127.0.0.1:4173/#historial) muestra cada versión antes de restaurarla y permite ver y descargar las exportaciones.

Guion y Audio se guardan automáticamente. En Personajes guarda o descarta la ficha pendiente. Los enlaces abren el proyecto activo en este navegador. Ver [ADR 016](decisions/016-secciones-estudio.md).

Paso 3 del laboratorio, 18 de diciembre de 2026. Permite probar el recorrido desde un texto hasta un MP4 en una computadora de confianza. La historia, las ilustraciones y el sonido se procesan en el equipo. Los créditos son ficticios.

## Elegir una plantilla

Abre **Proyectos → Nuevo proyecto → Con el agente director**. Pulsa ▶ para ver una muestra y activa el sonido si quieres oír la narración. **Usar plantilla** añade la etiqueta al compositor. Quitarla con × vuelve al modo automático. El agente interpreta la idea al enviar y pregunta si detecta ambigüedad. Si prefieres recibir sugerencias, envía el cuadro vacío sin etiqueta. Consulta la [preparación de las muestras locales](decisions/015-portada-plantillas.md) si faltan en otro equipo.

## Abrir y probar

En **Proyectos → Nuevo proyecto → Crear y revisar plan de IA**, abre cada escena para elegir entre una imagen o una imagen con clip. Guarda el JSON antes de cerrar. Incluye tu texto. Para proyectos existentes entra por **Exportar → Revisar plan de IA**. Cada escena muestra el costo del proveedor en USD y los créditos internos con tarifas simuladas o mediante **Precios de fal.ai** (sin enviar el guion). Si falta una tarifa o fal no admite su estimación, aparece **Costo pendiente** y el envío queda bloqueado. Ver [ADR 010](decisions/010-cotizacion-escenas.md) y [ADR 011](decisions/011-estimacion-fal-escenas.md).

En **El faro de arena**, elige **Ensayar con archivos guardados → Montar ensayo**. Se reutilizan imágenes y clips del piloto en este equipo. La voz y los subtítulos siguen el guion actual. El [ensayo](decisions/009-ensayo-estudio.md) funciona sin consumir saldo de fal.

Desde la raíz del proyecto ya preparado en Windows, ejecutar `npm.cmd start` o `node prototypes/estudio/servidor.mjs` y abrir [el estudio](http://127.0.0.1:4173/). Si el servicio ya está activo basta con abrir el enlace. Mantener una sola instancia. Para detener una instancia iniciada en la terminal, esperar a que termine el montaje y usar Ctrl+C.

La voz de Windows (SAPI) se genera con `prototypes/faro/voz.ps1`. El estudio usa PowerShell 7 si está en el PATH y, si no, el Windows PowerShell 5.1 del sistema con `-ExecutionPolicy RemoteSigned` solo para ese proceso. Las directivas de grupo siguen prevaleciendo. Ambos producen las mismas claves de caché (`node tests/voz.mjs`). Se usaron Node 26.13.1, PowerShell 7 o 5.1, SAPI de Windows en español, Chrome for Testing, Playwright y FFmpeg con FFprobe del [entorno local](ENTORNO.md). El inicio no instala ni descarga herramientas. Los [binarios del ensayo](ENSAYO_AUDIOVISUAL.md) y los datos locales se excluyen de Git.

1. Reproduce **El faro de arena**. Si ya existe un montaje de esa revisión verás la duración real. En un borrador, el signo ≈ indica el tiempo aproximado y se escucha solo la voz.
2. En **Proyectos → Nuevo proyecto**, escribe un título y elige cómo empezar. **Con el agente director** abre la sección **Agente**: una caja donde cuentas tu idea y eliges la plantilla opcional, duración (5 a 50 minutos) y agente. Luego entrevista, propone ideas, arma la ficha con presupuesto, organiza escenas y clips, ayuda a definir la biblia visual y revisa cada clip antes de entregar prompts y narración ([ADR 014](decisions/014-agente-director.md)). **Usar mi guion** reparte el texto pegado en clips (una línea en blanco entre clips). **Partir de una idea** usa una plantilla fija de tres clips. **Editar mis videos** abre el Editor vacío para importar archivos propios. Un proyecto admite hasta 720 clips en 120 escenas y 60 000 caracteres de narración. Las secciones del proyecto (Agente, Escenas, Guion, Personajes, Audio y Editor) editan las mismas revisiones: puedes pasar del agente al trabajo manual y volver cuando quieras. En Escenas, **Tomas** abre la dirección del clip actual.
3. Usa **Guion** para corregir el relato completo o elige una miniatura para cambiar una escena. Desde los tres puntos puedes reordenar o duplicar escenas. Espera a que aparezca **Guardado**. Si un texto no pasa la validación, corrígelo o descarta el cambio pendiente. **Editor → Versiones y exportaciones** permite recuperar una revisión anterior completa o solo el montaje. El Editor también recupera un tramo de algunas pistas.
4. En **Personajes**, registra el nombre, la descripción y el color. Asigna la ficha a cada escena. El color de la capa cambia en los planos con una figura. **Regenerar imagen** permite elegir entre ocho composiciones dibujadas por código y variar detalles. La descripción guía ajustes limitados. El estudio no interpreta texto libre mediante IA.
5. Pulsa **Escuchar** y ajusta el ritmo en **Audio**. Puedes activar la música y los subtítulos incrustados. La mezcla se realiza al exportar. El archivo SRT se entrega también por separado.
6. Pulsa **Exportar**, revisa la estimación y fija un máximo. La cotización vence en cinco minutos. Al confirmar, puedes seguir editando, consultar el progreso o cancelar. La reserva sin utilizar vuelve al saldo. Los recursos ya procesados pueden haber consumido créditos simulados. Vuelve a **Editor → Versiones y exportaciones** para descargar el MP4 y los subtítulos.
7. Pulsa el avatar o abre **Mis proyectos → Mi cuenta** para entrar en [Mi cuenta](http://127.0.0.1:4173/cuenta). Ahí puedes renombrar, duplicar, archivar y restaurar proyectos, ver y descargar todos los videos, revisar los créditos por exportación, fijar tus preferencias para proyectos nuevos y descargar tus datos. Ver [ADR 013](decisions/013-panel-usuario.md).

## Muestra local
En `entregas/el-faro-de-arena-estudio.mp4` y `entregas/el-faro-de-arena-estudio.srt` se conserva la primera exportación de esta interfaz. El montaje de seis escenas dura 35,07 segundos, con 1052 cuadros a 30 fps, H.264 de 1280 × 720 y audio AAC estéreo a 48 kHz. Se comprobó la misma duración de audio y video con FFprobe. La voz disponible fue Microsoft Helena de España. La muestra anterior de 38,33 segundos tiene otras pausas y se conserva aparte.

El simulador registró 44 créditos sobre 1000 iniciales. No se realizaron pagos. La huella SHA-256 del MP4 permite comprobar la copia local.

```text
d3ed856a22e6e4c6851a27e12d8491c4a582b097df5e3febb8fdf7b5b380cf49
```

## Pruebas realizadas
Ejecutar `node tests/estudio.mjs` desde la raíz. Usa puertos temporales, una base separada y una historia ficticia. Las capturas y la descarga quedan en `.tools/estudio/e2e-*`. La [decisión técnica](decisions/004-estudio-local.md) reúne fuentes y alcance.

|Prueba|Resultado observado el 18/12/2026|
|---|---|
|Proyectos, guion, personaje y escenas|Se creó una historia, se cambió la ilustración, se insertó y movió una escena, se recuperó el texto al recargar y se restauró una revisión. Se rechazó una narración sin palabras y se pudo descartar el cambio. La narración vacía se admite mientras se construye y bloquea la exportación.|
|Agente director|`node tests/agente-web.mjs` crea un proyecto con el agente, recorre la entrevista bíblica, la ficha, la estructura, la biblia, la edición de un clip y la entrega, alterna con Personajes, Escenas y Guion, y descarga prompts, narración, hojas y JSON, a 1366 y 390 px.|
|Presupuesto, audio y medios|Se rechazó un tope insuficiente. Se probó la preescucha, la descarga de un MP4 de 5,90 s, la igualdad de su huella con la del servidor, la lectura del SRT con tildes, la respuesta parcial HTTP 206 y la reproducción.|
|Edición selectiva|Al corregir una narración se reutilizaron 5 de 6 recursos simulados, con consumo de 2 créditos. Los segmentos de las otras dos escenas conservaron las huellas de audio y video.|
|Cancelación y recuperación|Se canceló un segundo relato creado desde una idea y se verificó la liberación de reservas. Se cerró el servidor tras confirmar otro montaje y se volvió a abrir la misma base. Repetir el pedido devolvió el mismo trabajo y se completó una sola salida.|
|Interfaz y accesibilidad básica|Se corrigió el recorte del guion gráfico en portátiles. Se revisaron las seis tarjetas a 1280 × 720, la altura a 1366 × 768 y el ancho a 320 y 390 px. Se comprobó el uso de Tab, Intro, Escape y espacio. Faltan pruebas con lectores de pantalla y usuarios.|
|Límites de acceso|Se rechazó un origen ajeno con HTTP 403 y el acceso a la configuración de Git con 404. En el recorrido no se detectaron solicitudes de la página a servicios externos ni excepciones de JavaScript.|
|Mi cuenta|`node tests/cuenta-web.mjs` recorre preferencias, creación con valores predeterminados, renombrado, duplicado, archivo y restauración, reproducción y descarga del video de ensayo, créditos por exportación, descarga de datos, Tab e Intro, y anchos de 1366, 390 y 320 px.|

En la primera prueba de reinicio, el cliente intentó usar una conexión HTTP cerrada y recibió ECONNRESET. La prueba ahora abre otro puerto y una conexión nueva para comprobar la persistencia por separado. No demuestra reconexión automática de una pestaña abierta. En la inspección con DevTools fue necesario repetir una apertura por tiempo de espera. Se verificó el estudio local con Playwright y DevTools. También pasaron `node tests/codex.mjs`, `node tests/mcp.mjs`, `node --test tests/motor.mjs` (14 pruebas), `node tests/faro.mjs` y `node tests/costos.mjs`.

## Qué queda pendiente
Este perfil está disponible para quien acceda al servicio en el equipo. Usar solo material propio de prueba. Las bases quedan en `.tools/motor/estudio` y los medios, textos y cachés en `.tools/faro`, sin purga automática. No compartir el puerto ni publicar esos directorios.

La cobertura de [RF01 a RF13](product/REQUISITOS_FUNCIONALES.md) es parcial. Quedan pendientes cuentas reales y autorización web, comparación de guiones generativos, continuidad de personajes, voz latinoamericana, edición independiente de tiempos de subtítulos, enlaces privados con vencimiento, conciliación con proveedores reales y pruebas de 3 a 5 minutos. Las licencias y la calidad comercial siguen sin validar. Cualquier gasto, integración externa o despliegue requiere autorización.
