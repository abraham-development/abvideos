# Laboratorio local · 18/12/2026
El [formato de Codex](https://developers.openai.com/codex/mcp/) admite tablas mcp_servers y procesos stdio. La [capa del proyecto](https://developers.openai.com/codex/config-basic/) requiere confianza. [.codex/config.toml](../.codex/config.toml) fija rutas absolutas de esta máquina y listas de herramientas permitidas. Ajustar al mover. [Lanzador](../.tools/scripts/mcp.mjs) invoca el módulo local en el mismo proceso con entorno reducido, navegador fijado, perfiles únicos, caché y temporales propios, npm sin red, estadísticas, consultas de actualización y CrUX de DevTools desactivadas. Sin npx, setup ni alta global.

## Reproducción desde PowerShell en la raíz
Aplicar únicamente en una copia limpia revisada. La instalación ya está hecha en esta máquina. Los comandos de preparación usan variables solo de proceso. Para cambios de versión repetir primero la [revisión](security/SEGURIDAD_DEPENDENCIAS.md).

```powershell
New-Item -ItemType Directory -Force .tools/cache,.tools/temporary,.tools/review,.tools/home/local,.tools/home/roaming,.tools/codex-test | Out-Null
$env:npm_config_cache="$pwd\.tools\cache"
$env:TMP="$pwd\.tools\temporary"
$env:TEMP=$env:TMP
$env:CODEX_HOME="$pwd\.tools\codex-test"
$env:HOME="$pwd\.tools\home"
$env:USERPROFILE=$env:HOME
$env:APPDATA="$pwd\.tools\home\roaming"
$env:LOCALAPPDATA="$pwd\.tools\home\local"
$env:XDG_CACHE_HOME=$env:npm_config_cache
$env:PLAYWRIGHT_BROWSERS_PATH="$pwd\.tools\browsers"
node .tools/scripts/verificar.mjs
npm.cmd audit --package-lock-only
npm.cmd ci --ignore-scripts --omit=optional --no-audit
npm.cmd audit signatures --omit=optional
node .tools/scripts/navegador.mjs
tar -xf .tools/review/chrome-win64.zip -C .tools/browsers
```

Detenerse si falla un paso. Para pruebas sin reinstalar, desde la raíz con las variables locales anteriores, ejecutar `node tests/codex.mjs`, `codex mcp list --json` y `node tests/mcp.mjs`. El primero crea un entorno de prueba dedicado en .tools/codex-test con confianza para esta ruta, sin autenticación ni solicitud al modelo. El segundo depende de esa confianza. El tercero usa initialize, tools/list y tools/call directamente. Puede requerirse autorización del entorno para crear procesos.

|Servidor|Catálogo directo / visible en Codex temporal|Comprobación|
|---|---|---|
|rea-agents 7.2.0|288 / 1|`node node_modules/rea-agents/scripts/rea.mjs --version` y `--help` mostraron analyze, capabilities, analyze-javascript-application y mcp. analyze_javascript_application devolvió cobertura completa de la vista sobre 2 de 2 archivos propios.|
|@playwright/mcp 0.0.88|25 / 5|El servidor informa la versión interna de Playwright 1.67.0-alpha-2026-12-17. Navegó al servidor efímero 127.0.0.1, leyó el botón, hizo clic, verificó «2 escenas» y creó PNG.|
|chrome-devtools-mcp 1.17.0|38 / 7|Abrió el mismo ejemplo, inspeccionó el árbol accesible y obtuvo Navigation Timing. DOM 17,4 ms, carga 17,9 ms y dos entradas de recurso. Una ejecución local sin valor de referencia para producción.|

El CLI aislado enumeró los tres habilitados y el servidor de Codex devolvió versiones y catálogos sin errores en mcpServerStatus/list de un hilo efímero. Esta conversación preexistente no incorporó los tres nombres. Abrir una sesión nueva en la raíz de confianza y revisar /mcp. Reiniciar Codex si no se recarga. No se cambió la confianza del usuario.

Las primeras pruebas fallaron por restricciones de procesos y rechazo de depuración del navegador del equipo. Se adoptó [Chrome for Testing](https://developer.chrome.com/blog/remote-debugging-port) sin tocar esas protecciones. Se corrigió la ruta de la captura relativa a la raíz y la lectura del título en la lista de páginas. Resultados en .tools/resultados. PNG final escenas-1797589050320.png, SHA-256 398816b437e87e047c5920c805c23c13b18267906b9e39676578009190edde89. Cero procesos del navegador de pruebas activos al revisar. Los filtros de origen no sustituyen el aislamiento de red. No abrir destinos externos.

## HyperFrames local · 28/12/2026

[HeyGen](https://github.com/heygen-com/hyperframes) · [npm 0.10.80](https://www.npmjs.com/package/hyperframes/v/0.10.80) · Apache-2.0. Instalación independiente en .tools/hyperframes con package-lock.json local, Node 26.13.1, npm 11.20.0. Registro npm, integridad SHA-512 y procedencia revisados. npm ci sin scripts ni opcionales. Se excluyó sharp y se omitió el script de esbuild. Auditoría de la instalación sin vulnerabilidades conocidas, 71 firmas y 21 atestaciones verificadas. No hay instalación global ni cambios de dependencias del estudio.

Desde la raíz, ejecutar `node .tools/hyperframes/node_modules/hyperframes/bin/hyperframes.mjs --version`. Para la verificación se aisló el directorio de trabajo y el perfil en .tools/hyperframes, con HYPERFRAMES_NO_TELEMETRY=1 y HYPERFRAMES_NO_UPDATE_CHECK=1. Pasaron versión, ayuda y lint de ejemplo.html tras declarar data-no-timeline en la muestra estática. No se probó render MP4, vista previa ni integración del Editor. No habilitar descargas automáticas.
