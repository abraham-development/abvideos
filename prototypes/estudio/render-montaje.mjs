import {execFile,spawn} from 'node:child_process'
import {promisify} from 'node:util'
import {existsSync,mkdirSync,writeFileSync,renameSync,openSync,readSync,closeSync,readdirSync} from 'node:fs'
import {randomUUID} from 'node:crypto'
import {once} from 'node:events'
import {dir,ff} from '../faro/pintar.mjs'
import {hash,path,read,put,json,inspect,samples} from '../faro/escenas.mjs'
import {fps} from './public/montaje.js'

// Render del montaje del Editor (ADR 019). Cada pieza de video se compone una vez y se guarda
// por la huella de lo que la define, así una edición solo vuelve a componer las piezas que cambian.
// El audio se mezcla por bloques de un segundo y llega a FFmpeg por un conducto, sin archivos enormes.
export const versionRender='montaje-1'
const ejecutar=promisify(execFile)
const estilo="FontName=Segoe UI,Fontsize=13,Bold=1,BorderStyle=3,OutlineColour=&H55081720,Outline=2,Shadow=0,MarginV=21"
const ffmpeg=(args,opciones={})=>ejecutar(ff,['-v','error','-y',...args],{cwd:dir,windowsHide:true,timeout:4*3600000,maxBuffer:16*1024*1024,...opciones})
const bloque=fps*samples
for(const sub of ['cache','recursos'])mkdirSync(path(sub),{recursive:true})

const hora=f=>new Date(Math.round(f*1000/fps)).toISOString().slice(11,23).replace('.',',')
export function textoSrt(subtitulos){
 return subtitulos.map((s,i)=>{
  const lineas=['']
  for(const palabra of s.texto.replace(/[{}\\]/g,'').split(' ')){
   if(lineas.at(-1).length+palabra.length>43&&lineas.at(-1))lineas.push('')
   lineas[lineas.length-1]=(lineas.at(-1)+' '+palabra).trim()
  }
  return (i+1)+'\n'+hora(s.inicio)+' --> '+hora(s.fin)+'\n'+lineas.join('\n')+'\n'
 }).join('\n')
}

export function entradaLocal(r){
 const formato=r.datos?.formato
 const argumentos=['-protocol_whitelist','file']
 if(r.tipo==='imagen')return [...argumentos,'-format_whitelist','image2,png_pipe,jpeg_pipe']
 if(r.tipo==='video')return [...argumentos,'-f','mov','-enable_drefs','0','-use_absolute_path','0']
 if(formato==='pcm')return [...argumentos,'-f','s16le','-ar','48000','-ac','1']
 if(formato==='f32')return [...argumentos,'-f','f32le','-ar','48000','-ac','2']
 return [...argumentos,'-format_whitelist','wav,mp3']
}
function fuente(r,desde){
 if(r.tipo==='imagen')return [...entradaLocal(r),'-loop','1','-framerate',String(fps),'-i',r.archivo]
 // Medio cuadro antes para que el redondeo no salte el cuadro pedido.
 return [...entradaLocal(r),...(desde>0?['-ss',((desde-.5)/fps).toFixed(5)]:[]),'-i',r.archivo]
}
function verificado(f){
 return existsSync(path(f))&&existsSync(path(f+'.sha256'))&&hash(read(f))===String(read(f+'.sha256'))
}

