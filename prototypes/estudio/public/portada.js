import {ilustracion} from './estilos-vista.js'
import {presetsEstilo,rangosDuracion,formatosGuia,vocesGuia} from './plantillas.js'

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

const claves={general:'cinematografico',biblica:'biblico',epico:'epico',animacion2d:'animacion2d',animacion3d:'animacion3d',documental:'documental'}
export function progreso(n){
 return `<ol class="ruta-guia" aria-label="Progreso">${['Estilo','Formato','Historia y ficha','Estructura y biblia','Guion y entrega'].map((t,i)=>`<li ${i===n?'aria-current="step"':''} class="${i<n?'listo':''}"><b>${i<n?'✓':i+1}</b><span>${t}</span></li>`).join('')}</ol>`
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
   </div>`:ilustracion(id,icon)}
   <div class="elegir"><h4>${nombre}</h4>
    <button type="button" data-usar="${id}" aria-label="Usar plantilla ${nombre}" aria-pressed="false">Elegir ${icon('der',15)}</button>
    <small>${p.descripcion}</small>
   </div>
  </article>`
 }
 return `<div class="portada">
  <div id="ruta">${progreso(0)}</div>
  <h2>¿Qué video vamos a crear?</h2>
  <form id="form-inicio" class="compositor" novalidate>
   <button type="button" id="etiqueta-plantilla" hidden></button>
   <button type="button" id="editar-guia" aria-controls="guia" hidden></button>
   <label class="visually-hidden" for="i-idea">Tu idea</label>
   <textarea id="i-idea" rows="3" maxlength="2800" placeholder="${pistas.general}"></textarea>
   <div class="barra">
    <select id="i-duracion" aria-label="Duración del video">${rangosDuracion.map(([a,n])=>`<option value="${n}" ${n===10?'selected':''}>${a}–${n} min</option>`).join('')}</select>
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
  <section id="guia" hidden aria-label="Ajustes del video">
   <div class="cab-guia"><h3 id="nombre-guia"></h3><button class="link" type="button" id="cambiar">Cambiar estilo</button></div>
   <div class="formatos">${formatosGuia.map((v,i)=>`<label><input type="radio" name="aspecto" value="${v}" ${i?'':'checked'}><span>${['Horizontal','Vertical','Cine','Cuadrado'][i]} · ${v}</span></label>`).join('')}</div>
   <div class="fuentes" role="group" aria-label="Origen de la historia">
    <button type="button" data-modo="idea" aria-pressed="true">Tengo una idea</button>
    <button type="button" data-modo="guion" aria-pressed="false">Tengo un guion</button>
    <button type="button" data-modo="sugerir" aria-expanded="false">Sugiéreme temas</button>
   </div>
   <input type="hidden" id="i-modo" value="idea">
   <div id="ideas" hidden></div>
   <div class="datos-guia">
    <label>Minutos exactos<input type="number" id="i-exacta" required min="1" max="60" value="8"></label>
    <label>Idioma<input id="i-idioma" list="idiomas-guia" maxlength="80" value="Español latinoamericano"><datalist id="idiomas-guia">${['Español latinoamericano','Español de España','Inglés','Portugués','Francés'].map(x=>`<option>${x}</option>`).join('')}</datalist></label>
    <label>Público<input id="i-publico" list="publicos" maxlength="100" value="Todo público"><datalist id="publicos"><option>Todo público</option><option>Mayores de 13</option><option>Mayores de 16</option><option>Adultos</option></datalist></label>
    <label>Voz<select id="i-voz">${Object.entries(vocesGuia).map(([id,v])=>`<option value="${id}">${v}</option>`).join('')}</select></label>
    <label>Alcance<select id="i-alcance"><option>Historia completa</option><option>Inicio de una serie</option></select></label>
    <label>Máximo por clip<select id="i-clip">${[5,10,15,20].map(v=>`<option value="${v}" ${v===10?'selected':''}>${v} segundos</option>`).join('')}</select></label>
   </div>
   <details><summary>Personalizar estilo y contenido</summary><div class="datos-guia">
    <label>Modelo para estimar<select id="i-opcionVideo"><option value="0">Automático · menor costo</option>${Array.from({length:opcionesVideo},(_,i)=>`<option value="${i+1}">Opción ${i+1}</option>`).join('')}</select></label>
    <label>Resolución prevista<select id="i-resolucion"><option value="720p">720p · Final</option><option value="360p">360p · Borrador</option></select></label>
    <label id="variante">Técnica<select id="i-estilo"><option value="anime">Anime</option><option value="acuarela">Acuarela</option><option value="novela">Novela gráfica</option></select></label>
    ${Object.entries(ajustes).map(([k,v])=>`<label>${v}<input id="i-${k}" maxlength="160"></label>`).join('')}</div>
   </details>
   <div class="cab-guia"><span id="estimado" aria-live="polite"></span><button type="button" id="continuar-chat" class="primary">Continuar en el chat ${icon('der',16)}</button></div>
  </section>
  <section class="galeria" aria-label="Plantillas de video">
   <h3>Elige un estilo <small>O empieza escribiendo arriba</small></h3>
   <div class="tarjetas">${Object.entries(claves).map(tarjeta).join('')}</div>
  </section>
  <label class="clasica"><input type="checkbox" id="clasica"> Usar entrevista clásica de dos rondas</label>
 </div>`
}

