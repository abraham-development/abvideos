import assert from 'node:assert/strict'
import {randomUUID} from 'node:crypto'
import {once} from 'node:events'
import {iniciar} from '../prototypes/estudio/servidor.mjs'
import {navegador} from '../prototypes/estudio/laminas.mjs'

const server=iniciar('vacio-'+randomUUID(),0,null,null,{inicioVacio:true})
await once(server,'listening')
const url='http://127.0.0.1:'+server.address().port
let browser
try{
 browser=await navegador()
 const page=await browser.newPage({viewport:{width:390,height:800}})
 const errores=[]
 page.on('pageerror',e=>errores.push(e.message))
 page.setDefaultTimeout(5000)
 const inicio=()=>page.evaluate(async()=> (await fetch('/api/inicio',{method:'POST',headers:{'Content-Type':'application/json'},body:'{}'})).json())
 await page.goto(url)
 await page.locator('#bienvenida').waitFor()
 assert.deepEqual((await inicio()).proyectos,[])
 assert.equal((await inicio()).saldo.disponible,0)
 await page.locator('#bienvenida .primary').click()
 await page.keyboard.press('Escape')
 await page.goto(url+'/?nuevo')
 await page.fill('#titulo','Mi primer video')
 await page.click('dialog [data-do="crear"]')
 await page.locator('#title').filter({hasText:'Mi primer video'}).waitFor()
 const [p]= (await inicio()).proyectos
 assert.equal(p.titulo,'Mi primer video')
 await page.reload()
 await page.locator('#title').filter({hasText:p.titulo}).waitFor()
 assert.deepEqual((await inicio()).proyectos.map(x=>x.proyecto),[p.proyecto])
 assert.deepEqual(errores,[])
}finally{
 await browser?.close()
 server.close()
 server.closeAllConnections()
}
