import assert from 'node:assert/strict'
import {randomUUID} from 'node:crypto'
import {once} from 'node:events'
import {execFileSync} from 'node:child_process'
import {setTimeout as esperar} from 'node:timers/promises'
import {ff} from '../prototypes/faro/pintar.mjs'
import {sesionLocal} from '../prototypes/estudio/sesion-local.mjs'
import {cuentas} from '../prototypes/estudio/cuentas.mjs'
import {iniciar} from '../prototypes/estudio/servidor.mjs'
import {navegador} from '../prototypes/estudio/laminas.mjs'

const lab='mcp-http-'+randomUUID(),local=sesionLocal(lab,true),{db,org}=local
const clave=randomUUID()
const emails=['uno@example.test','dos@example.test']
let tiempo=Date.now()
const ahora=()=>tiempo
const c=cuentas(local,ahora)
await c.titular('titular@example.test',clave)
for(const correo of emails){
 const enlace=c.invitar(org,correo).split('=')[1]
 await c.activar({enlace,clave,nombre:'Cuenta ficticia'})
}
const registros=[]
const server=iniciar(lab,0,null,null,{servidor:true,ahora,registrarAcceso:(...datos)=>registros.push(datos)})
await once(server,'listening')
const url='http://127.0.0.1:'+server.address().port
let id=0
const acceso=(p,ruta,datos)=>p.request.post(url+'/api/acceso/'+ruta,{data:datos,headers:{Origin:url}})
const legado='2025-11-25',moderna='2026-07-28'
const rpc=(method,params={})=>({jsonrpc:'2.0',id:++id,method,params})
function http(token,m,{v=legado,origen,extra={},metodo='POST',raw}={}){
 const meta=v===moderna?{'Mcp-Method':m.method,...(m.params?.name?{'Mcp-Name':m.params.name}:{})}:{}
 return fetch(url+'/mcp',{method:metodo,signal:AbortSignal.timeout(10000),headers:{
  ...(token?{Authorization:'Bearer '+token}:{}),...(v?{'MCP-Protocol-Version':v}:{}),
  Accept:'application/json, text/event-stream','Content-Type':'application/json',...(origen?{Origin:origen}:{}),...meta,...extra
 },body:metodo==='POST'?raw??JSON.stringify(m):undefined})
}
async function resultado(r){
 assert.equal(r.status,200)
 return (await r.json()).result
}
async function herramienta(token,name,args={}){
 return resultado(await http(token,rpc('tools/call',{name,arguments:args})))
}
const herramientas=async token=>(await resultado(await http(token,rpc('tools/list')))).tools
const crear=(p,nombre,dias=30)=>acceso(p,'tokens',{accion:'crear',nombre,dias})
const codigo=async(r,estado)=>assert.equal((await r).status,estado)
let chrome
try{
 chrome=await navegador()
 const [p1,p2,dueno]=await Promise.all([1360,390,1050].map(async width=>{
  const pagina=await chrome.newPage({viewport:{width,height:850}})
  pagina.setDefaultTimeout(7000)
  return pagina
 }))
 for(const [p,correo] of [[p1,emails[0]],[p2,emails[1]],[dueno,'titular@example.test']]){
  const r=await acceso(p,'entrar',{correo,clave})
  assert.equal(r.status(),200)
 }
 await p1.goto(url+'/cuenta#mcp')
 await p1.getByText('Conectar un agente',{exact:true}).waitFor()
 assert.equal(await p1.locator('#direccionMcp').inputValue(),url+'/mcp')
 await p1.getByRole('textbox',{name:'Nombre del token'}).fill('Codex ficticio')
 await p1.getByRole('button',{name:'Crear token',exact:true}).click()
 await p1.locator('.token-nuevo').waitFor()
 const t1=await p1.getByRole('textbox',{name:'Token nuevo'}).inputValue()
 assert.match(t1,/^abv_[A-Za-z0-9_-]{43}$/)
 const t2=(await (await crear(p2,'Claude ficticio')).json()).token
 await p1.reload()
 await p1.getByText('Codex ficticio',{exact:true}).waitFor()
 assert.equal(await p1.locator('.token-nuevo').isVisible(),false)
 const lista=await (await acceso(p1,'tokens',{accion:'listar'})).json()
 const a=lista.tokens[0]
 assert.ok(!JSON.stringify(lista).includes(t1))
 const fila=db.prepare('SELECT huella FROM tokens_mcp WHERE id=?').get(a.id)
 assert.match(fila.huella,/^[a-f0-9]{64}$/)
 assert.ok(!JSON.stringify(db.prepare('SELECT * FROM tokens_mcp').all()).includes(t1))
 const skill=await p1.request.get(url+'/cuenta/SKILL.md')
 assert.equal(skill.status(),200)
 assert.match(skill.headers()['content-disposition'],/attachment.*SKILL.md/)
 assert.ok((await skill.text()).includes(url))
 assert.equal((await (await acceso(p2,'tokens',{accion:'revocar',id:a.id})).status()),404)

 const cookie=(await p1.context().cookies(url)).map(x=>x.name+'='+x.value).join('; ')
 await codigo(http('',rpc('tools/list')),401)
 await codigo(http('',rpc('tools/list'),{extra:{Cookie:cookie}}),401)
 await codigo(http(t1,rpc('tools/list'),{origen:'https://ajeno.example.test'}),403)
 await codigo(http(t1,rpc('ping'),{metodo:'GET'}),405)
 await codigo(http(t1,rpc('ping'),{metodo:'DELETE'}),405)
 await codigo(http(t1,rpc('ping'),{extra:{Accept:'application/json'}}),406)
 await codigo(http(t1,rpc('ping'),{extra:{'Content-Type':'text/plain'}}),415)
 await codigo(http(t1,rpc('ping'),{raw:'x'.repeat(256001)}),413)
 await codigo(http(t1,rpc('ping'),{raw:'{"jsonrpc":'}),400)
 await codigo(http(t1,rpc('ping'),{raw:'[]'}),400)
 const inicio=await resultado(await http(t1,rpc('initialize',{protocolVersion:legado}),{v:null}))
 assert.equal(inicio.protocolVersion,legado)
 await codigo(http(t1,{jsonrpc:'2.0',method:'notifications/initialized'}),202)
 assert.ok((await herramientas(t1)).some(t=>t.name==='editar_clip'))
 assert.ok((await (await acceso(p1,'tokens',{accion:'listar'})).json()).tokens[0].usado)

 const meta={'io.modelcontextprotocol/protocolVersion':moderna,'io.modelcontextprotocol/clientInfo':{name:'prueba',version:'1'},
  'io.modelcontextprotocol/clientCapabilities':{}}
 const descubrir=rpc('server/discover',{_meta:meta})
 const actual=await resultado(await http(t1,descubrir,{v:moderna}))
 assert.equal(actual.resultType,'complete')
 assert.ok(actual.supportedVersions.includes(moderna))
 const listaModerna=await resultado(await http(t1,rpc('tools/list',{_meta:meta}),{v:moderna}))
 assert.equal(listaModerna.resultType,'complete')
 assert.ok(listaModerna.tools.some(t=>t.name==='editar_montaje'))
 const desajuste=await http(t1,descubrir,{v:moderna,extra:{'Mcp-Method':'tools/list'}})
 assert.equal(desajuste.status,400)
 assert.equal((await desajuste.json()).error.code,-32020)
 await codigo(http(t1,rpc('metodo_ficticio',{_meta:meta}),{v:moderna}),404)
 for(const ruta of ['/cuenta','/admin','/cuenta/SKILL.md','/medios/00000000-0000-4000-8000-000000000000.mp4'])
  await codigo(fetch(url+ruta,{headers:{Authorization:'Bearer '+t1}}),401)
 for(const ruta of ['/api/acceso/tokens','/api/panel','/api/guardar'])
  await codigo(fetch(url+ruta,{method:'POST',headers:{Authorization:'Bearer '+t1,Origin:url,'Content-Type':'application/json'},body:'{}'}),401)

 const ajeno=(await herramienta(t2,'crear_proyecto',{titulo:'Proyecto de dos',guion:'Una escena para la segunda cuenta.',solicitud:randomUUID()})).structuredContent
 const ref=(await herramienta(t1,'crear_proyecto',{titulo:'Proyecto de uno',guion:'Escena original de la primera cuenta.',solicitud:randomUUID()})).structuredContent
 assert.deepEqual((await herramienta(t1,'listar_proyectos')).structuredContent.items.map(p=>p.proyecto),[ref.proyecto])
 const {clip}=(await herramienta(t1,'listar_escenas',{proyecto:ref.proyecto})).structuredContent.items[0]
 assert.equal((await herramienta(t2,'abrir_proyecto',{proyecto:ref.proyecto})).isError,true)
 assert.equal((await herramienta(t1,'abrir_proyecto',{proyecto:ajeno.proyecto})).isError,true)
 await p1.goto(url+'/?proyecto='+ref.proyecto)
 await p2.goto(url+'/?proyecto='+ajeno.proyecto)
 for(const p of [p1,p2])await p.locator('#conexion[data-estado="activo"]').waitFor()
 const textoAjeno=await p2.inputValue('#story')
 const claveCambio={proyecto:ref.proyecto,revision:ref.revision,solicitud:randomUUID(),clip,narracion:'Edición del agente en vivo.'}
 const cambio=(await herramienta(t1,'editar_clip',claveCambio)).structuredContent
 assert.equal(cambio.revision,ref.revision+1)
 assert.deepEqual((await herramienta(t1,'editar_clip',claveCambio)).structuredContent,cambio)
 assert.equal((await herramienta(t2,'editar_clip',claveCambio)).isError,true)
 await p1.waitForFunction(()=>document.querySelector('#story').value==='Edición del agente en vivo.')
 assert.equal(await p2.inputValue('#story'),textoAjeno)
 assert.equal((await herramienta(t2,'listar_escenas',{proyecto:ajeno.proyecto})).structuredContent.items[0].narracion,textoAjeno)
 console.log('Streamable HTTP moderno y anterior, aislamiento, edición en vivo y reintento idempotente correctos.')

 const clipPrueba=execFileSync(ff,['-v','error','-f','lavfi','-i','color=violet:s=160x90:r=30:d=2',
  '-c:v','libx264','-pix_fmt','yuv420p','-movflags','frag_keyframe+empty_moov','-f','mp4','pipe:1'],{windowsHide:true})
 const importado=await p1.request.post(url+'/api/importar?nombre=prueba.mp4&proyecto='+ref.proyecto,{
  headers:{Origin:url,'Content-Type':'application/octet-stream'},data:clipPrueba
 })
 assert.equal(importado.status(),200)
 const {recurso}=await importado.json()
 const editar=async(operacion,revision)=>{
  const r=await herramienta(t1,'editar_montaje',{proyecto:ref.proyecto,operacion,revision,solicitud:randomUUID()})
  assert.ok(!r.isError,r.content[0].text)
  return r.structuredContent
 }
 let montaje=await editar({tipo:'agregar',recurso},cambio.revision)
 await p1.goto(url+'/?proyecto='+ref.proyecto+'#editor')
 await p1.locator('#ed-tira').waitFor()
 montaje=await editar({tipo:'recortar',clip:montaje.clips[0],inicio:0,fin:30},montaje.revision)
 await p1.locator('#ed-detalle',{hasText:'versión '+montaje.revision}).waitFor()
 const duracion=(await herramienta(t1,'consultar_montaje',{proyecto:ref.proyecto})).structuredContent.duracion
 assert.equal(duracion,30)
 const {trabajo}=(await herramienta(t1,'exportar_montaje',{proyecto:ref.proyecto,revision:montaje.revision,solicitud:randomUUID()})).structuredContent
 let archivo
 for(let i=0;i<20;i++){
  const render=(await herramienta(t1,'estado_montaje',{proyecto:ref.proyecto})).structuredContent.trabajos.find(t=>t.trabajo===trabajo)
  assert.notEqual(render.estado,'fallido')
  if(render.estado==='listo'){archivo=render.mp4;break}
  await esperar(350)
 }
 assert.equal(archivo,url+'/montajes/'+trabajo+'.mp4')
 assert.equal((await p1.request.get(archivo,{headers:{Range:'bytes=0-63'}})).status(),206)
 assert.equal((await p2.request.get(archivo)).status(),404)
 await codigo(fetch(archivo,{headers:{Authorization:'Bearer '+t1}}),401)
 console.log('Importación, recorte en el Editor y exportación MP4 con acceso reservado al navegador dueño correctos.')

 await p1.goto(url+'/cuenta#mcp')
 await p1.getByRole('button',{name:'Revocar token Codex ficticio'}).click()
 await p1.getByText('Token revocado.',{exact:true}).waitFor()
 await codigo(http(t1,rpc('ping')),401)
 const l=(await (await crear(p1,'Límite y vencimiento',7)).json()).token
 for(let i=0;i<60;i++)await codigo(http(l,rpc('ping')),200)
 const exceso=await http(l,rpc('ping'))
 assert.equal(exceso.status,429)
 assert.equal(exceso.headers.get('Retry-After'),'60')
 tiempo+=60001
 await codigo(http(l,rpc('ping')),200)
 const anterior=tiempo
 tiempo+=8*86400000
 await codigo(http(l,rpc('ping')),401)
 tiempo=anterior
 for(let i=0;i<4;i++)assert.equal((await crear(p1,'Otro '+i)).status(),200)
 assert.equal((await crear(p1,'Sin plaza')).status(),409)
 const org2=db.prepare('SELECT org FROM cuentas WHERE correo=?').get(emails[1]).org
 assert.equal((await acceso(dueno,'invitados',{accion:'pausar',org:org2})).status(),200)
 await codigo(http(t2,rpc('ping')),401)
 assert.equal((await acceso(dueno,'invitados',{accion:'reanudar',org:org2})).status(),200)
 await codigo(http(t2,rpc('ping')),401)
 assert.equal((await acceso(dueno,'invitar',{correo:emails[0],recuperar:true})).status(),200)
 await codigo(http(l,rpc('ping')),401)
 assert.equal((await acceso(p1,'tokens',{accion:'listar'})).status(),401)
 assert.doesNotMatch(JSON.stringify(registros),/abv_|@|\/mcp|Escena/)
 console.log('Token único, caducidad, revocación, pausa, límite y conservación del secreto correctos.')
}finally{
 await chrome?.close()
 const fin=once(server,'close')
 server.close();server.closeAllConnections()
 await fin
 local.cola.cerrar();local.prov.cerrar();local.motor.cerrar()
}
