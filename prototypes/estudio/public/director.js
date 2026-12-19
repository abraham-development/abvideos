import {presetsEstilo} from './plantillas.js'

const ayuda={
 inicio:'Ayúdame a elegir un estilo y una historia. Hazme una pregunta para empezar.',
 entrevista:'¿Cómo respondo esta ronda?',concepto:'¿Qué concepto elegirías y por qué?',
 ficha:'¿Qué conviene ajustar antes de confirmar esta ficha?',
 estructura:'¿Cómo puedo mejorar el ritmo y el gancho de esta estructura?',
 biblia:'Propón una ficha visual para un personaje o lugar recurrente.',
 guion:'Ayúdame a resolver el primer pendiente del guion.',
 entrega:'¿Qué debo revisar antes de producir el video?'
}

export function crearDirector(raiz,d){
 let autorizado=null
 function conectar(r,inicio){
  const ia=r.director
  if(!ia?.disponible&&!ia?.turno)return
  const {el,esc}=d,proyecto=d.proyecto().proyecto,fase=r.estado.fase
  const form=el('form-inicio'),selector=el('i-agente')
  const panel=document.createElement(inicio?'section':'details')
  panel.className='director-ia'
  if(inicio)form.before(panel)
  else{
   el('interaccion').after(panel)
   panel.open=!!ia.turno
  }
  panel.innerHTML=`${inicio?'':'<summary>Consultar al Director IA</summary>'}
   <div class="turnos-ia" role="log" aria-label="Conversación con el Director IA"></div>
   <div class="estado-ia" role="status"></div>
   ${inicio?'':`<textarea rows="2" maxlength="2800" aria-label="Pregunta al Director IA" placeholder="${esc(ayuda[fase])}"></textarea>`}
   <div class="acciones-ia">
    <label class="tope-ia">Límite por proyecto <select aria-label="Límite de consultas">${[5,10,20].map(n=>`<option value="${n}">${n} consultas</option>`).join('')}</select></label>
    <small class="uso-ia"></small>
    <button type="button" class="secondary preguntar-ia">${inicio?'Guíame paso a paso':'Consultar'}</button>
    ${inicio?'<button type="button" class="secondary preparar-ia">Continuar a la ficha</button>':''}
   </div>
   <label class="permiso-ia"><input type="checkbox"> Autorizo enviar mi mensaje, ajustes, resumen del proyecto y chat reciente a una IA externa. Cada consulta puede generar un cargo real. El límite queda fijo desde el primer envío.</label>`
  const buscar=s=>panel.querySelector(s),historial=buscar('.turnos-ia'),estado=buscar('.estado-ia')
  const texto=inicio?el('i-idea'):buscar('textarea'),limite=buscar('select'),permiso=buscar('input')
  const enviar=buscar('.preguntar-ia'),preparar=buscar('.preparar-ia')
  permiso.checked=autorizado===proyecto
  function pintar(){
   historial.innerHTML=ia.historial.map((x,i)=>{
    const p=inicio&&x.propuesta
    return `<p class="pregunta-ia">${esc(x.pregunta)}</p><div class="respuesta-ia">${esc(x.respuesta)}${p?`<div class="propuesta-ia"><strong>${esc(presetsEstilo[p.presetEstilo].nombre)} · ${p.duracion} min · ${p.formato}</strong><p>${esc(p.idea)}</p><button class="secondary" type="button" data-propuesta="${i}">Usar propuesta</button></div>`:''}</div>`
   }).join('')||`<p>¿Por dónde empezamos? ${inicio?'Cuéntame tu idea en el chat o pulsa «Guíame paso a paso».':esc(ayuda[fase])}</p>`
   historial.scrollTop=historial.scrollHeight
   if(ia.limite)limite.value=ia.limite
   buscar('.tope-ia').hidden=!!ia.limite
   buscar('.uso-ia').textContent=ia.limite?`${ia.turno} de ${ia.limite} consultas utilizadas`:''
   enviar.disabled=!ia.disponible||!!ia.limite&&ia.turno>=ia.limite
   estado.textContent=ia.error||(ia.incierto?'Hay una consulta pendiente de verificar. Revisa el consumo antes de continuar.':
    enviar.disabled?'Consultas de IA no disponibles. Puedes seguir en modo local.':'')
  }
  historial.onclick=e=>{
   const b=e.target.closest('[data-propuesta]')
   if(!b||!inicio)return
   if(texto.value.trim()&&!confirm('¿Reemplazar el texto del chat y ajustar el estilo, la duración y el formato?'))return
   inicio.aplicar(ia.historial[+b.dataset.propuesta].propuesta)
   estado.textContent='Propuesta aplicada. Revisa el texto y pulsa «Continuar a la ficha».'
  }
  let ocupado=false
  async function preguntar(){
   if(ocupado)return
   if(enviar.disabled){
    estado.textContent='Consultas agotadas o desactivadas. Puedes continuar a la ficha sin otra consulta.'
    return
   }
   if(!permiso.checked){
    estado.textContent='Confirma el uso de IA externa antes de enviar.'
    permiso.focus()
    return
   }
   autorizado=proyecto
   const pregunta=texto.value.trim()||ayuda[fase]
   ocupado=true
   estado.textContent='El director está preparando una respuesta…'
   enviar.disabled=texto.readOnly=true
   if(preparar)preparar.disabled=selector.disabled=true
   try{
    const resultado=await d.api('director',{proyecto,version:r.version,revision:d.proyecto().revision,
     pregunta,ajustes:inicio?.ajustes(),confirmar:true,turno:ia.turno,limite:+limite.value})
    if(!panel.isConnected||d.proyecto().proyecto!==proyecto)return
    Object.assign(ia,resultado,{error:resultado.error})
    if(!ia.error&&texto.value.trim()===pregunta)texto.value=''
    pintar()
   }catch(e){
    estado.textContent=e.message+' No se reenviará automáticamente.'
    enviar.disabled=false
   }finally{
    ocupado=false
    texto.readOnly=false
    if(preparar)preparar.disabled=selector.disabled=false
   }
  }
  permiso.onchange=()=>{if(!permiso.checked)autorizado=null}
  enviar.onclick=preguntar
  if(inicio){
   const local=form.onsubmit
   const cambiar=()=>{
    panel.hidden=selector.value!=='modelo'
    if(!panel.hidden){
     historial.scrollTop=historial.scrollHeight
     el('clasica').disabled=true
     if(el('clasica').checked){el('clasica').checked=false;el('clasica').onchange()}
    }else el('clasica').disabled=false
   }
   selector.onchange=cambiar
   if(ia.turno&&ia.disponible&&!el('clasica').checked)selector.value='modelo'
   cambiar()
   form.onsubmit=e=>{
    if(panel.hidden)return local(e)
    e.preventDefault()
    preguntar()
   }
   preparar.onclick=()=>{
    if(!texto.value.trim()){
     estado.textContent='Elige una propuesta o escribe la historia que quieres llevar a la ficha.'
     texto.focus()
     return
    }
    inicio.continuar()
   }
  }else{
   texto.onkeydown=e=>{
    if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing){e.preventDefault();preguntar()}
   }
   panel.ontoggle=()=>{historial.scrollTop=historial.scrollHeight}
  }
  pintar()
 }
 return {conectar,olvidar(){autorizado=null}}
}
