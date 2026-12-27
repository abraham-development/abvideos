import {cli} from './cli.mjs'

export const sufijo='-abraham-abvideos'
export const rolDespliegue='despliegue'+sufijo
export const sesionDespliegue='abraham_1'
export const aplicacion='web'+sufijo
export const regionPiloto='us-east-1'
export const etiquetas=Object.freeze({Project:'abraham-abvideos'})
export function comprobarCuenta(esperada,actual){
 if(typeof esperada!=='string'||!/^\d{8}3687$/.test(esperada)||actual!==esperada)throw Error('No coincide la cuenta AWS autorizada.')
}
export function comprobarSesion(esperada,identidad){
 comprobarCuenta(esperada,identidad?.Account)
 const prefijo='arn:aws:sts::'+esperada+':assumed-role/'+rolDespliegue+'/'
 if(identidad.Arn!==prefijo+sesionDespliegue)
  throw Error('Se requiere una sesión temporal del rol de despliegue de ABVideos.')
}
export function comprobarRecurso(nombre,tags){
 if(!nombre.endsWith(sufijo)||Object.keys(tags).length!==1||tags.Project!==etiquetas.Project)
  throw Error('Revisar sufijo y etiqueta del recurso.')
}
export function existeAplicacion(ejecutar=cli){
 try{
  ejecutar('amplifygen3','app','get','--app',aplicacion,'--region',regionPiloto,'--output','json','--no-cli-pager')
  return true
 }catch(e){
  if(String(e.stderr).trim()==="App '"+aplicacion+"' not found.")return false
  // app get enumera todos los entornos incluso si solo se necesita preview.
  if(String(e.stderr).includes('not authorized to perform: amplifygen3:ListEnvironments')){
   const datos=JSON.parse(ejecutar('amplifygen3','env','get','--app',aplicacion,
    '--env','preview','--region',regionPiloto,'--output','json','--no-cli-pager'))
   if(datos.AppName===aplicacion&&datos.EnvironmentName==='preview'&&datos.Type==='PREVIEW')return true
  }
  throw e
 }
}
if(import.meta.main){
 try{
  console.log(cli('--version'))
  if(!process.env.ABVIDEOS_AWS_CUENTA)throw Error('Falta ABVIDEOS_AWS_CUENTA en el proceso local.')
  const opciones=['--region',regionPiloto,'--output','json','--no-cli-pager']
  const identidad=JSON.parse(cli('sts','get-caller-identity',...opciones))
  comprobarSesion(process.env.ABVIDEOS_AWS_CUENTA,identidad)
  console.log('Cuenta y rol de la CLI verificados.')
  if(existeAplicacion()){
   console.log('Aplicación encontrada. Verificar la consola y el plan antes de desplegar.')
  }else{
   console.log('Conexión con Amplify Gen 3 verificada. La aplicación aún no existe.')
   process.exitCode=2
  }
 }catch(e){
  console.error(e.code==='ENOENT'?'Falta AWS CLI local.':!process.env.ABVIDEOS_AWS_CUENTA?
   'Falta ABVIDEOS_AWS_CUENTA en el proceso local.':/NoCredentials/.test(e.stderr??'')?
   'La CLI local aún no tiene sesión.':'No se pudo verificar la sesión o consultar la aplicación. Puede que aún no exista. Despliegue bloqueado.')
  process.exitCode=1
 }
}
