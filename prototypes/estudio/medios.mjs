import {execFile} from 'node:child_process'
import {promisify} from 'node:util'
import {mkdirSync,existsSync,readFileSync,renameSync,writeFileSync} from 'node:fs'
import {resolve} from 'node:path'
import {randomUUID} from 'node:crypto'
import {dir,ff} from '../faro/pintar.mjs'
import {hash,pcm,inspect,put,path,json,read,samples} from '../faro/escenas.mjs'
import {assemble} from '../faro/montaje.mjs'
import {crearLaminas} from './laminas.mjs'
import {ensayar} from './secuencia.mjs'
import {aspecto} from './public/modelo.js'

const ejecutar=promisify(execFile)
const voz=resolve(import.meta.dirname,'../faro/voz.ps1')
// PowerShell 7 si está en el PATH. Si no, el de Windows con la política de PowerShell 7
// solo para este proceso. Las directivas de grupo siguen prevaleciendo.
const consolas=[['pwsh.exe',[]],['powershell.exe',['-ExecutionPolicy','RemoteSigned']]]
let consola
async function powershell(args,opciones){
 for(const [exe,extra] of consola?[consola]:consolas){
  try{
   const r=await ejecutar(exe,['-NoProfile','-NonInteractive',...extra,...args],opciones)
   consola=[exe,extra]
   return r
  }catch(e){if(e.code!=='ENOENT')throw e}
 }
 throw Error('Falta PowerShell para la voz de Windows.')
}
const estilo=hash(readFileSync(resolve(import.meta.dirname,'public/arte.js')))
for(const sub of ['cache','voz'])mkdirSync(path(sub),{recursive:true})

export async function locucion(frases,ritmo){
 const key=hash(JSON.stringify([frases,ritmo,'SAPI-1']))
 const indice='voz/'+key+'.json'
 if(!existsSync(path(indice))){
  const pedido=randomUUID()
  put('voz/'+pedido+'.entrada.json',JSON.stringify({ritmo,escenas:[{frases}]}))
  await powershell(['-File',voz,'-Pedido',pedido],{cwd:dir,windowsHide:true,timeout:90000})
  put(indice,read('voz/'+pedido+'.salida.json'))
 }
 const {claves,voz:nombre}=json(indice)
 let cursor=9
 const partes=claves.map((clave,i)=>{
  const audio=pcm(clave),start=cursor,end=start+Math.ceil(audio.length/samples)
  cursor=end+8
  return {audio,cue:{text:frases[i],start,end}}
 })
 const frames=cursor+5
 const track=new Int16Array(frames*samples)
 for(const p of partes)track.set(p.audio,p.cue.start*samples)
 const audio=Buffer.from(track.buffer)
 const audioHash=hash(audio),audioFile='cache/'+audioHash+'.pcm'
 put(audioFile,audio)
 return {frames,cues:partes.map(p=>p.cue),audioFile,audioHash,nombre}
}

export async function escuchar(frases,ritmo){
 const {audioFile,audioHash}=await locucion(frases,ritmo)
 const file='cache/'+audioHash+'.wav'
 if(!existsSync(path(file))){
  const tmp='cache/'+randomUUID()+'.wav'
  await ejecutar(ff,['-v','error','-f','s16le','-ar','48000','-ac','1','-i',audioFile,tmp],{cwd:dir,windowsHide:true})
  renameSync(path(tmp),path(file))
 }
 return read(file)
}

function tiempo(f){
 const ms=Math.round(f*1000/30)
 return new Date(ms).toISOString().slice(11,23).replace('.',',')
}
function subtitulos(cues){
 return cues.map(({start,end,text},i)=>{
  const safe=text.replace(/[{}\\]/g,'').replaceAll('<','‹').replaceAll('>','›')
  const lines=['']
  for (const word of safe.split(' ')){
   if(lines.at(-1).length+word.length>43 && lines.at(-1))lines.push('')
   lines[lines.length-1]=(lines.at(-1)+' '+word).trim()
  }
  return (i+1)+'\n'+tiempo(start)+' --> '+tiempo(end)+'\n'+lines.join('\n')+'\n'
 }).join('\n')
}

