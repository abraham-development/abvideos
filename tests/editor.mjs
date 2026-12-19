import {test,before,after} from 'node:test'
import assert from 'node:assert/strict'
import {randomUUID,createHash} from 'node:crypto'
import {execFileSync} from 'node:child_process'
import {mkdirSync,writeFileSync,readFileSync,copyFileSync} from 'node:fs'
import {resolve} from 'node:path'
import {once} from 'node:events'
import {ff} from '../prototypes/faro/pintar.mjs'
import {path} from '../prototypes/faro/escenas.mjs'
import {Motor} from '../prototypes/motor/motor.mjs'
import {iniciar} from '../prototypes/estudio/servidor.mjs'
import {analizar} from '../prototypes/estudio/editor.mjs'
import {montajeVacio,operar,normalizarMontaje,largo,fin,clipsEn,duracion} from '../prototypes/estudio/public/montaje.js'

const dir=resolve('.tools/editor-pruebas')
const sha=f=>createHash('sha256').update(readFileSync(f)).digest('hex')
const archivo=n=>resolve(dir,n)
function fabricar(nombre,args){
 execFileSync(ff,['-v','error','-y',...args,archivo(nombre)],{windowsHide:true})
}
before(()=>{
 mkdirSync(dir,{recursive:true})
 const imagen=['-f','lavfi','-i','testsrc2=size=320x180:rate=30']
 fabricar('con-sonido.mp4',[...imagen,'-f','lavfi','-i','sine=frequency=440:sample_rate=48000','-t','3','-c:v','libx264','-pix_fmt','yuv420p','-c:a','aac','-shortest'])
 fabricar('mudo-24.mp4',['-f','lavfi','-i','testsrc2=size=320x180:rate=24','-t','2','-c:v','libx264','-pix_fmt','yuv420p'])
 fabricar('mpeg4.mp4',[...imagen,'-t','1','-c:v','mpeg4'])
 fabricar('cuadro.png',[...imagen,'-frames:v','1'])
 fabricar('cuadro.jpg',[...imagen,'-frames:v','1'])
 fabricar('tono.wav',['-f','lavfi','-i','sine=frequency=330:sample_rate=48000','-t','2','-c:a','pcm_s16le'])
 fabricar('tono.mp3',['-f','lavfi','-i','sine=frequency=330:sample_rate=44100','-t','2','-c:a','libmp3lame'])
 writeFileSync(archivo('subtitulos.srt'),'\uFEFF1\r\n00:00:00,500 --> 00:00:02,000\r\nHola <i>mar</i>\r\n\r\n2\r\n00:00:01,800 --> 00:00:03,000\r\nSegunda línea\r\n')
 writeFileSync(archivo('texto.mp4'),'esto no es un video')
 copyFileSync(archivo('cuadro.png'),archivo('disfrazado.jpg'))
})

// ── Modelo puro ──────────────────────────────────────
const recursos=new Map([
 ['video-a',{tipo:'video',datos:{duracion:600,audio:true}}],
 ['foto',{tipo:'imagen',datos:{}}],
 ['musica',{tipo:'audio',datos:{duracion:900}}],
 ['srt',{tipo:'subtitulos',datos:{subtitulos:[{inicio:30,fin:200,texto:'Uno'},{inicio:430,fin:500,texto:'Dos'}]}}]
])
let n=0
const ctx={recursos,id:()=>'id-'+(++n)}
const clip=(m,id)=>m.pistas.flatMap(p=>p.clips.map(c=>({...c,pista:p.id}))).find(c=>c.id===id)

