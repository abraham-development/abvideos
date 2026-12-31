import {setTimeout as esperar} from 'node:timers/promises'
import {readFileSync} from 'node:fs'
import {leer} from './credenciales.mjs'

const eleven='https://api.elevenlabs.io/v1/'
const mart='https://api.apimart.ai/v1/'
const fal='https://queue.fal.run/'
const limite=64*1024**2

export function conector(tipo,{env=process.env,clave=leer,http=fetch,dormir=esperar}={}){
 const alterno=env.ABVIDEOS_VIDEO==='apimart'
 const nombre=tipo==='texto'?'AI_GATEWAY_API_KEY':tipo==='video'?(alterno?'APIMART_API_KEY':'FAL_KEY'):'ELEVENLABS_API_KEY'
 const token=clave(nombre)
 if(!token||/\s/.test(token))throw Error('Servicio sin configurar.')
 const auth=nombre==='ELEVENLABS_API_KEY'?{'xi-api-key':token}:{Authorization:(nombre==='FAL_KEY'?'Key ':'Bearer ')+token}
 async function pedir(url,datos,binario=false){
  const form=datos instanceof FormData
  const r=await http(url,{method:datos?'POST':'GET',headers:form||!datos?auth:{...auth,'Content-Type':'application/json'},
   body:form?datos:JSON.stringify(datos),signal:AbortSignal.timeout(90000),redirect:'error'})
  if(!r.ok)throw Error('Respuesta no válida.')
  return binario?r.body:r.json()
 }
 return async({texto,archivo,remoto})=>{
  if(tipo==='texto'){
   const r=await pedir('https://ai-gateway.vercel.sh/v1/chat/completions',{model:env.ABVIDEOS_MODELO_TEXTO||'deepseek/deepseek-v4.1-flash-1214',
    messages:[{role:'user',content:texto}],max_tokens:1600,stream:false})
   return {texto:r.choices[0].message.content}
  }
  if(tipo==='voz'){
   const voz=encodeURIComponent(env.ABVIDEOS_VOZ_ID||'JBFqnCBsd6RMkjVDRZzb')
   return {flujo:await pedir(eleven+'text-to-speech/'+voz,{text:texto,model_id:'eleven_multilingual_v2'},true),ext:'mp3'}
  }
  if(tipo==='transcripcion'){
   const form=new FormData()
   form.set('model_id','scribe_v1')
   form.set('file',new Blob([readFileSync(archivo)]),'audio.'+archivo.split('.').at(-1))
   return {texto:(await pedir(eleven+'speech-to-text',form)).text}
  }
  const inicio=alterno?await pedir(mart+'videos/generations',{model:'kling-v4.5-preview',prompt:texto,duration:6,resolution:'480p',aspect_ratio:'16:9'}):
   await pedir(fal+'fal-ai/wan/v2.7/text-to-video',{prompt:texto,duration:'5',resolution:'720p'})
  const id=alterno?inicio.data[0].task_id:inicio.request_id
  if(typeof id!=='string'||!/^[a-zA-Z0-9_-]{1,200}$/.test(id))throw Error('Identificador inválido.')
  remoto(id)
  function cola(direccion){
   const u=new URL(direccion)
   if(u.origin!=='https://queue.fal.run'||!u.pathname.includes('/requests/'+id))throw Error('Cola inválida.')
   return u.href
  }
  for(let i=0;i<120;i++){
   await dormir(10000)
   const estado=alterno?(await pedir(mart+'tasks/'+id)).data:await pedir(cola(inicio.status_url))
   if(['failed','cancelled','FAILED','CANCELLED'].includes(estado.status))throw Error('Revisar el trabajo.')
   if(!['completed','COMPLETED'].includes(estado.status))continue
   const enlace=alterno?estado.result.videos[0].url:(await pedir(cola(inicio.response_url))).video.url
   const url=new URL(Array.isArray(enlace)?enlace[0]:enlace)
   const dominios=alterno?['apimart.ai',...(env.ABVIDEOS_CDN_APIMART||'').split(',').filter(Boolean)]:['fal.media']
   if(url.protocol!=='https:'||url.port||url.username||url.password||!dominios.some(d=>url.hostname===d||url.hostname.endsWith('.'+d)))throw Error('Origen multimedia no aprobado.')
   const r=await http(url.href,{redirect:'error',signal:AbortSignal.timeout(120000)})
   if(!r.ok)throw Error('Descarga no disponible.')
   return {flujo:r.body,ext:'mp4'}
  }
  throw Error('Revisar el trabajo.')
 }
}
export const maxAudio=limite
