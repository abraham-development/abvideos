import assert from 'node:assert/strict'
import {once} from 'node:events'
import {randomUUID} from 'node:crypto'
import {createInterface} from 'node:readline'
import {spawn} from 'node:child_process'
import {iniciar} from '../prototypes/estudio/servidor.mjs'

export async function cliente(puerto){
 const proc=spawn(process.execPath,['prototypes/mcp/servidor.mjs'],{windowsHide:true,
  env:{SystemRoot:process.env.SystemRoot,ABVIDEOS_PUERTO:String(puerto)},stdio:['pipe','pipe','inherit']})
 const lineas=createInterface({input:proc.stdout})[Symbol.asyncIterator]()
 let numero=0
 const enviar=(method,params,id)=>proc.stdin.write(JSON.stringify({jsonrpc:'2.0',id,method,params})+'\n')
 async function enviarYLeer(method,params){
  enviar(method,params,++numero)
  const {value}=await lineas.next()
  const r=JSON.parse(value)
  assert.equal(r.id,numero)
  if(r.error)throw Error(r.error.message)
  if(r.result.isError)throw Error(r.result.content[0].text)
  return r.result
 }
 const cerrar=()=>proc.stdin.end()
 try{
  const r=await enviarYLeer('initialize',{protocolVersion:'2025-06-18',capabilities:{},clientInfo:{name:'prueba',version:'1'}})
  assert.equal(r.serverInfo.name,'abvideos')
  enviar('notifications/initialized',{})
  const {tools}=await enviarYLeer('tools/list',{})
  assert.ok(tools.some(t=>t.name==='exportar_video'))
  assert.equal(new Set(tools.map(t=>t.name)).size,tools.length)
  const llamar=async(name,args={})=>(await enviarYLeer('tools/call',{name,arguments:args})).structuredContent
  return Object.assign(llamar,{cerrar})
 }catch(e){cerrar();throw e}
}
export async function api(puerto,n,d={}){
 const origin='http://127.0.0.1:'+puerto
 const r=await fetch(origin+'/api/'+n,{method:'POST',headers:{Origin:origin,'Content-Type':'application/json'},body:JSON.stringify(d)})
 const v=await r.json()
 if(!r.ok)throw Error(v.error)
 return v
}
async function probar(){
 const lab='prueba-'+randomUUID()
 let server=iniciar(lab,0)
 await once(server,'listening')
 const port=server.address().port
 const a=await cliente(port),b=await cliente(port)
 try{
  const web=(n,d)=>api(port,n,d)
  const privado=(await web('inicio')).proyectos[0]
  await assert.rejects(a('abrir_proyecto',{proyecto:privado.proyecto}),/no compartido/)
  await assert.rejects(a('aprobar'),/desconocida/)
  assert.equal((await a('listar_proyectos')).total,0)
  const inicial={titulo:'La arena',guion:'Llega la tarde.\n\nCruzan el puerto.\n\nSale la luna.',solicitud:randomUUID()}
  const p=await a('crear_proyecto',inicial)
  assert.deepEqual(await b('crear_proyecto',inicial),p)
  const ref={proyecto:p.proyecto}
  const leer=(n,d={})=>b(n,{...ref,...d})
  const escribir=async(n,d={})=>{
   const r=await a(n,{...ref,revision:p.revision,solicitud:randomUUID(),...d})
   if(r.revision)p.revision=r.revision
   return r
  }
  const ids=(await leer('listar_escenas')).items.map(x=>x.clip)
  const edicion={clip:ids[1],narracion:'Una nueva frase.',solicitud:randomUUID()}
  await escribir('editar_clip',edicion)
  assert.equal(p.revision,2)
  assert.equal((await leer('listar_escenas',{desde:1,cantidad:1})).items[0].narracion,edicion.narracion)
  await assert.rejects(escribir('editar_clip',{...edicion,narracion:'otra'}),/solicitud/)
  await assert.rejects(escribir('editar_clip',{clip:ids[1],revision:1}),/revisión/)
  await escribir('guardar_escena',{escena:'e01',titulo:'Llegada',clips:ids.slice(0,2)})
  await escribir('guardar_personaje',{personaje:'ana',nombre:'Ana',descripcion:'Pelo rojo.'})
  await escribir('asignar_personajes',{clip:ids[1],personajes:['ana']})
  await escribir('actualizar_guion',{textos:[{clip:ids[2],narracion:'Fin.'}]})
  await escribir('configurar_voz',{ritmo:1})
  await escribir('configurar_musica',{activo:false})
  await escribir('configurar_subtitulos',{activo:false})
  await escribir('ordenar_clips',{clips:ids.toReversed()})
  assert.equal((await web('abrir',ref)).escenas[0].id,ids[2])
  assert.equal((await leer('comparar_versiones',{a:1,b:2})).total,1)
  await escribir('restaurar_version',{origen:2})
  const copia=await escribir('duplicar_clip',{clip:ids[0]})
  await escribir('quitar_clip',{clip:copia.clip})
  assert.equal((await leer('revisar_produccion')).clips,3)
  assert.match((await leer('leer_entregable',{tipo:'guion'})).texto,/Una nueva frase/)
  assert.equal((await leer('listar_versiones')).total,p.revision)
  const presupuesto=await leer('cotizar_proyecto')
  assert.doesNotMatch(JSON.stringify(presupuesto),/proveedor|tarifa|entrada|modelo|usd/i)
  await assert.rejects(escribir('exportar_video'),/Autoriza/)
  await escribir('solicitar_aprobacion')
  const control=(accion,limite)=>web('control-produccion',{...ref,revision:p.revision,accion,limite})
  await control('aprobar',presupuesto.reserva-1)
  await assert.rejects(escribir('exportar_video'),/insuficiente/)
  await control('aprobar',presupuesto.reserva)
  const lanzamiento=await escribir('exportar_video')
  await control('pausar')
  await assert.rejects(escribir('reanudar_produccion'),/usuario/)
  await assert.rejects(escribir('configurar_voz',{ritmo:0}),/pausa/)
  await new Promise(resolve=>server.close(resolve))
  server=iniciar(lab,port);await once(server,'listening')
  assert.equal((await leer('consultar_presupuesto')).pausa,'usuario')
  assert.equal((await leer('consultar_presupuesto')).margen,0)
  await control('continuar')
  await escribir('cancelar_trabajo',{trabajo:lanzamiento.trabajo})
  await control('revocar')
  assert.equal((await leer('consultar_presupuesto')).limite,null)
  await control('privado')
  await assert.rejects(leer('consultar_estado'),/no compartido/)
  const otro=await b('crear_proyecto',{titulo:'El camino',plantilla:'biblica',solicitud:randomUUID()})
  const plan=await a('guardar_plan',{proyecto:otro.proyecto,revision:1,estructurar:true,solicitud:randomUUID()})
  assert.equal((await web('abrir',{proyecto:plan.proyecto})).escenas.length,60)
  assert.equal((await a('revisar_produccion',{proyecto:plan.proyecto})).clips,60)
  assert.ok((await b('leer_entregable',{proyecto:plan.proyecto,tipo:'prompts'})).texto.length>100)

  // Interacción bidireccional con decisiones y pedidos desde la web (ADR 028).
  const dec=await a('pedir_decision',{proyecto:plan.proyecto,revision:plan.revision,solicitud:randomUUID(),
   paso:'formato',titulo:'¿Qué formato prefieres?',mensaje:'Elige primero la proporción.',tipo:'opciones',
   opciones:[{id:'16:9',titulo:'Horizontal · 16:9',sugerida:true},{id:'9:16',titulo:'Vertical · 9:16'}]})
  assert.equal(dec.estado,'pendiente')
  assert.equal((await b('consultar_decision',{proyecto:plan.proyecto,decision:dec.decision})).decision.estado,'pendiente')
  await web('responder-decision',{proyecto:plan.proyecto,decision:dec.decision,valor:'9:16',etiqueta:'Vertical · 9:16',nota:'Para Reels'})
  const leida=await b('consultar_decision',{proyecto:plan.proyecto,decision:dec.decision})
  assert.equal(leida.decision.estado,'respondida')
  assert.equal(leida.decision.respuesta.valor,'9:16')
  assert.equal(leida.decision.respuesta.nota,'Para Reels')
  await assert.rejects(web('responder-decision',{proyecto:plan.proyecto,decision:dec.decision,valor:'16:9'}),/ya fue respondida/)

  const ped=await web('crear-pedido-agente',{proyecto:plan.proyecto,seccion:'escenas',objetivo:{clip:'c01'},mensaje:'Cambia la luz a amanecer'})
  const listaPed=await a('leer_pedidos_usuario',{proyecto:plan.proyecto,estado:'pendiente'})
  assert.equal(listaPed.items.length,1)
  assert.equal(listaPed.items[0].pedido,ped.pedido)
  assert.equal(listaPed.items[0].mensaje,'Cambia la luz a amanecer')
  await b('resolver_pedido_usuario',{proyecto:plan.proyecto,revision:plan.revision,solicitud:randomUUID(),pedido:ped.pedido,nota:'Actualizado en c01'})
  assert.equal((await a('leer_pedidos_usuario',{proyecto:plan.proyecto,estado:'pendiente'})).items.length,0)
  assert.equal((await a('leer_pedidos_usuario',{proyecto:plan.proyecto,estado:'resuelto'})).items.length,1)
  await assert.rejects(a('leer_pedidos_usuario',{proyecto:p.proyecto}),/no compartido/)

  console.log('Dos clientes MCP, edición, historial, aislamiento, presupuesto, decisiones y recuperación correctos.')
 }finally{a.cerrar();b.cerrar();server.close()}
}
if(import.meta.main)await probar()
