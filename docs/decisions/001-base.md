# ADR 001 · Frontera de aplicación y colas
Propuesta del 18/12/2026. El equipo necesitará edición interactiva y trabajos que sobrevivan al cierre del navegador.

- Elegir provisionalmente [Next.js con catálogos por idioma](https://nextjs.org/docs/app/guides/internationalization) y TypeScript para páginas públicas y estudio. Una SPA con Vite simplifica el piloto si se excluye contenido público. Mantener una sola API de negocio.
- [FastAPI](https://fastapi.tiangolo.com/tutorial/background-tasks/) y un trabajador Python permiten compartir contratos con adaptadores de inferencia local. Si toda la IA resulta remota, comparar con backend TypeScript para evitar dos runtimes. Contrato OpenAPI y pruebas entre ambos.
- Preferir [PostgreSQL](https://www.postgresql.org/docs/current/sql-select.html) a SQLite para coordinar saldo y trabajadores concurrentes. Empezar con tareas persistentes y arrendamientos en la misma base. Redis añade otro estado operativo. Incorporarlo solo si se demuestra contención o se requieren límites distribuidos. Entonces usar bandeja transaccional para publicar eventos.
- Evitar microservicios inicialmente. La separación del proceso de render permite escalarlo e imponer límites sin distribuir transacciones. Costo aceptado de esta opción: gestionar reintentos y mantenimiento de la cola en PostgreSQL. Revisar al medir espera y uso de conexiones.
