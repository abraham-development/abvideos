import {decisionEditor} from './centro-agente.js'
import {perfil} from './marco.js'
import {crearAsistencia} from './asistencia.js'
import {crearSecciones} from './secciones.js'
import {crearEditor} from './editor-video.js'
import {conectarEstudio} from './conexion.js'
import {tarjetasAgentes} from './conectar-mcp.js'
import {icon} from './iconos.js'
import {fondos,descripciones,escenografia,aspecto,separar,estimar} from './modelo.js'
import {cotizarPlan} from './tarifas.js'
import {iniciarAgente,mostrarAvance} from './agente.js'
import {codigo} from './produccion.js'

const soloEditor=document.body.dataset.servidor==='1'
const principal=soloEditor?'editor':'escenas'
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
for(const i of $$('[data-i]'))i.innerHTML=icon(i.dataset.i,i.closest('.ratio')?15:i.closest('.campo,.miga')?17:19)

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
   mostrarBorrador()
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
 if(pagina==='escenas')asistencia.cerrar()
 const g=grupo(escena())
 el('scene-title').textContent=g?'Clip '+codigo(escena().id):'Escena '+pad(indice+1)
 el('scene-title').title=g?codigo(g.id)+' · '+g.titulo:''
 el('story').value=escena().frases.join(' ')
 el('description').value=escena().descripcion
 el('actor').innerHTML=opcion('','Sin personaje',plano(escena()).personaje)+meta().personajes.map(p=>opcion(p.id,p.nombre,plano(escena()).personaje)).join('')+(soloEditor?'':opcion('nuevo','+ Crear personaje'))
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
 document.body.classList.remove('sin-proyecto')
 el('bienvenida').hidden=true
 asistencia.cerrar()
 parar()
 const inicial=!proyecto
 const distinto=proyecto?.proyecto!==p.proyecto
 if(distinto){
  estadoExterno=null
  el('banner-decision').replaceChildren()
  agenteVista.olvidar()
  el('avance-agente').hidden=true
 }
 proyecto=p;indice=i;tiempo=0;guardado=cambios=0
 marcarAvance()
 conexion.observar(p.proyecto)
 document.title=proyecto.titulo+' · ABVideos'
 $('#title span').textContent=proyecto.titulo
 estadoGuardado('Guardado')
 sincronizar();tablero();elegir(i)
 localStorage.setItem('abvideos.proyecto',p.proyecto)
 if(distinto)ejecutar(()=>seccion(inicial?desdeURL():principal))
 else if(!el('agente').hidden)ejecutar(agenteVista.mostrar)
 else if(!el('espacio').hidden){secciones.mostrar(pagina);mostrarBorrador()}
}
let pagina=principal
const paginas=soloEditor?['editor','historial']:['agente','escenas','guion','personajes','audio','editor','historial']
const desdeURL=()=>paginas.includes(location.hash.slice(1))?location.hash.slice(1):principal
const editorVista=crearEditor({el,esc,boton,api,ejecutar,notificar,abrir,cerrar,guardar,montar,actualizarSaldo,
 soloEditor,borrador:()=>hayBorrador(),seccion:n=>seccion(n),proyecto:()=>proyecto,indice:()=>indice})
const secciones=crearSecciones({el,boton,esc,opcion,campo,pad,reloj,api,ejecutar,elegir,dibujar,modificar,
 vistas:{editor:(id,raiz)=>editorVista.vista(raiz)},
 proyecto:()=>proyecto,indice:()=>indice,salidas:()=>inicio.salidas.filter(x=>x.proyecto===proyecto.proyecto)})
