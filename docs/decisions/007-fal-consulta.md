# ADR 007 · Acceso de consulta a fal.ai

El 18/12/2026 se autorizó la instalación local del cliente oficial y la conexión sin consumo. La autorización se limita a la consulta de precios. No se autorizaron recargas, inferencias ni envío de guiones.

## Flujo y alcance

Abrir [Proveedores](http://127.0.0.1:4173/admin#proveedores) y usar **Verificar conexión**, o ejecutar `npm.cmd run fal:verificar` desde la raíz. La aplicación no contacta a fal al iniciar. El servidor local comprueba el rol de administrador y acepta una confirmación explícita. Usa el perfil único de confianza ya documentado. El usuario del sistema debe proteger su acceso al equipo y al archivo local. No exponer el puerto ni compartir el archivo.

La clave se lee bajo demanda en la memoria del servidor desde el archivo `.env` local excluido de Git. No se expone al navegador, SQLite, argumentos, registros ni al entorno de los procesos de medios. El archivo es texto plano. Antes de un despliegue se requiere un gestor de secretos y autenticación por usuario.

El [cliente JavaScript](https://fal.ai/docs/documentation/model-apis/inference/client-setup) analiza el identificador del modelo. Se probó su cola con un transporte ficticio y reintentos desactivados. Para la consulta real se utiliza HTTPS con fetch de Node contra la [API de estimación](https://fal.ai/docs/documentation/model-apis/pricing), separada del servicio de inferencia. Se pide la tarifa de cuenta para una imagen de 1024 × 1024 de FLUX Dev, sin texto, archivos, destino personalizable ni redirecciones. Solo se comunica el estado, un código HTTP de rechazo o un importe en USD cuando está completo.

## Pruebas y límites

La consulta externa necesitó acceso a red autorizado en el entorno restringido. El servicio devolvió una respuesta de cuenta con estado parcial y sin importe para la imagen. Se verificó también la ruta del servidor activo. La clave se aceptó para consultas. No se verificaron saldo ni permisos de inferencia. Una tarifa incompleta nunca significa costo cero. Cualquier producción de pago permanece bloqueada.

Pasaron las 25 pruebas de `node --test tests/fal.mjs tests/motor.mjs tests/panel.mjs`, las pruebas de navegador `node tests/panel-web.mjs` y `node tests/estudio.mjs` con cuenta simulada, y las de herramientas `node tests/codex.mjs` y `node tests/mcp.mjs`. Se comprobó el rechazo sin clave, la respuesta pública, el precio incompleto, el manejo de fallos sin reintentos y la exclusión de información sensible. [Procedencia](../security/SEGURIDAD_DEPENDENCIAS.md).
