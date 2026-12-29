import assert from 'node:assert/strict'
import {randomUUID} from 'node:crypto'
import {EventEmitter,once} from 'node:events'
import {request} from 'node:http'
import {closeSync,openSync,readdirSync,truncateSync} from 'node:fs'
import {setTimeout as esperar} from 'node:timers/promises'
import {sesionLocal} from '../prototypes/estudio/sesion-local.mjs'
import {cuentas} from '../prototypes/estudio/cuentas.mjs'
import {iniciar} from '../prototypes/estudio/servidor.mjs'
import {canalProduccion} from '../prototypes/estudio/eventos.mjs'
import {path} from '../prototypes/faro/escenas.mjs'

const lab='auditoria-'+randomUUID(),local=sesionLocal(lab,true)
let tiempo=Date.now()
const ahora=()=>tiempo,clave=randomUUID(),eventos=[]
// Esquema de sesiones anterior aplicado únicamente al laboratorio de revisión.
local.db.exec(`CREATE TABLE sesiones(
 huella TEXT PRIMARY KEY, org TEXT NOT NULL REFERENCES cuentas, vence INTEGER NOT NULL
) STRICT`)
const gestion=cuentas(local,ahora)
const correos=['titular@example.test','uno@example.test','dos@example.test']
await gestion.titular(correos[0],clave)
for(const correo of correos.slice(1)){
 const enlace=gestion.invitar(local.org,correo).split('=')[1]
 await gestion.activar({enlace,clave,nombre:'Cuenta ficticia'})
}
const originPublico='https://videos.example.test'
const especifica=await gestion.entrar({correo:correos[1],clave},originPublico)
const org1=gestion.identificar(especifica.secreto,originPublico)
assert.ok(org1)
assert.equal(gestion.identificar(especifica.secreto),undefined)
assert.equal(gestion.identificar(especifica.secreto,'https://otra.example.test'),undefined)
const especificaLocal=await gestion.entrar({correo:correos[2],clave})
assert.ok(gestion.identificar(especificaLocal.secreto))
assert.equal(gestion.identificar(especificaLocal.secreto,originPublico),undefined)

const servidor=iniciar(lab,0,null,null,{servidor:true,urlPublica:originPublico,ahora,
 registrarAcceso:(evento,estado)=>eventos.push({evento,estado})})
