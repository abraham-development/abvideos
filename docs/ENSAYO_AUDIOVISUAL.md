# El faro de arena · ensayo local del 18/12/2026

Se produjo un relato ilustrado de seis escenas. El guion y el reparto son ficticios. Las composiciones, el movimiento y la música se generaron con código propio. El guion fijo y el lienzo programado sustituyen a los proveedores de texto e imagen para esta prueba. La voz procede del sistema. No se compró inferencia ni se aprovisionó infraestructura.

## Resultado comprobado
|Medida|Resultado|
|---|---|
|Entrega local|`entregas/el-faro-de-arena.mp4`, `entregas/el-faro-de-arena.srt` y `entregas/portada.jpg`, excluidos de Git|
|Contenedor|MP4, 19 060 161 bytes, metadatos de inicio rápido|
|Video|H.264, 1280 × 720, 30 fps, 1 150 cuadros, 38,333333 s|
|Audio|AAC estéreo, 48 kHz, 38,333333 s. Sonoridad integrada −15,9 LUFS y pico verdadero −2,6 dBFS según ebur128|
|Subtítulos|12 intervalos de frase en UTF-8, visibles en imagen y entregados también en SRT. No activar el archivo externo sobre la copia subtitulada para evitar texto duplicado.|
|SHA-256 del MP4|`eece10f5775dd2743e10c943b5201137ceff76f5e57bb06752599987188151c8`|
|Gasto externo|USD 0 en API. Sin medición de energía, depreciación o costo de trabajo.|

## Ensayo de edición
El borrador decía «Elena corrió». La versión final dice «Elena corrió hasta la torre». El segmento camino pasó de 133 a 153 fotogramas. La duración total pasó de 37,667 a 38,333 s. Solo cambió una clave de locución. Los otros cinco pares de video y audio de escena mantuvieron su SHA-256. La mezcla de música y el archivo final se ensamblaron de nuevo. Al repetir la versión final el motor encontró seis clips válidos sin necesidad de renderizar.

La narración se divide en archivos por frase. Se recorta silencio, se convierte a 48 kHz y se redondea cada duración al siguiente cuadro, 1 600 muestras. El plan acumula intervalos relativos para posicionar cada subtítulo. Se corrigió una diferencia inicial de 66,7 ms restableciendo las marcas de tiempo de la mezcla por número de muestras. [Las pruebas](../tests/faro.mjs) decodificaron ambas versiones, comprobaron intervalos y compararon la señal de cada locución con la mezcla final a la posición prevista. Correlaciones de 0,815 a 0,855, umbral técnico 0,70. Este control detecta desfases, sin juzgar pronunciación. Se revisaron visualmente fotogramas de las seis escenas y se escuchó una muestra del comienzo.

## Reproducción en esta máquina
PowerShell 7 o Windows PowerShell 5.1 para la voz, Node 26.13.1, [entorno local de Playwright y Chrome for Testing](HERRAMIENTAS.md), FFmpeg 9.1 y una voz española SAPI. Mantener las variables de proceso indicadas en HERRAMIENTAS. En una copia sin FFmpeg, seguir primero el [registro de procedencia](security/SEGURIDAD_DEPENDENCIAS.md). El ZIP y las dependencias ya están preparados en esta máquina.

```powershell
& ./prototypes/faro/voz.ps1
node prototypes/faro/escenas.mjs --borrador
node prototypes/faro/montaje.mjs --borrador
node prototypes/faro/escenas.mjs
node prototypes/faro/montaje.mjs
node tests/faro.mjs --entregar
```

Detenerse ante un error. La voz y el navegador pueden necesitar permiso de ejecución fuera del entorno restringido. `node tests/faro.mjs` comprueba los resultados sin volver a exportar. La opción `--entregar` actualiza los tres archivos de salida. Los planes, manifiestos, pistas y clips permanecen bajo `.tools/faro`. Variaciones de voz, tipografías o versión del sistema pueden afectar duración y huellas. El ejemplo utiliza archivos internos de confianza y ejecución secuencial. No exponerlo a cargas externas.

## Límites
La única voz española de escritorio enumerada fue Microsoft Helena Desktop (España). El guion está en español latinoamericano. No se ha validado un acento latinoamericano ni autorizado uso comercial de esa voz. No distribuir este ensayo como producto. Falta evaluar voz, identidad visual generativa, proveedores reales, concurrencia, recuperación tras fallo forzado y costos de 3–5 minutos. El siguiente paso técnico propuesto es simular interrupción, reanudación y conciliación de una operación con costo ficticio.
