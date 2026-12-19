import {icon} from './iconos.js'
import {fondos,descripciones,escenografia,aspecto,separar,estimar} from './modelo.js'
import {cotizarPlan} from './tarifas.js'
import {iniciarAgente} from './agente.js'
import {codigo} from './produccion.js'

const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)]
const el=id=>document.getElementById(id)
const esc=s=>String(s??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const pad=n=>String(n).padStart(2,'0')
const reloj=s=>pad(Math.floor(s/60))+':'+pad(Math.floor(s%60))
const boton=(accion,label,cls='secondary',ico='',id='')=>`<button class="${cls}" data-do="${accion}" data-id="${esc(id)}">${ico?icon(ico,17):''}${esc(label)}</button>`
const opcion=(val,label,actual)=>`<option value="${esc(val)}" ${val===actual?'selected':''}>${esc(label)}</option>`
const campo=(id,label,value='',max=54)=>`<label>${esc(label)}<input id="${id}" maxlength="${max}" value="${esc(value)}"></label>`
const modal=el('modal'),movie=el('movie'),voice=new Audio(),sample=new Audio()
const escena=()=>proyecto.escenas[indice], meta=()=>proyecto.contexto
const plano=s=>meta().planos[s.id]
const version=()=>({proyecto:proyecto.proyecto,revision:proyecto.revision})
const listo=()=>inicio.salidas.find(r=>r.estado==='listo' && r.proyecto===proyecto.proyecto && r.revision===proyecto.revision)
const actual=()=>inicio.salidas.find(r=>['montaje','espera'].includes(r.estado))
let inicio,proyecto,indice=0,tiempo=0,duraciones=[],cambios=0,guardado=0,temporizador,aviso,espera
let vista='',activo=false,mudo=false,turno=0,seleccion,cotizacion,reproducido='',audioEnCurso=0
const laminas=new Map()
const total=()=>duraciones.reduce((x,y)=>x+y,0)
const inicioDe=i=>duraciones.slice(0,i).reduce((x,y)=>x+y,0)
const renderDisponible=()=>guardado===cambios&&listo()
for(const i of $$('[data-i]'))i.innerHTML=icon(i.dataset.i,i.closest('nav')?23:i.closest('.ratio')?15:i.closest('.campo,.miga')?17:19)

async function api(op,body={}){
 const res=await fetch('/api/'+op,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)})
 if(res.ok && op==='escuchar')return URL.createObjectURL(await res.blob())
 const data=await res.json()
 if(!res.ok)throw Error(data.error||'No se pudo ejecutar la operación')
 return data
}
function notificar(msg){
 clearTimeout(aviso)
 el('notice').hidden=false;el('notice').textContent=msg
 aviso=setTimeout(()=>el('notice').hidden=true,4200)
}
function error(e){
 const mensaje=e instanceof TypeError?'No se pudo conectar con el estudio. Vuelve a intentarlo.':e.message
 if(modal.open){el('error').hidden=false;el('error').textContent=mensaje}
 else notificar(mensaje)
}
async function ejecutar(fn){
 try{await fn()}catch(e){error(e)}
}
function abrir(tipo,titulo,html,ancho=false){
 parar()
 vista=tipo
 modal.className=ancho?'wide':''
 modal.innerHTML=`<div class="top"><h2 id="modal-title">${esc(titulo)}</h2><button class="close" data-do="cerrar" aria-label="Cerrar">${icon('cerrar')}</button></div>
 <div class="body">${html}<div class="error" id="error" role="alert" hidden></div></div>`
 if(!modal.open)modal.showModal()
 else modal.querySelector('.close').focus()
 modal.scrollTop=0
}
function cerrar(){modal.close();vista=''}
modal.addEventListener('close',()=>{if(!modal.open){vista='';modal.replaceChildren()}})
modal.addEventListener('click',e=>{
 if(e.target===modal){const r=modal.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)cerrar()}
})
function dibujar(c,v){
 const key=JSON.stringify(v)
 if(!laminas.has(key)){
  const source=document.createElement('canvas')
  source.width=1600;source.height=900
  window.ilustrar(source,v)
  if(laminas.size>=20)laminas.delete(laminas.keys().next().value)
  laminas.set(key,source)
 }
 c.getContext('2d').drawImage(laminas.get(key),0,0,c.width,c.height)
}
function dibujarActual(){
 const s=escena()
 dibujar(el('lienzo'),aspecto(s,meta()))
 el('lienzo').setAttribute('aria-label',s.descripcion)
}
function estadoGuardado(texto){
 el('saved').innerHTML=icon('nube',18)+esc(texto)
 el('sin-guardar').hidden=texto!=='Reintentar'
}
function modificar(){
 parar()
 cambios++
 movie.hidden=true
 estadoGuardado('Guardando…')
 clearTimeout(temporizador)
 temporizador=setTimeout(()=>ejecutar(guardar),800)
}
async function guardar(){
 clearTimeout(temporizador)
 if(espera)await espera
 if(cambios===guardado)return
 const actual=cambios
 espera=api('guardar',proyecto).then(p=>{
  proyecto.revision=p.revision
  guardado=actual
  if(guardado===cambios){
   estadoGuardado('Guardado')
   sincronizar()
   dibujarActual()
   const thumb=$$('.thumb canvas')[indice]
   if(thumb)dibujar(thumb,aspecto(escena(),meta()))
  }
 }).catch(e=>{estadoGuardado('Reintentar');throw e}).finally(()=>espera=null)
 await espera
 if(guardado!==cambios)await guardar()
}
function sincronizar(){
 const r=renderDisponible()
 duraciones=r?.tiempos??proyecto.escenas.map(s=>estimar(s,meta().ritmo))
 el('duration').textContent=(r?'':'≈ ')+reloj(total())
 el('duration').title=r?'Duración del MP4':'Duración estimada del borrador'
 if(!r){movie.hidden=true;reproducido=''}
 if(r && reproducido!==r.trabajo){
  reproducido=r.trabajo
  movie.src='/medios/'+r.trabajo+'.mp4'
 }
 el('seek').max=total()
 actualizarTiempo(Math.min(tiempo,total()))
 $$('.timecode').forEach((x,i)=>x.textContent=reloj(Math.round(duraciones[i])))
}
// Las miniaturas se dibujan al aparecer en pantalla: un proyecto largo puede tener cientos de clips.
const miniaturas=new IntersectionObserver(entradas=>{
 for(const e of entradas)if(e.isIntersecting){
  miniaturas.unobserve(e.target)
  const s=proyecto.escenas[+e.target.dataset.i]
  if(s)dibujar(e.target,aspecto(s,meta()))
 }
},{root:el('strip'),rootMargin:'0px 400px'})
const grupo=s=>meta().grupos?.find(g=>g.id===plano(s).grupo)
const agrupado=()=>!!meta().grupos?.length
function tablero(){
 const cards=proyecto.escenas
 el('count').textContent=agrupado()?`${meta().grupos.length} escenas · ${cards.length} clips`:cards.length
 el('add-label').textContent=agrupado()?'Añadir clip':'Añadir escena'
 let anterior
 el('strip').innerHTML=cards.map((s,i)=>{
  const g=grupo(s),cabeza=g&&g!==anterior?`<span class="grupo" role="presentation"><b>${codigo(g.id)}</b>${esc(g.titulo)}</span>`:''
  anterior=g
  return `${cabeza}<button class="card" data-do="elegir" data-id="${i}" aria-pressed="${i===indice}">
  <span class="thumb"><canvas width="480" height="270" data-i="${i}"></canvas><span class="timecode">${reloj(Math.round(duraciones[i]))}</span></span>
  <span class="text"><span class="num">${g?codigo(s.id):pad(i+1)}</span><span class="cut">${esc(plano(s).nombre)}</span></span></button>`
 }).join('')
 miniaturas.disconnect()
 $$('.thumb canvas').forEach(c=>miniaturas.observe(c))
}
function panel(){
 const g=grupo(escena())
 el('scene-title').textContent=g?'Clip '+codigo(escena().id):'Escena '+pad(indice+1)
 el('scene-title').title=g?codigo(g.id)+' · '+g.titulo:''
 el('story').value=escena().frases.join(' ')
 el('description').value=escena().descripcion
 el('actor').innerHTML=opcion('','Sin personaje',plano(escena()).personaje)+meta().personajes.map(p=>opcion(p.id,p.nombre,plano(escena()).personaje)).join('')+opcion('nuevo','+ Crear personaje')
 $$('.card').forEach((b,i)=>b.setAttribute('aria-pressed',String(indice===i)))
 const strip=el('strip'),b=$$('.card')[indice]
 if(b){
  const diff=b.getBoundingClientRect().x-strip.getBoundingClientRect().x
  if(diff<0||diff+b.offsetWidth>strip.clientWidth)strip.scrollLeft+=diff-6
 }
 dibujarActual()
}
function elegir(i){
 parar()
 indice=Math.max(0,Math.min(i,proyecto.escenas.length-1))
 movie.hidden=true
 actualizarTiempo(inicioDe(indice))
 panel()
}
function montar(p,i=0){
 parar()
 if(proyecto?.proyecto!==p.proyecto)agenteVista.olvidar()
 proyecto=p;indice=i;tiempo=0;guardado=cambios=0
 document.title=proyecto.titulo+' · ABVideos'
 $('#title span').textContent=proyecto.titulo
 estadoGuardado('Guardado')
 sincronizar();tablero();elegir(i)
 localStorage.setItem('abvideos.proyecto',p.proyecto)
 if(!el('agente').hidden)ejecutar(agenteVista.mostrar)
}
// El agente y el editor manual trabajan sobre el mismo proyecto. Solo cambia la vista.
async function seccion(nombre){
 const agente=nombre==='agente'
 if(!agente)el('agente').querySelectorAll('video').forEach(v=>v.pause())
 if(agente)parar()
 el('agente').hidden=!agente
 $('.editor').hidden=agente
 el('board').hidden=agente
 for(const b of $$('nav [data-do=agente],nav [data-do=escenas]')){
  if(b.dataset.do===nombre)b.setAttribute('aria-current','page')
  else b.removeAttribute('aria-current')
 }
 if(agente)await agenteVista.mostrar()
}
async function cambio(i=indice){
 modificar()
 await guardar()
 tablero();elegir(i)
}
el('story').oninput=e=>{escena().frases=separar(e.target.value);modificar()}
el('description').oninput=e=>{escena().descripcion=e.target.value;modificar()}
el('actor').onchange=e=>ejecutar(async()=>{
 if(e.target.value==='nuevo'){e.target.value=plano(escena()).personaje;return ficha('')}
 plano(escena()).personaje=e.target.value
 if(e.target.value && !['dunas','alba','noche','camino'].includes(plano(escena()).fondo))plano(escena()).fondo='camino'
 await cambio()
})

