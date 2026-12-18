# Arquitectura propuesta · 18/12/2026
Un repositorio, una API modular y trabajadores separados para las tareas largas. El navegador consulta progreso y edita revisiones. Nunca recibe claves del proveedor. No hay plataforma desplegada.

```mermaid
flowchart LR
 UI[Next.js y TypeScript] --> API[FastAPI]
 API --> ID[Identidad OIDC]
 API --> DB[(PostgreSQL)]
 DB --> W[Trabajador]
 W --> M[Puertos de IA]
 M --> P[API autorizada o modelo local]
 W --> R[FFmpeg aislado]
 W --> O[(Archivos privados)]
 API --> O
```

|Módulo|Responsabilidad y límite|
|---|---|
|Identidad|Autenticar, resolver organización y rol de cada solicitud. Autor, lector y administrador.|
|Estudio|Proyectos, revisiones, guion, elenco, recursos y línea de tiempo. Control optimista.|
|Producción|Planificar dependencias y encolar operaciones aprobadas. Validar resultados y controlar recuperación.|
|Proveedores|Interfaces de texto, imagen, voz y clip con capacidades, cotización, envío, consulta, cancelación y normalización.|
|Medios|Validar archivos, sincronizar pistas, renderizar, exportar y emitir enlaces temporales.|
|Economía|Costos internos, reservas, consumos, reversos y conciliación. Pagos diferidos.|

## Contratos propuestos
`POST /projects` devuelve identificador y revisión. `PATCH /projects/{id}/scenes/{scene}` exige If-Match y rechaza conflictos. `POST /projects/{id}/quotes` devuelve desglose, techo, vencimiento y versión. `POST /jobs` consume cotización con clave idempotente. `GET /jobs/{id}` entrega progreso por etapa. `POST /jobs/{id}/cancel` solicita parada. `GET /exports/{id}` verifica membresía y estado antes de firmar acceso. Mensajes localizados con código estable.

El adaptador declara idioma, tamaños, referencias, semilla, marcas de tiempo, costos unitarios y semántica de reintento. Responde con ID de proveedor, archivos, duración, unidades y estado normalizado. Si falta una capacidad, cotizar nuevamente y solicitar aceptación. Evitar sustitución silenciosa de voz o proveedor.

Ver [ADR](../decisions/001-base.md), [datos](MODELO_DATOS.md), [motor](MOTOR_AUDIOVISUAL.md), [memoria](CONSISTENCIA_PERSONAJES.md), [trabajos](PROCESAMIENTO_ASINCRONO.md) y [seguridad](../security/SEGURIDAD.md).
