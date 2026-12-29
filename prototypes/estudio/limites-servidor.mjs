import {statfsSync,statSync} from 'node:fs'
import {path} from '../faro/escenas.mjs'

const MB=1000000,GB=1000*MB
function entero(v,predeterminado,nombre,minimo){
 if(v===undefined)return predeterminado
 if(!/^\d+$/.test(String(v))||!Number.isSafeInteger(+v)||+v<minimo)throw Error('Valor inválido para '+nombre+'.')
 return +v
}

export function configuracionLimites(env){
 return {
  cuota:entero(env.ABVIDEOS_CUOTA_BYTES,5*GB,'ABVIDEOS_CUOTA_BYTES',1),
  archivo:entero(env.ABVIDEOS_ARCHIVO_BYTES,500*MB,'ABVIDEOS_ARCHIVO_BYTES',1),
  cola:entero(env.ABVIDEOS_COLA_MAXIMA,2,'ABVIDEOS_COLA_MAXIMA',1),
  disco:entero(env.ABVIDEOS_DISCO_MINIMO_BYTES,20*GB,'ABVIDEOS_DISCO_MINIMO_BYTES',0)
 }
}

export function trabajosMedios(db,org){
 return db.prepare(`SELECT trabajo,estado,'web-' prefijo FROM renders WHERE org=?
   UNION ALL SELECT trabajo,estado,'montaje-' FROM montajes_render WHERE org=?
   UNION ALL SELECT trabajo,estado,'ensayo-editor-' FROM ensayos_editor WHERE org=?`).all(org,org,org)
}

export function bytesMedios(db,org,trabajos=trabajosMedios(db,org)){
 const archivos=new Set(db.prepare('SELECT DISTINCT archivo FROM recursos_proyecto WHERE org=?').all(org).map(r=>r.archivo))
 for(const {trabajo,prefijo} of trabajos){
  const extensiones=prefijo==='ensayo-editor-'?['.mp4','-variante.mp4','-centro.wav','-lados.wav']:['.mp4','.srt']
  for(const ext of extensiones)archivos.add(prefijo+trabajo+ext)
 }
 let bytes=0
 for(const archivo of archivos)bytes+=statSync(path(archivo),{throwIfNoEntry:false})?.size??0
 return bytes
}

function libresLocales(){
 const {bavail,bsize}=statfsSync(path('recursos'),{bigint:true})
 return bavail*bsize
}
function denegar(estado,mensaje){throw Object.assign(Error(mensaje),{estado})}

export function limitesServidor(db,propietario,config,libres=libresLocales){
 const subidas=new Set()
 function disco(n=0){
  let quedan
  try{quedan=BigInt(libres())}catch{denegar(503,'No se pudo consultar el espacio del disco.')}
  const reservado=[...subidas].reduce((total,r)=>total+r.pendiente,0)
  if(quedan<BigInt(config.disco)+BigInt(reservado)+BigInt(n))
   denegar(507,'El servidor necesita más espacio libre para guardar medios.')
 }
 function cuota(org,n){
  if(org===propietario)return
  const reservado=[...subidas].reduce((total,r)=>total+(r.org===org?r.total:0),0)
  if(bytesMedios(db,org)+reservado+n>config.cuota)
   denegar(507,'Esta cuenta no tiene espacio suficiente para guardar el archivo.')
 }
 function trabajo(org){
  disco()
  if(org===propietario)return
  cuota(org,1)
  const espera=db.prepare(`SELECT (SELECT count(*) FROM renders WHERE org=? AND estado='espera')
   +(SELECT count(*) FROM montajes_render WHERE org=? AND estado='espera')
   +(SELECT count(*) FROM ensayos_editor WHERE org=? AND estado='espera') n`).get(org,org,org).n
  if(espera>=config.cola)denegar(429,'La cuenta alcanzó el límite de trabajos en espera.')
 }
 function comprobarArchivo(n,maximo){
  if(n>maximo)denegar(413,'El archivo supera el máximo de '+maximo.toLocaleString('es-PE')+' bytes.')
 }
 function subida(org,longitud,maximo){
  const tope=Math.min(config.archivo,maximo)
  if(longitud!==undefined&&!/^\d+$/.test(longitud))denegar(400,'El tamaño del archivo no es válido.')
  const declarado=Number(longitud??0)
  comprobarArchivo(declarado,tope)
  cuota(org,declarado||1)
  disco(declarado||1)
  const reserva={org,total:declarado,pendiente:declarado}
  subidas.add(reserva)
  return {
   antes(total){
    comprobarArchivo(total,tope)
    const adicional=Math.max(0,total-reserva.total)
    if(adicional)cuota(org,adicional)
    disco(adicional)
    reserva.total+=adicional
    reserva.pendiente+=adicional
   },
   escrita(n){reserva.pendiente-=n},
   terminar(archivo,bytes){
    subidas.delete(reserva)
    if(!db.prepare('SELECT 1 FROM recursos_proyecto WHERE org=? AND archivo=? LIMIT 1').get(org,archivo))
     cuota(org,bytes)
    disco()
   },
   cerrar(){subidas.delete(reserva)}
  }
 }
 function guardarRecurso(org,archivo,bytes){
  const existe=db.prepare('SELECT 1 FROM recursos_proyecto WHERE org=? AND archivo=? LIMIT 1').get(org,archivo)
  if(!existe)cuota(org,bytes)
  disco(statSync(path(archivo),{throwIfNoEntry:false})?0:bytes)
 }
 function puedeProcesar(){
  try{disco();return true}catch(e){if([503,507].includes(e.estado))return false;throw e}
 }
 return {trabajo,subida,guardarRecurso,puedeProcesar,verificarDisco:disco}
}
