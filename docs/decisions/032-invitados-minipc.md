# 032 · Invitados y créditos en la mini PC

28/12/2026 · [Fase 3](../PLAN_SERVIDOR_MINIPC.md) en revisión sobre main 9442710.

## Operación

En modo servidor, el titular abre /admin → Invitados y créditos. La primera pestaña reúne invitaciones, cuentas y los diez últimos abonos. El acceso de Mi cuenta sigue disponible. El [panel local](../../prototypes/estudio/public/invitados.js) reutiliza el patrón de tarjetas del piloto retirado. No se ejecuta código de AWS.

Generar una invitación y copiar el enlace privado. Si se pierde, renovarlo invalida el anterior. Cuando el invitado activa su cuenta con el enlace, actualizar la lista. Empieza con cero créditos simulados. Elegir Asignar créditos, revisar el nuevo saldo estimado y confirmar. Solo el propietario puede abonar, de 1 a 1 000 000 de unidades enteras por operación. No hay vencimiento, pagos ni consumo externo. El saldo mostrado descuenta las reservas vigentes y los consumos. El espacio mostrado suma recursos únicos y archivos de salida por organización. Excluye cachés, archivos temporales y base de datos. La fase 4 reutiliza la medición para aplicar cuotas de admisión.

Pausar cierra las sesiones, invalida el acceso compartido de producción y bloquea el ingreso. El canal comprueba la sesión antes de enviar datos en cada ciclo de 750 ms. Se cancelan montajes en espera y se liberan reservas pendientes. Los análisis en espera pasan a fallido para poder volver a pedirlos. Los trabajos que ya se procesan pueden terminar. Reanudar no restaura sesiones ni relanza lo cancelado. Regenerar acceso invalida la contraseña y las sesiones anteriores según [ADR 031](031-cuentas-minipc.md).

## Implementación y verificación

- [Control HTTP](../../prototypes/estudio/puerta.mjs) y [operaciones de administración](../../prototypes/estudio/invitados.mjs). El actor se deduce de la sesión. Las rutas de administración se deniegan al invitado. Los precios de proveedor se omiten del plan y cotización. El MCP remoto continúa deshabilitado. Al incorporar tokens en fase 5 comprobar también la pausa antes de autorizar cada llamada.
- [Esquema](../../prototypes/motor/esquema.sql) y [motor](../../prototypes/motor/motor.mjs). Las instalaciones previas reemplazan la vista saldos dentro de una transacción. Los abonos se agregan antes de restar movimientos, sin multiplicar reservas. Un UUID repetido con el mismo destino e importe se reconoce sin duplicar. Cambiar sus datos causa conflicto.
- [Prueba](../../tests/servidor-invitados.mjs) con dos perfiles ficticios de Chrome y SQLite aislado. La copia sintética con consumo y reservas mantuvo 945 créditos disponibles. Con un abono de 30 pasó a 975. Se verificaron concurrencia, permisos, pausa, liberación de saldo, protección de proyectos y recuperación. Sin datos reales, exposición pública ni servidores activos al terminar.
