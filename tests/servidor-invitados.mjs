import assert from 'node:assert/strict'
import {backup} from 'node:sqlite'
import {randomUUID} from 'node:crypto'
import {once} from 'node:events'
import {resolve} from 'node:path'
import {Motor} from '../prototypes/motor/motor.mjs'
import {abrir} from '../prototypes/motor/base.mjs'
import {sesionLocal} from '../prototypes/estudio/sesion-local.mjs'
import {cuentas} from '../prototypes/estudio/cuentas.mjs'
import {administrarInvitados} from '../prototypes/estudio/invitados.mjs'
import {iniciar} from '../prototypes/estudio/servidor.mjs'
import {navegador} from '../prototypes/estudio/laminas.mjs'

function cerrar(local){local.cola.cerrar();local.prov.cerrar();local.motor.cerrar()}
async function migrar(){
 const base=sesionLocal('anterior-'+randomUUID(),false)
 const {db,ses,org,cola}=base
 const copia='migracion-'+randomUUID()
 try{
  // Recrear el esquema histórico únicamente en el laboratorio desechable.
  db.exec(`DROP VIEW saldos; DROP TABLE abonos;
   CREATE VIEW saldos AS WITH totales AS (
    SELECT o.org,o.inicial,sum(CASE WHEN tipo='reserva' THEN unidades WHEN tipo='liberacion' THEN -unidades ELSE 0 END) comprometido,
    sum(CASE WHEN tipo='consumo' THEN unidades ELSE 0 END) consumido
    FROM organizaciones o LEFT JOIN movimientos USING(org) GROUP BY o.org)
   SELECT org,inicial,inicial-comprometido disponible,comprometido-consumido reservado,consumido FROM totales`)
  const q=ses.cotizar(ses.proyectos()[0].proyecto)
  ses.confirmar(q.cotizacion,randomUUID(),q.maximo)
  cola.paso(org)
  const previo=ses.saldo()
  assert.ok(previo.consumido>0&&previo.reservado>0)
  abrir(copia,'vacio.sqlite').close()
  await backup(db,resolve('.tools/motor',copia,'motor.sqlite'))
  const conexion=abrir(copia,'motor.sqlite'),motor=new Motor(copia,Date.now,conexion)
  try{
   const s=motor.sesion(org,'local')
   assert.deepEqual(s.saldo(),previo)
   conexion.prepare('INSERT INTO abonos VALUES(?,?,?,?)').run(randomUUID(),org,30,Date.now())
   assert.deepEqual(s.saldo(),{...previo,inicial:previo.inicial+30,disponible:previo.disponible+30})
   console.log('Migración en copia con consumo y reserva. Disponible antes y después:',previo.disponible,previo.disponible,'Tras abono:',s.saldo().disponible)
  }finally{motor.cerrar()}
 }finally{cerrar(base)}
}
await migrar()
const lab='invitados-'+randomUUID(),local=sesionLocal(lab,true)
const titular='titular@example.com',correo='autor@example.com',clave=randomUUID()
await cuentas(local).titular(titular,clave)
const servidor=iniciar(lab,0,null,null,{servidor:true})
await once(servidor,'listening')
const url='http://127.0.0.1:'+servidor.address().port
let chrome
try{
 chrome=await navegador()
 const errores=[]
 async function pagina(width){
  const p=await chrome.newPage({viewport:{width,height:850}})
  p.setDefaultTimeout(7500)
  p.on('pageerror',()=>errores.push('Error de página'))
  p.on('dialog',d=>d.accept())
  return p
 }
 const admin=await pagina(1366),autor=await pagina(390)
 async function entrar(p,email){
  await p.goto(url+'/acceso')
  await p.fill('#entrar [name=correo]',email)
  await p.fill('#entrar [name=clave]',clave)
  await p.click('#entrar button')
  await p.waitForURL(url+'/')
 }
 async function post(p,ruta,d,estado=200){
  const r=await p.request.post(url+'/api/'+ruta,{data:d,headers:{Origin:url}})
  assert.equal(r.status(),estado,ruta)
  return r.json()
 }
 const gestionar=(p,d,estado)=>post(p,'acceso/invitados',d,estado)
 const listar=async()=>(await gestionar(admin,{accion:'listar'})).invitados[0]
 await entrar(admin,titular)
 await admin.goto(url+'/admin')
 assert.equal(await admin.locator('#secciones button').first().textContent(),'Invitados y créditos')
 await admin.fill('.alta input[type=email]',correo)
 await admin.click('.alta form button')
 const privado=admin.locator('#enlace input')
 await privado.waitFor()
 await autor.goto(await privado.inputValue())
 await autor.fill('#crear [name=nombre]','Autora')
 for(const campo of ['clave','repetir'])await autor.fill('#crear [name='+campo+']',clave)
 await autor.click('#crear button')
 await autor.locator('#entrar').waitFor()
 await entrar(autor,correo)
 await admin.click('#actualizarInvitados')
 await admin.getByText('Asignar créditos',{exact:true}).click()
 await admin.fill('#personas input','100')
 await admin.getByText('Confirmar abono',{exact:true}).click()
 await admin.locator('#abonos strong').waitFor()
 const {org,ingreso,disponible}=await listar()
 assert.equal(disponible,100)
 assert.ok(ingreso)
 const op={accion:'abonar',org,operacion:randomUUID(),cantidad:30}
 await Promise.all([gestionar(admin,op),gestionar(admin,op)])
 assert.equal((await listar()).disponible,130)
 await gestionar(admin,{...op,cantidad:5},409)
 for(const cantidad of [0,-1,1.1,1000001,'1'])await gestionar(admin,{...op,cantidad},400)
 await gestionar(admin,{...op,org:local.org},400)
 for(const accion of ['listar','pausar','reanudar','abonar'])await gestionar(autor,{...op,accion},403)
 for(const ruta of ['acceso/invitar','panel','verificar-fal','verificar-vercel','cotizar-fal','director'])
  await post(autor,ruta,{correo,recuperar:true},403)
 assert.equal((await autor.request.get(url+'/admin')).status(),403)
 await autor.goto(url+'/cuenta')
 await autor.locator('#resumen .metric').first().waitFor()
 assert.equal(await autor.locator('.grupo-administracion').isVisible(),false)
 const proyecto=await post(autor,'crear',{tipo:'guion',titulo:'Prueba',guion:'Cae la tarde sobre el puerto.'})
 const ref={proyecto:proyecto.proyecto,revision:proyecto.revision}
 const cookies=await autor.context().cookies(url)
 const flujo=await fetch(url+'/eventos-produccion?proyecto='+ref.proyecto,{
  headers:{Cookie:cookies.map(c=>c.name+'='+c.value).join('; ')},signal:AbortSignal.timeout(15000)})
 assert.equal(flujo.status,200)
 const plan=await post(autor,'plan-ia',ref)
 const q=await post(autor,'cotizar',ref)
 const error=await post(autor,'cotizar',{...ref,modo:'fal'},400)
 assert.doesNotMatch(JSON.stringify([plan,q,error]),/fal\.ai|vercel|proveedor|tarifa|modelo|costo|usd|elevenlabs|apimart/i)
 const {id}=await post(autor,'confirmar',{...ref,cotizacion:q.cotizacion,tope:q.maximo})
 // El laboratorio mantiene los recursos en espera sin consumir créditos durante la prueba web.
 local.db.prepare('UPDATE tareas SET disponible=? WHERE org=? AND trabajo=?').run(Date.now()+60000,org,id)
 assert.ok((await listar()).reservado>0)
 assert.equal((await listar()).pendientes,1)
 console.log('Permisos, abonos concurrentes sin duplicados, cotización y plan de IA correctos.')
 await admin.setViewportSize({width:390,height:844})
 await admin.click('#actualizarInvitados')
 await admin.getByText('Pausar',{exact:true}).click()
 await admin.getByText('Reanudar',{exact:true}).waitFor()
 await flujo.text()
 assert.equal(await admin.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true)
 const pausa=await listar()
 assert.ok(pausa.pausada)
 assert.equal(pausa.disponible,130)
 assert.equal(pausa.pendientes,0)
 assert.equal(local.db.prepare('SELECT estado FROM renders WHERE org=? AND trabajo=?').get(org,id).estado,'cancelado')
 await gestionar(admin,{...op,operacion:randomUUID()},400)
 await post(autor,'inicio',{},401)
 await post(autor,'acceso/entrar',{correo,clave},401)
 await admin.getByText('Reanudar',{exact:true}).click()
 await admin.getByText('Regenerar acceso',{exact:true}).waitFor()
 await post(autor,'inicio',{},401)
 await autor.setViewportSize({width:1366,height:850})
 await entrar(autor,correo)
 assert.equal((await post(autor,'abrir',ref)).titulo,'Prueba')
 assert.equal((await post(autor,'cuenta',{})).saldo.disponible,130)
 // Pausa sin ceder el hilo al planificador mientras se preparan dos trabajos ficticios.
 const gestionarLocal=administrarInvitados(local,Date.now)
 const montaje=randomUUID(),analisis=randomUUID()
 local.db.prepare("INSERT INTO montajes_render VALUES(?,?,?,?,'exportacion',?,0,30,'espera','En cola',0,?)")
  .run(org,montaje,ref.proyecto,ref.revision,randomUUID(),Date.now())
 local.db.prepare("INSERT INTO ensayos_editor VALUES(?,?,?,?,?,0,30,'lluvia','espera',3,NULL,0)")
  .run(org,ref.proyecto,analisis,randomUUID(),ref.revision)
 const resumen=()=>gestionarLocal(local.org,{accion:'listar'}).invitados[0]
 assert.equal(resumen().pendientes,2)
 assert.equal(resumen().disponible,127)
 gestionarLocal(local.org,{accion:'pausar',org})
 assert.equal(resumen().pendientes,0)
 assert.equal(resumen().disponible,130)
 gestionarLocal(local.org,{accion:'reanudar',org})
 await entrar(autor,correo)
 await admin.getByText('Regenerar acceso',{exact:true}).click()
 await privado.waitFor()
 await post(autor,'inicio',{},401)
 await admin.locator('#secciones [data-id=modelos]').click()
 await admin.locator('#contenido:visible').waitFor()
 assert.equal(errores.length,0)
 console.log('Chrome escritorio y móvil. Pausa, liberación de reservas, reanudación, saldo, proyectos y regeneración correctos.')
}finally{
 await chrome?.close()
 const fin=once(servidor,'close')
 servidor.close();servidor.closeAllConnections()
 await fin
 cerrar(local)
}
