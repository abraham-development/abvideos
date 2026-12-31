import {randomUUID} from 'node:crypto'
import {exigir,huella,transaccion} from '../motor/base.mjs'
import {comprobarHerramienta} from '../mcp/herramientas.mjs'
import {crearContenido,editar} from './edicion.mjs'
import {planIA} from './secuencia.mjs'
import {desdeProyecto,validar,textoPrompts,textoNarracion,textoHojas} from './public/produccion.js'
import {duracion} from './public/montaje.js'

const pagina=(lista,{desde=0,cantidad=20})=>({total:lista.length,desde,items:lista.slice(desde,desde+cantidad)})
const identidad=p=>({proyecto:p.proyecto,revision:p.revision,titulo:p.titulo})
const etapas={generar_imagenes:'imagen',generar_narracion:'voz',generar_clips:'clips',exportar_video:'video'}
const select=(p,claves)=>Object.fromEntries(claves.map(k=>[k,p[k]]))

export function operaciones({db,org,ses,agente,salidas,encolar,cancelar,editor,recursos}){
 const uno=(sql,...args)=>db.prepare(sql).get(org,...args)
 const escribir=(sql,...args)=>db.prepare(sql).run(org,...args)
 const control=id=>uno('SELECT * FROM produccion WHERE org=? AND proyecto=?',id)
 const compartido=id=>control(id)?.acceso===1&&!uno('SELECT 1 FROM archivados WHERE org=? AND proyecto=?',id)
 const exigirAcceso=id=>exigir(compartido(id),'Proyecto no compartido o inexistente.')
 function presupuesto(id){
  const c=control(id)
  const {consumido=0,reservado=0}=uno('SELECT * FROM consumo_total WHERE org=? AND proyecto=?',id)??{}
  const limite=c?.vence>Date.now()?c.limite:null
  const saldo=ses.saldo().disponible
  return {compartido:!!c?.acceso,pausa:c?.pausa||'',solicitado:!!c?.solicitado,limite,consumido,reservado,saldo,
   margen:Math.max(0,Math.min(saldo,(limite??0)-consumido-reservado)),simulado:!recursos?.activo}
 }
 const mapDecision=x=>x?{decision:x.decision,paso:x.paso,estado:x.estado,pregunta:JSON.parse(x.pregunta_json),
  respuesta:x.respuesta_json?JSON.parse(x.respuesta_json):null,creado:x.creado,respondido:x.respondido}:null
 const decisionActual=id=>mapDecision(uno("SELECT * FROM decisiones_agente WHERE org=? AND proyecto=? AND estado IN ('pendiente','respondida') ORDER BY creado DESC LIMIT 1",id))
 const mapPedido=x=>({pedido:x.pedido,seccion:x.seccion,objetivo:JSON.parse(x.objetivo_json),mensaje:x.mensaje,estado:x.estado,nota:x.nota||'',creado:x.creado,resuelto:x.resuelto})
 const listarPedidos=(id,est='pendiente')=>(est==='todos'
  ?db.prepare('SELECT * FROM pedidos_usuario WHERE org=? AND proyecto=? ORDER BY creado DESC').all(org,id)
  :db.prepare('SELECT * FROM pedidos_usuario WHERE org=? AND proyecto=? AND estado=? ORDER BY creado DESC').all(org,id,est)).map(mapPedido)
 function estado(p){
  const trabajos=db.prepare(`SELECT r.trabajo,c.revision,r.estado,r.fase,r.avance,
   COALESCE(e.etapa,'video') etapa,
   (SELECT COALESCE(SUM(costo),0) FROM tareas t WHERE t.org=r.org AND t.trabajo=r.trabajo) costo
   FROM renders r JOIN trabajos j USING(org,trabajo) JOIN cotizaciones c USING(org,cotizacion)
   LEFT JOIN etapas_render e USING(org,trabajo)
   WHERE r.org=? AND c.proyecto=? ORDER BY r.rowid DESC LIMIT 10`).all(org,p.proyecto)
  const montaje=uno('SELECT trabajo,revision,tipo,estado,avance FROM montajes_render WHERE org=? AND proyecto=? ORDER BY rowid DESC LIMIT 1',p.proyecto)
  return {...identidad(p),presupuesto:presupuesto(p.proyecto),trabajos,montaje,
   decision:decisionActual(p.proyecto),pedidosPendientes:listarPedidos(p.proyecto,'pendiente').slice(0,10)}
 }
 function revisado(s,d){
  const p=s.abrir(d.proyecto)
  exigir(p.revision===d.revision,'La revisión cambió. Consulta el proyecto antes de continuar.')
  return p
 }
 function limpiarPendientes(p){
  for(const r of salidas())if(r.proyecto===p.proyecto&&r.revision!==p.revision&&['espera','montaje'].includes(r.estado))
   cancelar(r.trabajo)
 }
 function editarControl(d){
  return transaccion(db,()=>{
   const p=revisado(ses,d),id=d.proyecto
   if(d.accion!=='compartir')exigirAcceso(id)
   escribir('INSERT OR IGNORE INTO produccion(org,proyecto) VALUES(?,?)',id)
   const anterior=presupuesto(id)
   switch(d.accion){
    case 'compartir':
     escribir('UPDATE produccion SET acceso=1 WHERE org=? AND proyecto=?',id)
     break
    case 'privado':
     for(const t of salidas())if(t.proyecto===id&&['espera','montaje'].includes(t.estado))cancelar(t.trabajo)
     escribir("UPDATE produccion SET acceso=0,solicitado=0,pausa='',limite=NULL WHERE org=? AND proyecto=?",id)
     break
    case 'aprobar':
     exigir(Number.isSafeInteger(d.limite)&&d.limite>=anterior.consumido+anterior.reservado,'El límite no cubre los créditos comprometidos.')
     db.prepare("UPDATE produccion SET limite=?,solicitado=0,aprobado_por='local',aprobado_en=?,vence=? WHERE org=? AND proyecto=?")
      .run(d.limite,Date.now(),Date.now()+30*86400000,org,id)
     break
    case 'revocar':
     for(const t of salidas())if(t.proyecto===id&&['espera','montaje'].includes(t.estado))cancelar(t.trabajo)
     escribir("UPDATE produccion SET limite=NULL,pausa='usuario',solicitado=0 WHERE org=? AND proyecto=?",id)
     break
    case 'pausar':escribir("UPDATE produccion SET pausa='usuario' WHERE org=? AND proyecto=?",id);break
    case 'continuar':
     limpiarPendientes(p)
     escribir("UPDATE produccion SET pausa='' WHERE org=? AND proyecto=?",id);break
    default:throw Error('Control de producción inválido.')
   }
   return estado(p)
  })
 }
 function ejecutar(n,d){
  if(n==='listar_proyectos')return pagina(agente.proyectos().filter(p=>compartido(p.proyecto)).map(identidad),d)
  if(n==='crear_proyecto'){
   const datos=crearContenido(d)
   const p=agente.crear(d.titulo,datos.escenas,datos.contexto)
   escribir('INSERT INTO produccion(org,proyecto,acceso) VALUES(?,?,1)',p.proyecto)
   return identidad(p)
  }
  const id=d.proyecto,p=d.solicitud?revisado(agente,d):agente.abrir(id)
  const c=p.contexto
  const clips=p.escenas.map(s=>({clip:s.id,narracion:s.frases.join(' '),descripcion:s.descripcion,plano:c.planos[s.id]}))
  switch(n){
   case 'abrir_proyecto':
   case 'consultar_produccion':
    return {...estado(p),cantidad:clips.length,...select(c,['ritmo','musica','subtitulos','ficha','grupos','personajes','biblia'])}
   case 'listar_escenas':return {...identidad(p),...pagina(clips,d)}
   case 'revisar_produccion':{
    const {items,...resumen}=validar(desdeProyecto(p))
    return {...identidad(p),...resumen,...pagina(items,d)}
   }
   case 'leer_entregable':{
    const inicio=d.desde??0
    const fuente={guion:textoNarracion,prompts:textoPrompts,hojas:textoHojas}[d.tipo](desdeProyecto(p))
    const texto=fuente.slice(inicio,inicio+12000)
    return {...identidad(p),texto,siguiente:inicio+texto.length<fuente.length?inicio+texto.length:null}
   }
   case 'listar_versiones':return {...identidad(p),...pagina(db.prepare('SELECT revision,fecha FROM revisiones WHERE org=? AND proyecto=? ORDER BY revision DESC').all(org,id),d)}
   case 'comparar_versiones':{
    const mapa=r=>{
     const v=agente.abrir(id,r)
     return new Map(v.escenas.map((s,i)=>[s.id,huella([s,i,v.contexto.planos[s.id]])]))
    }
    const a=mapa(d.a),b=mapa(d.b)
    return {...identidad(p),...pagina([...new Set([...a.keys(),...b.keys()])].filter(k=>a.get(k)!==b.get(k)),d)}
   }
   case 'consultar_montaje':{
    const m=c.montaje??null
    return {...identidad(p),duracion:m?duracion(m):0,montaje:m,recursos:editor.ops.recursos({proyecto:id}),
     avisos:m?editor.ops['plan-montaje']({proyecto:id}).avisos:[]}
   }
   case 'estado_montaje':return {...identidad(p),trabajos:editor.ops['estado-montaje']({proyecto:id})}
   case 'resultados_tramo':return editor.ensayos.listar(d)
   case 'consultar_estado':return estado(p)
   case 'consultar_decision':{
    const fila=d.decision
     ?mapDecision(uno('SELECT * FROM decisiones_agente WHERE org=? AND proyecto=? AND decision=?',id,d.decision))
     :decisionActual(id)
    return {...identidad(p),decision:fila}
   }
   case 'leer_pedidos_usuario':
    return {...identidad(p),...pagina(listarPedidos(id,d.estado??'pendiente'),d)}
   case 'pedir_decision':{
    if(d.tipo==='opciones')exigir(Array.isArray(d.opciones)&&d.opciones.length>=2,'Indica al menos dos opciones.')
    const decId=randomUUID()
    const pregunta={titulo:d.titulo,mensaje:d.mensaje||'',tipo:d.tipo,opciones:d.opciones||[],
     vista:d.vista||'agente',minimo:d.minimo??null,maximo:d.maximo??null}
    escribir("UPDATE decisiones_agente SET estado='cancelada' WHERE org=? AND proyecto=? AND estado='pendiente'",id)
    db.prepare("INSERT INTO decisiones_agente(org,proyecto,decision,paso,estado,pregunta_json,creado) VALUES(?,?,?,?,'pendiente',?,?)")
     .run(org,id,decId,d.paso,JSON.stringify(pregunta),Date.now())
    return {...identidad(p),decision:decId,paso:d.paso,estado:'pendiente'}
   }
   case 'resolver_pedido_usuario':{
    const fila=uno('SELECT * FROM pedidos_usuario WHERE org=? AND proyecto=? AND pedido=?',id,d.pedido)
    exigir(fila,'Pedido no encontrado en este proyecto.')
    db.prepare("UPDATE pedidos_usuario SET estado='resuelto',nota=?,resuelto=? WHERE org=? AND proyecto=? AND pedido=?")
     .run(d.nota||'',Date.now(),org,id,d.pedido)
    return {...identidad(p),pedido:d.pedido,estado:'resuelto'}
   }
   case 'consultar_presupuesto':return presupuesto(id)
   case 'consultar_recurso':return recursos.consultar(d)
   case 'consultar_entregas':return pagina(salidas().filter(t=>t.proyecto===id&&t.estado==='listo').map(t=>({
    trabajo:t.trabajo,revision:t.revision,mp4:'/medios/'+t.trabajo+'.mp4',srt:'/medios/'+t.trabajo+'.srt'})),d)
   case 'cotizar_proyecto':{
    const q=agente.cotizar(id)
    return {...identidad(p),estimado:q.detalle.reduce((a,x)=>a+x.estimado,0),reserva:q.maximo,vence:q.vence,...presupuesto(id)}
   }
   case 'solicitar_aprobacion':
    exigir(!control(id).pausa,'Producción en pausa.')
    escribir('UPDATE produccion SET solicitado=1 WHERE org=? AND proyecto=?',id)
    return estado(p)
   case 'reanudar_produccion':
    exigir(control(id).pausa==='agente','Solo el usuario puede reanudar una pausa manual.')
    limpiarPendientes(p)
    escribir("UPDATE produccion SET pausa='' WHERE org=? AND proyecto=?",id)
    return estado(p)
  }
  exigir(!control(id).pausa,'Producción en pausa.')
  if(n==='generar_recurso')return recursos.iniciar(d,presupuesto(id))
  if(n==='analizar_tramo')return editor.ensayos.iniciar(d,true)
  if(n==='resolver_tramo'){
   const r=editor.ensayos.decidir(d,true)
   return {...identidad(r.proyecto),aplicado:r.aplicado}
  }
  if(n==='pausar_produccion'){
   escribir("UPDATE produccion SET pausa='agente' WHERE org=? AND proyecto=?",id)
   return estado(p)
  }
  // El Editor usa la misma API que la interfaz. Sus ediciones no esperan a los trabajos de escenas.
  if(n.endsWith('_montaje')){
   const base={proyecto:id,revision:p.revision}
   if(n==='preparar_montaje'){
    const r=editor.ops['montaje-desde-render']({...base,trabajo:d.trabajo})
    return {...identidad(r.proyecto),trabajo:r.trabajo}
   }
   if(n==='previsualizar_montaje')return editor.ops['previa-montaje']({...base,inicio:d.inicio,fin:d.fin})
   if(n==='exportar_montaje')return editor.ops['exportar-montaje'](base)
   const r=n==='instruir_montaje'?editor.ops['instruir-montaje']({...base,instruccion:d.instruccion,inicio:d.inicio,fin:d.fin,parcial:d.parcial}):
    editor.ops['editar-montaje']({...base,operacion:n==='restaurar_montaje'?
     {tipo:'restaurar',revision:d.origen,...(d.inicio!==undefined||d.fin!==undefined||d.pistas?{inicio:d.inicio,fin:d.fin,pistas:d.pistas}:{})}:d.operacion})
   const {proyecto:nuevo,...resto}=r
   return {...resto,...identidad(nuevo)}
  }
  if(n==='cancelar_trabajo'){
   exigir(agente.trabajo(d.trabajo).proyecto===id,'Trabajo ajeno al proyecto.')
   return cancelar(d.trabajo)
  }
  if(Object.hasOwn(etapas,n)){
   const etapa=etapas[n]
   exigir(!salidas().some(r=>r.proyecto===id&&['espera','montaje'].includes(r.estado)),'Ya existe una tarea en curso. Consulta el estado.')
   if(etapa!=='imagen'){
    const silencio=c.ficha?.voz==='ninguna'
    exigir(!silencio||etapa!=='voz','Este proyecto no usa voz.')
    exigir(silencio||p.escenas.every(s=>s.frases.length),'Completa la narración de los clips.')
   }
   if(d.modo==='ensayo')exigir(planIA(p).disponible,'El ensayo requiere los recursos guardados de El faro de arena.')
   const q=agente.cotizar(id,['imagen','voz'].includes(etapa)?etapa:null)
   if(d.modo==='ensayo')escribir('INSERT INTO ensayos_render VALUES(?,?)',q.cotizacion)
   const j=agente.confirmar(q.cotizacion,q.cotizacion,q.maximo)
   encolar(j.trabajo,etapa)
   return {proyecto:id,trabajo:j.trabajo,etapa,presupuesto:presupuesto(id)}
  }
  exigir(!estado(p).trabajos.some(t=>['espera','montaje'].includes(t.estado)),'Pausa el trabajo y edita desde el estudio o espera a que termine.')
  const origen=n==='restaurar_version'?agente.abrir(id,d.origen):p
  const v=editar(origen,n,d)
  const guardado=agente.guardar(id,p.revision,v.escenas,v.contexto)
  if(n==='crear_avatar')return {...identidad(guardado),avatar:v.contexto.personajes.at(-1).id,clips:d.clips}
  const nuevo=n==='duplicar_clip'?v.escenas[v.escenas.findIndex(s=>s.id===d.clip)+1]:n==='agregar_clip'?v.escenas.at(-1):null
  return {...identidad(guardado),...(nuevo?{clip:nuevo.id}:{})}
 }
 function llamar(nombre,datos){
  const lectura=comprobarHerramienta(nombre,datos)
  return transaccion(db,()=>{
   if(datos.proyecto)exigirAcceso(datos.proyecto)
   if(lectura)return ejecutar(nombre,datos)
   const clave=huella([nombre,datos])
   const antes=uno('SELECT * FROM solicitudes_agente WHERE org=? AND solicitud=?',datos.solicitud)
   if(antes){
    exigirAcceso(antes.proyecto)
    exigir(clave===antes.huella,'Identificador de solicitud usado para otra acción.')
    return JSON.parse(antes.resultado)
   }
   const r=ejecutar(nombre,datos)
   escribir('INSERT INTO solicitudes_agente VALUES(?,?,?,?,?)',datos.solicitud,datos.proyecto??r.proyecto,clave,JSON.stringify(r))
   return r
  })
 }
 function responderDecision(d){
  return transaccion(db,()=>{
   const p=ses.abrir(d.proyecto),id=p.proyecto
   const fila=uno("SELECT * FROM decisiones_agente WHERE org=? AND proyecto=? AND decision=? AND estado='pendiente'",id,d.decision)
   exigir(fila,'Esta decisión ya fue respondida o reemplazada.')
   const valor=typeof d.valor==='string'?d.valor.trim():d.valor
   const nota=typeof d.nota==='string'?d.nota.trim().slice(0,2800):''
   const etiqueta=typeof d.etiqueta==='string'?d.etiqueta.trim().slice(0,200):''
   exigir((valor!==undefined&&valor!==null&&valor!=='')||nota,'Elige una opción o escribe una respuesta.')
   if(typeof valor==='string')exigir(valor.length<=60000,'La respuesta supera el límite permitido.')
   const resp=JSON.stringify({valor:valor??'',etiqueta,nota})
   exigir(resp.length<=62000,'Respuesta demasiado larga.')
   db.prepare("UPDATE decisiones_agente SET estado='respondida',respuesta_json=?,respondido=? WHERE org=? AND proyecto=? AND decision=?")
    .run(resp,Date.now(),org,id,d.decision)
   return estado(p)
  })
 }
 function crearPedidoUsuario(d){
  return transaccion(db,()=>{
   const p=ses.abrir(d.proyecto),id=p.proyecto
   const secciones=['agente','escenas','guion','personajes','audio','editor']
   exigir(secciones.includes(d.seccion),'Sección inválida para el pedido.')
   const mensaje=typeof d.mensaje==='string'?d.mensaje.trim():''
   exigir(mensaje.length>=1&&mensaje.length<=2800,'Escribe qué cambio quieres pedir al agente.')
   const objJson=JSON.stringify(d.objetivo&&typeof d.objetivo==='object'?d.objetivo:{})
   exigir(objJson.length<=4000,'Selección demasiado grande.')
   const pedidoId=randomUUID()
   db.prepare("INSERT INTO pedidos_usuario(org,proyecto,pedido,seccion,objetivo_json,mensaje,estado,creado) VALUES(?,?,?,?,?,?,'pendiente',?)")
    .run(org,id,pedidoId,d.seccion,objJson,mensaje,Date.now())
   return {pedido:pedidoId,estado:estado(p)}
  })
 }
 function descartarPedidoUsuario(d){
  return transaccion(db,()=>{
   const p=ses.abrir(d.proyecto),id=p.proyecto
   db.prepare("UPDATE pedidos_usuario SET estado='descartado',resuelto=? WHERE org=? AND proyecto=? AND pedido=? AND estado='pendiente'")
    .run(Date.now(),org,id,d.pedido)
   return estado(p)
  })
 }
 return {llamar,editarControl,estado,control,presupuesto,responderDecision,crearPedidoUsuario,descartarPedidoUsuario}
}
