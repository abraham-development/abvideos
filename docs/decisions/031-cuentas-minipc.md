# 031 · Acceso a la mini PC por invitación

28/12/2026 · [Plan](../PLAN_SERVIDOR_MINIPC.md) · Fase 2 aprobada en 9442710.

## Modos y límites

El inicio habitual sigue usando el estudio personal. Con `ABVIDEOS_SERVIDOR=1`, el [servidor](../../prototypes/estudio/servidor.mjs) usa un laboratorio independiente llamado servidor, vacío al inicio. No se trasladan proyectos personales. Ambos modos escuchan solo en 127.0.0.1. No usar al mismo tiempo en el mismo puerto. No exponer el modo personal.

El [alta del titular](../../prototypes/estudio/propietario.mjs) se ejecuta con `node prototypes/estudio/propietario.mjs` en una terminal interactiva, únicamente cuando el propietario autorice crear la cuenta de operación. No acepta argumentos. Oculta el correo, la contraseña y su confirmación. No reemplaza al propietario existente. En PowerShell, para una futura sesión de operación, establecer `$env:ABVIDEOS_SERVIDOR='1'` en la terminal dedicada, ejecutar `npm start` y abrir /acceso en el puerto local. Cerrar esa terminal al terminar.

En Mi cuenta, el propietario abre «Invitar o recuperar acceso», escribe el correo y copia el enlace. Se comparte por un canal privado. No enviar por registros ni incluir en capturas. Los enlaces actuales apuntan al propio equipo y no permiten invitar desde internet. Generar otro para el mismo correo invalida el anterior. Recuperar acceso invalida inmediatamente la contraseña vieja y las sesiones del invitado, incluso si este aún no abrió el enlace. Si vence, el propietario genera otro. No hay recuperación del titular desde la web.

## Controles

- [Cuentas](../../prototypes/estudio/cuentas.mjs) usa scrypt asíncrono con sal aleatoria, dos cálculos simultáneos como máximo y comparación de tamaño fijo. Admite de 12 a 128 caracteres. El límite en memoria es de cinco intentos por correo y sesenta globales en quince minutos. El éxito reinicia el contador de ese correo. Al reiniciar el proceso se restablecen los límites.
- Enlaces de 72 horas y sesiones de 12 horas o 30 días si se elige recordar. Secretos de 32 bytes aleatorios, solo sus huellas SHA-256 en SQLite. El alta de organización, preferencias, cuenta y consumo del enlace comparte una transacción. Recuperar conserva la organización.
- La [puerta HTTP](../../prototypes/estudio/puerta.mjs) usa la cookie local HttpOnly, SameSite=Lax y Path=/. El formato seguro __Host- está probado como función. El transporte HTTPS no está habilitado. La identidad de la sesión determina la organización. No se aceptan cabeceras de proxy para decidir el modo. El transporte MCP local sigue disponible en el estudio personal. El acceso remoto de agentes queda pendiente de la fase 5.
- El acceso web público se limita a /acceso, sus archivos, /salud y las operaciones de ingreso y activación. No hay registro abierto. Las rutas de administración exigen al titular. Desde la fase 3 los avisos revisan la vigencia antes de emitir en cada ciclo de 750 ms.

## Verificación

Desde la raíz, `node tests/servidor-cuentas.mjs` crea un laboratorio con UUID y ejecuta [pruebas de API y navegador](../../tests/servidor-cuentas.mjs). No ejecutar el comando operativo de alta para probar. La fase 3 y la exposición pública quedan fuera de esta entrega.