let estadoExterno=null
function pintarBannerDecision(){
 const b=el('banner-decision')
 if(!b)return
 const dec=estadoExterno?.decision
 if(soloEditor){
  b.hidden=dec?.estado!=='pendiente'
  if(b.hidden)b.replaceChildren()
  else decisionEditor(b,dec,proyecto,api,est=>{
   if(est.proyecto===proyecto.proyecto)actualizarEstadoExterno(est)
  },notificar,esc,icon)
  return
 }
 if(dec?.estado==='pendiente'&&pagina!=='agente'){
  b.innerHTML=`<div><strong>Tu agente espera una decisión:</strong> ${esc(dec.pregunta?.titulo||'Responder paso')}</div><button type="button" class="primary" data-do="agente">Responder en Agente →</button>`
  b.hidden=false
 }else b.hidden=true
}
function actualizarEstadoExterno(est){
 if(soloEditor&&est?.proyecto!==proyecto?.proyecto)return
 const anterior=estadoExterno?.montaje
 estadoExterno=est
 if(soloEditor&&pagina==='editor'&&est.montaje&&
   (anterior?.trabajo!==est.montaje.trabajo||anterior.estado!==est.montaje.estado)){
  ejecutar(editorVista.actualizarTrabajos)
 }
 agenteVista.actualizarConexion(est)
 pintarBannerDecision()
}
const asistencia=crearAsistencia({el,esc,api,guardar,guardarEdicion,editor:editorVista,
 pagina:()=>soloEditor&&pagina==='editor'&&!meta().montaje?'escenas':pagina,proyecto:()=>proyecto,indice:()=>indice,pendiente:()=>secciones.pendiente(),
 onEstadoExterno:actualizarEstadoExterno,mostrarPersona:id=>secciones.mostrar('personajes',id)})
