import assert from 'node:assert/strict'
import {randomUUID} from 'node:crypto'
import {once} from 'node:events'
import {iniciar} from '../prototypes/estudio/servidor.mjs'
import {navegador} from '../prototypes/estudio/laminas.mjs'
import {inspect,path} from '../prototypes/faro/escenas.mjs'
import {cliente,api} from './abvideos-mcp.mjs'

const server=iniciar('vivo-'+randomUUID(),0)
await once(server,'listening')
const puerto=server.address().port
const url='http://127.0.0.1:'+puerto
let browser,a,b
try{
 a=await cliente(puerto);b=await cliente(puerto)
 browser=await navegador()
 const page=await browser.newPage({viewport:{width:1360,height:760}})
 const errores=[]
 page.on('pageerror',e=>errores.push(e.message))
 page.setDefaultTimeout(9000)
 const click=async s=>page.locator(s).first().click()
 const boton=id=>click('dialog button[data-id="'+id+'"]')
 for(const [primero,segundo,vertical] of [[a,b,false],[b,a,true]]){
  const {proyecto}=await primero('crear_proyecto',{titulo:'Camino al mar',guion:'Amanece en el puerto.',solicitud:randomUUID()})
  const ref={proyecto}
  const escribir=async(c,n,d={})=>{
   const {revision}=await c('abrir_proyecto',ref)
   return c(n,{proyecto,revision,solicitud:randomUUID(),...d})
  }
  const {clip}=(await primero('listar_escenas',ref)).items[0]
  await page.goto(url+'/?proyecto='+proyecto)
  await page.locator('#conexion[data-estado="activo"]').waitFor()
  await escribir(primero,'editar_clip',{clip,narracion:'Primera versión.'})
  await page.waitForFunction(()=>document.querySelector('#story').value==='Primera versión.')
  await escribir(primero,'solicitar_aprobacion')
  await page.locator('#conexion[data-estado="aviso"]').waitFor()
  await click('#conexion')
  await page.fill('#limite-proyecto','100')
  await boton('aprobar')
  await click('#conexion');await boton('pausar')
  await assert.rejects(escribir(primero,'editar_clip',{clip,narracion:'Texto anterior.'}),/pausa/)
  await page.locator('dialog').waitFor({state:'hidden'})
  const guardado=page.waitForResponse(r=>r.url().endsWith('/api/guardar'))
  await page.fill('#story','La marea vuelve.')
  const datos=await (await guardado).json()
  assert.equal(datos.escenas?.[0].frases[0],'La marea vuelve.',datos.error)
  await page.waitForFunction(()=>document.querySelector('#saved').textContent.includes('Guardado'))
  await click('#conexion');await boton('continuar')
  await page.locator('dialog').waitFor({state:'hidden'})
  assert.equal((await segundo('listar_escenas',ref)).items[0].narracion,'La marea vuelve.')
  if(vertical){
   await escribir(segundo,'elegir_plantilla',{plantilla:'general',formato:'9:16',estilo:'anime'})
   await escribir(segundo,'configurar_voz',{narrar:false})
   await escribir(segundo,'editar_clip',{clip,direccion:{duracion:2}})
  }
  for(const op of vertical?['exportar_video']:['generar_imagenes','generar_narracion','generar_clips','exportar_video']){
   const {trabajo}=await escribir(segundo,op)
   let t
   for(let j=0;j<240;j++){
    t=(await primero('consultar_estado',ref)).trabajos.find(x=>x.trabajo===trabajo)
    if(!['espera','montaje'].includes(t.estado))break
    await new Promise(r=>setTimeout(r,500))
   }
   assert.equal(t.estado,op==='exportar_video'?'listo':'preparado',JSON.stringify(t))
  }
  const entrega=(await primero('consultar_entregas',ref)).items[0]
  const info=inspect(path('web-'+entrega.trabajo+'.mp4'))
  assert.equal(info.streams[0].width,vertical?720:1280)
  assert.equal(info.streams[1].codec_name,'aac')
  const srt=await (await fetch(entrega.srt)).text()
  if(vertical)assert.equal(srt,'')
  else assert.match(srt,/La marea vuelve/)
  const p=await primero('consultar_presupuesto',ref)
  assert.ok(p.consumido>0&&p.consumido<100)
  assert.equal(p.reservado,0)
  assert.equal((await api(puerto,'abrir',ref)).revision,entrega.revision)
  await page.waitForFunction(()=>document.querySelector('#conexion').dataset.estado==='activo')
  await page.fill('#story','Borrador local.')
  await escribir(primero,'editar_clip',{clip,narracion:'Cambio remoto.'})
  await page.waitForFunction(()=>document.querySelector('#conexion b').textContent==='Ver cambios')
  assert.equal(await page.inputValue('#story'),'Borrador local.')
  await click('#conexion')
  await click('[data-do="compararBorrador"]')
  await page.locator('dialog .comparacion').first().waitFor()
  assert.match(await page.textContent('dialog'),/Borrador local[\s\S]+Cambio remoto/)
  await click('[data-do="cargarVer"]')
  await page.waitForFunction(()=>document.querySelector('#story').value==='Cambio remoto.')
  await click('#conexion')
  await boton('privado')
  await page.locator('dialog').waitFor({state:'hidden'})
  await assert.rejects(segundo('abrir_proyecto',ref),/no compartido/)
  await page.focus('#conexion')
  await page.keyboard.press('Enter')
  await boton('compartir')
  await page.locator('dialog').waitFor({state:'hidden'})
  assert.equal((await segundo('listar_escenas',ref)).items[0].narracion,'Cambio remoto.')
  await page.setViewportSize({width:375,height:768})
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
  await page.setViewportSize({width:1360,height:760})
  console.log('Cambio de agente, pausa, reanudación, MP4 y SRT',info.format.duration,p.consumido)
 }
 assert.deepEqual(errores,[])
}finally{a?.cerrar();b?.cerrar();await browser?.close();server.close()}