export async function exportar(p,version,informar){
 const {contexto:c,escenas}=p
 if(p.etapa==='voz'){
  for(const [i,s] of escenas.entries()){
   informar('Preparando narración',i)
   await locucion(s.frases,c.ritmo)
  }
  return
 }
 const imagenes=p.planIA?await ensayar(p.planIA):escenas.map(s=>{
   const visual=aspecto(s,c)
   const ruta=path('cache/'+hash(JSON.stringify([estilo,visual]))+'.jpg')
   return {visual,ruta}
 })
 informar('Preparando ilustraciones',0)
 if(!p.planIA)await crearLaminas(imagenes.filter(x=>!existsSync(x.ruta)))
 if(p.etapa==='imagen')return
 const timeline=[]
 let position=0,voice
 for(const [i,s] of escenas.entries()){
  informar('Narrando escena '+(i+1)+' de '+escenas.length,i)
  const {frames,cues,audioFile,audioHash,nombre}=c.ficha?.voz==='ninguna'?
   silencio(c.planos[s.id].duracion??c.ficha.clipMax):await locucion(s.frases,c.ritmo)
  voice=nombre
  const {ruta,video,corte}=imagenes[i]
  const origen=p.planIA?hash(readFileSync(ruta)):null
  const formato=c.ficha?.formato??'16:9'
  const tamano=formato==='2.39:1'?'1720:720':formato==='9:16'?'720:1280':formato==='1:1'?'720:720':'1280:720'
  const clave=hash(JSON.stringify([tamano,origen?['piloto-1',origen,corte]: 'zoom-1',ruta,frames,c.subtitulos&&cues]))
  const file='cache/'+clave+'.mp4'
  const reused=existsSync(path(file)) && existsSync(path(file+'.sha256')) && hash(read(file))===String(read(file+'.sha256'))
  if(!reused){
   informar('Montando escena '+(i+1)+' de '+escenas.length,i)
   const temporal='cache/'+randomUUID()+'.mp4'
   const sub='cache/'+clave+'.srt'
   writeFileSync(path(sub),subtitulos(cues))
   const movimiento=video?
    'trim=start_frame='+corte+',settb=AVTB,setpts=(PTS-STARTPTS)*'+(frames*24/((124-corte)*30))+
     ',fps=30,tpad=stop_mode=clone:stop_duration=2,scale=1280:-2,crop=1280:720,setsar=1':
    "scale=3840:2160,zoompan=z='1+0.08*on/"+frames+"':x='iw/2-iw/zoom/2':y='ih/2-ih/zoom/2':d="+frames+":s=1280x720:fps=30"
   const filtro=movimiento+(tamano==='1280:720'?'':',scale='+tamano+':force_original_aspect_ratio=increase,crop='+tamano+',setsar=1')+
    (c.subtitulos&&cues.length?",subtitles="+sub+":force_style='FontName=Segoe UI,Fontsize=13,Bold=1,BorderStyle=3,OutlineColour=&H55081720,Outline=2,Shadow=0,MarginV=21'":"")
   await ejecutar(ff,['-v','error','-i',ruta,'-an','-vf',filtro,'-frames:v',String(frames),'-c:v','libx264','-threads','6','-preset','veryfast','-pix_fmt','yuv420p','-crf','17','-video_track_timescale','30000',temporal],{cwd:dir,windowsHide:true,timeout:240000})
   if(+inspect(temporal).streams[0].nb_frames!==frames)throw Error('Duración de video inesperada')
   renameSync(path(temporal),path(file))
   put(file+'.sha256',hash(read(file)))
  }
  timeline.push({id:s.id,position,frames,cues,audioFile,audioHash,file,reused,videoHash:hash(read(file)),origen,video})
  position+=frames
 }
 informar('Mezclando audio y verificando MP4',escenas.length)
 put(version+'.plan.json',JSON.stringify({version,voice,frames:position,seconds:position/30,timeline}))
 if(p.etapa!=='clips')assemble(version,p.titulo,c.musica)
}

function silencio(segundos){
 const frames=segundos*30,audio=Buffer.alloc(frames*samples*2)
 const audioHash=hash(audio),audioFile='cache/'+audioHash+'.pcm'
 put(audioFile,audio)
 return {frames,cues:[],audioHash,audioFile,nombre:'Sin voz'}
}

if(import.meta.main){
 const version=process.argv[2]
 if(!/^web-[a-f0-9-]{36}$/.test(version))throw Error('Trabajo inválido')
 let cancelar=false
 process.on('message',m=>{if(m.cancelar)cancelar=true})
 try{
  await exportar(json(version+'.pedido.json'),version,(fase,n)=>{
   if(cancelar||!process.connected)throw Error('Montaje interrumpido')
   process.send?.({fase,n})
  })
 }finally{if(process.connected)process.disconnect()}
}
