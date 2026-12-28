import assert from 'node:assert/strict'
import {readFileSync,readdirSync} from 'node:fs'
import {resolve} from 'node:path'
import {once} from 'node:events'
import {createServer} from 'node:http'
import {paquetePrueba,clavePublicable} from '../infra/aws/preview.mjs'
import {permisosBackend} from '../infra/aws/permisos.mjs'
import {chromium} from 'playwright'

const permisos=permisosBackend('000000003687').Statement
const activa={ApiKeyId:'a',Status:'ACTIVE',Deployed:null}
const simular=(ApiKeys,id='a')=>(...args)=>{
 assert.equal(args[5],'rama')
 return JSON.stringify(args[3]==='list'?{ApiKeys}:{...activa,ApiKeyId:id,ApiKey:'publica'})
}
assert.equal(clavePublicable('rama',simular([activa])),'publica')
assert.throws(()=>clavePublicable('rama',simular([activa,activa])))
assert.throws(()=>clavePublicable('rama',simular([activa],'b')))
assert.equal(permisos.length,3)
assert.ok(permisos.every(p=>!p.Resource.includes('*')&&!p.Resource.includes('production')))
assert.deepEqual(permisos.flatMap(p=>p.Action),['UpdateApp','ListBranches','GetBranch','ListApiKeys','GetApiKey'].map(k=>'amplifygen3:'+k))
const prueba={BackendUrl:'https://prueba.backend.amplify.app',PublishableKey:'prueba',EnvironmentName:'preview',AppName:'web-abraham-abvideos'}
assert.throws(()=>paquetePrueba(null,{...prueba,EnvironmentName:'production'}))
const salida=paquetePrueba(null,prueba)
const auth=JSON.parse(readFileSync(resolve(salida,'../amplify.jsonc'))).backend.auth
assert.ok(auth.emailAndPassword.disableSignUp&&auth.emailAndPassword.requireEmailVerification&&auth.plugins.emailOtp.disableSignUp)
const sql=readFileSync(resolve(salida,'../migrations/20261221181016_proyectos_privados.sql'),'utf8')
assert.match(sql,/enable row level security/i)
assert.doesNotMatch(sql,/grant .* to anon/i)
assert.equal(sql.match(/propietario = \(select auth.uid\(\)\)/g).length,2)
const permisosPanel=readFileSync(resolve(salida,'../migrations/20261227061000_panel_privado.sql'),'utf8')
 .replace(/--[^\n]*/g,'').replace(/\s+/g,' ').toLowerCase().split(';').map(s=>s.trim())
