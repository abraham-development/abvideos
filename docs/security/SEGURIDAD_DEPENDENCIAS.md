# Registro de procedencia · 18/12/2026

## Incorporación del cliente de fal.ai

Se cotejaron cliente oficial, [npm](https://www.npmjs.com/package/@fal-ai/client/v/1.11.0), propietarios de repositorios, fechas, distribución y bloqueo en una copia aislada. Se agregaron cuatro paquetes a Node 26.13.1 sin modificar las versiones anteriores. Ninguno declaró dependencias opcionales o empaquetadas ni scripts de instalación. Se omitieron scripts y opcionales. Se fijó la dependencia directa y se bloquearon las transitivas.

|Paquete y repositorio|Publicación UTC|Licencia|Node mínimo declarado|
|---|---|---|---|
|[@fal-ai/client 1.11.0](https://github.com/fal-ai/fal-js)|14/11/2026|MIT|18|
|[@msgpack/msgpack 3.1.3](https://github.com/msgpack/msgpack-javascript)|26/12/2025|ISC|18|
|[eventsource-parser 1.1.2](https://github.com/rexxars/eventsource-parser)|13/02/2024|MIT|14.18|
|[robot3 0.4.1](https://github.com/matthewp/robot)|23/10/2023|BSD-2-Clause|Sin declarar|

Se verificaron SHA-512 y firma de npm de las cuatro distribuciones antes de la instalación local sin red. Solo el cliente aportó atestación de procedencia. La auditoría del bloqueo candidato no reportó vulnerabilidades. Tras una interrupción de red al repetir el control completo se verificaron los nueve paquetes externos obligatorios y npm confirmó 142 firmas y 39 atestaciones en el conjunto instalado.

## Revisión inicial de herramientas
Fuentes cotejadas con metadata de registry.npmjs.org y [bloqueo v3](../../package-lock.json), con URL e integridad SHA-512 por distribución. Los cinco paquetes externos necesarios se publicaron el 17/12/2026 UTC.

|Paquete fijado|Fuente y licencia declarada|Node y observación|
|---|---|---|
|[rea-agents 7.2.0](https://www.npmjs.com/package/rea-agents/v/7.2.0)|[morluto](https://github.com/morluto/rea), [sitio](https://rea.tools/), MIT|^22.23.4 o ^24.22.1 o >=26.12.1. Incluye analizador Babel, protocolo MCP, validadores y componentes nativos.|
|[@playwright/mcp 0.0.88](https://www.npmjs.com/package/@playwright/mcp/v/0.0.88)|[Microsoft](https://github.com/microsoft/playwright-mcp), Apache-2.0|>=20. Fija [playwright y playwright-core](https://github.com/microsoft/playwright) 1.67.0-alpha-2026-12-17, Apache-2.0. Riesgo de regresión por versión preliminar.|
|[chrome-devtools-mcp 1.17.0](https://www.npmjs.com/package/chrome-devtools-mcp/v/1.17.0)|[ChromeDevTools](https://github.com/ChromeDevTools/chrome-devtools-mcp), BSD-3-Clause|^20.19.0 o ^22.12.0 o >=23. Sin dependencias externas obligatorias declaradas.|

1. Se cotejaron repositorios y binarios, scripts y dependencias del registro. `npm.cmd install --package-lock-only --ignore-scripts --no-audit` resolvió 200 entradas incluyendo opcionales y empaquetadas. Ninguno de los cinco requiere preinstall, install o postinstall. El único indicador de instalación del bloqueo corresponde a Frida opcional, excluido y comprobado ausente. Mantener `--omit=optional`. REA distribuye bibliotecas dentro del archivo, entre ellas OpenPGP LGPL-3.0+ y commander 2.0.0 con permiso tipo MIT en Readme. Uso de laboratorio. Sin redistribución.
2. `npm.cmd audit --package-lock-only --json` informó cero vulnerabilidades. [Avisos del proyecto](https://github.com/ChromeDevTools/chrome-devtools-mcp/security) incluyen problemas de límites de rutas como [GHSA-5hw5-4q87-m6x9](https://github.com/ChromeDevTools/chrome-devtools-mcp/security/advisories/GHSA-5hw5-4q87-m6x9) corregido en 1.5.0. No habilitar extensiones. La consulta de alertas no prueba ausencia de fallos ni cubre todo el código empaquetado.
3. [Verificador](../../.tools/scripts/verificar.mjs) cotejó nombre, repositorio, firmas del registro con claves públicas de npm, integridad SHA-512 de cada descarga y bloqueo antes de instalar. Registro local en .tools/review/firmas.json. Tras `npm.cmd ci --omit=optional --ignore-scripts --no-audit`, `npm.cmd audit signatures --omit=optional` verificó 138 firmas y 38 atestaciones. No equivale a 138 atestaciones ni a una auditoría del código.
4. [Índice estable de Google](https://googlechromelabs.github.io/chrome-for-testing/) y API oficial confirmaron ZIP win64 159.0.8154.112. Descarga por HTTPS sin redirecciones, MD5 coincidente con x-goog-hash, listado de rutas antes de extraer y SHA-256 local fijado en [script](../../.tools/scripts/navegador.mjs). El ejecutable carece de Authenticode, [limitación publicada](https://github.com/GoogleChromeLabs/chrome-for-testing/issues/175). El hash fijado permite detectar cambios futuros, no es una firma independiente. [Solo para pruebas](https://developer.chrome.com/docs/automation-and-testing/chrome-for-testing). No publicar binarios ni reutilizarlos en producción.

Revalidar al cambiar el bloqueo, ante avisos y antes de reutilizar el navegador sin actualización automática. No se realizó revisión exhaustiva de terceros ni se concedió autorización para incorporar dependencias del laboratorio al producto.

## FFmpeg para el ensayo · 18/12/2026
[FFmpeg](https://ffmpeg.org/download.html) enlaza la distribución Windows de [Gyan](https://www.gyan.dev/ffmpeg/builds/). Se usó la [versión 9.1 de GyanD](https://github.com/GyanD/codexffmpeg/releases/tag/9.1), publicada el 20/11/2026, estática x64 GPLv3. Se revisaron la lista de bibliotecas, los [avisos de FFmpeg](https://ffmpeg.org/security.html) y la [suma publicada](https://www.gyan.dev/ffmpeg/builds/packages/ffmpeg-9.1-essentials_build.zip.sha256). No se certifica ausencia de vulnerabilidades. Uso sobre archivos propios. Sin instalación global ni redistribución.

El [script de aprovisionamiento](../../.tools/scripts/ffmpeg.mjs) fija el ZIP con SHA-256 b9bbbb3acece000cbeec994f856649354e52c773807841e78908374b24d658fd. Se verificó el archivo antes de extraer. Sin instalador ni scripts de ciclo de vida. Se extrajeron únicamente ffmpeg.exe y ffprobe.exe bajo .tools/media y se registraron sus hashes en el script. Authenticode mostró NotSigned para ambos. La firma del código fuente de FFmpeg no autentica este ZIP.

En una copia limpia ejecutar `node .tools/scripts/ffmpeg.mjs`, revisar listado y luego `node .tools/scripts/ffmpeg.mjs --extraer`. Se comprobaron versiones y filtros amix, aresample, loudnorm, apad, concat y subtitles. La codificación H.264 y AAC se verificó en el [ensayo](../ENSAYO_AUDIOVISUAL.md). Referencias técnicas de [formatos](https://ffmpeg.org/ffmpeg-formats.html), [filtros](https://ffmpeg.org/ffmpeg-filters.html) y [voz local SAPI](https://learn.microsoft.com/en-us/previous-versions/windows/desktop/ee125635%28v%3Dvs.85%29).
