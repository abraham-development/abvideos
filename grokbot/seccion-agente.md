# Sección Agente — Análisis y diseño del onboarding para ABVideos

**Fecha:** 19 de diciembre de 2026  
**Alcance:** Sección **Agente** (`#agente`) de la barra lateral de `ABVideos` y su conexión con **Escenas**, **Guion**, **Personajes**, **Audio** y **Editor**.  
**Fuentes analizadas:**
1. *GRATIS! Crea Videos Largos SIN LÍMITES (60 MINUTOS - Tutorial paso a paso)* — David AI (`ky2--cm4UAY`)
2. *GRATIS! Como Crear Videos LARGOS Completos con Claude (Tutorial paso a paso)* — David AI (`xuVe-nMqUFU`)
3. Revisión del código actual en `prototypes/estudio/agente.mjs`, `prototypes/estudio/public/plantillas.js`, `prototypes/estudio/public/produccion.js` e `index.html`.

---

## 1. Objetivo de producto

En plataformas tipo Higgsfield el usuario suele entrar a un panel abierto lleno de herramientas y generar clips sueltos al azar. En **ABVideos**, la sección **Agente** debe funcionar como un **onboarding guiado en embudo**: cada decisión que toma el usuario acota la dirección creativa y técnica del proyecto, preconfigura las variables complejas en segundo plano y construye el video por fases ordenadas antes de pasar al trabajo fino en las demás secciones.

---

## 2. Cómo se organiza un video completo (síntesis de los dos videos)

Del análisis de las dos transcripciones se desprende una arquitectura en **5 fases en orden estricto**, donde cada fase bloquea las decisiones de la siguiente:

1. **Ficha de parámetros base (*project spec card*):** se definen antes del guion la idea, estilo, tono, formato, duración, modelo/duración de clip, voz e idioma, y el usuario confirma la ficha antes de generar nada.
2. **Plan narrativo y división matemática en escenas/clips:** título, sinopsis, etapas dramáticas y cálculo exacto de clips (`duración total ÷ duración máxima por clip`).
   - Ejemplo video 1: 1 min = 3 escenas de 20 s = 6 clips de 10 s.
   - Ejemplo video 2: 3 min = 18 clips de 10 s.
3. **Biblia visual con IDs fijos (consistencia):** antes de animar, se generan hojas de referencia con identificador exacto (`Char 01`, `character sheet 1`, etc.) para que no cambien rostro, vestimenta ni entorno entre clips.
   - Incluye **variantes de vestimenta o estado** del mismo personaje (ej. vestimenta A / vestimenta B; Lucifer antes de la caída / Lucifer caído).
   - Cada hoja de personaje muestra vista frontal, vista trasera y primer plano del rostro.
   - En proyectos generales también incluye hojas de **escenarios/entornos** y **objetos clave**.
4. **Prompts de video clip por clip cruzados con referencias:** cada clip declara explícitamente qué IDs de referencia usa como ingredientes y qué parámetros técnicos aplica (modelo, duración, resolución, cantidad).
5. **Narración y montaje final:**
   - **Opción A (video 1):** voz generada por el propio modelo de video clip a clip, fijando un perfil de voz para mantener consistencia.
   - **Opción B (video 2):** narración generada aparte en un **bloque único continuo** (ej. ElevenLabs) para evitar cortes raros, acompañada de una **versión dividida por clip** que sirve de mapa para sincronizar en el editor.
   - **Regla de duración de audio:** conviene que la narración dure ligeramente menos que la suma de los clips, porque los videos se pueden recortar en edición, pero la voz no.

### Mapa completo de factores y variables necesarios

