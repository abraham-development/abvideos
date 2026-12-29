# Plan · La mini PC como servidor de ABVideos

28 de diciembre de 2026. Base: `main` 4b19a44. Escrito para que Codex lo ejecute. Fase 1 aprobada en 61d9c11. Fase 2 aprobada en 9442710. Fase 3 aprobada en c97b5d5. Fase 4 aprobada en e2dfd56. Fase 5 aprobada en f07c651. Fase 6 en revisión local. Las demás fases siguen pendientes.

## Objetivo

Los invitados entran por HTTPS al estudio completo que corre en la mini PC del propietario, cada uno con su cuenta y sus proyectos. Además conectan su propio Claude Code o Codex, desde su computadora y sin instalar ABVideos. En el flujo de edición, el invitado importa un clip, comparte su proyecto, pide el cambio en lenguaje natural y lo revisa en el Editor antes de previsualizar o exportar. La referencia a Higgsfield describe la experiencia de dirigir cambios por instrucciones. La regeneración visual por IA requiere definir un alcance aparte.

Reemplaza al piloto en AWS, que ya se eliminó. No recrear nada en AWS ni ejecutar `infra/aws/`. Sirve solo como referencia de diseño.

## Reglas de trabajo

- Avanzar por fases y en orden. Cada fase termina con sus pruebas en verde y una revisión del propietario en local. Después de su aprobación, commit en `main`. Sin GitHub.
- **No abrir el estudio a internet antes de aprobar la fase 6.** Hoy cualquiera que llegue al puerto entra como administrador.
- `npm start` debe seguir funcionando igual que hoy. El modo servidor se activa aparte con `ABVIDEOS_SERVIDOR=1`.
- Desarrollar y probar con laboratorios temporales (`iniciar('nombre-'+randomUUID(),0,…)`). Nunca con `.tools/motor/estudio/motor.sqlite`, que tiene los proyectos reales.
- Requieren autorización expresa del propietario en el momento: abrir el túnel, crear tareas de Windows, cambiar la energía del equipo, instalar programas, usar IA de pago y crear cuentas reales.
- Sin dependencias nuevas si Node lo resuelve. `node:crypto` y `node:sqlite` bastan para cuentas y tokens.
- Seguir las demás reglas de [AGENTS.md](../AGENTS.md).

## Qué se encontró en el código

Leído el 28/12/2026. Verificar antes de cambiar.

|Hecho|Dónde|Consecuencia|
|---|---|---|
|El motor separa todos los datos por `org` y comprueba el rol en cada llamada.|`prototypes/motor/motor.mjs`, `esquema.sql`|Una organización por invitado aprovecha el aislamiento existente.|
|El servidor crea una sola sesión al arrancar. `org`, `ses`, `autor`, `editor`, `produccion`, `agente` y `guiaIA` quedan fijos para todas las solicitudes.|`iniciar()` en `prototypes/estudio/servidor.mjs`|Hace falta un contexto por organización, elegido en cada solicitud.|
|`SELECT org FROM organizaciones LIMIT 1` no tiene orden.|`prototypes/estudio/sesion-local.mjs`|**Al haber más organizaciones, el propietario podría abrir la de un invitado.** Resolver antes de crear la segunda.|
|Las colas viven en memoria: montaje (1), Editor (1 exportación y 1 vista previa) y análisis (1). Las miniaturas y `/api/escuchar` corren aparte.|`servidor.mjs`, `editor.mjs`, `ensayos-editor.mjs`|No existe un límite global. Con un contexto por invitado, las colas se multiplicarían.|
|`operacionesEditor` pasa a «espera» los trabajos en curso de su `org` al construirse.|`editor.mjs`|Crear cada contexto una sola vez, nunca por solicitud.|
|Solo se aceptan `Host` y `Origin` iguales a `127.0.0.1:puerto`, y los enlaces de entrega usan esa dirección.|`servidor.mjs`|Se necesita una dirección pública configurable.|
|`leerPanel` devuelve `null` si la organización no tiene panel, y `guiaIA` lee `.proveedores` sin comprobarlo.|`servidor.mjs`, `administracion.mjs`|Crear el panel de cada organización en el alta.|
|El saldo sale de `organizaciones.inicial` menos los movimientos. No hay abonos.|vista `saldos` en `esquema.sql`|Se requiere una tabla de abonos y migrar la vista. `CREATE VIEW IF NOT EXISTS` no la actualiza.|
|El MCP es un proceso local que llama a `127.0.0.1`, y `abvideos init` escribe rutas de este equipo.|`prototypes/mcp/`, `prototypes/cli/abvideos.mjs`|No sirve en la PC de un invitado. Hace falta un MCP por HTTP.|
|El MCP solo ve proyectos que el usuario marcó como compartidos.|`operaciones.mjs`|Conservarlo y explicarlo en la guía del invitado.|
|`pintarAcceso` inserta el nombre visible en `innerHTML` sin escapar.|`prototypes/estudio/public/marco.js`|Corregir antes de tener varias personas.|
|Los avisos en vivo usan Server-Sent Events.|`eventos.mjs`, `public/conexion.js`|Condiciona el tipo de túnel.|

