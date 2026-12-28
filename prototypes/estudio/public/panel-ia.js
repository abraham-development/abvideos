// Vista del panel de IA. Quien la usa decide dónde se leen y guardan los datos.
import {icon} from './iconos.js'
import {tipos,calcular,disponible} from './tarifas.js'

const $=id=>document.getElementById(id)
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const numero=(n,d=0,min=0)=>n.toLocaleString('es-419',{maximumFractionDigits:d,minimumFractionDigits:min})
const usd=n=>'US$ '+numero(n/1e6,6,2)
const margen=n=>`<b class="${n>=config.meta?'good':'bad'}">${numero(n,1)} %</b>`
const fecha=t=>new Date(t).toLocaleString('es-PE',{timeZone:'America/Lima',dateStyle:'short',timeStyle:'short'})
const proveedor=id=>config.proveedores.find(p=>p.id===id)
const modelo=id=>config.modelos.find(m=>m.id===id)
const principal=m=>config.preferidos[m.tipo]===m.id
const etiquetas={fal:'Proveedor inicial',router:'Alternativa',elevenlabs:'Candidato · voz directa',apimart:'Candidato · revendedor',vercel:'Acceso a modelos de IA'}
const secciones={modelos:['Modelos','capas'],proveedores:['Proveedores','llave'],comparar:['Comparar','comparar'],consumo:['Consumo','historial']}
const modal=document.querySelector('dialog')
const boton=(accion,label,ico,id='',clase='primary')=>`<button type="button" data-accion="${accion}" data-id="${id}" class="${clase}">${ico?icon(ico,17):''}${label}</button>`
const input=(id,label,value,min=0,max=100000,step=1)=>`<label>${label}<input id="${id}" required type="number" min="${min}" max="${max}" step="${step}" value="${value}"></label>`
const nombre=(label,x)=>`<label>${label}<input id="nombre" maxlength="45" required value="${esc(x||'')}" placeholder="Solo el nombre, sin claves ni enlaces"></label>`
const opcion=(id,label,s)=>`<option value="${id}" ${id===s?'selected':''}>${esc(label)}</option>`
const opciones=s=>Object.entries(tipos).map(([id,t])=>opcion(id,t.nombre,s)).join('')
const provs=s=>config.proveedores.map(p=>opcion(p.id,p.nombre,s)).join('')
const check=(id,label,s)=>`<label><input type="checkbox" id="${id}" ${s?'checked':''}>${label}</label>`
const money=(id,label,n,min=0,max=100000)=>input(id,label,n/1e6,min,max,0.000001)
const micro=id=>Math.round($(id).valueAsNumber*1e6)
const switchBtn=(m,accion,label,off=false)=>`<button type="button" class="pill" role="switch" aria-checked="${m.activo}" aria-label="${esc(label)}" data-accion="${accion}" data-id="${m.id}" ${off?'disabled':''}></button>`
const identidad=m=>`<div class="identity"><i class="symbol ${m.tipo}">${icon(tipos[m.tipo].icono,19)}</i><div><b>${esc(m.nombre)}</b>
 <small>${esc(proveedor(m.proveedor).nombre)} ${principal(m)?'<span class="tag">Principal</span>':''}</small></div></div>`
