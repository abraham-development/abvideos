import {createHash,randomBytes,randomUUID} from 'node:crypto'
import {transaccion} from '../motor/base.mjs'

const dia=24*3600000
const plazo=60000
const maximo=60
const hash=s=>createHash('sha256').update(s).digest('hex')
const formato=/^abv_[A-Za-z0-9_-]{43}$/
function rechazar(estado,mensaje){throw Object.assign(Error(mensaje),{estado})}

export function crearTablaTokens(db){
 db.exec(`CREATE TABLE IF NOT EXISTS tokens_mcp(
  id TEXT PRIMARY KEY,
  org TEXT NOT NULL REFERENCES cuentas,
  huella TEXT NOT NULL UNIQUE,
  nombre TEXT NOT NULL,
  creado INTEGER NOT NULL,
  vence INTEGER NOT NULL,
  usado INTEGER,
  revocado INTEGER,
  ventana INTEGER,
  peticiones INTEGER NOT NULL DEFAULT 0
 ) STRICT;
 CREATE INDEX IF NOT EXISTS tokens_mcp_cuenta ON tokens_mcp(org)`)
}
export function revocarTokens(db,org,fecha){
 db.prepare('UPDATE tokens_mcp SET revocado=? WHERE org=? AND revocado IS NULL').run(fecha,org)
}

export function tokensMcp(db,ahora){
 const buscar=db.prepare(`SELECT t.* FROM tokens_mcp t JOIN cuentas c USING(org) LEFT JOIN estado_cuentas e USING(org)
  WHERE t.huella=? AND t.revocado IS NULL AND t.vence>? AND coalesce(e.pausada,0)=0`)
 const listar=db.prepare(`SELECT id,nombre,creado,vence,usado
  FROM tokens_mcp WHERE org=? AND revocado IS NULL AND vence>? ORDER BY creado DESC,id`)
 function vigente(s){
  if(typeof s!=='string'||!formato.test(s))return null
  return buscar.get(hash(s),ahora())??null
 }
 function gastar(s){
  return transaccion(db,()=>{
   const t=vigente(s)
   if(!t)rechazar(401,'Token inválido o vencido.')
   const momento=ahora()
   const inicio=t.ventana!==null&&momento<t.ventana+plazo?t.ventana:momento
   const n=inicio===t.ventana?t.peticiones+1:1
   if(n>maximo)rechazar(429,'Límite de solicitudes alcanzado. Reintenta en un minuto.')
   db.prepare('UPDATE tokens_mcp SET usado=?,ventana=?,peticiones=? WHERE id=?').run(momento,inicio,n,t.id)
   return t.org
  })
 }
 function gestionar(org,{accion,nombre,dias=30,id}){
  if(accion==='listar')return {tokens:listar.all(org,ahora())}
  if(accion==='revocar'){
   const r=db.prepare('UPDATE tokens_mcp SET revocado=? WHERE org=? AND id=? AND revocado IS NULL')
    .run(ahora(),org,typeof id==='string'?id:'')
   if(!r.changes)rechazar(404,'Token inexistente.')
   return {ok:true}
  }
  if(accion!=='crear')rechazar(400,'Acción inválida.')
  const titulo=typeof nombre==='string'?nombre.trim():''
  if(!titulo||titulo.length>60||/[\u0000-\u001f\u007f]/.test(titulo))rechazar(400,'Escribe un nombre de hasta 60 caracteres.')
  if(![7,30,90].includes(dias))rechazar(400,'Elige una vigencia de 7, 30 o 90 días.')
  return transaccion(db,()=>{
   const creado=ahora()
   if(listar.all(org,creado).length>=5)rechazar(409,'Revoca un token para crear otro. Puedes tener hasta cinco activos.')
   const id=randomUUID(),token='abv_'+randomBytes(32).toString('base64url'),vence=creado+dias*dia
   db.prepare('INSERT INTO tokens_mcp(id,org,huella,nombre,creado,vence) VALUES(?,?,?,?,?,?)').run(id,org,hash(token),titulo,creado,vence)
   return {id,token,vence}
  })
 }
 return {gestionar,vigente,gastar}
}