## Decisiones de diseño

1. **Una organización por invitado.** El propietario es su `administrador` técnico, el invitado es `autor` y su agente es otro `autor`. Un invitado nunca recibe el rol `administrador`: ese rol abre el panel, los precios y las consultas a proveedores.
2. **La identidad sale siempre de la sesión o del token.** Nunca de un dato enviado por el cliente.
3. **Llegar desde `127.0.0.1` no da permisos.** El túnel también entra por esa dirección. En modo servidor el propietario inicia sesión como todos.
4. **El servidor sigue escuchando solo en `127.0.0.1`.** El túnel es la única entrada.
5. **MCP remoto en `/mcp`** con token personal. El MCP local por stdio se conserva.
6. **IA de pago desactivada para invitados.** Los créditos siguen simulados.

## Fase 1 · Varias organizaciones en un servidor

Sin cuentas todavía. Es el cambio de mayor riesgo.

- Guardar de forma explícita cuál es la organización del propietario. Migrar la instalación actual solo si hay exactamente una. Si hay varias y ninguna marcada, detenerse con un error claro.
- Extraer de `iniciar()` una función `contexto(org)` con `ses`, `autor`, `editor`, `produccion`, `agente`, `guiaIA` y las funciones que dependen de ellos. Conservar los contextos en un `Map`.
- Añadir al motor un alta de organización de invitado en una sola transacción: organización, miembros, panel copiado del propietario y saldo inicial 0.
- Crear un planificador global. Montaje, exportación del Editor y análisis comparten **un trabajo pesado a la vez**. Las vistas previas y la voz tienen un segundo turno. Alternar entre organizaciones para que nadie acapare la cola.
- Al arrancar, reanudar los trabajos pendientes de todas las organizaciones.
- Separar los avisos en vivo por organización, además de por proyecto.

**Aceptación.** `tests/servidor-aislamiento.mjs` crea A y B, y comprueba que B recibe el mismo error que ante un identificador inexistente al usar los de A en: abrir, guardar, duplicar, exportar, cancelar, `/medios`, `/montajes`, `/miniaturas`, `/ensayos-editor`, `/eventos-produccion`, importar y herramientas de producción. Dos exportaciones simultáneas de A y B nunca superan un proceso pesado. Todas las pruebas actuales pasan sin cambiar su contrato.

### Resultado local de la fase 1 · 28/12/2026

Los hallazgos de la tabla corresponden al estado inicial. Se verificaron en el código antes de editar. La marca de propietario se fija al iniciar. Un laboratorio vacío crea el estudio y uno ambiguo se detiene. La selección de organización se inyecta desde el anfitrión para pruebas y no se expone por HTTP. El arranque local conserva la sesión del titular. La fase 2 sustituye el bloqueo inicial de ABVIDEOS_SERVIDOR=1 por una puerta de autenticación.

Cada contexto tiene su canal de avisos. Los turnos alternan organizaciones y tipos de trabajo. Una cancelación conserva su plaza hasta el cierre del hijo. Las miniaturas siguen fuera de los dos turnos. Al reiniciar, los análisis en espera se procesan y los que estaban procesando quedan fallidos para evitar repetir una solicitud. La [prueba](../tests/servidor-aislamiento.mjs) observó un máximo de un hijo pesado entre dos exportaciones del Editor, un montaje y un análisis. Se recuperaron ambas exportaciones después de simular interrupción. No se habilitó acceso remoto.

