import assert from 'node:assert/strict'
import {randomUUID} from 'node:crypto'
import {once} from 'node:events'
import {spawn,execFile} from 'node:child_process'
import {promisify} from 'node:util'
import {createInterface} from 'node:readline'
import {mkdirSync,writeFileSync} from 'node:fs'
import {resolve} from 'node:path'
import {cuentas} from '../prototypes/estudio/cuentas.mjs'
import {tokensMcp} from '../prototypes/estudio/tokens-mcp.mjs'
import {sesionLocal} from '../prototypes/estudio/sesion-local.mjs'
import {iniciar} from '../prototypes/estudio/servidor.mjs'

const ejecutar=promisify(execFile)
const lab='clientes-http-'+randomUUID(),ruta=resolve('.tools',lab)
const dirCodex=resolve(ruta,'codex'),dirClaude=resolve(ruta,'claude')
for(const dir of [dirCodex,dirClaude])mkdirSync(dir,{recursive:true})
const local=sesionLocal(lab,true),c=cuentas(local)
await c.titular('titular@example.test',randomUUID())
const correo='invitado@example.test'
const enlace=c.invitar(local.org,correo).split('=')[1]
await c.activar({enlace,clave:randomUUID(),nombre:'Invitado ficticio'})
const org=local.db.prepare('SELECT org FROM cuentas WHERE correo=?').get(correo).org
const tokens=tokensMcp(local.db,Date.now)
const codex=tokens.gestionar(org,{accion:'crear',nombre:'Prueba Codex'})
const claude=tokens.gestionar(org,{accion:'crear',nombre:'Prueba Claude'})
const server=iniciar(lab,0,null,null,{servidor:true,registrarAcceso:()=>{}})
await once(server,'listening')
const url='http://127.0.0.1:'+server.address().port+'/mcp'
let fallo=false
function entorno(dir,token){
 const env={ABVIDEOS_TOKEN:token,USERPROFILE:dir,HOME:dir,APPDATA:dir,LOCALAPPDATA:dir,TEMP:dir,TMP:dir,
  DISABLE_TELEMETRY:'1',DISABLE_ERROR_REPORTING:'1',CLAUDE_CODE_DISABLE_NONESSENTIAL_TRAFFIC:'1'}
 for(const k of ['PATH','SystemRoot','ComSpec','PATHEXT','WINDIR','SystemDrive','ProgramFiles'])if(process.env[k])env[k]=process.env[k]
 return env
}
function usado(id){
 return local.db.prepare('SELECT usado,peticiones FROM tokens_mcp WHERE id=?').get(id)
}

async function comprobarCodex(){
 const cwd=dirCodex,env={...entorno(cwd,codex.token),CODEX_HOME:cwd}
 const config="[projects.'"+cwd+"']\ntrust_level = 'trusted'\n[analytics]\nenabled = false\n[feedback]\nenabled = false\n"+
  "[mcp_servers.abvideos]\nurl = '"+url+"'\nbearer_token_env_var = 'ABVIDEOS_TOKEN'\n"
 writeFileSync(resolve(cwd,'config.toml'),config)
 const proc=spawn('codex.exe',['app-server'],{env,cwd,windowsHide:true})
 proc.once('error',()=>{})
 proc.stderr.resume()
 const salida=createInterface({input:proc.stdout})
 const ask=o=>proc.stdin.write(JSON.stringify(o)+'\n')
 proc.stdin.on('error',()=>{})
 const reloj=setTimeout(()=>proc.kill(),35000)
 let verificado=false
 try{
  ask({method:'initialize',id:1,params:{clientInfo:{name:'abvideos-prueba',version:'1.0.0'}}})
  for await(const line of salida){
   const {id,result,error}=JSON.parse(line)
   if(error)throw Error('El cliente rechazó una solicitud de comprobación.')
   if(id===1){
    ask({method:'initialized'})
    ask({method:'thread/start',id:2,params:{cwd,ephemeral:true}})
   }
   if(id===2)ask({method:'mcpServerStatus/list',id:3,params:{threadId:result.thread.id}})
   if(id===3){
    const entrada=result.data.find(x=>x.name==='abvideos')
    assert.ok(entrada?.tools?.editar_montaje&&!entrada.toolsError,'Codex no enumeró el Editor de ABVideos.')
    assert.ok(usado(codex.id).peticiones>=2)
    verificado=true
    break
   }
  }
  assert.ok(verificado,'Codex no completó la enumeración de herramientas.')
 }finally{
  clearTimeout(reloj)
  salida.close();proc.stdin.end();proc.kill()
 }
}

async function comprobarClaude(){
 const env={...entorno(dirClaude,claude.token),CLAUDE_CONFIG_DIR:dirClaude}
 const options={cwd:dirClaude,env,windowsHide:true,timeout:25000}
 // Claude expande la variable al conectar. El secreto queda fuera de argumentos y configuración.
 const config=JSON.stringify({type:'http',url,headers:{Authorization:'Bearer $'+'{ABVIDEOS_TOKEN}'}})
 await ejecutar('claude.exe',['mcp','add-json','--scope','local','abvideos',config],options)
 const {stdout}=await ejecutar('claude.exe',['mcp','list'],options)
 if(!/abvideos[^\r\n]*(?:✔|✓|√)\s*Connected/i.test(stdout)){
  const estado=stdout.match(/abvideos[^\r\n]*\s-\s(.+)$/mi)?.[1]??'Sin estado informado'
  throw Error(estado.replace(/abv_[\w-]+/g,'[oculto]'))
 }
 assert.ok(usado(claude.id).peticiones>=1)
}

try{
 for(const [nombre,comprobar] of [['Codex',comprobarCodex],['Claude Code',comprobarClaude]]){
  try{
   await comprobar()
   console.log(nombre+' conectado a /mcp en localhost con token ficticio.')
  }catch(e){
   fallo=true
   console.error(nombre+': '+(e.code?'No se pudo ejecutar la comprobación ('+e.code+').':e.message))
  }
 }
}finally{
 const fin=once(server,'close')
 server.close();server.closeAllConnections()
 await fin
 local.cola.cerrar();local.prov.cerrar();local.motor.cerrar()
}
if(fallo)process.exitCode=1
