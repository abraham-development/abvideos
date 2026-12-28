// Recorrido visual del piloto con API simulada. No se conecta a AWS.
import assert from 'node:assert/strict'
import {createServer} from 'node:http'
import {once} from 'node:events'
import {mkdirSync,readFileSync,readdirSync} from 'node:fs'
import {resolve} from 'node:path'
import {chromium} from 'playwright'
import {paquetePrueba} from '../infra/aws/preview.mjs'

const destino=resolve('entregas/paneles-piloto')
mkdirSync(destino,{recursive:true})
const backend='https://prueba.backend.amplify.app'
const salida=paquetePrueba(null,{BackendUrl:backend,PublishableKey:'prueba',EnvironmentName:'preview',AppName:'web-abraham-abvideos'})
const archivos=readdirSync(salida)
const tipos={js:'text/javascript',html:'text/html',css:'text/css',json:'application/json',svg:'image/svg+xml'}
const server=createServer((req,res)=>{
 const f=req.url.slice(1).split('?')[0]||'index.html'
 if(!archivos.includes(f))return res.writeHead(404).end()
 res.writeHead(200,{'Content-Type':tipos[f.split('.').at(-1)]}).end(readFileSync(resolve(salida,f)))
})
server.listen(0,'127.0.0.1')
await once(server,'listening')
const creado=n=>new Date(Date.UTC(2026,11,27,15,n)).toISOString()
const personas=[{correo:'ana@example.com',saldo:250,pausado:false,ultimo:creado(9)},{correo:'beto@example.com',saldo:0,pausado:true,ultimo:null}]
const abonos=[{correo:'ana@example.com',cantidad:150,creado:creado(9)},{correo:'ana@example.com',cantidad:100,creado:creado(2)}]
const proyectos=[3,2,1].map(id=>({id,titulo:id===1?'Receta de la abuela':'Taller local',creado:creado(id*10)}))
const errores=[]
let browser
try{
 browser=await chromium.launch({executablePath:resolve('.tools/browsers/chrome-win64/chrome.exe'),chromiumSandbox:true,headless:true})
 for(const [equipo,viewport] of [['escritorio',{width:1366,height:850}],['movil',{width:390,height:820}]]){
  for(const caso of ['gestor','invitado','pausado','sin-invitacion']){
   const ctx=await browser.newContext({viewport}),p=await ctx.newPage()
   p.setDefaultTimeout(6500)
   let fila=null
   const pruebas=[]
   p.on('pageerror',e=>errores.push(equipo+' '+caso+': '+e.message))
   await p.route(backend+'/**',async ruta=>{
    const path=new URL(ruta.request().url()).pathname
    const headers={'Access-Control-Allow-Origin':'*','Access-Control-Expose-Headers':'X-AmplifyGen3-Set-Session'}
    let json={success:true}
    if(path==='/auth/sign-in/email')headers['X-AmplifyGen3-Set-Session']='["sesion=ejemplo; Path=/"]'
    if(path==='/auth/get-session')json={user:{email:'ana@example.com',emailVerified:true}}
    if(path==='/auth/token')json={token:'jwt'}
    if(path==='/rest/rpc/es_gestor')json=caso==='gestor'
    if(path==='/rest/rpc/resumen_invitados')json=caso==='gestor'?personas:caso==='sin-invitacion'?[]:[{...personas[0],pausado:caso==='pausado'}]
    if(path==='/rest/abonos')json=abonos
    if(path==='/rest/panel_ia'){
     assert.equal(caso,'gestor')
     const req=ruta.request(),d=req.postDataJSON()
     if(req.method()==='POST')fila={version:1,datos:d.datos}
     if(req.method()==='PATCH'){
      const vigente=new URL(req.url()).searchParams.get('version')==='eq.'+fila.version
      if(vigente)fila=d
      json=vigente?[fila]:[]
     }else json=fila?[fila]:[]
    }
    if(path==='/rest/pruebas_panel'){
     assert.equal(caso,'gestor')
     const d=ruta.request().postDataJSON()
     if(d)pruebas.unshift({...d,creado:new Date().toISOString()})
     json=pruebas
    }
    if(path==='/rest/proyectos')json=proyectos
    await ruta.fulfill({status:200,body:JSON.stringify(json),contentType:'application/json',headers})
   })
   const foto=async n=>{
    assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'Desborde: '+equipo+' '+caso+' '+n)
    await p.screenshot({path:resolve(destino,`${equipo}-${caso}-${n}.png`),fullPage:true})
   }
   await p.goto('http://127.0.0.1:'+server.address().port)
   await p.locator('#enviar:enabled').waitFor()
   if(caso==='gestor')await foto('acceso')
   await p.fill('#correo','ana@example.com')
   await p.fill('#clave','Ejemplo-local-123')
   await p.click('#enviar')
   await p.locator('#panel').waitFor()
   await p.waitForFunction(()=>!document.querySelector('#mensaje').textContent.includes('Un momento'))
   await foto('inicio')
   // La guía nunca se abre sola y la cuenta conectada queda a la vista.
   assert.ok(await p.locator('#estudio').isHidden())
   assert.ok(await p.locator('#inicio').isVisible())
   assert.equal(await p.locator('#correoActivo').textContent(),'ana@example.com')
   assert.equal(await p.locator('#rolActivo').textContent(),caso==='gestor'?'Administrador':'Invitado')
   assert.equal(await p.locator('#gestionar').isVisible(),caso==='gestor')
   const mensaje=await p.locator('#mensaje').textContent()
   if(caso==='pausado')assert.match(mensaje,/pausado/)
   if(caso==='sin-invitacion')assert.match(mensaje,/no tiene una invitación/)
   if(caso==='invitado'){
    // Tres guardados: dos del mismo nombre se agrupan.
    assert.equal(await p.locator('#lista > button').count(),2)
    await p.getByText('1 versión anterior',{exact:true}).click()
    assert.equal(await p.locator('#lista details button').count(),1)
    // Crear abre el espacio de trabajo. La guía no aparece en ninguna de sus secciones.
    await p.click('#nuevo')
    await p.getByLabel('Texto del video').fill('Hoy abrimos el taller. Todos pueden pintar con nosotros.')
    await foto('guion')
    for(const [id,n] of [['irPersonajes','Personajes'],['irEscenas','Escenas'],['irGuion','Guion'],['irEscenas','Escenas']]){
     await p.click('#'+id)
     await p.getByRole('heading',{name:n,exact:true}).waitFor()
     assert.ok(await p.locator('#estudio').isHidden())
     assert.equal(await p.locator('#menu [aria-current]').textContent(),n)
    }
    await foto('escenas')
    // Agente trabaja sobre el mismo proyecto, se puede dejar a medias y retomar.
    await p.click('#irAgente')
    await p.getByRole('button',{name:/9:16/}).click()
    await p.getByRole('button',{name:/Shorts y Reels/}).click()
    await p.getByRole('button',{name:'Continuar'}).click()
    await p.fill('#estudio textarea','Familias')
    await foto('agente')
    await p.click('#irGuion')
    assert.match(await p.getByLabel('Texto del video').inputValue(),/taller/)
    assert.equal(await p.getByLabel('Formato').inputValue(),'9:16')
    await p.click('#irAgente')
    assert.equal(await p.inputValue('#estudio textarea'),'Familias')
    await p.click('#misPlanes')
    await p.locator('#lista > button').first().waitFor()
    // Solo se pregunta antes de reemplazar el plan.
    let avisos=0
    p.once('dialog',d=>{avisos++;return d.dismiss()})
    await p.click('#nuevo')
    assert.ok(await p.locator('#inicio').isVisible())
    await p.locator('#lista > button').first().waitFor()
    // Abrir uno guardado lleva a sus escenas, no a la guía.
    await p.click('#miCuenta')
    await p.getByText('+150',{exact:true}).waitFor()
    assert.equal(avisos,1)
    assert.ok(await p.locator('#estudio').isHidden())
    assert.equal(await p.locator('#menu [aria-current]').textContent(),'Mi cuenta y ayuda')
    await foto('cuenta')
   }
   if(caso==='gestor'){
    await p.click('#gestionar')
    await p.locator('#personas article').first().waitFor()
    await p.locator('#resumen .metric').first().waitFor()
    await foto('administracion')
    const ir=async n=>{
     await p.locator('#secciones').getByRole('button',{name:n}).click()
     await p.locator('#contenido h2, #resultados .choice').first().waitFor()
     assert.ok(await p.locator('#invitados').isHidden())
    }
    await ir('Modelos')
    await foto('modelos')
    await p.getByRole('switch').first().click()
    await p.getByText('Se pausó el uso en nuevas solicitudes').waitFor()
    assert.equal(fila.version,2)
    await p.getByRole('button',{name:'Límites y margen'}).click()
    await p.fill('#meta','40')
    await foto('limites')
    await p.getByRole('button',{name:'Guardar cambios'}).click()
    await p.getByText('Límites y margen actualizados').waitFor()
    assert.equal(fila.datos.meta,40)
    // Otra pestaña guardó antes: no se sobrescribe.
    fila={...fila,version:9}
    await p.getByRole('switch').first().click()
    await p.getByText(/La configuración cambió/).waitFor()
    assert.equal(fila.version,9)
    await ir('Proveedores')
    assert.equal(await p.getByText('Verificar conexión').count(),0)
    await foto('proveedores')
    await ir('Comparar')
    await foto('comparar')
    await p.getByRole('button',{name:'Probar costo'}).first().click()
    await p.getByRole('button',{name:'Registrar prueba'}).click()
    await p.getByText('Prueba registrada en Consumo').waitFor()
    await ir('Consumo')
    await p.getByText('Prueba del panel').first().waitFor()
    assert.equal(pruebas.length,1)
    await foto('consumo')
    await p.locator('#secciones').getByRole('button',{name:'Invitados y créditos'}).click()
    await p.locator('#personas article').first().waitFor()
    assert.ok(await p.locator('#contenido').isHidden())
   }
   await ctx.close()
  }
 }
 assert.deepEqual(errores,[])
 console.log('Paneles del piloto recorridos con datos simulados. Capturas en '+destino)
}finally{
 await browser?.close()
 server.close()
 server.closeAllConnections()
}
