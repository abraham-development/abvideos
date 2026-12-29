import {execFile,fork} from 'node:child_process'
import {promisify} from 'node:util'
import {createHash,randomUUID} from 'node:crypto'
import {existsSync,mkdirSync,readFileSync,renameSync,rmSync,copyFileSync,statSync} from 'node:fs'
import {open} from 'node:fs/promises'
import {fileURLToPath} from 'node:url'
import {exigir,transaccion} from '../motor/base.mjs'
import {probe} from '../faro/pintar.mjs'
import {path,hash,json,read,put} from '../faro/escenas.mjs'
import {fps,limitesMontaje,montajeVacio,operar,normalizarMontaje,planificarSalida,miniaturasEn,duracion,aplicarPasos} from './public/montaje.js'
import {interpretar} from './public/instrucciones.js'
import {versionRender,prepararMiniaturas} from './render-montaje.mjs'
import {preparar} from './modelo.mjs'
import {ensayosEditor} from './ensayos-editor.mjs'

// Recursos y montaje del Editor (ADR 018). Los archivos importados se guardan una sola vez por
// su huella en .tools/faro/recursos y no se vuelven a escribir. El montaje solo los referencia.
const ejecutar=promisify(execFile)
export const formatos={'.mp4':'mp4','.png':'png','.jpg':'jpeg','.jpeg':'jpeg','.wav':'wav','.mp3':'mp3','.srt':'srt'}
export const admitidos='MP4 (H.264 y AAC), PNG, JPEG, WAV, MP3 o SRT'
export const maximoImportacion=2*1024**3
mkdirSync(path('recursos'),{recursive:true})

const extension=nombre=>{
 const m=typeof nombre==='string'&&nombre.toLowerCase().match(/\.[a-z0-9]{2,4}$/)
 exigir(m&&Object.hasOwn(formatos,m[0]),'Formato no admitido. Usa '+admitidos+'.')
 return m[0]
}
const aCuadros=s=>Math.round(Number(s)*fps)

function leerSrt(bytes){
 let t
 try{t=new TextDecoder('utf-8',{fatal:true}).decode(bytes)}catch{throw Error('El SRT debe estar en UTF-8.')}
 t=t.replace(/^\uFEFF/,'').replace(/\r\n?/g,'\n')
 const hora=v=>{
  const m=v.match(/^(\d{1,2}):(\d{2}):(\d{2})[,.](\d{3})$/)
  exigir(m&&+m[2]<60&&+m[3]<60,'El SRT tiene un tiempo inválido.')
  return Math.round(((+m[1]*60+ +m[2])*60+ +m[3]+ +m[4]/1000)*fps)
 }
 const subtitulos=[]
 for(const bloque of t.split(/\n[ \t]*\n/).map(b=>b.trim()).filter(Boolean)){
  const lineas=bloque.split('\n')
  if(/^\d+$/.test(lineas[0]))lineas.shift()
  const m=lineas.shift()?.match(/^(\S+)\s*-->\s*(\S+)/)
  exigir(m,'El archivo no es un SRT válido.')
  const inicio=hora(m[1]),final=Math.max(hora(m[2]),inicio+1)
  const texto=lineas.join(' ').replace(/<[^>]*>/g,'').replace(/\s+/g,' ').trim()
  if(!texto)continue
  exigir(texto.length<=limitesMontaje.texto,`Un subtítulo supera los ${limitesMontaje.texto} caracteres.`)
  subtitulos.push({inicio,fin:final,texto})
 }
 exigir(subtitulos.length,'El SRT no tiene subtítulos.')
 exigir(subtitulos.length<=3000,'El SRT supera los 3000 subtítulos.')
 subtitulos.sort((a,b)=>a.inicio-b.inicio)
 // La pista no admite superposiciones: un subtítulo termina donde empieza el siguiente.
 for(let i=1;i<subtitulos.length;i++){
  const a=subtitulos[i-1],b=subtitulos[i]
  exigir(b.inicio>a.inicio,'El SRT tiene subtítulos que empiezan a la vez.')
  a.fin=Math.min(a.fin,b.inicio)
 }
 return {formato:'srt',duracion:subtitulos.at(-1).fin,subtitulos}
}

