# ADR 013 · Panel de usuario local «Mi cuenta»

18/12/2026. Ampliación del [estudio local](../ESTUDIO_WEB.md) pedida para que la aplicación sea minimalista pero completa. Todo ocurre en el equipo, sin cuentas reales, pagos, nube ni envíos externos. Cubre la parte local de «Cuenta, ayuda y administración» e «Historial y créditos» de la [experiencia de usuario](../product/EXPERIENCIA_USUARIO.md) y de [RF13](../product/REQUISITOS_FUNCIONALES.md).

## Decisión

Una página propia en `/cuenta` con el mismo lenguaje visual que el [panel de IA](../PANEL_IA.md). Tiene un resumen de tres cifras y cinco secciones. Se llega desde el avatar del estudio o desde **Mis proyectos → Mi cuenta**.

|Sección|Qué permite|
|---|---|
|Proyectos|Filtrar activos, archivados o todos. Abrir en el estudio, renombrar, duplicar, archivar y restaurar.|
|Videos|Ver cada exportación con su estado y duración, reproducirla y descargar MP4 y SRT.|
|Créditos|Saldo inicial, disponible, reservado y consumido. Movimientos agrupados por exportación con reserva, consumo y liberación.|
|Preferencias|Nombre visible para el avatar. Ritmo, música y subtítulos predeterminados para proyectos nuevos. Idioma fijo en español latinoamericano.|
|Privacidad y ayuda|Descargar mis datos en JSON, explicación de la conservación local y preguntas frecuentes.|

## Reglas

- **Archivar no borra.** La tabla `archivados` solo marca el proyecto. Sus revisiones, trabajos y movimientos se conservan. Siempre debe quedar un proyecto activo para que el estudio pueda abrirse. El borrado definitivo queda fuera hasta definir la política de retención y la confirmación de derechos.
- **Preferencias por persona y organización.** La tabla `preferencias` guarda JSON de hasta 2000 caracteres. El motor solo aísla y limita. El estudio valida el contenido con `preferencias()` de `modelo.mjs`. Solo afectan a proyectos nuevos.
- **Permisos.** Renombrar, duplicar y archivar exigen el permiso de edición. Un lector puede consultar, exportar sus datos y guardar sus propias preferencias con el permiso `propio`, que nunca alcanza datos del proyecto. Otra organización recibe `Acceso denegado`.
- **Exportación de datos.** `exportar()` incluye perfil, preferencias, saldo, la versión vigente de cada proyecto y todos los movimientos. No incluye revisiones antiguas, medios ni datos de otras organizaciones o del entorno.
- **Enlaces del estudio.** `/?proyecto=ID` abre un proyecto y `/?nuevo` abre el diálogo de creación. La dirección se limpia tras leerla. El servidor ignora la consulta al resolver archivos estáticos.

## Verificación

- `node --test tests/cuenta.mjs`: renombrado, archivo idempotente, último proyecto activo, aislamiento entre organizaciones, permisos del lector, preferencias por persona, límites y exportación sin datos ajenos.
- `node tests/cuenta-web.mjs`: recorrido completo en Chrome for Testing con un laboratorio temporal y sin solicitudes externas. Usa ensayo con archivos guardados para el video, a 1366, 390 y 320 px, con Tab, Intro y Escape.

## Límites

Es un perfil local sin inicio de sesión. Cuentas reales, autenticación web, invitaciones, facturación y borrado definitivo requieren autorización e infraestructura. Las preferencias no cambian la voz, que sigue siendo la SAPI disponible en el equipo.
