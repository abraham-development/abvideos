import assert from 'node:assert/strict'
import {randomUUID} from 'node:crypto'
import {execFileSync} from 'node:child_process'
import {createReadStream,existsSync,mkdirSync,statSync} from 'node:fs'
import {resolve} from 'node:path'
import {once} from 'node:events'
import {ff} from '../prototypes/faro/pintar.mjs'
import {inspect} from '../prototypes/faro/escenas.mjs'
import {iniciar} from '../prototypes/estudio/servidor.mjs'

// Medición manual del Editor con un video de una hora (fase 2). No forma parte de las pruebas rápidas.
// Uso: node tests/editor-hora.mjs   Genera el original una vez en .tools/editor-pruebas/hora.mp4.
const dir=resolve('.tools/editor-pruebas'),fuente=resolve(dir,'hora.mp4')
mkdirSync(dir,{recursive:true})
const medir=async(nombre,fn)=>{
 const t=performance.now(),r=await fn()
 console.log(nombre.padEnd(46),((performance.now()-t)/1000).toFixed(2)+' s')
 return r
}
if(!existsSync(fuente))await medir('Generar el original de 60 min',()=>execFileSync(ff,['-v','error','-y',
 '-f','lavfi','-i','testsrc2=size=640x360:rate=30','-f','lavfi','-i','sine=frequency=220:sample_rate=48000',
 '-t','3600','-c:v','libx264','-preset','ultrafast','-crf','32','-g','300','-pix_fmt','yuv420p','-c:a','aac','-b:a','64k',fuente],{windowsHide:true}))
console.log('Original',(statSync(fuente).size/1024**2).toFixed(0)+' MB')

const server=iniciar('hora-'+randomUUID(),0,null,null)
await once(server,'listening')
const url='http://127.0.0.1:'+server.address().port
const api=async(op,d)=>{
 const r=await fetch(url+'/api/'+op,{method:'POST',headers:{Origin:url,'Content-Type':'application/json'},body:JSON.stringify(d)})
 const v=await r.json()
 if(!r.ok)throw Error(v.error)
 return v
}
try{
 let p=await api('crear',{tipo:'video',titulo:'Una hora'})
 const v=await medir('Importar y analizar',async()=>{
  const r=await fetch(url+'/api/importar?proyecto='+p.proyecto+'&nombre=hora.mp4',{method:'POST',duplex:'half',
   headers:{Origin:url,'Content-Type':'application/octet-stream'},body:createReadStream(fuente)})
  return r.json()
 })
 assert.equal(v.datos.duracion,108000)
 const editar=async operacion=>{
  const r=await api('editar-montaje',{proyecto:p.proyecto,revision:p.revision,operacion})
  p=r.proyecto
  return r.clips
 }
 let [video]=await medir('Agregar al montaje',()=>editar({tipo:'agregar',recurso:v.recurso}))
 const tiempos=[]
 for(let minuto=5;minuto<60;minuto+=5){
  const t=performance.now()
  const [derecho]=await editar({tipo:'dividir',clip:video,cuadro:minuto*1800})
  await editar({tipo:'transicion',a:video,b:derecho,efecto:'disolucion',duracion:30})
  tiempos.push(performance.now()-t)
  video=derecho
 }
 console.log('Dividir y añadir disolución (media de 11)'.padEnd(46),(tiempos.reduce((a,b)=>a+b)/tiempos.length/1000).toFixed(3)+' s')
 const plan=await medir('Planificar la hora completa',()=>api('plan-montaje',{proyecto:p.proyecto,revision:p.revision}))
 console.log('Piezas',plan.piezas,'· avisos',plan.avisos.length)
 const tira=await medir('Pedir la tira de miniaturas (cada 10 s)',()=>api('miniaturas-montaje',{proyecto:p.proyecto,revision:p.revision,cada:300}))
 const ultima=tira.at(-1).url
 await medir('Esperar la última miniatura',async()=>{
  while((await fetch(url+ultima)).status!==200)await new Promise(r=>setTimeout(r,500))
 })
 const esperar=async trabajo=>{
  for(;;){
   const t=(await api('estado-montaje',{proyecto:p.proyecto})).find(x=>x.trabajo===trabajo)
   if(t.estado==='listo')return t
   assert.ok(['espera','montaje'].includes(t.estado),t.fase)
   await new Promise(r=>setTimeout(r,1000))
  }
 }
 await medir('Vista previa de 10 s en el minuto 30',async()=>esperar((await api('previa-montaje',
  {proyecto:p.proyecto,revision:p.revision,inicio:30*1800-150,fin:30*1800+150})).trabajo))
 const t=await medir('Exportar la hora completa',async()=>esperar((await api('exportar-montaje',{proyecto:p.proyecto,revision:p.revision})).trabajo))
 console.log('MP4',(t.resumen.bytes/1024**2).toFixed(0)+' MB','·',t.resumen.segundos,'s ·',t.resumen.piezas,'piezas')
 const [audio]=p.contexto.montaje.pistas.find(x=>x.id==='original').clips.slice(-1)
 await editar({tipo:'volumen',clip:audio.id,valor:.8})
 const t2=await medir('Reexportar tras cambiar solo un volumen',async()=>esperar((await api('exportar-montaje',{proyecto:p.proyecto,revision:p.revision})).trabajo))
 console.log('Piezas reutilizadas',t2.resumen.reutilizadas,'de',t2.resumen.piezas)
 assert.equal(+inspect(resolve('.tools/faro/montaje-'+t2.trabajo+'.mp4')).streams[0].nb_frames,108000)
}finally{
 server.close()
 server.closeAllConnections()
}
