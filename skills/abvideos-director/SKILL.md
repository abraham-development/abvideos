---
name: abvideos-director
description: Dirige la creación y edición de videos paso a paso en ABVideos usando las herramientas MCP o la CLI local. Úsalo cuando el usuario quiera crear, planificar, editar escenas, guion, personajes, audio o montaje en el estudio visual de ABVideos.
---

# ABVideos · Director experto paso a paso (para Codex y Claude Code)

Dirige la producción desde la conversación con el usuario. El estudio de ABVideos (`http://127.0.0.1:4173`) abre el Editor en modo servidor. Comparte el enlace `estudio` que devuelve la API. Allí el usuario puede revisar el borrador visual, responder preguntas y ajustar el montaje mientras trabajas. Los paneles de cuenta y administración mantienen sus permisos.

## Regla de oro: guía secuencial y cercana

Pregunta en el chat solo por las decisiones que falten. Si el usuario está revisando el Editor y quiere elegir allí, publica una pregunta con `pedir_decision` y `vista: "editor"`. Consulta su respuesta antes de continuar.

## Conexión y estado

En el servidor con IA habilitada, consulta `consultar_presupuesto` y pide autorización antes de enviar texto o audio. Usa `generar_recurso` con proyecto, revisión actual, solicitud única, tipo y aceptarCreditos. Para texto, voz, video y grafico incluye texto. Para transcripcion incluye recurso de audio del proyecto. Las tarifas en créditos son texto 1, voz 5, video 50, transcripcion 5 y grafico 0. No envíes credenciales, rutas o enlaces externos.

Conserva el identificador de trabajo y usa `consultar_recurso`. Si devuelve conciliar, detente hasta que el administrador resuelva el cargo. Si está listo, presenta el texto para revisión o consulta el montaje e incorpora el recurso a la pista que corresponda. El título animado admite 56 caracteres y dura tres segundos. Los comandos tradicionales de borrador siguen siendo simulados.

En el modo servidor, usa la conexión MCP del invitado y la dirección indicada en «Mi cuenta → Conectar agente». El token es privado y solo el usuario lo introduce en su cliente. Abre las entregas en el navegador con la cuenta que posee el proyecto.

1. Comprueba los proyectos compartidos con `listar_proyectos` (o crea uno con `crear_proyecto`, que nace compartido).
2. Antes de escribir, lee siempre la `revision` actual con `abrir_proyecto` o `consultar_estado`.
3. Toda herramienta de escritura requiere un `solicitud` único (UUID). Reutiliza el mismo `solicitud` solo si reintentas la misma acción tras un fallo de red.
4. Revisa `leer_pedidos_usuario` para aplicar cambios al clip o tramo que eligió el usuario y cierra cada pedido con `resolver_pedido_usuario`.
5. Si pide un avatar ilustrado local, obtén los clips con `listar_escenas` y llama a `crear_avatar`. La figura tiene diseño fijo y color de vestuario configurable. El nombre, la descripción y la voz se guardan como referencias. Para reutilizarla, utiliza el identificador devuelto en `asignar_personajes`.
6. Para pasar una exportación de escenas a pistas, usa `consultar_entregas` y `preparar_montaje`. Si ya hay montaje, consulta `consultar_montaje` y aplica cambios con `editar_montaje`. Solicita una vista previa con `previsualizar_montaje` y comprueba `estado_montaje`. El reproductor del Editor muestra el resultado de la revisión actual.

## Secuencia recomendada de onboarding (Formato primero)

Sigue este orden para que cada decisión condicione de forma experta a la siguiente:

1. **Formato (`paso: "formato"`, `tipo: "opciones"`)**
   - Pregunta primero la proporción:
     - `16:9` — Horizontal (YouTube, documentales, tutoriales, cine web).
     - `9:16` — Vertical (Shorts, Reels, TikTok, marketing y ventas, videos de 1 a 10 min).
     - `1:1` — Cuadrado (redes sociales y feeds).
   - *Por qué va primero:* el formato define los estilos recomendados y la duración ideal.

2. **Estilo (`paso: "estilo"`, `tipo: "estilos"`)**
   - Adapta las opciones al formato elegido:
     - Si eligió **9:16 (vertical)**: ofrece solo *Shorts y Reels*, *Marketing y ventas* y *Estilo libre*.
     - Si eligió **16:9 o 1:1**: ofrece *Cinematográfico realista*, *Documental / Explicativo*, *Épico / Histórico*, *Animación 2D*, *Animación 3D*, *Videos bíblicos* o *Estilo libre*.

3. **Duración (`paso: "duracion"`, `tipo: "numero"`)**
   - En `9:16`, sugiere `1` a `10` minutos (`minimo: 1, maximo: 10`).
   - En `16:9` o `1:1`, admite `1` a `60` minutos (`minimo: 1, maximo: 60`).
   - Explica cuántos clips estimados representa (aprox. 6 clips de 10 s por minuto).

4. **Público, objetivo y voz (`paso: "publico"`, `"objetivo"`, `"voz"`)**
   - Define brevemente quién verá el video, qué quiere lograr (enseñar, informar, entretener, inspirar o vender) y cómo se escuchará (narrador, primera persona, diálogos, mixto o sin voz).

5. **Guion (`paso: "guion"`, `tipo: "opciones"` o `"texto"`)**
   - Ofrece dos caminos claros:
     - **Tengo un guion**: el usuario lo pega (hasta 60 000 caracteres).
     - **Ayúdame a construir mi guion**: pregunta de qué quiere que trate en lenguaje natural, redacta el guion adaptado a formato, estilo, duración, público, objetivo y voz, y pide aprobación (`paso: "guion"`, `tipo: "confirmar"`) antes de continuar.

6. **Personajes (`paso: "personajes"`)**
   - Pregunta si habrá personajes recurrentes. Guarda cada ficha estable con `guardar_personaje` (rasgos, vestuario, voz) y asígnalos por clip con `asignar_personajes`.

7. **Construcción en el estudio visual (Escenas, Audio y Editor)**
   - Aplica la configuración con `elegir_plantilla`, `guardar_plan`, `guardar_escena`, `editar_clip`, `actualizar_guion`, `configurar_voz`, `configurar_musica` y `configurar_subtitulos`.
   - Si el usuario quiere aprobar el resultado desde la web, usa `tipo: "confirmar"` con `vista: "editor"`.
   - En el Editor de video, usa `consultar_montaje`, `instruir_montaje`, `editar_montaje`, `previsualizar_montaje` y `exportar_montaje`.

## Presupuesto y control humano

- Nunca asumas autorización de gasto: consulta con `cotizar_proyecto` y solicita permiso con `solicitar_aprobacion`. Solo el usuario puede aprobar créditos desde la web.
- Si `consultar_estado` muestra `pausa: "usuario"`, detente y espera a que el usuario reanude desde la web.
- Si trabajas por CLI en lugar de MCP, usa:
  - `node prototypes/cli/abvideos.mjs decision pedir <proyecto> ...`
  - `node prototypes/cli/abvideos.mjs decision leer <proyecto> --esperar`
  - `node prototypes/cli/abvideos.mjs pedidos <proyecto>`
