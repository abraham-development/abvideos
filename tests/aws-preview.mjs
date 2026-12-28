import assert from 'node:assert/strict'
import {randomBytes} from 'node:crypto'
import {readFileSync,readdirSync} from 'node:fs'
import {createServer} from 'node:http'
import {once} from 'node:events'
import {resolve} from 'node:path'
import {paquetePrueba} from '../infra/aws/preview.mjs'
import {navegador} from '../prototypes/estudio/laminas.mjs'

const clave=randomBytes(32),dir=paquetePrueba(clave)
const tipos={'acceso.js':'text/javascript','estudio.bin':'application/octet-stream','estudio.css':'text/css','index.html':'text/html','logo.svg':'image/svg+xml'}
assert.deepEqual(readdirSync(dir).sort(),Object.keys(tipos).sort())
for(const f in tipos)assert.ok(!readFileSync(resolve(dir,f)).includes(clave))
const server=createServer((req,res)=>{
 const f=req.url.slice(1)||'index.html'
 if(!Object.hasOwn(tipos,f))return res.writeHead(404).end()
 res.writeHead(200,{'Content-Type':tipos[f]}).end(readFileSync(resolve(dir,f)))
})
server.listen(0,'127.0.0.1')
await once(server,'listening')
let browser
try{
 browser=await navegador()
 const pagina=await browser.newPage({viewport:{width:390,height:810}})
 pagina.setDefaultTimeout(5000)
 const errores=[],envios=[]
 pagina.on('pageerror',e=>errores.push(e.message))
 await pagina.goto('http://127.0.0.1:'+server.address().port)
 const abrir=buffer=>pagina.locator('#llave').setInputFiles({name:'prueba.abv',mimeType:'application/octet-stream',buffer})
 await abrir(randomBytes(32))
 await pagina.getByText(/No se pudo abrir/).waitFor()
 assert.equal(await pagina.locator('#estudio').isVisible(),false)
 await abrir(clave)
 await pagina.locator('#estudio').waitFor()
 // La guía es opcional: se puede ir directo al guion y volver al inicio con Atrás.
 await pagina.getByRole('button',{name:'Empezar directo en el guion'}).click()
 await pagina.getByText('Pega tu guion').waitFor()
 for(let i=0;i<6;i++)await pagina.getByRole('button',{name:'Atrás'}).click()
 await pagina.getByText('¿Dónde se verá tu video?').waitFor()
 pagina.on('request',req=>envios.push(req.method()))
 const clic=name=>pagina.getByRole('button',{name}).click()
 await clic(/9:16/)
 await clic(/Shorts y Reels/)
 await clic('Continuar')
 for(const texto of ['Visitantes','Informar']){
  await pagina.locator('textarea').fill(texto)
  await clic('Continuar')
 }
 await clic('Primera persona')
 await pagina.locator('textarea').fill('Conoce nuestro taller y aprende a pintar con nosotros.')
 await clic('Continuar')
 await pagina.locator('textarea').fill('Artista')
 await clic('Crear plan')
 await pagina.getByText(/6 clips$/).first().waitFor()
 const descarga=pagina.waitForEvent('download')
 await clic('Descargar plan')
 const plan=JSON.parse(readFileSync(await (await descarga).path(),'utf8'))
 const clips=plan.escenas.flatMap(x=>x.clips)
 assert.equal(clips.reduce((n,c)=>n+c.duracion,0),60)
 assert.equal(clips.map(c=>c.narracion).join(' '),plan.ficha.historia)
 assert.equal(await pagina.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true)
 assert.deepEqual(errores,[])
 assert.deepEqual(envios,[])
 console.log('Acceso, aislamiento, nueve pasos, vista móvil, tiempos y descarga correctos.')
}finally{
 await browser?.close()
 server.close()
 server.closeAllConnections()
}
