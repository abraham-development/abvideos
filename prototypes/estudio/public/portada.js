import {palabras,reloj} from './produccion.js'
import {ilustracion} from './estilos-vista.js'
import {estilosPorFormato,presetsEstilo,rangosDuracion,formatosGuia,vocesGuia} from './plantillas.js'

// Reglas locales orientativas. Las señales contradictorias requieren aclaración.
export function detectarPlantilla(idea){
 const t=idea.toLowerCase().normalize('NFD').replace(/\p{M}/gu,'').trim()
 if(!t)return 'general'
 const biblia=/\b(biblia|biblic[oa]s?|evangelios?|antiguo testamento|nuevo testamento|genesis|exodo|salmos?|moises|noe|goliat|jesus|jesucristo|abraham|jonas|judit|holofernes|estrella de belen|mar rojo|sanson|apostoles)\b/.test(t)
 const cine=/\b(ficcion|fantasia|astronautas?|espacial|marte|robots?|terror|detective|policial|comedia|futurista|extraterrestres?|dragones?|faro|piratas?|aventura|princesas?|superheroes?|misterio|viaje en el tiempo|historia original)\b/.test(t)
 if(biblia&&cine)return null
 if(biblia)return 'biblica'
 if(cine)return 'general'
 if(/\b(david|jose|maria|daniel|eva|isaac|pablo|bien y el mal|fe|dios|milagros?|perdon|salvacion|esperanza|profeta|espiritual|creacion|diluvio|angel|angeles|rey|pastor|parabola|resurreccion)\b/.test(t)||t.split(/\s+/).length<4)return null
 return 'general'
}
const pistas={general:'Cuéntale tu idea al agente o pega tu guion. También puedes pedirle sugerencias.',
 biblica:'¿Qué historia bíblica quieres narrar? Escribe tu idea o pega tu guion.'}
const titulos={general:'El faro de arena',biblica:'La estrella de Belén'}
const relato={general:'El sonido venía de detrás de las dunas. Elena corrió hasta la torre.',
 biblica:'Una estrella iluminó el cielo de Belén. Y los viajeros siguieron su luz.'}