const linea=(k,v)=>`<div class="line"><span>${k}</span><b>${v}</b></div>`
// propias agrega secciones externas: {id:[nombre,ícono,mostrar]}.
let pedir,propias={},conexiones=true,lugarAviso='mensaje'
let config,uso,timer,enCurso=false,aceptar,filtro='',red='',tipo='imagen',cantidad=32
let seccion=Object.hasOwn(secciones,location.hash.slice(1))?location.hash.slice(1):'modelos'
function alerta(e){
 const lugar=modal.open?$('errorLocal'):$('errorGeneral')
 lugar.textContent=e.message||'No se pudo completar la operación.'
 lugar.hidden=false
 lugar.scrollIntoView({block:'nearest'})
}
function aviso(m){
 clearTimeout(timer)
 $(lugarAviso).textContent=m
 timer=setTimeout(()=>$(lugarAviso).textContent='',3500)
}
async function enviar(datos={accion:'ver'},texto=''){
 if(enCurso)return
 enCurso=true
 $('errorGeneral').hidden=true
 try{
  const data=await pedir({version:config?.version,...datos})
  config=data.config
  uso=data.uso
  modal.close()
  pintar()
  if(texto)aviso(texto)
 }catch(e){alerta(e)}finally{enCurso=false}
}
function pestanas(){
 $('secciones').innerHTML=Object.entries({...propias,...secciones}).map(([k,[n,i]])=>`<button data-accion="ir" data-id="${k}" aria-pressed="${seccion===k}">${icon(i,18)}${n}</button>`).join('')
 $('contenido').hidden=Object.hasOwn(propias,seccion)
}
function pintar(){
 const tarjeta=(titulo,clave,ico)=>`<div class="metric"><b>${titulo}</b><i>${icon(ico,19)}</i><strong>${usd(uso[clave])} <small>de ${usd(config[clave])}</small></strong>
 <progress aria-label="${titulo}" max="${config[clave]||1}" value="${Math.min(uso[clave],config[clave]||1)}"></progress></div>`
 $('resumen').innerHTML=tarjeta('Gasto de hoy','diario','reloj')+tarjeta('Gasto del mes','mensual','comparar')+
 `<div class="metric"><b>Margen objetivo</b><i>${icon('credito',19)}</i><strong>${config.meta} %</strong><small>1 crédito = ${usd(config.valor)}</small></div>`
 pestanas()
 if(!Object.hasOwn(propias,seccion))({modelos,proveedores,comparar,consumo})[seccion]()
}
function tabla(cols,filas,vacio){
 if(!filas.length)return `<div class="empty">${vacio}</div>`
 return `<table><thead><tr>${cols.map(t=>`<th scope="col">${t}</th>`).join('')}</tr></thead><tbody>`+
 filas.map(cells=>'<tr>'+cells.map((v,i)=>`<td data-label="${cols[i]}">${v}</td>`).join('')+'</tr>').join('')+'</tbody></table>'
}
function modelos(){
 const lista=config.modelos.filter(m=>(!filtro||m.tipo===filtro)&&(!red||m.proveedor===red))
 const filas=lista.map(m=>{
  const bloqueado=!disponible(config,{...m,activo:true})
  const a=calcular(config,m,m.tipo==='voz'?80:1)
  return [identidad(m),`<span class="rate">${tipos[m.tipo].nombre}</span>`,`${usd(m.precio)}<small>por ${tipos[m.tipo].unidad}</small>`,
   m.tipo==='voz'?`1 + ${m.creditos}<small>por cada 80 car.</small>`:numero(m.creditos),margen(a.margen),
   bloqueado?'<small>Sin proveedor activo</small>':switchBtn(m,'activar',m.nombre+' en '+proveedor(m.proveedor).nombre),
   `<button class="edit" data-accion="modelo" data-id="${m.id}" aria-label="Editar ${esc(m.nombre)} en ${esc(proveedor(m.proveedor).nombre)}">${icon('editar',16)}</button>`]
 })
 $('contenido').innerHTML=`<div class="box"><div class="toolsRow"><h2>Catálogo de modelos <span class="tag">${lista.length}</span></h2>
 <div class="group"><select id="filtro" aria-label="Filtrar por tipo"><option value="">Todos los tipos</option>${opciones(filtro)}</select>
 <select id="red" aria-label="Filtrar por proveedor"><option value="">Todos los proveedores</option>${provs(red)}</select>
 ${boton('modelo','Añadir modelo','mas')}</div></div>
 ${tabla(['Modelo y proveedor','Tipo','Costo de referencia','Créditos','Margen','Activo',''],filas,'No hay modelos con esos filtros.')}
 <div class="legend">El margen considera solo el costo del modelo. Para voz se calcula con 80 caracteres. El estudio simula imagen y voz con los modelos principales. Guion y video se prueban en Comparar.</div></div>`
 $('filtro').onchange=e=>{filtro=e.target.value;modelos();$('filtro').focus()}
 $('red').onchange=e=>{red=e.target.value;modelos();$('red').focus()}
}
function proveedores(){
 const prov=config.proveedores.map(p=>{
  const ms=config.modelos.filter(m=>m.proveedor===p.id)
  return `<div class="provider box"><div class="line"><div class="identity"><span class="badge ${p.id}">${esc(p.nombre.slice(0,2).toUpperCase())}</span>
  <div><h2>${esc(p.nombre)}</h2><small>${etiquetas[p.id]||'Proveedor local'}</small></div></div>
  ${switchBtn(p,'activarProveedor',p.nombre)}</div>
  <div class="group">${icon('llave',18)} ${p.credencial?'Credencial simulada asignada':'Sin credencial de prueba'}</div>
  <div class="line"><small>${ms.filter(m=>disponible(config,m)).length} de ${ms.length} modelos disponibles</small>
  ${boton('proveedor','Configurar','ajustes',p.id,'secondary')}</div></div>`
 }).join('')
 $('contenido').innerHTML=`<div class="line intro"><h2>Proveedores</h2>${boton('proveedor','Añadir proveedor','mas')}</div>
 <p>Los interruptores controlan la simulación. Nunca ingreses claves reales en el panel.</p><br>
 ${conexiones?`<div class="box toolsRow"><div><b>Conexión real con fal.ai</b>
 <p>Consulta la tarifa de FLUX Dev desde el servidor. Sin enviar historias ni generar imágenes.</p>
 <p id="estadoFal" role="status"></p></div>${boton('verificarFal','Verificar conexión','llave')}</div><br>
 <div class="box toolsRow"><div><b>Vercel AI Gateway</b>
 <p>Verifica la autenticación desde el servidor sin enviar historias ni generar contenido.</p>
 <p id="estadoVercel" role="status"></p></div>${boton('verificarVercel','Verificar Vercel','llave')}</div><br>`:''}
 <div class="providers">${prov}</div>`
}
async function comprobarVercel(b){
 const estado=$('estadoVercel')
 b.disabled=true
 estado.textContent='Verificando conexión…'
 try{
  const r=await fetch('/api/verificar-vercel',{method:'POST',headers:{'Content-Type':'application/json'},body:'{"confirmar":true}'})
  const mensajes={autenticada:'Vercel aceptó la credencial.',configuracion:'Falta configurar la credencial en el servidor.',rechazada:'Vercel rechazó la credencial o sus permisos.'}
  estado.textContent=mensajes[(await r.json()).estado]??'No se pudo verificar la conexión.'
 }catch{estado.textContent='No se pudo verificar la conexión.'}
 finally{b.disabled=false}
}
async function comprobarFal(b){
 const estado=$('estadoFal')
 b.disabled=true
 estado.textContent='Consultando fal.ai…'
 try{
  const r=await fetch('/api/verificar-fal',{method:'POST',headers:{'Content-Type':'application/json'},body:'{"confirmar":true}'})
  if(!r.ok)throw Error()
  const d=await r.json()
  const mensajes={
   configuracion:'Revisa FAL_KEY en el archivo .env del servidor.',
   autenticada:'Clave aceptada. Falta una cotización completa para FLUX Dev.',
   verificada:'Clave aceptada. Estimación para 1024 × 1024 px sin generar la imagen: US$ '+d.usd,
   rechazo:'fal.ai rechazó la consulta (HTTP '+d.codigo+'). Revisa la clave y los permisos para consultar precios.',
   sin_confirmar:'No se pudo confirmar la tarifa de la cuenta.',
   red:'No se pudo conectar con fal.ai. Revisa la conexión del servidor.'
  }
  estado.textContent=mensajes[d.estado]||'Estado desconocido.'
  estado.className=['autenticada','verificada'].includes(d.estado)?'good':'bad'
 }catch{estado.textContent='No se pudo verificar la conexión. Revisa el servidor local.'}
 finally{b.disabled=false}
}
function consumo(){
 const filas=uso.historial.map(a=>[
  `<b>${esc(a.origen)}</b><small>${fecha(a.fecha)}</small>`,
  `${esc(a.modelo)}<small>${esc(a.proveedor)} · ${tipos[a.tipo].nombre}</small>`,
  `${numero(a.cantidad)}<small>${tipos[a.tipo].cantidad}</small>`,usd(a.costo),a.creditos,margen(100*(a.ingreso-a.costo)/a.ingreso),a.pendiente?'Reservado':'Simulado'])
 $('contenido').innerHTML=`<div class="box"><div class="toolsRow"><h2>Últimas operaciones</h2>${boton('actualizar','Actualizar','girar','','secondary')}</div>
 <div class="legend">Hasta 100 operaciones desde la activación del panel. Los totales incluyen ${usd(uso.reservado)} en reservas abiertas. Las pruebas del panel solo consumen presupuesto simulado.</div>
 ${tabla(['Origen','Modelo','Cantidad','Costo','Créditos','Margen','Estado'],filas,'Aún no hay operaciones. Registra una prueba en Comparar o exporta una escena nueva.')}</div>`
}
function comparar(){
 $('contenido').innerHTML=`<div class="box block"><div class="formGrid"><label>Tipo de generación<select id="tipo">${opciones(tipo)}</select></label>
 ${input('cantidad',tipos[tipo].cantidad,cantidad,1)}</div>
 <p>Compara costos para la misma cantidad. La calidad y la velocidad requieren pruebas con IA.</p>
 <p id="detalle"></p></div><div id="resultados" class="choices" aria-live="polite"></div>`
 $('tipo').onchange=e=>{tipo=e.target.value;cantidad=tipos[tipo].ejemplo;comparar();$('tipo').focus()}
 $('cantidad').oninput=()=>{cantidad=$('cantidad').valueAsNumber;resultados()}
 resultados()
}
function resultados(){
 const notas={guion:'Cada bloque simula 1000 tokens de entrada y 500 de salida a una tarifa ficticia.',voz:'Se cobra una base de 1 crédito y bloques de hasta 80 caracteres por solicitud.',imagen:'Cada imagen ocupa 1 MP. Se excluyen ediciones y referencias.',video:'Video a 720p sin audio. Los segundos representan el total de los clips.'}
 $('detalle').textContent=notas[tipo]+' Se excluyen comisiones, impuestos y repeticiones.'
 const res=$('resultados')
 if(!$('cantidad').checkValidity()){res.textContent='Usa un entero entre 1 y 100 000.';return}
 const lista=config.modelos.filter(m=>m.tipo===tipo&&disponible(config,m)).map(m=>({m,...calcular(config,m,cantidad)})).sort((a,b)=>a.costo-b.costo)
 res.innerHTML=lista.map((a,i)=>`<div class="choice">${identidad(a.m)}
 <div class="cost"><strong>${usd(a.costo)}</strong>${i===0&&lista.length>1&&lista[1].costo>a.costo?'<span class="tag">Menor costo</span>':'<small>Costo simulado</small>'}</div>
 <progress aria-label="Costo relativo" value="${a.costo}" max="${lista.at(-1).costo}"></progress>
 ${linea('Créditos al usuario',numero(a.creditos))}${linea('Ingreso simulado',usd(a.ingreso))}${linea('Margen',margen(a.margen))}${linea('Créditos para la meta',numero(a.sugerido))}
 <div class="acciones">${boton('modelo','Editar','editar',a.m.id,'secondary')}${boton('ensayo','Probar costo','play',a.m.id)}</div></div>`).join('')||'<p>Activa un modelo y su proveedor para comparar.</p>'
}

