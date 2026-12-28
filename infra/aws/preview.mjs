import {randomBytes,createCipheriv} from 'node:crypto'
import {mkdirSync,mkdtempSync,readFileSync,writeFileSync,lstatSync,readdirSync} from 'node:fs'
import {resolve} from 'node:path'
import {execFileSync} from 'node:child_process'
import {cli,ejecutable,entorno} from './cli.mjs'
import {prepararRegistro} from './registro.mjs'
import {aplicacion,regionPiloto,etiquetas} from './previo.mjs'
import {validarActivo} from './paquete.mjs'
import {prepararBackend} from './piloto.mjs'

const base=resolve(import.meta.dirname,'../../.tools/aws')
const estudio=resolve(import.meta.dirname,'../../prototypes/estudio/public')
const web=resolve(import.meta.dirname,'preview')
const claveRuta=resolve(base,'acceso-preview.abv')
function leer(dir,f){
 const ruta=resolve(dir,f)
 if(!lstatSync(ruta).isFile())throw Error('Archivo inesperado')
 return readFileSync(ruta,'utf8')
}
export function paquetePrueba(clave,conexion){
 mkdirSync(base,{recursive:true})
 const raiz=mkdtempSync(resolve(base,'piloto-')),salida=resolve(raiz,'public')
 mkdirSync(salida)
 const modulos={}
 if(conexion)return prepararBackend(salida,conexion)
 for(const f of ['plantillas.js','modelo.js','tarifas.js','produccion.js','plan.js']){
  const fuente=leer(f==='plan.js'?web:estudio,f)
  validarActivo(f==='plan.js'?'/app.js':'/'+f,fuente)
  modulos[f]=fuente
 }
 const iv=randomBytes(12),c=createCipheriv('aes-256-gcm',clave,iv)
 const bin=Buffer.concat([iv,c.update(JSON.stringify(modulos),'utf8'),c.final(),c.getAuthTag()])
 writeFileSync(resolve(salida,'estudio.bin'),bin)
 for(const f of ['index.html','estudio.css','acceso.js','logo.svg']){
  const fuente=leer(f==='logo.svg'?estudio:web,f)
  validarActivo(f==='acceso.js'?'/app.js':'/'+f,fuente)
  writeFileSync(resolve(salida,f),fuente)
 }
 return salida
}
export function clavePublicable(rama,ejecutar=cli){
 const consultar=(op,...args)=>JSON.parse(ejecutar('amplifygen3','backend','publishable-key',op,
  '--branch-arn',rama,...args,'--output','json'))
 const activas=consultar('list').ApiKeys.filter(k=>k.Status==='ACTIVE')
 if(activas.length!==1||!activas[0].ApiKeyId||activas[0].Deployed===false)
  throw Error('No se identifica una única clave publicable de prueba.')
 const id=activas[0].ApiKeyId
 const detalle=consultar('get','--id',id)
 if(detalle.ApiKeyId!==id||detalle.Status!=='ACTIVE')throw Error('Cambió la clave de preview.')
 return detalle.ApiKey
}
const direccion='https://preview-b23q--web-abraham-abvideos.amplify.app/'
// Compara lo que recibe un navegador, con y sin compresión, con lo que se envió.
export async function verificarPublicado(salida,pedir=fetch,esperar=5000){
 let distintos=[]
 for(let i=0;i<8;i++){
  if(i)await new Promise(r=>setTimeout(r,esperar))
  distintos=[]
  for(const f of readdirSync(salida))for(const enc of ['identity','gzip, deflate, br, zstd','gzip, deflate, br']){
   const r=await pedir(direccion+(f==='index.html'?'':f),{headers:{'accept-encoding':enc}})
   if(!r.ok||await r.text()!==readFileSync(resolve(salida,f),'utf8'))distintos.push(f+' ('+enc+')')
  }
  if(!distintos.length)return
 }
 throw Error('La web publicada no coincide con el paquete: '+distintos.join(', '))
}
export function verificarPreview(cuenta){
 const opciones=['--region',regionPiloto,'--output','json','--no-cli-pager']
 const identidad=JSON.parse(cli('sts','get-caller-identity',...opciones))
 const alta=prepararRegistro(cuenta,identidad)
 const env=JSON.parse(cli('amplifygen3','env','get','--app',aplicacion,'--env','preview',...opciones))
 if(env.EnvironmentArn!=='arn:aws:amplifygen3:'+regionPiloto+':'+cuenta+':app/'+aplicacion+'/environment/preview'||
  env.Type!=='PREVIEW'||env.EnvironmentRolePermissionMode!=='SCOPED'||
  env.EnvironmentRoleArn!==alta.DefaultEnvironmentsConfiguration[0].EnvironmentPermissionsConfig.ExecutionRoleArn)
  throw Error('Entorno o rol inesperado')
}
if(import.meta.main){
 try{
  verificarPreview(process.env.ABVIDEOS_AWS_CUENTA)
  console.log('Sesión de abraham_1 con rol de despliegue, aplicación y preview SCOPED verificados.')
  if(['desplegar','activar','publicar-acceso'].includes(process.argv[2])){
   const modo=process.argv[2]
   const datos=JSON.parse(cli('amplifygen3','env','get','--app',aplicacion,'--env','preview','--output','json'))
   if(modo==='desplegar')throw Error('Usa activar o publicar-acceso para conservar las migraciones.')
   const conexion=modo==='publicar-acceso'?JSON.parse(cli('amplifygen3','backend','info','--env','preview','--app',aplicacion,'--output','json')):null
   if(conexion&&conexion.BranchArn!==datos.EnvironmentArn+'/branch/source-upload')throw Error('Rama de prueba inesperada.')
   if(conexion&&!conexion.PublishableKey&&!conexion.PublishableKeyId)
    conexion.PublishableKey=clavePublicable(conexion.BranchArn)
   if(modo==='activar'&&datos.Backend?.Auth)throw Error('Ya hay una configuración de acceso activa.')
   if(!conexion&&!lstatSync(claveRuta).isFile())throw Error('Acceso inválido')
   const salida=paquetePrueba(conexion?null:readFileSync(claveRuta),conexion)
   if(!conexion)prepararBackend(salida,null)
   console.log('Paquete aislado:',salida)
   const env={...entorno(),AWS_MAX_ATTEMPTS:'1',CI:'true'}
   console.log(execFileSync(ejecutable,['amplifygen3','deploy','--app',aplicacion,'--env','preview',
    '--region',regionPiloto,'--prebuilt','public','--tags','Project='+etiquetas.Project,'--no-cli-pager'],
    {cwd:resolve(salida,'..'),env,encoding:'utf8',timeout:300000,windowsHide:true,stdio:['ignore','pipe','pipe']}))
   if(conexion){
    await verificarPublicado(salida)
    console.log('Contenido publicado idéntico al paquete, con y sin compresión.')
   }
  }
 }catch(e){
  console.error(String(e.stderr||e.stdout||e.message).replace(/https?:\S+/g,'[URL omitida]').slice(-900))
  process.exitCode=1
 }
}
