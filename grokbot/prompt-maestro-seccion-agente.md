# Prompt maestro — Corrección del onboarding en la sección Agente

Copia y pega este prompt en tu agente de Grok Build en la raíz de `D:\Proyectos\abvideos`:

---

```markdown
Lee `AGENTS.md` y revisa la implementación actual de la sección **Agente** (`#agente`) en:
- `prototypes/estudio/public/agente.js`
- `prototypes/estudio/public/agente.css`
- `prototypes/estudio/agente.mjs`
- `prototypes/estudio/public/plantillas.js`
- `prototypes/estudio/public/produccion.js`
- y las pruebas en `tests/agente.mjs` y `tests/agente-web.mjs`.

También toma como referencia de contexto `grokbot/seccion-agente.md`.

### Problema a corregir
La barra de progreso y los textos del onboarding en la sección **Agente** usan actualmente jerga técnica interna que confunde a un usuario común:
- Paso 3 dice **"Historia y ficha"** ("ficha" no se entiende a primera vista).
- Paso 4 dice **"Estructura y biblia"** ("biblia" confunde totalmente con lo religioso, especialmente porque existe el estilo *Videos bíblicos*, y es jerga de producción).
- Paso 5 dice **"Guión y entrega"** (choca con el paso 3 donde el usuario ya escribió su idea o pegó su guion, y "entrega" suena a jerga interna).

### Objetivo
Reemplazar únicamente los **nombres visibles, subtítulos, botones y mensajes al usuario** de la sección **Agente** por un lenguaje claro, natural y orientado a cualquier creador de videos, manteniendo intacta la lógica de negocio y el contrato interno `responder(estado, entrada, proyecto) -> { estado, cambios }` (no rompas los identificadores internos de fase como `inicio`, `entrevista`, `ficha`, `estructura`, `biblia`, `guion`, `entrega` si el backend o las pruebas dependen de ellos; separa claramente el `id` interno de la etiqueta visible en UI).

### Nueva secuencia obligatoria de los 5 pasos en la barra superior de `#agente`

1. **Estilo**
   - Qué hace el usuario: elige uno de los 6 estilos predeterminados (**Épico / Histórico**, **Cinematográfico realista**, **Animación 2D**, **Animación 3D**, **Videos bíblicos**, **Documental / Explicativo**), con opción colapsable **Personalizar estilo**.
2. **Formato**
   - Qué hace el usuario: define idioma, relación de aspecto (`16:9`, `9:16`, etc.), rango de duración (`0–5`, `5–10`, `10–20`, `20–30 min` + ajuste exacto), público objetivo y tipo de voz/narración.
3. **Idea o guion**
   - Qué hace el usuario: escribe su idea, pega su guion o pide sugerencias de temas; luego revisa y confirma el **resumen del plan** (escenas, cantidad de clips y costo estimado) antes de generar nada.
   - Reemplaza en UI la palabra "ficha" por **"resumen del plan"** o **"plan del video"** (ej. botón *"Confirmar plan y continuar"*).
4. **Referencias** *(o si cabe bien en una línea sin romperse en desktop ni móvil: **Personajes y escenarios**)*
   - Qué hace el usuario: revisa el orden de escenas y aprueba las **referencias visuales** (personajes, variantes de vestimenta/estado, escenarios y objetos clave) para mantener consistencia en todo el video.
   - **Prohibido mostrar la palabra "biblia"** en etiquetas, títulos, botones o mensajes del agente (en el estilo *Videos bíblicos* sí puede mencionarse "pasaje bíblico" o "base bíblica" cuando corresponda a la historia, pero nunca "biblia de producción").
5. **Producción** *(o **Crear video**)*
   - Qué hace el usuario: revisa los textos y prompts finales por clip, obtiene la **narración en bloque único** (junto al desglose sincronizado por clip y alerta si el audio estimado supera la duración total de los clips) y pasa directamente a **Escenas**, **Guion**, **Audio** o **Editor**.
   - Reemplaza "entrega" en la UI por **"producción"** o **"listo para editar"**.

### Reglas de calidad y verificación
1. Mantén el español latinoamericano claro y sin anglicismos innecesarios en toda la interfaz de `#agente` (los prompts de generación y reglas anti-deriva siguen en inglés internamente).
2. Verifica que la barra de los 5 pasos se vea limpia, alineada y sin saltos raros en escritorio y pantallas medianas.
3. Actualiza las aserciones de texto en `tests/agente.mjs` y `tests/agente-web.mjs` que apunten a las etiquetas anteriores ("ficha", "biblia", "entrega") para que reflejen los nuevos nombres.
4. Ejecuta `npm run test:agente` y confirma que todas las pruebas pasen sin errores.
5. No modifiques nada fuera de la sección Agente y sus pruebas relacionadas, y no hagas llamadas de red ni gastos en proveedores externos.
```