import {execFile} from 'node:child_process'
import {promisify} from 'node:util'
import {resolve} from 'node:path'
import {rmSync} from 'node:fs'
import {dir,ff} from '../faro/pintar.mjs'
import {path,json,put,inspect} from '../faro/escenas.mjs'
import {renderizar} from './render-montaje.mjs'
import {fps} from './public/montaje.js'

const ejecutar=promisify(execFile)
const opciones={cwd:dir,windowsHide:true,timeout:180000,maxBuffer:16*1024*1024}
const aplicar=(entrada,args)=>ejecutar(ff,['-nostdin','-v','error','-y','-i',entrada,...args],{...opciones,encoding:'buffer'})

// Muestras pequeñas de todos los fotogramas. Se informa el primer cuadro de cada salto.
export function describir(rgb,inicio){
 const paso=48*27*3,cortes=[],suma=[0,0,0]
 let anterior=-fps
 for(let i=0;i<rgb.length;i+=paso){
  let cambio=0
  for(let j=0;j<paso;j++){
   suma[j%3]+=rgb[i+j]
   if(i)cambio+=Math.abs(rgb[i+j]-rgb[i+j-paso])
  }
  if(cambio/paso>42&&i/paso-anterior>=6){
   anterior=i/paso
   cortes.push(inicio+anterior)
  }
 }
 const color=suma.map(x=>Math.round(x*3/rgb.length))
 return {cortes,color,luminosidad:Math.round((color[0]*.213+color[1]*.715+color[2]*.072)/2.55)}
}

export function silencios(pcm,inicio,fin){
 const tramos=[]
 let desde=null
 for(let c=inicio;c<=fin;c++){
  const i=(c-inicio)*1600
  let energia=0
  for(let j=i;j<Math.min(i+1600,pcm.length);j++)energia+=pcm[j]**2
  if(c<fin&&i<pcm.length&&energia/1600<328**2)desde??=c
  else if(desde!==null){
   if(c-desde>=12)tramos.push({inicio:desde,fin:c})
   desde=null
  }
 }
 return tramos
}

// Lluvia sintética repetible para comparar una variante sin usar servicios externos.
function lluvia(archivo){
 const gris=Buffer.alloc(320*180*60)
 for(let f=0;f<60;f++)for(let i=1;i<300;i++){
  const x=(i*173+i*i*13+Math.floor(i/7)+320-2*f)%320
  const y=(i*i*31+i*43+f*(9+i%3*3))%180
  for(let k=0;k<6;k++)gris[(f*180+(y+k)%180)*320+(x+320-Math.floor(k/4))%320]=30+i%65
 }
 put(archivo,gris)
}

// Para analizar sonido solo se decodifica la intersección de cada clip con la selección.
// Los tiempos de plan.audio son relativos al tramo y ya incluyen el recorte de origen.
async function mezclaLocal({plan,recursos},destino){
 const mezcla=new Float32Array(plan.duracion*1600*2)
 for(const c of plan.audio){
  if(!c.volumen)continue
  const r=recursos[c.recurso]
  const formato=r.datos.formato==='pcm'?['-f','s16le','-ar','48000','-ac','1']:
   r.datos.formato==='f32'?['-f','f32le','-ar','48000','-ac','2']:[]
  const {stdout}=await ejecutar(ff,['-nostdin','-v','error',...formato,'-ss',String(c.desde/fps),'-i',r.archivo,
   '-t',String(c.largo/fps),'-vn','-ac','2','-ar','48000','-f','f32le','pipe:1'],{...opciones,encoding:'buffer',maxBuffer:32*1024*1024})
  const a=new Float32Array(stdout.buffer,stdout.byteOffset,stdout.length/4)
  const offset=c.posicion*3200
  for(let i=0;i<Math.min(c.largo*3200,a.length);i++)mezcla[offset+i]+=a[i]*c.volumen
 }
 const pcm=new Int16Array(mezcla.length)
 for(let i=0;i<pcm.length;i++)pcm[i]=Math.round(Math.max(-1,Math.min(1,mezcla[i]))*32767)
 const crudo=destino+'.pcm'
 try{
  put(crudo,Buffer.from(pcm.buffer))
  await ejecutar(ff,['-nostdin','-v','error','-y','-f','s16le','-ar','48000','-ac','2','-i',crudo,destino],opciones)
 }finally{rmSync(path(crudo),{force:true})}
}

