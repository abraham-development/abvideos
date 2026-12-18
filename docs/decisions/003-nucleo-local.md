# ADR 003 · Persistencia y recuperación en el laboratorio

Decisión del 18/12/2026 válida para el paso 2. La [arquitectura objetivo](001-base.md) sigue proponiendo PostgreSQL para múltiples usuarios. El laboratorio utiliza Node 26.13.1 con SQLite 3.54.1 integrado. Se comprobó la versión con `SELECT sqlite_version()`. Sin instalar paquetes, servicios ni controladores.

## Alternativas
- Los archivos JSON bastan para registrar un render. Coordinar varias reservas, turnos y asientos sobre esos archivos añadiría lógica de bloqueo y recuperación.
- Un servidor PostgreSQL permitiría ensayar las políticas del entorno final. Exigiría preparar otro servicio y su administración. Se difiere al piloto.
- Dos bases SQLite independientes permiten interrumpir el proceso entre la confirmación del proveedor y la liquidación del motor. Evitan una transacción compartida artificial que ocultaría la pérdida de respuesta.

## Garantías y límites
El [módulo de Node](https://nodejs.org/api/sqlite.html) permite esperar hasta cinco segundos por un bloqueo en esta configuración. Las escrituras toman una [transacción inmediata](https://www.sqlite.org/lang_transaction.html) breve. Nunca se mantiene esa transacción al solicitar un recurso. Se habilitan [claves foráneas compuestas](https://sqlite.org/foreignkeys.html) con organización, WAL y sincronización FULL. [WAL](https://sqlite.org/wal.html) admite lectores concurrentes y un escritor a la vez en cada base. Al agotar la espera el proceso recibe un error y debe revisar la operación usando su clave de solicitud.

La cola procesa una organización elegida por el ejecutor local. El control del turno descarta respuestas obsoletas. El simulador garantiza que una solicitud tardía con clave cerrada no pueda cobrar. Un proveedor externo que no permita descartar un cargo futuro requerirá conciliación manual o un mecanismo equivalente antes de reintentar. Hasta entonces mantener la reserva.

Esta prueba no valida rendimiento distribuido, aislamiento por políticas del servidor, autenticación de personas, pérdida física de disco o entrega única en servicios externos. Revisar antes de exponer cualquier interfaz a terceros. Fuentes oficiales consultadas el 18/12/2026.
