import {readFileSync} from 'node:fs'
import {parseEnv} from 'node:util'

// Solo en el servidor. No cargar .env en process.env ni heredar claves a procesos hijos.
const privadas=new Map()
if(process.env.ABVIDEOS_CONTENEDOR==='1'){
 for(const nombre of ['AI_GATEWAY_API_KEY','FAL_KEY','APIMART_API_KEY','ELEVENLABS_API_KEY']){
  privadas.set(nombre,process.env[nombre])
  delete process.env[nombre]
 }
}
export function leer(nombre){
 if(privadas.has(nombre))return privadas.get(nombre)
 try{
  const valor=parseEnv(readFileSync(new URL('../../.env',import.meta.url),'utf8'))[nombre]
  return valor&&!/\s/.test(valor)?valor:undefined
 }catch{return undefined}
}
export const claveFal=()=>leer('FAL_KEY')
export const claveVercel=()=>leer('AI_GATEWAY_API_KEY')

export async function verificarVercel(obtener=claveVercel,solicitar=fetch){
 try{
  const token=obtener()
  if(!token)return {estado:'configuracion'}
  const r=await solicitar('https://ai-gateway.vercel.sh/v1/credits',{
   method:'GET',redirect:'error',signal:AbortSignal.timeout(12000),
   headers:{Authorization:'Bearer '+token,Accept:'application/json'}
  })
  // No conservar ni reenviar datos del equipo, saldo, cabeceras o mensajes del proveedor.
  await r.body?.cancel()
  return {estado:r.status===200?'autenticada':[401,403].includes(r.status)?'rechazada':'indisponible'}
 }catch{return {estado:'indisponible'}}
}