function marcarAvance(){
 if(soloEditor)return
 const f=agenteVista.avance(),c=proyecto.contexto
 const datos=f?{escenas:f.minutos,guion:f.publico||f.historia,personajes:f.reparto?.some(x=>x.nombre),audio:f.presetEstilo,editor:f.formato}:
  {escenas:c.grupos?.length,guion:proyecto.escenas.some(x=>x.frases.length),personajes:c.personajes.length,audio:c.ficha?.voz,editor:c.montaje||c.grupos?.length}
 for(const b of document.querySelectorAll('.grupo-proyecto [data-do]:not([data-do=agente])')){
  const activo=!!datos[b.dataset.do]
  b.toggleAttribute('data-avance',activo)
  b.title=b.dataset.nombre+(activo?(f?' · Ver borrador del Agente':' · Ver avance del proyecto'):'')
 }
}
function hayBorrador(){
 return !meta().montaje&&(proyecto.escenas.length>1||proyecto.escenas.some(s=>s.frases.length||plano(s).personaje)||!!meta().ficha)
}
function mostrarBorrador(){
 if(!soloEditor)return
 const visible=pagina==='editor'&&hayBorrador()
 $('.editor').hidden=!visible
 el('board').hidden=!visible
 el('pedir-ayuda').hidden=pagina!=='editor'||(!visible&&!meta().montaje)
 el('export').hidden=!visible
 if(el('ed-inicio-vacio'))el('ed-inicio-vacio').hidden=visible
 if(el('ed-detalle')&&!meta().montaje)editorVista.detalle()
 if(el('ed-usar-render'))el('ed-usar-render').hidden=!listo()
}
async function seccion(nombre,id){
 if(soloEditor&&!paginas.includes(nombre))nombre='editor'
 el('avance-agente').hidden=true
 asistencia.cerrar()
 el('pedir-ayuda').hidden=['agente','historial'].includes(nombre)
 if(modal.open)cerrar()
 parar()
 pagina=nombre
 if(soloEditor&&location.hash!=='#'+nombre&&desdeURL()===nombre)history.replaceState(null,'','#'+nombre)
 else if(desdeURL()!==nombre)history.pushState(null,'','#'+nombre)
 const agente=nombre==='agente'
 if(!agente)el('agente').querySelectorAll('video').forEach(v=>v.pause())
 el('agente').hidden=!agente
 pintarBannerDecision()
 $('.editor').hidden=nombre!=='escenas'
 el('board').hidden=nombre!=='escenas'
 secciones.mostrar(nombre,id)
 mostrarBorrador()
 if(nombre==='escenas'){tablero();panel()}
 // Versiones y exportaciones pertenece al Editor.
 const destacado=nombre==='historial'?'editor':nombre
 for(const b of $$('nav [data-do]')){
  const seleccionado=soloEditor&&b.classList.contains('versiones-movil')?nombre==='historial':b.dataset.do===destacado
  if(seleccionado)b.setAttribute('aria-current','page')
  else b.removeAttribute('aria-current')
 }
 window.scrollTo(0,0)
 if(agente)await agenteVista.mostrar()
 else if(!soloEditor&&nombre!=='historial'){
  const actual=proyecto
  const f=await agenteVista.consultarAvance()
  if(actual!==proyecto||pagina!==nombre)return
  marcarAvance()
  mostrarAvance(el('avance-agente'),nombre,f,proyecto,esc,agenteVista.editarTexto)
 }
}
window.addEventListener('hashchange',()=>ejecutar(async()=>{
 if(!proyecto||desdeURL()===pagina)return
 try{
  if(secciones.pendiente())throw Error('Guarda o descarta los cambios de la ficha antes de continuar.')
  await guardar()
  await seccion(desdeURL())
 }catch(e){
  history.replaceState(null,'','#'+pagina)
  throw e
 }
}))
async function cambio(i=indice){
 modificar()
 await guardar()
 tablero();elegir(i)
}
el('story').oninput=e=>{escena().frases=separar(e.target.value);modificar()}
el('description').oninput=e=>{escena().descripcion=e.target.value;modificar()}
el('actor').onchange=e=>ejecutar(async()=>{
 if(e.target.value==='nuevo'){e.target.value=plano(escena()).personaje;await guardar();return seccion('personajes','')}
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
 el('espacio').querySelectorAll('video').forEach(v=>v.pause())
 if(el('oir-prueba'))el('oir-prueba').innerHTML=icon('play',15)+'Escuchar'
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
 const control=el('oir-prueba')||el('listen')
 control.textContent='Preparando…'
 try{
  await cargarVoz(sample)
  if(audioEnCurso!==key)return
  sample.muted=pagina==='audio'?false:mudo
  await sample.play()
  control.innerHTML=icon('pausa',14)+'Detener'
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
 if(pagina==='historial')secciones.actualizarSalidas()
 const lista=activos().toReversed()
 abrir('proyectos','Mis proyectos',`<div class="row"><p>${lista.length} proyectos en este equipo</p>${boton('nuevo','Nuevo proyecto','primary','mas')}</div>`+
 lista.map(p=>`<button data-do="abrir" data-id="${p.proyecto}" class="item ${p.proyecto===proyecto?.proyecto?'current':''}">
   <canvas class="mini" width="320" height="180"></canvas><span class="cut"><strong>${esc(p.titulo)}</strong><small>${p.cantidad} ${p.cantidad===1?'escena':'escenas'} · Versión ${p.revision}</small></span>${icon('der')}</button>`).join('')+boton('cuenta','Mi cuenta: proyectos archivados, videos y preferencias','link'))
 $$('.mini').forEach((c,i)=>{const p=lista[i];dibujar(c,aspecto(p.portada,p.contexto))})
}
const pistas={
 agente:'El agente te entrevista, propone ideas y organiza escenas, clips y tomas en este proyecto. Puedes seguir a mano cuando quieras.',
 guion:'Separa las escenas con una línea en blanco. Hasta 2800 caracteres.',
 idea:'La plantilla local crea tres escenas editables a partir de una idea breve. No utiliza IA.',
 video:'Abre el Editor para importar tus videos, imágenes, audio y subtítulos y montarlos por pistas.'
}
function nuevo(){
 if(soloEditor){
  abrir('nuevo','Nuevo proyecto',campo('titulo','Nombre del proyecto','','90')+
   '<div class="acciones">'+boton('crear','Abrir Editor','primary','tijeras')+'</div>')
  el('titulo').focus()
  return
 }
 abrir('nuevo','Nuevo proyecto',`${campo('titulo','Nombre del proyecto','','90')}
 <label>¿Cómo quieres empezar?<select id="tipo"><option value="agente">Con el agente director</option><option value="guion">Usar mi guion</option><option value="idea">Partir de una idea</option><option value="video">Editar mis videos</option></select></label>
 <label id="campo-guion" hidden><span id="etiqueta">Guion</span><textarea id="guion" rows="6" maxlength="2800" placeholder="Escribe o pega tu historia en español"></textarea></label>
 <p id="pista">${pistas.agente}</p>
 <div class="acciones">${boton('proyectos','Volver')}<span id="con-ia" hidden>${boton('crearIA','Crear y revisar plan de IA')}</span>${boton('crear','Crear proyecto','primary','mas')}</div>`)
 el('tipo').onchange=()=>{
  const tipo=el('tipo').value
  el('etiqueta').textContent=tipo==='idea'?'Idea':'Guion'
  el('campo-guion').hidden=el('con-ia').hidden=tipo==='agente'||tipo==='video'
  el('pista').textContent=pistas[tipo]
 }
 el('titulo').focus()
}
function asignar(id){
 const a=plano(escena())
 a.personaje=id
 if(!['dunas','camino','alba','noche'].includes(a.fondo))a.fondo='camino'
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
 ${proyecto?boton('historial','Ver historial del proyecto','secondary','historial'):''}`)
}
async function revisarIA(){
 const plan=await api('plan-ia',version())
 if(plan.compartido||plan.soloCreditos){
  abrir('plan-ia','Plan de producción',plan.tomas.map((t,i)=>`<details><summary>Clip ${pad(i+1)}</summary><p>${esc(t.prompt)}</p></details>`).join('')+
   '<div class="acciones">'+boton('exportar','Volver')+boton('descargarPlan','Guardar plan JSON','secondary','descarga')+
   (plan.disponible?boton('exportar','Ensayar con archivos guardados','primary','video','ensayo'):'')+'</div>')
  acciones.descargarPlan=()=>{
   const a=document.createElement('a')
   a.href=URL.createObjectURL(new Blob([JSON.stringify(plan)],{type:'application/json'}))
   a.download='plan.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)
  }
  return
 }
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
 <a class="primary btn" href="${url}.mp4" download="${base}.mp4">${icon('descarga',18)}Descargar MP4</a></div>
 ${r.enlace?`<label>Enlace privado al MP4<input readonly value="${esc(r.enlace)}"></label>`:''}`:
 ['fallido','cancelado','preparado'].includes(r.estado)?`<p>${esc(r.fase)} · ${r.costo} créditos simulados consumidos.</p>${boton('historial','Ver historial')}`:
 `<div class="row"><strong>${base} · v${r.revision}</strong><strong id="porcentaje">${r.avance}%</strong></div>
 <progress value="${r.avance}" max="100" aria-label="Avance del montaje"></progress>
 <p id="fase" role="status">${esc(r.fase)}</p>
 <p>Puedes cerrar esta ventana. El montaje seguirá en el servidor local. Si cancelas, se conserva el consumo ya realizado.</p>
 <div class="acciones">${boton('cancelar','Cancelar montaje','secondary danger','',id)}${boton('cerrar','Seguir editando','primary')}</div>`
 if(vista==='progreso' && el('fase') && ['espera','montaje'].includes(r.estado)){
  el('fase').textContent=r.fase
  $('progress').value=r.avance
  el('porcentaje').textContent=r.avance+'%'
 }else abrir('progreso',terminado?'Video listo':r.estado==='preparado'?'Recursos listos':r.estado==='fallido'?'No se pudo exportar':r.estado==='cancelado'?'Montaje cancelado':'Generando video',html,terminado)
}
let poll
const activos=()=>inicio.proyectos.filter(p=>!p.archivado)
function actualizarSaldo(saldo){
 inicio.saldo=saldo
 el('balance').innerHTML=icon('credito',20)+'<span class="etiqueta">'+saldo.disponible+' créditos</span>'
}
async function refrescar(){
 clearTimeout(poll)
 inicio=await api('inicio')
 actualizarSaldo(inicio.saldo)
 if(proyecto&&soloEditor)mostrarBorrador()
 perfil(inicio.nombre)
 const job=actual()
 el('job').hidden=!job
 if(job){
  el('job').innerHTML=icon('video',18)+' Generando · '+job.avance+'%'
  poll=setTimeout(()=>refrescar().catch(()=>{notificar('Reconectando con el estudio…');poll=setTimeout(()=>ejecutar(refrescar),2000)}),1000)
 }else if(proyecto && !activo)sincronizar()
 if(vista==='progreso'&&el('fase'))progreso(siguiendo)
}

const agenteVista=iniciarAgente({marcarAvance,el,esc,boton,opcion,icon,api,abrir,ejecutar,notificar,guardar,guardarEdicion,montar,
 onEstadoExterno:actualizarEstadoExterno,proyecto:()=>proyecto})
const conexion=conectarEstudio({el,api,boton,abrir,cerrar,esc,ejecutar,notificar,refrescar,onEstado:actualizarEstadoExterno,
 proyecto:()=>proyecto,pendiente:()=>guardado!==cambios||!!espera||secciones.pendiente(),
 ocupado:()=>modal.open||activo||document.activeElement?.matches('input,textarea,select,[contenteditable]'),
 aplicar:p=>montar(p,Math.max(0,p.escenas.findIndex(s=>s.id===escena().id)))})
const acciones={
 ...conexion.acciones,
 revisarIA,
 crearIA:()=>acciones.crear('ia'),
 async descartar(){
  const p=await api('abrir',{proyecto:proyecto.proyecto})
  montar(p,Math.min(indice,p.escenas.length-1))
 },
 cerrar,guardar,proyectos,nuevo,opciones,regenerar,agregar,creditos,exportar,play,escuchar,
 guion:()=>seccion('guion'),personajes:()=>seccion('personajes'),audio:()=>seccion('audio'),
 historial:()=>seccion('historial'),ficha:id=>seccion('personajes',id),
 cancelarFicha:id=>seccion('personajes',id||undefined),
 admin(){location.assign('/admin')},
 ...agenteVista.acciones,
 ...editorVista.acciones,
 agente:()=>seccion('agente'),
 direccion:()=>agenteVista.editarClip(escena().id),
 escenas:()=>seccion('escenas'),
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
  const tipo=soloEditor?'video':el('tipo').value
  const p=await api('crear',{titulo:el('titulo').value,guion:el('guion')?.value??'',tipo})
  cerrar();montar(p);await refrescar()
  if(tipo==='agente')await seccion('agente')
  else if(tipo==='video')await seccion('editor')
  else if(modo==='ia')await revisarIA()
 },
 aplicarGuion:()=>notificar('Guion guardado'),
 guardarAudio:()=>notificar('Ajustes guardados'),
 async asignar(id){asignar(id);await cambio();secciones.mostrar('personajes',id)},
 async guardarPersona(id){
  const persona={nombre:el('persona').value.trim(),descripcion:el('bio').value.trim(),color:el('color').value,id:id||crypto.randomUUID()}
  for(const [k,campo] of [['vestuario','vestuario'],['variantes','variantes'],['voz','voz-persona']])if(el(campo).value.trim())persona[k]=el(campo).value.trim()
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
  secciones.mostrar('personajes',persona.id)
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
 ayuda(){
  if(soloEditor)return abrir('ayuda','Trabajar con tu agente','<p><a href="/cuenta#mcp">Conecta Codex o Claude Code</a> y pídele que cree un proyecto. Para trabajar sobre uno existente, ábrelo y compártelo desde MCP.</p><p>Revisa aquí el avance, ajusta los clips y recupera versiones anteriores desde el Editor.</p>')
  abrir('ayuda','Ayuda del estudio',`<strong>Del guion al video</strong>
 <p>En Proyectos, crea un relato o pega tu guion. Edita las escenas, selecciona una ilustración y prueba la narración de Windows. El guardado es automático.</p>
 <p>En el storyboard, selecciona una escena y abre sus tres puntos para cambiar el orden o duplicarla.</p>
 <p>En Editor puedes importar videos, imágenes, audio y subtítulos, cortar, mover y recortar clips, añadir transiciones, ver una vista previa de un tramo y exportar el montaje. En Versiones y exportaciones recuperas una versión anterior completa o solo un tramo.</p>
 <p>Exportar muestra el presupuesto simulado antes del montaje. Al finalizar tendrás un MP4 con movimiento y un archivo de subtítulos SRT.</p>
 <p>Este laboratorio local usa plantillas, ilustraciones programadas y créditos ficticios. No utiliza IA externa ni cobra dinero.</p>`)},
 cuenta(){location.assign('/cuenta')}
}
document.addEventListener('click',e=>{
 const b=e.target.closest('button[data-do]')
 if(!b||b.disabled)return
 const action=b.dataset.do
 if(!proyecto&&(!inicio||!['nuevo','crear','crearIA','cuenta','cerrar','proyectos','abrir','creditos','ayuda','admin'].includes(action)))return
 ejecutar(async()=>{
  const control=['conexion','controlProyecto','compararBorrador','cargarVer','cerrar'].includes(action)
  if(secciones.pendiente()&&!control&&!['guardarPersona','cancelarFicha','cerrar','ayuda'].includes(action)){
   notificar('Guarda o descarta los cambios de la ficha antes de continuar.')
   return
  }
  if(el('error'))el('error').hidden=true
  b.disabled=true
  try{
   if(!control&&!['guardar','mute','full','ayuda','descartar'].includes(action))await guardar()
   await acciones[action](b.dataset.id||'')
  }finally{b.disabled=false}
 })
})
// Los enlaces del marco salen de la página: primero se guarda lo pendiente.
document.addEventListener('click',e=>{
 const a=e.target.closest('nav a,header a')
 if(!a||e.ctrlKey||e.metaKey||e.shiftKey)return
 e.preventDefault()
 ejecutar(async()=>{
  if(!inicio)return
  if(secciones.pendiente())return notificar('Guarda o descarta los cambios de la ficha antes de continuar.')
  await guardar()
  if(a.getAttribute('href')==='/?nuevo')nuevo()
  else location.assign(a.href)
 })
})
window.addEventListener('beforeunload',e=>{if(guardado!==cambios||secciones.pendiente()){e.preventDefault();e.returnValue=true}})
document.addEventListener('keydown',e=>{
 const atajo=pagina==='editor'&&proyecto?.contexto.montaje&&!modal.open&&editorVista.atajo(e)
 if(atajo){e.preventDefault();ejecutar(()=>acciones[atajo]());return}
 if((pagina==='escenas'||(soloEditor&&!$('.editor').hidden&&proyecto))&&e.code==='Space'&&e.target===document.body&&!modal.open){
  e.preventDefault();ejecutar(async()=>{await guardar();await play()})
 }
})
async function esperarProyecto(){
 if(proyecto)return
 try{
  if(!document.hidden&&!modal.open){
   const datos=await api('inicio')
   const primero=datos.proyectos.find(p=>!p.archivado)
   if(primero&&!proyecto&&!modal.open){
    const nuevo=await api('abrir',{proyecto:primero.proyecto})
    if(!proyecto&&!modal.open){inicio=datos;montar(nuevo)}
   }
  }
 }finally{
  if(!proyecto)setTimeout(()=>ejecutar(esperarProyecto),5000)
 }
}
ejecutar(async()=>{
 await refrescar()
 const pedido=new URLSearchParams(location.search)
 if(location.search)history.replaceState(null,'','/'+location.hash)
 const elegido=[pedido.get('proyecto'),localStorage.getItem('abvideos.proyecto')]
 const id=elegido.map(x=>inicio.proyectos.find(p=>p.proyecto===x)).find(p=>p&&(!p.archivado||p.proyecto===elegido[0]))?.proyecto||activos()[0]?.proyecto
 if(!id){
  document.body.classList.add('sin-proyecto')
  el('bienvenida').hidden=false
  if(soloEditor){
   el('primer-titulo').textContent='Tu editor de video'
   $('#bienvenida > p').textContent='Conecta Claude Code o Codex y pídele que cree un proyecto. El montaje aparecerá aquí en cuanto empiece.'
   $('#bienvenida .link').outerHTML=tarjetasAgentes()
   const crear=$('#bienvenida [data-do="nuevo"]')
   crear.className='secondary'
   el('bienvenida').append(crear)
   setTimeout(()=>ejecutar(esperarProyecto),5000)
  }else if(inicio.proyectos.length)el('primer-titulo').textContent='Crea un nuevo video'
  if(pedido.has('nuevo'))nuevo()
  return
 }
 montar(await api('abrir',{proyecto:id}))
 if(pedido.has('nuevo'))nuevo()
})