function controles(play){
 activo=play
 el('play').innerHTML=icon(play?'pausa':'play',21)
 for(const b of $$('[data-do=play]'))b.setAttribute('aria-label',play?'Pausar':'Reproducir')
}
function parar(){
 turno++;audioEnCurso++
 el('lienzo').classList.remove('animado')
 for(const a of [voice,movie,sample])a.pause()
 el('listen').innerHTML=icon('play',14)+'Escuchar'
 el('caption').hidden=true
 controles(false)
}
function actualizarTiempo(t){
 tiempo=t
 el('current').textContent=reloj(t)
 el('seek').value=t;el('seek').style.setProperty('--pct',100*t/(total()||1)+'%')
 el('seek').setAttribute('aria-valuetext',reloj(t)+' de '+reloj(total()))
}
function posicion(t){
 let i=0
 while(i+1<duraciones.length && inicioDe(i+1)<=t)i++
 if(i!==indice){indice=i;panel()}
 actualizarTiempo(t)
}
async function cargarVoz(elemento){
 const media=await api('escuchar',{...version(),escena:escena().id})
 if(elemento.src)URL.revokeObjectURL(elemento.src)
 elemento.src=media
}
async function escuchar(){
 if(!sample.paused){parar();return}
 parar()
 const key=++audioEnCurso
 el('listen').textContent='Preparando…'
 try{
  await cargarVoz(sample)
  if(audioEnCurso!==key)return
  await sample.play()
  el('listen').innerHTML=icon('pausa',14)+'Detener'
 }catch(e){parar();throw e}
}
sample.onended=parar
async function play(){
 if(activo){parar();return}
 parar()
 if(tiempo>=total()-.01)elegir(0)
 const token=++turno
 controles(true)
 try{
  if(renderDisponible()){
   movie.hidden=false
   movie.currentTime=tiempo
   await movie.play()
  }else{
   const comienza=inicioDe(indice)
   await cargarVoz(voice)
   if(turno!==token)return
   await voice.play()
   el('lienzo').style.setProperty('--duracion',voice.duration+'s')
   el('lienzo').classList.add('animado')
   voice.currentTime=Math.min(voice.duration,(tiempo-comienza)/duraciones[indice]*voice.duration)
   voice.ontimeupdate=()=>{
    if(!activo||turno!==token||!voice.duration)return
    const f=voice.currentTime/voice.duration
    actualizarTiempo(comienza+f*duraciones[indice])
    const frases=escena().frases
    el('caption').textContent=frases[Math.min(frases.length-1,Math.floor(frases.length*f))]
    el('caption').hidden=!meta().subtitulos
   }
   voice.onended=()=>{
    if(turno!==token)return
    if(indice+1<duraciones.length){elegir(indice+1);ejecutar(play)}
    else{actualizarTiempo(total());parar()}
   }
  }
 }catch(e){if(token===turno){parar();throw Error('No se pudo reproducir. Revisa la voz y el formato de video.')}}
}
movie.ontimeupdate=()=>{if(!movie.hidden&&activo)posicion(movie.currentTime)}
movie.onended=()=>{parar();actualizarTiempo(total())}
el('seek').oninput=e=>{
 parar()
 posicion(Number(e.target.value))
 if(renderDisponible()){movie.hidden=false;movie.currentTime=tiempo}
}

