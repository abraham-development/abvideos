// Marco compartido: barra lateral, grupos, accesos y vistas estrechas (ADR 030).
import {randomUUID} from 'node:crypto'
import {once} from 'node:events'
import {mkdirSync} from 'node:fs'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'
import {iniciar} from '../prototypes/estudio/servidor.mjs'
import {navegador} from '../prototypes/estudio/laminas.mjs'

const out=resolve('entregas/interfaz')
mkdirSync(out,{recursive:true})
const server=iniciar('interfaz-'+randomUUID(),0,null,null)
await once(server,'listening')
const url='http://127.0.0.1:'+server.address().port
let browser
try{
 browser=await navegador()
 const page=await browser.newPage({viewport:{width:1440,height:900}})
 const errores=[],enviados=[]
 page.on('pageerror',e=>errores.push(e.message))
 page.on('request',r=>{
  if(!r.url().startsWith(url)&&!r.url().startsWith('blob:'))errores.push('Solicitud externa')
  if(r.method()==='POST')enviados.push(r.url())
 })
 page.setDefaultTimeout(7000)
 const lateral=page.locator('#lateral'),alternar=page.locator('#alternar-lateral')
 const ancho=async n=>page.waitForFunction(n=>Math.abs(document.querySelector('#lateral').getBoundingClientRect().width-n)<1,n)
 const captura=async nombre=>{
  await page.screenshot({path:resolve(out,nombre+'.png'),animations:'disabled'})
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'Desborde en '+nombre)
 }
 await page.goto(url)
 await page.locator('.card').first().waitFor()
 await ancho(252)
 await captura('estudio')

 // Los accesos quedan arriba a la derecha.
 for(const nombre of ['Iniciar sesión','Crear cuenta']){
  const c=await page.getByRole('link',{name:nombre,exact:true}).boundingBox()
  assert.ok(c.x>1100&&c.y+c.height<64,nombre)
 }
 assert.deepEqual(await page.locator('.registrarse').evaluate(e=>[getComputedStyle(e).color,getComputedStyle(e).backgroundColor]),
  ['rgb(255, 255, 255)','rgb(19, 20, 31)'])

 // Contraer conserva nombres accesibles y se recuerda al recargar.
 await alternar.click()
 await ancho(72)
 assert.equal(await alternar.getAttribute('aria-expanded'),'false')
 await page.reload()
 await page.locator('.card').first().waitFor()
 await ancho(72)
 await lateral.getByRole('button',{name:'Guion',exact:true}).click()
 await page.locator('#s0').waitFor()
 await captura('contraida')
 await alternar.click()
 await ancho(252)

 // Cada grupo se pliega por separado.
 const grupo=page.locator('[data-grupo=administracion]')
 await grupo.locator('.titulo-grupo').click()
 assert.ok(await grupo.locator('.lista-nav').isHidden())
 assert.ok(await page.locator('[data-grupo=proyecto] .lista-nav').isVisible())
 await page.reload()
 await page.locator('#s0').waitFor()
 assert.ok(await grupo.locator('.lista-nav').isHidden())
 await grupo.locator('.titulo-grupo').click()
 await captura('guion')
 for(const s of ['agente','personajes','audio','editor']){
  await lateral.locator('[data-do='+s+']').click()
  await lateral.locator('[data-do='+s+'][aria-current=page]').waitFor()
  await page.waitForTimeout(250)
  await captura(s)
 }

 // Salir por un enlace guarda antes lo pendiente.
 await lateral.locator('[data-do=escenas]').click()
 await page.fill('#story','La niebla cubre el puerto.')
 await lateral.getByRole('link',{name:'Mis proyectos'}).click()
 await page.locator('#contenido tbody').waitFor()
 assert.equal(await lateral.locator('[aria-current]').textContent(),'Mis proyectos')
 await captura('cuenta')
 await lateral.getByRole('link',{name:'Mis videos'}).click()
 await page.locator('#secciones [data-id=videos][aria-pressed=true]').waitFor()
 assert.equal(await lateral.locator('[aria-current]').textContent(),'Mis videos')
 await lateral.getByRole('link',{name:'Modelos y costos de IA'}).click()
 await page.locator('table').waitFor()
 await captura('administracion')
 await lateral.getByRole('link',{name:'Escenas'}).click()
 await page.locator('.card').first().waitFor()
 assert.equal(await page.inputValue('#story'),'La niebla cubre el puerto.')
 await lateral.getByRole('link',{name:'Nuevo proyecto'}).click()
 await page.locator('dialog #titulo').waitFor()
 await page.keyboard.press('Escape')

 // Acceso: valida, no envía datos y vacía las contraseñas.
 await page.getByRole('link',{name:'Crear cuenta',exact:true}).click()
 await page.locator('#crear').waitFor()
 await captura('crear-cuenta')
 const previos=enviados.length
 await page.fill('#crear [name=nombre]','Ana')
 await page.fill('#crear [name=correo]','ana@example.com')
 await page.fill('#crear [name=clave]','Ejemplo-local-123')
 await page.fill('#crear [name=repetir]','Ejemplo-local-456')
 await page.locator('#crear .primary').click()
 await page.getByText('Las contraseñas no coinciden.').waitFor()
 await page.fill('#crear [name=repetir]','Ejemplo-local-123')
 await page.locator('#crear .primary').click()
 await page.getByText(/No se creó ninguna cuenta/).waitFor()
 assert.equal(await page.inputValue('#crear [name=clave]'),'')
 assert.equal(enviados.length,previos)
 assert.ok(!await page.evaluate(()=>/ana@example|Ejemplo-local/.test(JSON.stringify(localStorage)+JSON.stringify(sessionStorage))))
 await page.getByRole('tab',{name:'Crear cuenta'}).press('ArrowLeft')
 await page.locator('#entrar').waitFor()
 await captura('iniciar-sesion')

 // Ancho intermedio: iconos fijos y menú sobre el contenido.
 await page.setViewportSize({width:1000,height:760})
 await page.goto(url)
 await page.locator('.card').first().waitFor()
 await ancho(72)
 await captura('tableta')
 await alternar.click()
 await ancho(252)
 await page.keyboard.press('Escape')
 await ancho(72)

 // Teléfono: barra inferior del proyecto y cajón con todo el menú.
 for(const width of [390,320]){
  await page.setViewportSize({width,height:800})
  assert.equal(await lateral.locator('[data-do]:visible').count(),6)
  assert.ok(await page.getByRole('link',{name:'Iniciar sesión',exact:true}).isVisible())
  await captura('movil-'+width)
  await alternar.click()
  await lateral.getByRole('link',{name:'Mis proyectos'}).waitFor()
  await captura('movil-menu-'+width)
  await page.mouse.click(width-8,500)
  await lateral.getByRole('link',{name:'Mis proyectos'}).waitFor({state:'hidden'})
  assert.ok(await alternar.evaluate(e=>document.activeElement===e))
 }
 for(const ruta of ['cuenta','admin','acceso']){
  await page.goto(url+'/'+ruta)
  await page.locator('main h1:visible').first().waitFor()
  await page.waitForTimeout(250)
  await captura('movil-'+ruta)
 }
 assert.deepEqual(errores,[])
 console.log('Interfaz verificada: barra lateral, grupos, accesos, guardado al salir y vistas estrechas. Capturas en',out)
}finally{
 await browser?.close()
 server.close()
 server.closeAllConnections()
}
