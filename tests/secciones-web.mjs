import {once} from 'node:events'
import {randomUUID} from 'node:crypto'
import {mkdirSync} from 'node:fs'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'
import {navegador} from '../prototypes/estudio/laminas.mjs'
import {iniciar} from '../prototypes/estudio/servidor.mjs'

const lab='secciones-'+randomUUID()
const out=resolve('.tools/estudio',lab)
mkdirSync(out,{recursive:true})
console.log(out)
const servidor=iniciar(lab,0,null,null)
await once(servidor,'listening')
const url='http://127.0.0.1:'+servidor.address().port
let browser,page
try{
 browser=await navegador()
 page=await browser.newPage()
 const errores=[]
 page.on('pageerror',e=>errores.push(e.message))
 page.on('request',r=>{if(!r.url().startsWith(url)&&!r.url().startsWith('blob:'))errores.push('Salida inesperada')})
 page.setDefaultTimeout(7000)
 await page.goto(url)
 await page.locator('.card').first().waitFor()
 const abrir=async nombre=>{
  const nav=page.locator('nav [data-do="'+nombre+'"]')
  await nav.click()
  await page.locator('nav [data-do="'+nombre+'"][aria-current=page]').waitFor()
  assert.equal(await page.locator('nav [aria-current]').count(),1)
  assert.equal(await page.locator('dialog[open]').count(),0)
  assert.ok(await page.locator('#board').isVisible()=== (nombre==='escenas'))
 }
 for(const width of [1366,390,320]){
  await page.setViewportSize({width,height:800})
  for(const nombre of ['guion','personajes','audio','editor']){
   await abrir(nombre)
   await page.locator('#espacio h1').waitFor()
   assert.equal(new URL(page.url()).hash,'#'+nombre)
   await page.screenshot({path:resolve(out,nombre+width+'.png'),animations:'disabled'})
   assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),nombre+' '+width)
  }
 }
 await page.setViewportSize({width:1280,height:800})
 await abrir('guion')
 await page.reload()
 await page.locator('#s1').waitFor()
 await page.goBack()
 await page.locator('#ed-detalle').waitFor()
 await page.goForward()
 await page.locator('#s1').waitFor()
 await page.locator('[data-salto="1"]').press('Enter')
 assert.ok(await page.locator('#s1').evaluate(e=>document.activeElement===e))
 await page.fill('#s1','El farol se apagó de repente.')
 await page.fill('#n1','La noche')
 await abrir('audio')
 await page.selectOption('#escena-seccion','1')
 assert.equal(await page.textContent('#texto-prueba'),'El farol se apagó de repente.')
 await page.selectOption('#ritmo','0')
 await page.locator('#oir-prueba').click()
 await page.getByText('Detener',{exact:true}).filter({visible:true}).first().waitFor()
 await abrir('personajes')
 await page.fill('#persona','Elena editada')
 await page.locator('nav [data-do=guion]').click()
 await page.locator('#notice',{hasText:'Guarda o descarta'}).waitFor()
 await page.locator('[data-do=cancelarFicha]').click()
 await abrir('editor')
 await page.locator('#espacio [data-do=historial]').click()
 await page.locator('nav [data-do=editor][aria-current=page]').waitFor()
 await page.locator('[data-version="1"]').click()
 await page.locator('#detalle-version h3',{hasText:'Versión 1'}).waitFor()
 assert.doesNotMatch(await page.textContent('.texto-version'),/apagó de repente/)
 await abrir('escenas')
 assert.equal(await page.inputValue('#story'),'El farol se apagó de repente.')
 await abrir('audio')
 assert.equal(await page.inputValue('#ritmo'),'0')
 await abrir('agente')
 assert.ok(await page.locator('#espacio').isHidden())
 assert.deepEqual(errores,[])
 console.log('Cuatro secciones verificadas en tres anchos, con navegación, guardado y voz.')
} catch(e){
 if(page)await page.screenshot({path:resolve(out,'fallo.png')})
 throw e
}finally{
 await browser?.close()
 servidor.close()
 servidor.closeAllConnections()
}