const claves={general:'cinematografico',biblica:'biblico',epico:'epico',animacion2d:'animacion2d',animacion3d:'animacion3d',documental:'documental',redes:'redes',producto:'producto',libre:'libre'}
export function progreso(n){
 return `<div class="avance-guia"><strong>Paso ${n+1} de 9</strong><progress aria-label="Preparación del video" max="9" value="${n+1}"></progress></div>`
}
const ajustes={paleta:'Paleta',tono:'Tono',camara:'Cámara',perfil:'Perfil de voz',musica:'Música',esencial:'Imprescindible',evitar:'Evitar'}
export function portada(agentes,{icon,esc},opcionesVideo=0){
 function tarjeta([id,k]){
  const p=presetsEstilo[k]
  const nombre=esc(p.nombre)
  return `<article class="plantilla" data-tarjeta="${id}">
   ${titulos[id]?`<div class="muestra">
    <video muted playsinline preload="none" aria-label="${titulos[id]}" aria-describedby="texto-${id}"
     poster="/muestras/${id}.jpg" src="/muestras/${id}.mp4"></video>
    <button type="button" class="ver-clip" aria-label="Reproducir ${titulos[id]}">${icon('play',19)}</button>
    <div class="pie-clip"><span>${titulos[id]}</span>
     <button type="button" class="oir-clip" aria-label="Activar sonido de ${titulos[id]}">${icon('silencio',17)}</button>
     <button type="button" class="ampliar-clip" aria-label="Ampliar ${titulos[id]}">${icon('ampliar',17)}</button>
    </div>
    <span class="visually-hidden" id="texto-${id}">${relato[id]}</span>
    <span class="sin-muestra" role="status" hidden>Muestra no disponible</span>
   </div>`:id==='libre'?`<button class="muestra arte-libre" type="button" aria-label="Describir mi estilo">${icon('magia',42)}</button>`:ilustracion(id,icon)}
   <div class="elegir"><h4>${nombre}</h4>
    <button type="button" data-usar="${id}" aria-label="Usar plantilla ${nombre}" aria-pressed="false">Elegir ${icon('der',15)}</button>
    <small>${p.descripcion}</small>
   </div>
  </article>`
 }
 return `<div class="portada">
  <div class="hilo-inicio">
  <section id="guia" hidden aria-label="Ajustes del video">
   <div class="cab-guia"><h3 id="nombre-guia"></h3><button class="link" type="button" id="cambiar">Cambiar estilo</button></div>
   <div class="paso-guia" data-paso="formato">

    <div class="formatos">${formatosGuia.map((v,i)=>`<button type="button" data-formato="${v}"><span class="marco"><i></i></span><strong>${['Horizontal','Vertical','Panorámico','Cuadrado'][i]} · ${v}</strong><small>${['YouTube y televisión','Reels, Shorts y TikTok','Cine y paisajes','Publicaciones en redes'][i]}</small></button>`).join('')}</div>
   </div>
   <div class="paso-guia" data-paso="duracion" hidden>

    <label id="estilo-propio" hidden>Tu estilo visual<textarea id="i-libre" rows="2" maxlength="900"></textarea></label>
    <div class="chips-linea" role="group" aria-label="Duración sugerida">
     ${[1,5,10,20,30,45].map(m=>`<button type="button" class="chip-rapido" data-min="${m}">${m} min</button>`).join('')}
    </div>
    <div class="duracion-exacta">
     <label>O escribe los minutos exactos<input type="number" id="i-exacta" required min="1" max="60" value="8"></label>
     <span id="estimado" aria-live="polite"></span>
    </div>
    <details class="avanzado"><summary>Ajustes avanzados (idioma, voz, estilo)</summary><div class="datos-guia">
     <label>Idioma<input id="i-idioma" list="idiomas-guia" maxlength="80" value="Español latinoamericano"><datalist id="idiomas-guia">${['Español latinoamericano','Español de España','Inglés','Portugués','Francés'].map(x=>`<option>${x}</option>`).join('')}</datalist></label>
     <label>Público<input id="i-publico" list="publicos" maxlength="100" value="Todo público"><datalist id="publicos"><option>Todo público</option><option>Mayores de 13</option><option>Mayores de 16</option><option>Adultos</option></datalist></label>
     <label>Voz<select id="i-voz">${Object.entries(vocesGuia).map(([id,v])=>`<option value="${id}">${v}</option>`).join('')}</select></label>
     <label>Alcance<select id="i-alcance"><option>Historia completa</option><option>Inicio de una serie</option></select></label>
     <label>Máximo por clip<select id="i-clip">${[5,10,15,20].map(v=>`<option value="${v}" ${v===10?'selected':''}>${v} segundos</option>`).join('')}</select></label>
     <label>Modelo para estimar<select id="i-opcionVideo"><option value="0">Automático · menor costo</option>${Array.from({length:opcionesVideo},(_,i)=>`<option value="${i+1}">Opción ${i+1}</option>`).join('')}</select></label>
     <label>Resolución prevista<select id="i-resolucion"><option value="720p">720p · Final</option><option value="360p">360p · Borrador</option></select></label>
     <label id="variante">Técnica<select id="i-estilo"><option value="anime">Anime</option><option value="acuarela">Acuarela</option><option value="novela">Novela gráfica</option></select></label>
     ${Object.entries(ajustes).map(([k,v])=>`<label>${v}<input id="i-${k}" maxlength="160"></label>`).join('')}</div>
    </details>
    <div class="cab-guia"><button type="button" id="volver-formato" class="link">← Cambiar formato</button><button type="button" id="continuar-chat" class="primary">Confirmar duración ${icon('der',16)}</button></div>
   </div>
  </section>
  <div id="acuerdos" hidden role="group" aria-label="Respuestas que puedes cambiar"></div>
  <section id="historia-guia" hidden aria-label="Guion del video">
    <div class="fuentes" role="group" aria-label="Preparar el guion">
     <button type="button" data-modo="guion" aria-pressed="true">Tengo un guion</button>
     <button type="button" data-modo="idea" aria-pressed="false">Ayúdame a construir mi guion</button>
    </div>
    <input type="hidden" id="i-modo" value="guion">
    <section id="taller-guion" hidden aria-label="Redacción del guion">
     <div id="revision-guion" hidden>
      <div class="cab-guia"><strong>Tu borrador</strong><select id="parte-guion" aria-label="Parte del guion"></select></div>
      <textarea id="borrador-guion" maxlength="6000" rows="7" aria-label="Editar borrador del guion"></textarea>
      <div class="cab-guia"><small id="medida-guion"></small><button type="button" class="link" id="deshacer-guion">Recuperar versión anterior</button></div>
      <p id="comentario-guion"></p>
     </div>
     <p id="estado-guion" role="status"></p>
     <div class="cab-guia"><button type="button" id="redactar-guion" class="secondary">Crear borrador con IA</button>
     <button type="button" id="continuar-guion" class="secondary" hidden>Escribir siguiente parte</button></div>
    </section>
    <div class="cab-guia"><button id="volver-a-voz" class="link" type="button">← Cambiar voz</button><button type="button" id="usar-texto" class="primary">Usar mi guion</button></div>
  </section>
  <section id="reparto-guia" hidden aria-label="Personajes del video">
   <div id="fichas-guia"></div>
   <button type="button" class="link" id="otro-personaje">+ Agregar personaje</button>
   <div class="cab-guia"><button type="button" id="volver-guion" class="link">← Guion</button>
   <button type="button" id="usar-reparto" class="primary">Continuar sin agregar personajes</button></div>
  </section>
  <section id="detalle-historia" hidden aria-label="Decisiones para el guion">
   <button type="button" class="link" id="retroceder-detalle">← Volver</button>
   <input type="hidden" id="i-objetivo">
   <div id="opciones-detalle" role="group" aria-label="Elige una respuesta"></div>
   <div id="otra-respuesta"><label for="respuesta-libre">Otra respuesta</label><input id="respuesta-libre" maxlength="100"><button type="button" class="secondary" id="usar-libre">Usar respuesta</button></div>
  </section>
  <section class="galeria" aria-label="Plantillas de video">
   <div class="cab-guia"><h3 id="recomendados">Elige un estilo</h3><button type="button" class="link" id="otro-formato">Cambiar formato</button></div>
   <div class="tarjetas">${Object.entries(claves).map(tarjeta).join('')}</div>
  </section>
  </div>
  <div class="zona-chat">
   <div class="error" id="error-agente" role="alert" hidden></div>
   <div id="ruta">${progreso(0)}</div>
   <div class="guia-cercana" aria-live="polite">
    <span class="insignia-guia" aria-hidden="true">${icon('magia',19)}</span>
    <div><h2>¿Qué video vamos a crear?</h2>
     <p class="siguiente" id="siguiente-inicio"></p>
    </div>
   </div>
  <form id="form-inicio" class="compositor" novalidate>
   <button type="button" id="etiqueta-plantilla" hidden></button>
   <button type="button" id="editar-guia" aria-controls="guia" hidden></button>
   <label class="visually-hidden" for="i-idea">Tu idea</label>
   <textarea id="i-idea" aria-describedby="siguiente-inicio" rows="3" maxlength="2800" placeholder="${pistas.general}"></textarea>
   <div class="barra">
    <select id="i-duracion" aria-label="Duración del video">${rangosDuracion.map(([a,n])=>`<option value="${n}" ${n===10?'selected':''}>${a}–${n} min</option>`).join('')}</select>
    <select id="i-agente" aria-label="Agente de IA">${agentes.map(a=>`<option value="${a.id}" ${a.disponible?'':'disabled'}>${esc(a.nombre)}${a.disponible?'':' · '+esc(a.detalle)}</option>`).join('')}</select>
    <button class="enviar" type="submit" aria-label="Empezar con el agente">${icon('exportar',20)}</button>
   </div>
  </form>
  </div>
 </div>`
}

