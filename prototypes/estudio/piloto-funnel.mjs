import {randomUUID} from 'node:crypto'
import {once} from 'node:events'
import {resolve} from 'node:path'
import {createInterface} from 'node:readline/promises'
import {Writable} from 'node:stream'
import {configurarOrigen} from './origen.mjs'

export const usuariosPiloto=['titular@example.test','invitado-a@example.test','invitado-b@example.test']

export async function iniciarPiloto({origen,claves}){
 const publica=configurarOrigen(origen)
 if(!publica)throw Error('Indica el origen HTTPS exacto del ensayo.')
 if(!Array.isArray(claves)||claves.length!==usuariosPiloto.length||
  new Set(claves).size!==claves.length||claves.some(c=>typeof c!=='string'||[...c].length<12||c.length>128))
  throw Error('Usa tres contraseñas ficticias distintas, de 12 a 128 caracteres.')
 if(process.env.ABVIDEOS_PILOTO_ID!==undefined)throw Error('Inicia el piloto en un proceso dedicado.')
 const lab='funnel-'+randomUUID()
 process.env.ABVIDEOS_PILOTO_ID=lab
 const [{iniciar},{sesionLocal},{cuentas},{dir}]=await Promise.all([
  import('./servidor.mjs'),import('./sesion-local.mjs'),import('./cuentas.mjs'),import('../faro/pintar.mjs')
 ])
 if(dir!==resolve(import.meta.dirname,'../../.tools',lab))throw Error('Los medios del piloto no están aislados.')
 const local=sesionLocal(lab,true)
 try{
  const c=cuentas(local)
  await c.titular(usuariosPiloto[0],claves[0])
  for(let i=1;i<usuariosPiloto.length;i++){
   const enlace=c.invitar(local.org,usuariosPiloto[i]).split('=')[1]
   await c.activar({enlace,nombre:'Invitado de prueba '+i,clave:claves[i]})
  }
 }finally{
  local.cola.cerrar();local.prov.cerrar();local.motor.cerrar()
 }
 const server=iniciar(lab,0,null,null,{servidor:true,urlPublica:publica.origin,envLimites:{}})
 await once(server,'listening')
 return {server,lab,medios:dir}
}

if(import.meta.main){
 if(process.argv.length!==3||!process.stdin.isTTY||!process.stdout.isTTY){
  console.error('Ejecuta en una terminal interactiva: node prototypes/estudio/piloto-funnel.mjs <origen HTTPS>')
  process.exitCode=1
 }else{
  const rl=createInterface({input:process.stdin,output:new Writable({write(_d,_t,fin){fin()}}),
   terminal:true,historySize:0})
  try{
   const origen=process.argv[2]
   if(!configurarOrigen(origen))throw Error()
   const claves=[]
   for(const correo of usuariosPiloto){
    process.stdout.write('Contraseña ficticia y oculta para '+correo+': ')
    claves.push(await rl.question(''))
    process.stdout.write('\n')
   }
   rl.close()
   const {server,lab}=await iniciarPiloto({origen,claves})
   console.log('Laboratorio temporal '+lab+' en el puerto '+server.address().port+'. Ctrl+C para cerrar el laboratorio.')
   const cerrar=()=>{server.close();server.closeAllConnections()}
   process.once('SIGINT',cerrar)
   process.once('SIGTERM',cerrar)
  }catch{
   console.error('No se pudo abrir el laboratorio local. Revisa el origen y las tres contraseñas ficticias.')
   process.exitCode=1
  }finally{rl.close()}
 }
}
