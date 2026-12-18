# ADR 004 · Estudio web para una sola persona

Decisión del 18/12/2026, limitada al paso 3 del [plan](../PLAN_IMPLEMENTACION.md). El objetivo es comprobar que una historia editada llegue a un MP4 descargable y que sea posible revisar el consumo simulado y recuperar el trabajo.

## Decisión
Mantener el [motor SQLite](003-nucleo-local.md) y servir los módulos de la interfaz desde el mismo proceso HTTP de Node. La interfaz usa HTML, CSS, JavaScript y Canvas. Así se aprovechan los componentes ya verificados sin instalar paquetes ni exigir un servicio de nube. Se difieren la separación de servicios y la autenticación de la [arquitectura propuesta](001-base.md). El color violeta identifica las acciones principales en este ensayo. La identidad visual definitiva queda abierta.

Cada revisión incluye escenas, personajes, planos y opciones de audio. El servidor vuelve a comprobar la revisión y el tope antes de confirmar. El identificador de la cotización identifica también la solicitud para que una respuesta perdida se pueda consultar sin duplicar la operación. La reserva y el consumo reflejan el simulador del motor. La caché física del montaje se mide aparte.

Un proceso hijo monta un proyecto a la vez. Chrome for Testing dibuja las láminas sin conexión, SAPI genera la voz y FFmpeg compone el archivo con tiempos derivados de las muestras de audio. El reproductor puede solicitar intervalos de bytes del MP4. Al reiniciar, el servidor vuelve a consultar los trabajos confirmados y retoma los pendientes. La cancelación del montaje se comprueba entre operaciones, por lo que una operación en curso puede tardar en terminar.

## Alcance y consecuencias
Un solo perfil de confianza para el equipo, escucha exclusiva en 127.0.0.1 y validación de sitio de origen en los cambios. Los archivos públicos permitidos se enumeran y los medios se sirven por identificador de trabajo terminado. Cualquier persona con acceso al equipo y al servicio local podría acceder al perfil. No exponer el puerto a la red. La caché de voz e ilustraciones es compartida por los ensayos en este equipo. Para ofrecer cuentas se necesitarán autenticación, aislamiento del almacenamiento, límites de uso y retención, además de las pruebas del motor.

## Referencias consultadas el 18/12/2026
- [HTTP de Node](https://nodejs.org/api/http.html) para el servidor y [Range en MDN](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Range) para la reproducción parcial.
- [Filtros de FFmpeg](https://ffmpeg.org/ffmpeg-filters.html) para movimiento y subtítulos. Las condiciones de reutilización de binarios y voz siguen sujetas a la revisión del [ensayo audiovisual](../ENSAYO_AUDIOVISUAL.md).
- [Pruebas en Playwright](https://playwright.dev/docs/test-assertions) y [rendimiento en Chrome DevTools](https://developer.chrome.com/docs/devtools/performance). Las mediciones y limitaciones de ABVideos se indican en la [guía de la prueba](../ESTUDIO_WEB.md).
