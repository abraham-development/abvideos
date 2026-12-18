import test from 'node:test'
import assert from 'node:assert/strict'
import {ejemplo,nuevo} from '../prototypes/estudio/modelo.mjs'
import {planIA,ensayar,ejecutarCola} from '../prototypes/estudio/secuencia.mjs'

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
