import {createHash} from 'node:crypto'
import {exigir} from '../motor/base.mjs'
import {tamanoBloque} from './public/subida.js'

// Una instancia por cuenta. El importador conserva su reserva, hash y archivo
// temporal entre peticiones y confirma cada bloque después de escribirlo.
export function receptorBloques(importar){
 let actual,ocupado=false,reloj
 function cerrar(){
  clearTimeout(reloj)
  actual?.siguiente.resolve(null)
  actual=null
 }
 async function* flujo(carga){
  while(carga.recibidos<carga.total){
   const bloque=await carga.siguiente.promise
   if(!bloque)throw Error('La carga venció.')
   carga.siguiente=Promise.withResolvers()
   yield bloque.bytes
   carga.recibidos+=bloque.bytes.length
   if(carga.recibidos<carga.total)bloque.confirmar({recibidos:carga.recibidos})
  }
 }
 async function recibir(req,q,datos,vigente){
  if(ocupado)throw Object.assign(Error('La cuenta está procesando otro bloque.'),{estado:409})
  const id=q.get('carga'),inicio=Number(q.get('inicio')),total=Number(q.get('total'))
  exigir(/^[a-f0-9-]{36}$/.test(id)&&Number.isSafeInteger(total)&&total>0&&
   q.has('inicio')&&Number.isSafeInteger(inicio)&&inicio>=0&&inicio<total&&inicio%tamanoBloque===0,
   'Posición de carga inválida.')
  const cantidad=Math.min(total-inicio,tamanoBloque)
  exigir(Number(req.headers['content-length'])===cantidad,'Tamaño de bloque incorrecto.')
  ocupado=true
  clearTimeout(reloj)
  try{
   const partes=[]
   for await(const parte of req)partes.push(parte)
   const bytes=Buffer.concat(partes)
   exigir(bytes.length===cantidad&&req.complete&&vigente(),'Bloque incompleto o sesión vencida.')
   const hash=createHash('sha256').update(bytes).digest('hex')
   if(actual?.id!==id){
    exigir(inicio===0,'La carga venció. Selecciona el archivo de nuevo.')
    if(actual&&!actual.resultado)throw Error('Hay otra carga en curso. Si se interrumpió, espera diez minutos antes de iniciar otra.')
    const carga={id,total,...datos,recibidos:0,siguiente:Promise.withResolvers(),vigente}
    const entrada=flujo(carga)
    entrada.headers={'content-length':String(total)}
    carga.fin=importar(entrada,datos,()=>carga.vigente())
    actual=carga
   }
   const c=actual
   exigir(c.total===total&&c.nombre===datos.nombre&&c.proyecto===datos.proyecto,'La carga pertenece a otro archivo.')
   if(c.ultimo?.inicio===inicio){
    exigir(c.ultimo.hash===hash,'El bloque reenviado tiene otro contenido.')
    return c.ultimo.respuesta
   }
   exigir(inicio===c.recibidos&&!c.resultado,'Bloque fuera de orden.')
   c.vigente=vigente
   const confirmacion=Promise.withResolvers()
   c.siguiente.resolve({bytes,confirmar:confirmacion.resolve})
   try{
    const respuesta=await Promise.race([c.fin,confirmacion.promise])
    c.ultimo={inicio,hash,respuesta}
    if(respuesta.recurso)c.resultado=respuesta
    return respuesta
   }catch(error){cerrar();throw error}
  }finally{
   ocupado=false
   if(actual)reloj=setTimeout(cerrar,10*60000).unref()
  }
 }
 return {recibir,cerrar}
}
