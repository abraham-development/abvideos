import {aplicacion,comprobarRecurso,comprobarSesion,etiquetas,sufijo,existeAplicacion,regionPiloto} from './previo.mjs'
import {cli,ejecutable,entorno} from './cli.mjs'
import {execFileSync} from 'node:child_process'
import {dirname,resolve} from 'node:path'
import {mkdirSync,mkdtempSync,copyFileSync} from 'node:fs'

// Solo prepara CreateApp. No sube código ni crea roles o despliegues.
export function prepararRegistro(cuenta,identidad){
 comprobarSesion(cuenta,identidad)
 comprobarRecurso(aplicacion,etiquetas)
 return {
  AppName:aplicacion,
  Tags:{...etiquetas},
  DefaultEnvironmentsConfiguration:['preview','production'].map(ambiente=>({
   EnvironmentType:ambiente.toUpperCase(),
   EnvironmentPermissionsConfig:{
    ExecutionRoleArn:'arn:aws:iam::'+cuenta+':role/web-'+ambiente+sufijo,
    PermissionMode:'SCOPED'
   }
  }))
 }
}

// El comando de alto nivel "create" aprovisiona roles. Usar el modelo oficial
// incluido en la CLI para invocar CreateApp directamente con los roles existentes.
function api(solicitud,validar){
 cli('--version')
 const env=entorno()
 const fecha='2025-09-18'
 const origen=resolve(dirname(ejecutable),'awscli/botocore/data/amplifygen3',fecha)
 env.AWS_DATA_PATH=mkdtempSync(resolve(env.HOME,'modelo-'))
 const destino=resolve(env.AWS_DATA_PATH,'abvideos',fecha)
 mkdirSync(destino,{recursive:true})
 for(const archivo of ['service-2.json','endpoint-rule-set-1.json'])
  copyFileSync(resolve(origen,archivo),resolve(destino,archivo))
 env.AWS_MAX_ATTEMPTS='1'
 return JSON.parse(execFileSync(ejecutable,['abvideos','create-app','--region',regionPiloto,
  '--cli-input-json',JSON.stringify(solicitud),'--output','json','--no-cli-pager',
  ...(validar?['--generate-cli-skeleton','output']:[])],
  {env,encoding:'utf8',timeout:30000,windowsHide:true,stdio:['ignore','pipe','pipe']}))
}

if(import.meta.main){
 try{
  const modo=process.argv[2]
  if(!['validar','registrar'].includes(modo))throw Error('Modo inválido')
  const prueba=modo==='validar'
  const cuenta=prueba?'000000003687':process.env.ABVIDEOS_AWS_CUENTA
  const identidad=prueba?{Account:cuenta,Arn:'arn:aws:sts::'+cuenta+':assumed-role/despliegue'+sufijo+'/abraham_1'}:
   JSON.parse(cli('sts','get-caller-identity','--output','json','--region',regionPiloto))
  const solicitud=prepararRegistro(cuenta,identidad)
  if(!prueba&&existeAplicacion())console.log('La aplicación ya existe. Sin cambios.')
  else{
   const resultado=api(solicitud,prueba)
   if(!prueba&&resultado.AppArn!=='arn:aws:amplifygen3:'+regionPiloto+':'+cuenta+':app/'+aplicacion)
    throw Error('ARN inesperado. Revisar el registro.')
   console.log(prueba?'Solicitud validada localmente.':'Registro confirmado por Amplify. Sin despliegues.')
  }
 }catch(e){
  console.error((e.stderr||e.message).toString().slice(0,450))
  process.exitCode=1
 }
}