async function proyectos(){
 inicio=await api('inicio')
 const lista=activos().toReversed()
 abrir('proyectos','Mis proyectos',`<div class="row"><p>${lista.length} proyectos en este equipo</p>${boton('nuevo','Nuevo proyecto','primary','mas')}</div>`+
 lista.map(p=>`<button data-do="abrir" data-id="${p.proyecto}" class="item ${p.proyecto===proyecto.proyecto?'current':''}">
   <canvas class="mini" width="320" height="180"></canvas><span class="cut"><strong>${esc(p.titulo)}</strong><small>${p.cantidad} ${p.cantidad===1?'escena':'escenas'} · Versión ${p.revision}</small></span>${icon('der')}</button>`).join('')+boton('cuenta','Mi cuenta: proyectos archivados, videos y preferencias','link'))
 $$('.mini').forEach((c,i)=>{const p=lista[i];dibujar(c,aspecto(p.portada,p.contexto))})
}
const pistas={
 agente:'El agente te entrevista, propone ideas y organiza escenas, clips y tomas en este proyecto. Puedes seguir a mano cuando quieras.',
 guion:'Separa las escenas con una línea en blanco. Hasta 2800 caracteres.',
 idea:'La plantilla local crea tres escenas editables a partir de una idea breve. No utiliza IA.'
}
function nuevo(){
 abrir('nuevo','Nuevo proyecto',`${campo('titulo','Nombre del proyecto','','90')}
 <label>¿Cómo quieres empezar?<select id="tipo"><option value="agente">Con el agente director</option><option value="guion">Usar mi guion</option><option value="idea">Partir de una idea</option></select></label>
 <label id="campo-guion" hidden><span id="etiqueta">Guion</span><textarea id="guion" rows="6" maxlength="2800" placeholder="Escribe o pega tu historia en español"></textarea></label>
 <p id="pista">${pistas.agente}</p>
 <div class="acciones">${boton('proyectos','Volver')}<span id="con-ia" hidden>${boton('crearIA','Crear y revisar plan de IA')}</span>${boton('crear','Crear proyecto','primary','mas')}</div>`)
 el('tipo').onchange=()=>{
  const tipo=el('tipo').value
  el('etiqueta').textContent=tipo==='idea'?'Idea':'Guion'
  el('campo-guion').hidden=el('con-ia').hidden=tipo==='agente'
  el('pista').textContent=pistas[tipo]
 }
 el('titulo').focus()
}
function guion(){
 let anterior
 abrir('guion','Editor de guion',`<p>Escribe la narración y el título de cada ${agrupado()?'clip. Los clips se agrupan por escena':'escena'}. Puedes cambiar su orden desde las opciones.</p>`+
  proyecto.escenas.map((s,i)=>{
   const g=grupo(s),cabeza=g&&g!==anterior?`<h3>${codigo(g.id)} · ${esc(g.titulo)}</h3>`:''
   anterior=g
   return `${cabeza}<section class="script">${campo('n'+i,g?'Clip '+codigo(s.id):'Escena '+pad(i+1),plano(s).nombre)}
  <textarea rows="3" id="s${i}" aria-label="Narración ${g?codigo(s.id):i+1}">${esc(s.frases.join('\n'))}</textarea></section>`
  }).join('')+
  '<div class="acciones">'+boton('aplicarGuion','Guardar guion','primary','check')+'</div>',true)
}
function personajes(){
 abrir('personajes','Biblioteca de personajes',`<p>Asigna un personaje por escena. La ilustración local usa el color de su capa y conserva su ficha en el proyecto.</p>
 ${meta().personajes.map(p=>`<div class="item"><span class="swatch" style="background:${p.color}"></span>
 <div class="cut"><strong>${esc(p.nombre)}</strong><small>${esc(p.descripcion)}</small></div>
 ${boton('ficha','Editar','link','editar',p.id)}${boton('asignar',plano(escena()).personaje===p.id?'Asignado':'Usar aquí','tint','',p.id)}</div>`).join('')}
 <div class="acciones">${boton('ficha','Crear personaje','primary','mas')}</div>`)
}
function ficha(id){
 const p=meta().personajes.find(p=>p.id===id)
 abrir('ficha',p?'Editar personaje':'Crear personaje',`
  ${campo('persona','Nombre',p?.nombre,42)}
  <label>Descripción fija<textarea id="bio" rows="4" maxlength="900" placeholder="Rasgos físicos. Para los prompts, escríbela en inglés">${esc(p?.descripcion)}</textarea></label>
  <label>Vestuario<input id="vestuario" maxlength="500" value="${esc(p?.vestuario)}" placeholder="A faded red wool cape over a linen dress"></label>
  <label>Voz<input id="voz-persona" maxlength="300" value="${esc(p?.voz)}" placeholder="A clear, curious girl voice, soft Andean accent"></label>
  <label>Color de la capa<input type="color" id="color" value="${p?.color||'#c72d22'}"></label>
  <p>Las vistas con personaje son Las dunas, El camino, El amanecer y Medianoche. En otras escenas, al asignarlo se aplicará El camino.</p>
  <div class="acciones">${boton('personajes','Volver')}${boton('guardarPersona',p?'Guardar cambios':'Crear y asignar','primary','check',id)}</div>`)
}
function asignar(id){
 const a=plano(escena())
 a.personaje=id
 if(!['dunas','camino','alba','noche'].includes(a.fondo))a.fondo='camino'
}
function audioPanel(){
 abrir('audio','Audio y subtítulos',`
 <div class="item">${icon('micro')}<div><strong>Narración en español</strong><small>Voz local de Windows · Helena (España)</small></div></div>
 <label>Ritmo de lectura<select id="ritmo">${['Pausado','Normal','Ágil','Rápido'].map((k,i)=>opcion(i-2,k,meta().ritmo)).join('')}</select></label>
 <label><input type="checkbox" id="musica" ${meta().musica?'checked':''}>Incluir música original en el MP4</label>
 <label><input type="checkbox" id="subtitulos" ${meta().subtitulos?'checked':''}>Mostrar subtítulos en el video</label>
 <p>La vista previa del borrador reproduce solo la voz. La mezcla final se aplica al exportar.</p>
 <div class="acciones">${boton('guardarAudio','Guardar ajustes','primary','check')}</div>`)
}
function regenerar(){
 seleccion={...plano(escena())}
 abrir('regenerar','Ilustración de la escena',`<p>Elige una composición local. La descripción es una guía de edición. Las palabras noche, fuego y cálido también modifican el color.</p>
 <div class="art-grid">${Object.entries(fondos).map(([k,label])=>`<button class="art" data-do="fondo" data-id="${k}"><canvas width="400" height="225"></canvas>${label}</button>`).join('')}</div>
 <div class="row">${boton('variar','Otra variación','secondary','girar')}${boton('aplicarImagen','Aplicar imagen','primary','check')}</div>`,true)
 variantes()
}
function variantes(){
 for(const b of $$('.art')){
  const f=b.dataset.id
  b.setAttribute('aria-pressed',String(f===seleccion.fondo))
  dibujar(b.querySelector('canvas'),{...aspecto(escena(),meta()),fondo:f,semilla:seleccion.semilla})
 }
}
function opciones(){
 abrir('opciones','Escena '+pad(indice+1),`${campo('nombre','Título de escena',plano(escena()).nombre)}
 <div class="row">${boton('mover','Mover antes','secondary','izq','-1')}${boton('mover','Mover después','secondary','der','1')}</div>
 <div class="row">${boton('duplicar','Duplicar','secondary','copiar')}${boton('quitar','Quitar del guion','secondary danger','borrar')}</div>
 <div class="acciones">${boton('renombrar','Guardar título','primary','check')}</div>`)
 $$('[data-do=mover]')[0].disabled=indice===0
 $$('[data-do=mover]')[1].disabled=indice===proyecto.escenas.length-1
 $('[data-do=quitar]').disabled=proyecto.escenas.length===1
}
function agregar(){
 abrir('agregar','Añadir escena',`${campo('nombre','Título','Escena '+pad(proyecto.escenas.length+1))}
 <label>Narración<textarea id="frases" rows="4" maxlength="1100"></textarea></label>
 <label>Ilustración<select id="fondo">${Object.entries(fondos).map(([k,v])=>opcion(k,v,'dunas')).join('')}</select></label>
 <div class="acciones">${boton('insertar','Añadir al final','primary','mas')}</div>`)
}
async function guardarEdicion(fn,i=indice){
 const copia=structuredClone(proyecto)
 fn(copia)
 const p=await api('guardar',copia)
 cerrar();montar(p,i);notificar('Cambios guardados')
}
function creditos(){
 const s=inicio.saldo
 abrir('creditos','Créditos del estudio',`<div class="budget">${['inicial','disponible','reservado','consumido'].map(k=>`<div class="row"><span>${k[0].toUpperCase()+k.slice(1)}</span><strong>${s[k]}</strong></div>`).join('')}</div>
 <p>Los créditos de esta prueba son ficticios y compartidos por todos tus proyectos. No se realizan cobros.</p>
 ${boton('historial','Ver historial del proyecto','secondary','historial')}`)
}
function historial(){
 const salidas=inicio.salidas.filter(x=>x.proyecto===proyecto.proyecto)
 abrir('historial','Historial del proyecto',`
 <h3>Exportaciones</h3>
 ${salidas.length?salidas.map(r=>`<div class="item"><div class="cut"><strong>Versión ${r.revision} · ${esc(r.estado)}</strong><small>${r.costo} créditos simulados · ${r.reusados} recursos reutilizados</small></div>${boton('progreso','Ver','secondary','der',r.trabajo)}</div>`).join(''):'<p>Todavía no hay exportaciones.</p>'}
 <h3>Versiones guardadas</h3>
 <p>Restaurar crea una copia nueva y conserva el historial.</p>
 ${Array.from({length:proyecto.revision},(_,i)=>`<div class="row"><span>Versión ${proyecto.revision-i}</span>${i?boton('restaurar','Restaurar','secondary','historial',proyecto.revision-i):'<small>Actual</small>'}</div>`).join('')}`)
}
async function revisarIA(){
 const plan=await api('plan-ia',version())
 const simuladas=structuredClone(plan.tarifas)
 const usd=n=>'US$ '+(n/1e6).toLocaleString('es-419',{maximumFractionDigits:6,minimumFractionDigits:2})
 const precio=x=>x.costo===null?'Costo pendiente':usd(x.costo)+' · '+x.creditos+(x.creditos===1?' crédito':' créditos')
 const etiqueta=(t,c)=>(t.animar?'Imagen y clip':'Imagen')+' · '+precio(c)
 const motivo=t=>({
  not_supported:'sin estimación en fal.ai',
  pausado:'modelo o proveedor pausado',
  discount_unavailable:'descuento sin confirmar'
 })[t?.motivo]||(plan.origen==='fal'?'tarifa incompleta en fal.ai':'sin tarifa en Administración de IA')
 const detalleModelos=()=>['imagen','video'].map(k=>{
  const t=plan.tarifas[k],u=plan.unidades[k]
  const importe=t?.estado==='completa'?precio({costo:t.costo??t.precio*u,creditos:t.creditos*(t.costo?1:u)}):'Costo pendiente · '+motivo(t)
  return `<div class="row"><span>${esc(t.modelo)} (${k==='imagen'?'imagen':'clip de '+u+' s'})</span><small>${esc(importe)}</small></div>`
 }).join('')
 const textoOrigen=()=>plan.origen==='fal'?
  'Estimación real de tu cuenta en fal.ai, consultada sin enviar el guion ni generar medios.':
  'Tarifas simuladas de Administración de IA.'
 const resumen=()=>{
  const n=plan.tomas.length,clips=plan.tomas.filter(t=>t.animar).length
  return n+(n===1?' imagen':' imágenes')+' · '+clips+(clips===1?' clip':' clips')+' de 5 s'
 }
 const costo=()=>{
  const c=cotizarPlan(plan)
  plan.cotizacion=c
  return c.pendientes.length?'Costo pendiente de '+c.pendientes.join(' y ')+'. El envío queda bloqueado.':
   'Costo del proveedor '+usd(c.costo)+' · Cobro interno de '+c.creditos+(c.creditos===1?' crédito':' créditos')+'.'
 }
 const pintar=()=>{
  el('costo-ia').textContent=costo()
  el('modelos-ia').innerHTML=detalleModelos()
  el('origen-ia').textContent=textoOrigen()
  for(const [i,s] of modal.querySelectorAll('details summary span').entries())s.textContent=etiqueta(plan.tomas[i],plan.cotizacion.escenas[i])
  el('total-ia').textContent=resumen()
  const btnFal=modal.querySelector('[data-do="cotizarFal"]')
  btnFal.innerHTML=icon('llave',17)+esc(plan.origen==='fal'?'Tarifas simuladas':'Precios de fal.ai')
 }
 abrir('plan-ia','Plan de generación con IA',`
 <div class="budget"><strong id="total-ia" aria-live="polite">${resumen()}</strong>
 <p id="costo-ia">${esc(costo())}</p>
 <div id="modelos-ia">${detalleModelos()}</div>
 <p id="origen-ia">${esc(textoOrigen())}</p>
 <p>FLUX.2 Klein 4B para las imágenes y MiniMax H3 Max para animarlas. Abre cada escena para revisar su descripción.${plan.disponible?'':' Elige los clips y guarda el plan antes de cerrar.'}</p></div>
 ${plan.tomas.map((t,i)=>`<details><summary>Escena ${pad(i+1)} · <span>${esc(etiqueta(t,plan.cotizacion.escenas[i]))}</span></summary><p>${esc(t.prompt)}</p>
 ${plan.disponible?'':`<label>Recursos de la escena ${pad(i+1)}<select data-toma="${i}"><option value="imagen">Solo imagen</option><option value="clip">Imagen y clip de 5 s</option></select></label>`}</details>`).join('')}
 <p>La generación nueva en fal.ai está desactivada. Ningún texto de tu historia sale de tu equipo.</p>
 ${plan.disponible?'<p>El ensayo usa las imágenes y los clips guardados de El faro de arena. Los cambios de guion afectan la narración y los subtítulos. Las imágenes se mantienen.</p>':'Puedes exportar con ilustraciones locales. El ensayo con archivos de IA está disponible en el proyecto original El faro de arena si conserva sus recursos.'}
 <div class="acciones">${boton('exportar','Volver')}${boton('cotizarFal','Precios de fal.ai','secondary','llave')}${boton('descargarPlan','Guardar plan JSON','secondary','descarga')}${plan.disponible?boton('exportar','Ensayar con archivos guardados','primary','video','ensayo'):''}</div>`,true)
 for(const campo of modal.querySelectorAll('[data-toma]')){
  const toma=plan.tomas[campo.dataset.toma]
  campo.value=toma.animar?'clip':'imagen'
  campo.onchange=()=>{
   toma.animar=campo.value==='clip'
   pintar()
  }
 }
 modal.querySelector('[data-do="cotizarFal"]').onclick=e=>{
  e.stopPropagation()
  const b=e.currentTarget
  ejecutar(async()=>{
   if(el('error'))el('error').hidden=true
   if(plan.origen==='fal'){
    plan.origen='panel'
    plan.tarifas=structuredClone(simuladas)
    pintar()
    return
   }
   b.disabled=true
   try{
    const r=await api('cotizar-fal',{...version(),confirmar:true})
    plan.origen=r.origen
    plan.tarifas=r.tarifas
    pintar()
   }finally{b.disabled=false}
  })
 }
 modal.querySelector('[data-do="descargarPlan"]').onclick=e=>{
  e.stopPropagation()
  const a=document.createElement('a')
  a.href=URL.createObjectURL(new Blob([JSON.stringify(plan,null,2)],{type:'application/json'}))
  a.download='plan-ia.json'
  a.click()
  setTimeout(()=>URL.revokeObjectURL(a.href),1000)
 }
}
async function exportar(modo){
 if(actual())return progreso(actual().trabajo)
 const ensayo=modo==='ensayo'
 const q=cotizacion=await api('cotizar',{...version(),modo:ensayo?'ensayo':undefined})
 const estimado=q.detalle.reduce((n,x)=>n+x.estimado,0)
 const resumen=proyecto.escenas.map((s,i)=>{
  const lineas=q.detalle.filter(d=>d.escena===s.id)
  return `<div class="row"><span class="cut">${pad(i+1)} · ${esc(plano(s).nombre)}</span><small>${lineas.map(l=>l.reutilizar?'Reutilizar '+l.tipo:l.tipo+' '+l.estimado).join(' + ')}</small></div>`
 })
 abrir('exportar','Exportar video',`
 <div class="row"><strong class="cut">${esc(proyecto.titulo)}</strong><small>MP4 · 720p · 30 fps</small></div>
 ${ensayo?'<strong>Ensayo local · Archivos guardados de El faro de arena</strong>':boton('revisarIA','Revisar plan de IA','secondary','video')}
 ${resumen.join('')}
 <div class="budget"><div class="row"><strong>Costo estimado</strong><strong>${estimado} créditos</strong></div>
 <div class="row"><span>Reserva máxima</span><span>${q.maximo}</span></div>
 <div class="row"><span>Saldo disponible</span><span>${q.saldo.disponible}</span></div></div>
 <label>Presupuesto máximo en créditos<input id="tope" type="number" min="0" step="1" value="${q.maximo}"></label>
 <p>Créditos simulados, sin cargos reales. El saldo reservado que no se use vuelve a tu cuenta. Presupuesto válido por 5 minutos.</p>
 <div class="acciones">${listo()?boton('progreso','Ver último MP4','secondary','video',listo().trabajo):''}${boton('confirmar',ensayo?'Montar ensayo':'Generar video','primary','exportar')}</div>`)
}
let siguiendo
function progreso(id){
 const r=inicio.salidas.find(r=>r.trabajo===id)
 if(!r)return
 siguiendo=id
 const url='/medios/'+id
 const terminado=r.estado==='listo'
 const base=esc(inicio.proyectos.find(p=>p.proyecto===r.proyecto)?.titulo||'video')
 const html=terminado?`
 <video controls playsinline preload="metadata" src="${url}.mp4"></video>
 <div class="row"><strong>${base}</strong><small>v${r.revision} · ${reloj(r.duracion)} · MP4 720p</small></div>
 <p>${r.ensayo?'Ensayo con archivos guardados de El faro de arena. ':''}${r.costo} créditos simulados consumidos. Se reutilizaron ${r.reusados} recursos.</p>
 <div class="acciones"><a class="secondary btn" href="${url}.srt" download="${base}.srt">Subtítulos SRT</a>
 <a class="primary btn" href="${url}.mp4" download="${base}.mp4">${icon('descarga',18)}Descargar MP4</a></div>`:
 ['fallido','cancelado'].includes(r.estado)?`<p>${esc(r.fase)} · ${r.costo} créditos simulados consumidos.</p>${boton('historial','Ver historial')}`:
 `<div class="row"><strong>${base} · v${r.revision}</strong><strong id="porcentaje">${r.avance}%</strong></div>
 <progress value="${r.avance}" max="100" aria-label="Avance del montaje"></progress>
 <p id="fase" role="status">${esc(r.fase)}</p>
 <p>Puedes cerrar esta ventana. El montaje seguirá en el servidor local. Si cancelas, se conserva el consumo ya realizado.</p>
 <div class="acciones">${boton('cancelar','Cancelar montaje','secondary danger','',id)}${boton('cerrar','Seguir editando','primary')}</div>`
 if(vista==='progreso' && el('fase') && ['espera','montaje'].includes(r.estado)){
  el('fase').textContent=r.fase
  $('progress').value=r.avance
  el('porcentaje').textContent=r.avance+'%'
 }else abrir('progreso',terminado?'Video listo':r.estado==='fallido'?'No se pudo exportar':r.estado==='cancelado'?'Montaje cancelado':'Generando video',html,terminado)
}
let poll
const activos=()=>inicio.proyectos.filter(p=>!p.archivado)
const iniciales=nombre=>nombre.split(/\s+/).filter(Boolean).slice(0,2).map(x=>[...x][0]).join('').toLocaleUpperCase('es-419')||'AB'
async function refrescar(){
 clearTimeout(poll)
 inicio=await api('inicio')
 el('balance').innerHTML=icon('credito',17)+inicio.saldo.disponible+' créditos'
 $('.avatar').textContent=iniciales(inicio.nombre)
 const perfil='Mi cuenta'+(inicio.nombre?' de '+inicio.nombre:'')
 $('.avatar').title=perfil
 $('.avatar').setAttribute('aria-label',perfil)
 const job=actual()
 el('job').hidden=!job
 if(job){
  el('job').innerHTML=icon('video',18)+' Generando · '+job.avance+'%'
  poll=setTimeout(()=>refrescar().catch(()=>{notificar('Reconectando con el estudio…');poll=setTimeout(()=>ejecutar(refrescar),2000)}),1000)
 }else if(proyecto && !activo)sincronizar()
 if(vista==='progreso'&&el('fase'))progreso(siguiendo)
}

