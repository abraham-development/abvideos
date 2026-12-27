import {separar} from './modelo.js'
import {encuadres} from './plantillas.js'
import {codigo} from './produccion.js'
import {fps} from './montaje.js'

const movimientos=Object.fromEntries(Object.entries(encuadres.movimientos).map(([id,[nombre]])=>[nombre,id]))
const ritmos={'Pausado':-2,'Normal':-1,'Ágil':0,'Rápido':1}
const interruptor={Activar:true,Desactivar:false}
const instrucciones=['Suaviza todos los cortes','Fundido a negro al final','Baja la música al 30 %','Baja la música al 50 %','Silencia la música','Silencia la voz']

// La IA propone un valor. El estudio fija el destino y conserva el resto del proyecto.
function destino(d){
 const p=d.proyecto(),c=p.contexto,i=d.indice(),s=p.escenas[i],a=c.planos[s.id],campos={}
 switch(d.pagina()){
 case 'escenas':{
  const g=c.grupos?.find(x=>x.id===a.grupo)
  const grupo=g?p.escenas.filter(x=>c.planos[x.id].grupo===g.id):[s]
  function incluir(lista,nombre){
   const ids=new Set(lista.map(x=>x.id)),planos=lista.map(x=>c.planos[x.id])
   campos[nombre+' · Tema visual']={campo:'descripcion',antes:lista.map(x=>x.descripcion).join('\n'),
    ejemplo:'Cambia el ambiente a un puerto al amanecer',nota:'El tema se usará en las indicaciones visuales. Se conservan las acciones de cada toma y los videos existentes.',
    aplicar(q,t){for(const x of q.escenas)if(ids.has(x.id))x.descripcion=t}}
   if(planos.every(x=>x.tomas?.length))campos[nombre+' · Cámara']={campo:'movimiento',
    antes:planos.map(x=>x.tomas.map(t=>encuadres.movimientos[t.movimiento][0]).join(' → ')).join('\n'),
    opciones:Object.keys(movimientos),ejemplo:'Acerca lentamente la cámara',nota:'El movimiento se aplicará a todas las tomas del alcance elegido.',
    aplicar(q,t){for(const id of ids)for(const toma of q.contexto.planos[id].tomas)toma.movimiento=movimientos[t]}}
  }
  incluir([s],g?'Clip '+codigo(s.id):'Escena '+(i+1))
  if(grupo.length>1)incluir(grupo,'Escena completa ('+grupo.length+' clips)')
  return {titulo:g?.titulo||a.nombre,campos}
 }
 case 'guion':{
  const j=Number(document.querySelector('[data-salto][aria-current]')?.dataset.salto??i)
  const t=d.el('s'+j),texto=t.value,parcial=t.selectionStart!==t.selectionEnd
  const inicio=parcial?t.selectionStart:0,fin=parcial?t.selectionEnd:texto.length
  campos[parcial?'Fragmento seleccionado':'Narración completa del clip']={campo:'guion',antes:texto.slice(inicio,fin),maximo:2200,
   nota:parcial?'Solo se reemplazará el fragmento marcado.':'Selecciona palabras antes de abrir el Agente para cambiar solo esa parte.',
   ejemplo:'Resalta la emoción sin alargar el texto',
   aplicar(q,v){q.escenas[j].frases=separar(texto.slice(0,inicio)+v+texto.slice(fin))}}
  return {titulo:c.planos[p.escenas[j].id].nombre,indice:j,inicio,fin,campos}
 }
 case 'personajes':{
  const id=document.querySelector('.biblioteca [aria-pressed=true]')?.dataset.id
  const persona=c.personajes.find(x=>x.id===id)
  if(!persona)throw Error('Crea o selecciona una ficha de personaje para trabajar con el Agente.')
  for(const [k,nombre,maximo] of [['descripcion','Rasgos',900],['vestuario','Vestuario',500],['voz','Voz',300]]){
   campos[nombre]={campo:k==='descripcion'?'rasgos':k,antes:persona[k]||'',maximo,ejemplo:'Dale un estilo más aventurero',
    aplicar(q,t){q.contexto.personajes.find(x=>x.id===id)[k]=t}}
  }
  return {titulo:persona.nombre,id,campos}
 }
 case 'audio':{
  for(const [campo,nombre,valores] of [['ritmo','Ritmo de lectura',ritmos],['musica','Música',interruptor],['subtitulos','Subtítulos',interruptor]]){
   campos[nombre]={campo,antes:Object.keys(valores).find(x=>valores[x]===c[campo]),opciones:Object.keys(valores),
    ejemplo:campo==='ritmo'?'Quiero una lectura más pausada':'Activa esta opción',aplicar(q,t){q.contexto[campo]=valores[t]}}
  }
  return {titulo:'Todo el proyecto',campos}
 }
 case 'editor':{
  const tramo=d.editor.seleccion()
  if(!tramo||tramo.fin<=tramo.inicio||!d.el('ed-instruccion'))throw Error('Importa un video o abre un montaje y selecciona un tramo en la línea de tiempo.')
  const tiempo=n=>(n/fps).toFixed(2)+' s'
  const titulo=tiempo(tramo.inicio)+' – '+tiempo(tramo.fin)
  campos['Tramo seleccionado']={campo:'montaje',antes:titulo,opciones:instrucciones,
   nota:'Puedes suavizar cortes, fundir a negro o ajustar el audio. El Editor comprobará la operación.',ejemplo:'Quiero una transición suave entre estos clips'}
  return {titulo,tramo,campos}
 }
 }
}