async function componer(p,{recursos,ancho,alto,subtitulos}){
 const ajustar=`fps=${fps},scale=${ancho}:${alto}:force_original_aspect_ratio=decrease,pad=${ancho}:${alto}:(ow-iw)/2:(oh-ih)/2:black,setsar=1,format=yuv420p`
 const sha=id=>recursos[id].sha256
 const propios=subtitulos.filter(s=>s.inicio<p.posicion+p.largo&&s.fin>p.posicion)
  .map(s=>({texto:s.texto,inicio:Math.max(s.inicio,p.posicion)-p.posicion,fin:Math.min(s.fin,p.posicion+p.largo)-p.posicion}))
 const definicion={...p,posicion:0,...(p.recurso?{recurso:sha(p.recurso)}:{}),
  ...(p.a?{a:{...p.a,recurso:sha(p.a.recurso)},b:{...p.b,recurso:sha(p.b.recurso)}}:{})}
 const clave=hash(JSON.stringify([versionRender,ancho,alto,definicion,propios]))
 const archivo='cache/'+clave+'.mp4'
 if(verificado(archivo))return {archivo,reusado:true}
 const entradas=[],grafo=[]
 const negro=()=>{entradas.push('-f','lavfi','-i',`color=c=black:s=${ancho}x${alto}:r=${fps}`);return entradas.filter(x=>x==='-i').length-1}
 if(p.tipo==='negro'){
  negro()
  grafo.push(`[0:v]format=yuv420p,trim=end_frame=${p.largo},setpts=PTS-STARTPTS[v]`)
 }else if(p.tipo==='clip'){
  entradas.push(...fuente(recursos[p.recurso],p.desde))
  grafo.push(`[0:v]${ajustar},tpad=stop_mode=clone:stop_duration=${(p.largo+5)/fps},trim=end_frame=${p.largo},setpts=PTS-STARTPTS[c]`)
  if(p.entra||p.sale){
   // Fundido exacto aunque la pieza esté recortada: N es el cuadro de salida y «omitir» lo ubica en la pieza completa.
   const n=negro(),F=`min(1,(N+${p.omitir}+1)/${p.entra+1})*min(1,(${p.completo}-N-${p.omitir})/${p.sale+1})`
   grafo.push(`[${n}:v]format=yuv420p[k]`,`[c][k]blend=all_expr='A*${F}+B*(1-${F})':shortest=1[v]`)
  }else grafo.push('[c]null[v]')
 }else{
  const {a,b}=p
  entradas.push(...fuente(recursos[a.recurso],a.desde),...fuente(recursos[b.recurso],b.desde))
  grafo.push(`[0:v]${ajustar},trim=end_frame=${a.largo},setpts=PTS-STARTPTS,tpad=stop_mode=clone:stop=${a.congelar+p.largo},trim=end_frame=${p.largo}[a]`,
   `[1:v]${ajustar},trim=end_frame=${b.largo},setpts=PTS-STARTPTS,tpad=start_mode=clone:start=${b.congelar}:stop_mode=clone:stop=${p.largo},trim=end_frame=${p.largo},setpts=PTS-STARTPTS[b]`,
   `[a][b]xfade=transition=fade:duration=${(p.largo/fps).toFixed(5)}:offset=0,trim=start_frame=${p.omitir}:end_frame=${p.omitir+p.largo},setpts=PTS-STARTPTS[v]`)
 }
 let salida='[v]'
 if(propios.length){
  put('cache/'+clave+'.srt',textoSrt(propios))
  grafo.push(`[v]subtitles=cache/${clave}.srt:force_style='${estilo}'[s]`)
  salida='[s]'
 }
 const temporal='cache/'+randomUUID()+'.mp4'
 await ffmpeg([...entradas,'-filter_complex',grafo.join(';'),'-map',salida,'-frames:v',String(p.largo),'-an',
  '-c:v','libx264','-preset','veryfast','-crf','17','-pix_fmt','yuv420p','-threads','6','-video_track_timescale','30000',temporal])
 const cuadros=+inspect(temporal).streams[0].nb_frames
 if(cuadros!==p.largo)throw Error(`La pieza tiene ${cuadros} cuadros y se esperaban ${p.largo}.`)
 renameSync(path(temporal),path(archivo))
 put(archivo+'.sha256',hash(read(archivo)))
 return {archivo,reusado:false}
}

// Sonido de cualquier recurso como PCM estéreo de 16 bits a 48 kHz, decodificado una sola vez.
async function decodificar(r){
 const archivo='cache/aud-'+r.sha256+'.s16'
 if(existsSync(path(archivo+'.ok')))return archivo
 const entrada=[...entradaLocal(r),'-i',r.archivo]
 const temporal='cache/'+randomUUID()+'.s16'
 await ffmpeg([...entrada,'-vn','-ac','2','-ar','48000','-c:a','pcm_s16le','-f','s16le',temporal])
 renameSync(path(temporal),path(archivo))
 put(archivo+'.ok','')
 return archivo
}

async function* mezclar(plan,decodificados){
 const total=plan.duracion*samples,abiertos=new Map()
 try{
  for(let inicio=0;inicio<total;inicio+=bloque){
   const n=Math.min(bloque,total-inicio),mezcla=new Float32Array(n*2)
   for(const c of plan.audio){
    const a=Math.max(inicio,c.posicion*samples),z=Math.min(inicio+n,(c.posicion+c.largo)*samples)
    if(z<=a||!c.volumen)continue
    if(!abiertos.has(c.recurso))abiertos.set(c.recurso,openSync(path(decodificados[c.recurso]),'r'))
    const origen=c.desde*samples+(a-c.posicion*samples),datos=Buffer.alloc((z-a)*4)
    const leidos=readSync(abiertos.get(c.recurso),datos,0,datos.length,origen*4)
    const v=new Int16Array(datos.buffer,datos.byteOffset,leidos>>1),base=(a-inicio)*2
    for(let i=0;i<v.length;i++)mezcla[base+i]+=v[i]*c.volumen/32768
   }
   yield Buffer.from(mezcla.buffer)
  }
 }finally{for(const fd of abiertos.values())closeSync(fd)}
}

