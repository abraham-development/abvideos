# ADR 022 · Análisis local y comparación de variantes

19/12/2026 · Primera parte de la fase 5 del [Editor](../product/EDITOR_VIDEO.md).

## Uso

En [Editor](http://127.0.0.1:4173/#editor), importar un video o abrir un montaje. Seleccionar hasta 60 segundos y desplegar **Análisis y variantes del tramo**. El campo de instrucciones también puede sugerir una tarea. Por ejemplo, «Haz que llueva de 1 a 3 segundos» selecciona el intervalo y ofrece preparar una variante. El usuario revisa la selección y el costo antes de procesar.

| Tarea | Resultado y límite |
|---|---|
| Detectar cortes y color | Diferencias entre fotogramas reducidos, luminosidad y RGB medios. Cada marca selecciona el entorno del posible corte. Un destello también puede producir una marca. |
| Encontrar silencios | Intervalos de al menos 0,4 s por debajo de unos −40 dBFS en la mezcla. Elegir una marca selecciona el tramo sin borrarlo. La música puede ocultar las pausas. |
| Transcribir en español | El reconocedor de escritorio de Windows procesa un WAV temporal. Se revisan las frases y se pueden insertar como subtítulos. Requiere PowerShell 7 y reconocimiento en español instalado. Si ya hay subtítulos superpuestos, se pide revisarlos. |
| Separar centro y ambiente | Dos archivos WAV reproducibles con la suma y la diferencia de los canales. El centro puede contener música y los lados pueden quedar vacíos en mono. Es una aproximación estéreo. |
| Lluvia, noche y blanco y negro | Efectos locales de demostración, sin generación de IA externa. Se comparan dos reproductores. Aplicar crea una capa de video por encima del montaje y mantiene intactos el audio y los originales. Se puede deshacer. |

## Flujo técnico

- [Interfaz](../../prototypes/estudio/public/analisis.js) y MCP comparten [la cola del Editor](../../prototypes/estudio/ensayos-editor.mjs). La selección usa cuadros a 30 fps, con extremo final excluido. Se comprueba la revisión antes de insertar una capa. Las variantes tardías se conservan para revisión.
- La API web expone `analizar-tramo`, `resultados-tramo` y `resolver-tramo`. En MCP, usar `analizar_tramo` con proyecto, revisión, solicitud, inicio, fin y modo, consultar `resultados_tramo` con proyecto y trabajo y llamar a `resolver_tramo` con revisión actual, solicitud nueva, trabajo y acción `aplicar` o `descartar`. Solo la persona decide las propuestas iniciadas desde la web. Las propuestas del agente se pueden resolver por MCP dentro del encargo. Una pausa impide nuevas acciones del agente. Un proceso local iniciado puede acabar sin alterar el montaje.
- Los modos son `escenas`, `silencios`, `transcribir`, `separar`, `lluvia`, `noche` y `monocromo`. El [proceso local](../../prototypes/estudio/analizar-tramo.mjs) usa FFmpeg y el [reconocedor de voz](../../prototypes/estudio/transcribir.ps1). Solo se procesa bajo pedido. Se reutilizan resultados compatibles dentro del mismo proyecto. Al reiniciar se liberan las reservas de los procesos interrumpidos.
- El análisis es gratuito. Para ensayar el flujo de variantes se eligió un crédito simulado por segundo iniciado. MCP requiere un campo `tope` y un presupuesto de proyecto vigente. En la web se confirma el costo al preparar la variante y se respeta el límite de los proyectos compartidos. Los trabajos en espera o en curso reservan saldo. Los terminados consumen una vez, incluso si se descartan. Esta regla de ensayo no fija un precio comercial.
- Los medios y derivados se guardan en el equipo en `.tools/faro`. El prototipo sigue usando una sesión local de confianza. Antes de producción faltan políticas de retención, autenticación para servir medios y pruebas con material autorizado.

## Evidencia y pendientes

[Prueba local](../../tests/editor-analisis.mjs) con video sintético que cruza un corte, silencio conocido, mezcla, dos proyectos, pausa, reintentos, tope insuficiente, descarte y revisión tardía. Ejecutar `npm.cmd run test:analisis` y añadir `-- --voz` en equipos con síntesis y reconocimiento en español. La [prueba web](../../tests/editor-web.mjs) verifica reproducción conjunta, saldo, aprobación y deshacer en Chrome.

Quedan pendientes el análisis semántico de imágenes, el aislamiento de voz mediante modelos, el procesamiento continuo de intervalos largos y la regeneración generativa. La activación de proveedores, el envío de medios y el gasto real requieren autorización independiente. El siguiente ensayo real debe fijar material, intervalo y costo máximo antes de solicitarlo.
