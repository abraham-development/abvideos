import {execFile,spawn} from 'node:child_process'
import {randomUUID} from 'node:crypto'
import {once} from 'node:events'
import {existsSync,mkdirSync,readFileSync} from 'node:fs'
import {resolve} from 'node:path'
import {promisify} from 'node:util'
import assert from 'node:assert/strict'
import {iniciar} from '../prototypes/estudio/servidor.mjs'

const exec=promisify(execFile)
const cli=resolve('prototypes/cli/abvideos.mjs')
const lab='cli-'+randomUUID()
const server=iniciar(lab,0)
await once(server,'listening')
const port=server.address().port,url='http://127.0.0.1:'+port
const env={...process.env,ABVIDEOS_PUERTO:String(port)}

const run=(...args)=>exec(process.execPath,[cli,...args],{env}).then(r=>r.stdout)
const web=(op,datos)=>fetch(url+'/api/'+op,{method:'POST',headers:{'Content-Type':'application/json',Origin:url},body:JSON.stringify(datos)})
 .then(async r=>{const j=await r.json();if(!r.ok)throw Error(j.error);return j})

try{
 // 1. Catálogo de herramientas
 const tools=await run('tools')
 assert.match(tools,/pedir_decision/)
 assert.match(tools,/leer_pedidos_usuario/)

 // 2. Crear proyecto por CLI tool y listarlo
 const creado=JSON.parse(await run('tool','crear_proyecto','--json',JSON.stringify({titulo:'Prueba CLI',idea:'Un corto del desierto',plantilla:'general'})))
 assert.ok(creado.proyecto)
 const lista=JSON.parse(await run('proyectos'))
 assert.ok(lista.items.some(x=>x.proyecto===creado.proyecto))

 // 3. Abrir y consultar estado
 const abierto=JSON.parse(await run('abrir',creado.proyecto))
 assert.equal(abierto.titulo,'Prueba CLI')
 const estado=JSON.parse(await run('estado',creado.proyecto))
 assert.equal(estado.presupuesto.compartido,true)

 // 4. Decisión bidireccional con --esperar
 const dec=JSON.parse(await run('decision','pedir',creado.proyecto,'--revision',String(creado.revision),
  '--paso','duracion','--titulo','¿Cuántos minutos?','--tipo','numero','--minimo','1','--maximo','10'))
 assert.equal(dec.estado,'pendiente')

 const espera=new Promise((ok,mal)=>{
  const p=spawn(process.execPath,[cli,'decision','leer',creado.proyecto,'--decision',dec.decision,'--esperar','--timeout','10'],{env})
  let out='',err=''
  p.stdout.on('data',d=>out+=d);p.stderr.on('data',d=>err+=d)
  p.on('close',c=>c?mal(Error(err||'exit '+c)):ok(JSON.parse(out)))
 })
 await new Promise(r=>setTimeout(r,300))
 await web('responder-decision',{proyecto:creado.proyecto,decision:dec.decision,valor:5,etiqueta:'5 min'})
 const resp=await espera
 assert.equal(resp.decision.estado,'respondida')
 assert.equal(resp.decision.respuesta.valor,5)

 // 5. Pedidos de usuario
 await web('crear-pedido-agente',{proyecto:creado.proyecto,seccion:'guion',objetivo:{indice:0},mensaje:'Haz más emotiva la entrada'})
 const peds=JSON.parse(await run('pedidos',creado.proyecto))
 assert.equal(peds.items.length,1)
 assert.equal(peds.items[0].mensaje,'Haz más emotiva la entrada')

 // 6. Inicialización de carpeta de trabajo aislada
 const tmpDir=resolve('.tools/estudio',lab,'carpeta-usuario')
 mkdirSync(tmpDir,{recursive:true})
 const init=JSON.parse(await run('init',tmpDir))
 assert.ok(existsSync(init.archivos.mcp))
 assert.ok(existsSync(init.archivos.codex))
 assert.ok(existsSync(init.archivos.skill))
 const mcpCfg=JSON.parse(readFileSync(init.archivos.mcp,'utf8'))
 assert.equal(mcpCfg.mcpServers.abvideos.command,'node')
 assert.match(readFileSync(init.archivos.codex,'utf8'),/\[mcp_servers\.abvideos\]/)
 assert.match(readFileSync(init.archivos.skill,'utf8'),/pedir_decision/)

 console.log('CLI local de ABVideos (tools, proyectos, decision --esperar, pedidos e init) verificada.')
}finally{
 server.close()
}