await once(servidor,'listening')
const port=servidor.address().port,origen='http://127.0.0.1:'+port
function web(cookie,ruta,datos,opciones={}){
 return fetch(origen+ruta,{method:datos?'POST':'GET',signal:AbortSignal.timeout(10000),
  ...opciones,headers:{...(cookie?{Cookie:cookie}:{}),...(datos?{Origin:origen,'Content-Type':'application/json'}:{}),...opciones.headers},
  body:datos?JSON.stringify(datos):undefined})
}
const estado=async(r,n)=>assert.equal((await r).status,n)
async function entrar(correo){
 const r=await web('','/api/acceso/entrar',{correo,clave})
 assert.equal(r.status,200)
 return r.headers.get('set-cookie').split(';')[0]
}
const temporales=()=>readdirSync(path('recursos')).filter(n=>n.endsWith('.part'))
async function hasta(fn){
 for(let i=0;i<120;i++){if(fn())return;await esperar(25)}
 assert.fail('El estado esperado no apareció.')
}
async function lecturaIndependiente(){
 class Respuesta extends EventEmitter{
  mensajes=[]
  cerrada=false
  writeHead(){}
  write(mensaje){this.mensajes.push(mensaje)}
  end(){this.cerrada=true;this.emit('close')}
 }
 const canal=canalProduccion()
 const a=new Respuesta(),b=new Respuesta()
 let falla=false,revision=1
 try{
  canal.conectar(a,'primero',()=>{if(falla)throw Error('Lectura ficticia');return {revision:1}})
  canal.conectar(b,'segundo',()=>({revision}))
  falla=true
  revision++
  await hasta(()=>a.cerrada&&b.mensajes.some(m=>m.includes('"revision":2')))
  assert.equal(b.cerrada,false)
 }finally{canal.cerrar()}
}
try{
 const admin=await entrar(correos[0]),uno=await entrar(correos[1]),dos=await entrar(correos[2])
 // Navegación, archivos y operaciones privadas tienen la misma puerta de identidad.
 const id='00000000-0000-4000-8000-000000000000'
 for(const ruta of ['/','/index.html','/cuenta','/admin','/app.js','/admin.js','/cuenta/SKILL.md',
  '/medios/'+id+'.mp4','/montajes/'+id+'.srt','/miniaturas/'+id+'/'+id+'/0.jpg',
  '/ensayos-editor/'+id+'/original.mp4','/muestras/general.mp4','/eventos-produccion?proyecto='+id])
  await estado(web('',ruta),401)
 for(const op of ['inicio','cuenta','abrir','crear','duplicar','guardar','renombrar','archivar','preferencias',
  'exportar-datos','historial','plan-ia','cotizar','confirmar','cancelar','estado-produccion','control-produccion',
  'responder-decision','crear-pedido-agente','descartar-pedido-agente','panel','director','verificar-fal','cotizar-fal','verificar-vercel',
  'importar','escuchar','agente-avanzar','analizar-tramo','resultados-tramo','resolver-tramo','recursos','montaje-desde-render',
  'editar-montaje','instruir-montaje','plan-montaje','miniaturas-montaje','exportar-montaje','previa-montaje','cancelar-montaje','estado-montaje',
  'acceso/tokens','acceso/invitados','acceso/invitar','acceso/salir','produccion/listar_proyectos'])
  await estado(web('','/api/'+op,{}),401)
 for(const op of ['panel','director','verificar-fal','cotizar-fal','verificar-vercel','acceso/invitados','acceso/invitar','produccion/listar_proyectos'])
  await estado(web(uno,'/api/'+op,{}),403)
 await estado(web(uno,'/admin.html'),403)
 await estado(web(uno,'/api/inicio',{}, {headers:{Origin:'https://externo.example.test'}}),403)
 await estado(web(uno,'/api/inicio',{texto:'á'.repeat(100001)}),413)
 await estado(web(uno,'/api/inicio',[]),400)
 await estado(web(uno,'/api/acceso/tokens',{nombre:'á'.repeat(2050)}),413)
 const proyecto=await (await web(uno,'/api/crear',{tipo:'guion',titulo:'Proyecto privado de prueba',guion:'Primera escena.'})).json()
 assert.ok(proyecto.proyecto)
 const p2=await (await web(dos,'/api/crear',{tipo:'video',titulo:'Otro proyecto ficticio'})).json()
 assert.ok(p2.proyecto)
 await estado(web(dos,'/api/abrir',{proyecto:proyecto.proyecto}),400)
 await estado(web(dos,'/eventos-produccion?proyecto='+proyecto.proyecto),400)
 console.log('Puerta privada, sesión por origen, autorización por cuenta y límites de cuerpos JSON verificados.')

 const antes=temporales()
 const ruta='/api/importar?nombre=prueba.srt&proyecto='
 const primera=request(origen+ruta+proyecto.proyecto,{method:'POST',
  headers:{Cookie:uno,Origin:origen,'Content-Type':'application/octet-stream','Content-Length':'200'}})
 primera.on('error',()=>{})
 primera.write('Subida ficticia en progreso')
 const srt='1\n00:00:00,000 --> 00:00:01,000\nPrueba de auditoría.\n'
 const importar=(cookie,p)=>fetch(origen+ruta+p.proyecto,{method:'POST',signal:AbortSignal.timeout(5000),
  headers:{Cookie:cookie,Origin:origen,'Content-Type':'application/octet-stream'},body:srt})
 try{
  await hasta(()=>temporales().some(f=>!antes.includes(f)))
  await estado(importar(uno,proyecto),429)
  await estado(importar(dos,p2),200)
 }finally{primera.destroy()}
 await hasta(()=>temporales().every(f=>antes.includes(f)))
 await estado(importar(uno,proyecto),200)

 const observar=(cookie,p)=>web(cookie,'/eventos-produccion?proyecto='+p.proyecto)
 const flujos=await Promise.all(Array.from({length:4},()=>observar(uno,proyecto)))
 for(const r of flujos)assert.equal(r.status,200)
 await estado(observar(uno,proyecto),429)
 const otro=await observar(dos,p2)
 assert.equal(otro.status,200)
 await otro.body.cancel()

 const trabajo=randomUUID(),archivo='montaje-'+trabajo+'.mp4'
 local.db.prepare("INSERT INTO montajes_render VALUES(?,?,?,?,'exportacion',?,0,30,'listo','Listo',100,?)")
  .run(org1,trabajo,proyecto.proyecto,proyecto.revision,randomUUID(),ahora())
 closeSync(openSync(path(archivo),'wx'))
 const tamano=16*1024**2
 truncateSync(path(archivo),tamano)
 const mp4='/montajes/'+trabajo+'.mp4'
 await estado(web(dos,mp4),404)
 const parcial=await web(uno,mp4,undefined,{headers:{Range:'bytes=-64'}})
 assert.equal(parcial.status,206)
 assert.equal((await parcial.arrayBuffer()).byteLength,64)
 let flujo,recibido=0
 const corte=new Promise((ok,fallo)=>{
  const req=request(origen+mp4,{headers:{Cookie:uno}},r=>{
   flujo=r
   assert.equal(r.statusCode,200)
   r.pause()
   r.on('data',b=>{recibido+=b.length})
   r.on('close',()=>ok(r.complete))
   r.on('error',()=>{})
  })
  req.setTimeout(7000,()=>req.destroy(Error('Tiempo agotado al cerrar la descarga.')))
  req.on('error',fallo)
  req.end()
 })
 await hasta(()=>!!flujo)
 try{
  await estado(web(admin,'/api/acceso/invitados',{accion:'pausar',org:org1}),200)
  await Promise.all(flujos.map(r=>r.text()))
  await esperar(750)
  flujo.resume()
  assert.equal(await corte,false)
  assert.ok(recibido<tamano)
 }finally{flujo.destroy()}
 await estado(web(uno,mp4),401)
 console.log('Cupos por cuenta, limpieza de carga y cierre de avisos y descarga al pausar verificados.')

 let limite
 for(let i=0;i<180;i++){
  const r=await web(dos,'/api/inicio',{})
  await r.arrayBuffer()
  if(r.status===429){limite=r;break}
  assert.equal(r.status,200)
 }
 assert.ok(limite)
 assert.equal(limite.headers.get('retry-after'),'60')
 await estado(web(admin,'/api/inicio',{}),200)
 tiempo+=60001
 await estado(web(dos,'/api/inicio',{}),200)
 assert.doesNotMatch(JSON.stringify(eventos),/example\.test|abv_|Subida|Proyecto|Cookie|invitacion=/)
 console.log('Frecuencia por cuenta y registros sin datos personales, contenido ni credenciales verificados.')
 await lecturaIndependiente()
}finally{
 const fin=once(servidor,'close')
 servidor.close();servidor.closeAllConnections()
 await fin
 local.cola.cerrar();local.prov.cerrar();local.motor.cerrar()
}
