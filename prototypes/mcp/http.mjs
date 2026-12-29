import {anteriores,fallo,idDe,metadatos,moderna,responder,valido} from './mensajes.mjs'

const maximo=256000
function acepta(accept=''){
 const tipos=accept.split(',').filter(tipo=>!/;\s*q=0(?:\.0+)?(?:\s*;|\s*$)/i.test(tipo))
  .map(tipo=>tipo.split(';')[0].trim().toLowerCase())
 return tipos.includes('application/json')&&tipos.includes('text/event-stream')
}
function decodificarNombre(nombre){
 const codificado=nombre?.match(/^=\?base64\?([\w+/]+={0,2})\?=$/)
 return codificado?Buffer.from(codificado[1],'base64').toString('utf8'):nombre
}
function validarVersion(req,m){
 const cabecera=req.headers['mcp-protocol-version'],version=metadatos(m.params)
 const actual=version!==undefined||cabecera===moderna||m.method==='server/discover'||
  (!anteriores.includes(cabecera)&&req.headers['mcp-method']!==undefined)
 if(actual&&(typeof version!=='string'||!cabecera||cabecera!==version||req.headers['mcp-method']!==m.method||
  m.method==='tools/call'&&(!req.headers['mcp-name']||decodificarNombre(req.headers['mcp-name'])!==m.params?.name)))
  return {error:fallo(idDe(m),-32020,'Las cabeceras MCP no coinciden con la solicitud.')}
 const permitidas=actual?[moderna]:anteriores
 if(cabecera&&!permitidas.includes(cabecera))
  return {error:fallo(idDe(m),-32022,'Versión MCP no admitida.',{supported:[moderna,...anteriores],requested:cabecera})}
 return {actual}
}

export function transporteHttp(tokens){
 return async(req,res,llamar)=>{
  function fin(estado,objeto){
   if(!req.complete)req.resume()
   if(res.destroyed)return
   if(objeto)res.setHeader('Content-Type','application/json; charset=utf-8')
   return res.writeHead(estado).end(objeto?JSON.stringify(objeto):undefined)
  }
  const secreto=req.headers.authorization?.match(/^Bearer ([A-Za-z0-9_-]+)$/i)?.[1]
  let org
  function falloAcceso(e){
   if(e.estado===401)res.setHeader('WWW-Authenticate','Bearer realm="ABVideos"')
   if(e.estado===429)res.setHeader('Retry-After','60')
   return fin(e.estado,fallo(null,-32000,e.message))
  }
  try{org=tokens.gastar(secreto)}catch(e){if(e.estado)return falloAcceso(e);throw e}
  if(req.method!=='POST'){
   res.setHeader('Allow','POST')
   return fin(405)
  }
  if(!acepta(req.headers.accept))return fin(406,fallo(null,-32600,'Indica application/json y text/event-stream en Accept.'))
  if(req.headers['content-type']?.split(';')[0].trim().toLowerCase()!=='application/json')
   return fin(415,fallo(null,-32600,'Se requiere application/json.'))
  if(Number(req.headers['content-length'])>maximo)return fin(413,fallo(null,-32600,'Solicitud demasiado grande.'))
  let longitud=0
  const trozos=[]
  for await(const parte of req.iterator({destroyOnReturn:false})){
   longitud+=parte.length
   if(longitud>maximo)return fin(413,fallo(null,-32600,'Solicitud demasiado grande.'))
   trozos.push(parte)
  }
  if(!req.complete||res.destroyed)return
  if(tokens.vigente(secreto)?.org!==org)return falloAcceso({estado:401,message:'Token inválido o vencido.'})
  let m
  try{m=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(Buffer.concat(trozos)))}
  catch{return fin(400,fallo(null,-32700,'JSON inválido.'))}
  if(!valido(m))return fin(400,fallo(null,-32600,'Solicitud inválida.'))
  const {error,actual}=validarVersion(req,m)
  if(error)return fin(400,error)
  const respuesta=await responder(m,(nombre,datos)=>llamar(org,nombre,datos),{actual,http:true})
  if(!respuesta)return fin(202)
  return fin(actual&&respuesta.error?.code===-32601?404:200,respuesta)
 }
}
