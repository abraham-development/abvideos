# 036 · Ensayo de acceso desde otra red

29/12/2026 · Preparación de la fase 7 sobre `95093eb`. [Plan de la mini PC](../PLAN_SERVIDOR_MINIPC.md).

## Elección

**Tailscale Funnel para un piloto breve.** Tailscale 1.104.7 está ejecutándose en la mini PC. La consulta de solo lectura indicó un nombre DNS del equipo, permiso de Funnel y ausencia de servicios web, TCP y Funnel activos. La URL HTTPS bajo `.ts.net` es estable para el mismo nombre de equipo y tailnet. Los participantes pueden acceder con navegador, Claude Code o Codex sin instalar Tailscale. El enlace público permite llegar a la pantalla de acceso. ABVideos sigue exigiendo cuenta para el estudio y token para MCP. Tailscale aplica límites de ancho de banda no configurables. [Tailscale Funnel](https://tailscale.com/docs/features/tailscale-funnel).

Cloudflare Quick Tunnels usa un nombre que cambia y carece de Server-Sent Events, que usa el Editor para actualizar el proyecto en vivo. Un túnel nombrado con dominio propio puede servir para una etapa posterior. El límite publicado por petición en Free y Pro es de 100 MB, por lo que el objetivo actual de 500 MB exigiría otro diseño de carga o plan. [Quick Tunnels](https://developers.cloudflare.com/tunnel/get-started/quick-tunnels/) y [límite por petición](https://developers.cloudflare.com/support/troubleshooting/http-status-codes/4xx-client-error/error-413/).

## Ensayo local ya verificado

El [lanzador](../../prototypes/estudio/piloto-funnel.mjs) fija un puerto efímero en `127.0.0.1`, utiliza `.tools/motor/funnel-<UUID>/motor.sqlite` y guarda los medios en otra carpeta `.tools/funnel-<UUID>`. Los datos del titular y los dos invitados son ficticios. Las contraseñas se introducen sin eco y el lanzador las utiliza para preparar la base temporal. El modo piloto comprueba que base y medios pertenezcan al mismo laboratorio. La [prueba local](../../tests/piloto-funnel.mjs) simuló el origen público, confirmó aislamiento entre invitados, exportó un video de prueba y verificó el rango MP4 y el acceso MCP. También pasaron las pruebas de límites y seguridad. HTTPS y la red externa quedan por comprobar.

## Procedimiento tras la autorización

1. Revisar `tailscale funnel status` antes de empezar y confirmar que el puerto público elegido esté libre. Propuesta inicial, HTTPS 443. Iniciar en una terminal normal desde la raíz con `node prototypes/estudio/piloto-funnel.mjs https://NOMBRE-EXACTO.ts.net`. Usar el nombre exacto que asigna Tailscale, sin barra final. Introducir tres contraseñas ficticias distintas. Anotar el puerto que imprime el laboratorio.
2. Abrir **solo ese puerto de laboratorio**, en primer plano, desde una consola con acceso al servicio de Tailscale. Comando `tailscale funnel --https=443 http://127.0.0.1:PUERTO`. Comparar el origen anunciado con el configurado. Si Host u Origin no coinciden, detener el ensayo y revisar el reenvío del proxy.
3. Desde una laptop conectada al hotspot de un celular, sin Wi‑Fi de casa ni Tailscale activo en el cliente, abrir el HTTPS anunciado. Validar certificado, `/salud` y pantalla de acceso. Confirmar que las rutas privadas y MCP rechacen solicitudes anónimas. Iniciar sesión con los dos invitados ficticios en ventanas separadas y comprobar que cada uno ve solamente su proyecto.
4. Importar un MP4 sintético pequeño, conectar Claude Code o Codex desde esa laptop con un token temporal, recortar un clip y ver el cambio en el Editor del invitado correcto. Mantener los avisos abiertos 10 minutos. Probar avance y retroceso en el MP4 exportado. Revocar el token y confirmar que la siguiente solicitud se rechaza.
5. Medir cargas escalonadas de 25 MB, 100 MB y hasta 500 MB con contenido sintético. Registrar tiempo, velocidad y espacio de disco. Para alcanzar 500 MB en los 5 minutos que admite una solicitud se necesitan más de 13,3 Mb/s efectivos. Esa carga consume alrededor de 500 MB de datos del cliente. Si la conexión es medida, reservar la prueba grande para otra red autorizada. Detener las cargas si se aproxima el mínimo de 20 GB libres. Las comprobaciones de espacio se aplican al admitir trabajos y los renders activos pueden seguir escribiendo.
6. Cerrar Funnel con Ctrl+C y usar el cierre específico `tailscale funnel --https=443 off` si el estado todavía muestra ese servicio. Verificar la retirada en Tailscale y desde la otra red. Cerrar el laboratorio y dejar sus archivos temporales para revisión. [Comandos de estado y cierre](https://tailscale.com/docs/reference/tailscale-cli/funnel#turn-tailscale-funnel-off).

La decisión de ampliar el piloto a invitados reales depende del resultado de HTTPS, aislamiento, avisos, MCP y carga.

## Ensayo autorizado del 29/12/2026

Se autorizó publicar temporalmente solo el laboratorio. Cada arranque utilizó una base SQLite nueva, medios sintéticos y cuentas ficticias. La publicación quedó en primer plano, con un límite de veinte minutos y cierre manual disponible. La versión instalada de Tailscale informa la publicación temporal dentro de `Foreground` en `funnel status --json`. La verificación del destino y del cierre debe revisar tanto esa sección como la configuración de fondo.

Las pruebas automatizadas salieron de la mini PC hacia una IP pública que resolvía el dominio por DNS público. El cliente validó el certificado TLS y conservó el nombre de dominio que comprueban `Host` y `Origin`. El acceso devolvió 200, `/salud` respondió 204 y `/cuenta` sin sesión devolvió 401. Las sesiones HTTPS usaron cookie `Secure`. Los dos invitados mantuvieron bibliotecas separadas. La exportación MP4 respondió 206 a una solicitud de rango de su dueño y 404 al otro invitado. MCP autenticó el token, editó un clip y la revisión llegó por SSE.

Se comprobó también el avance y regreso por rangos HTTP. MCP y MP4 respondieron 401 a solicitudes anónimas. La carga del MP4 sintético de 25 MB tardó 71,1 segundos (2,8 Mb/s). La de 100 MB agotó los cinco minutos y se comprobó que el archivo parcial se retiró. Se omitió la carga de 500 MB porque el recorrido medido no alcanzó el caudal requerido. Estas cifras corresponden a una única medición desde la mini PC por el relé público.

La misma conexión SSE recibió una segunda edición después de diez minutos. Tras revocar el token de esa prueba, la siguiente llamada a MCP respondió 401. Los clientes nativos de Codex y Claude Code se habían probado en localhost. El primer ensayo público utilizó un cliente HTTP de prueba y cerró antes de la confirmación desde datos móviles.

Funnel quedó sin configuración activa. Se confirmó que el puerto de laboratorio dejó de escuchar y que el enlace público dejó de responder. Se retiraron las contraseñas ficticias del archivo de coordinación. Permanecen los artefactos sintéticos bajo `.tools/` para revisión. La base real quedó fuera del ensayo.

## Segunda ventana para la prueba móvil

El propietario intentó abrir el enlace con el Wi‑Fi y Tailscale apagados después del primer cierre. Se abrió una ventana de cinco minutos con una base SQLite nueva y cuentas ficticias. Las dos IP del relé que devolvió el DNS público respondieron HTTP 200 en la pantalla de acceso con TLS válido.

El propietario confirmó que la pantalla de inicio de sesión abrió desde su celular con datos móviles, Wi‑Fi y Tailscale apagados. La comprobación móvil terminó en la pantalla de acceso. Se cerró la ventana inmediatamente después de la confirmación y se verificó que Funnel quedó vacío, el puerto local dejó de escuchar, el acceso público dejó de responder y se retiraron las contraseñas ficticias del archivo de coordinación.

## Cargas por bloques y cliente Codex

El [cliente de subida](../../prototypes/estudio/public/subida.js) mantiene el envío directo de hasta 4 MB. Para archivos mayores utiliza bloques de 4 000 000 bytes, con un identificador aleatorio por transferencia y un desplazamiento en bytes. Se conserva el límite de cinco minutos por petición. Los 13,3 Mb/s del cálculo anterior corresponden al envío de 500 MB en una sola petición.

El [receptor](../../prototypes/estudio/bloques.mjs) mantiene una transferencia por cuenta. Reserva la cuota del archivo completo, confirma después de escribir y acepta el reenvío del último bloque si coincide su huella. Tras diez minutos de inactividad descarta el parcial y libera la reserva. Los reintentos automáticos cubren cortes transitorios en la misma pestaña. Cerrar la pestaña o reiniciar el proceso requiere volver a iniciar la carga tras liberar la anterior.

Se probó con `node tests/piloto-funnel.mjs --500mb`, además del recorrido en Chrome de [MCP por HTTP](../../tests/mcp-http.mjs). Se simularon respuestas perdidas, reintentos, un bloque alterado y un intento de exceder el límite por un byte. Los originales sintéticos consisten en un MP4 corto con un bloque de relleno válido. Esta prueba mide transferencia y registro, no la capacidad de renderizar una película larga.

El cliente nativo de Codex se ejecutó en la mini PC con configuración temporal. Un proxy local restringido al dominio de laboratorio dirigió la conexión TLS a la IP del relé público. Codex enumeró `editar_montaje` y el servidor registró el uso del token ficticio. La revocación se confirmó con HTTP 401. El propietario dispone de celular para la prueba móvil. Queda pendiente Codex en una segunda computadora. Las nuevas herramientas del [Editor](037-editor-agentes.md) se verificaron después en un laboratorio local aparte.

El ensayo público completó 125 bloques de 4 MB en 1580 segundos (26 min 20 s, aproximadamente 2,53 Mb/s). Se verificaron 500 000 000 bytes, coincidencia de SHA-256 con el nombre registrado y ausencia de parciales en el directorio de recursos. El laboratorio se cerró al finalizar. Funnel quedó vacío, el puerto local cerrado, el relé sin respuesta HTTP y el archivo de coordinación sin claves. El MP4 sintético se conserva bajo `.tools/` para revisión.