| Categoría | Factores / Variables |
|---|---|
| **Historia y enfoque** | Fuente de la historia (idea, guion pegado o pedir sugerencias), público objetivo, género y tono narrativo, idioma (nunca dejar vacío), alcance (historia cerrada o parte 1 de serie). |
| **Formato y tiempos** | Relación de aspecto (`16:9`, `9:16`, `2.39:1`, `1:1`), rango de duración total (`0–5`, `5–10`, `10–20`, `20–30` min; ampliable hasta 60), modelo de video y duración máxima por clip (ej. 10 s o 30 s), resolución (`360p` borrador / `720p` final). |
| **Estilo y dirección visual** | Estilo visual base, paleta de colores, movimientos de cámara y ritmo de corte, regla anti-deriva visual. |
| **Consistencia (IDs fijos)** | Personajes con ID y variantes de vestimenta/estado, escenarios/entornos con ID, objetos clave con ID. |
| **Voz, audio y sincronización** | Modo de narración (1.ª persona, 3.ª persona, diálogos, mixta o muda), perfil de voz fija, doble salida del guion (bloque único para TTS + desglose por clip para editor), música de fondo y mezcla de efectos. |
| **Cierre y respaldo** | Índice completo de clips, guía de edición, prompts de respaldo para regenerar clips fallidos, cotización estimada en USD y créditos. |

---

## 3. Diagnóstico del estado actual en `D:\Proyectos\abvideos`

### Lo que ya existe y se debe conservar
- **Barra lateral por secciones:** `Agente`, `Escenas`, `Guion`, `Personajes`, `Audio`, `Editor` (más historial de versiones y exportaciones).
- **Máquina de estados del agente (`prototypes/estudio/agente.mjs`):** contrato limpio `responder(estado, entrada, proyecto) -> { estado, cambios }` con fases `inicio -> entrevista -> concepto -> ficha -> estructura -> biblia -> guion -> entrega` y soporte para `volver`.
- **Cálculo de estructura y presupuesto (`prototypes/estudio/public/produccion.js`):** `armarFicha`, `esqueleto`, `aplicarEsqueleto`, `presupuesto` (cotización por escena con tarifas simuladas o `fal.ai`), `validar` y `bibliaVacia`.
- **Textos de estilo con regla anti-deriva (`prototypes/estudio/public/plantillas.js`):** ya separa textos de interfaz en `es-419` y prompts de estilo + `deriva` en inglés.

### Brechas respecto al onboarding deseado
1. **Entrada demasiado técnica / abierta:** hoy solo hay 2 plantillas (`general` y `biblica`) y luego el usuario debe contestar 2 rondas largas con muchas preguntas sueltas (género, estilo, formato, voz, idioma, clip, música).
2. **El estilo no preconfigura el resto del flujo:** hoy elegir un estilo visual solo cambia el texto del estilo, no predefine paleta, tono, cámara, voz recomendada ni tipo de referencias prioritarias.
3. **Rangos de duración actuales:** `duraciones` en `plantillas.js` ofrece `[5, 10, 20, 30, 40, 50]`; conviene mostrar rangos claros desde `0–5 min`, `5–10 min`, `10–20 min` y `20–30 min` (manteniendo ajuste exacto en minutos dentro de la entrevista o modo personalizado).
4. **Biblia visual y doble salida de narración:** `#personajes` debe contemplar variantes de estado/vestimenta del mismo personaje y reforzar escenarios/objetos clave con IDs; en la entrega de narración conviene exponer explícitamente el **bloque único** para TTS junto al **desglose por clip** y la alerta si la duración estimada del audio supera la del video.

---

## 4. Catálogo definitivo de los 6 estilos predeterminados

En el **Paso 1 del onboarding** (dentro de la sección **Agente**), el usuario elige uno de estos **6 estilos base** mostrados como tarjetas con vista previa. Cada estilo carga automáticamente un paquete completo de valores por defecto (**Modo guiado**), con un botón discreto de **Personalizar estilo** para ajustar cualquier variable sin romper el flujo.

### 1. Épico / Histórico
- **Uso ideal:** civilizaciones antiguas, batallas, mitología, fantasía épica e historia dramatizada.
- **Estética visual:** realista cinematográfico grandioso, escala monumental, iluminación dramática.
- **Paleta de colores:** tonos tierra, ocres, bronce, dorados, fuego y sombras profundas.
- **Tono narrativo:** solemne, intenso y majestuoso.
- **Cámara y ritmo:** planos amplios, travellings lentos, ritmo pausado con picos de clímax.
- **Voz sugerida:** tercera persona (`narrador`), voz grave y pausada.
- **Música sugerida:** orquestal cinematográfica.
- **Referencias clave:** personajes (con variantes de vestimenta/armadura), escenarios monumentales y objetos simbólicos.
- **Mapeo en `plantillas.js`:** base `fotorrealista` con paleta y cámara épicas.

