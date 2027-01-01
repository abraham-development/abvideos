import {marcar,perfil as mostrarPerfil,iniciales} from './marco.js'
import {icon} from './iconos.js'
import {mostrarConexion,leerAgente} from './conectar-mcp.js'

if(document.body.dataset.rol==='administrador'){
 const caja=document.createElement('details')
 caja.className='invitacion'
 caja.innerHTML=`<summary>Invitar o recuperar acceso</summary>
 <form method="post">
 <label>Correo del invitado<input type="email" name="correo" required maxlength="254" placeholder="nombre@ejemplo.com"></label>
 <label><input type="checkbox" name="recuperar"> Recuperar una cuenta existente</label>
 <button class="primary">Generar enlace</button></form>
 <p>Válido por 72 horas y para un solo uso. Compártelo en privado. No se enviará ningún correo.</p>
 <div hidden><input aria-label="Enlace privado" readonly><button class="secondary">Copiar enlace</button></div>
 <p role="status"></p>`
 document.getElementById('resumen').after(caja)
 const f=caja.querySelector('form'),salida=caja.querySelector('div'),url=salida.querySelector('input')
 const aviso=caja.querySelector('[role=status]')
 const limpiar=()=>{url.value='';salida.hidden=true;aviso.textContent=''}
 f.oninput=limpiar
 caja.ontoggle=()=>{if(!caja.open)limpiar()}
 f.onsubmit=async e=>{
  e.preventDefault()
  const correo=f.elements.correo.value,recuperar=f.elements.recuperar.checked
  if(recuperar&&!confirm('Se cerrarán las sesiones de '+correo+' y se invalidará su contraseña actual. ¿Continuar?'))return
  limpiar()
  f.inert=true
  try{
   const r=await fetch('/api/acceso/invitar',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({correo,recuperar})})
   const dato=await r.json()
   if(!r.ok){aviso.textContent=dato.error;return}
   url.value=dato.url
   salida.hidden=false
  }catch{aviso.textContent='No se pudo confirmar la creación del enlace.'}
  finally{f.inert=false}
 }
 salida.querySelector('button').onclick=async()=>{
  try{await navigator.clipboard.writeText(url.value);aviso.textContent='Enlace copiado.'}
  catch{url.select();aviso.textContent='Copia el enlace seleccionado.'}
 }
}

