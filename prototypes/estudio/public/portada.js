import {plantillas,duraciones} from './plantillas.js'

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

export function portada(agentes,{icon,esc}){
 function tarjeta([id,p]){
  const nombre=esc(p.nombre)
  return `<article class="plantilla" data-tarjeta="${id}">
   <div class="muestra">
    <video muted playsinline preload="none" aria-label="${titulos[id]}" aria-describedby="texto-${id}"
     poster="/muestras/${id}.jpg" src="/muestras/${id}.mp4"></video>
    <button type="button" class="ver-clip" aria-label="Reproducir ${titulos[id]}">${icon('play',19)}</button>
    <div class="pie-clip"><span>${titulos[id]}</span>
     <button type="button" class="oir-clip" aria-label="Activar sonido de ${titulos[id]}">${icon('silencio',17)}</button>
     <button type="button" class="ampliar-clip" aria-label="Ampliar ${titulos[id]}">${icon('ampliar',17)}</button>
    </div>
    <span class="visually-hidden" id="texto-${id}">${relato[id]}</span>
    <span class="sin-muestra" role="status" hidden>Muestra no disponible</span>
   </div>
   <div class="elegir"><h4>${nombre}</h4>
    <button type="button" data-usar="${id}" aria-label="Usar plantilla ${nombre}" aria-pressed="false">Usar plantilla ${icon('der',15)}</button>
   </div>
  </article>`
 }
 return `<div class="portada">
  <h2>¿Qué video vamos a crear?</h2>
  <form id="form-inicio" class="compositor" novalidate>
   <button type="button" id="etiqueta-plantilla" hidden></button>
   <label class="visually-hidden" for="i-idea">Tu idea</label>
   <textarea id="i-idea" rows="3" maxlength="2800" placeholder="${pistas.general}"></textarea>
   <div class="barra">
    <select id="i-duracion" aria-label="Duración del video">${duraciones.map(n=>`<option value="${n}" ${n===10?'selected':''}>${n} minutos</option>`).join('')}</select>
    <select id="i-agente" aria-label="Agente de IA">${agentes.map(a=>`<option value="${a.id}" ${a.disponible?'':'disabled'}>${esc(a.nombre)}${a.disponible?'':' · '+esc(a.detalle)}</option>`).join('')}</select>
    <button class="enviar" type="submit" aria-label="Empezar con el agente">${icon('exportar',20)}</button>
   </div>
  </form>
  <div class="error" id="error-agente" role="alert" hidden></div>
  <section class="aclaracion" aria-labelledby="pregunta-tipo" hidden>
   <p id="pregunta-tipo">¿Cómo quieres contar esta historia?</p>
   <button type="button" data-respuesta="general">Como una historia original</button>
   <button type="button" data-respuesta="biblica">Como un relato bíblico</button>
  </section>
  <section class="galeria" aria-label="Plantillas de video">
   <h3>Elige una plantilla <small>Opcional</small></h3>
   <div class="tarjetas">${Object.entries(plantillas).map(tarjeta).join('')}</div>
  </section>
  <p class="nota">Si no eliges una plantilla, el agente la elegirá según tu idea y te preguntará si tiene dudas.</p>
 </div>`
}

export function conectarPortada(raiz,{icon,el,esc},avanzar,borrador){
 const form=el('form-inicio'),idea=el('i-idea'),chip=el('etiqueta-plantilla')
 const pregunta=raiz.querySelector('.aclaracion')
 if(borrador){
  idea.value=borrador.idea
  el('i-duracion').value=String(borrador.duracion)
  el('i-agente').value=borrador.agente
 }
 let activa=null
 const pausar=()=>raiz.querySelectorAll('video').forEach(v=>v.pause())
 function elegir(id){
  activa=id
  pregunta.hidden=true
  chip.hidden=!id
  chip.innerHTML=id?esc(plantillas[id].nombre)+icon('cerrar',16):''
  chip.setAttribute('aria-label',id?'Quitar plantilla '+plantillas[id].nombre:'')
  idea.placeholder=pistas[id||'general']
  for(const b of raiz.querySelectorAll('[data-usar]')){
   const elegida=b.dataset.usar===id
   b.setAttribute('aria-pressed',String(elegida))
   b.innerHTML=elegida?'Seleccionada '+icon('check',15):'Usar plantilla '+icon('der',15)
  }
  pausar()
  idea.focus()
 }
 chip.onclick=()=>elegir(null)
 idea.oninput=()=>{pregunta.hidden=true}
 function enviar(id,b){
  pausar()
  if(!id){
   pregunta.hidden=false
   pregunta.querySelector('button').focus()
   return
  }
  avanzar({tipo:'iniciar',plantilla:id,duracion:+el('i-duracion').value,agente:el('i-agente').value,idea:idea.value},b)
 }
 form.onsubmit=e=>{
  e.preventDefault()
  enviar(activa||detectarPlantilla(idea.value),form.querySelector('.enviar'))
 }
 for(const b of pregunta.querySelectorAll('button'))b.onclick=()=>enviar(b.dataset.respuesta,b)
 for(const tarjeta of raiz.querySelectorAll('[data-tarjeta]')){
  const id=tarjeta.dataset.tarjeta
  tarjeta.querySelector('[data-usar]').onclick=()=>elegir(id)
  const cont=tarjeta.querySelector('.muestra'),v=cont.querySelector('video')
  const play=cont.querySelector('.ver-clip'),sonido=cont.querySelector('.oir-clip'),ampliar=cont.querySelector('.ampliar-clip')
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
}
