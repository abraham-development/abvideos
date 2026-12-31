import {comprobarHerramienta,herramientas} from './herramientas.mjs'

export const moderna='2026-07-28'
export const anteriores=['2025-11-25','2025-06-18','2025-03-26']
const stdio=[...anteriores,'2024-11-05']
const info={name:'abvideos',version:'1.0.0'}
const capacidades={tools:{}}
const instrucciones=(process.env.ABVIDEOS_CONTENEDOR==='1'?'Generar recursos externos consume créditos reales y puede enviar texto o audio. Solicita autorización previa.':'Producción local con créditos simulados.')+' Consulta la revisión antes de escribir. Usa una solicitud única por cambio. Respeta las pausas y la aprobación del usuario en el estudio.'
const objeto=v=>v!==null&&typeof v==='object'&&!Array.isArray(v)
export const fallo=(id,code,message,data)=>({jsonrpc:'2.0',id,error:{code,message,...(data===undefined?{}:{data})}})
export const idDe=m=>typeof m?.id==='string'||Number.isSafeInteger(m?.id)?m.id:null
export const valido=m=>objeto(m)&&m.jsonrpc==='2.0'&&typeof m.method==='string'&&
 (!Object.hasOwn(m,'id')||idDe(m)!==null)&&(!Object.hasOwn(m,'params')||objeto(m.params))
export const metadatos=p=>p?._meta?.['io.modelcontextprotocol/protocolVersion']

export async function responder(m,llamar,{actual=false,http=false}={}){
 if(!valido(m))return fallo(null,-32600,'Solicitud inválida.')
 const {id,method,params={}}=m
 if(id===undefined)return
 const ok=result=>({jsonrpc:'2.0',id,result:actual?{resultType:'complete',...result}:result})
 if(actual&&method==='server/discover')
  return ok({supportedVersions:[moderna,...anteriores],capabilities:capacidades,_meta:{'io.modelcontextprotocol/serverInfo':info},instructions:instrucciones})
 if(!actual&&method==='initialize'){
  const admitidas=http?anteriores:stdio
  const version=params.protocolVersion
  return ok({protocolVersion:admitidas.includes(version)?version:admitidas[0],
   capabilities:capacidades,serverInfo:info,instructions:instrucciones})
 }
 if(method==='ping')return ok({})
 if(method==='tools/list')return ok({tools:herramientas})
 if(method!=='tools/call')return fallo(id,-32601,'Método desconocido.')
 if(!herramientas.some(t=>t.name===params.name))return fallo(id,-32602,'Herramienta desconocida.')
 try{
  const args=params.arguments===undefined?{}:params.arguments
  comprobarHerramienta(params.name,args)
  const r=await llamar(params.name,args)
  return ok({content:[{type:'text',text:JSON.stringify(r)}],structuredContent:r})
 }catch(e){
  return ok({isError:true,content:[{type:'text',text:e instanceof SyntaxError?'Respuesta del estudio inválida.':e.message}]})
 }
}
