import {origenSolicitud} from './origen.mjs'
import {cookie} from './cuentas.mjs'

const publicos=new Set(['/acceso','/acceso.html','/acceso.js','/acceso.css','/marco.js','/marco.css',
 '/estudio.css','/iconos.js','/arte.js','/logo.svg'])
const libres=new Set(['/api/acceso/entrar','/api/acceso/activar'])
const eventos=new Map([
 ['/api/acceso/entrar','ingreso'],['/api/acceso/invitar','invitacion'],['/api/acceso/activar','activacion']
])

export function puerta(cuentas,propietario,administrar,publica,registrar,tokens,mcp){
 return async(req,res,local,contexto,llamar)=>{
  const origen=origenSolicitud(req,local,publica)
  const segura=!!publica&&origen===publica.origin
  const ruta=req.url.split('?')[0]
  res.setHeader('Cache-Control','no-store')
  res.setHeader('Referrer-Policy','no-referrer')
  res.setHeader('X-Content-Type-Options','nosniff')
  const responder=(estado,dato)=>{
   if(!req.complete)req.resume()
   res.writeHead(estado,{'Content-Type':'application/json; charset=utf-8'}).end(JSON.stringify(dato))
  }
  const negar=()=>responder(403,{error:'Acceso denegado.'})
  res.once('finish',()=>{
   const evento=eventos.get(ruta)??(res.statusCode>=400?'error':null)
   if(evento)registrar(evento,res.statusCode)
  })
  if(!origen)return negar()
  if(segura)res.setHeader('Strict-Transport-Security','max-age=31536000')
  if(ruta==='/mcp')return mcp(req,res,llamar)
  if(req.method==='GET'&&ruta==='/salud')return res.writeHead(204).end()
  if(req.method==='GET'&&publicos.has(ruta))return contexto(propietario).atender(req,res)
  const nombre=segura?'__Host-abvideos':'abvideos_local'
  const s=req.headers.cookie?.split(';').map(p=>p.trim()).find(p=>p.startsWith(nombre+'='))?.slice(nombre.length+1)
  const org=cuentas.identificar(s)
  const vigente=()=>!!org&&cuentas.identificar(s)===org
  if(!org&&!(req.method==='POST'&&libres.has(ruta))){
   if(req.method==='GET'&&req.headers['sec-fetch-dest']==='document'){
    res.setHeader('Content-Security-Policy',"default-src 'none'; frame-ancestors 'none'; base-uri 'none'")
    const destino=/^\/(medios|montajes)\/[a-f0-9-]{36}\.mp4$/.test(ruta)?'?volver='+encodeURIComponent(ruta):''
    return res.writeHead(401,{'Content-Type':'text/html; charset=utf-8'}).end(
     '<!doctype html><html lang="es-419"><meta name="viewport" content="width=device-width"><title>ABVideos</title><h1>ABVideos</h1><a href="/acceso'+destino+'">Inicia sesión para continuar</a></html>')
   }
   return responder(401,{error:'Inicia sesión en /acceso.'})
  }
  if(req.method==='POST'&&ruta.startsWith('/api/acceso/')){
   if(req.headers.origin!==origen||req.headers['content-type']!=='application/json')return negar()
   let cuerpo=''
   req.setEncoding('utf8')
   for await(const parte of req){
    cuerpo+=parte
    if(cuerpo.length>4096)return responder(413,{error:'Solicitud demasiado grande.'})
   }
   let d
   try{d=JSON.parse(cuerpo)}catch{}
   if(!d||typeof d!=='object'||Array.isArray(d))return responder(400,{error:'Datos inválidos.'})
   if(!libres.has(ruta)&&!vigente())return negar()
   try{
    switch(ruta){
     case '/api/acceso/entrar':{
      const {secreto,segundos}=await cuentas.entrar(d)
      cuentas.salir(s)
      res.setHeader('Set-Cookie',cookie(segura,secreto,segundos))
      break
     }
     case '/api/acceso/activar':await cuentas.activar(d);break
     case '/api/acceso/salir':
      cuentas.salir(s)
      res.setHeader('Set-Cookie',cookie(segura,'',0))
      break
     case '/api/acceso/tokens':return responder(200,tokens.gestionar(org,d))
     case '/api/acceso/invitados':return responder(200,administrar(org,d))
     case '/api/acceso/invitar':
      return responder(200,{url:(publica?.origin??origen)+cuentas.invitar(org,d.correo,d.recuperar===true)})
     default:return negar()
    }
    return responder(200,{ok:true})
   }catch(e){
    if(!e.estado)throw e
    return responder(e.estado,{error:e.message})
   }
  }
  if(ruta.startsWith('/api/produccion/')||req.headers['x-abvideos-cliente'])return negar()
  if(org!==propietario&&['/admin','/admin.html','/admin.js','/invitados.js','/panel-ia.js','/api/panel','/api/verificar-vercel','/api/verificar-fal','/api/cotizar-fal','/api/director'].includes(ruta))return negar()
  return contexto(org).atender(req,res,vigente)
 }
}
