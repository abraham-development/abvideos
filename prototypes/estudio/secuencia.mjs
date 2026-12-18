import {createFalClient} from '@fal-ai/client'
import {existsSync} from 'node:fs'
import {exigir} from '../motor/base.mjs'
import {path} from '../faro/escenas.mjs'
import {descripciones} from './public/modelo.js'
import {cotizarPlan,disponible as habilitado} from './public/tarifas.js'

const imagen='fal-ai/flux-2/klein/4b'
const video='minimax/h3-max/image-to-video'
const nombres={imagen:'FLUX.2 Klein 4B',video:'MiniMax H3 Max'}
const formato={width:1024,height:576},segundos=5
const unidades={imagen:Math.ceil(formato.width*formato.height/1e6),video:segundos}
const piloto=new Map([['dunas',1],['farol',2],['camino',3],['lente',4],['barca',5],['alba',7]])
const archivo=(n,animar)=>path('fal1/'+n+(animar?'.mp4':'.png'))

// Tarifas simuladas del panel. Una tarifa real requiere la consulta de fal con la entrada exacta.
export function tarifasPlan(config){
 return Object.fromEntries(Object.entries(nombres).map(([tipo,modelo])=>{
  const m=config?.modelos.find(m=>m.proveedor==='fal'&&m.tipo===tipo&&m.nombre===modelo)
  return [tipo,m&&habilitado(config,m)?{modelo,estado:'completa',precio:m.precio,creditos:m.creditos}:{modelo,estado:'pendiente'}]
 }))
}

export function exigirPrecio(plan){
 const c=cotizarPlan(plan)
 exigir(!c.pendientes.length,'Costo pendiente de '+c.pendientes.join(' y ')+'. No se envió ninguna solicitud.')
 return c
}

export function planIA({escenas,contexto},config=null){
 const tomas=escenas.map(s=>{
  const personaje=contexto.personajes.find(p=>p.id===contexto.planos[s.id].personaje)
  const n=piloto.get(s.id)
  const animar=n===3||n===5
  const prompt=['Ilustración cinematográfica en acuarela, formato horizontal 16:9, sin texto.',
   personaje&&personaje.nombre+'. '+personaje.descripcion,
   (n||!descripciones.includes(s.descripcion))&&s.descripcion,
   s.frases.join(' ')].filter(Boolean).join(' ')
  return {id:s.id,prompt,animar}
 })
 const disponible=tomas.every(t=>piloto.has(t.id)&&existsSync(archivo(piloto.get(t.id),false))&&
   (!t.animar||existsSync(archivo(piloto.get(t.id),true))))
 return {imagen,video,tomas,disponible,unidades,tarifas:tarifasPlan(config)}
}

// El transporte es obligatorio. El SDK nunca debe heredar credenciales ni usar la red.
export async function ejecutarCola(modelo,input,transporte){
 exigir(typeof transporte==='function','Falta el transporte del ensayo.')
 let enviado=false
 const cliente=createFalClient({credentials:'ensayo-local',retry:{maxRetries:0},fetch:async(url,op)=>{
  exigir(new URL(url).origin==='https://queue.fal.run','Destino inesperado.')
  if(op.method==='POST'){
   exigir(!enviado,'Envío duplicado bloqueado.')
   enviado=true
  }else exigir(op.method==='GET','Método inesperado.')
  return transporte(url,op)
 }})
 const {request_id:requestId}=await cliente.queue.submit(modelo,{input})
 exigir(!!requestId,'Solicitud sin identificador.')
 for(let i=0;i<30;i++){
  const {status}=await cliente.queue.status(modelo,{requestId,logs:false})
  if(status==='COMPLETED'){
   const {data}=await cliente.queue.result(modelo,{requestId})
   return data
  }
  exigir(['IN_QUEUE','IN_PROGRESS'].includes(status),'Estado de generación desconocido.')
  await new Promise(resolve=>setTimeout(resolve,500))
 }
 throw Error('El ensayo no terminó a tiempo.')
}

export async function ensayar(plan){
 const recursos=[]
 for(const t of plan.tomas){
  const n=piloto.get(t.id)
  exigir(n&&(!t.animar||[3,5].includes(n)),'Escena sin recurso del piloto.')
  const base='https://ensayo.invalid/'+n
  const simular=resultado=>async(url,op)=>{
   if(op.method==='POST')return Response.json({request_id:'local',status:'IN_QUEUE'})
   if(new URL(url).pathname.endsWith('/status'))return Response.json({status:'COMPLETED'})
   return Response.json(resultado)
  }
  const foto=await ejecutarCola(imagen,{prompt:t.prompt,image_size:formato,num_images:1,output_format:'png'},
   simular({images:[{url:base+'.png'}]}))
  const origen=foto.images[0].url
  exigir(origen===base+'.png','Imagen inesperada.')
  if(t.animar){
   const clip=await ejecutarCola(video,{image_url:origen,prompt:'Movimiento natural y cámara estable. '+t.prompt,duration:segundos,resolution:'768P'},
    simular({video:{url:base+'.mp4'}}))
   exigir(clip.video.url===base+'.mp4','Clip inesperado.')
  }
  recursos.push({ruta:archivo(n,t.animar),video:t.animar,corte:n===5?25:0})
 }
 return recursos
}
