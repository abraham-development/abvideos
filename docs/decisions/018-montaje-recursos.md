# ADR 018 · Montaje por pistas y recursos del proyecto

19/12/2026. Fase 1 del [Editor de video](../product/EDITOR_VIDEO.md), aprobada por el usuario. Es solo el motor: no hay vista del Editor (fase 3) ni exportación del montaje (fase 2). Todo es local, sin servicios externos ni gasto.

## Decisión

- **El montaje vive en la revisión.** `contexto.montaje` guarda pistas, clips, transiciones y vínculos. Cada cambio crea una revisión nueva, así que Historial, restaurar, duplicar, el agente y MCP lo conservan sin código adicional. Es independiente de las escenas: el guion y el storyboard siguen en `escenas`, y el montaje es la edición final.
- **Tiempo común.** Todo se mide en cuadros a 30 por segundo, la misma base que el montaje actual. Un intervalo `[inicio, fin)` no incluye su fin: al dividir en el cuadro 420, el primer tramo termina en 420 y el segundo empieza en 420 sin repetir cuadros. Un video importado a 24 cps se convierte a cuadros de 30 según su duración.
- **Clips.** Un clip de video o audio es `{id, recurso, entrada, salida, posicion}`: usa el tramo `[entrada, salida)` del recurso y se coloca en `posicion`. Los de audio admiten `volumen` de 0 a 2. Un subtítulo es `{id, texto, posicion, duracion}`. Pistas iniciales: Video, Audio original, Voz, Música y Subtítulos. Dentro de una pista los clips no se superponen: una operación que causaría superposición se rechaza y no desplaza los demás clips.
- **Vínculos.** Agrupan clips que se mueven, recortan, dividen y eliminan juntos, como la imagen y el sonido de un MP4 importado o la imagen, voz y subtítulos de una escena exportada. Los subtítulos no se parten al dividir: quedan del lado donde empiezan.
- **Transiciones.** `disolucion` entre dos clips contiguos de una pista de video, o `negro` al entrar o salir de un clip, de hasta 3 s. Si mover o recortar deja de unir los clips, la transición se retira. La fase 2 decidirá cómo componerlas cuando falte material a ambos lados del corte.
- **Operaciones únicas.** [`public/montaje.js`](../../prototypes/estudio/public/montaje.js) define `operar(montaje, operacion, {recursos})` con `agregar`, `dividir`, `mover`, `recortar`, `eliminar`, `volumen`, `vincular`, `desvincular`, `subtitulo`, `transicion` y `quitarTransicion`. Lo comparten el servidor y, en las fases siguientes, la vista, el intérprete de instrucciones y MCP. La API es `POST /api/editar-montaje` con `{proyecto, revision, operacion}` y devuelve el proyecto y los identificadores nuevos.

## Recursos

- **Importación.** `POST /api/importar?proyecto=…&nombre=…` recibe el archivo como flujo binario (`application/octet-stream`) con la misma comprobación de origen que el resto de la API y sin aceptar clientes MCP. El máximo es 2 GB. [`editor.mjs`](../../prototypes/estudio/editor.mjs) calcula la huella mientras escribe, analiza el archivo con ffprobe y lo guarda en `.tools/faro/recursos/<sha256>.<ext>`. Ese archivo no se vuelve a escribir: si llega otra vez, se reutiliza.
- **Formatos admitidos.** MP4 con video H.264 y audio AAC (o sin audio), PNG, JPEG, WAV en PCM, MP3 y SRT en UTF-8. El contenido debe coincidir con la extensión. Cada rechazo explica la causa: códec, extensión, archivo vacío, tamaño o archivo ilegible. El SRT se convierte a cuadros, se quitan etiquetas y un subtítulo termina donde empieza el siguiente.
- **Aislamiento.** La tabla `recursos_proyecto` del motor autoriza a cada proyecto a usar un archivo. Al guardar cualquier revisión, el motor comprueba que cada clip use recursos de ese proyecto y dentro de su duración, sea cual sea el camino (editor, guardado manual, agente o MCP). Duplicar un proyecto comparte sus recursos con la copia. La exportación de datos lista los recursos sin rutas locales. La tabla `recursos` existente sigue siendo la caché de resultados de proveedores.
- **Desde un proyecto anterior.** `POST /api/montaje-desde-render` toma la última exportación lista del proyecto. Registra como recursos los segmentos de imagen y voz de cada escena y la música, y arma un montaje con imagen, voz y subtítulos vinculados por escena. Comprueba la huella de cada archivo. La música se copia una vez a `recursos/` y entra con volumen 0,67, el mismo peso que la mezcla actual. Si el proyecto ya tiene montaje, hay que confirmar el reemplazo.
- **Proyecto sin guion.** `crear` admite `tipo: 'video'` con un clip vacío. La vista para elegirlo llega en la fase 3.

## Verificación

`node --test tests/editor.mjs` (`npm.cmd run test:editor`) genera archivos de prueba con FFmpeg en `.tools/editor-pruebas/` y cubre:

- División en el segundo 14 sin cuadros repetidos, con el audio vinculado. El subtítulo posterior pasa al grupo derecho, se mueve y se recorta en sincronía. Además, superposiciones y material inexistente antes y después del recurso.
- Los seis formatos y cinco rechazos: MPEG-4, texto con extensión MP4, PNG disfrazado de JPEG, MOV y WAV con extensión MP3.
- Aislamiento por proyecto, organización y rol, duplicación y exportación de datos.
- Un proyecto sin guion que importa, divide, mueve, recorta y ajusta volumen, se reabre igual y conserva el montaje tras una edición manual y al duplicar. El original queda intacto. Un recurso de otro proyecto se rechaza por la operación y por un guardado forjado. También se prueban rechazos de importación por formato, tamaño, proyecto, origen y cliente MCP.
- Un proyecto de dos escenas exportado de verdad con voz, Chrome y FFmpeg que se convierte en montaje y se divide.

También pasaron sin cambios las pruebas del agente, la cuenta, el motor, el panel, la secuencia, fal, MCP y los recorridos de secciones, agente, cuenta, panel, producción en vivo y estudio con ensayo.

## Límites

Hasta 12 pistas, 4000 clips, 4 horas, subtítulos de 300 caracteres y SRT de 3000 entradas. La importación de un archivo grande consume el envío completo antes de informar que supera el máximo. No hay borrado de recursos: los archivos quedan en `.tools/faro/recursos/` sin purga automática. Separar voz y música de un audio mezclado, analizar con IA y generar material quedan para la fase 5 con autorización aparte.
