# ADR 006 · Administración de IA en el laboratorio

Decisión del 18/12/2026. Se autorizó probar la administración con datos simulados y cero gasto. Se mantiene pendiente la autorización para proveedores reales del [plan](../PLAN_IMPLEMENTACION.md). Se reutilizaron el [catálogo investigado y sus fuentes](005-agregadores.md), el [motor SQLite](003-nucleo-local.md) y el [servidor local](004-estudio-local.md). Sin dependencias nuevas ni claves.

## Configuración y registro

El administrador del motor gestiona una configuración por organización con versión y validación de campos en el servidor. La base conserva la selección principal de cada modalidad y un indicador booleano de credencial ficticia. El panel carece de adaptadores externos. Los cálculos compartidos trabajan en millonésimas de dólar y créditos enteros. Las tarifas y el valor del crédito se fijan en la cuenta de cada tarea cuando se cotiza. El motor revalida la versión al confirmar. Un cambio de tarifa conserva los recursos anteriores, sin volver a cobrar por su reutilización.

Se suma el consumo de tareas y las pruebas del panel en la misma transacción que valida el límite. Cada prueba usa un identificador de solicitud único. El histórico refleja las condiciones originales. Las tareas aún pendientes cuentan contra ambos topes, incluso al cruzar medianoche. Una vez resueltas se imputan a la fecha de confirmación en Lima (UTC−5). Si se cancelan sin consumo, desaparece la reserva. Este laboratorio recorre las operaciones del perfil para calcular los totales. Antes de escalar se requieren agregados por período, control de acceso web y una política de retención.

## Verificación local

- `node --test tests/motor.mjs tests/panel.mjs` cubre 20 pruebas de permisos, aislamiento, recuperación, costos, idempotencia, cambio de tarifa, cancelación, competencia por presupuesto y cambio de día y mes. Una prueba falló inicialmente al mezclar el reloj real con una fecha de prueba. Se corrigió el segundo arranque para usar el mismo reloj.
- `node tests/panel-web.mjs` verifica el acceso desde el estudio, teclado, vistas de 320, 390, 1280 y 1366 píxeles, credencial simulada, alta de proveedor y modelo, selección principal, comparación y un límite compartido. Se ajustó la distribución de los filtros recortados en celular. Se verificó el rechazo de una prueba y una exportación tras fijar el límite en cero, sin peticiones externas.
- `node tests/estudio.mjs` verifica el flujo hasta la descarga y reproducción de MP4, la edición selectiva, la cancelación y el reinicio. Se conservaron el costo de dos créditos por una corrección breve de voz y la reutilización de cinco de seis recursos en la muestra de prueba. También se ejecutaron las regresiones `node tests/costos.mjs` y `node tests/faro.mjs`.
- La prueba de teclado es parcial. Quedan pendientes lectores de pantalla, pruebas con usuarios y medición de calidad, velocidad y costo facturado por modelos reales.