const $=id=>document.getElementById(id)
const esc=s=>String(s??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const numero=n=>n.toLocaleString('es-419')
const fecha=t=>new Date(t).toLocaleString('es-PE',{timeZone:'America/Lima',dateStyle:'medium',timeStyle:'short'})
const pad=n=>String(n).padStart(2,'0')
const reloj=s=>pad(Math.floor(s/60))+':'+pad(Math.floor(s%60))
const plural=(n,uno,varios)=>numero(n)+' '+(n===1?uno:varios)
const secciones={proyectos:['Proyectos','carpeta'],videos:['Videos','video'],creditos:['Créditos','credito'],
 preferencias:['Preferencias','ajustes'],privacidad:['Privacidad y ayuda','llave']}
if(document.body.dataset.servidor)secciones.mcp=['Conectar agente','llave']
const roles={administrador:'Administrador',autor:'Autor',lector:'Lector'}
const ritmos=['Pausado','Normal','Ágil','Rápido']
const estados={listo:'Listo',espera:'En cola',montaje:'Montando',fallido:'No se completó',cancelado:'Cancelado'}
const signos={reserva:'−',consumo:'',liberacion:'+'}
const recursos={imagen:['imagen','imágenes'],voz:['voz','voces']}
const filtros={activos:'Activos',archivados:'Archivados',todos:'Todos'}
const modal=document.querySelector('dialog')
const boton=(accion,label,ico,id='',clase='secondary')=>`<button type="button" data-accion="${accion}" data-id="${id}" class="${clase}">${ico?icon(ico,17):''}${label}</button>`
const accionIcono=(accion,label,ico,id)=>`<button type="button" class="edit" data-accion="${accion}" data-id="${id}" aria-label="${esc(label)}" title="${esc(label)}">${icon(ico,16)}</button>`
const opcion=(valor,label,actual)=>`<option value="${valor}" ${valor===actual?'selected':''}>${esc(label)}</option>`
const leerSeccion=(hash=location.hash)=>{
 const id=hash.slice(1)
 if((id==='mcp-claude'||id==='mcp-codex')&&Object.hasOwn(secciones,'mcp'))return 'mcp'
 return Object.hasOwn(secciones,id)?id:'proyectos'
}
let datos,timer,poll,aceptar,enCurso=false,filtro='activos'
let seccion=leerSeccion(),agente=leerAgente(location.hash,location.search)
$('volver').insertAdjacentHTML('afterbegin',icon('izq',16))
$('crear').insertAdjacentHTML('afterbegin',icon('mas',17))

async function api(op,cuerpo={}){
 const r=await fetch('/api/'+op,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(cuerpo)})
 const data=await r.json().catch(()=>({}))
 if(!r.ok)throw Error(data.error||'No se pudo completar la operación.')
 return data
}
function alerta(e){
 const lugar=modal.open?$('errorLocal'):$('errorGeneral')
 lugar.textContent=e.message||'No se pudo conectar con el estudio local.'
 lugar.hidden=false
 lugar.scrollIntoView({block:'nearest'})
}
function aviso(m){
 clearTimeout(timer)
 $('mensaje').textContent=m
 timer=setTimeout(()=>$('mensaje').textContent='',3500)
}
async function ejecutar(fn,texto=''){
 if(enCurso)return
 enCurso=true
 $('errorGeneral').hidden=true
 try{
  await fn()
  if(modal.open)modal.close()
  await cargar()
  if(texto)aviso(texto)
 }catch(e){alerta(e)}finally{enCurso=false}
}
async function cargar(){
 clearTimeout(poll)
 datos=await api('cuenta')
 pintar()
 // Solo se consulta mientras un montaje avanza y nadie edita en un diálogo.
 if(seccion!=='mcp'&&datos.salidas.some(s=>['espera','montaje'].includes(s.estado)))
  poll=setTimeout(()=>{if(seccion!=='mcp'&&!modal.open&&!enCurso)cargar().catch(alerta)},2000)
}
const titulo=id=>datos.proyectos.find(p=>p.proyecto===id)?.titulo||'Proyecto'
function pintar(){
 const {saldo,proyectos,salidas,perfil,preferencias}=datos
 const nombre=preferencias.nombre||'Perfil local'
 $('iniciales').textContent=iniciales(preferencias.nombre)
 $('perfil').textContent=`${nombre} · ${roles[perfil.rol]} de ${perfil.organizacion}`
 mostrarPerfil(preferencias.nombre,perfil.rol)
 marcar(seccion)
 const archivados=proyectos.filter(p=>p.archivado).length
 const listos=salidas.filter(s=>s.estado==='listo')
 $('resumen').innerHTML=`<div class="metric"><b>Créditos disponibles</b><i>${icon('credito',19)}</i>
 <strong>${numero(saldo.disponible)} <small>de ${numero(saldo.inicial)}</small></strong>
 <progress aria-label="Créditos disponibles" max="${saldo.inicial||1}" value="${saldo.disponible}"></progress></div>
 <div class="metric"><b>Proyectos activos</b><i>${icon('carpeta',19)}</i><strong>${numero(proyectos.length-archivados)}</strong>
 <small>${plural(archivados,'archivado','archivados')}</small></div>
 <div class="metric"><b>Videos listos</b><i>${icon('video',19)}</i><strong>${numero(listos.length)}</strong>
 <small>${listos.length?'Último: '+fecha(listos[0].creado):'Exporta desde el estudio'}</small></div>`
 $('secciones').innerHTML=Object.entries(secciones).map(([k,[n,i]])=>`<button data-accion="ir" data-id="${k}" aria-pressed="${seccion===k}">${icon(i,18)}${n}</button>`).join('')
 if(seccion==='mcp')mostrarConexion($('contenido'),datos.mcp,{
  agente,
  alCambiarAgente:elegido=>{
   agente=elegido
   history.replaceState(null,'','/cuenta?agente='+elegido+'#mcp')
  }
 })
 else ({
  proyectos:verProyectos,videos:verVideos,creditos:verCreditos,preferencias:verPreferencias,privacidad:verPrivacidad
 })[seccion]()
}
function tabla(cols,filas,vacio){
 if(!filas.length)return `<div class="empty">${vacio}</div>`
 return `<table><thead><tr>${cols.map(t=>`<th scope="col">${t}</th>`).join('')}</tr></thead><tbody>`+
 filas.map(cells=>'<tr>'+cells.map((v,i)=>`<td data-label="${cols[i]}">${v}</td>`).join('')+'</tr>').join('')+'</tbody></table>'
}
function estado(s){
 const texto=s.estado==='montaje'?`${estados.montaje} · ${s.avance}%`:estados[s.estado]||s.estado
 return `<span class="estado ${s.estado}">${esc(texto)}</span>`
}
function verProyectos(){
 const lista=datos.proyectos.filter(p=>filtro==='todos'||(filtro==='archivados')===p.archivado).toReversed()
 const filas=lista.map(p=>{
  const ultimo=datos.salidas.find(s=>s.proyecto===p.proyecto)
  const nombre=esc(p.titulo)
  return [`<b>${nombre}</b><small>Versión ${p.revision}${p.archivado?' <span class="tag">Archivado</span>':''}</small>`,
   numero(p.cantidad),fecha(p.fecha),ultimo?estado(ultimo):'<small>Sin exportar</small>',
   `<div class="fila">${p.archivado?'':`<a class="btn secondary abrir" href="/?proyecto=${p.proyecto}">Abrir</a>`}
   ${accionIcono('renombrar','Renombrar '+p.titulo,'editar',p.proyecto)}${accionIcono('duplicar','Duplicar '+p.titulo,'copiar',p.proyecto)}
   ${accionIcono('archivar',(p.archivado?'Restaurar ':'Archivar ')+p.titulo,p.archivado?'girar':'archivo',p.proyecto)}</div>`]
 })
 $('contenido').innerHTML=`<div class="box"><div class="toolsRow"><h2>Mis proyectos</h2><label class="group">Mostrar
 <select id="filtro">${Object.entries(filtros).map(([k,v])=>opcion(k,v,filtro)).join('')}</select></label></div>
 ${tabla(['Proyecto','Escenas','Última edición','Último video','Acciones'],filas,
  filtro==='archivados'?'No tienes proyectos archivados.':'No hay proyectos en esta vista.')}
 <div class="legend">Archivar oculta el proyecto del estudio sin borrar sus versiones ni videos. Puedes restaurarlo cuando quieras.</div></div>`
 $('filtro').onchange=e=>{filtro=e.target.value;verProyectos();$('filtro').focus()}
}
function verVideos(){
 const filas=datos.salidas.map(s=>{
  const base=esc(titulo(s.proyecto))+' v'+s.revision
  const url='/medios/'+s.trabajo
  return [`<b>${esc(titulo(s.proyecto))}</b><small>Versión ${s.revision}${s.ensayo?' · Ensayo con archivos guardados':''}</small>`,
   fecha(s.creado),s.estado==='listo'?reloj(s.duracion):'—',numero(s.costo),estado(s),
   s.estado==='listo'?`<div class="fila">${accionIcono('ver','Ver '+titulo(s.proyecto)+' versión '+s.revision,'play',s.trabajo)}
   <a class="btn secondary" href="${url}.srt" download="${base}.srt">SRT</a>
   <a class="btn primary" href="${url}.mp4" download="${base}.mp4">${icon('descarga',16)}MP4</a></div>`:
   s.estado==='fallido'?`<small>${esc(s.fase)}</small>`:'']
 })
 $('contenido').innerHTML=`<div class="box"><div class="toolsRow"><h2>Mis videos</h2><small>${plural(datos.salidas.length,'exportación','exportaciones')}</small></div>
 ${tabla(['Video','Exportado','Duración','Créditos','Estado','Acciones'],filas,'Aún no exportas videos. Abre un proyecto y pulsa Exportar.')}
 <div class="legend">Cada video conserva la versión del proyecto con la que se exportó. Los subtítulos se descargan en formato SRT.</div></div>`
}
function verCreditos(){
 const {saldo}=datos
 const linea=(k,v,nota)=>`<div class="dato"><b>${k}</b><strong>${numero(v)}</strong><small>${nota}</small></div>`
 const grupos=new Map()
 for(const m of datos.movimientos){
  const g=grupos.get(m.trabajo)??{...m,reserva:0,consumo:0,liberacion:0,recursos:{}}
  g[m.tipo]+=m.unidades
  g.fecha=Math.min(g.fecha,m.fecha)
  if(m.tipo==='reserva')g.recursos[m.recurso]=(g.recursos[m.recurso]||0)+1
  grupos.set(m.trabajo,g)
 }
 const filas=[...grupos.values()].map(g=>[
  `<b>${esc(g.titulo)}</b><small>Versión ${g.revision} · ${Object.keys(recursos).filter(k=>g.recursos[k]).map(k=>plural(g.recursos[k],...recursos[k])).join(' · ')}</small>`,
  fecha(g.fecha),...Object.entries(signos).map(([k,s])=>g[k]?`<span class="estado ${k}">${s}${numero(g[k])}</span>`:'0')
 ])
 $('contenido').innerHTML=`<div class="box"><div class="datos">${linea('Saldo inicial',saldo.inicial,'Asignado a este estudio')}
 ${linea('Disponible',saldo.disponible,'Para nuevas exportaciones')}${linea('Reservado',saldo.reservado,'Bloqueado por montajes en curso')}
 ${linea('Consumido',saldo.consumido,'Recursos generados')}</div></div>
 <div class="box"><div class="toolsRow"><h2>Movimientos por exportación</h2><small>${plural(grupos.size,'exportación','exportaciones')}</small></div>
 ${tabla(['Exportación','Fecha','Reservado','Consumido','Liberado'],filas,'Sin movimientos. Se registran al confirmar una exportación.')}
 <div class="legend">Cada exportación reserva créditos antes de generar. Lo usado pasa a consumo y lo restante se libera al terminar o cancelar.</div></div>`
}
function verPreferencias(){
 const p=datos.preferencias
 $('contenido').innerHTML=`<form class="box block ajustes" id="ajustes">
 <h2>Preferencias</h2>
 <div class="formGrid"><label>Nombre visible<input id="nombre" maxlength="42" value="${esc(p.nombre)}" placeholder="Por ejemplo, Ana Quispe" autocomplete="nickname"></label>
 <label>Idioma<select id="idioma" disabled><option>Español (Latinoamérica)</option></select></label></div>
 <p>El nombre se muestra en tu avatar. Evita datos sensibles. Por ahora el estudio solo está disponible en español.</p>
 <h2>Para proyectos nuevos</h2>
 <label>Ritmo de lectura<select id="ritmo">${ritmos.map((k,i)=>opcion(i-2,k,p.ritmo)).join('')}</select></label>
 <label class="check"><input type="checkbox" id="musica" ${p.musica?'checked':''}>Incluir música original en el MP4</label>
 <label class="check"><input type="checkbox" id="subtitulos" ${p.subtitulos?'checked':''}>Mostrar subtítulos en el video</label>
 <p>Los proyectos existentes conservan sus ajustes.</p>
 <div class="acciones"><button class="primary" type="submit">${icon('check',17)}Guardar preferencias</button></div></form>`
 $('ajustes').onsubmit=e=>{
  e.preventDefault()
  ejecutar(()=>api('preferencias',{nombre:$('nombre').value,ritmo:+$('ritmo').value,musica:$('musica').checked,subtitulos:$('subtitulos').checked}),'Preferencias guardadas')
 }
}
function verPrivacidad(){
 const pregunta=(q,r)=>`<details><summary>${q}</summary><p>${r}</p></details>`
 $('contenido').innerHTML=`<div class="box block"><h2>Tus datos</h2>
 <p>ABVideos guarda tus proyectos, versiones, videos y movimientos de créditos solo en este equipo. Esta versión local no envía tu guion a servicios externos.</p>
 <div class="acciones izquierda">${boton('exportar','Descargar mis datos (JSON)','descarga','','primary')}</div>
 <p>La descarga incluye tus preferencias, el saldo, la versión vigente de cada proyecto y el historial de créditos. Los videos se descargan desde Videos.</p></div>
 <div class="box block"><h2>Conservación y borrado</h2>
 <p>Archivar oculta un proyecto sin borrarlo. El borrado definitivo todavía no está disponible en esta versión local. Se habilitará junto con la política de retención y la confirmación de derechos.</p></div>
 <div class="box block faq"><h2>Preguntas frecuentes</h2>
 ${pregunta('¿Cómo se usan los créditos?','El administrador asigna tu saldo. Revisa la autorización del proyecto antes de habilitar la generación externa. Las pruebas simuladas no generan pagos.')}
 ${pregunta('¿Qué pasa si cancelo un montaje?','Se conserva lo ya consumido y se libera el resto de la reserva. Puedes revisarlo en Créditos.')}
 ${pregunta('¿Puedo recuperar una versión anterior?','Sí. En el estudio abre Editor, luego Versiones y exportaciones, y elige la versión que quieres restaurar. También puedes recuperar solo un tramo del montaje.')}
 ${pregunta('¿Dónde quedan mis videos?','En la carpeta local de entregas de ABVideos. Desde Videos puedes verlos y descargar el MP4 y los subtítulos.')}
 ${pregunta('¿Quién puede ver mis proyectos?','Solo las personas de tu estudio en este equipo. Los lectores pueden ver, pero no editar ni archivar.')}</div>`
}
function abrir(titulo,html,fn,accion='Guardar'){
 aceptar=fn
 modal.innerHTML=`<div class="top"><h2 id="encabezado">${titulo}</h2><button type="button" class="close" aria-label="Cerrar" data-accion="cerrar">${icon('cerrar')}</button></div>
 <form class="body">${html}<div id="errorLocal" class="error" role="alert" hidden></div>
 ${fn?`<div class="acciones">${boton('cerrar','Cancelar')}<button class="primary" type="submit">${accion}</button></div>`:''}</form>`
 modal.showModal()
}
function renombrar(id){
 abrir('Renombrar proyecto',`<label>Nombre del proyecto<input id="titulo" required maxlength="90" value="${esc(titulo(id))}"></label>`,
  ()=>ejecutar(()=>api('renombrar',{proyecto:id,titulo:$('titulo').value}),'Nombre actualizado'))
 $('titulo').select()
}
function ver(id){
 const s=datos.salidas.find(x=>x.trabajo===id)
 abrir(esc(titulo(s.proyecto))+' · v'+s.revision,`<video controls playsinline preload="metadata" src="/medios/${id}.mp4"></video>
 <p>${reloj(s.duracion)} · MP4 720p · ${numero(s.costo)} créditos simulados</p>`)
 modal.classList.add('wide')
}
async function descargar(){
 const r=await api('exportar-datos')
 const a=document.createElement('a')
 a.href=URL.createObjectURL(new Blob([JSON.stringify(r,null,2)],{type:'application/json'}))
 a.download='abvideos-mis-datos-'+new Date().toLocaleDateString('en-CA',{timeZone:'America/Lima'})+'.json'
 a.click()
 setTimeout(()=>URL.revokeObjectURL(a.href),1000)
}
window.addEventListener('hashchange',()=>{
 const id=leerSeccion(),elegido=leerAgente(location.hash,location.search)
 if(id!==seccion||(id==='mcp'&&elegido&&elegido!==agente)){
  seccion=id
  if(elegido)agente=elegido
  ejecutar(()=>{})
 }
})
modal.addEventListener('submit',e=>{e.preventDefault();aceptar?.()})
modal.addEventListener('close',()=>{modal.classList.remove('wide');modal.querySelector('video')?.pause()})
document.addEventListener('click',async e=>{
 const b=e.target.closest('[data-accion]')
 if(!b||enCurso||!datos)return
 const {accion,id}=b.dataset
 if(accion==='cerrar')return modal.close()
 if(accion==='ir'){
  seccion=id
  history.replaceState(null,'',id==='mcp'&&agente?'/cuenta?agente='+agente+'#mcp':'/cuenta#'+id)
  pintar()
  return document.querySelector('#secciones [aria-pressed=true]').focus()
 }
 if(accion==='renombrar')return renombrar(id)
 if(accion==='ver')return ver(id)
 const foco=`[data-accion="${accion}"][data-id="${id}"]`
 if(accion==='duplicar')await ejecutar(()=>api('duplicar',{proyecto:id}),'Copia creada en Proyectos activos')
 if(accion==='archivar'){
  const archivado=!datos.proyectos.find(p=>p.proyecto===id).archivado
  await ejecutar(()=>api('archivar',{proyecto:id,archivado}),archivado?'Proyecto archivado. Restáuralo desde Archivados.':'Proyecto restaurado')
 }
 if(accion==='exportar')await ejecutar(descargar,'Descarga preparada')
 ;(document.querySelector(foco)||$('secciones').querySelector('[aria-pressed=true]'))?.focus()
})
ejecutar(()=>{})