### 2. Cinematográfico realista
- **Uso ideal:** cine moderno, ciencia ficción, drama, aventuras realistas e historias contemporáneas.
- **Estética visual:** cine 35 mm live-action, textura de película, luz natural o neón motivada según escena.
- **Paleta de colores:** alto contraste cinematográfico (azules fríos, ámbar, neutros realistas).
- **Tono narrativo:** dramático, inmersivo o emocional.
- **Cámara y ritmo:** planos medios, primeros planos expresivos, rotación ágil de ángulos.
- **Voz sugerida:** diálogos o mixta (`mixto`: voz en off + diálogos).
- **Música sugerida:** orquestal o ambiental cinematográfica.
- **Referencias clave:** personajes con variantes de ropa, escenarios y objetos clave.
- **Mapeo en `plantillas.js`:** `fotorrealista`.

### 3. Animación 2D / Dibujos animados
- **Uso ideal:** cuentos, series animadas, historias juveniles/familiares, cómic o anime.
- **Estética visual:** ilustración 2D limpia con trazo consistente y fondos pintados (con opción de sub-variante a anime o acuarela en *Personalizar*).
- **Paleta de colores:** colores vivos, saturados y bien contrastados.
- **Tono narrativo:** ágil, cercano, aventurero o divertido.
- **Cámara y ritmo:** encuadres limpios, cortes ágiles, transiciones fluidas.
- **Voz sugerida:** tercera persona cálida o diálogos expresivos.
- **Música sugerida:** dinámica/melódica o ambiental ligera.
- **Referencias clave:** personajes (máxima prioridad de consistencia de trazo) y escenarios principales.
- **Mapeo en `plantillas.js`:** `anime` / `acuarela` / `novela` agrupables bajo 2D.

### 4. Animación 3D
- **Uso ideal:** historias familiares, curiosidades, shorts narrativos y personajes expresivos tipo cine animado moderno.
- **Estética visual:** render 3D estilizado, iluminación global suave, materiales pulidos y proporciones expresivas.
- **Paleta de colores:** luminosa y atractiva, con acentos de color por escena.
- **Tono narrativo:** entretenido, emotivo o de curiosidades.
- **Cámara y ritmo:** movimientos suaves, zooms expresivos y ritmo medio-rápido.
- **Voz sugerida:** tercera persona energética o diálogos.
- **Música sugerida:** cinematográfica ligera o dinámica.
- **Referencias clave:** personajes 3D (hoja frontal, espalda y rostro) y escenarios clave.
- **Mapeo en `plantillas.js`:** `animacion3d`.

### 5. Videos bíblicos
- **Uso ideal:** relatos, pasajes y narraciones bíblicas largas o medianas.
- **Estética visual:** realismo cinematográfico de época bíblica, luz celestial o práctica (sol, fuego, lámparas de aceite, antorchas), vestimenta y arquitectura histórica.
- **Paleta de colores:** dorados, ocres, piedra, cielo luminoso, fuego y sombras intensas según el pasaje.
- **Tono narrativo:** reverente, solemne, reflexivo u ominoso según la historia.
- **Cámara y ritmo:** planos amplios y majestuosos, cámara lenta, ritmo narrativo pausado.
- **Voz sugerida:** tercera persona (`narrador`), voz profunda y serena, generada en **bloque único continuo** para relato fluido.
- **Música sugerida:** orquestal solemne o ambiental mínima.
- **Referencias clave:** personajes principales con variantes de estado/etapa (ej. antes y después de un evento), escenarios sagrados y objetos simbólicos. Mantiene la regla actual de `agente.mjs`: no crear ficha visual para Dios Padre (representarlo con luz, viento, fuego o silencio) y no inventar versículos.
- **Extra del preset:** en el paso de historia ofrece sugerencias de pasajes bíblicos si el usuario no trae uno propio.
- **Mapeo en `plantillas.js`:** plantilla `biblica` + estilo `biblico`.