const agenteVista=iniciarAgente({el,esc,boton,opcion,icon,api,abrir,ejecutar,notificar,guardar,guardarEdicion,montar,
 proyecto:()=>proyecto})
const acciones={
 revisarIA,
 crearIA:()=>acciones.crear('ia'),
 async descartar(){
  const p=await api('abrir',{proyecto:proyecto.proyecto})
  montar(p,Math.min(indice,p.escenas.length-1))
 },
 cerrar,guardar,proyectos,nuevo,guion,personajes,ficha,audio:audioPanel,opciones,regenerar,agregar,creditos,historial,exportar,play,escuchar,
 admin(){location.assign('/admin')},
 ...agenteVista.acciones,
 agente:()=>seccion('agente'),
 direccion:()=>agenteVista.editarClip(escena().id),
 async escenas(){cerrar();await seccion('escenas');el('board').scrollIntoView({block:'nearest'})},
 elegir:id=>elegir(+id),prev:()=>elegir(indice-1),next:()=>elegir(indice+1),
 mute(){
  mudo=!mudo
  for(const a of [movie,voice,sample])a.muted=mudo
  el('mute').innerHTML=icon(mudo?'silencio':'sonido')
  el('mute').setAttribute('aria-label',mudo?'Activar sonido':'Silenciar')
 },
 full(){return document.fullscreenElement?document.exitFullscreen():el('viewer').requestFullscreen()},
 async abrir(id){const p=await api('abrir',{proyecto:id});cerrar();montar(p)},
 async crear(modo){
  const tipo=el('tipo').value
  const p=await api('crear',{titulo:el('titulo').value,guion:el('guion').value,tipo})
  cerrar();montar(p);await refrescar()
  if(tipo==='agente')await seccion('agente')
  else if(modo==='ia')await revisarIA()
 },
 aplicarGuion:()=>guardarEdicion(p=>p.escenas.forEach((s,i)=>{
  const nuevo=el('s'+i).value.trim()
  if(nuevo!==s.frases.join('\n'))s.frases=separar(nuevo)
  p.contexto.planos[s.id].nombre=el('n'+i).value
 })),
 guardarAudio:()=>guardarEdicion(p=>Object.assign(p.contexto,{ritmo:+el('ritmo').value,musica:el('musica').checked,subtitulos:el('subtitulos').checked})),
 async asignar(id){asignar(id);cerrar();await cambio()},
 async guardarPersona(id){
  const persona={nombre:el('persona').value.trim(),descripcion:el('bio').value.trim(),color:el('color').value,id:id||crypto.randomUUID()}
  for(const [k,campo] of [['vestuario','vestuario'],['voz','voz-persona']])if(el(campo).value.trim())persona[k]=el(campo).value.trim()
  if(!persona.nombre||!persona.descripcion)throw Error('Escribe el nombre y la descripción del personaje.')
  await guardarEdicion(p=>{
   if(id)p.contexto.personajes=p.contexto.personajes.map(v=>v.id===id?persona:v)
   else{
    p.contexto.personajes.push(persona)
    const a=p.contexto.planos[escena().id]
    a.personaje=persona.id
    if(!['dunas','camino','alba','noche'].includes(a.fondo))a.fondo='camino'
   }
  })
 },
 fondo(id){seleccion.fondo=id;variantes()},
 variar(){seleccion.semilla=(seleccion.semilla+1)%100000;variantes()},
 aplicarImagen:()=>guardarEdicion(p=>{
  const a=p.contexto.planos[escena().id]
  if(a.fondo!==seleccion.fondo){
   if(a.nombre===fondos[a.fondo])a.nombre=fondos[seleccion.fondo]
   p.escenas[indice].descripcion=descripciones[Object.keys(fondos).indexOf(seleccion.fondo)]
   if(!['dunas','camino','noche','alba'].includes(seleccion.fondo))a.personaje=''
  }
  a.fondo=seleccion.fondo;a.semilla=seleccion.semilla
 }),
 renombrar:()=>guardarEdicion(p=>p.contexto.planos[escena().id].nombre=el('nombre').value),
 mover:id=>guardarEdicion(p=>{
  const [s]=p.escenas.splice(indice,1)
  p.escenas.splice(indice+Number(id),0,s)
 },indice+Number(id)),
 duplicar:()=>guardarEdicion(p=>{
  const id=crypto.randomUUID()
  p.escenas.splice(indice+1,0,{...escena(),id})
  p.contexto.planos[id]={...plano(escena()),nombre:plano(escena()).nombre.slice(0,45)+' (copia)'}
 },indice+1),
 quitar:()=>guardarEdicion(p=>{p.escenas.splice(indice,1);delete p.contexto.planos[escena().id]},Math.min(indice,proyecto.escenas.length-2)),
 insertar:()=>guardarEdicion(p=>{
  const id=crypto.randomUUID(),fondo=el('fondo').value
  p.escenas.push({id,frases:separar(el('frases').value),descripcion:descripciones[Object.keys(fondos).indexOf(fondo)]})
  p.contexto.planos[id]={...escenografia(fondo),nombre:el('nombre').value}
  const ultimo=p.contexto.planos[p.escenas.at(-2).id]
  if(ultimo.grupo)p.contexto.planos[id].grupo=ultimo.grupo
 },proyecto.escenas.length),
 async restaurar(id){
  const anterior=await api('abrir',{proyecto:proyecto.proyecto,revision:+id})
  await guardarEdicion(p=>{p.escenas=anterior.escenas;p.contexto=anterior.contexto},0)
 },
 async confirmar(){
  const {id}=await api('confirmar',{...version(),cotizacion:cotizacion.cotizacion,tope:el('tope').valueAsNumber})
  await refrescar();progreso(id)
 },
 progreso:id=>progreso(id||actual()?.trabajo),
 async cancelar(id){await api('cancelar',{trabajo:id});await refrescar();progreso(id)},
 ayuda(){abrir('ayuda','Ayuda del estudio',`<strong>Del guion al video</strong>
 <p>En Proyectos, crea un relato o pega tu guion. Edita las escenas, selecciona una ilustración y prueba la narración de Windows. El guardado es automático.</p>
 <p>En el storyboard, selecciona una escena y abre sus tres puntos para cambiar el orden o duplicarla. Puedes recuperar versiones en Historial.</p>
 <p>Exportar muestra el presupuesto simulado antes del montaje. Al finalizar tendrás un MP4 con movimiento y un archivo de subtítulos SRT.</p>
 <p>Este laboratorio local usa plantillas, ilustraciones programadas y créditos ficticios. No utiliza IA externa ni cobra dinero.</p>`)},
 cuenta(){location.assign('/cuenta')}
}
document.addEventListener('click',e=>{
 const b=e.target.closest('button[data-do]')
 if(!b||b.disabled||!proyecto)return
 const action=b.dataset.do
 ejecutar(async()=>{
  if(el('error'))el('error').hidden=true
  b.disabled=true
  try{
   if(!['cerrar','guardar','mute','full','ayuda','descartar'].includes(action))await guardar()
   await acciones[action](b.dataset.id||'')
  }finally{b.disabled=false}
 })
})
window.addEventListener('beforeunload',e=>{if(guardado!==cambios){e.preventDefault();e.returnValue=true}})
document.addEventListener('keydown',e=>{
 if(e.code==='Space'&&e.target===document.body&&!modal.open){
  e.preventDefault();ejecutar(async()=>{await guardar();await play()})
 }
})
ejecutar(async()=>{
 await refrescar()
 const pedido=new URLSearchParams(location.search)
 if(location.search)history.replaceState(null,'','/')
 const elegido=[pedido.get('proyecto'),localStorage.getItem('abvideos.proyecto')]
 const id=elegido.map(x=>inicio.proyectos.find(p=>p.proyecto===x)).find(p=>p&&(!p.archivado||p.proyecto===elegido[0]))?.proyecto||activos()[0].proyecto
 montar(await api('abrir',{proyecto:id}))
 if(pedido.has('nuevo'))nuevo()
})
