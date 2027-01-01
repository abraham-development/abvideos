import assert from 'node:assert/strict'
import {randomUUID} from 'node:crypto'
import {once} from 'node:events'
import {readFileSync} from 'node:fs'
import {test} from 'node:test'
import {agentes,tarjetasAgentes,leerAgente,configuracionAgente,mostrarConexion} from '../prototypes/estudio/public/conectar-mcp.js'
import {icon} from '../prototypes/estudio/public/iconos.js'

test('tarjetas de inicio ofrecen Claude Code y Codex por separado con destino específico',()=>{
 const html=tarjetasAgentes()
 assert.equal(agentes.map(a=>a.id).join(','),'claude,codex')
 assert.match(html,/class="agentes-inicio"/)
 assert.match(html,/role="group"/)
 assert.match(html,/data-agente="claude"/)
 assert.match(html,/data-agente="codex"/)
 assert.match(html,/href="\/cuenta\?agente=claude#mcp"/)
 assert.match(html,/href="\/cuenta\?agente=codex#mcp"/)
 assert.match(html,/Claude Code/)
 assert.match(html,/Codex/)
 assert.match(html,/\.mcp\.json/)
 assert.match(html,/claude mcp add/)
 assert.match(html,/~\/\.codex\/config\.toml/)
 assert.match(icon('claude',22),/<svg /)
 assert.match(icon('codex',22),/<svg /)
})

test('leerAgente resuelve query y hash compatibles y descarta valores inválidos',()=>{
 assert.equal(leerAgente('#mcp','?agente=claude'),'claude')
 assert.equal(leerAgente('#mcp','?agente=codex'),'codex')
 assert.equal(leerAgente('#mcp-claude',''),'claude')
 assert.equal(leerAgente('#mcp-codex',''),'codex')
 assert.equal(leerAgente('#mcp',''),'')
 assert.equal(leerAgente('#mcp','?agente=otro'),'')
})

