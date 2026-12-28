import {cookie} from './cuentas.mjs'

const publicos=new Set(['/acceso','/acceso.html','/acceso.js','/acceso.css','/marco.js','/marco.css',
 '/estudio.css','/iconos.js','/arte.js','/logo.svg'])
const libres=new Set(['/api/acceso/entrar','/api/acceso/activar'])

export function puerta(cuentas,propietario){
 return async(req,res,local,contexto)=>{
  const origen='http://'+local
  const ruta=req.url.split('?')[0]
  res.setHeader('Cache-Control','no-store')
  res.setHeader('Referrer-Policy','no-referrer')
  res.setHeader('X-Content-Type-Options','nosniff')
  const responder=(estado,dato)=>{
   if(!req.complete)req.resume()
   res.writeHead(estado,{'Content-Type':'application/json; charset=utf-8'}).end(JSON.stringify(dato))
  }
  const negar=()=>responder(403,{error:'Acceso denegado.'})
  if(req.headers.host!==local||req.headers.origin!==undefined&&req.headers.origin!==origen)return negar()
  if(req.method==='GET'&&ruta==='/salud')return res.writeHead(204).end()
  if(req.method==='GET'&&publicos.has(ruta))return contexto(propietario).atender(req,res)
  // Solo HTTP en loopback durante esta fase. No confiar en cabeceras de proxy.
  const s=req.headers.cookie?.match(/(?:^|;\s*)abvideos_local=([^;]+)/)?.[1]
  const org=cuentas.identificar(s)
  const vigente=()=>!!org&&cuentas.identificar(s)===org
  if(!org&&!(req.method==='POST'&&libres.has(ruta))){
   if(req.method==='GET'&&req.headers['sec-fetch-dest']==='document'){
    res.setHeader('Content-Security-Policy',"default-src 'none'; frame-ancestors 'none'; base-uri 'none'")
    return res.writeHead(401,{'Content-Type':'text/html; charset=utf-8'}).end(
     '<!doctype html><html lang="es-419"><meta name="viewport" content="width=device-width"><title>ABVideos</title><h1>ABVideos</h1><a href="/acceso">Inicia sesión para continuar</a></html>')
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
      res.setHeader('Set-Cookie',cookie(false,secreto,segundos))
      break
     }
     case '/api/acceso/activar':await cuentas.activar(d);break
     case '/api/acceso/salir':
      cuentas.salir(s)
      res.setHeader('Set-Cookie',cookie(false,'',0))
      break
     case '/api/acceso/invitar':
      return responder(200,{url:origen+cuentas.invitar(org,d.correo,d.recuperar===true)})
     default:return negar()
    }
    return responder(200,{ok:true})
   }catch(e){
    if(!e.estado)throw e
    return responder(e.estado,{error:e.message})
   }
  }
  if(ruta.startsWith('/api/produccion/')||req.headers['x-abvideos-cliente'])return negar()
  if(org!==propietario&&['/admin','/admin.html','/api/panel','/api/verificar-vercel','/api/verificar-fal','/api/cotizar-fal','/api/director'].includes(ruta))return negar()
  if(ruta==='/eventos-produccion'){
   const reloj=setInterval(()=>{if(!vigente())res.end()},500)
   res.once('close',()=>clearInterval(reloj))
  }
  return contexto(org).atender(req,res,vigente)
 }
}
