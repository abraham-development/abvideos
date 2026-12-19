import {randomUUID} from 'node:crypto'
import {once} from 'node:events'
import {execFileSync} from 'node:child_process'
import {existsSync,mkdirSync,readFileSync} from 'node:fs'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'
import {ff} from '../prototypes/faro/pintar.mjs'
import {iniciar} from '../prototypes/estudio/servidor.mjs'
import {navegador} from '../prototypes/estudio/laminas.mjs'
import {fin} from '../prototypes/estudio/public/montaje.js'
import {cliente,api as web} from './abvideos-mcp.mjs'

// Fase 4 del Editor: la misma transición a mano, por instrucción y por MCP sin selección previa,
// desde la misma versión inicial. Además: solicitudes repetidas, pausa, intervención, edición
// simultánea, reconexión, cambios en vivo en el estudio y pendientes de generación.
const fixtures=resolve('.tools/editor-pruebas')
mkdirSync(fixtures,{recursive:true})
const rojo=resolve(fixtures,'rojo-20.mp4')
if(!existsSync(rojo))execFileSync(ff,['-v','error','-y','-f','lavfi','-i','color=c=red:s=640x360:r=30','-f','lavfi','-i','sine=frequency=440:sample_rate=48000',
 '-t','20','-c:v','libx264','-pix_fmt','yuv420p','-c:a','aac','-shortest',rojo],{windowsHide:true})

