import assert from 'node:assert/strict'
import {randomUUID} from 'node:crypto'
import {execFileSync} from 'node:child_process'
import {once} from 'node:events'
import {readdirSync} from 'node:fs'
import {request} from 'node:http'
import {resolve} from 'node:path'
import {setTimeout as esperar} from 'node:timers/promises'
import {iniciarPiloto,usuariosPiloto} from '../prototypes/estudio/piloto-funnel.mjs'
import {subirArchivo,tamanoBloque} from '../prototypes/estudio/public/subida.js'

const origen='https://ensayo.example.test',dominio=new URL(origen).host
const claves=usuariosPiloto.map(()=>randomUUID())
const {server,lab,medios}=await iniciarPiloto({origen,claves})
const {ff}=await import('../prototypes/faro/pintar.mjs')
const {iniciar}=await import('../prototypes/estudio/servidor.mjs')
const puerto=server.address().port
function web(ruta,{datos,cookie,archivo,extras={}}={}){
 const cuerpo=archivo??(datos?Buffer.from(JSON.stringify(datos)):undefined)
 return new Promise((ok,fallo)=>{
  const req=request({
   hostname:'127.0.0.1',port:puerto,path:ruta,method:cuerpo?'POST':'GET',
   headers:{Host:dominio,Origin:origen,...(cookie?{Cookie:cookie}:{}),
    ...(cuerpo?{'Content-Length':cuerpo.length,'Content-Type':archivo?'application/octet-stream':'application/json'}:{}),...extras}
  },res=>{
   const partes=[]
   res.on('data',trozo=>partes.push(trozo))
   res.on('end',()=>ok({status:res.statusCode,headers:res.headers,body:Buffer.concat(partes)}))
   res.on('error',fallo)
  })
  req.on('error',fallo)
  req.setTimeout(12000,()=>req.destroy(Error('Se agotó el tiempo de la prueba local.')))
  req.end(cuerpo)
 })
}
async function ingresar(i){
 const r=await web('/api/acceso/entrar',{datos:{correo:usuariosPiloto[i],clave:claves[i]}})
 assert.equal(r.status,200)
 assert.match(r.headers['set-cookie'][0],/^__Host-abvideos=.*; Secure$/)
 return r.headers['set-cookie'][0].split(';')[0]
}
async function api(cookie,op,datos={}){
 const r=await web('/api/'+op,{cookie,datos})
 assert.equal(r.status,200,r.body.toString())
 return JSON.parse(r.body)
}
try{
 assert.equal(server.address().address,'127.0.0.1')
 assert.match(lab,/^funnel-[a-f0-9-]{36}$/)
 assert.equal(medios,resolve('.tools',lab))
 assert.ok(readdirSync(resolve('.tools/motor',lab)).includes('motor.sqlite'))
 assert.deepEqual(readdirSync(resolve(medios,'recursos')),[])
 assert.throws(()=>iniciar('otro-laboratorio',0,null,null,{servidor:true}),/su propia base/)
 assert.equal((await web('/salud')).status,204)
 assert.equal((await web('/cuenta')).status,401)
 assert.equal((await web('/salud',{extras:{Host:'otra.example.test'}})).status,403)
 const a=await ingresar(1),b=await ingresar(2)
 assert.deepEqual((await api(a,'inicio')).proyectos,[])
 assert.deepEqual((await api(b,'inicio')).proyectos,[])
 const p=await api(a,'crear',{tipo:'video',titulo:'Prueba de red futura'})
 assert.equal((await web('/api/abrir',{cookie:b,datos:{proyecto:p.proyecto}})).status,400)

 const archivo=execFileSync(ff,['-v','error','-f','lavfi','-i','color=navy:s=160x90:r=30:d=1',
  '-an','-c:v','libx264','-pix_fmt','yuv420p','-movflags','frag_keyframe+empty_moov','-f','mp4','pipe:1'],{windowsHide:true})
 const importado=await web('/api/importar?nombre=video.mp4&proyecto='+p.proyecto,{cookie:a,archivo})
 assert.equal(importado.status,200,importado.body.toString())
 assert.equal(readdirSync(resolve(medios,'recursos')).length,1)
 const {recurso}=JSON.parse(importado.body)
 const ed=await api(a,'editar-montaje',{proyecto:p.proyecto,revision:p.revision,operacion:{tipo:'agregar',recurso}})
 const {trabajo}=await api(a,'exportar-montaje',{proyecto:p.proyecto,revision:ed.proyecto.revision})
 let listo=false
 for(let i=0;i<40;i++){
  const salidas=await api(a,'estado-montaje',{proyecto:p.proyecto})
  if(salidas[0].estado==='listo'){listo=true;break}
  assert.notEqual(salidas[0].estado,'fallido')
  await esperar(250)
 }
 assert.ok(listo)
 const entregado=await web('/montajes/'+trabajo+'.mp4',{cookie:a,extras:{Range:'bytes=0-63'}})
 assert.equal(entregado.status,206)
 assert.equal(entregado.body.length,64)
 assert.equal((await web('/montajes/'+trabajo+'.mp4',{cookie:b})).status,404)
 const total=process.argv.includes('--500mb')?500_000_000:tamanoBloque*2+125
 const relleno=Buffer.alloc(8)
 relleno.writeUInt32BE(total-archivo.length)
 relleno.write('free',4)
 const inicio=Buffer.concat([archivo,relleno])
 const muestra={name:'grande.mp4',size:total,slice(desde,hasta){
  const bloque=Buffer.alloc(hasta-desde)
  if(desde===0)inicio.copy(bloque)
  return bloque
 }}
 let perdida=false
 const grande=await subirArchivo(muestra,p.proyecto,()=>{},async(ruta,{body})=>{
  const enviar=()=>web(ruta,{cookie:a,archivo:body})
  const respuesta=await enviar()
  assert.equal(respuesta.status,200,respuesta.body.toString())
  if(!perdida){
   perdida=true
   const siguiente=ruta.replace('inicio=0','inicio='+tamanoBloque)
   assert.equal((await web(siguiente,{cookie:b,archivo:body})).status,400)
   const distinto=Buffer.from(body)
   distinto[0]^=1
   assert.equal((await web(ruta,{cookie:a,archivo:distinto})).status,400)
   const excedido=ruta.replace('total='+total,'total=500000001')
   const otro=await api(b,'crear',{tipo:'video',titulo:'Prueba de cuota'})
   assert.equal((await web(excedido.replace(p.proyecto,otro.proyecto),{cookie:b,archivo:body})).status,413)
   throw Error('Respuesta perdida')
  }
  if(JSON.parse(respuesta.body).recurso)assert.deepEqual((await enviar()).body,respuesta.body)
  return new Response(respuesta.body)
 })
 assert.ok(grande.recurso)
 assert.equal(readdirSync(resolve(medios,'recursos')).length,2)
 console.log('Carga de '+total+' bytes, reintento, aislamiento y confirmación final correctos.')
 assert.ok(readdirSync(medios).includes('montaje-'+trabajo+'.mp4'))

 const token=await api(a,'acceso/tokens',{accion:'crear',nombre:'Ensayo MCP'})
 const mcp=await web('/mcp',{datos:{jsonrpc:'2.0',id:1,method:'tools/list'},extras:{
  Accept:'application/json, text/event-stream',Authorization:'Bearer '+token.token
 }})
 assert.equal(mcp.status,200)
 assert.ok(JSON.parse(mcp.body).result.tools.some(t=>t.name==='editar_montaje'))
 console.log('Base y medios nuevos. Origen HTTPS simulado, dos cuentas aisladas, MP4 con rango y MCP correctos.')
}finally{
 const fin=once(server,'close')
 server.close();server.closeAllConnections()
 await fin
}
