import {readFileSync} from 'node:fs'
import {parseEnv} from 'node:util'
import {createFalClient,parseEndpointId} from '@fal-ai/client'

const endpoint='fal-ai/flux/dev'
const precio='https://api.fal.ai/v1/models/pricing/estimate?expand=account_pricing'
const entrada={image_size:{width:1024,height:1024},num_images:1}

function credencial(){
 // La clave no se agrega al entorno compartido con Chrome, FFmpeg o la voz.
 return parseEnv(readFileSync(new URL('../../.env',import.meta.url),'utf8')).FAL_KEY
}

// El SDK no tiene un método de cotización. La única salida de red se dirige a
// precios y no admite datos del navegador, solicitudes de medios ni redirecciones.
export async function verificarFal(leer=credencial,solicitar=fetch){
 let key
 try{key=leer()}catch{}
 if(!key||/\s/.test(key))return {estado:'configuracion'}
 const {owner,alias,path}=parseEndpointId(endpoint)
 const item={endpoint_id:[owner,alias,path].join('/'),input:entrada}
 try{
  const r=await solicitar(precio,{
   method:'POST',redirect:'error',signal:AbortSignal.timeout(15000),
   headers:{Authorization:'Key '+key,'Content-Type':'application/json'},
   body:JSON.stringify({items:[item]})
  })
  if(!r.ok)return {estado:'rechazo',codigo:r.status}
  const d=await r.json()
  if(d.pricing!=='account')return {estado:'sin_confirmar'}
  if(d.status!=='complete'||d.currency!=='USD'||d.items?.[0]?.endpoint_id!==endpoint||
    !/^\d+(\.\d+)?$/.test(d.cost_total))return {estado:'autenticada'}
  return {estado:'verificada',usd:d.cost_total}
 }catch{return {estado:'red'}}
}

// Ensayo local del contrato de cola. Nunca usa credenciales reales ni la red.
export async function probarContrato(){
 const cliente=createFalClient({credentials:'prueba-local',retry:{maxRetries:0},
  fetch:async()=>Response.json({request_id:'local',status:'IN_QUEUE'})})
 const r=await cliente.queue.submit(endpoint,{input:{...entrada,prompt:'Faro ilustrado'}})
 return r.request_id==='local'
}

if(import.meta.main){
 const r=await verificarFal()
 console.log(JSON.stringify(r))
 if(!['verificada','autenticada'].includes(r.estado))process.exitCode=1
}