### 6. Documental / Explicativo
- **Uso ideal:** ciencia, historia real, divulgación, tecnología, negocios y ensayos visuales.
- **Estética visual:** realista sobrio, reconstrucciones limpias y planos descriptivos.
- **Paleta de colores:** neutra, equilibrada y descansada para videos largos.
- **Tono narrativo:** claro, informativo y estructurado.
- **Cámara y ritmo:** planos estables, paneos suaves, ritmo constante.
- **Voz sugerida:** tercera persona clara y neutral (`narrador`).
- **Música sugerida:** ambiental mínima.
- **Referencias clave:** escenarios y objetos/conceptos visuales (menor dependencia de un protagonista fijo).
- **Mapeo en `plantillas.js`:** `fotorrealista` con reglas de tono documental.

---

## 5. Flujo pantalla por pantalla del onboarding en la sección Agente

Todo este recorrido vive dentro de **`#agente`** (primera sección de la barra lateral) con una barra de progreso visible de **5 pasos** y opción de volver atrás sin perder datos.

### Paso 1 · Elegir estilo predeterminado *(el gran filtro)*
- **UI:** cuadrícula de **6 tarjetas** (los 6 estilos de la sección 4), cada una con muestra visual/video breve (`▶`), nombre y descripción de una línea.
- **Efecto inmediato:** al seleccionar un estilo, el estado del proyecto carga sus valores por defecto (estética en inglés + regla anti-deriva, paleta, tono, cámara, voz sugerida, música y prioridades de biblia).
- **Control opcional:** enlace discreto **Personalizar estilo** (abre un panel plegable para editar paleta, tono, música o sub-estilo sin obligar al usuario novato a verlo).

### Paso 2 · Delimitar formato y alcance *(decisiones rápidas en chips)*
- **Idioma:** selector rápido (`Español latinoamericano`, `Español de España`, `Inglés`, `Portugués`, otro).
- **Relación de aspecto:** chips visuales (`16:9 Horizontal`, `9:16 Vertical`, `2.39:1 Panorámico`, `1:1 Cuadrado`).
- **Duración del video:** chips por rango (`0–5 min`, `5–10 min`, `10–20 min`, `20–30 min`, más campo numérico exacto si quiere ej. 3 min o hasta 60 min).
- **Público objetivo:** (`Todo público`, `Mayores de 13`, `Mayores de 16`, `Adultos`).
- **Tipo de narración:** preseleccionado según el estilo, editable (`3.ª persona`, `1.ª persona`, `Diálogos`, `Mixta`, `Sin voz`).
- **Avanzado (colapsado por defecto):** modelo de video y duración máxima por clip (default `10 s`), resolución (`360p` borrador / `720p` final).

### Paso 3 · Idea o guion + Confirmación de la Ficha (*Project Spec Card*)
- **Entrada de historia:** 3 pestañas simples:
  1. *Tengo una idea* (cuadro de texto libre).
  2. *Tengo un guion* (pegar guion o resumen).
  3. *Sugiéreme temas* (5 conceptos adaptados al estilo elegido; si eligió **Videos bíblicos**, sugerencias de pasajes bíblicos).
- **Campo opcional:** *"¿Alguna escena imprescindible o algo que debamos evitar?"*
- **Salida antes de producir (Ficha de Proyecto):** tarjeta resumen con todos los parámetros cerrados, cálculo exacto de **escenas y clips** (`duración ÷ clipMax`), y **costo estimado** (`presupuesto()` en USD y créditos).
- **Acción:** botón **Confirmar ficha y armar estructura** (o **Editar parámetros**).

### Paso 4 · Estructura y Biblia visual *(consistencia antes de animar)*
- El agente genera y muestra el **esqueleto de escenas** (con peso dramático: gancho, planteamiento, desarrollo, tensión, giro, clímax, consecuencias, cierre) y permite renombrar o ajustar antes de aprobar.
- Luego guía la **Biblia visual** filtrada según el estilo elegido:
  - **Personajes con ID** (`Char 01`, `Char 02`…) y soporte para **variantes de vestimenta/estado** (`Char 01 · A / B`, `Antes / Después`).
  - **Escenarios con ID** (`Env 01`…) y **Objetos clave con ID** (`Obj 01`…) cuando el estilo los requiere.
  - Botón directo para revisar/editar en `#personajes` sin perder el hilo del onboarding.

