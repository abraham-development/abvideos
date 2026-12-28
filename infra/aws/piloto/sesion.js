// Solo se persiste la sesión de autenticación. Cada operación pide su propio JWT.
export function cliente({url,publica},enviar=fetch){
 const jar=new Map()
 const clave='abvideos.sesion.v1:'+url
 let persistente=false,ultima=null,activa=false
 function borrar(){
  jar.clear()
  activa=persistente=false
  try{
   if(localStorage.getItem(clave)===ultima)localStorage.removeItem(clave)
  }catch{}
  ultima=null
 }
 function guardar(){
  if(!persistente)return
  try{
   if(localStorage.getItem(clave)!==ultima)return
   const dato=JSON.stringify([...jar])
   if(dato!==ultima)localStorage.setItem(clave,dato)
   ultima=dato
  }catch{persistente=false}
 }
 function expirar(){
  borrar()
  window.dispatchEvent(new Event('abvideos-sesion-finalizada'))
  throw Object.assign(Error('Sesión finalizada'),{estado:401})
 }
 async function validar(recordar){
  const s=await solicitar('/auth/get-session')
  if(!s?.user?.emailVerified||!s.user.email||!jar.size||
    (s.session?.expiresAt&&Date.parse(s.session.expiresAt)<=Date.now()))return expirar()
  activa=true
  persistente=recordar
  guardar()
  return s.user.email
 }
 async function restaurar(){
  try{ultima=localStorage.getItem(clave)}catch{return null}
  if(!ultima)return null
  try{
   const pares=JSON.parse(ultima)
   if(!Array.isArray(pares)||!pares.length)throw Error()
   for(const par of pares){
    if(!Array.isArray(par)||par.length!==2||par.some(v=>typeof v!=='string'||!v||/[;\r\n]/.test(v)))throw Error()
    jar.set(...par)
   }
  }catch{borrar();return null}
  try{return await validar(true)}catch(e){
   jar.clear()
   if(e.estado===401||e.estado===403){borrar();return null}
   throw e
  }
 }
 async function solicitar(ruta,datos,token,metodo){
  const headers={apikey:publica,'X-AmplifyGen3-Locale':'es'}
  if(token)headers.Authorization='Bearer '+token
  else headers['X-AmplifyGen3-Session']=Array.from(jar,([k,v])=>k+'='+v).join('; ')
  if(datos)headers['Content-Type']='application/json'
  if(token&&datos)headers.Prefer='return=representation'
  const r=await enviar(url+ruta,{method:metodo??(datos?'POST':'GET'),headers,body:JSON.stringify(datos),
   credentials:'omit',redirect:'error',cache:'no-store',signal:AbortSignal.timeout(20000)})
  if(!token){
   for(const linea of JSON.parse(r.headers.get('X-AmplifyGen3-Set-Session')||'[]')){
    const par=linea.split(';')[0],i=par.indexOf('=')
    if(i<1)continue
    const k=par.slice(0,i),v=par.slice(i+1)
    if(!v||/;\s*Max-Age=0(?:;|$)/i.test(linea))jar.delete(k)
    else jar.set(k,v)
   }
  }
  if(activa&&ruta!=='/auth/sign-out'){
   if(r.status===401||!jar.size)return expirar()
   if(r.ok)guardar()
  }
  if(!r.ok)throw Object.assign(Error('Solicitud rechazada'),{estado:r.status})
  return r.status===204?null:r.json()
 }
 async function rest(consulta,datos,metodo){
  const sesion=await solicitar('/auth/token')
  if(!sesion?.token)return expirar()
  return solicitar('/rest/'+consulta,datos,sesion.token,metodo)
 }
 const proyectos=(consulta,datos)=>rest('proyectos'+consulta,datos)
 return {
  gestor:()=>rest('rpc/es_gestor',{}),
  invitados:()=>rest('rpc/resumen_invitados',{}),
  invitar:correo=>rest('invitados?select=correo',{correo}),
  pausar:(correo,pausado)=>rest('invitados?correo=eq.'+encodeURIComponent('"'+correo+'"')+'&select=correo,pausado',{pausado},'PATCH'),
  abonar:(correo,cantidad,operacion)=>rest('abonos?select=operacion',{correo,cantidad,operacion}),
  abono:operacion=>rest('abonos?select=correo,cantidad&operacion=eq.'+encodeURIComponent(operacion)),
  recientes:()=>rest('abonos?select=correo,cantidad,creado&order=creado.desc&limit=10'),
  panel:()=>rest('panel_ia?select=version,datos'),
  crearPanel:datos=>rest('panel_ia?select=version,datos',{datos}),
  guardarPanel:(version,datos)=>rest('panel_ia?version=eq.'+version+'&select=version,datos',{version:version+1,datos},'PATCH'),
  pruebas:()=>rest('pruebas_panel?select=cuenta,creado&order=creado.desc&limit=1000'),
  probarCosto:(operacion,cuenta)=>rest('pruebas_panel?select=operacion',{operacion,cuenta}),
  restaurar,clave,
  persistente:()=>persistente,
  solicitarCodigo:email=>solicitar('/auth/email-otp/request-password-reset',{email}),
  confirmar:(email,otp,password)=>solicitar('/auth/email-otp/reset-password',{email,otp,password}),
  async ingresar(email,password,recordar){
   borrar()
   await solicitar('/auth/sign-in/email',{email,password,rememberMe:recordar})
   return validar(recordar)
  },
  listar:()=>proyectos('?select=id,titulo,creado&order=creado.desc&limit=50'),
  leer:id=>proyectos('?select=plan&id=eq.'+encodeURIComponent(id)),
  guardar:(titulo,plan)=>proyectos('?select=id',{titulo,plan}),
  async salir(){try{await solicitar('/auth/sign-out',{})}finally{borrar()}}
 }
}
