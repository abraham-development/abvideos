import {createInterface} from 'node:readline/promises'
import {Writable} from 'node:stream'
import {cuentas} from './cuentas.mjs'
import {sesionLocal} from './sesion-local.mjs'

if(import.meta.main){
 if(process.argv.length!==2||!process.stdin.isTTY||!process.stdout.isTTY){
  console.error('Ejecuta el comando en una terminal interactiva sin argumentos.')
  process.exitCode=1
 }else{
  const salida=new Writable({write(_datos,_tipo,fin){fin()}})
  const rl=createInterface({input:process.stdin,output:salida,terminal:true,historySize:0})
  const pedir=async texto=>{
   process.stdout.write(texto)
   const valor=await rl.question('')
   process.stdout.write('\n')
   return valor
  }
  rl.on('SIGINT',()=>rl.close())
  try{
   const correo=await pedir('Correo del propietario (oculto): ')
   const clave=await pedir('Contraseña de 12 a 128 caracteres (oculta): ')
   if(clave!==await pedir('Confirma la contraseña (oculta): '))throw Error()
   const local=sesionLocal('servidor',true)
   try{
    await cuentas(local).titular(correo,clave)
    console.log('Propietario creado. Inicia el modo servidor y abre /acceso.')
   }finally{local.cola.cerrar();local.prov.cerrar();local.motor.cerrar()}
  }catch(e){
   console.error(e.estado?e.message:'No se creó la cuenta. Revisa los datos y la confirmación.')
   process.exitCode=1
  }finally{rl.close()}
 }
}
