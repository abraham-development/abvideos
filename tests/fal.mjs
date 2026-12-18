import {test} from 'node:test'
import assert from 'node:assert/strict'
import {probarContrato,verificarFal,estimarPlanFal} from '../prototypes/estudio/fal.mjs'
import {usdAMicro} from '../prototypes/estudio/public/tarifas.js'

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
test('La conversión de USD a millonésimas evita coma flotante y nunca trunca a cero',()=>{
 assert.equal(usdAMicro('0.400000000'),400000)
 assert.equal(usdAMicro('0.29'),290000)
 assert.equal(usdAMicro('0.14'),140000)
 assert.equal(usdAMicro('0.000000100'),1)
 assert.equal(usdAMicro('0.005000001'),5001)
 for(const invalido of ['0','0.000000000','-0.01','1e-3',' 0.1','999999999',null,undefined]){
  assert.equal(usdAMicro(invalido),null)
 }
})
test('La estimación del plan usa entradas sintéticas fijas y evalúa cada modelo por separado',async()=>{
 const cuerpos=[]
 const r=await estimarPlanFal(()=>'ficticia',async(url,o)=>{
  cuerpos.push(JSON.parse(o.body))
  return Response.json({
   currency:'USD',pricing:'account',status:'partial',cost_total:null,
   items:[
    {endpoint_id:'fal-ai/flux-2/klein/4b',status:'unavailable',cost_total:null,warnings:[],error:{type:'not_supported'}},
    {endpoint_id:'minimax/h3-max/image-to-video',status:'complete',cost_total:'0.400000000',warnings:[],
     per_request:{components:[{metric:'video_seconds',confidence:'exact'}]}}
   ]
  })
 })
 assert.equal(cuerpos.length,1)
 assert.deepEqual(cuerpos[0],{items:[
  {endpoint_id:'fal-ai/flux-2/klein/4b',input:{prompt:'Ilustracion',image_size:{width:1024,height:576},num_images:1,output_format:'png'}},
  {endpoint_id:'minimax/h3-max/image-to-video',input:{prompt:'Movimiento',image_url:'https://example.com/1.png',duration:5,resolution:'768P'}}
 ]})
 assert.deepEqual(r,{estado:'cuenta',items:{
  imagen:{estado:'pendiente',motivo:'not_supported'},
  video:{estado:'completa',usd:'0.400000000',costo:400000}
 }})
})
test('Descuentos sin confirmar, respuestas parciales o precios públicos quedan bloqueados',async()=>{
 const descuento=await estimarPlanFal(()=>'ficticia',async()=>Response.json({
  currency:'USD',pricing:'account',status:'complete',items:[
   {endpoint_id:'fal-ai/flux-2/klein/4b',status:'complete',cost_subtotal:'0.005000000',cost_total:null,warnings:[{type:'discount_unavailable'}]},
   {endpoint_id:'minimax/h3-max/image-to-video',status:'partial',cost_total:'0.400000000',warnings:[{type:'quantity_unavailable'}]}
  ]
 }))
 assert.deepEqual(descuento,{estado:'cuenta',items:{
  imagen:{estado:'pendiente',motivo:'discount_unavailable'},
  video:{estado:'pendiente',motivo:'quantity_unavailable'}
 }})
 assert.deepEqual(await estimarPlanFal(()=>'ficticia',async()=>Response.json({currency:'USD',pricing:'public',items:[]})),
  {estado:'sin_confirmar'})
 assert.deepEqual(await estimarPlanFal(()=>'',async()=>{throw Error('red')}),{estado:'configuracion'})
})
