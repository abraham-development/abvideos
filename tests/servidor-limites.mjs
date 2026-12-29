import assert from 'node:assert/strict'
import {randomUUID} from 'node:crypto'
import {once} from 'node:events'
import {request} from 'node:http'
import {readdirSync,rmSync} from 'node:fs'
import {setTimeout as esperar} from 'node:timers/promises'
import {execFileSync} from 'node:child_process'
import {ff} from '../prototypes/faro/pintar.mjs'
import {path,put} from '../prototypes/faro/escenas.mjs'
import {sesionLocal} from '../prototypes/estudio/sesion-local.mjs'
import {cuentas} from '../prototypes/estudio/cuentas.mjs'
import {iniciar} from '../prototypes/estudio/servidor.mjs'
import {configurarOrigen} from '../prototypes/estudio/origen.mjs'
import {analizar} from '../prototypes/estudio/editor.mjs'

const publica='https://videos.example.test'
for(const origen of ['http://videos.example.test','https://videos.example.test/a','https://videos.example.test?','https://a@videos.example.test','https://videos.example.test#','https://VIDEOS.example.test','https://videos.example.test/'])
 assert.throws(()=>configurarOrigen(origen),/origen HTTPS exacto/)
const lab='limites-'+randomUUID(),local=sesionLocal(lab,true)
const {db,org:propietario}=local,clave=randomUUID(),eventos=[]
const c=cuentas(local)
await c.titular('titular@example.test',clave)
for(const email of ['uno@example.test','dos@example.test']){
 const enlace=c.invitar(propietario,email).split('=')[1]
 await c.activar({enlace,nombre:'Invitado',clave})
}
let libres=100000000
const server=iniciar(lab,0,null,null,{
 servidor:true,urlPublica:publica,libresDisco:()=>libres,
 envLimites:{ABVIDEOS_CUOTA_BYTES:'130',ABVIDEOS_ARCHIVO_BYTES:'120',ABVIDEOS_DISCO_MINIMO_BYTES:'1000',ABVIDEOS_COLA_MAXIMA:'2'},
 registrarAcceso:(evento,status)=>eventos.push({evento,status})
})
await once(server,'listening')
const port=server.address().port,host='127.0.0.1:'+port,dominio=new URL(publica).host
function peticion(ruta,{datos,body,token,origen=publica,servidor=dominio,headers={}}={}){
 return new Promise((ok,fallo)=>{
  const contenido=datos?Buffer.from(JSON.stringify(datos)):body
  const r=request({hostname:'127.0.0.1',port,path:ruta,method:contenido?'POST':'GET',
   headers:{Host:servidor,...(origen?{Origin:origen}:{}),...(token?{Cookie:token}:{}),
    ...(contenido?{'Content-Type':datos?'application/json':'application/octet-stream','Content-Length':contenido.length}:{}),...headers}},res=>{
   const trozos=[]
   res.on('data',trozo=>trozos.push(trozo))
   res.on('end',()=>ok({estado:res.statusCode,cab:res.headers,cuerpo:Buffer.concat(trozos)}))
   res.on('error',fallo)
  })
  r.on('error',fallo)
  r.setTimeout(12000,()=>r.destroy(Error('Tiempo agotado')))
  r.end(contenido)
 })
}
async function iniciarSesion(correo,local=false){
 const r=await peticion('/api/acceso/entrar',{datos:{correo,clave},...(local?{origen:'http://'+host,servidor:host}:{})})
 assert.equal(r.estado,200)
 const [cookie]=r.cab['set-cookie']
 assert.match(cookie,local?/^abvideos_local=.*HttpOnly.*SameSite=Lax.*Path=\/$/:/^__Host-abvideos=.*HttpOnly.*SameSite=Lax.*Path=\/; Secure$/)
 return cookie.split(';')[0]
}
const json=r=>JSON.parse(r.cuerpo)
const porOrg=email=>db.prepare('SELECT org FROM cuentas WHERE correo=?').get(email).org
const post=(token,ruta,datos)=>peticion('/api/'+ruta,{token,datos})
const personal=(token,p,nombre,body,headers)=>peticion('/api/importar?proyecto='+p.proyecto+'&nombre='+nombre,{token,body,headers})
const texto=n=>Buffer.from('1\n00:00:00,000 --> 00:00:01,000\n'+'a'.repeat(n)+'\n')
const temporales=()=>readdirSync(path('recursos')).filter(n=>n.endsWith('.part'))
async function hasta(fn){
 for(let i=0;i<100;i++){if(fn())return;await esperar(25)}
 assert.fail('El estado esperado no apareció.')
}
try{
 for(const [falso,origin] of [['falso.example.test',publica],[dominio,'https://falso.example.test'],[host,publica],[dominio,'http://'+host]]){
  assert.equal((await peticion('/salud',{servidor:falso,origen:origin,headers:{'X-Forwarded-Host':dominio,'X-Forwarded-Proto':'https'}})).estado,403)
 }
 const saludo=await peticion('/salud',{origen:null})
 assert.equal(saludo.estado,204)
 assert.equal(saludo.cab['strict-transport-security'],'max-age=31536000')
 assert.equal(saludo.cab['referrer-policy'],'no-referrer')
 assert.equal((await peticion('/salud',{servidor:host,origen:null})).cab['strict-transport-security'],undefined)
 const titular=await iniciarSesion('titular@example.test',true)
 const uno=await iniciarSesion('uno@example.test'),dos=await iniciarSesion('dos@example.test')
 assert.equal((await post(titular,'inicio',{})).estado,401)
 assert.equal((await peticion('/api/inicio',{servidor:host,origen:'http://'+host,datos:{},token:uno})).estado,401)
 const invitacion=await peticion('/api/acceso/invitar',{servidor:host,origen:'http://'+host,token:titular,datos:{correo:'tres@example.test'}})
 assert.equal(invitacion.estado,200)
 assert.equal(new URL(json(invitacion).url).origin,publica)
 const p=json(await post(uno,'crear',{tipo:'guion',titulo:'Proyecto ficticio',guion:'Una escena breve.'}))
 const q=json(await post(dos,'crear',{tipo:'video',titulo:'Otro proyecto'}))
 const base=temporales()
 const a=texto(18)
 assert.equal((await personal(uno,p,'uno.srt',a)).estado,200)
 assert.equal((await personal(dos,q,'dos.srt',a)).estado,200)
 const [archivo]=db.prepare('SELECT DISTINCT archivo FROM recursos_proyecto').all()
 assert.equal(db.prepare('SELECT count(DISTINCT org) n FROM recursos_proyecto WHERE archivo=?').get(archivo.archivo).n,2)
 const listado=json(await peticion('/api/acceso/invitados',{servidor:host,origen:'http://'+host,token:titular,datos:{accion:'listar'}}))
 assert.deepEqual(listado.invitados.map(i=>i.bytes),[a.length,a.length])
 assert.equal((await personal(uno,p,'cuota.srt',texto(57))).estado,507)
 assert.equal((await personal(uno,p,'exceso.srt',texto(100))).estado,413)
 const multimedia='recursos/'+randomUUID()+'.part'
 try{
  put(multimedia,'ffconcat version 1.0\nfile https://videos.example.test/privado.mp4\n')
  await assert.rejects(analizar(path(multimedia),'archivo.mp4'))
 }finally{
  rmSync(path(multimedia),{force:true})
 }
 libres=1010
 assert.equal((await personal(dos,q,'disco.srt',a)).estado,507)
 assert.deepEqual(temporales(),base)
 libres=100000000
 const cortada=request({hostname:'127.0.0.1',port,path:'/api/importar?nombre=cortada.srt&proyecto='+q.proyecto,method:'POST',
  headers:{Host:dominio,Origin:publica,Cookie:dos,'Content-Type':'application/octet-stream','Content-Length':60}})
 cortada.on('error',()=>{})
 cortada.write('Subida incompleta')
 await hasta(()=>temporales().some(t=>!base.includes(t)))
 cortada.destroy()
 await hasta(()=>temporales().every(t=>base.includes(t)))
 assert.equal((await personal(dos,q,'reintento.srt',a)).estado,200)
 console.log('Origen, Host, HSTS, cookies, límites, deduplicación y limpieza de subida correctos.')

 const org=porOrg('uno@example.test')
 const trabajo=randomUUID()
 const agregar=db.prepare("INSERT INTO montajes_render VALUES(?,?,?,?,'exportacion',?,0,30,?,'Prueba',0,?)")
 agregar.run(org,trabajo,p.proyecto,p.revision,randomUUID(),'listo',Date.now())
 const mp4=execFileSync(ff,['-v','error','-f','lavfi','-i','color=blue:s=64x64:d=0.2','-an','-c:v','libx264','-movflags','frag_keyframe+empty_moov','-f','mp4','pipe:1'],{windowsHide:true})
 put('montaje-'+trabajo+'.mp4',mp4)
 put('montaje-'+trabajo+'.json','{}')
 const ruta='/montajes/'+trabajo+'.mp4'
 const anonimo=await peticion(ruta,{headers:{'Sec-Fetch-Dest':'document'}})
 assert.equal(anonimo.estado,401)
 assert.match(anonimo.cuerpo.toString(),/\/acceso\?volver=/)
 assert.equal((await peticion(ruta,{token:dos})).estado,404)
 const parcial=await peticion(ruta,{token:uno,headers:{Range:'bytes=0-127'}})
 assert.equal(parcial.estado,206)
 assert.deepEqual(parcial.cuerpo,mp4.subarray(0,128))
 assert.equal(json(await post(uno,'estado-montaje',{proyecto:p.proyecto}))[0].enlace,publica+ruta)
 // Los trabajos ficticios permanecen esperando mientras el planificador comprueba disco.
 libres=900
 for(let i=0;i<2;i++)agregar.run(org,randomUUID(),p.proyecto,p.revision,randomUUID(),'espera',Date.now())
 const cotizar=json(await post(uno,'cotizar',{proyecto:p.proyecto,revision:p.revision}))
 const confirmar={...cotizar,tope:cotizar.maximo}
 assert.equal((await post(uno,'confirmar',confirmar)).estado,507)
 libres=100000000
 // Validar el límite dentro del mismo turno para no consumir la cola de prueba.
 const {limitesServidor}=await import('../prototypes/estudio/limites-servidor.mjs')
 assert.throws(()=>limitesServidor(db,propietario,{cola:2,cuota:1000000,disco:1000},()=>libres).trabajo(org),{estado:429})
 libres=900
 const registro=JSON.stringify(eventos)
 assert.match(registro,/"evento":"ingreso"/)
 assert.match(registro,/"evento":"invitacion"/)
 assert.match(registro,/"evento":"error"/)
 assert.doesNotMatch(registro,/@|https?:|invitacion=|__Host-|ficticio/)
 console.log('Enlace HTTPS, MP4 privado con rango, admisión de trabajos y registros mínimos correctos.')
}finally{
 const cerrar=once(server,'close')
 server.close();server.closeAllConnections()
 await cerrar
 local.cola.cerrar();local.prov.cerrar();local.motor.cerrar()
}
