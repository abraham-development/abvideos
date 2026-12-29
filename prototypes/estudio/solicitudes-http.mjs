import {isUtf8} from 'node:buffer'

function rechazar(estado,mensaje){throw Object.assign(Error(mensaje),{estado})}

export async function leerJson(req,maximo){
 if(Number(req.headers['content-length'])>maximo)rechazar(413,'Solicitud demasiado grande.')
 let bytes=0
 const partes=[]
 for await(const parte of req.iterator({destroyOnReturn:false})){
  bytes+=parte.length
  if(bytes>maximo)rechazar(413,'Solicitud demasiado grande.')
  partes.push(parte)
 }
 const cuerpo=Buffer.concat(partes,bytes)
 let datos
 if(req.complete&&isUtf8(cuerpo)){
  try{datos=JSON.parse(cuerpo.toString('utf8'))}catch{}
 }
 if(!datos||typeof datos!=='object'||Array.isArray(datos))rechazar(400,'Datos inválidos.')
 return datos
}

const cupos={
 voz:{cuenta:1,total:4},carga:{cuenta:1,total:3},
 eventos:{cuenta:4,total:32},medio:{cuenta:6,total:36}
}

export function controlHttp(ahora){
 const ventanas=new Map()
 const activas=new Map(Object.keys(cupos).map(k=>[k,new Map()]))
 function frecuencia(org){
  const inicio=Math.floor(ahora()/60000)
  for(const [id,v] of ventanas)if(v.inicio!==inicio)ventanas.delete(id)
  const v=ventanas.get(org)??{inicio,total:0}
  if(v.total>=180)rechazar(429,'Demasiadas solicitudes a la API. Espera un minuto.')
  v.total++
  ventanas.set(org,v)
 }
 function ocupar(tipo,org){
  const cuentas=activas.get(tipo),cantidad=cuentas.get(org)??0
  const total=[...cuentas.values()].reduce((s,n)=>s+n,0)
  if(cantidad>=cupos[tipo].cuenta||total>=cupos[tipo].total)
   rechazar(429,'Hay demasiadas operaciones en curso. Inténtalo en unos segundos.')
  cuentas.set(org,cantidad+1)
  let abierta=true
  return ()=>{
   if(!abierta)return
   abierta=false
   const n=cuentas.get(org)
   if(n===1)cuentas.delete(org)
   else cuentas.set(org,n-1)
  }
 }
 return {frecuencia,ocupar}
}
