# 026 · El formato orienta la preparación del video

20 de diciembre de 2026. Actualiza la [portada](024-agente-guiado.md) y el [Director IA](025-director-ia.md). El orden responde a las decisiones del usuario. La [guía de preproducción de Georgia Tech](https://libguides.library.gatech.edu/VideoProduction/VideoPlanning) respalda definir público, alcance y propósito antes de redactar.

La pregunta actual, la recomendación y el progreso comparten un bloque junto al compositor. Las alternativas y los mensajes se desplazan por separado. La [portada](../../prototypes/estudio/public/portada.js) gestiona los ocho pasos.

1. Elegir formato con tarjetas que muestran la proporción.
2. Elegir estilo. El formato cambia la prioridad de las tarjetas. En 9:16 aparecen primero Shorts y Reels y Marketing y ventas. Se conserva el documental y los demás estilos.
3. Confirmar duración. En vertical se sugieren 1, 2, 3, 5, 8 y 10 minutos. El campo admite de 1 a 60 minutos enteros.
4. Elegir público o describirlo.
5. Definir un objetivo, con sugerencias por estilo y respuesta libre.
6. Decidir la voz. La plantilla bíblica mantiene su narrador.
7. Pegar el guion o partir de un tema. Una consulta explícita al Director IA puede ofrecer un borrador o un fragmento. El usuario decide si lo incorpora. Los ajustes se conservan en la vista hasta revisar el plan.
8. Revisar el plan y confirmar antes de reemplazar clips. Las fases de producción continúan con estructura, referencias, revisión y entrega.

El [servidor](../../prototypes/estudio/director.mjs) recibe la decisión pendiente. Limita las propuestas de estilo y los borradores de guion a sus respectivos pasos. Los botones y las sugerencias locales funcionan sin red. No se ha probado el nuevo mensaje de sistema con una solicitud pagada.

Pruebas en [navegador](../../tests/agente-web.mjs) y [Director simulado](../../tests/director.mjs).
