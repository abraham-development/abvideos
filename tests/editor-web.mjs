import {randomUUID} from 'node:crypto'
import {once} from 'node:events'
import {execFileSync} from 'node:child_process'
import {existsSync,mkdirSync,statSync} from 'node:fs'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'
import {ff} from '../prototypes/faro/pintar.mjs'
import {iniciar} from '../prototypes/estudio/servidor.mjs'
import {navegador} from '../prototypes/estudio/laminas.mjs'

// Recorrido de la sección Editor (fase 3): importar, editar, restaurar un tramo, deshacer, vista
// previa, exportación, Versiones y exportaciones, teclado y pantallas angostas.
const fixtures=resolve('.tools/editor-pruebas')
mkdirSync(fixtures,{recursive:true})
const fabricar=(nombre,args)=>{
 if(!existsSync(resolve(fixtures,nombre)))execFileSync(ff,['-v','error','-y',...args,resolve(fixtures,nombre)],{windowsHide:true})
 return resolve(fixtures,nombre)
}
const color=c=>['-f','lavfi','-i',`color=c=${c}:s=640x360:r=30`]
const rojo=fabricar('rojo-20.mp4',[...color('red'),'-f','lavfi','-i','sine=frequency=440:sample_rate=48000','-t','20','-c:v','libx264','-pix_fmt','yuv420p','-c:a','aac','-shortest'])
const azul=fabricar('azul-20.mp4',[...color('blue'),'-t','20','-c:v','libx264','-pix_fmt','yuv420p'])
const tono=fabricar('tono.wav',['-f','lavfi','-i','sine=frequency=330:sample_rate=48000','-t','2','-c:a','pcm_s16le'])

