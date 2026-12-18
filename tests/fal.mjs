import {test} from 'node:test'
import assert from 'node:assert/strict'
import {probarContrato,verificarFal} from '../prototypes/estudio/fal.mjs'

test('El SDK construye la solicitud local sin enviar datos a fal',async()=>{
 assert.equal(await probarContrato(),true)
})
test('Sin clave no se abre la red',async()=>{
 let llamadas=0
 const r=await verificarFal(()=>'',async()=>{llamadas++})
 assert.equal(llamadas,0)
 assert.equal(r.estado,'configuracion')
})
test('Solo se permite la consulta fija de precio y se minimiza la respuesta',async()=>{
 const llamadas=[]
 const r=await verificarFal(()=>'ficticia',async(url,o)=>{
  llamadas.push([url,o])
  return Response.json({currency:'USD',pricing:'account',status:'complete',cost_total:'0.025',
   items:[{endpoint_id:'fal-ai/flux/dev'}],extra:'privado'})
 })
 assert.equal(llamadas.length,1)
 const [[url,o]]=llamadas
 assert.equal(url,'https://api.fal.ai/v1/models/pricing/estimate?expand=account_pricing')
 assert.equal(o.redirect,'error')
 assert.equal(o.headers.Authorization,'Key ficticia')
 assert.deepEqual(JSON.parse(o.body),{items:[{endpoint_id:'fal-ai/flux/dev',input:{image_size:{width:1024,height:1024},num_images:1}}]})
 assert.deepEqual(r,{estado:'verificada',usd:'0.025'})
})
test('Una respuesta parcial de cuenta no equivale a costo cero y una pública no acredita acceso',async()=>{
 for(const [pricing,estado] of [['account','autenticada'],['public','sin_confirmar']]){
  assert.deepEqual(await verificarFal(()=>'ficticia',async()=>Response.json({pricing,status:'partial',cost_total:null})),{estado})
 }
})
test('No se reintenta ni se propagan secretos ante rechazo o error de red',async()=>{
 let intentos=0
 const r=await verificarFal(()=>'ficticia',async()=>{intentos++;throw Error('ficticia')})
 assert.equal(intentos,1)
 assert.deepEqual(r,{estado:'red'})
 assert.deepEqual(await verificarFal(()=>'ficticia',async()=>new Response('ficticia',{status:401})),{estado:'rechazo',codigo:401})
})