test('el montaje divide, mueve y recorta sin duplicar cuadros y conserva los vínculos',()=>{
 let {montaje:m,clips:[v,a]}=operar(montajeVacio(),{tipo:'agregar',recurso:'video-a'},ctx)
 assert.deepEqual([clip(m,v).pista,clip(m,a).pista],['video','original'])
 assert.deepEqual(m.vinculos[0].clips,[v,a])
 ;({montaje:m}=operar(m,{tipo:'agregar',recurso:'srt'},ctx))
 const [s1,s2]=m.pistas.find(p=>p.id==='subtitulos').clips.map(c=>c.id)
 ;({montaje:m}=operar(m,{tipo:'vincular',clips:[v,a,s1,s2]},ctx))
 // Corte en el segundo 14: [0, 420) y [420, 600). El cuadro 420 pertenece solo al segundo clip.
 const r=operar(m,{tipo:'dividir',clip:v,cuadro:420},ctx)
 m=r.montaje
 const [v2,a2]=r.clips
 assert.deepEqual([clip(m,v).entrada,clip(m,v).salida,fin(clip(m,v))],[0,420,420])
 assert.deepEqual([clip(m,v2).entrada,clip(m,v2).salida,clip(m,v2).posicion],[420,600,420])
 assert.deepEqual([clip(m,a).salida,clip(m,a2).posicion],[420,420],'El audio vinculado se divide en el mismo cuadro')
 assert.deepEqual(clipsEn(m,419,420).map(x=>x.clip.id).sort(),[v,a].sort(),'Antes del corte solo el primer tramo')
 assert.deepEqual(clipsEn(m,420,421).map(x=>x.clip.id).sort(),[a2,v2].sort())
 assert.deepEqual(m.vinculos.map(x=>x.clips.sort()),[[v,a,s1].sort(),[v2,a2,s2].sort()],'El subtítulo posterior pasa al grupo derecho')
 assert.throws(()=>operar(m,{tipo:'dividir',clip:v,cuadro:420},ctx),/dentro del clip/)

 ;({montaje:m}=operar(m,{tipo:'transicion',a:v,b:v2,efecto:'disolucion',duracion:15},ctx))
 assert.equal(m.transiciones.length,1)
 assert.throws(()=>operar(m,{tipo:'transicion',a:v,b:a2,efecto:'disolucion',duracion:15},ctx),/fuera de su pista|contiguos/)
 // Mover el grupo derecho separa los clips: la transición deja de tener sentido y se retira.
 ;({montaje:m}=operar(m,{tipo:'mover',clip:v2,posicion:480},ctx))
 assert.deepEqual([clip(m,v2).posicion,clip(m,a2).posicion,clip(m,s2).posicion],[480,480,490])
 assert.equal(m.transiciones.length,0)
 assert.throws(()=>operar(m,{tipo:'mover',clip:v2,posicion:300},ctx),/superponen/)

 // Recortar el inicio adelanta la entrada y la posición en la misma cantidad.
 ;({montaje:m}=operar(m,{tipo:'recortar',clip:v2,inicio:510,fin:600},ctx))
 assert.deepEqual([clip(m,v2).entrada,clip(m,v2).salida,clip(m,v2).posicion],[450,540,510])
 assert.deepEqual([clip(m,a2).entrada,clip(m,a2).posicion],[450,510],'El audio sincronizado acompaña el recorte')
 assert.throws(()=>operar(m,{tipo:'recortar',clip:v2,inicio:510,fin:700},ctx),/después del final/)
 assert.throws(()=>operar(m,{tipo:'recortar',clip:v2,inicio:0,fin:600},ctx),/antes del inicio/,'La entrada 450 no alcanza para empezar 510 cuadros antes')
 assert.equal(duracion(m),600)

 ;({montaje:m}=operar(m,{tipo:'agregar',recurso:'musica',posicion:0},ctx))
 const musica=m.pistas.find(p=>p.id==='musica').clips[0].id
 ;({montaje:m}=operar(m,{tipo:'volumen',clip:musica,valor:.4},ctx))
 assert.equal(clip(m,musica).volumen,.4)
 assert.throws(()=>operar(m,{tipo:'volumen',clip:v,valor:.4},ctx),/pistas de audio/)
 ;({montaje:m}=operar(m,{tipo:'agregar',recurso:'foto',pista:'video',posicion:600,duracion:90},ctx))
 assert.equal(duracion(m),900)
 assert.throws(()=>operar(m,{tipo:'agregar',recurso:'foto',pista:'voz'},ctx),/no admite/)
 assert.throws(()=>operar(m,{tipo:'agregar',recurso:'ajeno'},ctx),/otro proyecto/)
 ;({montaje:m}=operar(m,{tipo:'eliminar',clip:v2},ctx))
 assert.ok(!clip(m,v2)&&!clip(m,a2)&&!clip(m,s2),'Eliminar quita el grupo vinculado')
 assert.ok(clip(m,v)&&clip(m,a))
 // La validación sin recursos es estructural. Con recursos, rechaza los que no son del proyecto.
 assert.deepEqual(normalizarMontaje(m),m)
 assert.throws(()=>normalizarMontaje(m,new Map()),/otro proyecto/)
 const roto=structuredClone(m)
 roto.pistas[0].clips.push({...roto.pistas[0].clips[0],id:'otro'})
 assert.throws(()=>normalizarMontaje(roto),/superponen/)
 assert.equal(largo(clip(m,v)),420)
})

