// Uso operativo desde la raíz, solo con autorización y permiso temporal en preview.
import {randomBytes} from 'node:crypto'
import {execFileSync} from 'node:child_process'
import {createInterface} from 'node:readline/promises'
import {verificarPreview} from './preview.mjs'
import {ejecutable,entorno} from './cli.mjs'
import {aplicacion,regionPiloto} from './previo.mjs'

if(import.meta.main){
 const cuenta=process.env.ABVIDEOS_AWS_CUENTA
 const entrada=createInterface({input:process.stdin,output:process.stdout})
 try{
  if(process.argv[2]!=='--preview'||!process.stdin.isTTY)throw Error()
  verificarPreview(cuenta)
  const rama='arn:aws:amplifygen3:'+regionPiloto+':'+cuenta+':app/'+aplicacion+'/environment/preview/branch/source-upload'
  const correo=(await entrada.question('Correo registrado en el panel de pruebas: ')).trim().toLowerCase()
  if(correo.length>254||!/^[a-z0-9._%+-]+@[a-z0-9.-]+[.][a-z]{2,}$/.test(correo))throw Error()
  const ejecutar=(accion,clave)=>JSON.parse(execFileSync(ejecutable,[
   'amplifygen3','backend','user',accion,'--branch-arn',rama,'--email',correo,
   ...(accion==='create'?['--email-verified']:[]),'--output','json'
  ],{env:{...entorno(),AWS_MAX_ATTEMPTS:'1',CI:'true'},encoding:'utf8',windowsHide:true,
   timeout:30000,input:clave?clave+'\n':'',stdio:['pipe','pipe','pipe']}))
  const lista=ejecutar('list')
  // El alta inicial exigía cero cuentas. Las siguientes solo exigen que ese correo no exista.
  if(!Array.isArray(lista.Items)||lista.Items.some(u=>(u.Email??u.email)==null||String(u.Email??u.email).toLowerCase()===correo))throw Error()
  const u=ejecutar('create',randomBytes(36).toString('base64url')+'7!Aa')
  if(u.Email!==correo||!u.EmailVerified)throw Error()
  console.log('Cuenta creada. El invitado debe usar «Activar mi invitación» para elegir su contraseña con OTP.')
 }catch{
  console.error('No se confirmó el alta. Comprueba el permiso temporal, el correo y si la cuenta ya existe antes de repetir.')
  process.exitCode=1
 }finally{entrada.close()}
}
