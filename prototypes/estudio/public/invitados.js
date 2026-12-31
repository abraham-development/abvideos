const numero=n=>n.toLocaleString('es-PE')
const fecha=t=>t?new Date(t).toLocaleString('es-PE',{dateStyle:'short',timeStyle:'short',timeZone:'America/Lima'}):'Sin ingresos'
const tamano=n=>n<1024?n+' B':n<1048576?numero(Math.ceil(n/1024))+' KB':numero(Math.round(n/10485.76)/100)+' MB'
function nodo(tipo,texto,clase=''){
 const e=document.createElement(tipo)
 e.className=clase
 e.textContent=texto
 return e
}
function boton(texto,accion,clase='secondary'){
 const b=nodo('button',texto,clase)
 b.type='button'
 b.onclick=accion
 return b
}
async function pedir(datos,ruta='invitados'){
 const r=await fetch('/api/acceso/'+ruta,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(datos)})
 const dato=await r.json()
 if(!r.ok)throw Error(dato.error)
 return dato
}

export function panelInvitados(){
 const panel=nodo('section','','invitados')
 const por=id=>panel.querySelector('#'+id)
 document.querySelector('#contenido').before(panel)
 document.querySelector('h1').textContent='Administración'
 document.querySelector('h1 + p').textContent='Gestiona los accesos y los créditos de producción.'
 panel.innerHTML=`<div class="indicadores"></div>
 <div class="box block alta">
 <h2>Invitar al estudio</h2>
 <p>Comparte el enlace en privado. Se puede usar una vez durante 72 horas. No enviamos correos.</p>
 <form method="post"><label>Correo electrónico<input type="email" required maxlength="254" autocomplete="off" placeholder="nombre@ejemplo.com"></label><button class="primary">Generar invitación</button></form>
 <div id="enlace" hidden><label id="destino"></label><input readonly aria-labelledby="destino"><button class="secondary">Copiar enlace</button></div>
 </div>
 <p id="estadoInvitados" role="status"></p>
 <section class="box block" id="presupuestoIA" hidden></section>
 <div class="line"><h2>Invitados</h2><button class="secondary" id="actualizarInvitados">Actualizar</button></div>
 <div id="personas"></div>
 <h2>Últimos abonos</h2><div class="box block" id="abonos"></div>`
 const aviso=por('estadoInvitados'),link=por('enlace'),url=link.querySelector('input')
 const form=panel.querySelector('form'),email=form.querySelector('input')
 let ocupado=false
 function limpiar(){url.value='';link.hidden=true}
 link.querySelector('button').onclick=async()=>{
  try{await navigator.clipboard.writeText(url.value);aviso.textContent='Enlace copiado.'}
  catch{url.select();aviso.textContent='Copia el enlace seleccionado.'}
 }
 async function actualizar(accion){
  if(ocupado)return
  ocupado=true
  panel.inert=true
  let mensaje=''
  aviso.textContent='Actualizando…'
  try{
   if(accion)mensaje=await accion()
   pintar(await pedir({accion:'listar'}))
   aviso.textContent=mensaje
  }catch(e){
   aviso.textContent=mensaje?mensaje+' Actualiza para ver los cambios.':e instanceof TypeError?'Sin confirmación. Actualiza antes de repetir la operación.':e.message
  }finally{ocupado=false;panel.inert=false}
 }
 function invitar(correo,recuperar=false){
  if(recuperar&&!confirm('¿Regenerar el acceso de '+correo+'? Se cerrarán sus sesiones y se invalidará la contraseña actual.'))return
  actualizar(async()=>{
   limpiar()
   const dato=await pedir({correo,recuperar},'invitar')
   form.reset()
   por('destino').textContent='Enlace privado para '+correo
   url.value=dato.url
   link.hidden=false
   link.scrollIntoView({block:'nearest'})
   return 'Enlace listo. Guarda una copia antes de cambiar de pestaña.'
  })
 }
 email.oninput=limpiar
 form.onsubmit=e=>{e.preventDefault();invitar(email.value.trim())}
 por('actualizarInvitados').onclick=()=>actualizar()
 function abonar(u,fila,acciones){
  const operacion=crypto.randomUUID()
  const f=nodo('form',''),nota=nodo('p','')
  const etiqueta=nodo('label','Créditos adicionales'),campo=document.createElement('input')
  Object.assign(campo,{type:'number',min:'1',max:'1000000',required:true,step:'1'})
  etiqueta.append(campo)
  campo.oninput=()=>{nota.textContent=campo.validity.valid?'Nuevo saldo estimado de '+numero(u.disponible+campo.valueAsNumber)+' créditos.':''}
  const cancelar=()=>{f.remove();acciones.hidden=false}
  f.append(etiqueta,nodo('button','Confirmar abono','primary'),boton('Cancelar',cancelar),nota)
  f.onsubmit=e=>{
   e.preventDefault()
   actualizar(async()=>{
    const cantidad=campo.valueAsNumber
    const r=await pedir({accion:'abonar',org:u.org,cantidad,operacion})
    cancelar()
    return r.repetida?'Este abono ya estaba registrado.':'Se agregaron '+numero(cantidad)+' créditos a '+u.correo+'.'
   })
  }
  acciones.hidden=true
  fila.append(f)
  campo.focus()
 }
 function tarjeta(u){
  const fila=nodo('article','','box block'),datos=nodo('div','','line')
  datos.append(nodo('strong',u.correo),nodo('span',u.pausada?'En pausa':u.recuperando?'Recuperación pendiente':u.org?'Activo':'Por activar','tag'))
  fila.append(datos)
  const acciones=nodo('div','','acciones-invitado')
  if(!u.org){
   fila.append(nodo('p',(u.vence<=Date.now()?'Venció el ':'Vence el ')+fecha(u.vence)))
   acciones.append(boton('Renovar invitación',()=>invitar(u.correo)))
  }else{
   const cifras=nodo('dl','')
   for(const [k,v] of [['Créditos disponibles',numero(u.disponible)],['Último ingreso',fecha(u.ingreso)],['Medios guardados',tamano(u.bytes)],['Trabajos',u.pendientes+' pendientes de '+u.trabajos]])
    cifras.append(nodo('dt',k),nodo('dd',v))
   fila.append(cifras,nodo('p',numero(u.reservado)+' reservados · '+numero(u.consumido)+' consumidos'))
   if(!u.pausada)acciones.append(boton('Asignar créditos',()=>abonar(u,fila,acciones),'primary'),boton('Regenerar acceso',()=>invitar(u.correo,true)))
   acciones.append(boton(u.pausada?'Reanudar':'Pausar',()=>{
    if(!u.pausada&&!confirm('¿Pausar a '+u.correo+'? Se cerrarán sus sesiones y se cancelarán los trabajos en espera. Conservará sus proyectos y saldo.'))return
    actualizar(async()=>{
     await pedir({accion:u.pausada?'reanudar':'pausar',org:u.org})
     limpiar()
     return u.pausada?'Acceso reanudado.':'Cuenta pausada.'
    })
   }))
  }
  fila.append(acciones)
  return fila
 }
 function pintar({invitados,enlaces,abonos,ia}){
  const zona=por('presupuestoIA')
  zona.hidden=!ia
  if(ia){
   const campo=nodo('input','')
   Object.assign(campo,{type:'number',min:0,max:1000000,step:1,required:true,value:ia.limite})
   const etiqueta=nodo('label','Máximo mensual de créditos de IA para todas las cuentas (UTC)')
   etiqueta.append(campo)
   const acciones=nodo('div','','line')
   acciones.append(nodo('span','Mi saldo · '+numero(ia.titular.disponible)),
    boton('Abonar a mi cuenta',()=>abonar(ia.titular,zona,acciones)))
   zona.replaceChildren(nodo('h2','Generación externa'),etiqueta,
    nodo('p','Cero bloquea nuevas solicitudes. Los créditos internos no equivalen al precio en dólares.'),
    boton('Guardar límite',()=>{
     if(campo.reportValidity()&&confirm('¿Establecer el máximo en '+campo.value+' créditos?'))actualizar(async()=>{
      await pedir({accion:'limite-ia',cantidad:campo.valueAsNumber})
      return 'Límite actualizado.'
     })
    }),acciones)
   for(const t of ia.pendientes){
    const fila=nodo('div','','line')
    fila.append(nodo('span',[t.mes,t.tipo,t.costo+' créditos',t.remoto||t.trabajo].join(' · ')))
    for(const [accion,nombre] of [['confirmar-cargo','Confirmar cargo'],['liberar-reserva','Liberar reserva']]){
     fila.append(boton(nombre,()=>{
      if(confirm('¿'+nombre+' tras verificar la factura externa?'))actualizar(async()=>{
       await pedir({accion,operacion:t.trabajo})
       return 'Reserva resuelta.'
      })
     }))
    }
    zona.append(fila)
   }
  }
  const todos=[...invitados,...enlaces]
  const cifras=[['Cuentas activadas',invitados.length],['Por activar',enlaces.length],['Créditos disponibles',invitados.reduce((s,u)=>s+u.disponible,0)]]
  panel.querySelector('.indicadores').replaceChildren(...cifras.map(([titulo,n])=>{
   const tarjeta=nodo('div','','metric')
   tarjeta.append(nodo('b',titulo),nodo('strong',numero(n)))
   return tarjeta
  }))
  por('personas').replaceChildren(...todos.map(tarjeta))
  if(!todos.length)por('personas').append(nodo('p','Aún no hay invitados. Genera tu primer enlace arriba.','box block'))
  por('abonos').replaceChildren(...abonos.map(a=>{
   const fila=nodo('div','','line')
   fila.append(nodo('span',a.correo+' · '+fecha(a.fecha)),nodo('strong','+'+numero(a.cantidad)))
   return fila
  }))
  if(!abonos.length)por('abonos').textContent='Todavía no hay abonos.'
 }
 function mostrar(activo){
  panel.hidden=!activo
  document.querySelector('main').classList.toggle('viendo-invitados',activo)
  if(activo)actualizar()
  else limpiar()
 }
 mostrar(true)
 return mostrar
}