async function procesar(clave){
 const {modo,pedido}=json(clave+'.pedido.json')
 const {inicio,fin,duracion}=pedido.plan
 const soloAudio=['silencios','transcribir','separar'].includes(modo)
 const entrada=clave+(soloAudio?'.mezcla.wav':'.mp4'),archivo=clave+'-variante.mp4'
 if(soloAudio)await mezclaLocal(pedido,entrada)
 else{
  if(modo==='escenas')pedido.plan.audio=[]
  await renderizar(pedido,clave)
 }
 if(modo==='escenas'){
  const {stdout}=await aplicar(entrada,['-vf','scale=48:27','-pix_fmt','rgb24','-f','rawvideo','pipe:1'])
  return describir(stdout,inicio)
 }
 if(modo==='silencios'){
  const {stdout}=await aplicar(entrada,['-vn','-ac','1','-ar','48000','-f','s16le','pipe:1'])
  return {silencios:silencios(new Int16Array(stdout.buffer,stdout.byteOffset,stdout.length/2),inicio,fin)}
 }
 if(modo==='transcribir'){
  const wav=clave+'.wav'
  try{
   await aplicar(entrada,['-vn','-ac','1','-ar','16000','-c:a','pcm_s16le',wav])
   const {stdout}=await ejecutar('pwsh.exe',['-NoProfile','-NonInteractive','-File',resolve(import.meta.dirname,'transcribir.ps1'),'-Archivo',path(wav)],opciones)
   return {frases:JSON.parse(stdout).map(x=>({...x,inicio:x.inicio+inicio,fin:Math.min(fin,x.fin+inicio)})).filter(x=>x.fin>x.inicio)}
  }finally{rmSync(path(wav),{force:true})}
 }
 if(modo==='separar'){
  // Centro y diferencia estéreo. La suma del centro y ambos residuos reconstruye la mezcla.
  for(const [parte,filtro] of [['centro','mono|c0=0.5*c0+0.5*c1'],['lados','stereo|c0=0.5*c0-0.5*c1|c1=0.5*c1-0.5*c0']]){
   await aplicar(entrada,['-vn','-af','pan='+filtro,clave+'-'+parte+'.wav'])
  }
  return {separado:true}
 }
 const gris=clave+'.gray'
 try{
  const args=[]
  if(modo==='lluvia'){
   lluvia(gris)
   args.push('-stream_loop','-1','-f','rawvideo','-pixel_format','gray','-video_size','320x180','-framerate','30','-i',gris,
    '-filter_complex','[0:v]eq=brightness=-0.08:saturation=0.65[base];[1:v]scale='+pedido.ancho+':'+pedido.alto+',format=yuv420p[agua];[base][agua]blend=c0_mode=addition:shortest=1[v]','-map','[v]','-map','0:a')
  }else args.push('-vf',modo==='noche'?'eq=brightness=-0.20:saturation=0.6,colorbalance=bm=0.18':'hue=s=0')
  await aplicar(entrada,[...args,'-t',String(duracion/fps),'-c:v','libx264','-preset','veryfast','-pix_fmt','yuv420p','-c:a','copy',archivo])
  if(+inspect(archivo).streams[0].nb_frames!==duracion)throw Error('Duración inesperada')
  return {variante:true}
 }finally{rmSync(path(gris),{force:true})}
}
if(import.meta.main){
 const clave=process.argv[2]
 if(!/^ensayo-editor-[a-f0-9-]{36}$/.test(clave))throw Error('Trabajo inválido.')
 try{put(clave+'.resultado.json',JSON.stringify(await procesar(clave)))}
 catch{process.exitCode=1}
 finally{
  rmSync(path(clave+'.mezcla.wav'),{force:true})
  if(process.connected)process.disconnect()
 }
}
