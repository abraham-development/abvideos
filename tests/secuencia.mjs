import test from 'node:test'
import assert from 'node:assert/strict'
import {ejemplo,nuevo} from '../prototypes/estudio/modelo.mjs'
import {planIA,ensayar,ejecutarCola,tarifasPlan,tarifasFal,exigirPrecio} from '../prototypes/estudio/secuencia.mjs'
import {cotizarPlan} from '../prototypes/estudio/public/tarifas.js'

const ficticias={
 imagen:{modelo:'Imagen ficticia',estado:'completa',precio:7000,creditos:2},
 video:{modelo:'Clip ficticio',estado:'completa',precio:40000,creditos:3}
}
const plan=(animar,tarifas=ficticias)=>({tomas:[{id:'uno',animar}],unidades:{imagen:1,video:5},tarifas})

test('La historia propia queda separada del piloto',async()=>{
 const p=planIA(nuevo({guion:'La lluvia cesa.\n\nUna niña abre la ventana.'}))
 assert.equal(p.disponible,false)
 assert.equal(p.tomas.length,2)
 assert.match(p.tomas[0].prompt,/lluvia/)
 assert.doesNotMatch(p.tomas[0].prompt,/faro|ventana/)
 await assert.rejects(ensayar(p),/sin recurso/)
})
test('El piloto mantiene el orden y usa dos clips',async()=>{
 const p=planIA(ejemplo())
 assert.match(p.tomas[0].prompt,/Elena/)
 const recursos=await ensayar(p)
 assert.deepEqual(recursos.map(t=>t.video),[false,false,true,false,true,false])
 assert.equal(recursos[4].corte,25)
})
test('No hay transporte implícito ni segundo envío tras un error',async()=>{
 const {imagen}=planIA(ejemplo())
 await assert.rejects(ejecutarCola(imagen,{}),/transporte/)
 let envios=0
 await assert.rejects(ejecutarCola(imagen,{},async()=>{
  envios++
  return Response.json({detail:'Prueba'},{status:503})
 }))
 assert.equal(envios,1)
})
test('La cola espera y recoge un único resultado',async()=>{
 const {imagen}=planIA(ejemplo())
 const respuestas=[{request_id:'uno'},{status:'IN_PROGRESS'},{status:'COMPLETED'},{images:[]}]
 const metodos=[]
 const datos=await ejecutarCola(imagen,{prompt:'Faro'},async(url,op)=>{
  metodos.push(op.method)
  return Response.json(respuestas.shift())
 })
 assert.deepEqual(metodos,['POST','GET','GET','GET'])
 assert.deepEqual(datos,{images:[]})
})
test('Una imagen separa el costo del proveedor de los créditos internos',()=>{
 const c=exigirPrecio(plan(false))
 assert.deepEqual(c.escenas[0].lineas,[{recurso:'imagen',modelo:'Imagen ficticia',cantidad:1,costo:7000,creditos:2}])
 assert.equal(c.costo,7000)
 assert.equal(c.creditos,2)
})
test('Una imagen con clip suma cinco segundos de video por escena',()=>{
 const c=cotizarPlan(plan(true))
 assert.deepEqual(c.escenas[0].lineas.map(l=>[l.recurso,l.cantidad,l.costo,l.creditos]),
  [['imagen',1,7000,2],['video',5,200000,15]])
 assert.equal(c.costo,207000)
 assert.equal(c.creditos,17)
 assert.deepEqual(c.pendientes,[])
})
test('Una tarifa incompleta deja el costo pendiente y bloquea el envío',async()=>{
 for(const video of [{modelo:'Clip ficticio',estado:'parcial',precio:40000,creditos:3},
   {modelo:'Clip ficticio',estado:'completa',precio:0,creditos:3},{modelo:'Clip ficticio',estado:'completa',precio:40000},undefined]){
  const p=plan(true,{...ficticias,video})
  const c=cotizarPlan(p)
  assert.equal(c.escenas[0].lineas[1].costo,null)
  assert.equal(c.escenas[0].costo,null)
  assert.equal(c.costo,null)
  assert.equal(c.creditos,null)
  let envios=0
  await assert.rejects(async()=>{
   exigirPrecio(p)
   await ejecutarCola('ficticio',{},async()=>{envios++})
  },/Costo pendiente/)
  assert.equal(envios,0)
 }
 assert.equal(cotizarPlan(plan(false,{...ficticias,video:undefined})).costo,7000)
})
test('Las tarifas del plan salen del panel y respetan las pausas',()=>{
 const config={proveedores:[{id:'fal',activo:true,credencial:true}],modelos:[
  {id:'a',proveedor:'fal',tipo:'imagen',nombre:'FLUX.2 Klein 4B',activo:true,precio:5000,creditos:5}]}
 const p=planIA(ejemplo(),config)
 assert.deepEqual(p.tarifas.imagen,{modelo:'FLUX.2 Klein 4B',estado:'completa',precio:5000,creditos:5})
 assert.equal(p.tarifas.video.estado,'pendiente')
 assert.throws(()=>exigirPrecio(p),/Costo pendiente de MiniMax H3 Max/)
 const c=cotizarPlan(p)
 assert.deepEqual(c.escenas.map(e=>e.costo),[5000,5000,null,5000,null,5000])
 config.modelos.push({id:'b',proveedor:'fal',tipo:'video',nombre:'MiniMax H3 Max',activo:true,precio:50000,creditos:4})
 assert.equal(exigirPrecio(planIA(ejemplo(),config)).costo,6*5000+2*5*50000)
 config.proveedores[0].credencial=false
 assert.equal(planIA(ejemplo(),config).tarifas.imagen.estado,'pendiente')
 assert.equal(planIA(ejemplo()).tarifas.imagen.estado,'pendiente')
})
test('La estimación de fal no se mezcla con precios simulados y respeta margen y pausas',()=>{
 const config={valor:10000,meta:50,proveedores:[{id:'fal',activo:true,credencial:true}],modelos:[
  {id:'a',proveedor:'fal',tipo:'imagen',nombre:'FLUX.2 Klein 4B',activo:true,precio:5000,creditos:5}]}
 const parcial=planIA(ejemplo(),config,{
  imagen:{estado:'pendiente',motivo:'not_supported'},
  video:{estado:'completa',costo:400000}
 })
 assert.equal(parcial.origen,'fal')
 assert.deepEqual(parcial.tarifas.imagen,{modelo:'FLUX.2 Klein 4B',origen:'fal',estado:'pendiente',motivo:'not_supported'})
 assert.deepEqual(parcial.tarifas.video,{modelo:'MiniMax H3 Max',origen:'fal',estado:'completa',costo:400000,creditos:80})
 assert.throws(()=>exigirPrecio(parcial),/Costo pendiente de FLUX\.2 Klein 4B/)
 const completa=planIA(ejemplo(),config,{
  imagen:{estado:'completa',costo:5000},
  video:{estado:'completa',costo:333333}
 })
 const c=exigirPrecio(completa)
 assert.equal(c.costo,6*5000+2*333333)
 assert.equal(c.creditos,6*5+2*67)
 config.proveedores[0].activo=false
 assert.equal(tarifasFal({imagen:{estado:'completa',costo:5000}},config).imagen.estado,'pendiente')
})
