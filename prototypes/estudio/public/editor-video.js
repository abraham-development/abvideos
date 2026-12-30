import {icon} from './iconos.js'
import {subirArchivo} from './subida.js'
import {crearAnalisis} from './analisis.js'
import {fps,duracion,fin,largo} from './montaje.js'

// Sección Editor del proyecto (ADR 020). Opera sobre el montaje con las mismas operaciones que la
// API y MCP. Cada cambio crea una versión. Deshacer y rehacer restauran el montaje de una versión
// anterior en una versión nueva, así nunca se pierde nada.
const tipos='.mp4,.png,.jpg,.jpeg,.wav,.mp3,.srt'
const pad=n=>String(n).padStart(2,'0')
// Tiempo con cuadros: mm:ss:cc (cc de 00 a 29).
export const codigo=n=>pad(Math.floor(n/fps/60))+':'+pad(Math.floor(n/fps)%60)+':'+pad(n%fps)
export function leerTiempo(t){
 const s=String(t).trim().replace(',','.')
 let m=s.match(/^(\d+):([0-5]?\d)(?::(\d{1,2}))?$/)
 if(m&&+(m[3]??0)<fps)return (+m[1]*60+ +m[2])*fps+ +(m[3]??0)
 m=s.match(/^\d+(\.\d+)?$/)
 if(m)return Math.round(+s*fps)
 throw Error('Escribe el tiempo como mm:ss:cc o en segundos.')
}
const segundos=n=>{
 const s=n/fps
 return (Number.isInteger(s)?s:s.toFixed(1)).toString().replace('.',',')+' s'
}

