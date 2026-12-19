import {randomUUID} from 'node:crypto'
import {once} from 'node:events'
import {mkdirSync} from 'node:fs'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'
import {iniciar} from '../prototypes/estudio/servidor.mjs'
import {abrir} from '../prototypes/motor/base.mjs'
import {Motor} from '../prototypes/motor/motor.mjs'
import {nuevo} from '../prototypes/estudio/modelo.mjs'
import {operacionesAgente} from '../prototypes/estudio/agente.mjs'
import {director,gateway} from '../prototypes/estudio/director.mjs'
import {navegador} from '../prototypes/estudio/laminas.mjs'

const lab='director-'+randomUUID(),salida=resolve('.tools/estudio',lab)
mkdirSync(salida,{recursive:true})
console.log(salida)
const clave='prueba-'+randomUUID(),llamadas=[]
let fallo=false
const clienteDirector=gateway(()=>clave,async(url,op)=>{
 assert.equal(url,'https://ai-gateway.vercel.sh/v1/chat/completions')
 assert.equal(op.headers.Authorization,'Bearer '+clave)
 assert.equal(op.redirect,'error')
 const cuerpo=JSON.parse(op.body)
 assert.equal(cuerpo.model,'deepseek/deepseek-v4.1-flash-1214')
 assert.ok(!op.body.includes(clave))
 llamadas.push(cuerpo.messages)
 if(fallo)throw Error(clave)
 const propuesta={idea:'Una guardiana descubre un mensaje en la costa.',duracion:3,formato:'9:16',presetEstilo:'documental'}
 const content=JSON.stringify({respuesta:'¿Qué edad tiene tu protagonista? <img src=x>',propuesta})
 return Response.json({choices:[{finish_reason:'stop',message:{content}}],usage:{prompt_tokens:980,completion_tokens:135,cost:0.000228}})
})
const server=iniciar(lab,0,null,null,{clienteDirector})
await once(server,'listening')
const base='http://127.0.0.1:'+server.address().port
const api=async(op,d={})=>{
 const r=await fetch(base+'/api/'+op,{method:'POST',headers:{Origin:base,'Content-Type':'application/json'},body:JSON.stringify(d)})
 const texto=await r.text()
 assert.ok(!texto.includes(clave))
 return JSON.parse(texto)
}
let browser,page
try{
 const p=(await api('inicio')).proyectos[0]
 const datos={proyecto:p.proyecto,revision:p.revision,version:0,limite:5,turno:0,pregunta:'Hola'}
 assert.ok((await api('director',datos)).error)
 assert.equal(llamadas.length,0)
 browser=await navegador()
 page=await browser.newPage({viewport:{width:1366,height:850}})
 page.setDefaultTimeout(5000)
 const errores=[]
 page.on('pageerror',e=>errores.push(e.message))
 page.on('request',r=>{if(!r.url().startsWith(base))errores.push('Solicitud externa')})
 await page.goto(base)
 await page.click('nav [data-do=agente]')
 await page.selectOption('#i-agente','modelo')
 await page.fill('#i-idea','Me gustaría hablar del mar.')
 await page.click('.enviar')
 assert.equal(llamadas.length,0)
 await page.check('.permiso-ia input')
 await page.click('.enviar')
 await page.waitForSelector('[data-propuesta]')
 assert.equal(await page.locator('.respuesta-ia img').count(),0)
 assert.equal(llamadas.length,1)
 assert.ok((await api('director',{...datos,confirmar:true})).error)
 assert.equal(llamadas.length,1)
 await page.screenshot({path:resolve(salida,'inicio.png')})
 await page.setViewportSize({width:360,height:780})
 assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
 await page.setViewportSize({width:1366,height:850})
 await page.click('[data-propuesta]')
 assert.equal(await page.inputValue('#i-idea'),'Una guardiana descubre un mensaje en la costa.')
 assert.equal(await page.inputValue('#i-exacta'),'3')
 await page.click('.preparar-ia')
 await page.waitForSelector('.ficha')
 assert.match(await page.innerText('.ficha'),/9:16/)
 await page.fill('.director-ia textarea','¿Es viable?')
 await page.click('.preguntar-ia')
 await page.waitForSelector('.respuesta-ia:nth-of-type(2)')
 assert.equal(JSON.parse(llamadas[1].at(-1).content).contexto.fase,'ficha')
 assert.ok(llamadas[1].length>2)
 await page.screenshot({path:resolve(salida,'ficha.png')})
 await page.click('#interaccion [data-agente=confirmar]')
 await page.waitForSelector('[data-fase=ficha]')
 await page.click('.preguntar-ia')
 await page.waitForSelector('.respuesta-ia:nth-of-type(3)')
 assert.equal(JSON.parse(llamadas[2].at(-1).content).contexto.fase,'estructura')
 await page.reload()
 await page.waitForSelector('.ficha,.director-ia')
 assert.equal(await page.locator('.respuesta-ia').count(),3)
 assert.ok(!await page.isChecked('.permiso-ia input'))
 await page.check('.permiso-ia input')
 fallo=true
 await page.click('.preguntar-ia')
 await page.getByText(/Puede haber consumo/).waitFor()
 assert.ok(!(await page.content()).includes(clave))
 assert.equal(llamadas.length,4)
 const proyecto=await page.evaluate(async()=> (await (await fetch('/api/inicio',{method:'POST',headers:{'Content-Type':'application/json'},body:'{}'})).json()).proyectos.find(p=>p.revision>1))
 const r=await api('agente',{proyecto:proyecto.proyecto})
 assert.equal(r.director.turno,4)
 assert.ok(!JSON.stringify(r.director).includes('nanodolares'))
 const ultimo={...datos,proyecto:proyecto.proyecto,revision:proyecto.revision,confirmar:true,turno:4,version:r.version}
 assert.ok((await api('director',{...ultimo,limite:20})).error)
 fallo=false
 await Promise.all([api('director',ultimo),api('director',ultimo)])
 assert.equal(llamadas.length,5)
 assert.ok((await api('director',{...ultimo,turno:5})).error)
 assert.equal(llamadas.length,5)
 assert.deepEqual(errores,[])
 console.log('Director IA verificado con transporte simulado, sin consumo externo.')
}finally{
 await browser?.close()
 server.close()
 server.closeAllConnections()
}

