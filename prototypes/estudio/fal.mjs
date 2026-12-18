import {readFileSync} from 'node:fs'
import {parseEnv} from 'node:util'
import {createFalClient,parseEndpointId} from '@fal-ai/client'
import {usdAMicro} from './public/tarifas.js'

const endpoint='fal-ai/flux/dev'
const precio='https://api.fal.ai/v1/models/pricing/estimate?expand=account_pricing'
const entrada={image_size:{width:1024,height:1024},num_images:1}
const motivos=new Set(['not_supported','quantity_unavailable','discount_unavailable',
 'estimate_unavailable','endpoint_not_found','invalid_input','partial','unavailable'])

// Entradas fijas sin texto del usuario. El precio depende solo del formato y la duración.
export const especificacionPlan={
 imagen:{id:'fal-ai/flux-2/klein/4b',nombre:'FLUX.2 Klein 4B',formato:{width:1024,height:576},
  entrada:{prompt:'Ilustracion',image_size:{width:1024,height:576},num_images:1,output_format:'png'}},
 video:{id:'minimax/h3-max/image-to-video',nombre:'MiniMax H3 Max',segundos:5,resolucion:'768P',
  entrada:{prompt:'Movimiento',image_url:'https://example.com/1.png',duration:5,resolution:'768P'}}
}

function credencial(){
 // La clave no se agrega al entorno compartido con Chrome, FFmpeg o la voz.
 return parseEnv(readFileSync(new URL('../../.env',import.meta.url),'utf8')).FAL_KEY
}
function normalizarEndpoint(id){
 const {owner,alias,path}=parseEndpointId(id)
 return [owner,alias,path].filter(Boolean).join('/')
}
async function consultarPrecios(items,leer,solicitar){
 let key
 try{key=leer()}catch{}
 if(!key||/\s/.test(key))return {fallo:{estado:'configuracion'}}
 try{
  const r=await solicitar(precio,{
   method:'POST',redirect:'error',signal:AbortSignal.timeout(15000),
   headers:{Authorization:'Key '+key,'Content-Type':'application/json'},
   body:JSON.stringify({items:items.map(([id,input])=>({endpoint_id:normalizarEndpoint(id),input}))})
  })
  if(!r.ok)return {fallo:{estado:'rechazo',codigo:r.status}}
  const datos=await r.json()
  if(datos.pricing!=='account')return {fallo:{estado:'sin_confirmar'}}
  return {datos}
 }catch{return {fallo:{estado:'red'}}}
}

// El SDK no tiene un método de cotización. La única salida de red se dirige a
// precios y no admite datos del navegador, solicitudes de medios ni redirecciones.
export async function verificarFal(leer=credencial,solicitar=fetch){
 const {fallo,datos:d}=await consultarPrecios([[endpoint,entrada]],leer,solicitar)
 if(fallo)return fallo
 if(d.status!=='complete'||d.currency!=='USD'||d.items?.[0]?.endpoint_id!==endpoint||
   !/^\d+(\.\d+)?$/.test(d.cost_total))return {estado:'autenticada'}
 return {estado:'verificada',usd:d.cost_total}
}

export async function estimarPlanFal(leer=credencial,solicitar=fetch){
 const entradas=Object.entries(especificacionPlan)
 const {fallo,datos:d}=await consultarPrecios(entradas.map(([,m])=>[m.id,m.entrada]),leer,solicitar)
 if(fallo)return fallo
 if(d.currency!=='USD'||!Array.isArray(d.items))return {estado:'sin_confirmar'}
 const items=Object.fromEntries(entradas.map(([tipo,m],idx)=>{
  const i=d.items[idx]
  const completa=i?.endpoint_id===m.id&&i.status==='complete'&&!i.error&&!i.warnings?.length&&
    !i.per_request?.components?.some(c=>c?.confidence==='unavailable')
  const costo=completa?usdAMicro(i.cost_total):null
  if(costo)return [tipo,{estado:'completa',usd:i.cost_total,costo}]
  const crudo=i?.error?.type??i?.warnings?.[0]?.type??i?.status
  return [tipo,{estado:'pendiente',motivo:motivos.has(crudo)?crudo:'incompleta'}]
 }))
 return {estado:'cuenta',items}
}

// Ensayo local del contrato de cola. Nunca usa credenciales reales ni la red.
export async function probarContrato(){
 const cliente=createFalClient({credentials:'prueba-local',retry:{maxRetries:0},
  fetch:async()=>Response.json({request_id:'local',status:'IN_QUEUE'})})
 const r=await cliente.queue.submit(endpoint,{input:{...entrada,prompt:'Faro ilustrado'}})
 return r.request_id==='local'
}

if(import.meta.main){
 const plan=process.argv.includes('--plan')
 const r=plan?await estimarPlanFal():await verificarFal()
 console.log(JSON.stringify(r))
 const ok=plan?r.estado==='cuenta':['verificada','autenticada'].includes(r.estado)
 if(!ok)process.exitCode=1
}
