# 033 · Dirección de entrega y límites de la mini PC

29/12/2026 · [Plan de la mini PC](../PLAN_SERVIDOR_MINIPC.md) · Fase 4 en revisión local sobre c97b5d5.

## Dirección y sesión

`ABVIDEOS_URL_PUBLICA` es opcional en modo servidor. Acepta un origen HTTPS canónico como `https://videos.example.test`, sin barra final, ruta, credenciales, parámetros ni fragmento. El servidor escucha en 127.0.0.1. Para la fase de publicación, el proxy deberá entregar el Host público exacto y conservar Origin cuando esté presente. Las cabeceras reenviadas no cambian esas comprobaciones. Si llega Origin, debe coincidir con el origen de Host. Los POST requieren Origin.

Los enlaces de invitación y entrega usan la dirección configurada. El MP4 y las solicitudes de rango validan la sesión y la organización. Al abrir un MP4 sin sesión, el navegador ofrece ingresar y regresar al video. La ruta pública usa la cookie Secure con prefijo __Host-, HSTS de un año y Referrer-Policy no-referrer. La conexión local usa su propia cookie de prueba.

## Admisión de cargas y trabajos

| Variable de entorno | Valor preliminar |
|---|---:|
| ABVIDEOS_CUOTA_BYTES | 5 000 000 000 |
| ABVIDEOS_ARCHIVO_BYTES | 500 000 000 |
| ABVIDEOS_COLA_MAXIMA | 2 |
| ABVIDEOS_DISCO_MINIMO_BYTES | 20 000 000 000 |

La cuota y el límite de espera son por invitado. El tamaño por archivo y el espacio libre aplican también al propietario en modo servidor. Se mide el espacio disponible en el volumen de medios. Las cargas con tamaño declarado reservan espacio antes de abrir el temporal. Las cargas sin tamaño comprueban cada bloque antes de escribirlo. Cada organización contabiliza una vez los archivos almacenados que referencia, incluso si otra organización usa el mismo archivo físico. La reserva de una carga es conservadora hasta calcular la huella. Si el archivo excede el espacio disponible durante la carga, se rechaza aunque al completar hubiera resultado idéntico a otro.

El conteo incluye originales referenciados y salidas registradas. Las cachés, temporales y bases de datos quedan fuera del total por invitado. Las cargas y copias de recursos comprueban disco y cuota al admitir la escritura. Las tareas de producción, montaje y análisis comprueban espacio y espera al entrar en cola. El planificador espera si el disco cae bajo el mínimo antes de iniciar una composición. La comprobación del disco es de admisión. Un render ya iniciado y las cachés de FFmpeg no tienen un límite estricto de bytes durante su ejecución.

## Medios y registros

Las importaciones usan archivos temporales cerrados y retirados al rechazar o interrumpir la carga. Los nombres finales se calculan por huella. El procesamiento permite formatos de entrada conocidos y acceso de archivo local. Se desactivan las referencias externas de MP4 al inspeccionar y montar medios. Las pruebas de regresión cubren los formatos existentes. [Documentación de formatos de FFmpeg](https://ffmpeg.org/ffmpeg-formats.html) y [protocolos de FFmpeg](https://ffmpeg.org/ffmpeg-protocols.html).

Los registros del servidor contienen hora, tipo de acceso y código HTTP. No se registran rutas, fragmentos de invitaciones, guiones, cookies, contraseñas ni correos.

## Prueba local

Ejecutar `node tests/servidor-limites.mjs`. Usa una base aleatoria, sesiones ficticias y peticiones HTTP al puerto local con el Host de ejemplo. Comprueba origen, cabeceras, autorización y rango del MP4, tamaños, cuotas, cola, duplicados, disco bajo y una subida interrumpida. La prueba verifica el comportamiento detrás de un futuro proxy HTTPS sin iniciar TLS ni abrir túneles.