## Fase 2 · Cuentas por invitación

- Tablas `cuentas`, `sesiones` e `invitaciones` en un módulo nuevo, `prototypes/estudio/cuentas.mjs`. Son del servidor, no de una organización.
- Contraseñas de 12 a 128 caracteres con `scrypt`, sal propia y comparación en tiempo constante. Usar la versión asíncrona y limitar los cálculos simultáneos.
- Sesiones con valor aleatorio de 32 bytes. En la base solo su SHA-256. Cookie `__Host-` con `HttpOnly`, `Secure`, `SameSite=Lax` y `Path=/`. Vencimiento y cierre en el servidor. Para las pruebas por HTTP local, un nombre distinto sin `Secure`.
- **Sin registro público y sin envío de correos.** El propietario crea la invitación y copia un enlace de un solo uso, válido 72 horas. El invitado elige su contraseña. Para recuperarla, el propietario genera otro enlace, que cierra las sesiones anteriores.
- Colocar el secreto del enlace después de `#`, para que no quede en registros.
- Conectar `/acceso` y retirar «Crear cuenta» en modo servidor. Mismo mensaje para correo inexistente y contraseña errónea.
- Límite de intentos por cuenta y otro global. Todo el tráfico llega como `127.0.0.1`, así que no basarlo solo en la IP.
- Exigir sesión en páginas, `/api/*`, medios y avisos. Públicos: `/acceso`, sus archivos estáticos y `/salud`, que responde sin datos.
- Comando local para crear la primera cuenta del propietario. Pide la contraseña sin mostrarla y no la recibe como argumento.
- Corregir `marco.js`: escapar el nombre, mostrar el rol real en todas las páginas, unificar las iniciales y agregar «Cerrar sesión».

**Aceptación.** Pruebas de enlace usado y vencido, sesión vencida, cierre de sesión, bloqueo por intentos, cookies correctas, 401 sin sesión en cada tipo de ruta y nombre con HTML mostrado como texto.

### Resultado local de la fase 2 · 28/12/2026

Implementación y límites en [ADR 031](decisions/031-cuentas-minipc.md). La [prueba](../tests/servidor-cuentas.mjs) usa identidades ficticias y Chrome aislado. No se creó una cuenta de operación ni se abrió el acceso externo. Pendiente de aprobación del propietario.

## Fase 3 · Panel de administración

- En `/admin`, **Invitados y créditos** es la primera pestaña, junto a Modelos, Proveedores, Comparar y Consumo. `panel-ia.js` ya admite secciones externas con `propias`. Reutilizar el diseño de `infra/aws/piloto/invitados.js`.
- Acciones: invitar, copiar enlace, abonar, pausar, reanudar y regenerar acceso. Mostrar saldo, último ingreso, espacio usado y trabajos.
- Tabla `abonos` con UUID único para que un reintento no duplique. Migrar la vista `saldos` para sumarlos.
- Pausar cierra sesiones y avisos, bloquea tokens y cancela trabajos en espera. Conserva proyectos y saldo.
- Los invitados no ven el menú ni la API de administración. Revisar que `plan-ia`, `cotizar` y los errores no les muestren costos ni proveedores.

**Aceptación.** Recorrido web de propietario e invitado en escritorio y móvil. Toda operación de administración hecha por un invitado se rechaza en el servidor, no solo se oculta. Migración de saldos probada sobre una copia con movimientos previos, con el mismo saldo antes y después.

### Resultado local de la fase 3 · 28/12/2026

Ver [ADR 032](decisions/032-invitados-minipc.md) y [pruebas](../tests/servidor-invitados.mjs). Panel, abonos y pausa verificados en laboratorio. Los tokens personales aún no existen y el MCP remoto está cerrado. Al implementar la fase 5, exigir la validación de cuenta activa también para tokens.

## Fase 4 · Dirección pública y límites