// Devuelve tipo y datos, o explica por qué el archivo no es compatible.
export async function analizar(archivo,nombre){
 const ext=extension(nombre),formato=formatos[ext]
 if(formato==='srt')return {ext,tipo:'subtitulos',datos:leerSrt(readFileSync(archivo))}
 let info
 try{
  const opciones=['-protocol_whitelist','file','-format_whitelist','mov,png_pipe,jpeg_pipe,wav,mp3,image2']
  if(formato==='mp4')opciones.push('-enable_drefs','0','-use_absolute_path','0')
  const {stdout}=await ejecutar(probe,['-v','error',...opciones,'-show_streams','-show_format','-of','json',archivo],{windowsHide:true,timeout:60000,maxBuffer:8*1024*1024})
  info=JSON.parse(stdout)
 }catch{throw Error(`No se pudo leer el archivo ${ext}. Puede estar dañado o no ser ${formato.toUpperCase()}.`)}
 const nombres=String(info.format?.format_name??'').split(',')
 const flujos=(info.streams??[]).filter(s=>!s.disposition?.attached_pic)
 const video=flujos.filter(s=>s.codec_type==='video'),audio=flujos.filter(s=>s.codec_type==='audio')
 const distinto=`El archivo no coincide con su extensión ${ext}.`
 const duracion=aCuadros(info.format?.duration??video[0]?.duration??audio[0]?.duration??0)
 if(formato==='mp4'){
  exigir(nombres.includes('mp4')&&video.length,distinto)
  exigir(video[0].codec_name==='h264','El video debe estar en H.264.')
  exigir(audio.every(s=>s.codec_name==='aac'),'El audio del MP4 debe estar en AAC.')
  exigir(duracion>0,'El video no tiene duración.')
  exigir(duracion<=limitesMontaje.duracion,'El video supera las 4 horas.')
  const [n,d]=String(video[0].r_frame_rate??'0/1').split('/').map(Number)
  return {ext,tipo:'video',datos:{formato,duracion,ancho:video[0].width,alto:video[0].height,
   fpsOrigen:d?Math.round(n/d*1000)/1000:null,audio:audio.length>0}}
 }
 if(formato==='png'||formato==='jpeg'){
  // Con extensión, ffprobe usa el lector de imágenes; sin ella, el de flujo. El códec decide.
  exigir(nombres.some(x=>x==='image2'||x===formato+'_pipe')&&video[0]?.codec_name===(formato==='png'?'png':'mjpeg'),distinto)
  exigir(video[0].width<=8192&&video[0].height<=8192,'La imagen supera 8192 píxeles por lado.')
  return {ext,tipo:'imagen',datos:{formato,ancho:video[0].width,alto:video[0].height}}
 }
 exigir(nombres.includes(formato)&&audio.length&&!video.length,distinto)
 exigir(formato==='mp3'?audio[0].codec_name==='mp3':audio[0].codec_name.startsWith('pcm_'),distinto)
 exigir(duracion>0&&duracion<=limitesMontaje.duracion,'La duración del audio no es válida.')
 return {ext,tipo:'audio',datos:{formato,duracion,canales:audio[0].channels,muestreo:+audio[0].sample_rate}}
}

// Copia el flujo a un archivo temporal, lo analiza y lo guarda por su huella.
export async function recibir(entrada,nombre,maximo=maximoImportacion,{limites,org,publicar}={}){
 const extSolicitada=extension(nombre)
 if(limites&&extSolicitada==='.srt')maximo=Math.min(maximo,2*1024**2)
 const reserva=limites?.subida(org,entrada.headers?.['content-length'],maximo)
 const temporal=path('recursos/'+randomUUID()+'.part'),h=createHash('sha256')
 let salida,bytes=0
 try{
  salida=await open(temporal,'wx')
  const flujo=entrada.iterator?.({destroyOnReturn:false})??entrada
  for await(const parte of flujo){
   bytes+=parte.length
   reserva?.antes(bytes)
   if(bytes>maximo)throw Error(`El archivo supera el máximo de ${Math.floor(maximo/1024**2)} MB.`)
   await salida.writeFile(parte)
   h.update(parte)
   reserva?.escrita(parte.length)
  }
  await salida.close()
  salida=null
  exigir(entrada.complete!==false,'La subida no llegó completa.')
  exigir(bytes>0,'El archivo está vacío.')
  const info=await analizar(temporal,nombre)
  if(limites&&info.tipo==='video'){
   const {ancho,alto}=info.datos
   exigir(Number.isSafeInteger(ancho)&&Number.isSafeInteger(alto)&&ancho>0&&alto>0&&
    ancho<=7680&&alto<=7680&&ancho*alto<=7680*4320,
    'El video excede la resolución máxima del servidor.')
  }
  const sha256=h.digest('hex'),archivo='recursos/'+sha256+info.ext
  reserva?.terminar(archivo,bytes)
  const datos={...info,archivo,sha256,bytes}
  const mover=()=>{if(!existsSync(path(archivo)))renameSync(temporal,path(archivo))}
  return publicar?publicar(datos,mover):(mover(),datos)
 }finally{
  reserva?.cerrar()
  if(salida)await salida.close()
  rmSync(temporal,{force:true})
 }
}

