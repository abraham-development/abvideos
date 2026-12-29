import {randomBytes,createHash,scrypt,timingSafeEqual} from 'node:crypto'
import {promisify} from 'node:util'
import {transaccion} from '../motor/base.mjs'
import {crearTablaTokens,revocarTokens} from './tokens-mcp.mjs'

const derivar=promisify(scrypt)
const azar=()=>randomBytes(32).toString('base64url')
const hash=v=>createHash('sha256').update(v).digest('hex')
const hora=3600000
const rechazar=(estado,mensaje)=>{throw Object.assign(Error(mensaje),{estado})}
const invalido=()=>rechazar(400,'El enlace no es válido o ya venció. Solicita otro al propietario.')
const ocupado=()=>rechazar(429,'Demasiados intentos. Espera unos minutos.')
const correo=v=>typeof v==='string'?v.trim().toLowerCase():''
const valido=v=>v.length<=254&&/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)
const claveValida=v=>typeof v==='string'&&v.length<=128&&[...v].length>=12
const token=v=>typeof v==='string'&&/^[\w-]{43}$/.test(v)

export function cuentas({db,motor,org:propietario},ahora=Date.now){
 db.exec(`CREATE TABLE IF NOT EXISTS cuentas(
  org TEXT PRIMARY KEY REFERENCES organizaciones, correo TEXT UNIQUE NOT NULL,
  sal TEXT NOT NULL, derivada BLOB NOT NULL
 ) STRICT;
 CREATE TABLE IF NOT EXISTS estado_cuentas(
  org TEXT PRIMARY KEY REFERENCES cuentas, pausada INTEGER NOT NULL DEFAULT 0 CHECK(pausada IN (0,1)),
  ingreso INTEGER
 ) STRICT;
 CREATE TABLE IF NOT EXISTS sesiones(
  huella TEXT PRIMARY KEY, org TEXT NOT NULL REFERENCES cuentas, vence INTEGER NOT NULL,
  audiencia TEXT NOT NULL DEFAULT 'local'
 ) STRICT;
 CREATE TABLE IF NOT EXISTS invitaciones(
  huella TEXT PRIMARY KEY, correo TEXT UNIQUE NOT NULL, vence INTEGER NOT NULL,
  recuperacion INTEGER NOT NULL CHECK(recuperacion IN (0,1))
 ) STRICT`)
 const tieneAudiencia=()=>db.prepare('PRAGMA table_info(sesiones)').all().some(c=>c.name==='audiencia')
 if(!tieneAudiencia())transaccion(db,()=>{
  if(!tieneAudiencia())db.exec("ALTER TABLE sesiones ADD COLUMN audiencia TEXT NOT NULL DEFAULT 'local'")
 })
 crearTablaTokens(db)
 const uno=(sql,...args)=>db.prepare(sql).get(...args)
 const ejecutar=(sql,...args)=>db.prepare(sql).run(...args)
 const buscar=c=>uno('SELECT c.*,e.pausada FROM cuentas c LEFT JOIN estado_cuentas e USING(org) WHERE correo=?',c)
 const intentos=new Map()
 const ficticia=azar()
 let activos=0
 function limitar(id,max){
  const t=ahora()
  for(const [k,v] of intentos)if(v.fin<=t)intentos.delete(k)
  const v=intentos.get(id)??{n:0,fin:t+15*60000}
  if(++v.n>max)ocupado()
  intentos.set(id,v)
 }
 async function calcular(clave,sal){
  if(activos>=2)ocupado()
  activos++
  try{return await derivar(clave,sal,32,{N:131072,r:8,p:1,maxmem:160*1024*1024})}
  finally{activos--}
 }
 async function nueva(clave){
  if(!claveValida(clave))rechazar(400,'Usa entre 12 y 128 caracteres.')
  const sal=azar()
  return [sal,await calcular(clave,sal)]
 }
 function registrar(org,c,nombre,datos){
  ejecutar('INSERT INTO cuentas VALUES(?,?,?,?)',org,c,...datos)
  const ses=motor.sesion(org,org===propietario?'local':'invitado')
  ses.preferencias({...ses.preferencias(),nombre})
 }
 async function titular(email,clave){
  const c=correo(email)
  if(!valido(c)||uno('SELECT 1 FROM cuentas'))rechazar(400,'Correo inválido o propietario ya registrado.')
  const datos=await nueva(clave)
  transaccion(db,()=>registrar(propietario,c,'Propietario',datos))
 }
 function invitar(actor,email,recuperacion=false){
  if(actor!==propietario)rechazar(403,'Acceso denegado.')
  const c=correo(email),secreto=azar()
  return transaccion(db,()=>{
   const cuenta=buscar(c)
   if(!valido(c)||cuenta?.pausada||cuenta?.org===propietario||!!cuenta!==recuperacion)
    rechazar(400,'Revisa el correo y el tipo de enlace.')
   if(cuenta){
    ejecutar('DELETE FROM sesiones WHERE org=?',cuenta.org)
    revocarTokens(db,cuenta.org,ahora())
    ejecutar('UPDATE cuentas SET derivada=? WHERE org=?',randomBytes(32),cuenta.org)
   }
   ejecutar('DELETE FROM invitaciones WHERE correo=? OR vence<=?',c,ahora())
   ejecutar('INSERT INTO invitaciones VALUES(?,?,?,?)',hash(secreto),c,ahora()+72*hora,+recuperacion)
   return '/acceso#invitacion='+secreto
  })
 }
 async function activar({enlace,clave,nombre}){
  limitar('global',60)
  if(!token(enlace))invalido()
  const h=hash(enlace)
  const leer=()=>uno('SELECT * FROM invitaciones WHERE huella=? AND vence>?',h,ahora())
  if(!leer())invalido()
  const datos=await nueva(clave)
  transaccion(db,()=>{
   const i=leer()
   if(!i)invalido()
   if(i.recuperacion){
    const u=buscar(i.correo)
    if(!u||u.pausada||u.org===propietario)invalido()
    ejecutar('UPDATE cuentas SET sal=?,derivada=? WHERE org=?',...datos,u.org)
    ejecutar('DELETE FROM sesiones WHERE org=?',u.org)
   }else{
    if(typeof nombre!=='string'||!nombre.trim()||nombre.length>42)rechazar(400,'Escribe tu nombre.')
    registrar(motor.crearInvitado('Estudio privado'),i.correo,nombre.trim(),datos)
   }
   ejecutar('DELETE FROM invitaciones WHERE huella=?',h)
  })
 }
 async function entrar({correo:email,clave,recordar},audiencia='local'){
  const c=correo(email)
  limitar('global',60)
  limitar(hash(c),5)
  const u=buscar(c)
  const valor=await calcular(claveValida(clave)?clave:'',u?.sal??ficticia)
  const coincide=timingSafeEqual(valor,u?.derivada??Buffer.alloc(32))
  const secreto=azar(),duracion=recordar===true?30*24*hora:12*hora
  return transaccion(db,()=>{
   const actual=buscar(c)
   if(!coincide||!actual||actual.pausada||!claveValida(clave)||!timingSafeEqual(valor,actual.derivada))
    rechazar(401,'Correo o contraseña incorrectos.')
   intentos.delete(hash(c))
   ejecutar('DELETE FROM sesiones WHERE vence<=?',ahora())
   ejecutar('INSERT INTO sesiones VALUES(?,?,?,?)',hash(secreto),u.org,ahora()+duracion,audiencia)
   ejecutar('INSERT INTO estado_cuentas(org,ingreso) VALUES(?,?) ON CONFLICT(org) DO UPDATE SET ingreso=excluded.ingreso',u.org,ahora())
   return {secreto,segundos:recordar===true?duracion/1000:null}
  })
 }
 function identificar(s,audiencia='local'){
  return token(s)&&uno(`SELECT org FROM sesiones LEFT JOIN estado_cuentas USING(org)
   WHERE huella=? AND vence>? AND audiencia=? AND coalesce(pausada,0)=0`,hash(s),ahora(),audiencia)?.org
 }
 function salir(s,audiencia='local'){if(token(s))ejecutar('DELETE FROM sesiones WHERE huella=? AND audiencia=?',hash(s),audiencia)}
 return {titular,invitar,activar,entrar,identificar,salir}
}

export function cookie(segura,secreto,segundos){
 return (segura?'__Host-abvideos':'abvideos_local')+'='+secreto+'; HttpOnly; SameSite=Lax; Path=/'+
  (segura?'; Secure':'')+(segundos==null?'':'; Max-Age='+segundos)
}