- `ABVIDEOS_URL_PUBLICA` acepta un origen HTTPS exacto. En modo servidor, admitir solo ese origen y el local. Mantener el rechazo de cualquier otro `Host` u `Origin`.
- Los enlaces de entrega usan la dirección pública. Los MP4 requieren sesión del navegador: el agente entrega el enlace y el invitado lo abre con su cuenta.
- Agregar `Strict-Transport-Security` y `Referrer-Policy: no-referrer`.
- Valores iniciales, configurables y por confirmar con el propietario: 5 GB por invitado, 500 MB por archivo, 2 trabajos en espera por invitado y 20 GB libres mínimos en disco. Rechazar con un mensaje claro antes de escribir.
- Los archivos se guardan por huella y pueden pertenecer a varios invitados. Contar su tamaño a cada uno y no borrar un archivo mientras alguien lo use.
- Los videos ajenos son datos no confiables. Conservar la validación actual y revisar que FFmpeg no abra rutas ni direcciones externas indicadas dentro de un archivo.
- Registro de accesos, altas y errores sin contraseñas, tokens, enlaces, guiones ni correos completos.

**Aceptación.** Pruebas de origen y `Host` falsos, cuota superada, disco bajo y subida interrumpida sin archivos temporales abandonados.

### Resultado local de la fase 4 · 29/12/2026

[ADR 033](decisions/033-origen-y-limites-minipc.md) y [prueba](../tests/servidor-limites.mjs). Los valores del plan quedaron como parámetros preliminares. Se validó el Host público mediante peticiones al puerto local. Falta verificar HTTPS con el proxy en la fase de publicación.

## Fase 5 · Claude Code y Codex de los invitados

- `/mcp` con transporte Streamable HTTP. Reutilizar `herramientas.mjs` y `produccion.llamar`. Extraer de `prototypes/mcp/servidor.mjs` el manejo de mensajes para que stdio y HTTP compartan la misma lógica. Seguir la especificación oficial vigente, incluida la validación de `Origin`.
- Tokens personales creados en `/cuenta`: 32 bytes aleatorios con prefijo `abv_`, mostrados una sola vez y guardados como SHA-256. Con nombre, último uso, vencimiento y revocación. Máximo 5 por cuenta.
- El token solo abre `/mcp`. No sirve para la web, la administración ni para crear otros tokens. La cookie no sirve en `/mcp`.
- Límite de solicitudes por token. Los identificadores `solicitud` ya evitan cambios duplicados.
- `/cuenta` muestra las instrucciones con la dirección real y permite descargar `SKILL.md`.

Claude Code, en la PC del invitado:

```text
claude mcp add --transport http abvideos https://DIRECCION/mcp --header "Authorization: Bearer TOKEN"
```

Codex, en su `config.toml`, con el token en la variable `ABVIDEOS_TOKEN`:

```toml
[mcp_servers.abvideos]
url = "https://DIRECCION/mcp"
bearer_token_env_var = "ABVIDEOS_TOKEN"
```

Advertir en la guía que el primer comando guarda el token en la configuración de Claude Code y puede quedar en el historial de la terminal.

**Aceptación.** `tests/mcp-http.mjs` cubre inicio, lista, lectura, escritura, reintento, token ausente, revocado y de otra cuenta, y cuenta en pausa. El cambio de un agente aparece en vivo solo en el navegador de su dueño. Probar con Claude Code y Codex reales antes de invitar a alguien. Pasan `tests/abvideos-mcp.mjs`, `tests/cli.mjs`, `tests/mcp.mjs` y `tests/codex.mjs`.

### Resultado local de la fase 5 · 29/12/2026

La prueba de dos cuentas verificó importación, recorte por MCP, actualización en vivo y entrega privada. Codex y Claude Code instalados conectaron a localhost desde configuraciones aisladas. El recorrido desde otra computadora queda en la fase 7. [ADR 034](decisions/034-mcp-http-minipc.md).

## Fase 6 · Revisión de seguridad

Repetir las pruebas de aislamiento con dos cuentas completas y revisar cada ruta de `servidor.mjs` contra esta lista: ¿exige identidad?, ¿usa la organización de la sesión?, ¿limita tamaño y frecuencia?, ¿filtra información en el error? Buscar secretos en el código y en los registros. Entregar los hallazgos al propietario y esperar su aprobación.

### Resultado local de la fase 6 · 29/12/2026

Auditoría de rutas y correcciones de sesión, tamaño, ritmo, concurrencia y cierre de flujos. Pasaron 18 pruebas locales y se repitió el caso de seguridad después de los ajustes finales. La comprobación desde otra red y el límite de disco durante renders quedan pendientes para el piloto externo. [Hallazgos y matriz de rutas](decisions/035-revision-seguridad-minipc.md).

