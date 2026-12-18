# Inspección del entorno · 18/12/2026, Lima
La raíz `D:\Proyectos\abvideos` estaba vacía, incluso al incluir archivos ocultos. No había historial. Se inicializó `git init -b main`. Windows NT 10.0.26300.0 x64, unos 703 GB libres en D al inicio. Escritura normal en el proyecto. La protección del entorno requirió permisos puntuales para Git, .codex, red y procesos de prueba.

|Comprobación|Resultado|
|---|---|
|`[Environment]::OSVersion` y `[Runtime.InteropServices.RuntimeInformation]::OSArchitecture`|Windows x64|
|`node -v`, `npm.cmd -v`|26.13.1 y 11.20.0|
|`git --version`, `codex --version`|2.56.0.windows.4 y 0.178.0-alpha.5|
|`Get-Command`, VersionInfo del ejecutable|Node en Program Files, Chrome de sistema 159.0.8154.108. Navegador final independiente 159.0.8154.112.|

La primera consulta de versión de Codex advirtió que no pudo crear alias temporales en la carpeta del usuario. Las pruebas posteriores usaron CODEX_HOME aislado. Se compararon antes de instalar y después de las pruebas hash o ausencia de .codex/config.toml, .npmrc, .gitconfig, .bashrc y .zshrc del usuario, indicador de directorio o ausencia de .config y .rea, y PATH del usuario. Cero diferencias. La comprobación no cubre cada escritura del SO ni el contenido recursivo de esas carpetas.

El repositorio guarda manifiestos, ejecutores, documentación, investigación y pruebas. .tools aloja los datos desechables e ignorados, salvo scripts. Se difieren apps, servicios e infraestructura hasta autorizar desarrollo. Ver [reproducción](HERRAMIENTAS.md).