export function crearAsistencia(d){
 const {el,esc}=d,boton=el('pedir-ayuda'),panel=el('asistencia')
 let sesion=0
 function cerrar(){
  sesion++
  panel.hidden=true
  panel.replaceChildren()
  boton.setAttribute('aria-expanded','false')
 }
 function verificar(){
  if(d.pendiente())throw Error('Guarda o descarta los cambios de la ficha para continuar.')
 }
 const opciones=lista=>lista.map(x=>`<option>${esc(x)}</option>`).join('')
 boton.onclick=async()=>{
  if(!panel.hidden)return cerrar()
  const turno=++sesion,p=d.proyecto(),pagina=d.pagina()
  panel.hidden=false
  boton.setAttribute('aria-expanded','true')
  panel.textContent='Preparando la selección…'
  panel.scrollIntoView({block:'nearest'})
  try{
   verificar()
   await d.guardar()
   if(sesion!==turno)return
   const objetivo=destino(d),marca=JSON.stringify(objetivo),revision=p.revision
   if(sesion!==turno)return
   const nombre=document.querySelector('nav [aria-current]').textContent.trim()
   panel.innerHTML=`<div class="fila-ia"><strong>Pedir a tu agente › ${esc(nombre)}</strong><span>${esc(objetivo.titulo)}</span>
    <button type="button" class="link push" id="salir-edicion">Cerrar</button></div>
    <label>Elemento seleccionado<select id="campo-ia">${opciones(Object.keys(objetivo.campos))}</select></label>
    <blockquote id="original-ia"></blockquote><small id="nota-ia"></small>
    <div id="consulta-ia">
     <textarea id="pedido-ia" rows="2" maxlength="1400" aria-label="Cambio que quieres pedir a Codex o Claude Code"></textarea>
     <div class="fila-ia">
      <button type="button" class="primary" id="proponer-ia">Enviar pedido a mi agente</button>
      <button type="button" class="secondary" id="copiar-pedido-ia">Copiar instrucción</button>
     </div>
    </div>
    <p role="status" id="aviso-ia"></p>
    <details id="revision-ia"><summary>Editar manualmente aquí</summary><div id="valor-ia"></div>
     <button type="button" class="primary" id="aplicar-ia">Aplicar cambio</button></details>`
   el('salir-edicion').onclick=()=>{cerrar();boton.focus()}
   const campo=el('campo-ia'),aviso=el('aviso-ia'),pedir=el('proponer-ia'),copiar=el('copiar-pedido-ia'),aplicar=el('aplicar-ia')
   const revisionIA=el('revision-ia'),pedido=el('pedido-ia')
   const actual=()=>objetivo.campos[campo.value]
   function preparar(){
    const x=actual()
    el('original-ia').textContent=x.antes||'Sin contenido'
    el('nota-ia').textContent=x.nota||''
    pedido.placeholder=x.ejemplo
    aviso.textContent='El pedido queda en el buzón del proyecto para que Codex o Claude Code lo lea por MCP (leer_pedidos_usuario) o CLI.'
    revisionIA.open=false
    revisionIA.querySelector('summary').textContent='Editar manualmente aquí'
    el('valor-ia').innerHTML=x.opciones?`<select id="propuesta-ia" aria-label="Nuevo valor"><option value="">Elige una opción</option>${opciones(x.opciones)}</select>`:
     `<textarea aria-label="Texto de reemplazo" maxlength="${x.maximo||500}" id="propuesta-ia"></textarea>`
   }
   preparar()
   campo.onchange=preparar
   async function operar(fn){
    pedir.disabled=copiar.disabled=aplicar.disabled=campo.disabled=true
    try{
     verificar()
     await d.guardar()
     if(turno!==sesion||d.pagina()!==pagina||p!==d.proyecto()||p.revision!==revision||marca!==JSON.stringify(destino(d)))throw Error('Cambió la selección o el proyecto. Vuelve a abrir el panel.')
     await fn()
    }catch(e){aviso.textContent=e.message}
    finally{pedir.disabled=copiar.disabled=aplicar.disabled=campo.disabled=false}
   }
   function resumenObjetivo(x){
    return {titulo:objetivo.titulo,alcance:campo.value,campo:x.campo,
     ...(objetivo.id?{personaje:objetivo.id}:{}),
     ...(objetivo.indice!==undefined?{indice:objetivo.indice,inicio:objetivo.inicio,fin:objetivo.fin}:{}),
     ...(objetivo.tramo?{tramo:objetivo.tramo}:{}),
     ...(pagina==='escenas'?{clip:p.escenas[d.indice()]?.id}:{}),
     seleccion:(x.antes||'').slice(0,1200)}
   }
   pedir.onclick=()=>operar(async()=>{
    const texto=pedido.value.trim()
    if(!texto)throw Error('Escribe qué cambio quieres pedir a tu agente.')
    const x=actual()
    const r=await d.api('crear-pedido-agente',{proyecto:p.proyecto,seccion:pagina,objetivo:resumenObjetivo(x),mensaje:texto})
    if(r.estado)d.onEstadoExterno?.(r.estado)
    pedido.value=''
    aviso.textContent='Pedido enviado al buzón del proyecto. Tu agente externo puede leerlo con leer_pedidos_usuario y aplicar el cambio.'
   })
   copiar.onclick=()=>{
    const texto=pedido.value.trim()||'(escribe tu cambio aquí)'
    const x=actual()
    const info=resumenObjetivo(x)
    const msg=`Proyecto "${p.titulo}" (${p.proyecto}, rev ${p.revision}) · ${nombre} · ${info.alcance}${info.clip?' · clip '+info.clip:''}${info.tramo?' · tramo '+info.tramo.inicio+'-'+info.tramo.fin+' cuadros':''}:\nCambio pedido: ${texto}\nContenido actual: ${info.seleccion||'(vacío)'}`
    navigator.clipboard?.writeText(msg).then(()=>{aviso.textContent='Instrucción copiada. Pégala en Codex o Claude Code.'}).catch(()=>{aviso.textContent=msg})
   }
   aplicar.onclick=()=>operar(async()=>{
    const valor=el('propuesta-ia').value.trim(),x=actual()
    if(!valor||valor.length>(x.maximo||500)||(x.opciones&&!x.opciones.includes(valor)))throw Error('Revisa el nuevo valor antes de aplicarlo.')
    if(x.campo==='montaje'){
     const t=el('ed-instruccion')
     t.value=valor
     t.dispatchEvent(new Event('input'))
     await d.editor.acciones.edInstruir()
     cerrar()
    }else{
     await d.guardarEdicion(q=>x.aplicar(q,valor),objetivo.indice??d.indice())
     if(objetivo.id)d.mostrarPersona(objetivo.id)
    }
   })
  }catch(e){
   if(sesion===turno)panel.innerHTML=`<strong>Agente</strong><p role="status">${esc(e.message)}</p>`
  }
 }
 return {cerrar}
}
