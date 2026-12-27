# 030 · Marco de la interfaz con barra lateral y accesos

27 de diciembre de 2026. Pedido del propietario. Solo en el estudio local.

## Decisión

El estudio, Mi cuenta y Administración comparten [marco.js](../../prototypes/estudio/public/marco.js) y [marco.css](../../prototypes/estudio/public/marco.css).

- **Barra lateral.** Tres grupos que se pliegan por separado: Espacio de trabajo, Proyecto y Administración. Desde 1100 px se contrae a iconos y recuerda su estado en el navegador. Entre 851 y 1099 px muestra iconos y se abre sobre el contenido. En teléfono se mantiene la barra inferior del proyecto y el menú completo se abre como cajón.
- **Secciones independientes.** Escenas, Guion, Personajes, Audio y Editor están al mismo nivel que Agente. Sustituye la jerarquía visual de la [ADR 027](027-agente-subsecciones.md). Sus funciones no cambian.
- **Barra superior.** Título y guardado a la izquierda. Acciones del proyecto, Iniciar sesión y Crear cuenta a la derecha. En teléfono Crear cuenta queda dentro de la página de acceso. Los créditos pasaron a la barra lateral.
- **Salida segura.** Los enlaces del marco guardan lo pendiente antes de cambiar de página.

## Acceso sin servicio de cuentas

[/acceso](../../prototypes/estudio/public/acceso.html) es solo la interfaz. Valida en el navegador, no envía ni guarda datos, vacía las contraseñas y lo explica en pantalla. El estudio local sigue abierto en localhost sin cuenta. No publicar esta página como acceso real. En el piloto de la [ADR 029](029-piloto-aws.md) el registro público sigue cerrado: al conectarla hay que decidir si Crear cuenta activa una invitación o solicita acceso.

## Verificación

[interfaz-web](../../tests/interfaz-web.mjs) comprueba estado recordado, grupos, nombres accesibles, contraste de Crear cuenta, guardado al salir, ausencia de envíos en el acceso y anchos de 1440, 1000, 390 y 320 px. Las capturas quedan en `entregas/interfaz`, fuera de Git.
