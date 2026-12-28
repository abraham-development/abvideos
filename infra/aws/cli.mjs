import {execFileSync} from 'node:child_process'
import {createHash} from 'node:crypto'
import {mkdirSync,readFileSync} from 'node:fs'
import {resolve} from 'node:path'

const base=resolve(import.meta.dirname,'../../.tools/aws')
const home=resolve(base,'sesion')
export const ejecutable=resolve(base,'cli-2.44.5/Amazon/AWSCLIV2/aws.exe')
const huella='cf27a0f59f3a2d96117f5c96235a27f7a1a9ce1228d745d347ebcc05986a24b4'

export function entorno(){
 const env={HOME:home,USERPROFILE:home,AWS_CONFIG_FILE:resolve(home,'config'),
  AWS_SHARED_CREDENTIALS_FILE:resolve(home,'credentials'),AWS_EC2_METADATA_DISABLED:'true',
  AWS_LOGIN_CACHE_DIRECTORY:resolve(home,'login-cache'),
  AWS_AMPLIFY_TELEMETRY:'0',AWS_PAGER:'',PAGER:'more.com',AWS_REGION:'us-east-1',
  TEMP:home,TMP:home,APPDATA:home,LOCALAPPDATA:home}
 for(const k of ['PATH','SystemRoot','WINDIR','ComSpec','PATHEXT','ProgramFiles'])
  if(process.env[k])env[k]=process.env[k]
 return env
}

function preparar(){
 if(createHash('sha256').update(readFileSync(ejecutable)).digest('hex')!==huella)
  throw Error('El ejecutable de AWS CLI no coincide con la versión revisada.')
 mkdirSync(home,{recursive:true})
}
export function cli(...args){
 preparar()
 return execFileSync(ejecutable,args,{env:entorno(),encoding:'utf8',timeout:30000,
  windowsHide:true,stdio:['ignore','pipe','pipe']}).trim()
}
if(import.meta.main){
 const orden=process.argv[2]
 if(orden==='login'){
  preparar()
  // La CLI muestra el enlace. El usuario lo abre en el perfil de Chrome elegido.
  // Conservamos el retorno automático a localhost sin lanzar el navegador por defecto.
  const env=entorno()
  env.BROWSER='node -p "process.argv[1]" %s'
  // --profile <nombre>: login separado en otro perfil local. El perfil por defecto
  // conserva role_arn/source_profile para asumir el rol de despliegue (ver previo.mjs).
  const args=['login','--region','us-east-1']
  if(process.argv[3]==='--profile'&&process.argv[4])args.push('--profile',process.argv[4])
  else if(process.argv[3])throw Error('Uso: login [--profile nombre].')
  execFileSync(ejecutable,args,{env,stdio:'inherit',windowsHide:true})
 }else if(!orden){
  console.log(cli('--version'))
  if(!cli('amplifygen3','create','help').includes('--name'))throw Error('Falta Amplify Gen 3')
  console.log('Amplify Gen 3 disponible.')
 }else throw Error('Solo se admite login o la comprobación sin argumentos.')
}
