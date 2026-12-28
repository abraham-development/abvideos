const el=id=>document.getElementById(id)
const fecha=t=>new Date(t).toLocaleString('es-PE',{dateStyle:'medium',timeStyle:'short'})
const numero=n=>Number(n).toLocaleString('es-PE')
function crear(tipo,texto){
 const nodo=document.createElement(tipo)
 nodo.textContent=texto
 return nodo
}
export function administracion(api){
 const panel=el('invitados'),aviso=el('aviso')
 let ocupado=false
 // Un envío sin respuesta conserva su UUID. Reintentar nunca crea un segundo abono.
 const pendientes=new Map()
 async function registrarAbono(correo,cantidad,id){
  pendientes.set(correo,{id,cantidad})
  let fallo
  try{
   const [v]=await api.abonar(correo,cantidad,id)
   if(v?.operacion===id){pendientes.delete(correo);return cantidad}
  }catch(e){
   fallo=e
   if(e.estado>=400&&e.estado<500&&e.estado!==409&&e.estado!==408){pendientes.delete(correo);throw e}
  }
  const [previo]=await api.abono(id)
  if(!previo)throw fallo??Error()
  pendientes.delete(correo)
  return previo.cantidad
 }
 async function cargar(){
  for(const [correo,{id}] of pendientes)if((await api.abono(id)).length)pendientes.delete(correo)
  const lista=await api.invitados(),abonos=await api.recientes()
  const total=lista.reduce((s,u)=>s+Number(u.saldo),0)
  el('totales').replaceChildren(...[
   [lista.length,'Invitados'],[lista.filter(u=>u.pausado).length,'En pausa'],[total,'Créditos asignados']
  ].map(([n,t])=>{
   const cont=crear('div','')
   cont.append(crear('strong',numero(n)),crear('span',t))
   return cont
  }))
  el('personas').replaceChildren(...lista.map(tarjeta))
  if(!lista.length)el('personas').textContent='Registra el primer correo para asignar créditos.'
  el('movimientos').replaceChildren(...abonos.map(a=>{
   const fila=crear('div',a.correo)
   fila.append(crear('strong','+'+numero(a.cantidad)),crear('span',fecha(a.creado)))
   return fila
  }))
  if(!abonos.length)el('movimientos').textContent='Todavía no hay abonos.'
 }
 async function ejecutar(fn){
  if(ocupado)return
  ocupado=true
  panel.inert=true
  aviso.textContent='Actualizando…'
  let hecho=''
  try{
   hecho=await fn?.()||''
   await cargar()
   aviso.textContent=hecho
  }catch(e){
   aviso.textContent=hecho?hecho+' Actualiza la lista para ver los cambios.':
    e.aviso?e.aviso:
    e.estado===409?'El registro ya existe. Actualiza la lista para revisar el saldo.':
    'No se pudo confirmar la operación. Actualiza la lista antes de volver a intentarlo.'
  }finally{ocupado=false;panel.inert=false}
 }
 function tarjeta(u){
  const bloque=crear('article',''),fila=crear('div','')
  fila.className='fila'
  const info=crear('strong',u.correo)
  info.append(crear('span',u.pausado?'Acceso pausado':'Acceso permitido'),
   crear('span',u.ultimo?'Último abono: '+fecha(u.ultimo):'Sin abonos'))
  fila.append(info,crear('b',numero(u.saldo)+' créditos'))
  bloque.append(fila)
  const acciones=crear('div','')
  acciones.className='registro'
  if(!u.pausado){
   const abonar=crear('button','Asignar créditos')
   abonar.onclick=()=>{
    const form=crear('form',''),campo=document.createElement('input'),cancelar=crear('button','Cancelar')
    campo.type='number'
    campo.min='1'
    campo.max='1000000'
    campo.required=true
    campo.placeholder='Cantidad'
    campo.setAttribute('aria-label','Créditos adicionales para '+u.correo)
    cancelar.type='button'
    cancelar.onclick=()=>{form.remove();acciones.hidden=false;abonar.focus()}
    const confirmar=crear('button','Confirmar abono')
    confirmar.className='accion'
    const resumen=crear('small','Escribe cuántos créditos quieres agregar. Un abono no se puede retirar desde este panel.')
    campo.oninput=()=>{resumen.textContent=campo.validity.valid?'Nuevo saldo estimado de '+numero(Number(u.saldo)+campo.valueAsNumber)+' créditos.':'Usa un número entero entre 1 y 1 000 000.'}
    const pendiente=pendientes.get(u.correo),id=pendiente?.id??crypto.randomUUID()
    if(pendiente){
     campo.value=pendiente.cantidad
     resumen.textContent='Este abono quedó sin confirmar. Al reintentar no se duplicará.'
    }
    form.onsubmit=e=>{
     e.preventDefault()
     ejecutar(async()=>{
      const n=campo.valueAsNumber
      if(!Number.isInteger(n)||n<1||n>1000000)throw Error()
      const registrado=await registrarAbono(u.correo,n,id)
      form.remove()
      acciones.hidden=false
      if(registrado!==n)return 'Ya se había registrado un abono de '+numero(registrado)+' créditos para '+u.correo+'. No se agregó otro.'
      return 'Se agregaron '+numero(n)+' créditos a '+u.correo+'.'
     })
    }
    form.append(campo,confirmar,cancelar,resumen)
    bloque.append(form)
    acciones.hidden=true
    campo.focus()
   }
   acciones.append(abonar)
  }
  const pausa=crear('button',u.pausado?'Reanudar acceso':'Pausar acceso')
  pausa.onclick=()=>{
   if(!confirm('¿'+pausa.textContent+' al estudio para '+u.correo+'? Se conservarán los proyectos y el saldo.'))return
   ejecutar(async()=>{
    const [v]=await api.pausar(u.correo,!u.pausado)
    if(v?.correo!==u.correo||v.pausado!==!u.pausado)throw Error()
    return v.pausado?'Acceso pausado.':'Acceso reanudado.'
   })
  }
  acciones.append(pausa)
  bloque.append(acciones)
  return bloque
 }
 el('alta').onsubmit=e=>{
  e.preventDefault()
  ejecutar(async()=>{
   const correo=el('destino').value.trim().toLowerCase()
   let v
   try{[v]=await api.invitar(correo)}catch(e){
    e.aviso=e.estado===409?'Ese correo ya está registrado. Búscalo en la lista de invitados.':
     e.estado===400?'Revisa el correo. Usa solo letras sin tilde, números y los signos . _ % + -':
     e.estado===403?'No se puede registrar ese correo. Tu propia cuenta no necesita invitación.':''
    throw e
   }
   if(v?.correo!==correo)throw Error()
   el('alta').reset()
   return 'Invitación registrada. Falta dar de alta la cuenta en AWS.'
  })
 }
 el('actualizar').onclick=()=>ejecutar()
 return ()=>ejecutar()
}
