import {test} from 'node:test'
import assert from 'node:assert/strict'
import {verificarVercel} from '../prototypes/estudio/credenciales.mjs'
import {enviarUnaVez} from '../prototypes/estudio/piloto-edicion.mjs'
import {hash} from '../prototypes/faro/escenas.mjs'
import {mkdtempSync,readFileSync} from 'node:fs'
import {resolve} from 'node:path'

test('Vercel solo recibe su propia clave en la cabecera y no devuelve datos privados',async()=>{
 const clave='secreto-ficticio'
 let pedido
 const r=await verificarVercel(()=>clave,async(url,op)=>{
  pedido={url,op}
  return Response.json({balance:123,detalle:clave})
 })
 assert.equal(pedido.url,'https://ai-gateway.vercel.sh/v1/credits')
 assert.equal(pedido.op.headers.Authorization,'Bearer '+clave)
 assert.equal(pedido.op.redirect,'error')
 assert.equal(pedido.op.body,undefined)
 assert.deepEqual(r,{estado:'autenticada'})
 assert.deepEqual(await verificarVercel(()=>clave,async()=>{throw Error(clave)}),{estado:'indisponible'})
 assert.deepEqual(await verificarVercel(()=>clave,async()=>new Response(clave,{status:401})),{estado:'rechazada'})
 assert.deepEqual(await verificarVercel(()=>undefined,()=>assert.fail()),{estado:'configuracion'})
})

test('un envío simulado de edición no se duplica ante un reintento o respuesta perdida',async()=>{
 const dir=mkdtempSync(resolve('.tools','piloto-prueba-'))
 for(const fallo of [false,true]){
  const archivo=resolve(dir,String(fallo)+'.json'),bytes=Buffer.from('muestra'),clave='privada-ficticia'
  let llamadas=0
  const ejecutar=()=>enviarUnaVez({archivo,bytes,huella:hash(bytes),clave,subir:async()=>'https://v3.fal.media/prueba.mp4',
   solicitar:async(url,op)=>{
    llamadas++
    assert.equal(url,'https://queue.fal.run/xai/grok-imagine-video/edit-video')
    assert.equal(op.redirect,'error')
    assert.equal(op.headers.Authorization,'Key '+clave)
    assert.equal(JSON.parse(op.body).resolution,'480p')
    assert.ok(!op.body.includes(clave))
    if(fallo)throw Error('sin respuesta')
    return Response.json({request_id:'prueba-12345'})
   }})
  if(fallo)await assert.rejects(ejecutar(),/sin respuesta/)
  else assert.equal((await ejecutar()).estado,'enviado')
  await assert.rejects(ejecutar(),{code:'EEXIST'})
  assert.equal(llamadas,1)
  assert.ok(!readFileSync(archivo,'utf8').includes(clave))
 }
})