export function conectarPortada(raiz,{icon,el,esc},avanzar,borrador){
 const form=el('form-inicio'),idea=el('i-idea'),chip=el('etiqueta-plantilla')
 const pregunta=raiz.querySelector('.aclaracion')
 const rango=el('i-duracion'),exacta=el('i-exacta'),clasica=el('clasica'),guia=el('guia')
 const campo=k=>el('i-'+k)
 const editar=el('editar-guia')
 const formato=()=>guia.querySelector('[name=aspecto]:checked').value
 const actualizar=()=>{
  editar.textContent=`${exacta.value} min · ${formato()} · Editar ajustes`
  const n=+exacta.value
  el('estimado').textContent=exacta.validity.valid?`${n} min · ${Math.ceil(n*60/+campo('clip').value)} clips estimados`:'Elige entre 1 y 60 minutos'
 }
 rango.onchange=()=>{exacta.value=rangosDuracion.find(x=>x[1]===+rango.value)?.[2]??55;actualizar()}
 exacta.oninput=()=>{
  const tope=rangosDuracion.find(x=>x[1]>=+exacta.value)?.[1]
  if(tope)rango.querySelector('[value="60"]')?.remove()
  if(!tope&&!rango.querySelector('[value="60"]'))rango.add(new Option('50–60 min','60'))
  rango.value=String(tope||60)
  actualizar()
 }
 campo('clip').onchange=actualizar
 if(borrador){
  clasica.checked=!borrador.presetEstilo
  idea.value=borrador.idea
  exacta.value=borrador.duracion;exacta.oninput()
  el('i-agente').value=borrador.agente
 }
 let activa=null
 const pausar=()=>{
  raiz.querySelectorAll('video').forEach(v=>v.pause())
  raiz.querySelectorAll('.ilustrada.reproduciendo button').forEach(b=>b.click())
 }
 function elegir(id){
  const p=presetsEstilo[claves[id]]
  activa=id
  editar.hidden=true
  raiz.querySelector(".clasica").hidden=false
  guia.hidden=!id||clasica.checked
  raiz.querySelector('.galeria').hidden=!guia.hidden
  el('ruta').innerHTML=progreso(guia.hidden?0:1)
  if(p){
   el('nombre-guia').textContent=p.nombre
   for(const k of ['tono','paleta','camara','perfil'])campo(k).value=p[k]
   campo('musica').value=p.musicaDefecto
   campo('voz').value=p.vozDefecto
   campo('clip').disabled=campo('voz').disabled=id==='biblica'
   if(id==='biblica')campo('clip').value=10
   el('variante').hidden=id!=='animacion2d'
   el('ideas').innerHTML=p.conceptosSugeridos.map(x=>`<button type="button">${esc(x)}</button>`).join('')
   el('ideas').onclick=e=>{if(e.target.matches('button')){idea.value=e.target.textContent;modo('idea');idea.focus()}}
   modo(campo('modo').value)
   actualizar()
  }
  pregunta.hidden=true
  chip.hidden=!id
  chip.innerHTML=id?esc(p.nombre)+icon('cerrar',16):''
  chip.setAttribute('aria-label',id?'Quitar plantilla '+p.nombre:'')
  if(!id)idea.placeholder=pistas.general
  for(const b of raiz.querySelectorAll('[data-usar]')){
   const elegida=b.dataset.usar===id
   b.setAttribute('aria-pressed',String(elegida))
   b.innerHTML=elegida?'Seleccionada '+icon('check',15):'Elegir '+icon('der',15)
  }
  pausar()
  idea.focus()
 }
 function modo(id){
  const pedir=id==='sugerir'
  el('ideas').hidden=pedir?!el('ideas').hidden:true
  if(!pedir)campo('modo').value=id
  for(const b of guia.querySelectorAll('[data-modo]')){
   if(b.dataset.modo==='sugerir')b.setAttribute('aria-expanded',String(!el('ideas').hidden))
   else b.setAttribute('aria-pressed',String(b.dataset.modo===campo('modo').value))
  }
  idea.placeholder=campo('modo').value==='guion'?'Pega tu narración aquí. Se repartirá entre los clips.':pistas[activa]||pistas.general
 }
 for(const b of guia.querySelectorAll('[data-modo]'))b.onclick=()=>{modo(b.dataset.modo);if(b.dataset.modo!=='sugerir')idea.focus()}
 chip.onclick=el('cambiar').onclick=()=>elegir(null)
 clasica.onchange=()=>{if(!rangosDuracion.some(x=>x[1]===+rango.value))rango.value='50';elegir(activa)}
 function plegar(cerrada){
  guia.hidden=cerrada
  editar.hidden=!cerrada
  raiz.querySelector('.clasica').hidden=cerrada
  el('ruta').innerHTML=progreso(cerrada?2:1)
  actualizar()
 }
 el('continuar-chat').onclick=()=>{
  if(!exacta.reportValidity())return
  plegar(true)
  idea.focus({preventScroll:true})
  form.scrollIntoView({block:'center'})
 }
 editar.onclick=()=>{
  plegar(false)
  exacta.focus({preventScroll:true})
  guia.scrollIntoView({block:'start'})
 }
 if(borrador?.presetEstilo){
  elegir(Object.keys(claves).find(k=>claves[k]===borrador.presetEstilo))
  for(const k of [...Object.keys(ajustes),'idioma','publico','resolucion','alcance','modo','voz','clip','estilo'])if(borrador[k])campo(k).value=borrador[k]
  campo('opcionVideo').value=borrador.opcionVideo||0
  modo(borrador.modo)
  for(const x of guia.querySelectorAll('[name=aspecto]'))x.checked=x.value===borrador.formato
  actualizar()
 }
 idea.oninput=()=>{pregunta.hidden=true}
 function enviar(id,b){
  pausar()
  if(!id){
   pregunta.hidden=false
   pregunta.querySelector('button').focus()
   return
  }
  if(!clasica.checked){
   if(!activa){elegir(id);if(idea.value.trim())return}
   if(!idea.value.trim()){
    if(guia.hidden)plegar(false)
    if(el('ideas').hidden)modo('sugerir')
    el('ideas').querySelector('button').focus()
    return
   }
   if(!exacta.reportValidity())return
   const datos=Object.fromEntries([...Object.keys(ajustes),'idioma','publico','resolucion','alcance','modo','voz','estilo'].map(k=>[k,campo(k).value]))
   return avanzar({...datos,opcionVideo:+campo('opcionVideo').value,tipo:'iniciar',presetEstilo:claves[id],duracion:+exacta.value,clip:+campo('clip').value,
    formato:formato(),agente:campo('agente').value==='modelo'?'simulado':campo('agente').value,idea:idea.value},b)
  }
  avanzar({tipo:'iniciar',plantilla:presetsEstilo[claves[id]].plantillaBase,duracion:+el('i-duracion').value,agente:el('i-agente').value,idea:idea.value},b)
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
 return {
  continuar:()=>enviar(activa||detectarPlantilla(idea.value),form.querySelector('.enviar')),
  ajustes:()=>({estilo:claves[activa],formato:formato(),duracion:+exacta.value,
   ...Object.fromEntries(['idioma','publico','voz','tono','modo','esencial','evitar'].map(k=>[k,campo(k).value]))}),
  aplicar(p){
   const id=Object.keys(claves).find(k=>claves[k]===p.presetEstilo)
   clasica.checked=false
   if(id!==activa)elegir(id)
   exacta.value=p.duracion
   exacta.oninput()
   for(const x of guia.querySelectorAll('[name=aspecto]'))x.checked=x.value===p.formato
   idea.value=p.idea
   modo('idea')
   plegar(true)
   idea.focus()
  }
 }
}
