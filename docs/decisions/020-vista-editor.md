# ADR 020 · Vista del Editor y recuperación

19/12/2026. Fase 3 del [Editor de video](../product/EDITOR_VIDEO.md), aprobada por el usuario. Usa el [montaje por pistas](018-montaje-recursos.md) y su [vista previa y exportación](019-salida-montaje.md). Todo es local, sin servicios externos ni gasto.

## Decisión

- **Editor reemplaza a Historial** en la navegación del proyecto, con un ícono de tijeras. La antigua vista pasa a llamarse **Versiones y exportaciones** y se abre desde la cabecera del Editor. El enlace `#historial` sigue funcionando y marca Editor en el menú. Esa página suma los montajes exportados (ver, descargar MP4 y SRT) y, en cada versión anterior, **Restaurar solo el montaje** además de restaurar todo el proyecto.
- **Vista compacta por defecto**, como en la [maqueta](../product/editor-vistas.html):
  - vista previa grande;
  - tira de miniaturas con regla;
  - selección con bordes blancos y asas;
  - campo de instrucciones.

  **Mostrar pistas** despliega Video, Audio original, Voz, Música y Subtítulos debajo y reduce la imagen. El texto, la selección y el cursor se conservan al cambiar de vista porque no se vuelve a construir la página.
- **Selección.** Se arrastra cualquiera de las asas o se dibuja una nueva sobre la tira. Un clic sin arrastrar coloca el cursor. Con el teclado:
  - las asas son controles deslizantes: flechas de 1 s, Mayús + flecha de un cuadro, Re Pág y Av Pág de 10 s, Inicio y Fin;
  - los campos de inicio y fin aceptan `mm:ss:cc` (cc son cuadros de 00 a 29) o segundos. Si un extremo cruza al otro, el otro se desplaza y la selección conserva su duración.
- **Herramientas de clip.** Al elegir un bloque en las pistas aparecen las herramientas que admite:
  - dividir en el cursor, mover al cursor, ajustar a la selección y eliminar;
  - volumen de 0 a 200 % en audio;
  - disolución con el siguiente y fundido a negro en video;
  - texto en subtítulos;
  - desvincular y quitar transiciones.

  La selección también permite añadir un subtítulo. Todas usan `editar-montaje`, la misma operación que la API y, en la fase 4, MCP.
- **Importar** acepta varios archivos a la vez y los añade al final de la pista que les corresponde: videos e imágenes en Video (con su sonido en Audio original), audio en Música y SRT en Subtítulos. Un proyecto nuevo puede empezar con **Editar mis videos**. Si el proyecto ya se exportó, **Usar la última exportación** arma el montaje desde sus escenas.
- **Vista previa** de la selección (hasta 60 s) y **Exportar montaje** usan la cola de la fase 2. El avance se ve en la barra de herramientas y un aviso indica cuándo descargar.
- El campo de instrucciones se muestra y conserva su texto. Interpretarlo corresponde a la fase 4.

## Recuperación

- **Restaurar es una operación del montaje.** `restaurar` con `revision` trae el montaje completo de esa versión. Con `inicio`, `fin` y `pistas` trae solo ese tramo de esas pistas. Fuera del tramo y en las demás pistas nada cambia. Siempre se crea una versión nueva, así una restauración también se puede deshacer.
- **Tramo.** En el montaje actual se vacía el tramo, recortando o partiendo los clips que lo cruzan. Luego se copia el tramo de la versión anterior. Los clips que el tramo corta pierden su vínculo, para que al moverlos no arrastren partes que ya no les corresponden. Las transiciones y los vínculos que quedan enteros dentro del tramo vuelven con sus clips. Como el tramo se identifica por posición en la línea de tiempo, no hay ambigüedad aunque los clips hayan cambiado.
- **Deshacer y rehacer** (botones, Ctrl+Z, Ctrl+Y y Ctrl+Mayús+Z fuera de los campos de texto) restauran el montaje de la versión anterior o posterior. La pila vive en la pestaña y se reinicia al recargar o cambiar de proyecto. Las versiones siguen en Versiones y exportaciones.

## Verificación

`node tests/editor-web.mjs` recorre en Chrome for Testing, sin solicitudes externas ni errores de JavaScript:

1. El antiguo enlace `#historial` abre Versiones y exportaciones con Editor marcado.
2. Se crea un proyecto **Editar mis videos** y se importan dos videos.
3. Se conservan el texto y la selección al mostrar y ocultar pistas.
4. Se prueban las asas con el teclado, con el foco visible, y con un arrastre del puntero.
5. Se corta en el segundo 14, se desvincula y se quita la imagen del tramo derecho, y después se baja la música al 40 %.
6. Se restaura solo la pista Video de 00:10 a 00:20 desde la versión con el corte. Tras recargar, la imagen es continua y la música sigue en 40 %.
7. Se cambia el volumen, se deshace con Ctrl+Z y se rehace con el botón.
8. Se reproduce la vista previa de la selección y se exporta el montaje.
9. Se descarga el MP4 desde Versiones y exportaciones y se consulta una versión anterior.
10. Se revisan los anchos de 1366, 390 y 320 px.

`node --test tests/editor.mjs` suma la prueba del modelo para restaurar el tramo, el montaje completo, una versión sin montaje y una transición dentro del tramo. `tests/secciones-web.mjs`, `tests/agente-web.mjs` y `tests/estudio.mjs` se adaptaron al nuevo menú.

## Límites

- La pila de deshacer no sobrevive a una recarga.
- La vista previa necesita componer el tramo y no reproduce en vivo mientras se arrastra.
- No hay arrastre de clips dentro de las pistas: se mueven con el cursor.
- La recuperación por escenas de guion completas sigue en Versiones y exportaciones.
- No se probó con lectores de pantalla ni con usuarios.