const lab='editor-web-'+randomUUID(),out=resolve('.tools/estudio',lab)
mkdirSync(out,{recursive:true})
console.log(out)
const server=iniciar(lab,0,null,null)
await once(server,'listening')
const url='http://127.0.0.1:'+server.address().port
let browser,page
try{
 browser=await navegador()
 page=await browser.newPage({viewport:{width:1366,height:900},acceptDownloads:true})
 const errores=[]
 page.on('pageerror',e=>{console.error(e.message);errores.push(e.message)})
 page.on('request',r=>{if(!r.url().startsWith(url)&&!r.url().startsWith('blob:'))errores.push('Solicitud externa')})
 page.setDefaultTimeout(15000)
 const accion=(nombre,id)=>page.locator(`[data-do="${nombre}"]${id?`[data-id="${id}"]`:''}:visible`).first().click()
 const aviso=texto=>page.locator('#notice',{hasText:texto}).waitFor()
 const api=(op,cuerpo={})=>page.evaluate(async([op,cuerpo])=>{
  const r=await fetch('/api/'+op,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(cuerpo)})
  return r.json()
 },[op,cuerpo])
 const actual=async()=>{
  const id=await page.evaluate(()=>localStorage.getItem('abvideos.proyecto'))
  return api('abrir',{proyecto:id})
 }
 const pista=(p,id)=>p.contexto.montaje.pistas.find(x=>x.id===id).clips
 const version=async()=>+(await page.textContent('#ed-detalle')).match(/versión (\d+)/)[1]
 const esperarVersion=async n=>page.locator('#ed-detalle',{hasText:'versión '+n}).waitFor()
 const captura=async(nombre,w,h)=>{
  if(w)await page.setViewportSize({width:w,height:h})
  await page.screenshot({path:resolve(out,nombre+'.png'),fullPage:true})
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'Ancho '+nombre)
 }
 const seleccionar=async(inicio,fin)=>{
  await page.fill('#ed-inicio',inicio);await page.locator('#ed-inicio').press('Tab')
  await page.fill('#ed-fin',fin);await page.locator('#ed-fin').press('Tab')
 }
 const bloque=n=>page.locator('#ed-pistas [data-pista="video"] .ed-bloque').nth(n)

 // El antiguo enlace de Historial abre Versiones y exportaciones dentro del Editor.
 await page.goto(url+'/#historial')
 await page.locator('#espacio h1',{hasText:'Versiones y exportaciones'}).waitFor()
 assert.equal(await page.locator('nav [data-do="editor"]').getAttribute('aria-current'),'page')
 assert.equal(await page.locator('nav [data-do="historial"]').count(),0)

 // Proyecto nuevo para editar videos propios.
 await accion('proyectos');await accion('nuevo')
 await page.fill('#titulo','Montaje propio')
 await page.selectOption('#tipo','video')
 assert.ok(await page.locator('#guion').isHidden())
 await page.locator('dialog [data-do="crear"]').click()
 await page.locator('.ed-vacio h2',{hasText:'Arma tu montaje'}).waitFor()
 assert.equal(new URL(page.url()).hash,'#editor')
 await page.setInputFiles('#ed-archivo',[rojo,azul])
 await aviso('2 archivos añadidos al montaje')
 await page.locator('#ed-tira').waitFor()
 let p=await actual()
 assert.deepEqual(pista(p,'video').map(c=>[c.posicion,c.posicion+c.salida-c.entrada]),[[0,600],[600,1200]])
 assert.equal(pista(p,'original').length,1)
 assert.match(await page.textContent('#ed-detalle'),/^00:40:00 · 5 pistas/)
 await page.locator('#ed-miniaturas img').first().waitFor()

 // Texto y selección se conservan al desplegar las pistas.
 await page.fill('#ed-instruccion','Suaviza el corte del segundo 14 y conserva la voz.')
 await seleccionar('00:10:00','20')
 assert.equal(await page.textContent('#ed-rotulo'),'Selección 00:10:00 – 00:20:00 · 10 s')
 await page.click('#pedir-ayuda')
 await page.waitForSelector('#original-ia')
 assert.equal(await page.textContent('#original-ia'),'10.00 s – 20.00 s')
 await page.click('#salir-edicion')
 await accion('edPistas')
 assert.equal(await page.getAttribute('#ed-pistas-btn','aria-expanded'),'true')
 assert.equal(await page.inputValue('#ed-instruccion'),'Suaviza el corte del segundo 14 y conserva la voz.')
 assert.equal(await page.textContent('#ed-rotulo'),'Selección 00:10:00 – 00:20:00 · 10 s')
 await captura('pistas')
 await accion('edPistas')
 assert.ok(await page.locator('#ed-pistas').isHidden())
 assert.equal(await page.inputValue('#ed-instruccion'),'Suaviza el corte del segundo 14 y conserva la voz.')
 await accion('edPistas')

 // Teclado en las asas: flechas de 1 s, Mayús de 1 cuadro, foco visible.
 await page.locator('#ed-asa-fin').focus()
 await page.keyboard.press('ArrowRight')
 await page.keyboard.press('Shift+ArrowLeft')
 assert.equal(await page.getAttribute('#ed-asa-fin','aria-valuetext'),'00:20:29')
 assert.notEqual(await page.locator('#ed-asa-fin').evaluate(e=>getComputedStyle(e).outlineStyle),'none')
 // Arrastre con el puntero del inicio de la selección.
 const asa=await page.locator('#ed-asa-inicio').boundingBox(),tira=await page.locator('#ed-tira').boundingBox()
 await page.mouse.move(asa.x+asa.width/2,asa.y+asa.height/2)
 await page.mouse.down()
 await page.mouse.move(tira.x+tira.width*.05,asa.y+asa.height/2,{steps:5})
 await page.mouse.up()
 assert.ok(+await page.getAttribute('#ed-asa-inicio','aria-valuenow')<120)
 await seleccionar('00:14:00','00:20:00')

 // Editar la imagen: cortar en el segundo 14 y quitar la imagen del tramo derecho.
 await bloque(0).click()
 await accion('edDividir')
 await page.locator('#ed-pistas [data-pista="video"] .ed-bloque').nth(2).waitFor()
 const conCorte=await version()
 await bloque(1).click()
 await accion('edDesvincular')
 await esperarVersion(conCorte+1)
 await accion('edEliminar')
 await esperarVersion(conCorte+2)
 p=await actual()
 assert.deepEqual(pista(p,'video').map(c=>c.posicion),[0,600],'Sin imagen de 14 a 20 s')
 // Después se edita la música.
 await page.setInputFiles('#ed-archivo',tono)
 await aviso('Archivo añadido al montaje')
 await page.locator('#ed-pistas [data-pista="musica"] .ed-bloque').click()
 await page.locator('#ed-volumen').fill('40')
 await accion('edVolumen')
 await esperarVersion(conCorte+4)
 p=await actual()
 assert.equal(pista(p,'musica')[0].volumen,.4)

 // Restaurar solo la imagen de 00:10 a 00:20 desde la versión con el corte.
 await seleccionar('00:10:00','00:20:00')
 await accion('edRestaurarTramo')
 await page.selectOption('#ed-version',String(conCorte))
 assert.deepEqual(await page.locator('[name=ed-pista]:checked').evaluateAll(x=>x.map(i=>i.value)),['video'])
 await accion('edAplicarTramo')
 await aviso('Tramo restaurado')
 const restaurada=await version()
 await page.reload()
 await page.locator('#ed-tira').waitFor()
 p=await actual()
 assert.equal(p.revision,restaurada)
 assert.deepEqual(pista(p,'video').map(c=>[c.posicion,c.posicion+c.salida-c.entrada]),[[0,300],[300,420],[420,600],[600,1200]],'Imagen continua tras recargar')
 assert.equal(pista(p,'musica')[0].volumen,.4,'La mezcla editada se conserva')
 assert.equal(pista(p,'original').length,2,'El audio no cambia')
 assert.equal(await page.inputValue('#ed-instruccion'),'','Al recargar empieza sin texto')

 // Deshacer y rehacer con los botones y con el teclado.
 await accion('edPistas')
 await page.locator('#ed-pistas [data-pista="musica"] .ed-bloque').click()
 await page.locator('#ed-volumen').fill('100')
 await accion('edVolumen')
 await esperarVersion(restaurada+1)
 assert.ok(!(await page.locator('[data-do=edDeshacer]').isDisabled()))
 await page.locator('#espacio h1').focus()
 await page.keyboard.press('Control+z')
 await esperarVersion(restaurada+2)
 assert.equal(pista(await actual(),'musica')[0].volumen,.4)
 await accion('edRehacer')
 await esperarVersion(restaurada+3)
 assert.equal(pista(await actual(),'musica')[0].volumen,undefined)

 // Vista previa de la selección y exportación del montaje.
 await accion('edPrevia')
 await page.locator('#ed-video[src*="/montajes/"]').waitFor({timeout:120000})
 assert.ok(await page.locator('#ed-video').isVisible())
 await accion('edExportar')
 await page.locator('#notice',{hasText:'Montaje exportado'}).waitFor({timeout:180000})
 await captura('editor')

 // Versiones y exportaciones: consultar una versión anterior y descargar el montaje.
 await accion('historial')
 await page.locator('#lista-montajes a[download$=".mp4"]').waitFor()
 const descarga=page.waitForEvent('download')
 await page.locator('#lista-montajes a[download$=".mp4"]').click()
 const archivo=await (await descarga).path()
 assert.ok(statSync(archivo).size>10000)
 await page.locator('[data-version="2"]').click()
 await page.locator('#detalle-version h3',{hasText:'Versión 2'}).waitFor()
 assert.ok(await page.locator('[data-do=edRestaurarVersion][data-id="2"]').isVisible())
 await accion('editor')
 await page.locator('#ed-tira').waitFor()

 // De una instrucción a la comparación sin aplicar hasta que se confirme.
 const antesEfecto=await version()
 await page.fill('#ed-instruccion','Haz que llueva de 1 a 3 segundos')
 await accion('edInstruir')
 await page.locator('#ed-modo').waitFor()
 assert.equal(await page.inputValue('#ed-modo'),'lluvia')
 assert.match(await page.textContent('#ed-estimacion'),/2 créditos simulados/)
 await accion('edAnalizar')
 await page.locator('[data-do=edAceptarResultado]').waitFor()
 assert.equal(await page.locator('.ed-comparar video').count(),2)
 const saldoActual=(await api('inicio',{})).saldo
 assert.equal((await page.textContent('#balance')).trim(),saldoActual.disponible+' créditos')
 await page.waitForFunction(()=>[...document.querySelectorAll('.ed-comparar video')].every(v=>v.readyState>=2&&Math.abs(v.duration-2)<.12))
 await page.locator('#ed-comparar').click()
 await page.waitForFunction(()=>[...document.querySelectorAll('.ed-comparar video')].every(v=>v.currentTime>0&&!v.paused))
 await page.locator('#ed-comparar').click()
 assert.equal(await version(),antesEfecto)
 await captura('editor-variantes',1366,900)
 await captura('variantes-320',320,780)
 await accion('edAceptarResultado')
 await esperarVersion(antesEfecto+1)
 await accion('edDeshacer')
 await esperarVersion(antesEfecto+2)

 // Pantallas angostas.
 await accion('edPistas')
 await captura('editor-390',390,844)
 await captura('editor-320',320,700)
 await page.setViewportSize({width:1366,height:900})
 assert.deepEqual(errores,[])
 console.log('Editor verificado: importación, restauración por tramo, deshacer, vista previa, exportación y versiones.')
}catch(e){
 if(page){await page.screenshot({path:resolve(out,'fallo.png'),fullPage:true});console.error(await page.locator('#notice').textContent().catch(()=>''))}
 throw e
}finally{
 await browser?.close()
 server.close()
 server.closeAllConnections()
}
