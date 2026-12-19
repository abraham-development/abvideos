# ADR 023 · Vercel AI Gateway y piloto de edición

19/12/2026 · Continuación de la fase 5 sobre 9619cef.

## Administración y credenciales

[Administración](http://127.0.0.1:4173/admin#proveedores) incorpora Vercel AI Gateway una vez y conserva los modelos principales. No se precargaron modelos con tarifas inventadas. El interruptor afecta la simulación. La verificación real es una acción separada. Solo al pulsar «Verificar Vercel» el [servidor](../../prototypes/estudio/credenciales.mjs) lee `AI_GATEWAY_API_KEY` y solicita `GET /v1/credits`. Descarta el cuerpo y devuelve un estado. Véanse [autenticación](https://vercel.com/docs/ai-gateway/authentication-and-byok) y [API REST de Vercel](https://vercel.com/docs/ai-gateway/sdks-and-apis/rest-api).

En este equipo se desactivó la herencia de permisos de .env. Conservan acceso propietario, SYSTEM y administradores. No se debe copiar el archivo ni imprimir valores para depurar. Si se reemplaza, comprobar de nuevo los permisos. El archivo sigue en texto plano y es legible por procesos de la cuenta. La exclusión en Git y Cursor no sustituye esos permisos ni un gestor de secretos. El estudio es un prototipo local de confianza.

## Piloto sin envío por defecto

El [piloto manual](../../prototypes/estudio/piloto-edicion.mjs) se ejecuta desde la raíz con `node prototypes/estudio/piloto-edicion.mjs` para preparar localmente cinco segundos de la muestra propia de Belén sin audio. La salida se guarda en .tools/estudio/piloto-edicion. Se propone añadir lluvia, conservar el encuadre y la luz de la estrella. El piloto está separado de la interfaz y de MCP.

[Tarifa pública de fal.ai](https://fal.ai/models/xai/grok-imagine-video/edit-video) consultada el 19/12/2026. Para cinco segundos de entrada y salida, a 480p se estiman USD 0,05 por la entrada y USD 0,25 por la salida. A 720p serían USD 0,40 en total. El [contrato del modelo](https://fal.ai/models/xai/grok-imagine-video/edit-video/api) indica que trunca la entrada a ocho segundos. La estimación no es una garantía de precio de cuenta ni un límite impuesto al proveedor.

Antes del envío confirmar autorización de la muestra, el texto, el destinatario y el importe. Revisar la tarifa vigente. El modo de envío requiere una opción explícita y la huella del archivo. Se reserva una única orden local antes de subir el video. Si la respuesta es incierta, revisar la cuenta y reconciliar el consumo sin repetir la solicitud. Con identificador recibido, `--consultar` consulta el estado y descarga el resultado. No almacenar enlaces firmados ni incluir credenciales en diagnósticos. No se ha probado la red de pago ni la calidad de salida. [Pruebas de aislamiento y reintentos](../../tests/credenciales.mjs).

## Envío autorizado y resultado

19/12/2026. El usuario autorizó una sola prueba de edición con la muestra de Belén de 5 s a 480p y un costo estimado de US$ 0,30. El envío usó `node prototypes/estudio/piloto-edicion.mjs --autorizar-belen-5s <huella>` una vez, con la huella `e056a1cb…bfee1eb`. La orden local quedó como «enviado» antes de la respuesta del servicio y no hubo reintentos.

- El servicio respondió en cola y completó el trabajo. El estado llegó a `COMPLETED` tras unos 45 segundos de consultas de lectura.
- El resultado (`.tools/estudio/piloto-edicion/resultado.mp4`) es H.264 de 852×478 y 4,71 s, sin audio. La entrada era de 854×480 y 5 s. Hay que revisar esta diferencia antes de usar el modelo en producción.
- Se revisó un cuadro a 2,5 s. Aparece lluvia fina sobre la escena. La estrella, las luces cálidas, los edificios, las palmeras y el encuadre se conservan. La estrella cambia de forma y tiene más puntas.
- El script no devuelve el costo cobrado. Confirmar el consumo real en la cuenta de fal.ai antes de otra prueba.

El texto enviado añadió «el encuadre» y «Sin texto» respecto de la instrucción que se mostró al usuario. No se envió ningún otro archivo ni texto. Cualquier nueva prueba requiere autorización expresa.
