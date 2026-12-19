import {test,before,after} from 'node:test'
import assert from 'node:assert/strict'
import {randomUUID} from 'node:crypto'
import {execFileSync,spawnSync} from 'node:child_process'
import {mkdirSync,readFileSync,writeFileSync} from 'node:fs'
import {resolve} from 'node:path'
import {once} from 'node:events'
import {ff} from '../prototypes/faro/pintar.mjs'
import {path,inspect} from '../prototypes/faro/escenas.mjs'
import {iniciar} from '../prototypes/estudio/servidor.mjs'
import {montajeVacio,operar,planificarSalida} from '../prototypes/estudio/public/montaje.js'

const dir=resolve('.tools/editor-pruebas')
const archivo=n=>resolve(dir,n)
const fabricar=(nombre,args)=>execFileSync(ff,['-v','error','-y',...args,archivo(nombre)],{windowsHide:true})
const color=c=>['-f','lavfi','-i',`color=c=${c}:s=640x360:r=30`]
before(()=>{
 mkdirSync(dir,{recursive:true})
 fabricar('rojo-20.mp4',[...color('red'),'-f','lavfi','-i','sine=frequency=440:sample_rate=48000','-t','20','-c:v','libx264','-pix_fmt','yuv420p','-c:a','aac','-shortest'])
 fabricar('rojo-14.mp4',[...color('red'),'-t','14','-c:v','libx264','-pix_fmt','yuv420p'])
 fabricar('azul-20.mp4',[...color('blue'),'-t','20','-c:v','libx264','-pix_fmt','yuv420p'])
})

// ── Planificador ─────────────────────────────────────
const recursos=new Map([['a',{tipo:'video',datos:{duracion:600,audio:true}}],['b',{tipo:'video',datos:{duracion:600}}],
 ['a14',{tipo:'video',datos:{duracion:420}}],['foto',{tipo:'imagen',datos:{}}]])
let n=0
const ctx={recursos,id:()=>'x'+(++n)}
function corte(a,{entradaB=60}={}){
 let {montaje:m,clips:[va]}=operar(montajeVacio(),{tipo:'agregar',recurso:a},ctx)
 ;({montaje:m}=operar(m,{tipo:'recortar',clip:va,inicio:0,fin:420},ctx))
 let {montaje:m2,clips:[vb]}=operar(m,{tipo:'agregar',recurso:'b',posicion:420},ctx)
 ;({montaje:m2}=operar(m2,{tipo:'recortar',clip:vb,inicio:420+entradaB,fin:600+entradaB},ctx))
 ;({montaje:m2}=operar(m2,{tipo:'mover',clip:vb,posicion:420},ctx))
 ;({montaje:m2}=operar(m2,{tipo:'transicion',a:va,b:vb,efecto:'disolucion',duracion:30},ctx))
 return {m:m2,va,vb}
}

test('la disolución se centra en el corte, conserva la duración y avisa cuando falta material',()=>{
 const {m}=corte('a')
 const p=planificarSalida(m,recursos)
 assert.deepEqual(p.video.map(x=>[x.tipo,x.posicion,x.largo]),[['clip',0,405],['disolucion',405,30],['clip',435,165]])
 assert.deepEqual([p.video[1].a.desde,p.video[1].a.congelar,p.video[1].b.desde,p.video[1].b.congelar],[405,0,45,0])
 assert.equal(p.video[2].desde,75,'B sigue en su sitio: su cuadro 75 cae en el cuadro 435 del montaje')
 assert.deepEqual(p.avisos,[])
 assert.deepEqual(p.audio.map(x=>[x.pista,x.posicion,x.largo]),[['original',0,420]],'El audio no se mueve por la disolución')

 const sin=planificarSalida(corte('a14',{entradaB:0}).m,recursos)
 assert.equal(sin.duracion,600)
 assert.deepEqual([sin.video[1].a.largo,sin.video[1].a.congelar,sin.video[1].b.desde,sin.video[1].b.congelar],[15,15,0,15])
 assert.match(sin.avisos[0],/00:14: el último cuadro del clip anterior se repite 15 cuadros y el primer cuadro del clip siguiente se repite 15 cuadros\. La duración no cambia/)

 // Intervalo de 00:10 a 00:20: las piezas se recortan sin perder la disolución.
 const tramo=planificarSalida(m,recursos,{inicio:300,fin:600})
 assert.deepEqual(tramo.video.map(x=>[x.tipo,x.posicion,x.largo,x.omitir]),[['clip',0,105,300],['disolucion',105,30,0],['clip',135,165,0]])
 assert.equal(tramo.video[0].desde,300)
 const dentro=planificarSalida(m,recursos,{inicio:410,fin:430})
 assert.deepEqual(dentro.video.map(x=>[x.tipo,x.largo,x.omitir]),[['disolucion',20,5]])
})