const politicas=permisosPanel.filter(s=>s.startsWith('create policy'))
for(const tabla of ['administradores','invitados','abonos']){
 assert.ok(permisosPanel.includes('alter table public.'+tabla+' enable row level security'))
 assert.ok(permisosPanel.includes('revoke all on public.'+tabla+' from public, anon, authenticated'))
}
assert.deepEqual(permisosPanel.filter(s=>s.startsWith('grant ')&&!s.includes('function')),[
 'grant select on public.administradores to authenticated',
 'grant select, insert(correo), update(pausado) on public.invitados to authenticated',
 'grant select, insert(operacion,correo,cantidad) on public.abonos to authenticated'
])
const identidad=politicas.find(s=>s.includes('on public.administradores'))
assert.match(identidad,/usuario=\(select auth.uid\(\).*email_verified.*='true'.*auth.email\(\)/)
assert.ok(!permisosPanel.some(s=>s.includes('security definer')))
const escrituras=politicas.filter(s=>/on public\.(abonos|invitados|administradores) for (insert|update|delete|all)/.test(s))
assert.equal(escrituras.length,3)
for(const p of escrituras)assert.match(p,/with check \(\s*\(select public\.es_gestor\(\)\)/)
assert.match(escrituras.find(s=>s.includes('on public.abonos')),/not i.pausado/)
assert.match(escrituras.find(s=>s.includes('for update')), /using \(\(select public.es_gestor\(\)\)\)/)
assert.ok(permisosPanel.some(s=>s.includes('operacion uuid primary key')&&s.includes('cantidad between 1 and 1000000')))
const archivos=readdirSync(salida)
// Todo salvo index.html lleva la versión en el nombre y ninguna referencia queda sin ella.
assert.ok(archivos.every(f=>f==='index.html'||/-[a-f0-9]{12}\.[a-z]+$/.test(f)))
for(const f of archivos)for(const [,n] of readFileSync(resolve(salida,f),'utf8').matchAll(/["']\.\/([a-z0-9-]+\.[a-z]+)/g))assert.ok(archivos.includes(n),f+' → '+n)
assert.ok(!archivos.some(f=>/\.abv|\.env|\.sql|\.bin|amplify\.jsonc/.test(f)))
const server=createServer((req,res)=>{
 const f=req.url.slice(1).split('?')[0]||'index.html'
 if(!archivos.includes(f))return res.writeHead(404).end()
 const tipo={js:'text/javascript',html:'text/html',css:'text/css',json:'application/json',svg:'image/svg+xml'}[f.split('.').at(-1)]
 res.writeHead(200,{'Content-Type':tipo}).end(readFileSync(resolve(salida,f)))
})
server.listen(0,'127.0.0.1')
await once(server,'listening')
let browser
try{
 const perfil=resolve(salida,'../chrome-prueba')
 const abrirChrome=async()=>{
  browser=await chromium.launchPersistentContext(perfil,{executablePath:resolve('.tools/browsers/chrome-win64/chrome.exe'),
   chromiumSandbox:true,headless:true,viewport:{width:390,height:820}})
  const pagina=browser.pages()[0]
  pagina.setDefaultTimeout(6500)
  pagina.on('pageerror',e=>errores.push(e.message))
  await pagina.route(prueba.BackendUrl+'/**',responder)
  await pagina.goto('http://127.0.0.1:'+server.address().port)
  return pagina
 }
 const errores=[],llamadas=[]
 let registro,vencida=false,gestor=true
 const invitados=[],abonos=[],envios=[]
 let perderAbono=false,perderConsulta=false
 async function responder(ruta){
  const req=ruta.request(),path=new URL(req.url()).pathname
  llamadas.push(path)
  const headers={'Access-Control-Allow-Origin':'*','Access-Control-Expose-Headers':'X-AmplifyGen3-Set-Session'}
  let json={success:true},status=200
  if(path.startsWith('/rest/'))assert.equal(req.headers().authorization,'Bearer jwt-prueba')
  if(path==='/rest/rpc/es_gestor')json=gestor
  if(path==='/rest/rpc/resumen_invitados')json=invitados
  if(path==='/rest/panel_ia'){
   assert.ok(gestor)
   json=req.method()==='POST'?[{version:1,datos:req.postDataJSON().datos}]:[]
  }
  if(path==='/rest/pruebas_panel')json=[]
  if(path==='/rest/invitados'){
   assert.ok(gestor)
   if(req.method()==='POST')invitados.push({...req.postDataJSON(),saldo:0,pausado:false})
   else{
    assert.equal(req.method(),'PATCH')
    assert.equal(new URL(req.url()).searchParams.get('correo'),'eq."demo@example.com"')
    invitados[0].pausado=req.postDataJSON().pausado
   }
   json=invitados
  }
  if(path==='/rest/abonos'){
   if(req.method()==='POST'){
    assert.ok(gestor)
    const a=req.postDataJSON()
    assert.equal(a.correo,invitados[0].correo)
    assert.match(a.operacion,/^[a-f0-9-]{36}$/)
    envios.push(a.operacion)
    if(abonos.some(x=>x.operacion===a.operacion))status=409
    else{
     abonos.push({...a,creado:new Date().toISOString()})
     invitados[0].saldo+=a.cantidad
    }
    json=abonos.filter(x=>x.operacion===a.operacion)
    if(perderAbono){perderAbono=false;return ruta.abort()}
   }else{
    const filtro=new URL(req.url()).searchParams.get('operacion')
    if(filtro&&perderConsulta){perderConsulta=false;return ruta.abort()}
    json=filtro?abonos.filter(x=>'eq.'+x.operacion===filtro):abonos
   }
  }
  if(path==='/auth/sign-in/email')headers['X-AmplifyGen3-Set-Session']=JSON.stringify(['sesion=ejemplo; Path=/; HttpOnly'])
  if(path==='/auth/get-session'||path==='/auth/token'){
   assert.equal(req.headers()['x-amplifygen3-session'],'sesion=ejemplo')
   json=vencida?null:path.endsWith('/token')?{token:'jwt-prueba'}:{user:{email:'prueba@example.com',emailVerified:true}}
  }
  if(path==='/rest/proyectos'){
   assert.equal(req.headers().authorization,'Bearer jwt-prueba')
   if(req.method()==='POST'){
    const datos=req.postDataJSON()
    assert.deepEqual(Object.keys(datos),['titulo','plan'])
    registro={...datos,id:1,creado:new Date().toISOString()}
   }
   json=registro?[registro]:[]
  }
  await ruta.fulfill({status,body:JSON.stringify(json),contentType:'application/json',headers})
 }
 let p=await abrirChrome()
 const clic=name=>p.getByRole('button',{name}).click()
 await clic('Activar mi invitación')
 await p.fill('#correo','prueba@example.com')
 await clic('Enviar código')
 await p.fill('#codigo','123456')
 await p.fill('#clave','Ejemplo-local-123')
 await p.fill('#repetir','Ejemplo-local-456')
 await clic('Confirmar contraseña')
 await p.getByText(/coincidan/).waitFor()
 assert.ok(!llamadas.includes('/auth/email-otp/reset-password'))
 await p.fill('#repetir','Ejemplo-local-123')
 await clic('Confirmar contraseña')
 await p.getByText(/Contraseña actualizada/).waitFor()
 await p.fill('#clave','Ejemplo-local-123')
 await clic('Iniciar sesión')
 await p.getByText(/Todavía no hay/).waitFor()
 await clic('Panel de administración')
 await p.fill('#destino','Demo@example.com')
 await clic('Registrar invitación')
 await clic('Asignar créditos')
 const cantidad=p.locator('#personas input')
 await cantidad.fill('0')
 await clic('Confirmar abono')
 assert.equal(abonos.length,0)
 await cantidad.fill('120')
 await clic('Confirmar abono')
 await p.getByText('120 créditos',{exact:true}).waitFor()
 assert.equal(abonos.length,1)
 // El abono se registra, pero se pierde la respuesta.
 await clic('Asignar créditos')
 await cantidad.fill('30')
 perderAbono=true
 await clic('Confirmar abono')
 await p.getByText('150 créditos',{exact:true}).waitFor()
 assert.equal(abonos.length,2)
 // También falla la comprobación. El reintento envía el mismo UUID y no duplica.
 await clic('Asignar créditos')
 await cantidad.fill('50')
 perderAbono=perderConsulta=true
 await clic('Confirmar abono')
 await p.getByText(/No se pudo confirmar la operación/).waitFor()
 await clic('Confirmar abono')
 await p.getByText('200 créditos',{exact:true}).waitFor()
 assert.equal(abonos.length,3)
 assert.equal(envios.length,4)
 assert.equal(envios[2],envios[3])
 assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true)
 p.on('dialog',d=>d.accept())
 await clic('Pausar acceso')
 await p.getByText('Acceso pausado',{exact:true}).waitFor()
 assert.equal(await p.getByText('Asignar créditos').count(),0)
 await clic('Reanudar acceso')
 await p.getByText('Acceso permitido').waitFor()
 await p.getByText('200 créditos',{exact:true}).waitFor()
 await clic('Inicio')
 await clic('Crear proyecto')
 // Crear un proyecto nunca abre la guía.
 assert.ok(await p.locator('#estudio').isHidden())
 await p.getByLabel('Texto del video').waitFor()
 await clic('Agente')
 await clic(/9:16/)
 await clic(/Shorts y Reels/)
 await clic('Continuar')
 for(const t of ['Familias','Taller local']){
  await p.locator('#estudio textarea').fill(t)
  await clic('Continuar')
 }
 await clic('Primera persona')
 await p.locator('#estudio textarea').fill('Hoy abrimos el taller de ilustración.')
 await clic('Continuar')
 await p.locator('#estudio textarea').fill('Artista')
 await clic('Crear plan')
 await p.getByRole('heading',{name:'Escenas',exact:true}).waitFor()
 await clic('Guardar')
 assert.equal(await p.getByLabel('Nombre del proyecto').evaluate(n=>n.validity.valid),false)
 await p.getByLabel('Nombre del proyecto').fill('Taller local')
 await clic('Guardar')
 await p.getByText('Guardado en Mis proyectos').waitFor()
 await browser.close()
 p=await abrirChrome()
 await p.getByText(/Sesión guardada/).waitFor()
 await clic(/Taller local/)
 await p.getByRole('heading',{name:'Escenas',exact:true}).waitFor()
 assert.ok(await p.locator('#estudio').isHidden())
 assert.deepEqual(errores,[])
 assert.equal(llamadas.filter(s=>s.endsWith('sign-in/email')).length,1)
 assert.equal(await p.evaluate(()=>JSON.stringify(localStorage).includes('ejemplo')&&!/jwt-prueba|Ejemplo-local|123456|Taller local/.test(JSON.stringify(localStorage))),true)
 await Promise.all([p.waitForEvent('load'),clic('Cerrar sesión')])
 await p.locator('#correo').waitFor()
 assert.equal(await p.evaluate(()=>localStorage.length+sessionStorage.length),0)
 gestor=false
 // Invitado en pausa: ve su saldo, pero no abre la biblioteca. Al reanudar conserva todo.
 invitados[0].pausado=true
 const antes=llamadas.length
 await p.fill('#correo','prueba@example.com')
 await p.fill('#clave','Ejemplo-local-123')
 await p.locator('#persistir').setChecked(true)
 await clic('Iniciar sesión')
 await p.getByText(/acceso al estudio está pausado/).waitFor()
 await p.getByText('200 créditos disponibles').waitFor()
 assert.ok(await p.locator('#biblioteca').isHidden())
 assert.ok(await p.locator('#gestionar').isHidden())
 assert.ok(!llamadas.slice(antes).includes('/rest/proyectos'))
 invitados[0].pausado=false
 await p.reload()
 await p.getByText('200 créditos disponibles').waitFor()
 await p.locator('#lista button').waitFor()
 await Promise.all([p.waitForEvent('load'),clic('Cerrar sesión')])
 await p.locator('#correo').waitFor()
 for(const persistir of [false,true]){
  await p.fill('#correo','prueba@example.com')
  await p.fill('#clave','Ejemplo-local-123')
  await p.locator('#persistir').setChecked(persistir)
  assert.equal(await p.locator('#formulario').evaluate(f=>f.checkValidity()),true)
  await clic('Iniciar sesión')
  await p.locator('#lista button').waitFor({timeout:15000}).catch(async e=>{
   console.log(persistir,errores,llamadas.slice(-4),await p.locator('#mensaje').textContent())
   throw e
  })
  assert.equal(await p.evaluate(()=>localStorage.length),Number(persistir))
  assert.ok(await p.locator('#gestionar').isHidden())
  assert.ok(await p.locator('#admin').isHidden())
  assert.equal(await p.getByRole('button',{name:/Registrar invitación|Asignar créditos|Pausar acceso/}).count(),0)
  await p.getByText('200 créditos disponibles').waitFor()
  vencida=persistir
  await p.reload()
  await p.locator('#correo').waitFor()
  assert.equal(await p.evaluate(()=>localStorage.length),0)
 }
 assert.deepEqual(errores,[])
 await clic('Olvidé mi contraseña')
 await p.fill('#correo','prueba@example.com')
 await clic('Enviar código')
 await p.locator('#codigo').waitFor()
 assert.equal(llamadas.filter(s=>s.endsWith('request-password-reset')).length,2)
 console.log('Contrato SQL y API simulada correctos. Administración, abonos, pausa, invitado sin controles, OTP, proyectos, reinicio y recuperación.')
}finally{
 await browser?.close()
 server.close()
 server.closeAllConnections()
}
