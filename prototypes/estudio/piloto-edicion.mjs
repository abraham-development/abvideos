import {createFalClient} from '@fal-ai/client'
import {mkdirSync,readFileSync,writeFileSync,existsSync} from 'node:fs'
import {resolve} from 'node:path'
import {ff} from '../faro/pintar.mjs'
import {run,inspect,hash} from '../faro/escenas.mjs'
import {claveFal} from './credenciales.mjs'

// Piloto único de administración. Sin rutas web, MCP ni entradas de texto del usuario.
const dir=resolve(import.meta.dirname,'../../.tools/estudio/piloto-edicion')
const entrada=resolve(dir,'belen-480p.mp4'),orden=resolve(dir,'orden.json')
const salida=resolve(dir,'resultado.mp4')
const cola='https://queue.fal.run/xai/grok-imagine-video'
const prompt='Añade una lluvia fina y natural sobre Belén de noche. Conserva la estrella, las luces cálidas, los edificios, el encuadre y el movimiento original. Sin texto.'
function exigir(ok){if(!ok)throw Error('No se pudo verificar el piloto.')}
function medio(url){
 const u=new URL(url)
 exigir(u.protocol==='https:'&&!u.username&&!u.password&&!u.port&&(u.hostname==='fal.media'||u.hostname.endsWith('.fal.media')))
 return u.href
}
export function prepararPiloto(){
 mkdirSync(dir,{recursive:true})
 if(!existsSync(entrada)){
  run(ff,['-n','-i',resolve(dir,'../muestras/biblica.mp4'),'-map','0:v:0','-map_metadata','-1','-an',
   '-vf','fps=24,scale=854:480,setsar=1','-frames:v','120','-c:v','libx264','-pix_fmt','yuv420p',entrada])
 }
 const {streams,format}=inspect(entrada)
 exigir(streams.length===1&&streams[0].codec_type==='video'&&streams[0].height===480&&streams[0].width===854&&+format.duration===5)
 const bytes=readFileSync(entrada)
 exigir(bytes.length<5*1024**2)
 return {bytes,huella:hash(bytes)}
}
export async function enviarUnaVez({bytes,huella,archivo,clave,subir,solicitar}){
 exigir(clave&&hash(bytes)===huella)
 // Crear la reserva antes del primer envío. Si se pierde la respuesta, no volver a enviar.
 const reserva={huella,estimadoUSD:'0.30',segundos:5,resolucion:'480p',estado:'pendiente'}
 writeFileSync(archivo,JSON.stringify(reserva),{flag:'wx',flush:true})
 const video_url=medio(await subir(bytes))
 const r=await solicitar(cola+'/edit-video',{method:'POST',redirect:'error',signal:AbortSignal.timeout(45000),
  headers:{Authorization:'Key '+clave,'Content-Type':'application/json'},
  body:JSON.stringify({video_url,prompt,resolution:'480p',enable_safety_checker:true})})
 exigir(r.ok)
 const {request_id}=await r.json()
 exigir(typeof request_id==='string'&&/^[a-zA-Z0-9_-]{8,100}$/.test(request_id))
 writeFileSync(archivo,JSON.stringify({...reserva,estado:'enviado',request_id}),{flush:true})
 return {estado:'enviado'}
}
async function consultar(clave){
 const {request_id:id}=JSON.parse(readFileSync(orden,'utf8'))
 exigir(clave&&typeof id==='string'&&/^[a-zA-Z0-9_-]{8,100}$/.test(id))
 const obtener=async ruta=>{
  const r=await fetch(cola+'/requests/'+id+ruta,{redirect:'error',headers:{Authorization:'Key '+clave},signal:AbortSignal.timeout(30000)})
  exigir(r.ok)
  return r.json()
 }
 const {status}=await obtener('/status')
 if(status!=='COMPLETED')return {estado:'pendiente'}
 if(!existsSync(salida)){
  const resultado=await obtener('')
  const r=await fetch(medio(resultado.video.url),{redirect:'error',signal:AbortSignal.timeout(45000)})
  exigir(r.ok)
  let total=0
  const bloques=[]
  for await(const b of r.body){total+=b.length;exigir(total<=50*1024**2);bloques.push(b)}
  writeFileSync(salida,Buffer.concat(bloques),{flag:'wx'})
 }
 const {streams,format}=inspect(salida)
 exigir(streams.some(s=>s.codec_type==='video'))
 return {estado:'descargado',segundos:Number(format.duration)}
}
if(import.meta.main){
 try{
  if(process.argv[2]==='--consultar')console.log(await consultar(claveFal()))
  else{
   const {bytes,huella}=prepararPiloto()
   if(process.argv[2]===undefined)console.log({estado:'solo local',huella,segundos:5,estimadoUSD:'0.30'})
   else{
    exigir(process.argv[2]==='--autorizar-belen-5s'&&process.argv[3]===huella)
    const clave=claveFal()
    exigir(clave)
    const cliente=createFalClient({credentials:clave,retry:{maxRetries:0},fetch:(url,op)=>{
     const u=new URL(url)
     if(u.origin!=='https://rest.fal.ai'){
      medio(url)
      exigir(!new Headers(op.headers).has('authorization'))
     }
     return fetch(url,{...op,redirect:'error',signal:AbortSignal.timeout(30000)})
    }})
    console.log(await enviarUnaVez({bytes,huella,clave,archivo:orden,solicitar:fetch,
     subir:b=>cliente.storage.upload(new File([b],'belen.mp4',{type:'video/mp4'}),{lifecycle:{expiresIn:3600}})}))
   }
  }
 }catch{
  console.error('No se completó el piloto. Revisa el registro local y la cuenta antes de cualquier nuevo envío.')
  process.exitCode=1
 }
}
