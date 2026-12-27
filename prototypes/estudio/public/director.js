import {presetsEstilo} from './plantillas.js'

const ayuda={
 inicio:'Ayúdame a elegir un estilo y una historia. Hazme una pregunta para empezar.',
 entrevista:'¿Cómo respondo esta ronda?',concepto:'¿Qué concepto elegirías y por qué?',
 ficha:'¿Qué conviene ajustar antes de confirmar este plan?',
 estructura:'¿Cómo puedo mejorar el ritmo y el gancho de esta estructura?',
 biblia:'Propón una referencia visual para un personaje o lugar recurrente.',
 guion:'Ayúdame a resolver el primer pendiente del guion.',
 entrega:'¿Qué debo revisar antes de producir el video?'
}

export function crearDirector(raiz,d){
 let autorizado=null,refrescar
 function conectar(r,inicio){
  const ia=r.director
  if(!ia?.disponible&&!ia?.turno)return
  const {el,esc}=d,proyecto=d.proyecto().proyecto,fase=r.estado.fase
  const form=el('form-inicio'),selector=el('i-agente')
  const panel=document.createElement(inicio?'section':'details')
  panel.className='director-ia'
  if(inicio)raiz.querySelector('.hilo-inicio').append(panel)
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
    <button type="button" class="secondary preguntar-ia">${inicio?'Pedir consejo':'Consultar'}</button>

   </div>
   <label class="permiso-ia"><input type="checkbox"> Autorizo enviar mi mensaje, ajustes, borrador, resumen del proyecto y chat reciente a una IA externa. Cada consulta puede generar un cargo real. El límite queda fijo desde el primer envío.</label>`
  const buscar=s=>panel.querySelector(s),historial=buscar('.turnos-ia'),estado=buscar('.estado-ia')
  const texto=inicio?el('i-idea'):buscar('textarea'),limite=buscar('select'),permiso=buscar('input')
  const enviar=buscar('.preguntar-ia')
  permiso.checked=autorizado===proyecto
  function pintar(){
   historial.innerHTML=ia.historial.map((x,i)=>{
    if(x.fase==='edicion'||x.fase==='redaccion')return ''
    const p=inicio&&x.propuesta
    const guion=inicio&&x.guion?`<pre>${esc(x.guion)}</pre><button type="button" class="secondary" data-borrador="${i}">Usar borrador de guion</button>`:''
    return `<p class="pregunta-ia">${esc(x.pregunta)}</p><div class="respuesta-ia">${esc(x.respuesta)}${guion}${p?`<div class="propuesta-ia"><strong>${esc(presetsEstilo[p.presetEstilo].nombre)} · ${p.duracion} min · ${p.formato}</strong><p>${esc(p.idea)}</p><button class="secondary" type="button" data-propuesta="${i}">Usar propuesta</button></div>`:''}</div>`
   }).join('')||`<p>¿Por dónde empezamos? ${inicio?'Pulsa «Pedir consejo» para recibir una recomendación sobre este paso.':esc(ayuda[fase])}</p>`
   historial.scrollTop=historial.scrollHeight
   if(inicio){const hilo=panel.parentElement;if(!panel.classList.contains("en-guion"))hilo.scrollTop=hilo.scrollHeight;inicio.actualizar()}
   if(ia.limite)limite.value=ia.limite
   buscar('.tope-ia').hidden=!!ia.limite
   buscar('.uso-ia').textContent=ia.limite?`${ia.turno} de ${ia.limite} consultas utilizadas`:''
   enviar.disabled=!ia.disponible||!!ia.limite&&ia.turno>=ia.limite
   estado.textContent=ia.error||(ia.incierto?'Hay una consulta pendiente de verificar. Revisa el consumo antes de continuar.':
    enviar.disabled?'Consultas de IA no disponibles. Puedes seguir en modo local.':'')
  }
  historial.onclick=e=>{
   const aplicar=e.target.closest('[data-borrador]')
   if(aplicar&&inicio){
    if(inicio.pendiente()!=='Guion'){estado.textContent='Completa los pasos previos para usar este guion.';return}
    if(!texto.value.trim()||confirm('¿Reemplazar el texto del chat con este borrador?'))inicio.usarGuion(ia.historial[+aplicar.dataset.borrador].guion)
    return
   }
   const b=e.target.closest('[data-propuesta]')
   if(!b||!inicio)return
   if(inicio.pendiente()!=='Estilo'){estado.textContent='Para cambiar la propuesta, vuelve a la selección de estilo.';return}
   if(texto.value.trim()&&!confirm('¿Reemplazar el texto del chat y ajustar el estilo, la duración y el formato?'))return
   inicio.aplicar(ia.historial[+b.dataset.propuesta].propuesta)
   estado.textContent='Estilo aplicado. Confirma la duración para continuar.'
  }
  let ocupado=false
  async function preguntar(escritura,mensaje,necesarias){
   if(ocupado)return
   if(escritura){
    const disponibles=+limite.value-ia.turno
    if(ia.incierto||disponibles<necesarias){
     estado.textContent=ia.incierto?'Hay una consulta pendiente de verificar.':
      `Para terminar necesitas al menos ${necesarias} consultas y quedan ${disponibles}. ${ia.limite?'Puedes completar el texto manualmente en «Tengo un guion».':'Elige un límite mayor antes de enviar.'}`
     estado.scrollIntoView({block:'nearest'})
     return
    }
   }
   if(enviar.disabled){
    estado.textContent='Consultas agotadas o desactivadas. Puedes continuar al plan sin otra consulta.'
    return
   }
   if(!permiso.checked){
    estado.textContent='Confirma el uso de IA externa antes de enviar.'
    permiso.focus()
    permiso.scrollIntoView({block:'nearest'})
    return
   }
   autorizado=proyecto
   const pregunta=mensaje||texto.value.trim()||(inicio?`Ayúdame a decidir. Mi paso actual es ${inicio.pendiente()}.`:ayuda[fase])
   ocupado=true
   estado.textContent='El director está preparando una respuesta…'
   enviar.disabled=texto.readOnly=true
   if(inicio)selector.disabled=true
   try{
    const resultado=await d.api('director',{proyecto,version:r.version,revision:d.proyecto().revision,
     pregunta,escritura,ajustes:inicio?.ajustes(),confirmar:true,turno:ia.turno,limite:+limite.value})
    if(!panel.isConnected||d.proyecto().proyecto!==proyecto)return
    Object.assign(ia,resultado,{error:resultado.error})
    if(!ia.error&&texto.value.trim()===pregunta&&(!inicio||inicio.pendiente()!=='Guion'))texto.value=''
    pintar()
    if(escritura&&ia.error)estado.scrollIntoView({block:'nearest'})
    if(escritura&&!ia.error)return ia.historial.at(-1)
   }catch(e){
    estado.textContent=e.message+' No se reenviará automáticamente.'
    estado.scrollIntoView({block:'nearest'})
    enviar.disabled=false
   }finally{
    ocupado=false
    texto.readOnly=false
    if(inicio)selector.disabled=false
   }
  }
  refrescar=pintar
  permiso.onchange=()=>{if(!permiso.checked)autorizado=null}
  enviar.onclick=()=>preguntar()
  if(inicio){
   inicio.taller.conectar(preguntar)
   const local=form.onsubmit
   const cambiar=()=>{
    inicio.actualizar()
    if(!panel.hidden){
     historial.scrollTop=historial.scrollHeight
    }
   }
   form.addEventListener('cambio-guia',actualizarAccion)
   function actualizarAccion(){
    const taller=inicio.pendiente()==='Guion'&&inicio.ajustes().modo==='idea'
    panel.classList.toggle('en-guion',taller)
    panel.hidden=selector.value!=='modelo'||(inicio.pendiente()==='Guion'&&!taller)
    enviar.hidden=taller
    historial.hidden=taller
   }
   actualizarAccion()
   selector.onchange=cambiar
   if(ia.historial.some(x=>x.fase!=='edicion')&&ia.disponible)selector.value='modelo'
   cambiar()
   form.onsubmit=e=>{
    if(panel.hidden)return local(e)
    e.preventDefault()
    if(!inicio.responder())preguntar()
   }
  }else{
   texto.onkeydown=e=>{
    if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing){e.preventDefault();preguntar()}
   }
   panel.ontoggle=()=>{historial.scrollTop=historial.scrollHeight}
  }
  pintar()
 }
 return {conectar,actualizar(){refrescar?.()},olvidar(){autorizado=null;refrescar=null}}
}
