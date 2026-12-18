# Motor audiovisual · diseño, 18/12/2026
Hipótesis independiente. La unidad editorial es la escena. La unidad de costo es cada operación sobre un recurso. Ambas tienen revisiones. [FFmpeg](https://ffmpeg.org/ffmpeg-filters.html) documenta zoompan, scale, crop, subtitles, amix, loudnorm, xfade y concat. El [ensayo de 38,33 s](../ENSAYO_AUDIOVISUAL.md) valida un subconjunto local con subtítulos dibujados en el lienzo y cortes directos.

```mermaid
flowchart TD
 I[Idea o texto] --> H[Historia y capítulos]
 H --> G[Guion validado]
 G --> C[Elenco y escenarios aprobados]
 C --> P[Escenas y planos ordenados]
 P --> T[Narración por fragmento]
 P --> S[Storyboard]
 S --> V[Imágenes y movimiento]
 V --> K[Clips opcionales]
 T --> D[Duración y subtítulos]
 D --> M[Composición por escena]
 V --> M
 K --> M
 M --> F[Montaje y mezcla musical opcional]
 F --> Q[Control, MP4 y manifiesto]
```

1. Guardar por separado idea, texto aprobado y guion estructurado. Validar orden, identificadores y referencias antes de reservar. Dividir por cambio de acción, lugar o intención. El guion conserva la versión del resumen de cada capítulo.
2. Cotizar guion, fichas y planos. Aprobar composición en miniaturas. Una referencia puede costar tanto como una imagen. Conservar rostro y vestuario como entradas versionadas. Generar imágenes y voz en paralelo después de aprobar el guion. En modo económico solo animar encuadre con márgenes seguros.
3. Sintetizar por frase o bloque respiratorio, guardar audio normalizado a 48 kHz y medir muestras. Añadir silencios explícitos. Si la voz excede el objetivo, ofrecer reescritura, plano adicional o ampliar duración. Prohibido cortar palabras. Para varias voces, asignar intervalos por interlocutor y una pista por rol.
4. Mantener tiempos enteros en muestras y traducir límites acumulados a fotogramas a 30 fps. Cada cuadro dura 1 600 muestras. Alinear subtítulos por marcas del proveedor o por fragmentos medidos, con ajuste manual. Corregir saltos de línea y probar nombres propios. Distribuir los cuadros restantes por pesos narrativos. Someter a revisión los clips más cortos que su intervalo.
5. Renderizar segmentos homogéneos, conservar audio maestro sin compresión con pérdida hasta el cierre. Para cortes simples sumar duraciones. En fundido restar una sola vez la intersección y proteger voz con márgenes de silencio. Mezclar música con reducción durante el habla. Subtítulos en tiempos locales hasta ensamblar el archivo global. Exportación propuesta MP4 a 1280×720, 16:9, H.264 y AAC previa revisión de licencias.
6. Verificar con ffprobe y decodificación completa. Comprobar cuadros inicial y final, duración, subtítulos monótonos dentro de rango y ausencia de silencios inesperados. Publicar mediante cambio atómico de puntero después de verificar hash.

## Ejemplo de invalidación
Dos escenas de 7 y 9 s con corte duran 16 s. Si la primera voz pasa a 8 s, el inicio de la segunda pasa de 336 000 a 384 000 muestras. Se regeneran la primera voz, sus tiempos y segmento, y el índice de montaje y mezcla. La segunda imagen, voz y segmento local conservan hashes. Si hay fundido de 0,5 s el total queda en 16,5 s. No confundir reensamblar con pagar de nuevo las generaciones.

Autoguardado con revisión esperada y confirmación visible. Conservar última exportación válida ante fallos. [Trabajos](PROCESAMIENTO_ASINCRONO.md) define recuperación. Comparar costo por minuto aceptado y tiempo de revisión contra generación completa antes de ampliar a 5, 10, 20, 30, 50 y 60 min.