test('restaurar trae solo la imagen de 00:10 a 00:20 y conserva la música editada después',()=>{
 let {montaje:m,clips:[v,a]}=operar(montajeVacio(),{tipo:'agregar',recurso:'video-a'},ctx)
 ;({montaje:m}=operar(m,{tipo:'agregar',recurso:'musica',posicion:0},ctx))
 const musica=m.pistas.find(p=>p.id==='musica').clips[0].id
 const r=operar(m,{tipo:'dividir',clip:v,cuadro:420},ctx)
 const antes=r.montaje,[v2,a2]=r.clips
 // Edición de la imagen: el tramo derecho pierde su imagen. Después se baja la música.
 ;({montaje:m}=operar(antes,{tipo:'desvincular',clip:v2},ctx))
 ;({montaje:m}=operar(m,{tipo:'eliminar',clip:v2},ctx))
 ;({montaje:m}=operar(m,{tipo:'volumen',clip:musica,valor:.3},ctx))
 const editado=m
 ;({montaje:m}=operar(m,{tipo:'restaurar',inicio:300,fin:600,pistas:['video']},{...ctx,origen:antes}))
 const video=m.pistas.find(p=>p.id==='video').clips
 assert.deepEqual(video.map(c=>[c.posicion,c.entrada,c.salida]),[[0,0,300],[300,300,420],[420,420,600]],'Imagen continua del 0 al 20')
 assert.equal(clip(m,musica).volumen,.3,'La música editada se conserva')
 assert.deepEqual(m.pistas.find(p=>p.id==='original').clips,editado.pistas.find(p=>p.id==='original').clips,'El audio no cambia')
 assert.ok(!m.vinculos.some(g=>g.clips.includes(v)),'El clip cortado por el tramo pierde su vínculo')
 // Restaurar sin intervalo vuelve al montaje completo de la versión, para deshacer y rehacer.
 assert.deepEqual(operar(m,{tipo:'restaurar'},{...ctx,origen:editado}).montaje,editado)
 assert.deepEqual(operar(m,{tipo:'restaurar'},{...ctx,origen:null}).montaje,montajeVacio())
 // Una transición entera dentro del tramo vuelve con sus clips.
 const conTransicion=operar(antes,{tipo:'transicion',a:v,b:v2,efecto:'disolucion',duracion:30},ctx).montaje
 const sinTransicion=operar(conTransicion,{tipo:'eliminar',clip:v2},ctx).montaje
 const vuelta=operar(sinTransicion,{tipo:'restaurar',inicio:0,fin:600,pistas:['video']},{...ctx,origen:conTransicion}).montaje
 assert.equal(vuelta.transiciones.length,1)
 assert.equal(vuelta.pistas.find(p=>p.id==='video').clips.length,2)
 assert.throws(()=>operar(m,{tipo:'restaurar',inicio:10,fin:5,pistas:['video']},{...ctx,origen:antes}),/Intervalo inválido/)
})

