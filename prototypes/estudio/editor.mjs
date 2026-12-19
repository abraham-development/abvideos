import {execFile} from 'node:child_process'
import {promisify} from 'node:util'
import {createHash,randomUUID} from 'node:crypto'
import {createWriteStream,existsSync,mkdirSync,readFileSync,renameSync,rmSync,copyFileSync} from 'node:fs'
import {once} from 'node:events'
import {exigir} from '../motor/base.mjs'
import {probe} from '../faro/pintar.mjs'
import {path,hash,json,read} from '../faro/escenas.mjs'
import {fps,limitesMontaje,montajeVacio,operar,normalizarMontaje} from './public/montaje.js'
import {preparar} from './modelo.mjs'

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
  const {stdout}=await ejecutar(probe,['-v','error','-show_streams','-show_format','-of','json',archivo],{windowsHide:true,timeout:60000,maxBuffer:8*1024*1024})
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
export async function recibir(entrada,nombre,maximo=maximoImportacion){
 extension(nombre)
 const temporal='recursos/'+randomUUID()+'.part',h=createHash('sha256')
 let bytes=0
 const salida=createWriteStream(path(temporal))
 try{
  // Salir del bucle destruiría la conexión: el exceso se descarta y se informa al final.
  for await(const parte of entrada){
   bytes+=parte.length
   if(bytes>maximo)continue
   h.update(parte)
   if(!salida.write(parte))await once(salida,'drain')
  }
  salida.end()
  await once(salida,'close')
  exigir(bytes<=maximo,`El archivo supera el máximo de ${Math.floor(maximo/1024**2)} MB.`)
  exigir(bytes>0,'El archivo está vacío.')
  const info=await analizar(path(temporal),nombre)
  const sha256=h.digest('hex'),archivo='recursos/'+sha256+info.ext
  if(existsSync(path(archivo)))rmSync(path(temporal))
  else renameSync(path(temporal),path(archivo))
  return {...info,archivo,sha256,bytes}
 }catch(e){
  salida.destroy()
  rmSync(path(temporal),{force:true})
  throw e
 }
}

export function operacionesEditor({ses,salidas}){
 const mapa=proyecto=>new Map(ses.recursos(proyecto).map(r=>[r.recurso,r]))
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
   if(!existsSync(path(archivo)))copyFileSync(path(musica),path(archivo))
   const id=registrar(archivo,sha256,'audio',{formato:'f32',duracion:plan.frames,canales:2,muestreo:48000},'Música')
   pista('musica').clips.push({id:randomUUID(),recurso:id,entrada:0,salida:plan.frames,posicion:0,volumen:.67})
  }
  const guardado=guardarMontaje(p,normalizarMontaje(m,mapa(p.proyecto)))
  return {proyecto:guardado,trabajo:r.trabajo}
 }
 return {
  recursos:d=>ses.recursos(d.proyecto).map(publico),
  'montaje-desde-render':desdeRender,
  'editar-montaje':d=>{
   const p=vigente(d)
   const {montaje,clips}=operar(p.contexto.montaje,d.operacion,{recursos:mapa(p.proyecto)})
   return {proyecto:guardarMontaje(p,montaje),clips}
  },
  async importar(entrada,{proyecto,nombre},maximo){
   ses.abrir(proyecto)
   const visible=String(nombre??'').split(/[\\/]/).pop().trim().slice(-120)
   const r=await recibir(entrada,visible,maximo)
   const datos={...r.datos,bytes:r.bytes,origen:'importado'}
   exigir(JSON.stringify(datos).length<=390000,'El SRT es demasiado extenso. Divídelo en partes.')
   const {recurso}=ses.registrarRecurso(proyecto,{tipo:r.tipo,nombre:visible,archivo:r.archivo,sha256:r.sha256,datos})
   return publico(ses.recursos(proyecto).find(x=>x.recurso===recurso))
  }
 }
}