export function crearEditor(d){
 const {el,esc,boton,api,notificar}=d
 let raiz=null,proyecto=null,recursos=new Map(),tira=[],trabajos=[],sondeo=null,arrastre=null
 const e={sel:{inicio:0,fin:0},cursor:0,pistas:false,clip:null,deshacer:[],rehacer:[],texto:'',previa:null,avisos:[],respuesta:null}
 const p=()=>d.proyecto()
 const analisis=crearAnalisis({el,api,boton,esc,codigo,p,actualizarSaldo:d.actualizarSaldo,seleccion:()=>e.sel,
  ir(inicio,fin){e.sel={inicio,fin};e.cursor=inicio;pintarSeleccion();el('ed-asa-inicio').focus()},
  aplicado(nuevo,revision){e.deshacer.push(revision);e.rehacer=[];d.montar(nuevo,d.indice());notificar('Cambio aplicado. Puedes deshacerlo.')}})
 const m=()=>p().contexto.montaje
 const total=()=>m()?duracion(m()):0
 const clipDe=id=>{
  for(const pista of m()?.pistas??[]){
   const c=pista.clips.find(x=>x.id===id)
   if(c)return {pista,c}
  }
  return null
 }
 const nombreRecurso=id=>recursos.get(id)?.nombre??'Recurso'
 const pct=n=>(total()?n/total()*100:0)+'%'

 function reiniciar(){
  proyecto=p().proyecto
  Object.assign(e,{sel:{inicio:0,fin:Math.min(total(),10*fps)},cursor:0,clip:null,deshacer:[],rehacer:[],texto:'',previa:null,respuesta:null})
  tira=[];trabajos=[];recursos=new Map()
 }
 function ajustarSeleccion(){
  const t=total()
  e.sel.fin=Math.min(e.sel.fin||Math.min(t,10*fps),t)
  e.sel.inicio=Math.min(e.sel.inicio,Math.max(0,e.sel.fin-1))
  e.cursor=Math.min(e.cursor,Math.max(0,t-1))
  if(e.clip&&!clipDe(e.clip))e.clip=null
 }

 // ── Estructura ────────────────────────────────────
 function vista(contenedor){
  raiz=contenedor
  if(proyecto!==p().proyecto)reiniciar()
  ajustarSeleccion()
  const estructura=m()?'montaje':'vacio'
  if(!raiz.querySelector('#ed-detalle')||raiz.dataset.editor!==estructura+proyecto)pintar(estructura)
  else refrescar()
  d.ejecutar(cargar)
 }
 function pintar(estructura){
  raiz.dataset.editor=estructura+proyecto
  const cabeza=`<div class="titulo-vista"><div><h1 tabindex="-1">${icon('tijeras',26)}Editor</h1><p id="ed-detalle"></p></div>
   <div class="ed-acciones">${boton('edDeshacer','Deshacer','secondary','deshacer')}${boton('edRehacer','Rehacer','secondary','rehacer')}
   ${boton('historial','Versiones y exportaciones','secondary','historial')}
   <button class="secondary" type="button" id="ed-importar">${icon('mas',17)}Importar</button>
   ${estructura==='montaje'?boton('edExportar','Exportar montaje','primary','exportar'):''}</div></div>
   <input type="file" id="ed-archivo" multiple accept="${tipos}" hidden aria-hidden="true" tabindex="-1">`
  if(estructura==='vacio'&&d.soloEditor){
   raiz.innerHTML=cabeza+`<div class="ed-vacio" id="ed-inicio-vacio">
    <h2>Tu montaje aparecerá aquí</h2>
    <p>Pídele a tu agente que prepare el video o importa archivos para empezar a editar.</p>
    <div class="acciones">${boton('conexion','Acceso del agente','tint','llave')}<a href="/cuenta#mcp">Conectar agente</a></div>
   </div><div id="ed-usar-render" hidden>${boton('edDesdeRender','Editar en la línea de tiempo','tint','escenas')}</div>`
  }else if(estructura==='vacio'){
   raiz.innerHTML=cabeza+`<div class="ed-vacio"><h2>Arma tu montaje</h2>
    <p>Importa videos MP4 (H.264 y AAC), imágenes PNG o JPEG, audio WAV o MP3 y subtítulos SRT. También puedes partir de la última exportación del proyecto, con sus escenas, voz, música y subtítulos en pistas separadas.</p>
    <div class="acciones">${boton('edDesdeRender','Usar la última exportación','tint','escenas')}</div></div>`
  }else{
   raiz.innerHTML=cabeza+`<div class="ed ${e.pistas?'expandido':''}">
    <section class="ed-escenario" aria-label="Vista previa del montaje">
     <img id="ed-cuadro" alt="">
     <video id="ed-video" controls playsinline preload="metadata" hidden></video>
    </section>
    <div class="ed-herramientas"><span class="ed-tc" id="ed-tiempo"></span><span id="ed-estado" aria-live="polite"></span>
     <div class="ed-acciones">${boton('edPrevia','Vista previa de la selección','tint','play')}
     <button class="secondary" data-do="edPistas" id="ed-pistas-btn" aria-controls="ed-pistas" aria-expanded="${e.pistas}">${e.pistas?'Ocultar pistas':'Mostrar pistas'}</button></div></div>
    <div class="ed-linea">
     <div class="ed-regla" id="ed-regla" aria-hidden="true"></div>
     <div class="ed-tira" id="ed-tira">
      <div class="ed-miniaturas" id="ed-miniaturas"></div>
      <div class="ed-sombra" id="ed-sombra-a"></div><div class="ed-sombra" id="ed-sombra-b"></div>
      <div class="ed-region" id="ed-region">
       <span class="ed-asa" id="ed-asa-inicio" role="slider" tabindex="0" aria-label="Inicio de la selección" data-asa="inicio"></span>
       <span class="ed-asa ed-asa-fin" id="ed-asa-fin" role="slider" tabindex="0" aria-label="Fin de la selección" data-asa="fin"></span>
      </div>
      <div class="ed-cursor" id="ed-cursor"></div>
     </div>
     <div class="ed-pistas" id="ed-pistas" ${e.pistas?'':'hidden'}></div>
    </div>
    <div class="ed-panel">
     <fieldset class="ed-seleccion"><legend>Selección</legend>
      <label>Inicio<input id="ed-inicio" inputmode="decimal" autocomplete="off" aria-describedby="ed-formato"></label>
      <label>Fin<input id="ed-fin" inputmode="decimal" autocomplete="off" aria-describedby="ed-formato"></label>
      <small id="ed-formato">mm:ss:cc, con cc de 00 a 29 cuadros, o segundos.</small>
      <div class="ed-acciones">${boton('edSubtituloNuevo','Añadir subtítulo','secondary','mas')}${boton('edRestaurarTramo','Restaurar este tramo…','secondary','historial')}</div>
     </fieldset>
     <section class="ed-clip" id="ed-clip" aria-label="Clip seleccionado"></section>
    </div>
    <div class="ed-peticion"><label for="ed-instruccion" id="ed-rotulo"></label>
     <textarea id="ed-instruccion" rows="2" placeholder="Describe el cambio para este tramo" aria-describedby="ed-ayuda-instruccion"></textarea>
     <div class="ed-acciones"><small id="ed-ayuda-instruccion">Prueba «Baja la música al 30 %». Ctrl+Intro aplica el cambio aquí.</small>
      ${d.soloEditor?boton('edPedir','Enviar a mi agente','primary','magia'):''}
      ${boton('edInstruir',d.soloEditor?'Aplicar aquí':'Aplicar instrucción',d.soloEditor?'secondary':'primary','check')}</div>
     <div id="ed-respuesta" class="ed-respuesta" aria-live="polite"></div>${analisis.html}</div>
   </div>`
   el('ed-instruccion').value=e.texto
   analisis.conectar()
   el('ed-instruccion').oninput=x=>{e.texto=x.target.value;e.respuesta=null;pintarRespuesta()}
   el('ed-instruccion').onkeydown=x=>{
    if(x.key==='Enter'&&(x.ctrlKey||x.metaKey)){x.preventDefault();raiz.querySelector('[data-do=edInstruir]').click()}
   }
   conectarLinea()
  }
  if(d.soloEditor){
   for(const b of raiz.querySelectorAll('.titulo-vista .ed-acciones button')){
    b.title=b.textContent.trim()
    b.setAttribute('aria-label',b.title)
   }
  }
  el('ed-importar').onclick=()=>el('ed-archivo').click()
  el('ed-archivo').onchange=x=>{const archivos=[...x.target.files];x.target.value='';d.ejecutar(()=>importar(archivos))}
  refrescar()
 }
 function detalle(){
  const vacio=d.soloEditor?(d.borrador()?'Borrador visual':'Sin clips'):'Sin montaje'
  el('ed-detalle').textContent=m()?`${codigo(total())} · ${m().pistas.length} pistas · versión ${p().revision}`:`${vacio} · Versión ${p().revision}`
 }
 function refrescar(){
  if(!raiz?.isConnected)return
  detalle()
  raiz.querySelector('[data-do=edDeshacer]').disabled=!e.deshacer.length
  raiz.querySelector('[data-do=edRehacer]').disabled=!e.rehacer.length
  if(!m())return
  pintarRegla();pintarTira();pintarPistas();pintarSeleccion();pintarClip();pintarTrabajos();pintarRespuesta()
 }
 function pedidoActual(){
  const {proyecto,revision}=p()
  return {proyecto,revision,instruccion:e.texto,inicio:e.sel.inicio,fin:e.sel.fin}
 }
 function coincide(pedido){
  const actual=pedidoActual()
  return pedido&&Object.keys(actual).every(k=>actual[k]===pedido[k])
 }
 function pintarRespuesta(){
  const caja=el('ed-respuesta'),r=e.respuesta
  if(!caja)return
  if(!r){caja.innerHTML='';delete caja.dataset.estado;return}
  const lista=(titulo,items)=>items.length?`<strong>${titulo}</strong><ul>${items.map(x=>`<li>${esc(x)}</li>`).join('')}</ul>`:''
  caja.dataset.estado=r.aplicado?'aplicado':r.estado
  caja.innerHTML=r.estado==='pregunta'?`<p><strong>Necesito un dato.</strong> ${esc(r.pregunta)}</p>`:
   (r.aplicado?lista('Aplicado',r.hechos):lista('Puedo aplicar',r.hechos))+lista('Pendiente',r.pendientes)+lista('Notas',r.notas)+
   (r.estado==='confirmar'&&!r.aplicado?`<p>Si aplicas solo lo posible, lo pendiente no cambia.</p>${boton('edInstruir','Aplicar solo lo posible','tint','check','parcial')}`:'')+
   (r.estado==='nada'&&!r.pendientes.length?'<p>No hay cambios que aplicar.</p>':'')
 }

 // ── Línea de tiempo ───────────────────────────────
 function pintarRegla(){
  const t=total(),marcas=[0,.25,.5,.75,1]
  el('ed-regla').innerHTML=marcas.map(x=>`<span style="left:${x*100}%">${codigo(Math.round(t*x)).slice(0,5)}</span>`).join('')
 }
 function pintarTira(){
  const caja=el('ed-miniaturas')
  if(!tira.length){caja.innerHTML='';return}
  caja.innerHTML=tira.map(x=>x.url?`<img src="${esc(x.url)}" alt="" loading="lazy" data-intentos="0">`:'<span class="ed-sin-imagen"></span>').join('')
  for(const img of caja.querySelectorAll('img'))img.onerror=()=>{
   // La miniatura se prepara en segundo plano tras importar: se vuelve a pedir unas veces.
   const n=+img.dataset.intentos+1
   img.dataset.intentos=n
   if(n<12)setTimeout(()=>{if(img.isConnected)img.src=img.src.split('?')[0]+'?'+n},1500)
   else img.replaceWith(Object.assign(document.createElement('span'),{className:'ed-sin-imagen'}))
  }
 }
 function pintarPistas(){
  const caja=el('ed-pistas')
  caja.innerHTML=m().pistas.map(pista=>`<div class="ed-fila" data-pista="${esc(pista.id)}">
   <span class="ed-nombre">${esc(pista.nombre)}</span>
   <div class="ed-carril" data-carril="${esc(pista.id)}">${pista.clips.map(c=>{
    const texto=c.texto??nombreRecurso(c.recurso)
    const etiqueta=`${pista.nombre}: ${texto}, de ${codigo(c.posicion)} a ${codigo(fin(c))}`
    return `<button class="ed-bloque ed-${pista.tipo}" data-do="edClip" data-id="${esc(c.id)}" aria-pressed="${c.id===e.clip}"
     style="left:${pct(c.posicion)};width:${pct(largo(c))}" aria-label="${esc(etiqueta)}" title="${esc(etiqueta)}"><span>${esc(texto)}</span></button>`
   }).join('')}${m().transiciones.filter(t=>t.pista===pista.id).map(t=>{
    const x=t.a?fin(clipDe(t.a).c):clipDe(t.b).c.posicion
    return `<span class="ed-transicion" style="left:${pct(x)}" title="${t.tipo==='disolucion'?'Disolución':'Fundido a negro'}"></span>`
   }).join('')}</div></div>`).join('')
 }
 function pintarSeleccion(){
  analisis.estimar()
  if(e.respuesta?.pedido&&!coincide(e.respuesta.pedido)){e.respuesta=null;pintarRespuesta()}
  const {inicio,fin:final}=e.sel
  el('ed-region').style.left=pct(inicio)
  el('ed-region').style.width=pct(final-inicio)
  el('ed-sombra-a').style.width=pct(inicio)
  el('ed-sombra-b').style.width=pct(total()-final)
  el('ed-cursor').style.left=pct(e.cursor)
  for(const [id,valor,min,max] of [['ed-asa-inicio',inicio,0,final-1],['ed-asa-fin',final,inicio+1,total()]]){
   const a=el(id)
   a.setAttribute('aria-valuemin',min);a.setAttribute('aria-valuemax',max)
   a.setAttribute('aria-valuenow',valor);a.setAttribute('aria-valuetext',codigo(valor))
  }
  for(const [id,valor] of [['ed-inicio',inicio],['ed-fin',final]])if(document.activeElement!==el(id))el(id).value=codigo(valor)
  el('ed-rotulo').textContent=`Selección ${codigo(inicio)} – ${codigo(final)} · ${segundos(final-inicio)}`
  el('ed-tiempo').textContent=codigo(e.cursor)+' / '+codigo(total())
  const cerca=tira.filter(x=>x.posicion<=e.cursor).at(-1)
  const cuadro=el('ed-cuadro')
  if(cerca?.url&&cuadro.getAttribute('src')!==cerca.url)cuadro.src=cerca.url
  cuadro.alt='Imagen del montaje en '+codigo(e.cursor)
 }
 function pintarClip(){
  const caja=el('ed-clip'),x=e.clip&&clipDe(e.clip)
  if(!x){caja.innerHTML='<h2>Clip</h2><p>Despliega las pistas y elige un clip para dividirlo, moverlo, recortarlo, ajustar su volumen o añadir una transición.</p>';return}
  const {pista,c}=x,vinculado=m().vinculos.some(v=>v.clips.includes(c.id))
  const siguiente=pista.clips.find(k=>k.posicion===fin(c))
  const herramientas=[boton('edDividir','Dividir en el cursor','secondary','tijeras',c.id),
   boton('edMover','Mover al cursor','secondary','der',c.id),
   boton('edRecortar','Ajustar a la selección','secondary','editar',c.id),
   boton('edEliminar','Eliminar','secondary','borrar',c.id)]
  if(pista.tipo==='video'){
   if(siguiente)herramientas.push(boton('edDisolver','Disolución con el siguiente','tint','magia',c.id))
   herramientas.push(boton('edNegro','Fundido a negro al final','tint','magia',c.id))
  }
  if(vinculado)herramientas.push(boton('edDesvincular','Desvincular','secondary','',c.id))
  const quitar=m().transiciones.filter(t=>t.a===c.id||t.b===c.id).map(t=>boton('edQuitarTransicion',
   `Quitar ${t.tipo==='disolucion'?'disolución':'fundido'} ${t.a===c.id?'al final':'al inicio'}`,'secondary','cerrar',t.id))
  caja.innerHTML=`<h2>${esc(pista.nombre)} · ${esc(c.texto??nombreRecurso(c.recurso))}</h2>
   <p>${codigo(c.posicion)} – ${codigo(fin(c))} · ${segundos(largo(c))}${c.recurso?` · desde ${codigo(c.entrada)} del original`:''}${vinculado?' · vinculado':''}</p>
   ${pista.tipo==='audio'?`<label class="ed-volumen">Volumen<input type="range" id="ed-volumen" min="0" max="200" step="5" value="${Math.round((c.volumen??1)*100)}"
    aria-valuetext="${Math.round((c.volumen??1)*100)} %"><output for="ed-volumen" id="ed-volumen-valor">${Math.round((c.volumen??1)*100)} %</output></label>${boton('edVolumen','Aplicar volumen','tint','sonido',c.id)}`:''}
   ${pista.tipo==='subtitulos'?`<label>Texto<input id="ed-texto-subtitulo" maxlength="300" value="${esc(c.texto)}"></label>${boton('edGuardarSubtitulo','Guardar subtítulo','tint','check',c.id)}`:''}
   <div class="ed-acciones">${herramientas.join('')}${quitar.join('')}</div>`
  const vol=el('ed-volumen')
  if(vol)vol.oninput=()=>{el('ed-volumen-valor').textContent=vol.value+' %';vol.setAttribute('aria-valuetext',vol.value+' %')}
 }
 function pintarTrabajos(){
  const estado=el('ed-estado')
  if(!estado)return
  const enCurso=trabajos.find(t=>['espera','montaje'].includes(t.estado))
  const vigente=trabajos.filter(t=>t.revision===p().revision)
  const previa=vigente.find(t=>t.trabajo===e.previa)??(d.soloEditor? vigente.find(t=>t.estado==='listo'):null)
  if(enCurso)estado.textContent=`${enCurso.tipo==='previa'?'Preparando la vista previa':'Exportando el montaje'} · ${enCurso.avance} %`
  else if(previa?.estado==='fallido')estado.textContent=previa.fase
  else estado.textContent=e.avisos.join(' ')
  const video=el('ed-video')
  if(d.soloEditor&&video.dataset.trabajo&&!vigente.some(t=>t.trabajo===video.dataset.trabajo)){
   video.pause()
   video.removeAttribute('src')
   delete video.dataset.trabajo
   video.hidden=true
   el('ed-cuadro').hidden=false
  }
  if(previa?.estado==='listo'&&video.dataset.trabajo!==previa.trabajo){
   video.dataset.trabajo=previa.trabajo
   video.src=previa.mp4
   video.hidden=false
   el('ed-cuadro').hidden=true
   if(previa.trabajo===e.previa)video.play().catch(()=>{})
  }
 }

 // ── Selección con puntero y teclado ───────────────
 function conectarLinea(){
  const tiraEl=el('ed-tira')
  const cuadroEn=x=>{
   const r=tiraEl.getBoundingClientRect()
   return Math.max(0,Math.min(total(),Math.round((x-r.left)/r.width*total())))
  }
  tiraEl.onpointerdown=ev=>{
   if(ev.button!==0)return
   const asa=ev.target.dataset?.asa
   arrastre={asa,ancla:cuadroEn(ev.clientX),x:ev.clientX,movido:false}
   tiraEl.setPointerCapture(ev.pointerId)
   if(asa)ev.target.focus()
   ev.preventDefault()
  }
  tiraEl.onpointermove=ev=>{
   if(!arrastre)return
   if(Math.abs(ev.clientX-arrastre.x)>3)arrastre.movido=true
   if(!arrastre.movido)return
   const n=cuadroEn(ev.clientX)
   if(arrastre.asa==='inicio')e.sel.inicio=Math.min(n,e.sel.fin-1)
   else if(arrastre.asa==='fin')e.sel.fin=Math.max(n,e.sel.inicio+1)
   else e.sel={inicio:Math.min(arrastre.ancla,n),fin:Math.max(arrastre.ancla+1,n)}
   e.cursor=e.sel.inicio
   pintarSeleccion()
  }
  tiraEl.onpointerup=ev=>{
   if(arrastre&&!arrastre.movido&&!arrastre.asa){e.cursor=Math.min(cuadroEn(ev.clientX),total()-1);pintarSeleccion()}
   arrastre=null
  }
  for(const a of raiz.querySelectorAll('[data-asa]'))a.onkeydown=ev=>{
   const paso={ArrowLeft:-fps,ArrowRight:fps,ArrowDown:-fps,ArrowUp:fps,PageDown:-10*fps,PageUp:10*fps}[ev.key]
   const lado=a.dataset.asa
   let n=lado==='inicio'?e.sel.inicio:e.sel.fin
   if(paso)n+=ev.shiftKey?Math.sign(paso):paso
   else if(ev.key==='Home')n=0
   else if(ev.key==='End')n=total()
   else return
   ev.preventDefault()
   if(lado==='inicio')e.sel.inicio=Math.max(0,Math.min(n,e.sel.fin-1))
   else e.sel.fin=Math.min(total(),Math.max(n,e.sel.inicio+1))
   e.cursor=e.sel.inicio
   pintarSeleccion()
  }
  for(const [id,lado] of [['ed-inicio','inicio'],['ed-fin','fin']])el(id).onchange=ev=>d.ejecutar(async()=>{
   try{
    const n=leerTiempo(ev.target.value),largoActual=e.sel.fin-e.sel.inicio
    const sel={...e.sel,[lado]:n}
    // Si un extremo cruza al otro, el otro se desplaza y la selección conserva su duración.
    if(lado==='inicio'&&sel.fin<=sel.inicio)sel.fin=Math.min(total(),sel.inicio+largoActual)
    if(lado==='fin'&&sel.fin<=sel.inicio)sel.inicio=Math.max(0,sel.fin-largoActual)
    if(sel.inicio<0||sel.fin>total()||sel.fin<=sel.inicio)throw Error(`Elige un tramo entre 00:00:00 y ${codigo(total())}.`)
    e.sel=sel
    e.cursor=sel.inicio
   }finally{pintarSeleccion()}
  })
  el('ed-pistas').onclick=ev=>{
   const carril=ev.target.closest('.ed-carril')
   if(!carril||ev.target.closest('button'))return
   const r=carril.getBoundingClientRect()
   e.cursor=Math.max(0,Math.min(total()-1,Math.round((ev.clientX-r.left)/r.width*total())))
   pintarSeleccion()
  }
 }

 // ── Datos ─────────────────────────────────────────
 async function cargar(){
  const v=p()
  const [lista,estado]=await Promise.all([api('recursos',{proyecto:v.proyecto}),api('estado-montaje',{proyecto:v.proyecto})])
  if(p()!==v||!el('ed-detalle'))return
  recursos=new Map(lista.map(r=>[r.recurso,r]))
  trabajos=estado
  if(m()){
   const cada=Math.max(fps,Math.ceil(total()/48/fps)*fps)
   const [miniaturas,plan]=await Promise.all([api('miniaturas-montaje',{proyecto:v.proyecto,revision:v.revision,cada}),
    api('plan-montaje',{proyecto:v.proyecto,revision:v.revision})])
   if(p()!==v||!el('ed-detalle'))return
   tira=miniaturas
   e.avisos=plan.avisos
  }
  if(p()!==v||!raiz?.isConnected)return
  refrescar()
  if(el('ed-analisis')?.open)await analisis.cargar()
  sondear()
 }
 async function actualizarTrabajos(){
  const v=p()
  if(!v?.contexto.montaje||!el('ed-estado'))return
  const lista=await api('estado-montaje',{proyecto:v.proyecto})
  if(p()!==v||!el('ed-estado'))return
  trabajos=lista
  pintarTrabajos()
  sondear()
 }
 function sondear(){
  clearTimeout(sondeo)
  if(!trabajos.some(t=>['espera','montaje'].includes(t.estado)))return
  sondeo=setTimeout(()=>d.ejecutar(async()=>{
   if(!raiz?.isConnected||raiz.hidden)return
   const antes=trabajos.filter(t=>t.estado!=='listo').map(t=>t.trabajo)
   trabajos=await api('estado-montaje',{proyecto:p().proyecto})
   for(const t of trabajos)if(antes.includes(t.trabajo)&&t.estado==='listo'&&t.tipo==='exportacion')
    notificar('Montaje exportado. Descárgalo en Versiones y exportaciones.')
   pintarTrabajos()
   sondear()
  }),1000)
 }
 async function editar(operacion,{historial=true}={}){
  await d.guardar()
  const v=p()
  const r=await api('editar-montaje',{proyecto:v.proyecto,revision:v.revision,operacion})
  if(historial){e.deshacer.push(v.revision);e.rehacer=[]}
  d.montar(r.proyecto,d.indice())
  return r.clips
 }
 async function importar(archivos){
  for(const archivo of archivos){
   notificar('Importando '+archivo.name+'…')
   const v=p()
   const r=await subirArchivo(archivo,v.proyecto,notificar)
   if(p().proyecto!==v.proyecto)throw Error('Vuelve al proyecto original para usar el archivo importado.')
   recursos.set(r.recurso,r)
   await editar({tipo:'agregar',recurso:r.recurso})
  }
  if(archivos.length)notificar(archivos.length===1?'Archivo añadido al montaje':archivos.length+' archivos añadidos al montaje')
 }
 const restaurar=async(revision,historial=false)=>{
  const actual=p().revision
  await editar({tipo:'restaurar',revision},{historial})
  return actual
 }
 const exigirCursorEn=c=>{
  if(!(c.posicion<e.cursor&&e.cursor<fin(c)))throw Error('Coloca el cursor dentro del clip para dividirlo.')
 }

 const acciones={
  ...analisis.acciones,
  editor:()=>d.seccion('editor'),
  async edPedir(){
   const tramo=pedidoActual()
   const mensaje=tramo.instruccion.trim()
   if(!mensaje)throw Error('Describe el cambio que quieres pedir.')
   const datos=await api('estado-produccion',{proyecto:tramo.proyecto})
   if(!datos.presupuesto.compartido)throw Error('Comparte este proyecto desde el botón MCP antes de enviar un pedido.')
   if(!coincide(tramo)||datos.revision!==tramo.revision)throw Error('El montaje cambió. Revisa el tramo seleccionado.')
   await api('crear-pedido-agente',{proyecto:tramo.proyecto,seccion:'editor',mensaje,
    objetivo:{campo:'montaje',tramo:{inicio:tramo.inicio,fin:tramo.fin,revision:tramo.revision}}})
   if(coincide(tramo)&&el('ed-instruccion')){
    el('ed-instruccion').value=e.texto=''
    e.respuesta=null
    pintarRespuesta()
   }
   notificar('Pedido enviado. Tu agente podrá leerlo cuando consulte el proyecto.')
  },
  edPistas(){
   e.pistas=!e.pistas
   const b=el('ed-pistas-btn')
   el('ed-pistas').hidden=!e.pistas
   raiz.querySelector('.ed').classList.toggle('expandido',e.pistas)
   b.setAttribute('aria-expanded',String(e.pistas))
   b.textContent=e.pistas?'Ocultar pistas':'Mostrar pistas'
  },
  edClip(id){
   e.clip=e.clip===id?null:id
   const x=clipDe(id)
   if(e.clip&&x)e.cursor=Math.min(Math.max(e.cursor,x.c.posicion),fin(x.c)-1)
   pintarPistas();pintarSeleccion();pintarClip()
   raiz.querySelector(`[data-do=edClip][data-id="${CSS.escape(id)}"]`)?.focus()
  },
  async edDesdeRender(){await d.guardar();const r=await api('montaje-desde-render',{proyecto:p().proyecto,revision:p().revision});d.montar(r.proyecto,d.indice())},
  async edDividir(id){exigirCursorEn(clipDe(id).c);await editar({tipo:'dividir',clip:id,cuadro:e.cursor})},
  edMover:id=>editar({tipo:'mover',clip:id,posicion:e.cursor}),
  edRecortar:id=>editar({tipo:'recortar',clip:id,inicio:e.sel.inicio,fin:e.sel.fin}),
  async edEliminar(id){await editar({tipo:'eliminar',clip:id});e.clip=null;pintarClip()},
  edVolumen:id=>editar({tipo:'volumen',clip:id,valor:+el('ed-volumen').value/100}),
  edGuardarSubtitulo:id=>editar({tipo:'subtitulo',clip:id,texto:el('ed-texto-subtitulo').value}),
  edDesvincular:id=>editar({tipo:'desvincular',clip:id}),
  edQuitarTransicion:id=>editar({tipo:'quitarTransicion',transicion:id}),
  edDisolver(id){
   const {pista,c}=clipDe(id),b=pista.clips.find(k=>k.posicion===fin(c))
   return editar({tipo:'transicion',pista:pista.id,a:c.id,b:b.id,efecto:'disolucion',duracion:Math.min(fps,largo(c),largo(b))})
  },
  edNegro(id){
   const {pista,c}=clipDe(id)
   return editar({tipo:'transicion',pista:pista.id,a:c.id,efecto:'negro',duracion:Math.min(fps,largo(c))})
  },
  edSubtituloNuevo(){
   d.abrir('subtitulo','Añadir subtítulo',`<p>Se mostrará de ${codigo(e.sel.inicio)} a ${codigo(e.sel.fin)}.</p>
    <label>Texto<textarea id="ed-subtitulo-nuevo" rows="2" maxlength="300"></textarea></label>
    <div class="acciones">${boton('cerrar','Cancelar')}${boton('edCrearSubtitulo','Añadir','primary','check')}</div>`)
   el('ed-subtitulo-nuevo').focus()
  },
  async edCrearSubtitulo(){
   await editar({tipo:'subtitulo',posicion:e.sel.inicio,duracion:e.sel.fin-e.sel.inicio,texto:el('ed-subtitulo-nuevo').value})
   d.cerrar();notificar('Subtítulo añadido')
  },
  edRestaurarTramo(){
   const n=p().revision
   if(n<2)throw Error('Todavía no hay versiones anteriores.')
   const versiones=Array.from({length:Math.min(n-1,50)},(_,i)=>n-1-i)
   d.abrir('tramo',`Restaurar ${codigo(e.sel.inicio)} – ${codigo(e.sel.fin)}`,`<p>Trae solo este tramo de una versión anterior. Fuera del tramo y en las pistas que no marques, nada cambia. Se crea una versión nueva.</p>
    <label>Versión<select id="ed-version">${versiones.map(v=>`<option value="${v}">Versión ${v}</option>`).join('')}</select></label>
    <fieldset class="ed-marcas"><legend>Pistas</legend>${m().pistas.map(x=>`<label><input type="checkbox" name="ed-pista" value="${esc(x.id)}" ${x.tipo==='video'?'checked':''}>${esc(x.nombre)}</label>`).join('')}</fieldset>
    <div class="acciones">${boton('cerrar','Cancelar')}${boton('edAplicarTramo','Restaurar el tramo','primary','historial')}</div>`)
  },
  async edAplicarTramo(){
   const pistas=[...document.querySelectorAll('[name=ed-pista]:checked')].map(x=>x.value)
   if(!pistas.length)throw Error('Elige al menos una pista.')
   await editar({tipo:'restaurar',revision:+el('ed-version').value,inicio:e.sel.inicio,fin:e.sel.fin,pistas})
   d.cerrar();notificar('Tramo restaurado. Puedes deshacerlo.')
  },
  async edRestaurarVersion(id){
   await d.guardar()
   if(proyecto!==p().proyecto)reiniciar()
   e.deshacer.push(p().revision);e.rehacer=[]
   await restaurar(+id)
   notificar('Montaje de la versión '+id+' restaurado. Puedes deshacerlo en el Editor.')
  },
  async edDeshacer(){
   const v=e.deshacer.pop()
   if(!v)return
   e.rehacer.push(await restaurar(v))
   refrescar()
  },
  async edRehacer(){
   const v=e.rehacer.pop()
   if(!v)return
   e.deshacer.push(await restaurar(v))
   refrescar()
  },
  async edInstruir(id){
   await d.guardar()
   const v=p(),parcial=id==='parcial'
   const pedido=parcial?e.respuesta?.pedido:pedidoActual()
   if(!coincide(pedido))throw Error('Cambió la instrucción, la selección o la versión. Revisa de nuevo el cambio.')
   const r=await api('instruir-montaje',{...pedido,parcial})
   const {proyecto:nuevo,...respuesta}=r
   if(!r.aplicado&&!coincide(pedido))return
   if(!r.aplicado&&r.estado==='confirmar')respuesta.pedido=pedido
   e.respuesta=respuesta
   if(r.aplicado){
    e.deshacer.push(v.revision);e.rehacer=[]
    d.montar(nuevo,d.indice())
    notificar('Instrucción aplicada. Puedes deshacerla.')
   }else{
    if(r.estado==='nada'&&r.intervalo){e.sel=r.intervalo;e.cursor=e.sel.inicio;pintarSeleccion()}
    pintarRespuesta()
    if(r.pendientes.length)analisis.sugerir(r.pendientes[0].split('»')[0])
   }
  },
  async edPrevia(){
   await d.guardar()
   const r=await api('previa-montaje',{proyecto:p().proyecto,revision:p().revision,inicio:e.sel.inicio,fin:e.sel.fin})
   e.previa=r.trabajo
   trabajos=await api('estado-montaje',{proyecto:p().proyecto})
   el('ed-video').dataset.trabajo=''
   pintarTrabajos();sondear()
  },
  async edExportar(){
   await d.guardar()
   const r=await api('exportar-montaje',{proyecto:p().proyecto,revision:p().revision})
   trabajos=await api('estado-montaje',{proyecto:p().proyecto})
   notificar(r.estado==='listo'?'Esta versión ya está exportada. Descárgala en Versiones y exportaciones.':'Exportando el montaje…')
   pintarTrabajos();sondear()
  }
 }
 return {
  vista,acciones,detalle,actualizarTrabajos,seleccion:()=>m()&&e.sel?pedidoActual():null,
  // Atajos de teclado de la sección, fuera de los campos de texto.
  atajo(ev){
   if(ev.target.closest?.('input,textarea,select,[contenteditable]'))return null
   const z=ev.key.toLowerCase()==='z',y=ev.key.toLowerCase()==='y'
   if(!(ev.ctrlKey||ev.metaKey))return null
   if(z&&!ev.shiftKey)return 'edDeshacer'
   if(y||(z&&ev.shiftKey))return 'edRehacer'
   return null
  },
  trabajos:()=>trabajos
 }
}
