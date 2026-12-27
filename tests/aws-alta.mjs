import test from 'node:test'
import assert from 'node:assert/strict'
import {servicioAlta,atenderAlta,consultasTitular} from '../infra/aws/servicio-alta.mjs'

const correo='demo@example.com',origen='https://prueba.example'
function preparar({invitacion={correo,pausado:false},crear,cuentas=new Map()}={}){
 const claves=[]
 const consultas={esTitular:async t=>t==='titular',invitacion:async(_,c)=>invitacion?.correo===c?invitacion:null}
 const guardar=c=>cuentas.set(c,{correo:c,verificado:true})
 const identidades={buscar:async c=>cuentas.get(c)??null,crear:async(c,clave)=>{claves.push(clave);await (crear??guardar)(c,guardar)}}
 return {...servicioAlta({consultas,identidades}),claves,cuentas}
}
const estado=n=>e=>e.estado===n

test('Solo el titular da de alta y la contraseña no se devuelve',async()=>{
 const s=preparar()
 await assert.rejects(s.alta('',correo),estado(401))
 await assert.rejects(s.alta('invitado',correo),estado(403))
 assert.equal(s.claves.length,0)
 const r=await s.alta('titular',' Demo@Example.com ')
 assert.deepEqual(r,{correo,estado:'creada'})
 assert.ok(s.claves[0].length>=48&&!JSON.stringify(r).includes(s.claves[0]))
})
test('Exige una invitación registrada y activa',async()=>{
 for(const [invitacion,codigo] of [[null,404],[{correo,pausado:true},409]]){
  const s=preparar({invitacion})
  await assert.rejects(s.alta('titular',correo),estado(codigo))
  assert.equal(s.claves.length,0)
 }
 await assert.rejects(preparar().alta('titular','sin-arroba'),estado(400))
})
test('Repetir o enviar a la vez no duplica cuentas',async()=>{
 const s=preparar()
 await Promise.all([s.alta('titular',correo),s.alta('titular',correo)])
 assert.equal((await s.alta('titular',correo)).estado,'existente')
 assert.equal(s.claves.length,1)
})
test('Recupera un alta confirmada sin respuesta y permite reintentar un fallo',async()=>{
 const perdida=preparar({crear:(c,guardar)=>{guardar(c);throw Error('red')}})
 assert.equal((await perdida.alta('titular',correo)).estado,'creada')
 let intento=0
 const fallida=preparar({crear:(c,guardar)=>{if(++intento===1)throw Error('red');guardar(c)}})
 await assert.rejects(fallida.alta('titular',correo),estado(502))
 assert.equal((await fallida.alta('titular',correo)).estado,'creada')
})
test('No activa una cuenta existente sin verificar',async()=>{
 const s=preparar({cuentas:new Map([[correo,{correo,verificado:false}]])})
 await assert.rejects(s.alta('titular',correo),estado(409))
 assert.equal(s.claves.length,0)
})
test('La entrada HTTP valida origen, sesión y datos sin filtrar errores internos',async()=>{
 const atender=atenderAlta(preparar(),origen)
 const pedir=(datos,cabeceras={},f=atender)=>f(new Request(origen+'/alta',{method:'POST',body:JSON.stringify(datos),
  headers:{origin:origen,'content-type':'application/json',authorization:'Bearer titular',...cabeceras}}))
 assert.equal((await pedir({correo})).status,200)
 assert.equal((await pedir({correo},{origin:'https://otro.example'})).status,403)
 assert.equal((await pedir({correo},{authorization:''})).status,401)
 assert.equal((await pedir({correo},{authorization:'Bearer invitado'})).status,403)
 assert.equal((await pedir({correo,cantidad:500})).status,400)
 assert.equal((await pedir({correo:'a'.repeat(2000)})).status,413)
 assert.equal((await atender(new Request(origen+'/alta'))).status,405)
 const r=await pedir({correo},{},atenderAlta({alta:async()=>{throw Error('detalle-interno')}},origen))
 assert.equal(r.status,500)
 assert.doesNotMatch(await r.text(),/detalle-interno/)
})
test('Las consultas usan el JWT de quien llama',async()=>{
 const vistas=[]
 const c=consultasTitular({url:'https://prueba.example',publica:'publica'},async(url,o)=>{
  vistas.push([url,o.headers.Authorization])
  return Response.json(url.endsWith('es_gestor')?false:[])
 })
 assert.equal(await c.esTitular('jwt'),false)
 assert.equal(await c.invitacion('jwt',correo),null)
 assert.ok(vistas.every(v=>v[1]==='Bearer jwt'))
 assert.match(decodeURIComponent(vistas[1][0]),/correo=eq\."demo@example\.com"$/)
})