### Paso 5 · Guion, narración y entrega a producción
- El agente valida el guion clip por clip (coherencia de duración, encuadres, referencias asignadas y continuidad entre el final de un clip y el inicio del siguiente).
- Presenta la **salida lista para producir** con dos vistas de narración:
  1. **Narración en bloque único** (lista para copiar/enviar a TTS continuo), mostrando duración estimada frente a la duración total de clips (avisando si el audio queda más largo que el video).
  2. **Guion sincronizado por clip**, con los IDs de referencia adjuntos a cada clip y la guía de edición.
- Botones directos para saltar a `#escenas`, `#guion`, `#audio` o `#editor` con todo el proyecto ya poblado.

---

## 6. Cómo alimenta la sección Agente al resto de la barra lateral

| Sección de la barra lateral | Qué recibe automáticamente del onboarding en Agente |
|---|---|
| **Agente** (`#agente`) | Guarda el `preset` de estilo, la ficha confirmada (*project spec card*), el historial conversacional y el estado de fase. |
| **Escenas** (`#escenas`) | Recibe la tabla de escenas y clips calculados (`aplicarEsqueleto`), sus etapas dramáticas, duración por clip e IDs de referencia asignados a cada escena. |
| **Guion** (`#guion`) | Recibe la sinopsis, el texto narrado dividido por escena/clip y la vista de narración en bloque único, más la validación de palabras por segundo. |
| **Personajes** (`#personajes`) | Recibe la lista propuesta de fichas con ID fijo, variantes de vestimenta/estado y prompts base en inglés con el estilo + regla anti-deriva ya inyectados. |
| **Audio** (`#audio`) | Recibe idioma, perfil de voz sugerido por el estilo, modo de narración, música recomendada y el comparativo de duración audio vs. video. |
| **Editor** (`#editor`) | Recibe la relación de aspecto, la secuencia ordenada de clips, el mapa de sincronización por tramo y la guía de montaje/subtítulos. |

---

## 7. Plan de implementación sugerido en `ABVideos`

Para llevar este diseño al código existente sin romper el contrato ni las pruebas actuales (`npm run test:agente`):

1. **`prototypes/estudio/public/plantillas.js`**
   - Definir un objeto `presetsEstilo` con los **6 estilos predeterminados** (`epico`, `cinematografico`, `animacion2d`, `animacion3d`, `biblico`, `documental`), cada uno con: `nombre`, `descripcion`, `estiloVisual`, `paleta`, `tono`, `camara`, `vozDefecto`, `musicaDefecto`, `referenciasPrioritarias`, `plantillaBase` (`general` o `biblica`) y `conceptosSugeridos`.
   - Agregar `rangosDuracion` (`0-5`, `5-10`, `10-20`, `20-30`) mapeados a valores por defecto en minutos (`3`, `8`, `15`, `25`), manteniendo el campo numérico libre para ajustes finos.
2. **`prototypes/estudio/agente.mjs`**
   - Mantener intacto el contrato `responder(estado, entrada, proyecto) -> { estado, cambios }`.
   - Extender la acción `iniciar` para aceptar `presetEstilo`, `idioma`, `formato`, `rangoDuracion`, `publico` y `voz`, precargando las respuestas de la entrevista para que el usuario en **Modo guiado** no tenga que responder preguntas redundantes y pase directo de la idea a la confirmación de la **Ficha**.
   - Conservar las reglas especiales del preset `biblico` (sugerencias bíblicas, no crear ficha para Dios Padre, no inventar versículos).
3. **`prototypes/estudio/public/produccion.js`**
   - Incluir `paleta`, `tono`, `camara` y `presetEstilo` dentro de `armarFicha()` y en `bibliaVacia()`.
   - Añadir soporte opcional de `variantes` (vestimenta/estado) en las fichas de personajes y un helper para exportar la narración en **bloque único** + verificación de duración estimada de voz vs. duración total de clips.
4. **`prototypes/estudio/public/agente.js` y `agente.css`**
   - Renderizar el indicador de progreso de 5 pasos en `#agente`.
   - Convertir el paso inicial en la cuadrícula de **6 tarjetas de estilo predeterminado** con panel colapsable *Personalizar estilo*, seguido de los chips de formato/duración/idioma y la *Project Spec Card* confirmable.