test('configuracionAgente usa ABVIDEOS_TOKEN para Claude Code y Codex sin secretos en texto plano',()=>{
 const dir='https://videos.example.org/mcp'
 const cfg=configuracionAgente(dir)
 assert.match(cfg.claudeComando,/^claude mcp add-json --scope local abvideos '/)
 assert.ok(cfg.claudeComando.includes(dir))
 assert.ok(cfg.claudeComando.includes('Bearer ${ABVIDEOS_TOKEN}'))
 const parsed=JSON.parse(cfg.claudeJson)
 assert.equal(parsed.mcpServers.abvideos.url,dir)
 assert.equal(parsed.mcpServers.abvideos.headers.Authorization,'Bearer ${ABVIDEOS_TOKEN}')
 assert.equal(cfg.codexToml,'[mcp_servers.abvideos]\nurl = "https://videos.example.org/mcp"\nbearer_token_env_var = "ABVIDEOS_TOKEN"')
})

function crearDomMinimo(){
 const nodo=(extra={})=>{
  const attrs=new Map()
  return {
   attrs,dataset:{},hidden:false,textContent:'',value:'',placeholder:'',tabIndex:0,enfocado:false,
   setAttribute(k,v){attrs.set(k,String(v))},
   getAttribute(k){return attrs.get(k)??null},
   removeAttribute(k){attrs.delete(k)},
   focus(){this.enfocado=true},
   replaceChildren(){},
   append(){},
   ...extra
  }
 }
 const inputNombre=nodo()
 const campoToken=nodo()
 const botonCopiar=nodo(),botonCerrar=nodo()
 const panelConexion=nodo()
 const form=nodo({elements:{nombre:inputNombre,dias:{value:'30'}},reset(){}})
 const salida=nodo({hidden:true,querySelector:s=>s==='input'?campoToken:null,querySelectorAll:()=>[botonCopiar,botonCerrar]})
 const aviso=nodo(),lista=nodo(),dirInput=nodo()
 const configCodex=nodo(),configClaude=nodo(),configClaudeJson=nodo()
 const tabClaude=nodo({dataset:{agente:'claude'}}),tabCodex=nodo({dataset:{agente:'codex'}})
 const panelClaude=nodo({hidden:true}),panelCodex=nodo({hidden:true})
 const mapa={
  '.conexion-mcp':panelConexion,
  form,
  '.token-nuevo':salida,
  '.mcp-aviso':aviso,
  '.tokens-activos':lista,
  '#direccionMcp':dirInput,
  '#configCodex':configCodex,
  '#configClaude':configClaude,
  '#configClaudeJson':configClaudeJson,
  '#tab-claude':tabClaude,
  '#tab-codex':tabCodex,
  '#panel-claude':panelClaude,
  '#panel-codex':panelCodex
 }
 const contenedor={
  innerHTML:'',
  querySelector:s=>mapa[s]??null,
  querySelectorAll:s=>s==='.tabs-agente [role=tab]'?[tabClaude,tabCodex]:[]
 }
 return {contenedor,mapa,inputNombre,tabClaude,tabCodex,panelClaude,panelCodex,configCodex,configClaude,configClaudeJson,dirInput}
}

test('mostrarConexion preselecciona la pestaña elegida y permite cambiar por clic o teclado',async()=>{
 const fetchOriginal=globalThis.fetch
 globalThis.fetch=async()=>({ok:true,json:async()=>({tokens:[]})})
 try{
  const cambios=[]
  const dom=crearDomMinimo()
  mostrarConexion(dom.contenedor,'https://videos.example.org/mcp',{
   agente:'codex',
   alCambiarAgente:elegido=>cambios.push(elegido)
  })
  assert.equal(dom.dirInput.value,'https://videos.example.org/mcp')
  assert.equal(dom.tabCodex.getAttribute('aria-selected'),'true')
  assert.equal(dom.tabClaude.getAttribute('aria-selected'),'false')
  assert.equal(dom.panelCodex.hidden,false)
  assert.equal(dom.panelClaude.hidden,true)
  assert.match(dom.inputNombre.placeholder,/Codex/)
  assert.match(dom.configCodex.textContent,/bearer_token_env_var = "ABVIDEOS_TOKEN"/)
  assert.match(dom.contenedor.innerHTML,/~\/\.codex\/config\.toml/)
  assert.match(dom.contenedor.innerHTML,/\.mcp\.json/)
  assert.match(dom.contenedor.innerHTML,/claude mcp add/)

  dom.tabClaude.onclick()
  assert.equal(dom.tabClaude.getAttribute('aria-selected'),'true')
  assert.equal(dom.panelClaude.hidden,false)
  assert.equal(dom.panelCodex.hidden,true)
  assert.match(dom.inputNombre.placeholder,/Claude Code/)
  assert.deepEqual(cambios,['claude'])

  let prevenido=false
  dom.tabClaude.onkeydown({key:'ArrowRight',preventDefault(){prevenido=true}})
  assert.equal(prevenido,true)
  assert.equal(dom.tabCodex.getAttribute('aria-selected'),'true')
  assert.equal(dom.tabCodex.enfocado,true)
  assert.equal(dom.panelCodex.hidden,false)
  assert.deepEqual(cambios,['claude','codex'])
 }finally{
  globalThis.fetch=fetchOriginal
 }
})

test('el inicio vacío del editor quita Crear proyecto y conserva el diseño de dos tarjetas',()=>{
 const html=readFileSync(new URL('../prototypes/estudio/public/index.html',import.meta.url),'utf8')
 const appJs=readFileSync(new URL('../prototypes/estudio/public/app.js',import.meta.url),'utf8')
 const css=readFileSync(new URL('../prototypes/estudio/public/estudio.css',import.meta.url),'utf8')
 assert.match(html,/button class="primary" data-do="nuevo">Crear proyecto</)
 assert.match(appJs,/tarjetasAgentes\(\)/)
 assert.match(appJs,/\$\('#bienvenida \[data-do="nuevo"\]'\)\?\.remove\(\)/)
 assert.doesNotMatch(appJs,/crear\.className='secondary'/)
 assert.doesNotMatch(appJs,/el\('bienvenida'\)\.append\(crear\)/)
 assert.match(css,/\[data-servidor\] #bienvenida>\[data-do="nuevo"\]\{display:none\}/)
 assert.match(css,/\.agentes-inicio\{[^}]*grid-template-columns:repeat\(2,minmax\(0,1fr\)\)/)
 assert.match(css,/@media\(max-width:640px\)\{[\s\S]*\.agentes-inicio\{grid-template-columns:1fr/)
})

test('modo servidor sirve inicio y /cuenta?agente=... para invitado y propietario sin alterar modo local',async t=>{
 let sesionLocal,cuentas,iniciar
 try{
  sesionLocal=(await import('../prototypes/estudio/sesion-local.mjs')).sesionLocal
  cuentas=(await import('../prototypes/estudio/cuentas.mjs')).cuentas
  iniciar=(await import('../prototypes/estudio/servidor.mjs')).iniciar
 }catch(e){
  if(e?.code==='ERR_MODULE_NOT_FOUND')return t.skip('Requiere dependencias npm instaladas ('+e.message+')')
  throw e
 }
 const lab='inicio-agentes-'+randomUUID(),local=sesionLocal(lab,true)
 const clave=randomUUID()
 const c=cuentas(local)
 await c.titular('titular@example.test',clave)
 const enlace=c.invitar(local.org,'invitado@example.test').split('=')[1]
 await c.activar({enlace,clave,nombre:'Invitado de prueba'})
 const server=iniciar(lab,0,null,null,{servidor:true})
 await once(server,'listening')
 const url='http://127.0.0.1:'+server.address().port
 const entrar=async correo=>{
  const r=await fetch(url+'/api/acceso/entrar',{
   method:'POST',
   headers:{Origin:url,'Content-Type':'application/json'},
   body:JSON.stringify({correo,clave})
  })
  assert.equal(r.status,200)
  return r.headers.get('set-cookie').split(';')[0]
 }
 try{
  const [cookieAdmin,cookieInvitado]=await Promise.all([
   entrar('titular@example.test'),
   entrar('invitado@example.test')
  ])
  for(const [cookie,rol] of [[cookieInvitado,'autor'],[cookieAdmin,'administrador']]){
   const inicio=await fetch(url+'/',{headers:{Cookie:cookie}})
   assert.equal(inicio.status,200)
   const html=await inicio.text()
   assert.ok(html.includes('data-servidor="1"'))
   assert.ok(html.includes('data-rol="'+rol+'"'))
   assert.ok(html.includes('data-do="nuevo"'))
   for(const ruta of ['/cuenta?agente=claude','/cuenta?agente=codex','/conectar-mcp.js','/app.js','/cuenta.js','/estudio.css','/cuenta.css','/iconos.js']){
    const r=await fetch(url+ruta,{headers:{Cookie:cookie}})
    assert.equal(r.status,200,ruta)
    if(ruta==='/app.js')assert.match(await r.text(),/\$\('#bienvenida \[data-do="nuevo"\]'\)\?\.remove\(\)/)
   }
  }
  const localServer=iniciar('local-vacio-'+randomUUID(),0,null,null,{inicioVacio:true})
  await once(localServer,'listening')
  try{
   const localRes=await fetch('http://127.0.0.1:'+localServer.address().port+'/')
   assert.equal(localRes.status,200)
   const localHtml=await localRes.text()
   assert.equal(localHtml.includes('data-servidor="1"'),false)
   assert.ok(localHtml.includes('data-do="nuevo"'))
  }finally{
   const finLocal=once(localServer,'close')
   localServer.close();localServer.closeAllConnections()
   await finLocal
  }
 }finally{
  const fin=once(server,'close')
  server.close();server.closeAllConnections()
  await fin
  local.cola.cerrar();local.prov.cerrar();local.motor.cerrar()
 }
})
