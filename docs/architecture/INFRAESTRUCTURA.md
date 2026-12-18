# Infraestructura por etapas · 18/12/2026
Situación actual limitada al laboratorio local. La siguiente topología requiere aprobación.

|Etapa|Recursos y control|Señal para cambiar|
|---|---|---|
|Prueba|Datos ficticios, archivos locales fuera de Git, adaptador falso, un trabajador y métricas de tiempo y memoria.|Flujo de tres minutos repetible y recuperación demostrada.|
|Piloto|PostgreSQL, objetos privados, un trabajador de generación y proceso de montaje con cuotas de CPU, memoria y disco. Docker si necesitamos reproducir filtros y tipografías.|Cola creciente o aislamiento insuficiente bajo carga verificada.|
|Escala|Comparar procesos persistentes en VM con [Cloud Run Jobs](https://cloud.google.com/run/docs/create-jobs), Cloud SQL y Cloud Storage. Medir por región antes de contratar.|Evaluar GPU dedicada solo con utilización, costo por plano y derechos confirmados.|

Segregar entornos y cuentas de servicio, secretos rotables, cifrado, copias y restauraciones ensayadas. Almacenar artefactos por organización y hash. Guardar por separado originales, entregables y temporales. Aplicar caducidad y borrado de versiones coherentes con la política acordada. Medir bytes transferidos entre regiones y a usuarios.

Telemetría sin texto de historias. Vincular solicitud, trabajo, escena e intento. Medir antigüedad de cola, tiempo hasta vista previa, factor de render (segundos de proceso por segundo de salida), éxito, fallos remotos, costo previsto y conciliado. Alertar ante saldo incoherente, trabajo sin renovación o gasto sin cotización. Pausar nuevos despachos si se alcanza el límite. Ningún recurso de nube creado.