export function conectarPortada(raiz,{icon,el,esc},avanzar,borrador){
 const form=el('form-inicio'),idea=el('i-idea'),chip=el('etiqueta-plantilla'),siguiente=el('siguiente-inicio')
 const rango=el('i-duracion'),exacta=el('i-exacta'),guia=el('guia')
 const pasoFormato=guia.querySelector('[data-paso="formato"]'),pasoDuracion=guia.querySelector('[data-paso="duracion"]')
 let activa=null,subpaso='formato',detalle='texto'
 const titulos=['Formato','Estilo','Duración','Público','Objetivo','Voz','Guion','Personajes','Plan']
 const preguntas=['¿Qué formato tendrá tu video?','¿Qué estilo quieres para tu video?','¿Cuánto quieres que dure tu video?',
  '¿Quién verá tu video?','¿Qué quieres lograr con tu video?','¿Cómo quieres que se escuche?','¿Ya tienes un guion?','¿Quiénes aparecerán en tu video?']
 const ayudas=new Map(Object.entries({
  'Todo público':'Ejemplos familiares y palabras sencillas.','Mayores de 13':'Un ritmo ágil con ejemplos cercanos a adolescentes.',
  'Mayores de 16':'Más contexto y temas que invitan a debatir.',Adultos:'Puedes profundizar en detalles técnicos o complejos.',
  Enseñar:'Explica cómo hacer algo paso a paso.',Informar:'Presenta hechos, causas y consecuencias.',
  Entretener:'Mantén el interés con sorpresas y desafíos.',Inspirar:'Muestra un cambio que motive al espectador.',Persuadir:'Da razones para tomar una decisión.',
  narrador:'Una voz externa explica lo que ocurre.',primera:'El protagonista habla desde su experiencia.',
  dialogos:'Los personajes conversan entre sí.',mixto:'Combina narración y conversaciones.',ninguna:'Usa acciones, imágenes y música.'
 }))
 const decisiones=['publico','objetivo','voz']
 let vozElegida=false,duracionElegida=false,retomar=null,pasoChat,guionGuardado=borrador?.modo==='idea'?'':borrador?.idea||''
 let pedido=borrador?.modo==='idea'?borrador.idea:''
 const asistido=()=>el('i-modo').value==='idea'
 const guardarTexto=()=>{if(asistido())pedido=idea.value;else guionGuardado=idea.value}
 const textoActual=()=>asistido()?pedido:guionGuardado
 const normalizar=t=>t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim()
 const ejemplos=['Escribe dónde lo publicarás o el formato, por ejemplo 9:16…',
  'Escribe el estilo que prefieres, por ejemplo documental…',
  'Escribe cuánto quieres que dure tu video, por ejemplo 3 minutos…',
  'Escribe quién verá tu video, por ejemplo estudiantes de primaria…',
  'Escribe qué quieres lograr con el video, por ejemplo enseñar a reciclar…',
  'Escribe cómo quieres la voz, por ejemplo tercera persona o sin voz…',
  '', 'Escribe un personaje, por ejemplo Luna, exploradora de abrigo azul. O escribe «sin personajes».']
 function cambiarChat(idx){
  const paso=idx
  if(pasoChat===paso)return
  if(pasoChat===6)guardarTexto()
  idea.value=paso===6?textoActual():''
  pasoChat=paso
 }
 const indice=()=>subpaso==='formato'?0:subpaso==='estilo'?1:!guia.hidden?2:({publico:3,objetivo:4,voz:5,texto:6,reparto:7})[detalle]
 function preguntarDetalle(tipo){
  detalle=tipo
  const publico=tipo==='publico',objetivo=tipo==='objetivo'
  const opciones=publico?['Todo público','Mayores de 13','Mayores de 16','Adultos']:objetivo?
   ['Enseñar','Informar','Entretener','Inspirar','Persuadir']:activa==='biblica'?['narrador']:Object.keys(vocesGuia)
  const sugerido=objetivo?({producto:'Persuadir',documental:'Informar',biblica:'Inspirar',epico:'Inspirar'})[activa]||'Entretener':opciones[0]
  const actual=campo(tipo).value.trim()||sugerido
  const lista=[actual,...opciones.filter(x=>x!==actual)]
  const cont=el('opciones-detalle')
  cont.innerHTML=lista.map((x,i)=>`<button type="button" class="opcion-director" data-eleccion="${i}" data-voz="${tipo==='voz'?x:''}">
   <strong>${esc(tipo==='voz'?vocesGuia[x]:x)}${i?'':'<small>'+(objetivo&&!campo(tipo).value?'Sugerido':'Actual')+'</small>'}</strong>
   <span>${esc(ayudas.get(x)||'Tu respuesta personalizada.')}</span></button>`).join('')
  const libre=el('respuesta-libre')
  el('otra-respuesta').hidden=tipo==='voz'
  libre.value=''
  libre.placeholder=publico?'Ej. Docentes de primaria':'Ej. Motivar a cuidar el mar'
  el('usar-libre').onclick=()=>{
   if(libre.value.trim())aceptar(libre.value.trim())
   else libre.focus()
  }
  libre.onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing){e.preventDefault();el('usar-libre').click()}}
  cont.onclick=e=>{
   const b=e.target.closest('[data-eleccion]')
   if(b)aceptar(lista[+b.dataset.eleccion])
  }
  function aceptar(valor){
   if(tipo==='voz')vozElegida=true
   campo(tipo).value=valor
   el('acuerdos').removeAttribute('data-paso')
   if(retomar){
    const volver=retomar
    retomar=null
    if(volver==='reparto'){detalle=volver;return pintarSiguiente()}
    if(volver!=='texto')return preguntarDetalle(volver)
   }else{
    if(publico)return preguntarDetalle('objetivo')
    if(objetivo)return preguntarDetalle('voz')
   }
   detalle='texto'
   pintarSiguiente()
   el('historia-guia').scrollIntoView({block:'nearest'})
   idea.focus({preventScroll:true})
  }
  el('retroceder-detalle').onclick=()=>{
   retomar=null
   if(publico)editar.click()
   else preguntarDetalle(objetivo?'publico':'objetivo')
  }
  pintarSiguiente()
  cont.querySelector('button').focus()
 }
 function pintarSiguiente(){
  const idx=indice()
  cambiarChat(idx)
  const guion=el('i-modo').value==='guion',n=palabras(idea.value),lectura=Math.ceil(n/2.5)
  const corto=/\b(shorts?|reels?|tiktok|vertical)\b/i.test(idea.value)
  const objetivo=campo('objetivo').value
  const consejo=[
   corto?'Para el celular te recomiendo 9:16. Aprovecha la pantalla vertical.':'Para YouTube te recomiendo 16:9. Para Reels o Shorts, elige 9:16.',
   formato()==='9:16'?'Para captar la atención rápido, prueba Shorts y Reels. Si quieres vender un producto, elige Marketing y ventas.':'Elige una tarjeta. El estilo nos ayudará a definir la imagen, la música y la voz.',
   !exacta.validity.valid?'Elige entre 1 y 60 minutos enteros.':formato()==='9:16'?'Para un video vertical, empieza con un minuto y una sola idea.':'Para un primer video, prueba con 5 minutos. Te dará espacio para explicar el tema y cerrar.',
   'El público define el vocabulario y los ejemplos. Para llegar a distintas edades, elige «Todo público».',
   activa==='producto'?'Para vender, elige «Persuadir». Muestra el beneficio y termina con una acción concreta.':activa==='documental'?'Para explicar un proceso, elige «Enseñar». Para presentar hechos y contexto, elige «Informar».':'Piensa en lo que quieres que el público haga, entienda o sienta al terminar.',
   activa==='biblica'?'Te propongo un narrador en tercera persona para respetar el estilo bíblico.':
    objetivo==='Enseñar'?'Una voz narradora puede explicar cada paso mientras muestras el proceso.':'La primera persona acerca al protagonista. La tercera permite cambiar de perspectiva.',
   guion?(n?`${n} palabras · ${reloj(lectura)} de voz estimada. ${lectura>exacta.value*60?'El guion supera la duración elegida. Acórtalo o ajusta los minutos.':'Revisa tu texto antes de armar el plan.'}`:
    `Pega el texto que ya tienes. ${campo('voz').value==='ninguna'?'Describe las acciones que quieres mostrar.':'Para '+exacta.value+' min, calcula unas '+(+exacta.value*150)+' palabras antes de descontar pausas.'}`):
    taller.consejo(),
   'Agrega los personajes que deben mantener su apariencia entre escenas. Si tu video no los necesita, puedes continuar.'
  ][idx]
  el('reparto-guia').hidden=idx!==7
  el('historia-guia').hidden=idx!==6
  el('detalle-historia').hidden=idx<3||idx>5
  const acuerdos=el('acuerdos')
  acuerdos.hidden=idx<4
  if(!acuerdos.hidden&&acuerdos.dataset.paso!==String(idx)){
   acuerdos.dataset.paso=idx
   acuerdos.innerHTML=decisiones.slice(0,idx-3).map((k,i)=>`<button type="button" data-corregir="${k}">${titulos[i+3]} · ${esc(k==='voz'?vocesGuia[campo(k).value]:campo(k).value)} ${icon('editar',14)}</button>`).join('')
  }
  if(idx===6)taller.pintar()
  idea.maxLength=idx===6&&guion?60000:2800
  el('usar-texto').textContent=guion?'Usar mi guion y continuar':'Aprobar guion y continuar'
  raiz.querySelector('.guia-cercana h2').textContent=preguntas[idx]
  if(el('ruta').dataset.paso!==String(idx)){
   el('ruta').dataset.paso=idx
   el('ruta').innerHTML=progreso(idx)
  }
  const texto=consejo
  if(siguiente.textContent!==texto)siguiente.textContent=texto
  form.dispatchEvent(new Event('cambio-guia'))
  if(idx===6&&guion&&campo('voz').value==='ninguna')raiz.querySelector('.guia-cercana h2').textContent='¿Qué acciones quieres mostrar?'
  if(idx===6&&guion&&campo('voz').value==='ninguna')siguiente.textContent='Describe qué se verá en cada escena o pide ayuda para construir el guion.'
  if(idx===6&&!guion)raiz.querySelector('.guia-cercana h2').textContent=taller.titulo()
  if(idx===1&&libre){
   raiz.querySelector('.guia-cercana h2').textContent='¿Cómo quieres que se vea tu video?'
   siguiente.textContent='Describe la técnica, los colores o el ambiente. Puedes elegir otra tarjeta si cambias de idea.'
  }
  idea.placeholder=idx===1?(libre?'Por ejemplo, collage de papel con colores pastel y sombras suaves…':
   'Escribe el estilo que prefieres, por ejemplo '+presetsEstilo[estilosPorFormato[formato()][0]].nombre+'…'):idx!==6?ejemplos[idx]:
   !guion?taller.pista():campo('voz').value==='ninguna'?'Describe las acciones que quieres mostrar…':'Pega aquí tu guion…'
  idea.setAttribute('aria-label',titulos[idx])
  form.querySelector('.enviar').setAttribute('aria-label','Responder sobre '+titulos[idx].toLowerCase())
 }
 el('acuerdos').onclick=e=>{
  const b=e.target.closest('[data-corregir]')
  if(!b)return
  retomar=detalle
  preguntarDetalle(b.dataset.corregir)
 }
 function irSubpaso(cual){
  subpaso=cual
  guia.hidden=cual==='estilo'
  raiz.querySelector('.galeria').hidden=!guia.hidden
  el('cambiar').hidden=cual==='formato'
  el('nombre-guia').textContent=cual==='formato'?'Elige cómo se verá tu video':presetsEstilo[claves[activa]]?.nombre||''
  rango.hidden=cual!=='duracion'
  pasoFormato.hidden=cual!=='formato'
  pasoDuracion.hidden=cual!=='duracion'
  pintarSiguiente()
 }
 const campo=k=>el('i-'+k)
 const editar=el('editar-guia')
 let libre=false,aspecto='16:9',manual=false
 const formato=()=>aspecto
 function seleccionarFormato(v){
  aspecto=v
  const vertical=v==='9:16'
  el('recomendados').textContent=`Estilos para ${v}`
  const tarjetas=raiz.querySelector('.tarjetas')
  for(const t of tarjetas.children)t.hidden=true
  for(const k of estilosPorFormato[v]){
   const id=Object.keys(claves).find(x=>claves[x]===k)
   const tarjeta=tarjetas.querySelector(`[data-tarjeta="${id}"]`)
   tarjeta.hidden=false
   tarjetas.append(tarjeta)
  }
  for(const t of [...tarjetas.children])if(t.hidden)tarjetas.append(t)
  const minutos=vertical?[1,2,3,5,8,10]:[1,5,10,20,30,45]
  guia.querySelectorAll('[data-min]').forEach((b,i)=>{b.dataset.min=minutos[i];b.textContent=minutos[i]+' min'})
  if(!manual){exacta.value=vertical?1:8;sincronizarRango()}
  actualizar()
 }
 function mostrarEstilos(v){
  seleccionarFormato(v)
  elegir(null)
  raiz.querySelector('.hilo-inicio').scrollTop=0
 }
 const actualizar=()=>{
  editar.textContent=`${exacta.value} min · ${formato()} · Editar ajustes`
  const n=+exacta.value
  el('estimado').textContent=exacta.validity.valid?`${n} min · ${Math.ceil(n*60/+campo('clip').value)} clips estimados`:'Elige entre 1 y 60 minutos'
  for(const b of guia.querySelectorAll('[data-min]'))b.setAttribute('aria-pressed',String(+b.dataset.min===n))
 }
 for(const b of guia.querySelectorAll('[data-min]'))b.onclick=()=>{idea.value='';exacta.value=b.dataset.min;exacta.oninput()}
 for(const b of guia.querySelectorAll('[data-formato]'))b.onclick=()=>mostrarEstilos(b.dataset.formato)
 el('otro-formato').onclick=el('volver-formato').onclick=()=>{elegir(null);irSubpaso('formato')}
 el('volver-a-voz').onclick=()=>preguntarDetalle('voz')
 const fichas=el('fichas-guia')
 function actualizarReparto(){
  el('otro-personaje').hidden=fichas.childElementCount>=6
  form.dispatchEvent(new Event('cambio-guia'))
  el('usar-reparto').textContent=fichas.childElementCount?'Revisar plan':'Continuar sin agregar personajes'
 }
 function agregarPersona(p={}){
  const fila=document.createElement('div')
  fila.innerHTML=`<label>Nombre<input maxlength="42" placeholder="Luna" value="${esc(p.nombre||'')}"></label>
   <label>Rasgos distintivos<input maxlength="900" placeholder="Exploradora de abrigo azul" value="${esc(p.descripcion||'')}"></label>
   <button type="button" class="link">Quitar</button>`
  fila.querySelector('button').onclick=()=>{fila.remove();actualizarReparto()}
  fichas.append(fila)
  actualizarReparto()
  return fila.querySelector('input')
 }
 for(const p of borrador?.reparto??[])agregarPersona(p)
 el('otro-personaje').onclick=()=>agregarPersona().focus()
 el('volver-guion').onclick=()=>{detalle='texto';pintarSiguiente();idea.focus()}
 el('usar-reparto').onclick=()=>idea.value.trim()?respuestaEscrita():enviar(activa,el('usar-reparto'))
 const taller=crearTaller({el,idea,asistido,exacta,actualizar:pintarSiguiente})
 el('usar-texto').onclick=()=>{
  if(asistido()){
   const texto=taller.aprobar()
   if(!texto)return
   guionGuardado=texto
   modo('guion')
  }
  enviar(activa,el('usar-texto'))
 }
 rango.onchange=()=>{idea.value='';manual=true;exacta.value=rangosDuracion.find(x=>x[1]===+rango.value)?.[2]??55;actualizar()}
 exacta.oninput=e=>{if(e)idea.value='';manual=true;sincronizarRango()}
 function sincronizarRango(){
  const tope=rangosDuracion.find(x=>x[1]>=+exacta.value)?.[1]
  if(tope)rango.querySelector('[value="60"]')?.remove()
  if(!tope&&!rango.querySelector('[value="60"]'))rango.add(new Option('50–60 min','60'))
  rango.value=String(tope||60)
  actualizar()
  pintarSiguiente()
 }
 campo('clip').onchange=actualizar
 if(borrador){
  exacta.value=borrador.duracion;exacta.oninput()
  el('i-agente').value=borrador.agente
 }
 const pausar=()=>{
  raiz.querySelectorAll('video').forEach(v=>v.pause())
  raiz.querySelectorAll('.ilustrada.reproduciendo button').forEach(b=>b.click())
 }
 function elegir(id){
  libre=false
  const p=presetsEstilo[claves[id]]
  activa=id
  el('estilo-propio').hidden=id!=='libre'
  vozElegida=duracionElegida=false
  retomar=null
  detalle='texto'
  editar.hidden=true
  irSubpaso(id?'duracion':'estilo')
  if(p){
   el('nombre-guia').textContent=p.nombre
   for(const k of ['tono','paleta','camara','perfil'])campo(k).value=p[k]
   campo('musica').value=p.musicaDefecto
   campo('voz').value=p.vozDefecto
   campo('clip').disabled=campo('voz').disabled=id==='biblica'
   if(id==='biblica')campo('clip').value=10
   el('variante').hidden=id!=='animacion2d'
   modo(campo('modo').value)
   actualizar()
  }
  chip.hidden=!id
  chip.innerHTML=id?esc(p.nombre)+icon('cerrar',16):''
  chip.setAttribute('aria-label',id?'Quitar plantilla '+p.nombre:'')
  for(const b of raiz.querySelectorAll('[data-usar]')){
   const elegida=b.dataset.usar===id
   b.setAttribute('aria-pressed',String(elegida))
   b.innerHTML=elegida?'Seleccionada '+icon('check',15):'Elegir '+icon('der',15)
  }
  pausar()
  pintarSiguiente()
  if(id)guia.scrollIntoView({block:'nearest'})
  else idea.focus({preventScroll:true})
 }
 function modo(id){
  if(id!==campo('modo').value){
   if(pasoChat===6)guardarTexto()
   campo('modo').value=id
   if(pasoChat===6)idea.value=textoActual()
  }
  for(const b of raiz.querySelectorAll('[data-modo]'))b.setAttribute('aria-pressed',String(b.dataset.modo===id))
  pintarSiguiente()
 }
 for(const b of raiz.querySelectorAll('[data-modo]'))b.onclick=()=>{modo(b.dataset.modo);idea.focus()}
 chip.onclick=el('cambiar').onclick=()=>elegir(null)

 function plegar(cerrada){
  retomar=null
  detalle='texto'
  guia.hidden=cerrada
  rango.hidden=cerrada
  editar.hidden=!cerrada
  actualizar()
  pintarSiguiente()
 }
 function minutosEscritos(){
  const t=normalizar(idea.value).replace(/^(?:quiero (?:que )?(?:el video )?(?:dure )?|de |unos? )(?=\d)/,'')
  const m=t.match(/^(?:quiero que (?:mi video )?dure |que dure |de )?(\d+|un|uno|dos|tres|cuatro|cinco|seis|siete|ocho|nueve|diez|quince|veinte|treinta|cuarenta|cincuenta|sesenta)\s*(?:minutos?|min|m)?\.?$/)
  if(!m)return null
  return Number(m[1])||({un:1,uno:1,dos:2,tres:3,cuatro:4,cinco:5,seis:6,siete:7,ocho:8,nueve:9,diez:10,quince:15,veinte:20,treinta:30,cuarenta:40,cincuenta:50,sesenta:60})[m[1]]||0
 }
 el('continuar-chat').onclick=()=>{
  if(idea.value.trim()){
   const n=minutosEscritos()
   if(!Number.isInteger(n)||n<1||n>60){
    siguiente.textContent='Escribe una duración de 1 a 60 minutos enteros, por ejemplo «3 minutos».'
    return idea.focus()
   }
   exacta.value=n
   exacta.oninput()
  }
  if(activa==='libre'&&!campo('libre').value.trim()){siguiente.textContent='Describe tu estilo visual para continuar.';return campo('libre').focus()}
  if(!exacta.reportValidity())return
  duracionElegida=true
  plegar(true)
  preguntarDetalle('publico')
 }
 editar.onclick=()=>{
  plegar(false)
  irSubpaso('duracion')
 }
 if(borrador?.presetEstilo){
  elegir(Object.keys(claves).find(k=>claves[k]===borrador.presetEstilo))
  for(const k of [...Object.keys(ajustes),'idioma','publico','objetivo','resolucion','alcance','modo','voz','clip','estilo'])if(borrador[k])campo(k).value=borrador[k]
  campo('opcionVideo').value=borrador.opcionVideo||0
  vozElegida=borrador.enCurso?!!borrador.vozElegida:true
  duracionElegida=borrador.enCurso?!!borrador.duracionElegida:true
  campo('libre').value=borrador.estiloLibre||''
  if(borrador.taller)taller.cargar(borrador.taller)
  modo(borrador.modo)
  seleccionarFormato(borrador.formato)
  if(borrador.enCurso){
   if(!borrador.guiaOculta){
    plegar(false)
    irSubpaso(borrador.subpaso||'duracion')
   }else{
    plegar(true)
    preguntarDetalle(borrador.detalle||'publico')
   }
   if(borrador.textoChat!==undefined){
    if(indice()===6){if(asistido())pedido=borrador.textoChat;else guionGuardado=borrador.textoChat}
    idea.value=borrador.textoChat
   }
  }else irSubpaso('duracion')
  actualizar()
 }else if(borrador?.enCurso&&borrador.formato){
  seleccionarFormato(borrador.formato)
  irSubpaso(borrador.subpaso==='estilo'?'estilo':'formato')
  if(borrador.textoChat!==undefined)idea.value=borrador.textoChat
 }
 idea.onpaste=e=>{
  if(indice()!==6||asistido()||!e.clipboardData)return
  if(idea.value.length-(idea.selectionEnd-idea.selectionStart)+e.clipboardData.getData('text/plain').length>60000){
   e.preventDefault()
   siguiente.textContent='El guion supera los 60 000 caracteres. Acorta el texto antes de pegarlo.'
  }
 }
 idea.oninput=pintarSiguiente
 function reconocer(texto,reglas){
  return Object.keys(reglas).find(k=>reglas[k].test(texto))
 }
 function respuestaEscrita(ia=false){
  const valor=idea.value.trim(),t=normalizar(valor),i=indice()
  if(!valor)return false
  if(i===6){
   if(/^(si|si tengo|tengo (un |mi )?guion|no|no tengo( guion)?|tengo un tema)[.!]?$/.test(t)){
    idea.value=''
    modo(/^(no|tengo un tema)/.test(t)?'idea':'guion')
    idea.focus()
    return true
   }
   if(asistido()){taller.solicitar();return true}
   if(ia){
    el('usar-texto').click()
    return true
   }
   return false
  }
  if(ia&&/[¿?]/.test(t))return false
  const avisar=mensaje=>{if(ia)return false;siguiente.textContent=mensaje;idea.focus();return true}
  if(i===0){
   const f=reconocer(t,{'9:16':/9:16|short|reel|tiktok|vertical|instagram|facebook/,'2.39:1':/2[.,]39:1|cine|panoramico/,'1:1':/1:1|cuadrado/,'16:9':/youtube|horizontal|16:9|television/})
   if(!f)return avisar('Prueba con horizontal, vertical, panorámico o cuadrado.')
   mostrarEstilos(f)
  }else if(i===1){
   if(!libre&&/^(estilo )?libre$/.test(t))return pedirLibre()
   const estilo=reconocer(t,{producto:/venta|vender|producto|anuncio|marketing/,redes:/redes|short|reel|tiktok/,documental:/documental|explicativo/,animacion3d:/3d/,animacion2d:/2d|anime|comic/,biblica:/biblic/,epico:/epico|historico/,general:/cine|realista/})
   if(!libre&&estilo&&estilosPorFormato[formato()].includes(claves[estilo]))elegir(estilo)
   else{
    if(ia&&!libre&&!estilo)return false
    const descripcion=valor.replace(/^(?:estilo )?libre\s*:\s*/i,'').trim()
    if(!descripcion||descripcion.length>900){siguiente.textContent='Describe el estilo en un máximo de 900 caracteres.';return true}
    campo('libre').value=descripcion
    elegir('libre')
   }
  }else if(i===2){
   if(ia&&minutosEscritos()===null&&!/\d/.test(t))return false
   el('continuar-chat').click()
  }else if(i===3||i===4){
   if(valor.length>100)return avisar('Resume tu respuesta en 100 caracteres o menos.')
   el('respuesta-libre').value=valor
   el('usar-libre').click()
  }else if(i===5){
   const voz=reconocer(t,{ninguna:/sin voz|ninguna|sin narracion/,mixto:/mixt|narracion y dialogos/,primera:/primera|1ra/,dialogos:/dialogo|conversacion/,narrador:/tercera|3ra|narrador/})
   const b=[...el('opciones-detalle').querySelectorAll('button')].find(x=>voz&&x.dataset.voz===voz)
   if(!b)return avisar('Escribe una de las opciones de voz que ves arriba.')
   b.click()
  }else if(i===7){
   if(/^(sin personajes|ninguno|no|continuar|listo)[.!]?$/.test(t)){
    if(fichas.childElementCount&&!/^(continuar|listo)/.test(t))return avisar('Quita primero las fichas si quieres continuar sin personajes.')
    idea.value=''
    el('usar-reparto').click()
   }else{
    const m=valor.match(/^([^,:\n]{1,42})[,:]\s*(.{1,900})$/)
    if(!m||fichas.childElementCount>=6)return avisar('Usa nombre y rasgos separados por una coma. Puedes agregar hasta seis personajes.')
    agregarPersona({nombre:m[1].trim(),descripcion:m[2].trim()})
    idea.value=''
    siguiente.textContent='Agregué la ficha. Puedes sumar otro personaje o escribir «listo» para revisar el plan.'
   }
  }
  return true
 }
 function enviar(id,b){
  pausar()
  if(subpaso==='formato'){
   siguiente.textContent='Elige arriba el formato en el que se verá tu video.'
   return
  }
  if(!activa){
   siguiente.textContent='Elige una de las tarjetas para continuar con la duración.'
   return
  }
  if(!guia.hidden){
   return el('continuar-chat').click()
  }
  if(indice()<6)return el('opciones-detalle').querySelector('button').focus()
  if(indice()===6&&asistido()){taller.solicitar();return}
  if(indice()===6&&!palabras(idea.value)){
   siguiente.textContent='Pega tu guion o elige «Ayúdame a construir mi guion».'
   return idea.focus()
  }
  if(indice()===6){
   detalle='reparto'
   pintarSiguiente()
   el('otro-personaje').focus()
   return
  }
  const reparto=[]
  for(const fila of fichas.children){
   const [nombre,descripcion]=fila.querySelectorAll('input')
   if(!nombre.value.trim()||!descripcion.value.trim()){
    siguiente.textContent='Completa el nombre y los rasgos o quita la fila vacía.'
    return (nombre.value.trim()?descripcion:nombre).focus()
   }
   reparto.push({nombre:nombre.value,descripcion:descripcion.value})
  }
  const datos=Object.fromEntries([...Object.keys(ajustes),'idioma','publico','objetivo','resolucion','alcance','modo','voz','estilo'].map(k=>[k,campo(k).value]))
  return avanzar({...datos,estiloLibre:campo('libre').value,reparto,opcionVideo:+campo('opcionVideo').value,tipo:'iniciar',presetEstilo:claves[id],duracion:+exacta.value,clip:+campo('clip').value,
   formato:formato(),agente:campo('agente').value==='modelo'?'simulado':campo('agente').value,idea:guionGuardado},b)
 }
 form.onsubmit=e=>{
  e.preventDefault()
  if(respuestaEscrita())return
  enviar(activa,form.querySelector('.enviar'))
 }
 function pedirLibre(){
  libre=true
  idea.value=campo('libre').value
  pintarSiguiente()
  idea.focus()
  return true
 }
 for(const tarjeta of raiz.querySelectorAll('[data-tarjeta]')){
  const id=tarjeta.dataset.tarjeta
  if(id==='libre'){
   tarjeta.querySelector('[data-usar]').onclick=tarjeta.querySelector('.arte-libre').onclick=pedirLibre
   continue
  }
  tarjeta.querySelector('[data-usar]').onclick=()=>elegir(id)
  const cont=tarjeta.querySelector('.muestra'),v=cont.querySelector('video')
  const play=cont.querySelector('.ver-clip'),sonido=cont.querySelector('.oir-clip'),ampliar=cont.querySelector('.ampliar-clip')
  if(!v){
   play.onclick=()=>{
    const activo=!cont.classList.contains('reproduciendo')
    if(activo)pausar()
    cont.classList.toggle('reproduciendo',activo)
    play.innerHTML=icon(activo?'pausa':'play',19)
    play.setAttribute('aria-label',(activo?'Pausar':'Animar')+' ilustración de '+presetsEstilo[claves[id]].nombre)
   }
   continue
  }
  function actualizar(){
   const parado=v.paused||v.ended
   play.innerHTML=icon(parado?'play':'pausa',19)
   play.setAttribute('aria-label',(parado?'Reproducir ':'Pausar ')+titulos[id])
   cont.classList.toggle('reproduciendo',!parado)
  }
  function fallo(){
   cont.querySelector('.sin-muestra').hidden=false
   play.hidden=sonido.hidden=ampliar.hidden=true
  }
  v.onplay=v.onpause=v.onended=actualizar
  v.onerror=fallo
  play.onclick=async()=>{
   if(!v.paused)return v.pause()
   pausar()
   try{await v.play()}catch(e){if(e.name!=='AbortError')fallo()}
  }
  sonido.onclick=()=>{
   v.muted=!v.muted
   sonido.innerHTML=icon(v.muted?'silencio':'sonido',17)
   sonido.setAttribute('aria-label',(v.muted?'Activar':'Silenciar')+' sonido de '+titulos[id])
  }
  ampliar.onclick=async()=>{
   try{
    if(cont.classList.contains('ampliada'))cont.classList.remove('ampliada')
    else if(document.fullscreenElement)await document.exitFullscreen()
    else if(cont.requestFullscreen)await cont.requestFullscreen()
    else cont.classList.toggle('ampliada')
   }catch{cont.classList.toggle('ampliada')}
   ajustar()
  }
  const ajustar=()=>ampliar.setAttribute('aria-label',(document.fullscreenElement===cont||cont.classList.contains('ampliada')?'Reducir ':'Ampliar ')+titulos[id])
  cont.onfullscreenchange=ajustar
  cont.onkeydown=e=>{
   if(e.key==='Escape'){cont.classList.remove('ampliada');ajustar()}
  }
 }
 if(!borrador?.presetEstilo&&!borrador?.enCurso)irSubpaso('formato')
 pintarSiguiente()
 return {
  exportarBorrador(){
   if(indice()===0&&!idea.value.trim())return null
   const campos=Object.fromEntries([...Object.keys(ajustes),'idioma','publico','objetivo','resolucion','alcance','modo','voz','clip','estilo'].map(k=>[k,campo(k).value]))
   return {enCurso:true,formato:formato(),presetEstilo:claves[activa]||null,subpaso,detalle,guiaOculta:guia.hidden,
    duracion:+exacta.value,duracionElegida,vozElegida,agente:el('i-agente').value,
    opcionVideo:+campo('opcionVideo').value,estiloLibre:campo('libre').value,
    idea:indice()===6?idea.value:(asistido()?pedido:guionGuardado),textoChat:idea.value,
    reparto:[...fichas.children].map(fila=>{const [n,t]=fila.querySelectorAll('input');return {nombre:n.value,descripcion:t.value}}).filter(x=>x.nombre||x.descripcion),
    taller:taller.exportar(),...campos}
  },
  avance(){
   if(indice()===0)return null
   const paso=indice(),historia=asistido()?taller.texto():paso===6?idea.value:guionGuardado
   return {formato:formato(),presetEstilo:claves[activa],paso,
    minutos:duracionElegida&&exacta.validity.valid?+exacta.value:null,clipMax:+campo('clip').value,
    voz:vozElegida?campo('voz').value:null,perfil:campo('perfil').value,musica:campo('musica').value,
    publico:paso>=4?campo('publico').value:'',objetivo:paso>=5?campo('objetivo').value:'',
    modo:'guion',redactando:asistido(),historia,reparto:[...fichas.children].map(fila=>{
     const [n,t]=fila.querySelectorAll('input')
     return {nombre:n.value,descripcion:t.value}
    })}
  },
  editarTexto(texto){
   guionGuardado=texto
   if(indice()===6)idea.value=texto
   pintarSiguiente()
  },
  responder:()=>respuestaEscrita(true),
  taller,
  usarGuion(texto){modo('guion');idea.value=texto;pintarSiguiente();idea.focus()},
  actualizar:pintarSiguiente,
  pendiente:()=>titulos[indice()],
  ajustes:()=>({pendiente:titulos[indice()],estilo:claves[activa],formato:indice()===0?null:formato(),duracion:indice()<2?null:+exacta.value,
   ...Object.fromEntries(['idioma','publico','objetivo','voz','tono','modo','esencial','evitar'].map(k=>[k,campo(k).value]))}),
  aplicar(p){
   const id=Object.keys(claves).find(k=>claves[k]===p.presetEstilo)
   if(!estilosPorFormato[formato()].includes(p.presetEstilo)||id==='libre'){pedido=p.idea;return pedirLibre()}
   if(id!==activa)elegir(id)
   exacta.value=p.duracion
   exacta.oninput()
   seleccionarFormato(aspecto)
   pedido=p.idea
   modo('idea')
   plegar(false)
   irSubpaso('duracion')
   guia.scrollIntoView({block:'nearest'})
  }
 }
}

