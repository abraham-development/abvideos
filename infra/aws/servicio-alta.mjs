// Alta de identidad para un servidor. Sin desplegar ni conectar al panel (ADR 029).
// `identidades` es el único componente con permiso administrativo y nunca llega al navegador.
import {randomBytes} from 'node:crypto'

const patron=/^[a-z0-9._%+-]+@[a-z0-9.-]+[.][a-z]{2,}$/
const rechazo=(estado,mensaje)=>Object.assign(Error(mensaje),{estado})

// Usa el JWT de quien llama. PostgreSQL decide si es el titular y qué invitaciones puede leer.
export function consultasTitular({url,publica},enviar=fetch){
 async function rest(token,ruta,datos){
  const r=await enviar(url+'/rest/'+ruta,{method:datos?'POST':'GET',redirect:'error',cache:'no-store',signal:AbortSignal.timeout(15000),
   headers:{apikey:publica,Authorization:'Bearer '+token,...(datos?{'Content-Type':'application/json'}:{})},
   body:datos?JSON.stringify(datos):undefined})
  if(r.status===401||r.status===403)throw rechazo(403,'Acceso denegado.')
  if(!r.ok)throw rechazo(502,'No se pudo comprobar la invitación.')
  return r.json()
 }
 return {
  esTitular:async token=>await rest(token,'rpc/es_gestor',{})===true,
  invitacion:async(token,correo)=>(await rest(token,'invitados?select=correo,pausado&correo=eq.'+encodeURIComponent('"'+correo+'"')))[0]??null
 }
}

export function servicioAlta({consultas,identidades}){
 const enCurso=new Map()
 async function asegurar(correo){
  const previa=await identidades.buscar(correo)
  if(previa)return comprobar(previa,'existente')
  // La contraseña se descarta. El invitado elige la suya con el OTP.
  try{await identidades.crear(correo,randomBytes(36).toString('base64url')+'7!Aa')}catch{}
  // La lectura posterior distingue un alta confirmada de un fallo parcial.
  const creada=await identidades.buscar(correo)
  if(!creada)throw rechazo(502,'No se confirmó el alta. Puedes volver a intentarlo.')
  return comprobar(creada,'creada')
  function comprobar(u,estado){
   if(u.correo!==correo||u.verificado!==true)throw rechazo(409,'La cuenta existe, pero requiere revisión del administrador.')
   return {correo,estado}
  }
 }
 async function alta(token,valor){
  if(!token)throw rechazo(401,'Inicia sesión.')
  if(await consultas.esTitular(token)!==true)throw rechazo(403,'Acceso denegado.')
  const correo=typeof valor==='string'?valor.trim().toLowerCase():''
  if(correo.length>254||!patron.test(correo))throw rechazo(400,'Revisa el correo.')
  const invitacion=await consultas.invitacion(token,correo)
  if(invitacion?.correo!==correo)throw rechazo(404,'Registra primero la invitación.')
  if(invitacion.pausado!==false)throw rechazo(409,'La invitación está en pausa.')
  if(!enCurso.has(correo))enCurso.set(correo,asegurar(correo).finally(()=>enCurso.delete(correo)))
  return enCurso.get(correo)
 }
 return {alta}
}

// Adaptador HTTP estándar. Solo admite el origen de la web configurada.
export function atenderAlta({alta},origen){
 const responder=(estado,datos)=>new Response(JSON.stringify(datos),{status:estado,headers:{
  'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}})
 return async peticion=>{
  try{
   if(peticion.method!=='POST')throw rechazo(405,'Método no permitido.')
   if(peticion.headers.get('origin')!==origen)throw rechazo(403,'Acceso denegado.')
   if(!/^application\/json\b/i.test(peticion.headers.get('content-type')??''))throw rechazo(415,'Formato no admitido.')
   const token=/^Bearer ([\w.~+/=-]{1,8000})$/.exec(peticion.headers.get('authorization')??'')?.[1]
   if(!token)throw rechazo(401,'Inicia sesión.')
   if(!(Number(peticion.headers.get('content-length')??0)<=1000))throw rechazo(413,'Solicitud demasiado grande.')
   const texto=await peticion.text()
   if(texto.length>1000)throw rechazo(413,'Solicitud demasiado grande.')
   let datos
   try{datos=JSON.parse(texto)}catch{throw rechazo(400,'Revisa la solicitud.')}
   if(!datos||typeof datos!=='object'||Object.keys(datos).join()!=='correo')throw rechazo(400,'Revisa la solicitud.')
   return responder(200,await alta(token,datos.correo))
  }catch(e){
   // Los errores internos no salen: podrían contener datos del proveedor.
   return e.estado?responder(e.estado,{error:e.message}):responder(500,{error:'No se completó el alta.'})
  }
 }
}