test('fundidos, huecos, capas y subtítulos se planifican sin superponerse',()=>{
 let {m,vb}=corte('a')
 ;({montaje:m}=operar(m,{tipo:'transicion',a:vb,efecto:'negro',duracion:30},ctx))
 ;({montaje:m}=operar(m,{tipo:'agregar',recurso:'foto',posicion:700,duracion:60},ctx))
 ;({montaje:m}=operar(m,{tipo:'subtitulo',posicion:590,duracion:30,texto:'Al final'},ctx))
 const p=planificarSalida(m,recursos)
 assert.deepEqual(p.video.map(x=>[x.tipo,x.posicion,x.largo]),
  [['clip',0,405],['disolucion',405,30],['clip',435,165],['negro',600,100],['clip',700,60]])
 assert.deepEqual([p.video[2].sale,p.video[2].completo],[30,165])
 assert.deepEqual(p.subtitulos,[{texto:'Al final',inicio:590,fin:620}])
 // Una pista superior que tapa el corte anula la transición y lo informa.
 const capa={...m,pistas:[...m.pistas,{id:'encima',tipo:'video',nombre:'Encima',clips:[{id:'tapa',recurso:'foto',entrada:0,salida:40,posicion:400}]}]}
 const q=planificarSalida(capa,recursos)
 assert.match(q.avisos[0],/cubierta por otra pista/)
 assert.deepEqual(q.video.slice(0,3).map(x=>[x.tipo,x.posicion,x.largo]),[['clip',0,400],['clip',400,40],['clip',440,160]])
})

// ── Render real ──────────────────────────────────────
let server,url
before(async()=>{
 server=iniciar('salida-'+randomUUID(),0,null,null)
 await once(server,'listening')
 url='http://127.0.0.1:'+server.address().port
})
after(()=>{server.close();server.closeAllConnections()})
async function api(op,d={}){
 const r=await fetch(url+'/api/'+op,{method:'POST',headers:{Origin:url,'Content-Type':'application/json'},body:JSON.stringify(d)})
 const v=await r.json()
 if(!r.ok)throw Error(v.error)
 return v
}
async function importar(proyecto,nombre){
 const r=await fetch(url+'/api/importar?proyecto='+proyecto+'&nombre='+nombre,
  {method:'POST',headers:{Origin:url,'Content-Type':'application/octet-stream'},body:readFileSync(archivo(nombre))})
 const v=await r.json()
 if(!r.ok)throw Error(v.error)
 return v
}
let p
const editar=async operacion=>{
 const r=await api('editar-montaje',{proyecto:p.proyecto,revision:p.revision,operacion})
 p=r.proyecto
 return r.clips
}
async function esperar(trabajo){
 for(let i=0;;i++){
  const t=(await api('estado-montaje',{proyecto:p.proyecto})).find(x=>x.trabajo===trabajo)
  if(t.estado==='listo')return t
  assert.ok(['espera','montaje'].includes(t.estado)&&i<2400,'Render: '+t.estado+' · '+t.fase)
  await new Promise(r=>setTimeout(r,250))
 }
}
const descargar=async ruta=>Buffer.from(await (await fetch(url+ruta)).arrayBuffer())
function guardar(nombre,bytes){
 writeFileSync(archivo(nombre),bytes)
 return archivo(nombre)
}
// Color promedio de un cuadro, en RGB.
function rgb(f,cuadro){
 return [...execFileSync(ff,['-v','error','-i',f,'-vf',`select=eq(n\\,${cuadro}),scale=1:1`,'-frames:v','1','-f','rawvideo','-pix_fmt','rgb24','-'],{windowsHide:true})]
}
// Volumen medio en dB de un tramo del audio.
function nivel(f,desde,segundos){
 const {stderr}=spawnSync(ff,['-hide_banner','-ss',String(desde),'-t',String(segundos),'-i',f,'-vn','-af','volumedetect','-f','null','-'],{windowsHide:true,encoding:'utf8'})
 return +stderr.match(/mean_volume: (-?[\d.]+) dB/)[1]
}