// ── Formatos ─────────────────────────────────────────
test('el análisis admite MP4 H.264 con AAC, PNG, JPEG, WAV, MP3 y SRT y explica los rechazos',async()=>{
 const a=await analizar(archivo('con-sonido.mp4'),'con-sonido.mp4')
 assert.deepEqual([a.tipo,a.datos.duracion,a.datos.audio,a.datos.ancho,a.datos.fpsOrigen],['video',90,true,320,30])
 const b=await analizar(archivo('mudo-24.mp4'),'Mudo.MP4')
 assert.deepEqual([b.datos.duracion,b.datos.audio,b.datos.fpsOrigen],[60,false,24],'2 s a 24 cps son 60 cuadros de 30')
 assert.equal((await analizar(archivo('cuadro.png'),'a.png')).tipo,'imagen')
 assert.equal((await analizar(archivo('cuadro.jpg'),'a.jpeg')).datos.formato,'jpeg')
 assert.deepEqual(Object.values((await analizar(archivo('tono.wav'),'a.wav')).datos).slice(0,3),['wav',60,1])
 assert.equal((await analizar(archivo('tono.mp3'),'a.mp3')).datos.formato,'mp3')
 const s=await analizar(archivo('subtitulos.srt'),'a.srt')
 assert.deepEqual(s.datos.subtitulos,[{inicio:15,fin:54,texto:'Hola mar'},{inicio:54,fin:90,texto:'Segunda línea'}],
  'Se quitan etiquetas y el primero termina donde empieza el segundo')
 await assert.rejects(analizar(archivo('mpeg4.mp4'),'a.mp4'),/H\.264/)
 await assert.rejects(analizar(archivo('texto.mp4'),'a.mp4'),/No se pudo leer/)
 await assert.rejects(analizar(archivo('disfrazado.jpg'),'a.jpg'),/no coincide con su extensión \.jpg/)
 await assert.rejects(analizar(archivo('cuadro.png'),'a.mov'),/Formato no admitido/)
 await assert.rejects(analizar(archivo('tono.wav'),'a.mp3'),/no coincide/)
})

// ── Motor ────────────────────────────────────────────
test('el motor aísla los recursos por proyecto y por rol',t=>{
 const motor=new Motor('editor-'+randomUUID())
 t.after(()=>motor.cerrar())
 const org=motor.crearOrganizacion('Estudio','admin',10),s=motor.sesion(org,'admin')
 s.miembro('lectora','lector')
 const base={escenas:[{id:'c1',descripcion:'Clip',frases:['Hola.']}],contexto:null}
 const a=s.crear('A',base.escenas,null).proyecto,b=s.crear('B',base.escenas,null).proyecto
 const dato={tipo:'video',nombre:'x.mp4',archivo:'recursos/'+'a'.repeat(64)+'.mp4',sha256:'a'.repeat(64),datos:{duracion:90}}
 const r=s.registrarRecurso(a,dato)
 assert.equal(s.registrarRecurso(a,dato).recurso,r.recurso,'El mismo archivo no se registra dos veces')
 assert.throws(()=>motor.sesion(org,'lectora').registrarRecurso(a,dato),/Acceso denegado/)
 assert.throws(()=>s.registrarRecurso(a,{...dato,archivo:'../secreto.mp4'}),/Archivo de recurso inválido/)
 const montaje=m=>({fps:30,pistas:[{id:'video',tipo:'video',nombre:'Video',clips:[{id:'k',recurso:r.recurso,entrada:0,salida:m,posicion:0}]}],transiciones:[],vinculos:[]})
 assert.ok(s.guardar(a,1,base.escenas,{montaje:montaje(90)}))
 assert.throws(()=>s.guardar(b,1,base.escenas,{montaje:montaje(90)}),/otro proyecto/)
 assert.throws(()=>s.guardar(a,2,base.escenas,{montaje:montaje(91)}),/excede la duración/)
 const copia=s.crear('Copia',base.escenas,{montaje:montaje(90)},a)
 assert.equal(s.recursos(copia.proyecto)[0].recurso,r.recurso)
 const otra=motor.crearOrganizacion('Otro','otra',10)
 assert.throws(()=>motor.sesion(otra,'otra').recursos(a),/Acceso denegado/)
 assert.equal(s.exportar().proyectos[0].recursos[0].sha256,'a'.repeat(64))
})