async function unir(plan,lista,destino,titulo,decodificados){
 const proc=spawn(ff,['-v','error','-y','-f','concat','-safe','1','-i',lista,'-f','f32le','-ar','48000','-ac','2','-i','pipe:0',
  '-filter_complex',`[1:a]alimiter=limit=0.97:level=0,apad,atrim=end_sample=${plan.duracion*samples}[a]`,
  '-map','0:v:0','-map','[a]','-c:v','copy','-c:a','aac','-b:a','192k','-metadata:s:a:0','language=spa',
  '-metadata','title='+titulo,'-movflags','+faststart',destino],{cwd:dir,windowsHide:true,stdio:['pipe','ignore','pipe']})
 let errores=''
 proc.stderr.on('data',d=>{errores+=d})
 proc.stdin.on('error',()=>{})
 const fin=once(proc,'close')
 for await(const parte of mezclar(plan,decodificados)){
  if(proc.exitCode!==null)break
  if(!proc.stdin.write(parte))await Promise.race([once(proc.stdin,'drain'),fin])
 }
 proc.stdin.end()
 const [codigo]=await fin
 if(codigo!==0)throw Error('No se pudo unir el montaje. '+errores.slice(0,200))
}

// pedido: {plan, recursos:{id:{tipo,archivo,sha256,datos}}, ancho, alto, quemar, titulo}
export async function renderizar(pedido,clave,informar=()=>{}){
 const {plan,recursos,ancho,alto,quemar,titulo}=pedido
 const subtitulos=quemar?plan.subtitulos:[]
 const piezas=[]
 for(const [i,p] of plan.video.entries()){
  informar('Componiendo imagen '+(i+1)+' de '+plan.video.length,Math.floor(i/plan.video.length*75))
  piezas.push(await componer(p,{recursos,ancho,alto,subtitulos}))
 }
 informar('Preparando el audio',76)
 const decodificados={}
 for(const id of new Set(plan.audio.map(c=>c.recurso)))decodificados[id]=await decodificar(recursos[id])
 put(clave+'.ffconcat','ffconcat version 1.0\n'+piezas.map(x=>`file '${x.archivo}'`).join('\n')+'\n')
 informar('Mezclando y uniendo',80)
 const temporal=clave+'.'+process.pid+'.mp4'
 await unir(plan,clave+'.ffconcat',temporal,titulo,decodificados)
 const datos=inspect(temporal),[video,sonido]=datos.streams
 if(+video.nb_frames!==plan.duracion)throw Error('El video unido no tiene la duración esperada.')
 if(Math.abs(+sonido.duration-+video.duration)>.1)throw Error('El audio y el video no coinciden.')
 put(clave+'.srt',textoSrt(plan.subtitulos))
 const resumen={duracion:plan.duracion,segundos:plan.duracion/fps,piezas:piezas.length,
  reutilizadas:piezas.filter(x=>x.reusado).length,avisos:plan.avisos,bytes:+datos.format.size}
 renameSync(path(temporal),path(clave+'.mp4'))
 put(clave+'.json',JSON.stringify({...resumen,sha256:hash(read(clave+'.mp4'))},null,1))
 informar('Listo',100)
 return resumen
}

// Una miniatura cada dos segundos, de 192 px de ancho, para la tira del Editor.
export async function prepararMiniaturas(r,signal){
 const carpeta='cache/mini-'+r.sha256
 if(existsSync(path(carpeta+'/listo.json')))return
 mkdirSync(path(carpeta),{recursive:true})
 const imagen=r.tipo==='imagen'
 await ffmpeg([...entradaLocal(r),'-i',r.archivo,...(imagen?['-frames:v','1']:[]),'-vf',(imagen?'':'fps=1/2,')+'scale=192:-2',
  '-q:v','5','-start_number','0',carpeta+'/%05d.jpg'],{signal})
 put(carpeta+'/listo.json',JSON.stringify({cada:2*fps,cantidad:readdirSync(path(carpeta)).filter(x=>x.endsWith('.jpg')).length}))
}

if(import.meta.main){
 const clave=process.argv[2]
 if(!/^montaje-[a-f0-9-]{36}$/.test(clave))throw Error('Trabajo inválido')
 let cancelar=false
 process.on('message',m=>{if(m.cancelar)cancelar=true})
 try{
  await renderizar(json(clave+'.pedido.json'),clave,(fase,avance)=>{
   if(cancelar||!process.connected)throw Error('Montaje interrumpido')
   process.send?.({fase,avance})
  })
 }finally{if(process.connected)process.disconnect()}
}
