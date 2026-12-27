import {randomBytes,randomUUID} from 'node:crypto'
import {execFileSync} from 'node:child_process'
import {isDeepStrictEqual} from 'node:util'
import {cli,ejecutable,entorno} from '../infra/aws/cli.mjs'
import {aplicacion,regionPiloto} from '../infra/aws/previo.mjs'
import {verificarPreview,clavePublicable} from '../infra/aws/preview.mjs'
import {cliente} from '../infra/aws/piloto/sesion.js'

// Prueba real opcional. Requiere autorización para alta y limpieza, y Connect temporal.
const cuenta=process.env.ABVIDEOS_AWS_CUENTA
const rama='arn:aws:amplifygen3:'+regionPiloto+':'+cuenta+':app/'+aplicacion+'/environment/preview/branch/source-upload'
const usuarios=[]
const comprobarPermisos=process.argv[2]==='--permisos-con-limpieza'
// Para dos proyectos, registrar primero abv-<uuid>-a y -b en el panel (dominio example.com).
const marca=comprobarPermisos?randomUUID():process.env.ABVIDEOS_PRUEBA_UUID
let paso='validación del entorno'
function exigir(ok){if(!ok)throw Error('Respuesta inesperada')}
function administrar(accion,correo,clave){
 const args=['amplifygen3','backend','user',accion,'--branch-arn',rama,'--email',correo,'--output','json']
 if(accion==='create')args.push('--email-verified')
 if(accion==='delete')args.push('--yes')
 return execFileSync(ejecutable,args,{env:{...entorno(),AWS_MAX_ATTEMPTS:'1',CI:'true'},encoding:'utf8',
  windowsHide:true,timeout:30000,input:clave?clave+'\n':'',stdio:['pipe','pipe','pipe']})
}
function existe(correo){
 const {Items,Total}=JSON.parse(administrar('list',correo))
 exigir(Array.isArray(Items)&&Items.length===Number(Total))
 return Items.some(u=>(u.Email??u.email).toLowerCase()===correo)
}
async function probar(){
 exigir(comprobarPermisos||process.argv[2]==='--preview-con-limpieza')
 exigir(/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/.test(marca))
 verificarPreview(cuenta)
 const c=JSON.parse(cli('amplifygen3','backend','info','--app',aplicacion,'--env','preview','--output','json'))
 exigir(c.BranchArn===rama&&c.EnvironmentName==='preview'&&c.AppName===aplicacion)
 const url=c.BackendUrl.replace(/\/$/,'')
 exigir(/^https:\/\/source-upload-[a-z0-9]+--web-abraham-abvideos\.backend\.amplify\.app$/.test(url))
 const publica=c.PublishableKey||clavePublicable(rama)
 exigir(typeof publica==='string'&&publica.length>0)
 for(const alias of comprobarPermisos?['a']:['a','b']){
  const correo='abv-'+marca+'-'+alias+'@example.com'
  const password=randomBytes(34).toString('base64url')+'9!Aa'
  paso='comprobación previa '+alias
  exigir(!existe(correo))
  let politica=false
  const enviar=async(ruta,opciones)=>{
   const r=await fetch(ruta,opciones)
   if(ruta.startsWith(url+'/rest/abonos?')&&opciones.method==='POST'&&!r.ok){
    const detalle=await r.clone().text()
    politica=/42501|row.level security|permission denied/i.test(detalle)
   }
   return r
  }
  const u={alias,correo,api:cliente({url,publica},enviar),titulo:'Prueba privada '+alias+' '+marca}
  paso='alta '+alias
  usuarios.push(u)
  administrar('create',correo,password)
  u.creado=true
  paso='inicio de sesión '+alias
  exigir(await u.api.ingresar(correo,password,false)===correo)
  paso='comprobar perfil sin privilegios'
  exigir(await u.api.gestor()===false)
  if(comprobarPermisos){
   exigir(isDeepStrictEqual(await u.api.invitados(),[]))
   exigir(isDeepStrictEqual(await u.api.recientes(),[]))
   paso='abono sin permiso'
   let rechazado=false
   try{await u.api.abonar(correo,1,randomUUID())}
   catch(e){
    console.log('Estado HTTP del abono:',e.estado)
    rechazado=e.estado===403||e.estado===409&&politica
   }
   exigir(rechazado)
   exigir(isDeepStrictEqual(await u.api.recientes(),[]))
   console.log('Cuenta sin privilegios, sin datos de terceros y sin permiso de abono.')
   return
  }
  paso='invitación previa necesaria para guardar'
  exigir((await u.api.invitados()).some(i=>i.correo===correo&&!i.pausado))
  paso='biblioteca inicial '+alias
  exigir(isDeepStrictEqual(await u.api.listar(),[]))
  u.plan={ficha:{titulo:u.titulo,objetivo:'Prueba de privacidad'},escenas:[]}
  paso='guardado '+alias
  const resultado=await u.api.guardar(u.titulo,u.plan)
  exigir(resultado.length===1&&/^\d+$/.test(String(resultado[0].id)))
  u.id=resultado[0].id
  console.log(alias,'cuenta sintética, biblioteca inicial vacía y guardado correctos')
 }
 exigir(usuarios[0].id!==usuarios[1].id)
 for(const u of usuarios){
  const otro=usuarios.find(v=>v!==u)
  paso='lista privada '+u.alias
  const lista=await u.api.listar()
  exigir(lista.length===1&&lista[0].id===u.id&&lista[0].titulo===u.titulo)
  paso='lectura propia '+u.alias
  exigir(isDeepStrictEqual(await u.api.leer(u.id),[{plan:u.plan}]))
  paso='aislamiento por ID '+u.alias
  exigir(isDeepStrictEqual(await u.api.leer(otro.id),[]))
  console.log(u.alias,'solo un proyecto propio, contenido correcto y cero filas del otro usuario')
 }
}
try{await probar()}catch(e){
 console.error('Falló',paso,e.estado??e.status??'',String(e.stderr).includes('Connect')?'Connect denegado':'')
 process.exitCode=1
}finally{
 for(const u of usuarios){
  try{
   if(!u.creado&&existe(u.correo))throw Error()
   if(u.creado){
    administrar('delete',u.correo)
    exigir(!existe(u.correo))
    console.log(u.alias,'baja verificada')
   }
  }catch{
   console.error('Revisar limpieza de cuenta sintética',u.correo)
   process.exitCode=1
  }
 }
}
