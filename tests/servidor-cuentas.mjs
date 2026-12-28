import assert from 'node:assert/strict'
import {randomUUID} from 'node:crypto'
import {once} from 'node:events'
import {sesionLocal} from '../prototypes/estudio/sesion-local.mjs'
import {cuentas,cookie} from '../prototypes/estudio/cuentas.mjs'
import {iniciar} from '../prototypes/estudio/servidor.mjs'
import {navegador} from '../prototypes/estudio/laminas.mjs'

const lab='cuentas-'+randomUUID(),local=sesionLocal(lab,true)
let tiempo=Date.now()
const ahora=()=>tiempo
const titular='titular@example.com',invitado='autor@example.com',clave=randomUUID()
const c=cuentas(local,ahora)
const server=iniciar(lab,0,null,null,{servidor:true,ahora})
await once(server,'listening')
const origen='http://127.0.0.1:'+server.address().port
const pedir=(ruta,datos,sesion='',origin=origen)=>fetch(origen+ruta,{
 method:datos?'POST':'GET',headers:{origin,cookie:sesion,'Content-Type':'application/json'},body:datos?JSON.stringify(datos):undefined,signal:AbortSignal.timeout(10000)})
const post=(op,d,s)=>pedir('/api/acceso/'+op,d,s)
const login=async(correo,password=clave,recordar=false)=>{
 const r=await post('entrar',{correo,clave:password,recordar})
 assert.equal(r.status,200)
 const valor=r.headers.get('set-cookie')
 assert.ok(/^abvideos_local=[\w-]{43}; HttpOnly; SameSite=Lax; Path=\//.test(valor))
 assert.equal(valor.includes('Secure'),false)
 assert.equal(valor.includes('Max-Age=2592000'),recordar)
 return valor.split(';')[0]
}
let chrome
try{
 await assert.rejects(c.titular(titular,'corta'),{estado:400})
 await c.titular(titular,clave)
 await assert.rejects(c.titular('otro@example.com',clave),{estado:400})
 assert.equal(cookie(true,'x',1),'__Host-abvideos=x; HttpOnly; SameSite=Lax; Path=/; Secure; Max-Age=1')
 for(const ruta of ['/','/index.html','/cuenta','/admin','/app.js','/medios/a.mp4','/montajes/a.mp4','/miniaturas/a/b/0.jpg','/ensayos-editor/a/original.mp4','/eventos-produccion','/muestras/a.mp4','/api/inicio','/api/produccion/listar_proyectos','/api/importar','/api/acceso/invitar']){
  assert.equal((await pedir(ruta,ruta.startsWith('/api/')?{}:null)).status,401,ruta)
 }
 assert.equal((await pedir('/salud')).status,204)
 assert.equal((await pedir('/acceso')).status,200)
 assert.equal((await pedir('/api/acceso/entrar',{},'','http://example.com')).status,403)
 const a=await login(titular,clave,true)
 const invitar=async(correo,recuperar=false)=>{
  const r=await post('invitar',{correo,recuperar},a)
  assert.equal(r.status,200)
  const url=new URL((await r.json()).url)
  assert.ok(!url.search&&url.pathname==='/acceso'&&url.hash.startsWith('#invitacion='))
  return url.hash.split('=')[1]
 }
 const enlace=await invitar('otro@example.com')
 assert.ok(!JSON.stringify(local.db.prepare('SELECT * FROM invitaciones').all()).includes(enlace))
 tiempo+=72*3600000
 assert.equal((await post('activar',{enlace,nombre:'Otro',clave})).status,400)
 const nuevo=await invitar(invitado)
 const datos={enlace:nuevo,nombre:'<b>Nombre</b> Prueba',clave}
 assert.equal((await post('activar',{...datos,clave:'x'.repeat(129)})).status,400)
 const resultados=await Promise.all([post('activar',datos),post('activar',datos)])
 assert.deepEqual(resultados.map(r=>r.status).sort(),[200,400])
 assert.equal((await post('activar',datos)).status,400)
 assert.equal(local.db.prepare('SELECT count(distinct sal) n FROM cuentas').get().n,2)
 const b=await login(invitado)
 assert.ok(!JSON.stringify(local.db.prepare('SELECT * FROM sesiones').all()).includes(b.split('=')[1]))
 assert.equal((await post('invitar',{correo:'otro@example.com'},b)).status,403)
 assert.equal((await pedir('/admin',null,b)).status,403)
 assert.equal((await pedir('/api/panel',{},b)).status,403)
 const p=await (await pedir('/api/crear',{tipo:'video',titulo:'Privado'},b)).json()
 assert.ok(p.proyecto)
 assert.equal((await pedir('/api/abrir',{proyecto:p.proyecto},a)).status,400)
 const flujo=await pedir('/eventos-produccion?proyecto='+p.proyecto,null,b)
 assert.equal(flujo.status,200)
 const recuperar=await invitar(invitado,true)
 await flujo.text()
 assert.equal((await pedir('/cuenta',null,b)).status,401)
 assert.equal((await post('entrar',{correo:invitado,clave})).status,401)
 const reemplazo=randomUUID()
 assert.equal((await post('activar',{enlace:recuperar,clave:reemplazo})).status,200)
 const nueva=await login(invitado,reemplazo)
 assert.equal((await pedir('/api/abrir',{proyecto:p.proyecto},nueva)).status,200)
 tiempo+=12*3600000
 assert.equal((await pedir('/cuenta',null,nueva)).status,401)
 const salir=await post('salir',{},a)
 assert.ok(salir.headers.get('set-cookie').includes('Max-Age=0'))
 assert.equal((await pedir('/',null,a)).status,401)
 const mal=correo=>post('entrar',{correo,clave:'clave incorrecta'})
 assert.deepEqual(await (await mal(titular)).json(),await (await mal('nadie@example.com')).json())
 for(let i=1;i<5;i++)assert.equal((await mal(titular)).status,401)
 assert.equal((await mal(titular)).status,429)
 tiempo+=16*60000
 for(let i=0;i<60;i++)assert.equal((await post('activar',{})).status,400)
 assert.equal((await mal('distinto@example.com')).status,429)
 tiempo+=16*60000
 console.log('Correctos: titular único, cookies, 401, aislamiento, recuperación, cierre de avisos, vencimientos y límites.')
 chrome=await navegador()
 const page=await chrome.newPage({viewport:{width:390,height:844}})
 const errores=[]
 page.on('pageerror',()=>errores.push('Error de página'))
 page.setDefaultTimeout(7000)
 await page.goto(origen+'/acceso')
 assert.equal(await page.getByText('Crear cuenta').count(),0)
 async function ingresar(email,pass){
  await page.fill('#entrar [name=correo]',email)
  await page.fill('#entrar [name=clave]',pass)
  await page.click('#entrar button')
  await page.waitForURL(origen+'/')
 }
 await ingresar(titular,clave)
 await page.setViewportSize({width:1366,height:850})
 await page.goto(origen+'/admin')
 assert.equal(await page.textContent('.cuenta-activa small'),'Administrador')
 await page.goto(origen+'/cuenta')
 await page.click('.invitacion summary')
 await page.fill('.invitacion input[type=email]','nuevo@example.com')
 await page.click('.invitacion form button')
 const link=page.locator('.invitacion input[readonly]')
 await link.waitFor()
 const url=await link.inputValue()
 await page.getByText('Cerrar sesión',{exact:true}).click()
 await page.waitForURL(origen+'/acceso')
 await page.setViewportSize({width:390,height:844})
 await page.goto(url)
 await page.locator('#crear:visible').waitFor()
 assert.ok(page.url()===origen+'/acceso')
 await page.fill('#crear [name=nombre]','<b>Nombre</b> Prueba')
 await page.fill('#crear [name=clave]',clave)
 await page.fill('#crear [name=repetir]',clave)
 await page.click('#crear button')
 await ingresar('nuevo@example.com',clave)
 for(const ruta of ['/','/cuenta']){
  await page.goto(origen+ruta)
  await page.locator('.cuenta-activa').waitFor()
  assert.equal(await page.textContent('.cuenta-activa b'),'<b>Nombre</b> Prueba')
  assert.equal(await page.locator('.cuenta-activa b b').count(),0)
  assert.equal(await page.textContent('.cuenta-activa small'),'Autor')
  assert.equal(await page.textContent('.cuenta-activa .avatar'),await page.textContent('.perfil-nav .avatar'))
  assert.equal(await page.locator('.invitacion').count(),0)
  assert.equal(await page.locator('.grupo-administracion').isVisible(),false)
  const caja=await page.locator('.cerrar-sesion').boundingBox()
  assert.ok(caja&&caja.x+caja.width<=391)
 }
 assert.equal(errores.length,0)
 console.log('Chrome móvil: invitación desde Mi cuenta, activación, ingreso, rol, iniciales y nombre como texto correctos.')
}finally{
 await chrome?.close()
 const fin=once(server,'close')
 server.close();server.closeAllConnections()
 await fin
 local.cola.cerrar();local.prov.cerrar();local.motor.cerrar()
}
