import {randomUUID} from 'node:crypto'
import {once} from 'node:events'
import {mkdirSync} from 'node:fs'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'
import {iniciar} from '../prototypes/estudio/servidor.mjs'
import {navegador} from '../prototypes/estudio/laminas.mjs'

const lab='agente-ext-'+randomUUID(),out=resolve('.tools/estudio',lab)
mkdirSync(out,{recursive:true})
const server=iniciar(lab,0,null,null)
await once(server,'listening')
const url='http://127.0.0.1:'+server.address().port
const mcp=(herramienta,datos)=>fetch(url+'/api/produccion/'+herramienta,{method:'POST',
 headers:{'Content-Type':'application/json',Origin:url,'X-ABVideos-Cliente':'mcp'},body:JSON.stringify(datos)})
 .then(async r=>{const j=await r.json();if(!r.ok)throw Error(j.error);return j})

let browser,page
try{
 browser=await navegador()
 page=await browser.newPage({viewport:{width:1366,height:800}})
 const errores=[]
 page.on('pageerror',e=>{console.error(e.message);errores.push(e.message)})
 page.on('request',r=>{if(!r.url().startsWith(url)&&!r.url().startsWith('blob:'))errores.push('Solicitud externa: '+r.url())})
 page.setDefaultTimeout(8000)
 const espera=sel=>page.locator(sel).first().waitFor()
 const captura=async(nombre,w,h)=>{
  if(w)await page.setViewportSize({width:w,height:h})
  await page.screenshot({path:resolve(out,nombre+'.png'),fullPage:true})
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'Ancho '+nombre)
 }

 // 1. Abrir estudio y navegar al Centro de Agente Externo
 await page.goto(url)
 await espera('.card')
 assert.deepEqual((await page.locator('nav .grupo-proyecto [data-do]').allTextContents()),['Agente','Escenas','Guion','Personajes','Audio','Editor'])
 await page.locator('nav [data-do="agente"]').click()
 await espera('#activar-mcp')
 assert.match(await page.textContent('#estado-agente-externo'),/Proyecto privado/)
 await captura('centro-privado')

 // 2. Compartir proyecto en 1 clic
 await page.click('#activar-mcp')
 await espera('#pausar-mcp')
 assert.match(await page.textContent('#estado-agente-externo'),/Listo para Codex \/ Claude Code/)
 const lista=await mcp('listar_proyectos',{})
 assert.equal(lista.items.length,1)
 const proy=lista.items[0]

 // 3. Agente externo pide Formato (tarjeta de clic llega en vivo por SSE)
 const dec1=await mcp('pedir_decision',{proyecto:proy.proyecto,revision:proy.revision,solicitud:randomUUID(),
  paso:'formato',titulo:'¿En qué formato quieres tu video?',mensaje:'Esto define los estilos y la duración ideal.',
  tipo:'opciones',opciones:[
   {id:'16:9',titulo:'Horizontal · 16:9',detalle:'YouTube, documentales y cine web'},
   {id:'9:16',titulo:'Vertical · 9:16',detalle:'Shorts, Reels y marketing',sugerida:true}
  ]})
 await espera('#decision-agente.pendiente')
 assert.match(await page.textContent('#decision-agente'),/En qué formato quieres tu video/)
 await captura('centro-decision-formato')
 await captura('centro-decision-movil',390,844)
 await page.setViewportSize({width:1366,height:800})

 // Usuario responde con 1 clic en Vertical 9:16
 await page.click('[data-dec-opcion="9:16"]')
 await espera('#decision-agente.respondida')
 assert.match(await page.textContent('#decision-agente'),/Vertical · 9:16/)
 const resp1=await mcp('consultar_decision',{proyecto:proy.proyecto,decision:dec1.decision})
 assert.equal(resp1.decision.estado,'respondida')
 assert.equal(resp1.decision.respuesta.valor,'9:16')

 // 4. Agente externo pide Estilo visual con ilustraciones
 const dec2=await mcp('pedir_decision',{proyecto:proy.proyecto,revision:proy.revision,solicitud:randomUUID(),
  paso:'estilo',titulo:'Elige el estilo visual',tipo:'estilos',
  opciones:[
   {id:'shorts',titulo:'Shorts y Reels',detalle:'Ritmo ágil para formato vertical',sugerida:true},
   {id:'marketing',titulo:'Marketing y ventas',detalle:'Gancho claro y llamada a la acción'}
  ]})
 await page.locator('#decision-agente.pendiente [data-dec-opcion="shorts"]').waitFor()
 await page.click('[data-dec-opcion="shorts"]')
 await espera('#decision-agente.respondida')
 assert.equal((await mcp('consultar_decision',{proyecto:proy.proyecto,decision:dec2.decision})).decision.respuesta.valor,'shorts')

 // 5. Ir a Escenas: recibir banner de decisión pendiente y enviar un pedido granular al agente
 await page.locator('nav [data-do="escenas"]').click()
 await espera('.card')
 const dec3=await mcp('pedir_decision',{proyecto:proy.proyecto,revision:proy.revision,solicitud:randomUUID(),
  paso:'plan',titulo:'¿Aprobamos las escenas?',tipo:'confirmar',vista:'escenas'})
 await espera('#banner-decision:not([hidden])')
 assert.match(await page.textContent('#banner-decision'),/Aprobamos las escenas/)

 // Enviar pedido granular desde "Editar con el Agente"
 await page.click('#pedir-ayuda')
 await espera('#pedido-ia')
 await page.fill('#pedido-ia','Haz que la primera escena sea al atardecer')
 await page.click('#proponer-ia')
 await page.locator('#aviso-ia',{hasText:'buzón'}).waitFor()
 const pedidos=await mcp('leer_pedidos_usuario',{proyecto:proy.proyecto,estado:'pendiente'})
 assert.equal(pedidos.items.length,1)
 assert.equal(pedidos.items[0].seccion,'escenas')
 assert.match(pedidos.items[0].mensaje,/atardecer/)

 // Volver a Agente desde el banner y aprobar la decisión
 await page.click('#banner-decision [data-do="agente"]')
 await espera('#decision-agente.pendiente')
 assert.match(await page.textContent('.bandeja-pedidos'),/atardecer/)
 await page.click('[data-dec-opcion="aprobar"]')
 await espera('#decision-agente.respondida')
 assert.equal((await mcp('consultar_decision',{proyecto:proy.proyecto,decision:dec3.decision})).decision.respuesta.valor,'aprobar')

 assert.deepEqual(errores,[])
 console.log('Centro de extensión visual para agentes externos verificado en Chrome (MCP, SSE, tarjetas y buzón).')
}finally{
 await browser?.close()
 server.close()
}