// ── Recorrido por la API ─────────────────────────────
let server,url
before(async()=>{
 server=iniciar('editor-'+randomUUID(),0,null,null,{maximoImportacion:2*1024**2})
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
async function importar(proyecto,nombre,cuerpo=readFileSync(archivo(nombre)),cabeceras={}){
 const r=await fetch(url+'/api/importar?proyecto='+proyecto+'&nombre='+encodeURIComponent(nombre),
  {method:'POST',headers:{Origin:url,'Content-Type':'application/octet-stream',...cabeceras},body:cuerpo})
 if(r.status===403)return {estado:403}
 const v=await r.json()
 if(!r.ok)throw Error(v.error)
 return v
}
const editar=async(p,operacion)=>{
 const r=await api('editar-montaje',{proyecto:p.proyecto,revision:p.revision,operacion})
 return [r.proyecto,r.clips]
}

test('un proyecto sin guion importa un video, se edita, se guarda y se reabre igual',async()=>{
 let p=await api('crear',{tipo:'video',titulo:'Entrevista'})
 assert.equal(p.escenas.length,1)
 const original=sha(archivo('con-sonido.mp4'))
 const v=await importar(p.proyecto,'C:\\Videos\\con-sonido.mp4',readFileSync(archivo('con-sonido.mp4')))
 assert.deepEqual([v.tipo,v.nombre,v.datos.duracion,v.datos.audio,v.sha256,v.archivo],['video','con-sonido.mp4',90,true,original,undefined])
 const foto=await importar(p.proyecto,'cuadro.png')
 const srt=await importar(p.proyecto,'subtitulos.srt')
 assert.equal((await api('recursos',{proyecto:p.proyecto})).length,3)

 let clips
 ;[p,clips]=await editar(p,{tipo:'agregar',recurso:v.recurso})
 const [video,audio]=clips
 ;[p,clips]=await editar(p,{tipo:'dividir',clip:video,cuadro:45})
 const [video2,audio2]=clips
 ;[p]=await editar(p,{tipo:'agregar',recurso:foto.recurso,duracion:30})
 ;[p]=await editar(p,{tipo:'agregar',recurso:srt.recurso})
 ;[p]=await editar(p,{tipo:'mover',clip:video2,posicion:150})
 ;[p]=await editar(p,{tipo:'recortar',clip:video,inicio:0,fin:30})
 ;[p]=await editar(p,{tipo:'volumen',clip:audio2,valor:1.5})
 await assert.rejects(editar(p,{tipo:'mover',clip:video2,posicion:80}),/superponen/)
 await assert.rejects(api('editar-montaje',{proyecto:p.proyecto,revision:p.revision-1,operacion:{tipo:'eliminar',clip:video}}),/cambió en otra ventana/)

 const abierto=await api('abrir',{proyecto:p.proyecto})
 assert.equal(abierto.revision,p.revision)
 const m=abierto.contexto.montaje,c=id=>m.pistas.flatMap(x=>x.clips).find(x=>x.id===id)
 assert.deepEqual([c(video).posicion,c(video).salida,c(video2).posicion,c(video2).entrada,c(audio2).posicion,c(audio2).volumen],[0,30,150,45,150,1.5])
 assert.deepEqual(m.pistas.find(x=>x.id==='video').clips.map(x=>x.posicion),[0,90,150],'La imagen ocupa el hueco al final de la pista')
 assert.deepEqual(m.vinculos.map(x=>x.clips.sort()),[[video,audio].sort(),[video2,audio2].sort()])
 assert.equal(c(audio).salida,30,'El audio vinculado siguió el recorte')
 // Una edición manual posterior conserva el montaje.
 abierto.escenas[0].frases=['Notas de la entrevista.']
 const guardado=await api('guardar',abierto)
 assert.deepEqual(guardado.contexto.montaje,m)
 assert.equal(sha(path('recursos/'+original+'.mp4')),original,'El original sigue intacto')

 // Recursos de otro proyecto: rechazados por la operación y por el guardado directo.
 const otro=await api('crear',{tipo:'video',titulo:'Otro'})
 const ajeno=await importar(otro.proyecto,'tono.wav')
 await assert.rejects(editar(guardado,{tipo:'agregar',recurso:ajeno.recurso}),/otro proyecto/)
 const forjado=structuredClone(guardado)
 forjado.contexto.montaje.pistas.find(x=>x.id==='musica').clips.push({id:'forjado',recurso:ajeno.recurso,entrada:0,salida:60,posicion:0})
 await assert.rejects(api('guardar',forjado),/otro proyecto/)

 const copia=await api('duplicar',{proyecto:guardado.proyecto})
 assert.deepEqual(copia.contexto.montaje,m,'La copia conserva el montaje y sus recursos')
 assert.equal((await api('recursos',{proyecto:copia.proyecto})).length,3)
})

test('la importación rechaza formatos incompatibles, excesos y origen ajeno',async()=>{
 const p=await api('crear',{tipo:'video',titulo:'Rechazos'})
 await assert.rejects(importar(p.proyecto,'mpeg4.mp4'),/H\.264/)
 await assert.rejects(importar(p.proyecto,'disfrazado.jpg'),/no coincide/)
 await assert.rejects(importar(p.proyecto,'video.mov',Buffer.from('x')),/Formato no admitido/)
 await assert.rejects(importar(p.proyecto,'grande.mp4',Buffer.alloc(3*1024**2)),/máximo de 2 MB/)
 await assert.rejects(importar(p.proyecto,'vacio.png',Buffer.alloc(0)),/vacío/)
 await assert.rejects(importar('no-existe','cuadro.png'),/Acceso denegado/)
 assert.equal((await importar(p.proyecto,'cuadro.png',undefined,{Origin:'http://ejemplo.com'})).estado,403)
 assert.equal((await importar(p.proyecto,'cuadro.png',undefined,{'X-Abvideos-Cliente':'mcp'})).estado,403)
 assert.equal((await api('recursos',{proyecto:p.proyecto})).length,0)
})

test('un proyecto anterior exportado se convierte en montaje con imagen, voz, música y subtítulos vinculados',async()=>{
 let p=await api('crear',{tipo:'guion',titulo:'Faro breve',guion:'La luz volvió al faro.\n\nEl mar quedó en calma.'})
 await assert.rejects(api('montaje-desde-render',{proyecto:p.proyecto,revision:p.revision}),/Exporta el video/)
 const q=await api('cotizar',{proyecto:p.proyecto,revision:p.revision})
 const {id}=await api('confirmar',{proyecto:p.proyecto,revision:p.revision,cotizacion:q.cotizacion,tope:q.maximo})
 for(let i=0;;i++){
  const s=(await api('inicio')).salidas.find(x=>x.trabajo===id)
  if(s.estado==='listo')break
  assert.ok(!['fallido','cancelado'].includes(s.estado)&&i<600,'Exportación: '+s.fase)
  await new Promise(r=>setTimeout(r,250))
 }
 const r=await api('montaje-desde-render',{proyecto:p.proyecto,revision:p.revision})
 p=r.proyecto
 const m=p.contexto.montaje,pista=id=>m.pistas.find(x=>x.id===id).clips
 const plan=JSON.parse(readFileSync(path('web-'+id+'.json')))
 assert.deepEqual(pista('video').map(c=>[c.posicion,largo(c)]),plan.timeline.map(s=>[s.position,s.frames]))
 assert.deepEqual(pista('voz').map(c=>c.posicion),plan.timeline.map(s=>s.position))
 assert.equal(pista('subtitulos').length,plan.timeline.flatMap(s=>s.cues).length)
 assert.equal(pista('musica')[0].salida,plan.frames)
 assert.equal(m.vinculos.length,2)
 assert.equal(duracion(m),plan.frames)
 const lista=await api('recursos',{proyecto:p.proyecto})
 assert.deepEqual(lista.map(x=>x.datos.origen),Array(5).fill('render'))
 const primero=pista('video')[0],corte=primero.posicion+Math.floor(largo(primero)/2)
 const [editado]=await editar(p,{tipo:'dividir',clip:primero.id,cuadro:corte})
 assert.equal(editado.contexto.montaje.pistas.find(x=>x.id==='voz').clips.length,3,'La voz de la escena se divide con su imagen')
 await assert.rejects(api('montaje-desde-render',{proyecto:p.proyecto,revision:editado.revision}),/ya tiene un montaje/)
 for(const s of plan.timeline){
  assert.equal(sha(path(s.file)),s.videoHash)
  assert.equal(sha(path(s.audioFile)),s.audioHash)
 }
 const musica=lista.find(x=>x.datos.formato==='f32')
 assert.equal(sha(path('recursos/'+musica.sha256+'.f32')),musica.sha256)
})
