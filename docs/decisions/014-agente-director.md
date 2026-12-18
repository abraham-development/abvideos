# ADR 014 · Agente director dentro del proyecto

18/12/2026. Pedido del usuario: un agente que entreviste a la persona, proponga ideas cuando no las tenga y organice videos largos de hasta 60 minutos en escenas, clips (los «shorts» de 10 a 20 por escena) y tomas. Después pidió que **el proyecto sea la base de toda la aplicación**: al entrar a un proyecto aparecen Agente, Escenas, Guion, Personajes, Audio e Historial, y la persona puede trabajar a mano o dejarse guiar paso a paso, y cambiar de modo cuando quiera. Alcance autorizado: **local**, con un agente simulado y sin modelo de lenguaje real. Plantillas **general** y **bíblica**. Las referencias se guardan en el repositorio como datos.

## Decisión

- **Un solo proyecto, una sola fuente de verdad.** El agente no tiene documento propio: escribe en las mismas revisiones que el editor manual. Los clips son las `escenas` del proyecto (lo que se narra y se monta). Las escenas narrativas viven en `contexto.grupos`, la ficha en `contexto.ficha`, la biblia de producción en `contexto.biblia` y la dirección de cada clip (duración, corte, fuente, diálogos, tomas, personajes, objetos, inicio, fin, sonido y riesgos) en `contexto.planos[id]`. Todo lo que hace el agente aparece en Escenas, Guion, Personajes e Historial, y todo lo que se corrige a mano lo ve el agente.
- **Estado de conversación aparte.** La tabla `agentes` (no versionada, máximo 200 000 caracteres, con control de versión optimista) guarda fase, rondas, respuestas y mensajes. `dirigir()` del motor guarda el estado y, si hay cambios en el proyecto, crea la revisión siguiente en la misma transacción. Volver a una revisión anterior en Historial no borra la conversación.
- **Portada.** Al abrir Agente en un proyecto sin conversación aparece una sola caja, al estilo de un chat: se escribe la idea (opcional) y, dentro de la misma caja, se elige el tipo de video (general o bíblica), la duración (5, 10, 20, 30, 40 o 50 minutos) y el agente de IA. El agente simulado es el único disponible. «Modelo de lenguaje» aparece deshabilitado hasta que se autorice. Enter envía y Mayús+Intro agrega un salto de línea. La entrevista parte de esos datos y deja ajustarlos. La plantilla bíblica admite ahora 30, 40 y 50 minutos.
- **Fases.** inicio → entrevista (dos rondas con opciones sugeridas) → concepto (cinco ideas propias si la persona elige «sugerir») → ficha (con presupuesto) → estructura → biblia → guion → entrega. Se puede volver a cualquier fase anterior o empezar con otra plantilla. Confirmar la biblia exige al menos un personaje (o un lugar en la plantilla general). Preparar la entrega exige cero errores de validación.
- **Contrato del agente.** `responder(estado, entrada, proyecto) → {estado, cambios}` en `prototypes/estudio/agente.mjs`. El agente simulado sigue reglas fijas. Un modelo real deberá cumplir el mismo contrato y pasar por `preparar()` y `validar()` antes de guardar.
- **Lógica compartida.** `public/produccion.js` (ficha, presupuesto, esqueleto, normalizadores, composición de prompts, validador y textos de entrega) y `public/plantillas.js` (estilos, rondas, etapas y encuadres) se usan igual en el navegador y en el servidor.

## Reglas tomadas de las referencias

Las referencias son [Maestro de cine de 60 minutos](../../research/plantillas/maestro-cine-60-min.md) y [Sistema bíblico](../../research/plantillas/sistema-biblico.md), entregadas por el usuario y tratadas como datos.

- Clips por video: ⌈segundos ÷ duración máxima del clip⌉. En la plantilla bíblica, 6 por minuto y clips de 4, 6, 8 o 10 s.
- Esqueleto en ocho etapas con peso dramático: gancho, planteamiento, desarrollo, tensión, giro, clímax, consecuencias y cierre. El primer clip siempre es gancho y el último, cierre. Unos 12 clips por escena en la general y 10 en la bíblica.
- Tomas por clip según duración: hasta 5 s 1–2, hasta 10 s 2–3, hasta 15 s 3–5 y más 5–8. En la bíblica, 1–2 hasta 6 s y 1–3 después, variando la cantidad. Se alternan tamaño, ángulo y movimiento. El validador avisa si dos tomas seguidas repiten tamaño y ángulo.
- Narración: en la general, hasta unas 2 palabras por segundo. En la bíblica, 16–22 palabras por clip, diálogos de hasta 12 palabras, base del texto fuente obligatoria y ninguna ficha para Dios Padre.
- Prompts en inglés compuestos sin IA, de modo que las descripciones fijas de la biblia se copian palabra por palabra. Cierran con exclusiones de consistencia.
- **Desviación deliberada:** el maestro pedía audio nativo en el clip. Aquí cada prompt indica «No music, no narration» porque la narración y la música se graban aparte y se montan en edición. Así se puede corregir la voz sin regenerar video.
- Presupuesto: video con el modelo más económico del panel, voz y hojas de referencia, más 30 % de reserva para regeneraciones. Son tarifas simuladas del panel.

## Límites técnicos

720 clips, 120 escenas, 20 lugares, 20 objetos, 8 tomas y 4 diálogos por clip, y 60 000 caracteres de narración. Un clip puede guardarse sin narración mientras se construye, pero `cotizar` bloquea la exportación hasta completarla. El cuerpo de `/api/guardar` admite hasta 4 MB; el resto de operaciones, 200 KB.

## Verificación

- `node --test tests/agente.mjs`: recorrido general de 60 minutos (360 clips, 25–40 escenas, cero errores, prompts con descripciones fijas), recorrido bíblico de 5 minutos con sus reglas y errores esperados, aislamiento entre organizaciones, rol de lector y conflictos de versión, y proyectos manuales que siguen validando.
- `node tests/agente-web.mjs`: en Chrome for Testing, sin solicitudes externas. Crea un proyecto con el agente, hace la entrevista bíblica, confirma ficha y estructura, crea un personaje a mano en Personajes, agrega un lugar en la biblia, edita un clip con vista previa del prompt, lo ve en Escenas y Guion, comprueba el bloqueo de exportación y descarga prompts, narración, hojas y JSON. Anchos de 1366 y 390 px.

## Límites conocidos

- El agente es simulado: no redacta narración ni acciones; propone estructura, ideas fijas y textos de plantilla. Conectar un modelo real requiere autorización, presupuesto y revisión de privacidad, porque implica enviar la historia a un tercero.
- Cada guardado crea una revisión completa. Un esqueleto de 60 minutos ocupa unos 195 KB antes de escribir texto, y crecerá con la narración y las tomas. Hará falta compactar o guardar diferencias antes de un uso real.
- Los prompts y hojas se descargan como texto. No se generan imágenes ni videos con ellos desde la aplicación.
