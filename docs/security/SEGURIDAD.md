# Controles del producto propuesto · 18/12/2026
Amenazas y pruebas previas a una beta. [OWASP API1](https://owasp.org/API-Security/editions/2023/en/0xa1-broken-object-level-authorization/) y [políticas de PostgreSQL](https://www.postgresql.org/docs/current/ddl-rowsecurity.html) fundamentan la separación por recurso.

|Riesgo|Control|Prueba de aceptación|
|---|---|---|
|Acceso a otra organización|OIDC, sesión segura HttpOnly, SameSite, CSRF, membresía en servidor, autorización por objeto y RLS con rol sin privilegio de omisión, distinto del dueño. Contexto local por transacción.|Cambiar identificador de escena, trabajo, descarga y archivo. Negar también con una conexión reciclada.|
|Archivo malicioso o agotamiento|Límites de tamaño, duración y píxeles, formato por decodificación, cuarentena, trabajador sin red y sin privilegios. Pasar argumentos directos a FFmpeg, filtros internos, sin intérprete.|Archivo inválido, nombres con rutas y proyecto excedido fallan sin publicación ni gasto adicional.|
|Instrucciones en historias y respuestas de IA|Tratar como datos, validar esquema, no permitir herramientas al modelo ni cargar URL arbitraria. Escapar salida web y subtítulos.|Una historia que pida revelar secretos no debe cambiar permisos ni destinos.|
|Doble cargo o abuso|Cuota por usuario y organización, caducidad, reservas atómicas, firmas y deduplicación de eventos.|Repetir evento y procesar solicitudes simultáneas sin saldo negativo.|
|Exposición de secretos|Gestor de secretos, privilegios mínimos, rotación, registros sin contenido sensible y URLs breves tras autorización.|Inspeccionar registros y respuesta pública, revocar acceso y probar caducidad.|

Moderación antes de enviar y después de recibir. Rechazar suplantación, voces sin permiso y material sin derechos. Derivar ambigüedades a revisión. Registrar decisiones y canal de reclamación. Respuesta a incidente: contener despachos, revocar credenciales, preservar trazas mínimas, evaluar obligaciones y documentar recuperación. [Cadena de suministro](SEGURIDAD_DEPENDENCIAS.md).
