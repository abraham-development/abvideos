export function conectarEstudio({el,api,boton,abrir,cerrar,esc,ejecutar,notificar,refrescar,proyecto,pendiente,ocupado,aplicar,onEstado}){
 const btn=el('conexion')
 let flujo,actual,estado,leyendo=false
 const pendienteRemoto=()=>estado?.revision>proyecto().revision
 function indicador(){
  const p=estado?.presupuesto
  const t=estado?.trabajos.find(t=>['espera','montaje'].includes(t.estado))
  const aviso=pendienteRemoto()?'Ver cambios':estado?.decision?.estado==='pendiente'?'Responder agente':p?.solicitado?'Aprobar créditos':p?.pausa?'En pausa':''
  const texto=aviso||(p?.compartido?(t?'MCP · '+t.avance+'%':'Compartido'):'MCP')
  btn.dataset.estado=aviso?'aviso':p?.compartido?'activo':''
  btn.querySelector('b').textContent=texto
  btn.title=t&&p?.compartido?t.fase:'Conexión con Codex y Claude Code'
  btn.setAttribute('aria-label','Producción con agentes · '+texto)
 }
 async function sincronizar(){
  if(leyendo||!pendienteRemoto()||pendiente()||ocupado())return
  leyendo=true
  const anterior=proyecto()
  try{
   const p=await api('abrir',{proyecto:actual})
   if(proyecto()===anterior&&p.revision>anterior.revision&&!pendiente()&&!ocupado())aplicar(p)
  }finally{leyendo=false;indicador()}
 }
 function observar(id){
  if(id===actual){indicador();return}
  flujo?.close()
  actual=id;estado=null;indicador()
  flujo=new EventSource('/eventos-produccion?proyecto='+encodeURIComponent(id))
  flujo.onmessage=e=>{
   if(actual!==id)return
   const dato=JSON.parse(e.data)
   const previo=estado
   estado=dato
   indicador()
   onEstado?.(dato)
   if(!dato.presupuesto.compartido)return
   if(dato.decision?.estado==='pendiente'&&dato.decision.decision!==previo?.decision?.decision)notificar('Tu agente tiene una pregunta pendiente.')
   if(dato.presupuesto.solicitado&&!previo?.presupuesto.solicitado)notificar('El agente solicita tu aprobación. Revisa los créditos en la barra superior.')
   ejecutar(async()=>{
    await sincronizar()
    if(previo&&JSON.stringify(previo.trabajos)!==JSON.stringify(dato.trabajos))await refrescar()
   })
  }
  flujo.onerror=()=>{if(actual===id)btn.title='Reconectando con el estudio…'}
 }
 document.addEventListener('focusout',()=>setTimeout(()=>ejecutar(sincronizar),100))
 el('modal').addEventListener('close',()=>ejecutar(sincronizar))
 const control=(id,label,cls)=>boton('controlProyecto',label,cls||'secondary','',id)
 async function conexion(){
  const id=actual
  const r=await api('estado-produccion',{proyecto:id})
  if(id!==actual)return
  estado=r;indicador()
  const p=r.presupuesto
  const fila=(nombre,v)=>'<div class="row"><span>'+nombre+'</span><strong>'+esc(v)+'</strong></div>'
  const acciones=html=>'<div class="acciones">'+html+'</div>'
  const detalle=document.body.dataset.servidor?
   '<p>Codex y Claude Code podrán leer y editar los proyectos que compartas.</p><p><a href="/cuenta#mcp">Conectar un agente en Mi cuenta</a></p>':
   '<p>Codex y Claude Code podrán leer y editar este proyecto mediante MCP local. Comparte solo contenido que quieras facilitar al agente.</p>'
  if(!p.compartido){
   abrir('conexion','Conectar con agentes',detalle+acciones(control('compartir','Compartir este proyecto','primary')))
   return
  }
  const q=await api('cotizar',{proyecto:id,revision:r.revision}).catch(()=>null)
  if(id!==actual)return
  const comprometido=p.consumido+p.reservado
  const t=r.trabajos[0]
  abrir('conexion','Producción con agentes',
   '<p><strong>'+esc(r.titulo)+'</strong> · '+(p.pausa?'En pausa':'Compartido por MCP')+'</p>'+
   (pendienteRemoto()?'<p>Hay cambios en otra versión. Tu borrador se conserva.</p>'+acciones(boton('compararBorrador','Comparar versiones')):'')+
   (t?fila(t.fase,t.avance+'%'):'')+
   acciones(control(p.pausa?'continuar':'pausar',p.pausa?'Reanudar':'Pausar agente')+control('privado','Dejar de compartir'))+
   (r.trabajos.some(x=>['espera','montaje'].includes(x.estado))?'<p>Al revocar o dejar de compartir, se cancelarán los trabajos pendientes del proyecto.</p>':'')+
   '<div class="budget">'+fila('Saldo disponible',p.saldo)+fila('Consumidos',p.consumido)+fila('Reservados',p.reservado)+
   fila('Máximo autorizado',p.limite??'Sin autorizar')+fila('Margen disponible',p.margen)+
   fila('Reserva para el montaje',q?q.maximo:'Pendiente')+'</div>'+
   (p.solicitado?'<p role="status">El agente solicita tu aprobación.</p>':'')+
   '<label>Máximo de créditos para todo el proyecto<input type="number" step="1" id="limite-proyecto" min="'+comprometido+'" value="'+(p.limite??(q?comprometido+q.maximo:''))+'"></label>'+
   (p.simulado===false?'<p>Al autorizar por 30 días, permites al agente enviar texto y audio a servicios externos y consumir créditos reales. Texto 1, voz 5, transcripción 5 y video 50 por solicitud. Puedes revocar el permiso. Las tareas enviadas pueden terminar.</p>':
   '<p>Solo producción local con créditos simulados durante 30 días. Puedes pausar o revocar el permiso. Las tareas ya enviadas pueden terminar.</p>')+
   acciones((p.limite!==null?control('revocar','Revocar permiso'):'')+control('aprobar','Autorizar presupuesto','primary')))
 }
 return {observar,acciones:{conexion,
  async controlProyecto(accion){
   const limite=el('limite-proyecto')?.valueAsNumber
   const p=proyecto()
   if(['continuar','aprobar'].includes(accion)&&(pendiente()||pendienteRemoto()))throw Error('Revisa y guarda tus cambios antes de continuar.')
   estado=await api('control-produccion',{proyecto:actual,revision:estado.revision,accion,limite})
   if(proyecto()!==p)return
   indicador();onEstado?.(estado);cerrar()
   notificar(({compartir:'Proyecto compartido',privado:'Acceso retirado',aprobar:'Presupuesto autorizado',revocar:'Permiso revocado',pausar:'Producción en pausa',continuar:'Producción reanudada'})[accion])
  },
  async compararBorrador(){
   const otro=await api('abrir',{proyecto:actual})
   const texto=p=>p.escenas.map(s=>s.frases.join(' ')+'\n'+s.descripcion).join('\n\n')
   abrir('conexion','Comparar narración e imágenes','<h3>Tu versión</h3><pre class="comparacion">'+esc(texto(proyecto()))+'</pre><h3>Versión guardada</h3><pre class="comparacion">'+esc(texto(otro))+'</pre><div class="acciones">'+boton('cerrar','Conservar mi borrador')+boton('cargarVer','Descartar mi borrador y cargar')+'</div>',true)
  },
  async cargarVer(){
   const p=await api('abrir',{proyecto:actual})
   cerrar();aplicar(p)
  }
 }}
}