test('exporta el corte del segundo 14 con disolución, audio sincronizado, fundido y SRT, y reutiliza piezas',async()=>{
 p=await api('crear',{tipo:'video',titulo:'Corte del 14'})
 const rojo=await importar(p.proyecto,'rojo-20.mp4'),azul=await importar(p.proyecto,'azul-20.mp4')
 const [va,aa]=await editar({tipo:'agregar',recurso:rojo.recurso})
 await editar({tipo:'recortar',clip:va,inicio:0,fin:420})
 const [vb]=await editar({tipo:'agregar',recurso:azul.recurso,posicion:420})
 await editar({tipo:'recortar',clip:vb,inicio:480,fin:660})
 await editar({tipo:'mover',clip:vb,posicion:420})
 await editar({tipo:'transicion',a:va,b:vb,efecto:'disolucion',duracion:30})
 await editar({tipo:'transicion',a:vb,efecto:'negro',duracion:30})
 await editar({tipo:'subtitulo',posicion:300,duracion:60,texto:'Diez segundos'})
 const plan=await api('plan-montaje',{proyecto:p.proyecto,revision:p.revision})
 assert.deepEqual([plan.duracion,plan.piezas,plan.avisos],[600,3,[]])

 const t=await esperar((await api('exportar-montaje',{proyecto:p.proyecto,revision:p.revision})).trabajo)
 assert.deepEqual([t.resumen.duracion,t.resumen.piezas,t.resumen.avisos],[600,3,[]])
 const f=guardar('corte-14.mp4',await descargar(t.mp4))
 const [v,s]=inspect(f).streams
 assert.deepEqual([v.codec_name,+v.nb_frames,v.width,s.codec_name],['h264',600,1280,'aac'])
 assert.ok(Math.abs(+s.duration-20)<.05,'Audio de 20 s')
 const [antes,durante,despues,final]=[rgb(f,400),rgb(f,420),rgb(f,445),rgb(f,598)]
 assert.ok(antes[0]>200&&antes[2]<60,'Rojo antes de la disolución: '+antes)
 assert.ok(durante[0]>80&&durante[0]<180&&durante[2]>80&&durante[2]<190,'Mezcla en el corte: '+durante)
 assert.ok(despues[0]<60&&despues[2]>200,'Azul después: '+despues)
 assert.ok(final.every(x=>x<40),'Fundido a negro al final: '+final)
 // El sonido del clip rojo termina exactamente en el corte: la disolución no lo mueve.
 assert.ok(nivel(f,1,12.5)>-30,'Tono antes del corte')
 assert.ok(nivel(f,14.2,5.5)<-80,'Silencio después del corte')
 const srt=await (await fetch(url+t.srt)).text()
 assert.equal(srt,'1\n00:00:10,000 --> 00:00:12,000\nDiez segundos\n')

 // Mismo pedido: mismo trabajo. Cambiar solo el volumen reutiliza todas las piezas de imagen.
 assert.equal((await api('exportar-montaje',{proyecto:p.proyecto,revision:p.revision})).trabajo,t.trabajo)
 await editar({tipo:'volumen',clip:aa,valor:.5})
 const t2=await esperar((await api('exportar-montaje',{proyecto:p.proyecto,revision:p.revision})).trabajo)
 assert.notEqual(t2.trabajo,t.trabajo)
 assert.equal(t2.resumen.reutilizadas,3)
 const f2=guardar('corte-14-medio.mp4',await descargar(t2.mp4))
 assert.ok(Math.abs(nivel(f,1,12.5)-nivel(f2,1,12.5)-6)<1,'El volumen 0,5 baja unos 6 dB')

 // Vista previa de 00:10 a 00:20 con los mismos cuadros que la exportación.
 const previa=await esperar((await api('previa-montaje',{proyecto:p.proyecto,revision:p.revision,inicio:300,fin:600})).trabajo)
 const fp=guardar('corte-14-previa.mp4',await descargar(previa.mp4))
 assert.equal(+inspect(fp).streams[0].nb_frames,300)
 assert.deepEqual(rgb(fp,120).map(x=>Math.round(x/8)),rgb(f2,420).map(x=>Math.round(x/8)),'El cuadro 420 coincide en previa y exportación')
 await assert.rejects(api('previa-montaje',{proyecto:p.proyecto,revision:p.revision,inicio:0,fin:1900}),/fuera|intervalo dentro|60 segundos/)
 await assert.rejects(api('previa-montaje',{proyecto:p.proyecto,revision:p.revision,inicio:0,fin:2000*30}),/intervalo dentro/)
 assert.equal((await fetch(url+'/montajes/'+randomUUID()+'.mp4')).status,404)
})

