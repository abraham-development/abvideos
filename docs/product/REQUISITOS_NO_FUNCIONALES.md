# Calidad · metas de piloto del 18/12/2026
Metas de diseño sujetas a medición y ajuste.

|Área|Indicador y protocolo|
|---|---|
|Accesibilidad|Objetivo [WCAG 2.2 AA](https://www.w3.org/TR/WCAG22/). Completar flujo con teclado y lector de pantalla, foco visible, contraste de texto normal ≥4,5:1, avisos accesibles y movimiento reducible.|
|Adaptabilidad|Probar 360, 768 y 1440 px, zoom al 200 %, sin pérdida de acciones. Alternativa de lista a arrastrar y soltar.|
|Interacción|Propuesta p95 del guardado confirmado ≤2 s en red de prueba documentada. Separar latencia de proveedores. Validar conflictos, desconexión y reanudación.|
|Integridad|Cero reservas dobles, costos sobre tope y accesos a proyectos ajenos en pruebas concurrentes. Restaurar la última revisión confirmada tras fallo.|
|Medios|MP4 con dos pistas esenciales decodificables, subtítulos legibles sin solapamiento involuntario, desajuste final de pistas ≤100 ms y revisión auditiva de frases.|
|Continuidad|Aplicar [rúbrica de identidad](../architecture/CONSISTENCIA_PERSONAJES.md) con revisores independientes. Revisar pronunciación de nombres, cifras y diálogos.|
|Observabilidad|Trazabilidad de cada operación a una revisión y asiento sin contenido del usuario en registros. Alertar si la conciliación queda abierta.|
|Internacionalización|Catálogos UTF-8, claves estables, formato monetario y plural según idioma. Pruebas con ñ, tildes, ¿?, nombres quechuas y montos en soles.|

Medir con Playwright y DevTools en el producto propio y complementar con inspección manual. La prueba de dos archivos no certifica estas metas.