function abrir(titulo,html,fn,accion='Guardar cambios'){
 aceptar=fn
 modal.innerHTML=`<div class="top"><h2 id="encabezado">${titulo}</h2><button class="close" aria-label="Cerrar" data-accion="cerrar">${icon('cerrar')}</button></div>
 <form class="body">${html}<div id="errorLocal" class="error" role="alert" hidden></div>
 <div class="acciones">${boton('cerrar','Cancelar','','','secondary')}<button class="primary" type="submit">${accion}</button></div></form>`
 modal.showModal()
 modal.scrollTop=0
}
function limites(){
 abrir('Límites y margen',`<p>Presupuesto compartido por las exportaciones del estudio y las pruebas de este panel. Cero bloquea todo costo nuevo. Hora de Lima.</p>
 <div class="formGrid">${money('diario','Límite diario (USD)',config.diario)}${money('mensual','Límite mensual (USD)',config.mensual)}</div>
 <div class="formGrid">${money('valor','USD por crédito',config.valor,.000001,1)}${input('meta','Margen objetivo (%)',config.meta,0,99)}</div>
 <p>El límite mensual debe cubrir al diario. La meta orienta los precios. Los márgenes bajos aparecen en naranja y no bloquean el uso.</p>`,
 ()=>enviar({accion:'limites',diario:micro('diario'),mensual:micro('mensual'),valor:micro('valor'),meta:$('meta').valueAsNumber},'Límites y margen actualizados'))
}
function editarProveedor(id){
 const p=proveedor(id)
 abrir(p?'Configurar proveedor':'Añadir proveedor',
 (Object.hasOwn(etiquetas,id)?`<b>${esc(p.nombre)}</b>`:nombre('Nombre del proveedor',p?.nombre))+
 check('activo','Proveedor habilitado',p?.activo??true)+check('credencial','Asignar credencial ficticia',p?.credencial??true)+
 `<p>Al retirar la credencial o pausar el proveedor, se deshabilitan sus modelos para nuevos consumos. Elige otro principal si es necesario.</p>`,
 ()=>enviar({accion:'proveedor',id,nombre:$('nombre')?.value??p.nombre,activo:$('activo').checked,credencial:$('credencial').checked},'Proveedor guardado'))
}
function editarModelo(id){
 const m=modelo(id)
 abrir(m?'Editar modelo':'Añadir modelo',
 (m?identidad(m):nombre('Nombre del modelo')+`<div class="formGrid"><label>Proveedor<select id="prov">${provs(red)}</select></label>
 <label>Tipo<select id="modalidad">${opciones(filtro)}</select></label></div>`)+
 `<div class="formGrid">${money('precio','Costo (USD)',m?.precio??5000,.000001,100)}${input('creditos','Créditos',m?.creditos??1,1,10000)}</div>
 <p id="unidades"></p><div class="preview" id="preview" aria-live="polite"></div>`+
 check('activo','Modelo activo',m?.activo??true)+
 (m&&principal(m)?'<p>Modelo principal. Para sustituirlo, selecciona otro de este tipo. Si lo pausas, se bloquearán los nuevos consumos de esta modalidad en el estudio.</p>':check('preferido','Usar como principal de este tipo',false)),
 ()=>enviar({accion:'modelo',id,nombre:m?.nombre??$('nombre').value,tipo:m?.tipo??$('modalidad').value,proveedor:m?.proveedor??$('prov').value,
   precio:micro('precio'),creditos:$('creditos').valueAsNumber,activo:$('activo').checked,preferido:$('preferido')?.checked??false},'Modelo guardado'))
 const vista=()=>{
  const tipo=m?.tipo??$('modalidad').value,voz=tipo==='voz'
  $('unidades').textContent='Costo por '+tipos[tipo].unidad+'. '+(voz?'Créditos por bloque de 80 caracteres más 1 por solicitud. Ejemplo para 80 caracteres.':tipo==='guion'?'Un bloque simula 1000 tokens de entrada y 500 de salida.':'Créditos por la misma unidad.')
  const precio=micro('precio'),creditos=$('creditos').valueAsNumber
  if(!precio||!creditos||!$('precio').validity.valid||!$('creditos').validity.valid){$('preview').textContent='Revisa los importes.';return}
  const a=calcular(config,{tipo,precio,creditos},voz?80:1)
  $('preview').innerHTML=linea('Ingreso simulado',usd(a.ingreso))+linea('Margen estimado',margen(a.margen))+
    linea('Créditos mínimos para '+config.meta+' %',numero(Math.max(voz?2:1,a.sugerido))+' en total')
 }
 modal.querySelector('form').oninput=vista
 vista()
}
function probar(id){
 const m=modelo(id),a=calcular(config,m,cantidad),solicitud=crypto.randomUUID()
 abrir('Registrar prueba',identidad(m)+`<div class="preview">${linea(tipos[m.tipo].cantidad,numero(cantidad))}${linea('Costo simulado',usd(a.costo))}${linea('Créditos equivalentes',numero(a.creditos))}</div>
 <p>Este costo cuenta para los límites diario y mensual. El saldo del estudio se conserva. No se enviará contenido ni se generarán medios.</p>`,
 ()=>enviar({accion:'ensayo',id,cantidad,solicitud},'Prueba registrada en Consumo'),'Registrar prueba')
}
modal.addEventListener('submit',e=>{e.preventDefault();aceptar()})
document.addEventListener('click',async e=>{
 const b=e.target.closest('[data-accion]')
 if(!b||enCurso)return
 const {accion,id}=b.dataset
 if(!config&&accion!=='ir')return
 if(accion==='verificarFal')return comprobarFal(b)
 if(accion==='verificarVercel')return comprobarVercel(b)
 if(accion==='cerrar')return modal.close()
 if(accion==='ir'){
  seccion=id
  if(conexiones)history.replaceState(null,'','#'+id)
  pestanas()
  for(const k in propias)propias[k][2](k===id)
  if(!Object.hasOwn(propias,id))await enviar()
  document.querySelector('#secciones [aria-pressed=true]')?.focus()
  return
 }
 if(accion==='actualizar')return enviar()
 if(accion==='limites')return limites()
 if(accion==='proveedor')return editarProveedor(id)
 if(accion==='modelo')return editarModelo(id)
 if(accion==='ensayo')return probar(id)
 if(accion==='activar'||accion==='activarProveedor'){
  const esModelo=accion==='activar',x=esModelo?modelo(id):proveedor(id)
  await enviar({...x,accion:esModelo?'modelo':'proveedor',activo:!x.activo},x.activo?'Se pausó el uso en nuevas solicitudes':'Activación guardada')
  document.querySelector('[data-accion="'+accion+'"][data-id="'+id+'"]')?.focus()
 }
})
export function iniciarPanel(opciones){
 ({pedir,propias={},conexiones=true,lugarAviso='mensaje'}=opciones)
 $('limites').insertAdjacentHTML('afterbegin',icon('ajustes',17))
 if(Object.keys(propias).length)seccion=Object.keys(propias)[0]
 pestanas()
 return enviar
}
