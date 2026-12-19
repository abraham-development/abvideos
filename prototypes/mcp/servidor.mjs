import {createInterface} from 'node:readline'
import {herramientas} from './herramientas.mjs'
import {llamar} from './cliente-estudio.mjs'

// Solo herramientas por stdio. stdout se reserva para JSON-RPC.
const versiones=['2025-11-25','2025-06-18','2025-03-26','2024-11-05']
const enviar=(id,contenido)=>process.stdout.write(JSON.stringify({jsonrpc:'2.0',id,...contenido})+'\n')
const fallo=(id,code,message)=>enviar(id,{error:{code,message}})
async function recibir(linea){
 let mensaje
 try{mensaje=JSON.parse(linea)}catch{return fallo(null,-32700,'JSON inválido')}
 if(mensaje?.jsonrpc!=='2.0'||typeof mensaje.method!=='string')return fallo(null,-32600,'Solicitud inválida')
 const {id,method,params={}}=mensaje
 if(id===undefined)return
 const ok=result=>enviar(id,{result})
 if(method==='initialize'){
  const v=params?.protocolVersion
  return ok({protocolVersion:versiones.includes(v)?v:versiones[0],capabilities:{tools:{}},serverInfo:{name:'abvideos',version:'1.0.0'},
   instructions:'Producción local con créditos simulados. Consulta la revisión antes de escribir. Usa una solicitud única por cambio. Respeta las pausas y la aprobación del usuario en el estudio.'})
 }
 if(method==='ping')return ok({})
 if(method==='tools/list')return ok({tools:herramientas})
 if(method!=='tools/call')return fallo(id,-32601,'Método desconocido')
 if(!herramientas.some(t=>t.name===params?.name))return fallo(id,-32602,'Herramienta desconocida')
 try{
  const r=await llamar(params.name,params.arguments??{})
  ok({content:[{type:'text',text:JSON.stringify(r)}],structuredContent:r})
 }catch(e){ok({isError:true,content:[{type:'text',text:e instanceof SyntaxError?'Respuesta del estudio inválida.':e.message}]})}
}
for await(const linea of createInterface({input:process.stdin,crlfDelay:Infinity})){
 if(linea.trim())await recibir(linea)
}