test('sin material extra la disolución congela cuadros y mantiene los 20 segundos',async()=>{
 p=await api('crear',{tipo:'video',titulo:'Sin material'})
 const rojo=await importar(p.proyecto,'rojo-14.mp4'),azul=await importar(p.proyecto,'azul-20.mp4')
 const [va]=await editar({tipo:'agregar',recurso:rojo.recurso})
 const [vb]=await editar({tipo:'agregar',recurso:azul.recurso})
 await editar({tipo:'recortar',clip:vb,inicio:420,fin:600})
 await editar({tipo:'transicion',a:va,b:vb,efecto:'disolucion',duracion:30})
 const plan=await api('plan-montaje',{proyecto:p.proyecto,revision:p.revision})
 assert.equal(plan.avisos.length,1)
 const t=await esperar((await api('exportar-montaje',{proyecto:p.proyecto,revision:p.revision})).trabajo)
 assert.deepEqual(t.resumen.avisos,plan.avisos)
 const f=guardar('sin-material.mp4',await descargar(t.mp4))
 assert.equal(+inspect(f).streams[0].nb_frames,600)
 const mitad=rgb(f,420)
 assert.ok(mitad[0]>80&&mitad[2]>80,'Mezcla en el corte: '+mitad)
 assert.ok(nivel(f,1,18)<-80,'Sin pistas de audio el montaje es silencioso')

 // Cancelar un trabajo nuevo.
 await editar({tipo:'transicion',a:va,b:vb,efecto:'disolucion',duracion:20})
 const c=await api('exportar-montaje',{proyecto:p.proyecto,revision:p.revision})
 assert.equal((await api('cancelar-montaje',{trabajo:c.trabajo})).estado,'cancelado')
 await assert.rejects(api('cancelar-montaje',{trabajo:c.trabajo}),/ya terminó/)
 assert.equal((await fetch(url+'/montajes/'+c.trabajo+'.mp4')).status,404)

 // Miniaturas por recurso, servidas solo dentro de su proyecto.
 const tira=await api('miniaturas-montaje',{proyecto:p.proyecto,revision:p.revision})
 assert.equal(tira.length,10)
 assert.equal(tira[8].recurso,azul.recurso)
 let r
 for(let i=0;i<200;i++){
  r=await fetch(url+tira[8].url)
  if(r.status===200)break
  await new Promise(x=>setTimeout(x,100))
 }
 assert.equal(r.headers.get('content-type'),'image/jpeg')
 const otro=await api('crear',{tipo:'video',titulo:'Ajeno'})
 assert.equal((await fetch(url+tira[8].url.replace(p.proyecto,otro.proyecto))).status,404)
})

test('un proyecto exportado con voz y música se vuelve a exportar desde su montaje',async()=>{
 p=await api('crear',{tipo:'guion',titulo:'Faro breve',guion:'La luz volvió al faro.\n\nEl mar quedó en calma.'})
 const q=await api('cotizar',{proyecto:p.proyecto,revision:p.revision})
 const {id}=await api('confirmar',{proyecto:p.proyecto,revision:p.revision,cotizacion:q.cotizacion,tope:q.maximo})
 for(let i=0;;i++){
  const s=(await api('inicio')).salidas.find(x=>x.trabajo===id)
  if(s.estado==='listo')break
  assert.ok(!['fallido','cancelado'].includes(s.estado)&&i<1200,'Exportación: '+s.fase)
  await new Promise(r=>setTimeout(r,250))
 }
 p=(await api('montaje-desde-render',{proyecto:p.proyecto,revision:p.revision})).proyecto
 const original=JSON.parse(readFileSync(path('web-'+id+'.json')))
 const t=await esperar((await api('exportar-montaje',{proyecto:p.proyecto,revision:p.revision})).trabajo)
 const f=guardar('faro-montaje.mp4',await descargar(t.mp4))
 const [v,s]=inspect(f).streams
 assert.equal(+v.nb_frames,original.frames)
 assert.ok(Math.abs(+s.duration-original.frames/30)<.05)
 assert.ok(nivel(f,0,original.frames/30)>-45,'Voz y música presentes')
 assert.equal((await (await fetch(url+t.srt)).text()).split('-->').length-1,original.timeline.flatMap(x=>x.cues).length)
})