## Fase 7 · Túnel

**Decisión pendiente del propietario.** Eligió Cloudflare con enlace gratuito antes de conocer estos límites. Luego indicó que el equipo tiene Tailscale.

|Opción|A favor|En contra|
|---|---|---|
|**Tailscale Funnel** (recomendada)|Ya instalado (1.104.7) y con Funnel permitido en este equipo. Dirección fija `*.ts.net`. Los invitados no instalan nada. No requiere dominio.|En beta. Ancho de banda limitado y no configurable. La dirección muestra el nombre del equipo.|
|Cloudflare Quick Tunnel|Sin cuenta ni dominio.|**No admite Server-Sent Events**, que usa la actualización en vivo. La dirección cambia en cada arranque y rompe enlaces y configuraciones MCP. Sin garantía de disponibilidad.|
|Cloudflare con dominio propio|Dirección propia y fija.|Requiere un dominio. Revisar el límite de tamaño de subida y las condiciones para video.|

Con Funnel y autorización: `tailscale funnel --bg 4173` desde una consola de administrador. Para cerrarlo, `tailscale funnel reset`, que borra toda la configuración de Serve y Funnel del equipo. Al 28/12/2026 no había ninguna.

Confirmar primero, con el estudio de prueba y datos ficticios: el valor de `Host` que llega al servidor, avisos en vivo durante 10 minutos, subida de 500 MB, avance y retroceso en un MP4 y conexión MCP. Entrar desde una red externa, por ejemplo datos móviles, porque dentro de la red de Tailscale el recorrido es distinto.

**Aceptación.** Todo lo anterior funciona desde fuera y ninguna ruta privada responde sin sesión.

## Fase 8 · Operación diaria

- Arranque con una tarea programada al iniciar sesión, con reinicio ante fallos. Verificar voz de Windows, Chrome y FFmpeg en ese modo antes de considerar un servicio.
- Evitar la suspensión del equipo mientras actúa como servidor. Revisar las horas de reinicio de Windows Update.
- Copia diaria de SQLite con su función de respaldo, no copiando el archivo abierto. Conservar 7 copias, incluir `.tools/faro/recursos/` y guardar una fuera del equipo. **Probar una restauración completa.**
- Apagado ordenado: dejar de aceptar trabajos, cerrar avisos y conservar la cola.
- Comando `estado` con servidor, túnel, cola, espacio y última copia.
- Guía breve para invitados en español y otra de operación para el propietario.

**Aceptación.** Reiniciar el equipo y comprobar que todo vuelve solo, con los trabajos pendientes. Restaurar la copia en un laboratorio aparte.

## Preguntas para el propietario

1. ¿Tailscale Funnel en lugar del enlace gratuito de Cloudflare? Necesaria para la fase 7.
2. ¿Este equipo (i5-14450HX, 32 GB, 643 GB libres en `D:`) es la mini PC que quedará encendida? Necesaria para la fase 7.
3. ¿Cuántos invitados habrá al inicio y qué cuota tendrá cada uno? Necesaria para la fase 4.

Ninguna impide empezar las fases 1 a 3.

## Fuera de alcance

Registro público, pagos, IA de pago para invitados, proyectos compartidos entre invitados, aplicación móvil y más de un servidor. Los datos del piloto en AWS no se migran: se borraron con la aplicación y no hubo exportación previa.

## Fuentes

Consultadas el 28/12/2026: [Quick Tunnels de Cloudflare](https://developers.cloudflare.com/cloudflare-one/connections/connect-networks/do-more-with-tunnels/trycloudflare/), [Tailscale Funnel](https://tailscale.com/docs/features/tailscale-funnel), [MCP en Claude Code](https://code.claude.com/docs/en/mcp) y [MCP en Codex](https://developers.openai.com/codex/mcp).

## Para empezar

> Lee AGENTS.md y docs/PLAN_SERVIDOR_MINIPC.md. Ejecuta solo la fase 1. Antes de editar, verifica en el código la tabla de hallazgos. No abras túneles ni uses la base real. Al terminar, muestra las pruebas y espera mi aprobación.
