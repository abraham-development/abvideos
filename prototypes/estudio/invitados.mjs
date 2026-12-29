import {statSync} from 'node:fs'
import {path} from '../faro/escenas.mjs'
import {transaccion} from '../motor/base.mjs'

const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/
function error(mensaje,estado=400){throw Object.assign(Error(mensaje),{estado})}

export function administrarInvitados({db,motor,org:propietario},ahora){
 const filas=(sql,...args)=>db.prepare(sql).all(...args)
 const ejecutar=(sql,...args)=>db.prepare(sql).run(...args)
 const sesion=org=>motor.sesion(org,'invitado')
 function resumen({org,correo,ingreso,pausada,recuperando}){
  const archivos=new Set(filas('SELECT DISTINCT archivo FROM recursos_proyecto WHERE org=?',org).map(r=>r.archivo))
  const trabajos=filas(`SELECT trabajo,estado,'web-' prefijo FROM renders WHERE org=?
   UNION ALL SELECT trabajo,estado,'montaje-' FROM montajes_render WHERE org=?
   UNION ALL SELECT trabajo,estado,'ensayo-editor-' FROM ensayos_editor WHERE org=?`,org,org,org)
  let pendientes=0
  for(const {trabajo,estado,prefijo} of trabajos){
   if(['espera','montaje','procesando'].includes(estado))pendientes++
   const extensiones=prefijo==='ensayo-editor-'?['.mp4','-variante.mp4','-centro.wav','-lados.wav']:['.mp4','.srt']
   for(const ext of extensiones)archivos.add(prefijo+trabajo+ext)
  }
  let bytes=0
  for(const archivo of archivos)bytes+=statSync(path(archivo),{throwIfNoEntry:false})?.size??0
  const {disponible,reservado,consumido}=sesion(org).saldo()
  return {org,correo,ingreso,pausada:!!pausada,recuperando:!!recuperando,bytes,pendientes,
   trabajos:trabajos.length,disponible,reservado,consumido}
 }
 function listar(){
  const invitados=filas(`SELECT c.org,c.correo,e.ingreso,e.pausada,i.huella IS NOT NULL recuperando
   FROM cuentas c LEFT JOIN estado_cuentas e USING(org) LEFT JOIN invitaciones i USING(correo)
   WHERE c.org<>? ORDER BY c.correo`,propietario).map(resumen)
  const enlaces=filas('SELECT correo,vence FROM invitaciones WHERE recuperacion=0 ORDER BY vence DESC')
  const abonos=filas('SELECT correo,cantidad,fecha FROM abonos JOIN cuentas USING(org) ORDER BY abonos.rowid DESC LIMIT 10')
  return {invitados,enlaces,abonos}
 }
 function pausa(org,pausada){
  ejecutar('INSERT INTO estado_cuentas(org,pausada) VALUES(?,?) ON CONFLICT(org) DO UPDATE SET pausada=excluded.pausada',org,+pausada)
  if(!pausada)return
  ejecutar('DELETE FROM sesiones WHERE org=?',org)
  // No habrá tokens MCP hasta la fase 5. Revocar también el control compartido.
  ejecutar("UPDATE produccion SET acceso=0,limite=NULL,solicitado=0,pausa='',aprobado_por=NULL,aprobado_en=NULL,vence=NULL WHERE org=?",org)
  const ses=sesion(org)
  for(const {trabajo} of filas("SELECT trabajo FROM renders WHERE org=? AND estado='espera'",org))
   ses.cancelar(trabajo)
  for(const tabla of ['renders','montajes_render'])
   ejecutar("UPDATE "+tabla+" SET estado='cancelado',fase='Cuenta pausada' WHERE org=? AND estado='espera'",org)
  ejecutar("UPDATE ensayos_editor SET estado='fallido' WHERE org=? AND estado='espera'",org)
 }
 return (actor,{accion,org,cantidad,operacion})=>{
  if(actor!==propietario)error('Acceso denegado.',403)
  if(accion==='listar')return listar()
  return transaccion(db,()=>{
   if(typeof org!=='string'||org===propietario)error('Invitado inválido.')
   const [u]=filas('SELECT pausada FROM cuentas LEFT JOIN estado_cuentas USING(org) WHERE org=?',org)
   if(!u)error('Invitado inexistente.')
   if(accion==='pausar'||accion==='reanudar')pausa(org,accion==='pausar')
   else if(accion==='abonar'){
    if(typeof operacion!=='string'||!uuid.test(operacion)||!Number.isSafeInteger(cantidad)||cantidad<1||cantidad>1000000)
     error('Usa una operación válida y entre 1 y 1 000 000 créditos enteros.')
    const [previo]=filas('SELECT org,cantidad FROM abonos WHERE operacion=?',operacion)
    if(previo){
     if(previo.org!==org||previo.cantidad!==cantidad)error('La operación ya se usó con otros datos.',409)
     return {repetida:true}
    }
    if(u.pausada)error('Reanuda el acceso antes de abonar.')
    ejecutar('INSERT INTO abonos VALUES(?,?,?,?)',operacion,org,cantidad,ahora())
   }else error('Acción inválida.')
   return {ok:true}
  })
 }
}
