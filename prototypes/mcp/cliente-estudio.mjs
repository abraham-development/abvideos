import {comprobarHerramienta} from './herramientas.mjs'
export async function llamar(nombre,datos){
 comprobarHerramienta(nombre,datos)
 const puerto=Number(process.env.ABVIDEOS_PUERTO||4173)
 if(!Number.isInteger(puerto)||puerto<1||puerto>65535)throw Error('Puerto del estudio inválido.')
 const origen='http://127.0.0.1:'+puerto
 let respuesta
 try{
  respuesta=await fetch(origen+'/api/produccion/'+nombre,{method:'POST',redirect:'error',signal:AbortSignal.timeout(15000),
   headers:{'Content-Type':'application/json',Origin:origen,'X-ABVideos-Cliente':'mcp'},body:JSON.stringify(datos)})
 }catch{throw Error('No se pudo contactar al estudio. Comprueba npm start y consulta el estado antes de repetir la solicitud.')}
 if(respuesta.status===404)throw Error('Inicia la versión del estudio con soporte MCP usando npm start.')
 const r=await respuesta.json()
 if(!respuesta.ok)throw Error(r.error||'Solicitud rechazada por el estudio.')
 return r
}