const trabajador=fileURLToPath(new URL('./render-montaje.mjs',import.meta.url))
const tamanos={'2.39:1':[1720,720],'16:9':[1280,720],'9:16':[720,1280],'1:1':[720,720]}
const miniaturas=(r,signal)=>{
 if(['video','imagen'].includes(r.tipo))
  return prepararMiniaturas(r,signal).catch(e=>{
   if(e.name!=='AbortError')console.error('No se pudieron preparar las miniaturas de un recurso.')
  })
}

export function colaMiniaturas(limites){
 const espera=new Map()
 let activa=null,cerrada=false,abortador
 function procesar(){
  if(activa||cerrada||!espera.size||!limites.puedeProcesar())return
  const [huella,recurso]=espera.entries().next().value
  espera.delete(huella)
  activa=huella
  abortador=new AbortController()
  miniaturas(recurso,abortador.signal).finally(()=>{activa=null;procesar()})
 }
 function solicitar(r){
  if(cerrada||!['video','imagen'].includes(r.tipo)||!limites.puedeProcesar()||
   activa===r.sha256||espera.has(r.sha256)||espera.size>=32)return
  espera.set(r.sha256,r)
  procesar()
 }
 return {solicitar,procesar,cerrar(){cerrada=true;espera.clear();abortador?.abort()}}
}