// La intención, los pedidos de cambio y el texto aprobado nunca comparten el mismo campo del plan.
function crearTaller({el,idea,asistido,exacta,actualizar}){
 const zona=el('taller-guion'),revision=el('revision-guion'),campo=el('borrador-guion'),selector=el('parte-guion')
 const estado=el('estado-guion'),crear=el('redactar-guion'),seguir=el('continuar-guion'),aprobar=el('usar-texto')
 const partes=[]
 let indice=0,intencion='',consultar,ocupado=false,minutos=null
 const total=()=>Math.ceil(+exacta.value/5)
 const texto=()=>partes.map(x=>x.texto.trim()).join('\n\n')
 const disponible=()=>!!consultar&&el('i-agente').value==='modelo'
 const cambioDuracion=()=>partes.length&&minutos!==+exacta.value
 function aviso(t){
  estado.textContent=t
  estado.scrollIntoView({block:'nearest'})
 }
 function pintar(){
  zona.hidden=!asistido()
  aprobar.hidden=asistido()&&!partes.length
  aprobar.disabled=asistido()&&(ocupado||partes.length!==total()||!!cambioDuracion()||!partes.every(p=>palabras(p.texto)))
  if(zona.hidden)return
  revision.hidden=!partes.length
  crear.disabled=seguir.disabled=selector.disabled=campo.readOnly=ocupado
  crear.textContent=ocupado?'Redactando…':!disponible()?'Activar Director IA':partes.length?'Pedir cambios':'Crear borrador con IA'
  if(!consultar){crear.hidden=true;estado.textContent='El Director IA está desactivado. Revisa Administración de IA o pega tu propio guion.'}
  seguir.hidden=!partes.length||partes.length>=total()||!disponible()||!!cambioDuracion()
  if(!partes.length)return
  const parte=partes[indice]
  selector.hidden=total()===1&&partes.length===1
  selector.innerHTML=partes.map((_,i)=>`<option value="${i}">Parte ${i+1} de ${Math.ceil(minutos/5)}</option>`).join('')
  selector.value=String(indice)
  if(campo.value!==parte.texto)campo.value=parte.texto
  const n=palabras(texto())
  el('medida-guion').textContent=`${n} palabras · ${texto().length} / 60 000 caracteres`+(el('i-voz').value==='ninguna'?'':' · Lectura estimada de '+reloj(Math.ceil(n/2.5)))
  el('comentario-guion').textContent=parte.comentario
  if(!cambioDuracion()&&!ocupado&&partes.length===total()&&el('i-voz').value!=='ninguna'){
   const corto=n<+exacta.value*90,largo=n>+exacta.value*165
   el('medida-guion').textContent+=corto?' · Queda tiempo para ampliar el guion.':largo?' · La lectura supera la duración elegida.':''
  }
  el('deshacer-guion').hidden=!parte.anterior||ocupado
  if(cambioDuracion())estado.textContent='Cambiaste la duración. Vuelve a la anterior o copia tu borrador a «Tengo un guion» para adaptarlo.'
 }
 function activar(){
  const agente=el('i-agente')
  agente.value='modelo'
  agente.dispatchEvent(new Event('change'))
  aviso('Director IA activado. Revisa el permiso y el límite antes de solicitar el borrador.')
 }
 async function solicitar(siguiente=false){
  if(ocupado||!consultar)return
  if(!disponible())return activar()
  if(cambioDuracion())return pintar()
  const pedido=idea.value.trim()
  if(siguiente&&pedido)return aviso('Aplica primero el cambio que escribiste o borra el pedido antes de continuar.')
  if(!siguiente&&!pedido)return aviso(partes.length?'Escribe qué quieres cambiar en la parte seleccionada.':'Cuéntame qué quieres mostrar en tu video.')
  const i=siguiente?partes.length:indice,anterior=partes[i]?.texto||''
  const datos={parte:i+1,total:total(),borrador:anterior,intencion:intencion||pedido,
   antes:partes[i-1]?.texto.slice(-500),despues:partes[i+1]?.texto.slice(0,500),
   estiloLibre:el('estilo-propio').hidden?'':el('i-libre').value}
  const duracion=+exacta.value
  ocupado=true
  estado.textContent=''
  pintar()
  try{
   const necesarias=total()-partes.length+(i<partes.length?1:0)
   const respuesta=await consultar(datos,siguiente?'Continúa el guion con la siguiente parte.':pedido,necesarias)
   if(!respuesta)return
   if(!respuesta.guion)return aviso(respuesta.respuesta||'No llegó un borrador. Revisa la respuesta antes de volver a consultar.')
   minutos=duracion
   intencion=datos.intencion
   partes[i]={texto:respuesta.guion,comentario:respuesta.respuesta,anterior}
   indice=i
   if(asistido()&&!zona.closest('#historia-guia').hidden&&idea.value.trim()===pedido)idea.value=''
   actualizar()
   zona.scrollIntoView({block:'nearest'})
  }finally{ocupado=false;pintar()}
 }
 selector.onchange=()=>{indice=+selector.value;estado.textContent='';pintar()}
 campo.oninput=()=>{partes[indice].texto=campo.value;actualizar()}
 el('deshacer-guion').onclick=()=>{
  const x=partes[indice]
  x.texto=x.anterior;x.anterior='';x.comentario=''
  actualizar()
 }
 crear.onclick=()=>solicitar()
 seguir.onclick=()=>solicitar(true)
 return {pintar,solicitar,texto,conectar(fn){consultar=fn;crear.hidden=false},
  exportar:()=>partes.length?{partes:partes.map(p=>({...p})),indice,intencion,minutos}:null,
  cargar(d){
   partes.length=0
   if(!d?.partes?.length)return
   for(const p of d.partes)partes.push({texto:String(p.texto||''),comentario:String(p.comentario||''),anterior:String(p.anterior||'')})
   indice=Math.min(Math.max(0,+d.indice||0),partes.length-1)
   intencion=String(d.intencion||'')
   minutos=+d.minutos||+exacta.value
   pintar()
  },
  titulo:()=>partes.length?'¿Te gusta el guion o quieres cambiar algo?':'¿De qué quieres que trate tu guion?',
  pista:()=>partes.length?'Por ejemplo, haz más breve la presentación y explica mejor el procedimiento…':'Por ejemplo, primero quiero presentar mi clínica y luego mostrar cómo se realiza el procedimiento…',
  consejo:()=>partes.length?'Puedes editar el texto o pedirme cambios. '+(partes.length<total()?'Completa las partes pendientes antes de aprobar.':'Cuando estés conforme, aprueba el guion para pasar a Personajes.'):
   'Cuéntame con tus palabras qué quieres mostrar y en qué orden. '+(total()>1?`Trabajaremos en ${total()} partes, una consulta por parte más los cambios que pidas.`:'Prepararé un borrador para que lo revises.'),
  aprobar(){
   if(aprobar.disabled||!partes.length)return
   if(idea.value.trim())return aviso('Hay un pedido pendiente. Envíalo o bórralo antes de aprobar.')
   if(texto().length>60000)return aviso('Reduce el guion a 60 000 caracteres antes de aprobarlo.')
   return texto()
  }}
}