const lab='editor-agentes-'+randomUUID(),out=resolve('.tools/estudio',lab)
mkdirSync(out,{recursive:true})
console.log(out)
const server=iniciar(lab,0,null,null)
await once(server,'listening')
const puerto=server.address().port,url='http://127.0.0.1:'+puerto
const api=(n,d)=>web(puerto,n,d)
const firma=m=>{
 const clips=m.pistas.flatMap(p=>p.clips)
 return JSON.stringify({pistas:m.pistas.map(p=>p.clips.map(({id,...c})=>c)),
  transiciones:m.transiciones.map(({id,a,b,...t})=>({...t,a:a&&fin(clips.find(c=>c.id===a)),b:b&&clips.find(c=>c.id===b).posicion}))})
}
let browser,page,a,b
try{
 // Versión inicial: un video con un corte en el segundo 14, copiada tres veces.
 let base=await api('crear',{tipo:'video',titulo:'Base'})
 const r1=await fetch(url+'/api/importar?proyecto='+base.proyecto+'&nombre=rojo-20.mp4',
  {method:'POST',headers:{Origin:url,'Content-Type':'application/octet-stream'},body:readFileSync(rojo)})
 const recurso=(await r1.json()).recurso
 let r=await api('editar-montaje',{proyecto:base.proyecto,revision:base.revision,operacion:{tipo:'agregar',recurso}})
 r=await api('editar-montaje',{proyecto:base.proyecto,revision:r.proyecto.revision,operacion:{tipo:'dividir',clip:r.clips[0],cuadro:420}})
 base=r.proyecto
 const copia=async titulo=>{
  const c=await api('duplicar',{proyecto:base.proyecto})
  await api('renombrar',{proyecto:c.proyecto,titulo})
  return c.proyecto
 }
 const manual=await copia('A mano'),escrito=await copia('Por instrucción'),agente=await copia('Por MCP')
 const montaje=async id=>(await api('abrir',{proyecto:id})).contexto.montaje

 browser=await navegador()
 page=await browser.newPage({viewport:{width:1366,height:900}})
 const errores=[]
 page.on('pageerror',e=>{console.error(e.message);errores.push(e.message)})
 page.on('request',x=>{if(!x.url().startsWith(url)&&!x.url().startsWith('blob:'))errores.push('Solicitud externa')})
 page.setDefaultTimeout(15000)
 const abrirEditor=async id=>{
  await page.goto(url+'/?proyecto='+id+'#editor')
  await page.locator('#ed-tira').waitFor()
 }
 const version=async()=>+(await page.textContent('#ed-detalle')).match(/versión (\d+)/)[1]

 // 1. A mano: elegir el clip y «Disolución con el siguiente».
 await abrirEditor(manual)
 await page.locator('[data-do=edPistas]').click()
 const v0=await version()
 await page.locator('#ed-pistas [data-pista="video"] .ed-bloque').first().click()
 await page.locator('[data-do=edDisolver]:visible').click()
 await page.locator('#ed-detalle',{hasText:'versión '+(v0+1)}).waitFor()

 // 2. Por instrucción en el campo del Editor.
 await abrirEditor(escrito)
 const proponer=async()=>{
  await page.fill('#ed-instruccion','Haz que llueva y baja el audio original al 30 %')
  await page.locator('#ed-instruccion').press('Control+Enter')
  await page.locator('#ed-respuesta[data-estado=confirmar] button').waitFor()
 }
 const antes=await version()
 await proponer()
 await page.fill('#ed-instruccion','Quita todo')
 assert.equal(await page.locator('#ed-respuesta button').count(),0)
 await proponer()
 await page.locator('#ed-asa-fin').press('ArrowLeft')
 assert.equal(await page.locator('#ed-respuesta button').count(),0)
 assert.equal(await version(),antes)
 await page.fill('#ed-instruccion','Suaviza el corte del segundo 14 y conserva la voz.')
 await page.locator('#ed-instruccion').press('Control+Enter')
 await page.locator('#ed-respuesta[data-estado=aplicado]').waitFor()
 assert.match(await page.textContent('#ed-respuesta'),/Disolución de 1 s en el corte de 00:14/)
 assert.match(await page.textContent('#ed-respuesta'),/no se cambia/)

 // 3. Por MCP, sin selección, mientras el estudio muestra el proyecto: el cambio aparece en vivo.
 const v=await api('abrir',{proyecto:agente})
 await api('control-produccion',{proyecto:agente,revision:v.revision,accion:'compartir'})
 await abrirEditor(agente)
 a=await cliente(puerto);b=await cliente(puerto)
 const pedido={proyecto:agente,revision:v.revision,solicitud:randomUUID(),instruccion:'Suaviza el corte del segundo 14'}
 const hecho=await a('instruir_montaje',pedido)
 assert.deepEqual([hecho.estado,hecho.aplicado,hecho.revision],['aplicar',true,v.revision+1])
 assert.deepEqual(await b('instruir_montaje',pedido),hecho,'Repetir la solicitud devuelve el mismo resultado')
 assert.equal((await a('consultar_montaje',{proyecto:agente})).revision,v.revision+1,'Sin una versión extra')
 await page.locator('#ed-detalle',{hasText:'versión '+(v.revision+1)}).waitFor()
 await page.locator('[data-do=edPistas]').click()
 await page.locator('.ed-transicion').waitFor()

 const [m1,m2,m3]=await Promise.all([manual,escrito,agente].map(montaje))
 assert.equal(m1.transiciones.length,1)
 assert.equal(firma(m1),firma(m2),'A mano e instrucción coinciden')
 assert.equal(firma(m1),firma(m3),'A mano y MCP coinciden')
 assert.notEqual(firma(m1),firma(await montaje(base.proyecto)))

 // Pendientes de generación: primero se explican, luego se aplica solo lo posible.
 let actual=(await a('consultar_montaje',{proyecto:agente})).revision
 for(const instruccion of ['Elimina los silencios de 1 a 3','Quita el logo de 1 a 3']){
  const protegido=await a('instruir_montaje',{proyecto:agente,revision:actual,solicitud:randomUUID(),instruccion,parcial:true})
  assert.deepEqual([protegido.aplicado,protegido.revision],[false,actual])
 }
 assert.equal(firma(await montaje(agente)),firma(m3))
 const mixto={proyecto:agente,instruccion:'Haz que llueva y baja el audio original al 50 % de 0 a 5 segundos'}
 const aviso=await a('instruir_montaje',{...mixto,revision:actual,solicitud:randomUUID()})
 assert.deepEqual([aviso.estado,aviso.aplicado,aviso.revision],['confirmar',false,actual])
 assert.match(aviso.pendientes[0],/simulados/)
 const parcial=await a('instruir_montaje',{...mixto,revision:actual,solicitud:randomUUID(),parcial:true})
 assert.deepEqual([parcial.aplicado,parcial.revision],[true,actual+1])
 actual=parcial.revision
 const duda=await a('instruir_montaje',{proyecto:agente,revision:actual,solicitud:randomUUID(),instruccion:'Corta aquí'})
 assert.deepEqual([duda.estado,duda.aplicado],['pregunta',false])

 // Pausa e intervención: el agente espera y la persona edita a mano.
 await page.locator('#ed-detalle',{hasText:'versión '+actual}).waitFor()
 await api('control-produccion',{proyecto:agente,revision:actual,accion:'pausar'})
 const vol={proyecto:agente,revision:actual,operacion:{tipo:'volumenTramo',pista:'original',inicio:0,fin:600,valor:.3}}
 await assert.rejects(a('editar_montaje',{...vol,solicitud:randomUUID()}),/pausa/)
 await page.locator('#ed-pistas [data-pista="musica"]').waitFor()
 await page.locator('#ed-pistas [data-pista="original"] .ed-bloque').first().click()
 await page.locator('#ed-volumen').fill('80')
 await page.locator('[data-do=edVolumen]:visible').click()
 await page.locator('#ed-detalle',{hasText:'versión '+(actual+1)}).waitFor()
 await api('control-produccion',{proyecto:agente,revision:actual+1,accion:'continuar'})
 await assert.rejects(a('editar_montaje',{...vol,solicitud:randomUUID()}),/revisión cambió/)
 actual=(await a('consultar_montaje',{proyecto:agente})).revision

 // Edición simultánea de dos agentes sobre la misma versión: solo una gana.
 const dos=await Promise.allSettled([a,b].map((c,i)=>c('editar_montaje',{...vol,revision:actual,solicitud:randomUUID(),
  operacion:{...vol.operacion,valor:i?.4:.5}})))
 assert.deepEqual(dos.map(x=>x.status).sort(),['fulfilled','rejected'])
 assert.match(dos.find(x=>x.status==='rejected').reason.message,/revisión cambió/)

 // Reconexión: un cliente nuevo lee el mismo estado y sigue trabajando.
 a.cerrar()
 a=await cliente(puerto)
 const leido=await a('consultar_montaje',{proyecto:agente})
 assert.equal(leido.revision,actual+1)
 assert.equal(leido.montaje.transiciones.length,1)
 assert.equal(leido.recursos[0].tipo,'video')
 const vista=await a('previsualizar_montaje',{proyecto:agente,revision:leido.revision,solicitud:randomUUID(),inicio:300,fin:600})
 let listo
 for(let i=0;i<600&&!listo;i++){
  listo=(await a('estado_montaje',{proyecto:agente})).trabajos.find(t=>t.trabajo===vista.trabajo&&t.estado==='listo')
  if(!listo)await new Promise(x=>setTimeout(x,250))
 }
 assert.ok(listo?.mp4.startsWith(url+'/montajes/'),'Enlace completo para el agente')
 assert.equal((await fetch(listo.mp4)).status,200)
 await assert.rejects(a('restaurar_montaje',{proyecto:agente,revision:leido.revision,solicitud:randomUUID(),origen:999}),/inexistente/)
 const vuelta=await a('restaurar_montaje',{proyecto:agente,revision:leido.revision,solicitud:randomUUID(),origen:v.revision})
 assert.equal((await montaje(agente)).transiciones.length,0,'Restaurar la versión inicial quita la disolución')
 assert.equal(vuelta.revision,leido.revision+1)
 assert.deepEqual(errores,[])
 console.log('Editor por interfaz, instrucción y MCP: mismos resultados, pausa, conflicto, reconexión y vista previa correctos.')
}catch(e){
 if(page)await page.screenshot({path:resolve(out,'fallo.png'),fullPage:true}).catch(()=>{})
 throw e
}finally{
 a?.cerrar();b?.cerrar()
 await browser?.close()
 server.close()
 server.closeAllConnections()
}