export function operacionesEditor({db,org,ses,salidas,limites,servidor,entrega,generarMiniaturas=miniaturas}){
 const mapa=proyecto=>new Map(ses.recursos(proyecto).map(r=>[r.recurso,r]))
 db.exec(`CREATE TABLE IF NOT EXISTS montajes_render(
   org TEXT NOT NULL, trabajo TEXT NOT NULL, proyecto TEXT NOT NULL, revision INTEGER NOT NULL,
   tipo TEXT NOT NULL CHECK(tipo IN ('exportacion','previa')), clave TEXT NOT NULL,
   inicio INTEGER NOT NULL, fin INTEGER NOT NULL, estado TEXT NOT NULL, fase TEXT NOT NULL,
   avance INTEGER NOT NULL, creado INTEGER NOT NULL,
   PRIMARY KEY(org,trabajo), FOREIGN KEY(org,proyecto) REFERENCES proyectos) STRICT`)
 // Un corte del servidor deja el trabajo en curso a medias: se vuelve a componer desde la cola.
 db.prepare("UPDATE montajes_render SET estado='espera',fase='Reanudando',avance=0 WHERE org=? AND estado='montaje'").run(org)
 const hijos={exportacion:null,previa:null}
 const actualizar=db.prepare('UPDATE montajes_render SET estado=?,fase=?,avance=? WHERE org=? AND trabajo=?')
 const leerFila=trabajo=>db.prepare('SELECT * FROM montajes_render WHERE org=? AND trabajo=?').get(org,trabajo)
 function fila(trabajo){
  const r=leerFila(trabajo)
  exigir(r,'Trabajo de montaje inexistente.')
  const base='montaje-'+r.trabajo,{org:_,clave:__,...x}=r
  if(r.estado!=='listo')return x
  if(!existsSync(path(base+'.mp4')))return {...x,estado:'fallido',fase:'Falta el archivo del montaje. Vuelve a exportar.'}
  const mp4='/montajes/'+r.trabajo+'.mp4'
  return {...x,mp4,...(entrega?{enlace:entrega(mp4)}:{}),srt:'/montajes/'+r.trabajo+'.srt',resumen:json(base+'.json')}
 }
 function pedido(p,inicio,final){
  const lista=mapa(p.proyecto),plan=planificarSalida(p.contexto.montaje,lista,{inicio,fin:final})
  const usados=new Set([...plan.video.flatMap(x=>x.recurso?[x.recurso]:x.a?[x.a.recurso,x.b.recurso]:[]),...plan.audio.map(x=>x.recurso)])
  const recursos=Object.fromEntries([...usados].map(id=>{
   const {tipo,archivo,sha256,datos}=lista.get(id)
   return [id,{tipo,archivo,sha256,datos}]
  }))
  const [ancho,alto]=tamanos[p.contexto.ficha?.formato]??tamanos['16:9']
  return {plan,recursos,ancho,alto,quemar:!!p.contexto.subtitulos,titulo:p.titulo}
 }
 function intervalo(p,d,tipo){
  const m=p.contexto.montaje,total=m?duracion(m):0
  exigir(total>0,'El montaje está vacío. Agrega clips antes de exportar.')
  if(tipo==='exportacion')return [0,total]
  const {inicio,fin:final}=d
  exigir(Number.isSafeInteger(inicio)&&Number.isSafeInteger(final)&&inicio>=0&&final>inicio&&final<=total,'Elige un intervalo dentro del montaje.')
  exigir(final-inicio<=60*fps,'La vista previa admite hasta 60 segundos.')
  return [inicio,final]
 }
 function encolar(d,tipo){
  const p=vigente(d),[inicio,final]=intervalo(p,d,tipo)
  const x=pedido(p,inicio,final),clave=hash(JSON.stringify([versionRender,tipo,x]))
  // El mismo pedido ya en curso o terminado se reutiliza en lugar de componerse otra vez.
  const previo=db.prepare(`SELECT trabajo FROM montajes_render WHERE org=? AND proyecto=? AND clave=?
   AND estado IN ('espera','montaje','listo') ORDER BY rowid DESC LIMIT 1`).get(org,p.proyecto,clave)
  if(previo&&fila(previo.trabajo).estado!=='fallido')return fila(previo.trabajo)
  limites?.trabajo(org)
  const trabajo=randomUUID()
  put('montaje-'+trabajo+'.pedido.json',JSON.stringify(x))
  db.prepare("INSERT INTO montajes_render VALUES(?,?,?,?,?,?,?,?,'espera','En cola',0,?)")
   .run(org,trabajo,p.proyecto,p.revision,tipo,clave,inicio,final,Date.now())
  return fila(trabajo)
 }
 let cerrado=false
 function procesar(tipo){
   if(cerrado||hijos[tipo])return
   const r=db.prepare("SELECT trabajo FROM montajes_render WHERE org=? AND tipo=? AND estado='espera' ORDER BY rowid LIMIT 1").get(org,tipo)
   if(!r)return
   const {trabajo}=r,clave='montaje-'+trabajo
   actualizar.run('montaje','Preparando',0,org,trabajo)
   const hijo=fork(trabajador,[clave],{windowsHide:true,stdio:['ignore','ignore',servidor?'ignore':'inherit','ipc']})
   hijos[tipo]={hijo,trabajo}
   hijo.on('message',({fase,avance})=>{if(!cerrado&&leerFila(trabajo).estado==='montaje')actualizar.run('montaje',fase,avance,org,trabajo)})
   hijo.on('error',()=>console.error('No se pudo iniciar el render del montaje.'))
   hijo.once('close',codigo=>{
    hijos[tipo]=null
    if(cerrado||leerFila(trabajo).estado!=='montaje')return
    if(codigo===0&&existsSync(path(clave+'.mp4')))actualizar.run('listo','Listo',100,org,trabajo)
    else actualizar.run('fallido','No se pudo componer el montaje. Revisa los archivos y vuelve a intentarlo.',0,org,trabajo)
   })
   return hijo
 }
 function cancelar(d){
  const r=leerFila(d.trabajo)
  exigir(r&&['espera','montaje'].includes(r.estado),'El trabajo ya terminó.')
  ses.abrir(r.proyecto)
  actualizar.run('cancelado','Cancelado',0,org,r.trabajo)
  for(const h of Object.values(hijos))if(h?.trabajo===r.trabajo){h.hijo.send?.({cancelar:true});h.hijo.kill()}
  return fila(r.trabajo)
 }
 function vigente(d){
  const p=ses.abrir(d.proyecto)
  exigir(p.revision===d.revision,'Tu proyecto cambió en otra ventana. Vuelve a abrirlo.')
  return p
 }
 function guardarMontaje(p,montaje){
  const listo=preparar({escenas:p.escenas,contexto:{...p.contexto,montaje}})
  return ses.guardar(p.proyecto,p.revision,listo.escenas,listo.contexto)
 }
 const publico=({archivo,...r})=>r
 function desdeRender(d){
  const p=vigente(d)
  exigir(!p.contexto.montaje||d.reemplazar===true,'El proyecto ya tiene un montaje. Confirma si quieres reemplazarlo.')
  const r=salidas().find(x=>x.proyecto===p.proyecto&&x.estado==='listo'&&(!d.trabajo||x.trabajo===d.trabajo))
  exigir(r,'Exporta el video una vez para editar sus escenas.')
  const plan=json('web-'+r.trabajo+'.json'),version=ses.abrir(p.proyecto,r.revision)
  const m=montajeVacio(),pista=id=>m.pistas.find(x=>x.id===id)
  const registrar=(archivo,sha256,tipo,datos,nombre)=>{
   exigir(existsSync(path(archivo))&&hash(read(archivo))===sha256,'Faltan los archivos de esa exportación. Vuelve a exportar.')
   limites?.guardarRecurso(org,archivo,statSync(path(archivo)).size)
   return ses.registrarRecurso(p.proyecto,{tipo,nombre,archivo,sha256,datos:{...datos,origen:'render'}}).recurso
  }
  for(const [i,s] of plan.timeline.entries()){
   const n=i+1,clips=[]
   const v=registrar(s.file,s.videoHash,'video',{formato:'mp4',duracion:s.frames,audio:false},'Escena '+n+' · imagen')
   const a=registrar(s.audioFile,s.audioHash,'audio',{formato:'pcm',duracion:s.frames,canales:1,muestreo:48000},'Escena '+n+' · voz')
   clips.push({pista:'video',clip:{id:randomUUID(),recurso:v,entrada:0,salida:s.frames,posicion:s.position}})
   clips.push({pista:'voz',clip:{id:randomUUID(),recurso:a,entrada:0,salida:s.frames,posicion:s.position}})
   for(const c of s.cues)clips.push({pista:'subtitulos',clip:{id:randomUUID(),texto:c.text,posicion:s.position+c.start,duracion:Math.max(1,c.end-c.start)}})
   for(const x of clips)pista(x.pista).clips.push(x.clip)
   m.vinculos.push({id:randomUUID(),clips:clips.map(x=>x.clip.id)})
  }
  const musica='web-'+r.trabajo+'.f32'
  if(version.contexto.musica&&existsSync(path(musica))){
   const sha256=hash(read(musica)),archivo='recursos/'+sha256+'.f32'
   limites?.guardarRecurso(org,archivo,statSync(path(musica)).size)
   if(!existsSync(path(archivo)))copyFileSync(path(musica),path(archivo))
   const id=registrar(archivo,sha256,'audio',{formato:'f32',duracion:plan.frames,canales:2,muestreo:48000},'Música')
   pista('musica').clips.push({id:randomUUID(),recurso:id,entrada:0,salida:plan.frames,posicion:0,volumen:.67})
  }
  const lista=mapa(p.proyecto)
  const guardado=guardarMontaje(p,normalizarMontaje(m,lista))
  for(const x of lista.values())generarMiniaturas(x)
  return {proyecto:guardado,trabajo:r.trabajo}
 }
 const ensayos=ensayosEditor({db,org,ses,vigente,intervalo,pedido,guardarMontaje,mapa,miniaturas:generarMiniaturas,limites,servidor})
 return {
  ensayos,
  procesar,
  cerrar(){cerrado=true;ensayos.cerrar();for(const h of Object.values(hijos))h?.hijo.kill()},
  // Rutas locales que el servidor entrega solo si el trabajo o el recurso pertenecen a la organización.
  archivoMontaje(trabajo,ext){
   const r=leerFila(trabajo)
   return r?.estado==='listo'&&existsSync(path('montaje-'+trabajo+'.'+ext))?path('montaje-'+trabajo+'.'+ext):null
  },
  miniatura(proyecto,recurso,n){
   const r=ses.recursos(proyecto).find(x=>x.recurso===recurso)
   const f=r&&'cache/mini-'+r.sha256+'/'+String(n).padStart(5,'0')+'.jpg'
   if(f&&existsSync(path(f)))return path(f)
   if(servidor&&r&&n<7200&&!existsSync(path('cache/mini-'+r.sha256+'/listo.json')))generarMiniaturas(r)
   return null
  },
  // Operaciones de la API: POST /api/<nombre>.
  ops:{
  'analizar-tramo':d=>ensayos.iniciar(d),
  'resultados-tramo':d=>ensayos.listar(d),
  'resolver-tramo':d=>ensayos.decidir(d),
  recursos:d=>ses.recursos(d.proyecto).map(publico),
  'montaje-desde-render':desdeRender,
  'editar-montaje':d=>{
   const p=vigente(d)
   let origen=null
   if(d.operacion?.tipo==='restaurar'){
    exigir(Number.isSafeInteger(d.operacion.revision)&&d.operacion.revision>0&&d.operacion.revision<=p.revision,'Versión inexistente.')
    origen=ses.abrir(p.proyecto,d.operacion.revision).contexto?.montaje??null
   }
   const {montaje,clips}=operar(p.contexto.montaje,d.operacion,{recursos:mapa(p.proyecto),origen})
   return {proyecto:guardarMontaje(p,montaje),clips}
  },
  // Interpreta y, si no hay dudas, aplica todos los pasos en una sola versión nueva. Con pendientes
  // de generación solo aplica si la persona o el agente lo pide con «parcial».
  'instruir-montaje':d=>{
   const p=vigente(d)
   const seleccion=Number.isSafeInteger(d.inicio)&&Number.isSafeInteger(d.fin)&&d.fin>d.inicio?{inicio:d.inicio,fin:d.fin}:null
   const r=interpretar(d.instruccion,{montaje:p.contexto.montaje,seleccion})
   if(!(r.estado==='aplicar'||(r.estado==='confirmar'&&d.parcial===true)))return {...r,aplicado:false,proyecto:p}
   const versiones=v=>{
    exigir(Number.isSafeInteger(v)&&v>0&&v<=p.revision,'Versión inexistente.')
    return ses.abrir(p.proyecto,v).contexto?.montaje??null
   }
   const {montaje}=aplicarPasos(p.contexto.montaje,r.pasos,{recursos:mapa(p.proyecto),versiones})
   return {...r,aplicado:true,proyecto:guardarMontaje(p,montaje)}
  },
  'plan-montaje':d=>{
   const p=ses.abrir(d.proyecto,d.revision),m=p.contexto.montaje
   exigir(m,'El proyecto no tiene montaje.')
   const total=duracion(m),inicio=d.inicio??0,final=d.fin??total
   const {video,audio,subtitulos,avisos}=planificarSalida(m,mapa(p.proyecto),{inicio,fin:final})
   return {inicio,fin:final,duracion:final-inicio,piezas:video.length,audio:audio.length,subtitulos:subtitulos.length,avisos}
  },
  'miniaturas-montaje':d=>{
   const p=ses.abrir(d.proyecto,d.revision),m=p.contexto.montaje
   exigir(m,'El proyecto no tiene montaje.')
   const cada=d.cada??2*fps
   exigir(Number.isSafeInteger(cada)&&cada>=fps&&duracion(m)/cada<=2000,'Usa una separación mayor entre miniaturas.')
   return miniaturasEn(m,mapa(p.proyecto),cada).map(x=>({...x,
    url:x.recurso&&`/miniaturas/${p.proyecto}/${x.recurso}/${x.indice}.jpg`}))
  },
  'exportar-montaje':d=>encolar(d,'exportacion'),
  'previa-montaje':d=>encolar(d,'previa'),
  'cancelar-montaje':cancelar,
  'estado-montaje':d=>{
   ses.abrir(d.proyecto)
   return db.prepare('SELECT trabajo FROM montajes_render WHERE org=? AND proyecto=? ORDER BY rowid DESC LIMIT 20')
    .all(org,d.proyecto).map(r=>fila(r.trabajo))
  }},
  async importar(entrada,{proyecto,nombre},maximo,autorizada){
   ses.abrir(proyecto)
   const visible=String(nombre??'').split(/[\\/]/).pop().trim().slice(-120)
   const registrado=await recibir(entrada,visible,maximo,{limites,org,publicar:(r,mover)=>transaccion(db,()=>{
    exigir(!autorizada||autorizada(),'La sesión ya no está activa.')
    const datos={...r.datos,bytes:r.bytes,origen:'importado'}
    exigir(JSON.stringify(datos).length<=390000,'El SRT es demasiado extenso. Divídelo en partes.')
    const {recurso}=ses.registrarRecurso(proyecto,{tipo:r.tipo,nombre:visible,archivo:r.archivo,sha256:r.sha256,datos})
    mover()
    return ses.recursos(proyecto).find(x=>x.recurso===recurso)
   })})
   generarMiniaturas(registrado)
   return publico(registrado)
  }
 }
}