const db=abrir(lab,'fases.sqlite'),motor=new Motor(lab,Date.now,db)
try{
 const org=motor.crearOrganizacion('Prueba','prueba',100)
 const ses=motor.sesion(org,'prueba')
 ses.panel()
 const p=nuevo({tipo:'agente'}),proyecto=ses.crear('Prueba',p.escenas,p.contexto).proyecto
 const ops=operacionesAgente(ses,()=>ses.panel().config)
 const avanzar=(entrada,version)=>ops['agente-avanzar']({proyecto,entrada,version,revision:ses.abrir(proyecto).revision})
 avanzar({tipo:'iniciar',presetEstilo:'documental',idea:'El mar',agente:'simulado',duracion:1},0)
 avanzar({tipo:'confirmar'},1)
 const guia=director({db,org,ses,cliente:clienteDirector,activo:()=>true})
 for(const [turno,fase] of ['biblia','guion','entrega'].entries()){
  const a=ses.agente(proyecto),revision=ses.abrir(proyecto).revision
  ses.dirigir(proyecto,{version:a.version,datos:{...a.datos,fase},revision})
  const r=await guia.consultar({proyecto,revision,version:a.version+1,turno,confirmar:true,limite:5,pregunta:'¿Qué falta?'})
  assert.equal(JSON.parse(llamadas.at(-1).at(-1).content).contexto.fase,fase)
  assert.equal(r.historial.at(-1).propuesta,null)
  assert.equal(ses.abrir(proyecto).revision,revision)
 }
 console.log('Contexto de biblia, guion y entrega verificado sin modificar el proyecto.')
}finally{motor.cerrar()}
