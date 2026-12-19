# ADR 016 · Secciones del proyecto

18/12/2026. El usuario pidió que Guion, Personajes, Audio e Historial tengan un espacio propio como Agente y Escenas. Las seis vistas comparten el proyecto activo, el encabezado y la navegación. La dirección indica la sección. Recargar conserva la sección y usa el proyecto activo del navegador. Los botones Atrás y Adelante cambian de vista.

- Guion ofrece un índice por escena o grupo, narración y título editables, conteo de palabras y tiempos estimados. La estimación de lectura puede diferir de la voz sintetizada.
- Personajes reúne reparto, ficha y asignación por escena. La ficha requiere guardar o descartar antes de cambiar de sección. El selector de Escenas también permite iniciar una ficha.
- Audio permite probar la voz de una escena y ajustar el ritmo del proyecto. Música y subtítulos se aplican al exportar.
- Historial presenta una vista previa textual de cada revisión y las exportaciones del proyecto. Restaurar genera una revisión nueva. Las exportaciones listas se reproducen y descargan en la misma página. Desde el 19/12/2026 se llama Versiones y exportaciones y se abre desde el Editor, que ocupa su lugar en el menú ([ADR 020](020-vista-editor.md)).

Guion y Audio reutilizan el guardado automático del editor. La biblioteca del agente y el estudio siguen usando los mismos datos. No se modifica el esquema del motor. Los diálogos para acciones puntuales como crear proyectos y confirmar exportaciones se conservan.

La interfaz está en `public/secciones.js` y `public/secciones.css`, dentro de `prototypes/estudio/`. Ejecutar `node tests/secciones-web.mjs` para verificar las cuatro vistas a 1366, 390 y 320 px, teclado, navegación, cambios sin guardar, voz e historial. Los recorridos de agente y estudio prueban el intercambio de datos entre secciones, restauración y montaje.
