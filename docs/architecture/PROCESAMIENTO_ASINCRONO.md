# Ejecución y recuperación · 18/12/2026
Diseño con entrega al menos una vez. [PostgreSQL SELECT](https://www.postgresql.org/docs/current/sql-select.html) contempla SKIP LOCKED para consumidores de colas. Las [tareas en segundo plano de FastAPI](https://fastapi.tiangolo.com/tutorial/background-tasks/) se reservan para acciones ligeras.

```mermaid
stateDiagram-v2
 [*] --> pendiente
 pendiente --> reservado
 reservado --> ejecutando
 ejecutando --> validando
 validando --> listo
 ejecutando --> conciliacion
 conciliacion --> validando
 conciliacion --> pendiente
 ejecutando --> fallido
 reservado --> cancelado
 ejecutando --> cancelando
 cancelando --> cancelado
```

- Clave única por organización, tipo, hashes de dependencias efectivas, idioma, versión del proveedor y parámetros canónicos. Separar identidad de solicitud de la del recurso reutilizable. Regeneración voluntaria agrega variante. Revisiones irrelevantes del proyecto no rompen la caché.
- Al confirmar una cotización válida, bloquear saldo y cuota, reservar y crear las tareas en una transacción. Un trabajador reclama una preparada con bloqueo breve y arrendamiento renovable. Terminar la transacción antes de usar red. Limitar por organización, proveedor y clase CPU/GPU. Rotar organizaciones para evitar monopolios.
- Persistir el intento y clave externa antes del envío. Registrar identificador remoto, unidades y recepción. Con 429 respetar Retry-After, con fallos transitorios confirmados admitir hasta dos reintentos con espera exponencial y variación dentro del tope. Fallos de política, permisos o validación son terminales.
- Si se pierde respuesta o expira el arrendamiento después del envío, consultar el trabajo remoto o reconciliar manualmente antes de reenviar. Sin garantía del proveedor no se promete ejecución única. Si se cancela, detener despachos, solicitar cancelación remota, conciliar lo consumido y liberar saldo restante. Validar versión del arrendamiento al publicar para descartar respuestas tardías.
- Guardar objeto provisional, verificar huella y formato, enlazar archivo, liquidar asiento y habilitar dependientes atómicamente en base de datos. Barrer huérfanos con retención. Un fallo de mezcla no invalida generaciones. Reanudar desde el último nodo verificado.

El [núcleo local](../NUCLEO_LOCAL.md) verificó doble confirmación concurrente, caída antes y después del cargo simulado, agotamiento del saldo, cancelación en vuelo, fallo transaccional y restauración de revisiones. Pendientes webhooks duplicados o fuera de orden, límites de proveedores reales, cancelación durante render, recuperación del almacén de objetos y escalado distribuido.
