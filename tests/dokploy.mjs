import assert from 'node:assert/strict'
import {randomUUID} from 'node:crypto'
import {setTimeout as espera} from 'node:timers/promises'
import {backup,DatabaseSync} from 'node:sqlite'
import {spawnSync} from 'node:child_process'
import {copyFileSync,readFileSync} from 'node:fs'
import {conector} from '../prototypes/estudio/conectores.mjs'
process.env.ABVIDEOS_PILOTO_ID='funnel-'+randomUUID()
const {administrarInvitados}=await import('../prototypes/estudio/invitados.mjs')
const {sesionLocal}=await import('../prototypes/estudio/sesion-local.mjs')
const {cuentas}=await import('../prototypes/estudio/cuentas.mjs')
const {operaciones}=await import('../prototypes/estudio/operaciones.mjs')
const {operacionesEditor}=await import('../prototypes/estudio/editor.mjs')
const {recursosIA}=await import('../prototypes/estudio/recursos-ia.mjs')
const {path,inspect}=await import('../prototypes/faro/escenas.mjs')
const lab=process.env.ABVIDEOS_PILOTO_ID
const cfg={env:{},clave:()=>randomUUID(),dormir:async()=>{}}
const aislado=spawnSync(process.execPath,['--input-type=module','-e',`
 import {claveFal} from './prototypes/estudio/credenciales.mjs'
 if(claveFal()!=='ficticia'||process.env.FAL_KEY)process.exit(1)
`],{env:{SystemRoot:process.env.SystemRoot,ABVIDEOS_CONTENEDOR:'1',FAL_KEY:'ficticia'}})
assert.equal(aislado.status,0)
assert.throws(()=>conector('voz',{clave:()=>null}))
for(const tipo of ['texto','voz','transcripcion','video','alterno']){
 const cola=tipo==='alterno'?[{data:[{task_id:'abc'}]},{data:{status:'completed',result:{videos:[{url:['https://cdn.apimart.ai/video']}]}}}]:
 tipo==='video'?[{request_id:'abc',status_url:'https://queue.fal.run/requests/abc/status',response_url:'https://queue.fal.run/requests/abc'},{status:'COMPLETED'},{video:{url:'https://v3.fal.media/video'}}]:
 tipo==='texto'?[{choices:[{message:{content:'Guion'}}]}]:tipo==='transcripcion'?[{text:'Voz'}]:[]
 const ejecutar=conector(tipo==='alterno'?'video':tipo,{...cfg,env:{ABVIDEOS_VIDEO:tipo==='alterno'?'apimart':'fal'},http:async(url,o)=>{
  assert.equal(o.redirect,'error')
  if(url.endsWith('/video'))assert.equal(o.headers,undefined)
  return cola.length?Response.json(cola.shift()):new Response('audio/video')
 }})
 const r=await ejecutar({texto:'Prueba',archivo:import.meta.filename,remoto:id=>assert.equal(id,'abc')})
 assert.ok(r.texto||r.flujo)
 assert.equal(cola.length,0)
}
console.log('Contratos simulados de texto, voz, transcripción y dos rutas de video correctos.')
const local=sesionLocal(lab,true)
const {db,ses,org,autor:agente}=local
await cuentas(local).titular('laboratorio@example.test',randomUUID())
process.env.ABVIDEOS_CONTENEDOR='1'
const administrar=administrarInvitados(local,Date.now)
assert.throws(()=>administrar(randomUUID(),{accion:'limite-ia',cantidad:500}),/denegado/)
administrar(org,{accion:'abonar',org,cantidad:50,operacion:randomUUID()})
const editor=operacionesEditor({db,org,ses,salidas:()=>[],servidor:true})
const env={ABVIDEOS_IA_MENSUAL:'0'}
let llamadas=0
const recursos=recursosIA({db,org,ses,editor,env,activo:true,conectar:()=>async()=>{
 llamadas++
 if(llamadas>1)throw Error('Tiempo agotado')
 return {texto:'Hecho'}
}})
const api=operaciones({db,org,ses,agente,editor,recursos,salidas:()=>[]})
const {proyecto,revision}=api.llamar('crear_proyecto',{titulo:'Ensayo',guion:'Un faro junto al mar.',solicitud:randomUUID()})
const d={proyecto,revision,solicitud:randomUUID(),tipo:'texto',texto:'Faro',aceptarCreditos:1}
const pedir=datos=>api.llamar('generar_recurso',datos)
async function ver({trabajo}){
 for(let i=0;i<600;i++){
  await espera(100)
  const r=api.llamar('consultar_recurso',{proyecto,trabajo})
  if(!['espera','procesando'].includes(r.estado))return r
 }
 throw Error('Tiempo agotado')
}
try{
 assert.throws(()=>pedir(d),/mensual/)
 administrar(org,{accion:'limite-ia',cantidad:2})
 assert.throws(()=>pedir(d),/Saldo/)
 db.prepare('UPDATE produccion SET limite=20,vence=? WHERE proyecto=?').run(Date.now()+600000,proyecto)
 const a=pedir(d)
 assert.deepEqual(pedir(d),a)
 assert.equal(ses.saldo().reservado,1)
 assert.equal((await ver(a)).resultado.texto,'Hecho')
 assert.equal(ses.saldo().consumido,1)
 assert.equal(llamadas,1)
 const b=pedir({...d,solicitud:randomUUID()})
 assert.equal((await ver(b)).estado,'conciliar')
 assert.equal(ses.saldo().reservado,1)
 assert.throws(()=>pedir({...d,solicitud:randomUUID()}),/mensual/)
 assert.equal(llamadas,2)
 const liberar={accion:'liberar-reserva',operacion:b.trabajo}
 assert.throws(()=>administrar(randomUUID(),liberar),/denegado/)
 administrar(org,liberar)
 assert.throws(()=>administrar(org,liberar),/resolvió/)
 assert.equal(ses.saldo().reservado,0)
 assert.throws(()=>pedir({...d,texto:'Otro contenido'}),/otra acción/)
 assert.throws(()=>api.llamar('consultar_recurso',{proyecto,trabajo:randomUUID()}),/inexistente/)
 assert.throws(()=>pedir({...d,solicitud:randomUUID(),tipo:'video',aceptarCreditos:0}),/tarifa/)
 const rechazo=conector('video',{...cfg,http:async()=>Response.json({request_id:'abc',status_url:'https://example.org/requests/abc/status'} )})
 await assert.rejects(rechazo({texto:'Ensayo',remoto:()=>{}}),/Cola inválida/)
 console.log('Límite cero, autorización, idempotencia, reserva y conciliación correctos.')
 if(process.argv.includes('--grafico')){
  const r=await ver(pedir({...d,solicitud:randomUUID(),tipo:'grafico',aceptarCreditos:0}))
  assert.equal(r.estado,'listo')
  const archivo=ses.recursos(proyecto).find(x=>x.recurso===r.resultado.recurso).archivo
  assert.equal(inspect(path(archivo)).streams[0].nb_frames,'90')
  copyFileSync(path(archivo),path('copia.mp4'))
  await backup(db,path('copia.sqlite'))
  const copia=new DatabaseSync(path('copia.sqlite'),{readOnly:true})
  try{
   assert.equal(copia.prepare('PRAGMA integrity_check').get().integrity_check,'ok')
   const restaurado=copia.prepare('SELECT archivo FROM recursos_proyecto WHERE org=? AND proyecto=? AND recurso=?').get(org,proyecto,r.resultado.recurso)
   assert.deepEqual(readFileSync(path(restaurado.archivo)),readFileSync(path('copia.mp4')))
   assert.equal(copia.prepare('SELECT consumido FROM consumo_total WHERE org=? AND proyecto=?').get(org,proyecto).consumido,1)
   console.log('Copia independiente de SQLite, saldo y MP4 verificados.')
  }finally{copia.close()}
  console.log('Título importado en el Editor, 90 fotogramas.')
 }
}finally{editor.cerrar();local.cola.cerrar();local.prov.cerrar();local.motor.cerrar()}
