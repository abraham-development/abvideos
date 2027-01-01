import {leerJson} from './solicitudes-http.mjs'
import {transporteHttp} from '../mcp/http.mjs'
import {tokensMcp} from './tokens-mcp.mjs'
import {configurarOrigen,origenSolicitud} from './origen.mjs'
import {configuracionLimites,limitesServidor} from './limites-servidor.mjs'
import {administrarInvitados} from './invitados.mjs'
import {turno} from './turnos.mjs'
import {cuentas} from './cuentas.mjs'
import {puerta} from './puerta.mjs'
import {createServer} from 'node:http'
import {fork} from 'node:child_process'
import {existsSync,readFileSync,createReadStream,statSync} from 'node:fs'
import {resolve,extname} from 'node:path'
import {fileURLToPath} from 'node:url'
import {exigir} from '../motor/base.mjs'
import {sesionLocal} from './sesion-local.mjs'
import {rutas,paginas} from './archivos-web.mjs'
import {receptorBloques} from './bloques.mjs'
import {nuevo,preparar,preferencias} from './modelo.mjs'
import {escuchar} from './medios.mjs'
import {verificarFal,estimarPlanFal} from './fal.mjs'
import {gateway,director} from './director.mjs'
import {verificarVercel} from './credenciales.mjs'
import {planIA,exigirPrecio,tarifasFal} from './secuencia.mjs'
import {leerPanel} from '../motor/administracion.mjs'
import {operacionesAgente} from './agente.mjs'
import {operaciones} from './operaciones.mjs'
import {recursosIA} from './recursos-ia.mjs'
import {canalProduccion} from './eventos.mjs'
import {colaMiniaturas,operacionesEditor} from './editor.mjs'
import {iniciarLimpieza} from './limpieza-cache.mjs'
import {path,put,json} from '../faro/escenas.mjs'
import {pilotoMedios} from '../faro/pintar.mjs'

const skill=new URL('../../skills/abvideos-director/SKILL.md',import.meta.url)
const publicDir=resolve(import.meta.dirname,'public')
const mime={'.html':'text/html','.css':'text/css','.js':'text/javascript','.svg':'image/svg+xml'}
const muestras=pilotoMedios?path('muestras'):resolve(publicDir,'../../../.tools/estudio/muestras')
const worker=fileURLToPath(new URL('./medios.mjs',import.meta.url))
const host='127.0.0.1'
const errores={
 proceso:'No se pudo completar el montaje. Revisa la voz, Chrome y FFmpeg antes de volver a exportar.',
 inconcluso:'La generación quedó interrumpida. Puedes volver a exportar con los recursos guardados.'
}

export function iniciar(lab=process.env.ABVIDEOS_SERVIDOR==='1'?'servidor':'estudio',puerto=4173,verificar=lab==='estudio'?verificarFal:null,estimar=lab==='estudio'?estimarPlanFal:null,
 {urlPublica=process.env.ABVIDEOS_URL_PUBLICA,envLimites=process.env,libresDisco,
 registrarAcceso=(evento,estado)=>console.log(new Date().toISOString(),evento,estado),
 servidor=process.env.ABVIDEOS_SERVIDOR==='1',ahora=Date.now,resolverOrganizacion,inicioVacio=false,maximoImportacion,clienteDirector=lab==='estudio'&&process.env.ABVIDEOS_DIRECTOR_INTERNO==='1'?gateway():null,verificarGateway=lab==='estudio'?verificarVercel:null}={}){
 exigir(servidor?lab!=='estudio':lab!=='servidor','El laboratorio no corresponde al modo de inicio.')
 const contenedor=process.env.ABVIDEOS_CONTENEDOR==='1'
 if(contenedor&&(!servidor||!urlPublica||lab!=='servidor'))throw Error('El contenedor requiere modo servidor y origen HTTPS.')
 exigir(!pilotoMedios||(servidor&&lab===pilotoMedios),'El piloto debe usar su propia base y sus propios medios.')
 const publica=servidor?configurarOrigen(urlPublica):null
 const config=servidor?configuracionLimites(envLimites):null
 const localInicial=sesionLocal(lab,servidor||inicioVacio)
 const autenticacion=servidor?cuentas(localInicial,ahora):null
 const tokens=autenticacion?tokensMcp(localInicial.db,ahora):null
 const acceso=autenticacion?puerta(autenticacion,localInicial.org,administrarInvitados(localInicial,ahora),
  publica,registrarAcceso,tokens,transporteHttp(tokens),ahora):null
 const {db,motor,prov,cola,org:propietario}=localInicial
 const limites=servidor?limitesServidor(db,propietario,config,libresDisco):null
 const miniaturas=limites?colaMiniaturas(limites):null
 const entrega=ruta=>(publica?.origin??'http://'+host+':'+server.address().port)+ruta
 const contextos=new Map(),pesados=new Map(),ligeros=new Map()
 const pesado=turno(),ligero=turno()
 const existe=db.prepare('SELECT 1 FROM organizaciones WHERE org=?')
 function contexto(org){
  if(contextos.has(org))return contextos.get(org)
  if(typeof org!=='string'||!existe.get(org))return null
  const ses=org===propietario?localInicial.ses:motor.sesion(org,'invitado')
  const autor=org===propietario?localInicial.autor:motor.sesion(org,'produccion-local')
  const ctx=crearContexto(org,ses,autor)
  contextos.set(org,ctx)
  return ctx
 }
 db.exec(`CREATE TABLE IF NOT EXISTS renders(
   org TEXT NOT NULL, trabajo TEXT NOT NULL, estado TEXT NOT NULL, fase TEXT NOT NULL,
   avance INTEGER NOT NULL, PRIMARY KEY(org,trabajo), FOREIGN KEY(org,trabajo) REFERENCES trabajos
 ) STRICT`)
 db.exec(`CREATE TABLE IF NOT EXISTS ensayos_render(
   org TEXT NOT NULL, cotizacion TEXT NOT NULL, PRIMARY KEY(org,cotizacion),
   FOREIGN KEY(org,cotizacion) REFERENCES cotizaciones
 ) STRICT`)
 db.exec(`CREATE TABLE IF NOT EXISTS etapas_render(
   org TEXT NOT NULL, trabajo TEXT NOT NULL, etapa TEXT NOT NULL, PRIMARY KEY(org,trabajo),
   FOREIGN KEY(org,trabajo) REFERENCES trabajos
 ) STRICT`)
 const consulta=db.prepare(`SELECT r.*,c.proyecto,c.revision,t.creado,
   COALESCE((SELECT etapa FROM etapas_render e WHERE e.org=r.org AND e.trabajo=r.trabajo),'video') etapa,
   EXISTS(SELECT 1 FROM ensayos_render e WHERE e.org=t.org AND e.cotizacion=t.cotizacion) AS ensayo
   FROM renders r JOIN trabajos t USING(org,trabajo)
   JOIN cotizaciones c USING(org,cotizacion) WHERE r.org=? ORDER BY t.rowid DESC`)
 const actualizar=db.prepare('UPDATE renders SET estado=?,fase=?,avance=? WHERE org=? AND trabajo=?')
 function crearContexto(org,ses,autor){
 const invitado=servidor&&org!==propietario
 let consultaFal,cotizacionFal,consultaGateway
 const eventos=canalProduccion()
 const voces=[]
 function progreso(id,estado,fase,n){actualizar.run(estado,fase,n,org,id)}
 function salidas(){
  return consulta.all(org).map(r=>{
   const job=ses.trabajo(r.trabajo)
   const dato={...r,costo:job.costo,tope:job.tope,reusados:job.tareas.filter(x=>x.estado==='reutilizada').length}
   if(r.estado==='listo'){
    const file='web-'+r.trabajo
    if(!existsSync(path(file+'.mp4')))return {...dato,estado:'fallido',fase:errores.inconcluso}
    const {seconds,timeline}=json(file+'.json')
    if(servidor)dato.enlace=entrega('/medios/'+r.trabajo+'.mp4')
    dato.duracion=seconds
    dato.tiempos=timeline.map(x=>x.frames/30)
   }
   return dato
  })
 }
 let hijo=null,ocupado=null
 function procesar(){
  if(hijo)return
  const pendientes=consulta.all(org).filter(r=>['espera','montaje'].includes(r.estado)&&!produccion.control(r.proyecto)?.pausa)
  const r=pendientes.at(-1)
  if(!r){
   // Aun en pausa se deben conciliar los recibos ya enviados.
   if(db.prepare("SELECT 1 FROM tareas WHERE org=? AND estado IN ('conciliando','enviando')").get(org))cola.paso(org)
   return
  }
  const id=r.trabajo
  const job=ses.trabajo(id)
  if(job.estado==='en curso'||job.estado==='cancelando'){
   cola.paso(org)
   const hechos=job.tareas.filter(t=>['lista','reutilizada'].includes(t.estado)).length
   progreso(id,'espera','Procesando recursos',Math.floor(hechos/job.tareas.length*18))
   return
  }
  if(job.estado!=='listo')return progreso(id,job.estado,'Proceso detenido',0)
  const p=ses.abrir(r.proyecto,r.revision)
  p.etapa=r.etapa
  if(r.ensayo)p.planIA=planIA(p)
  const key='web-'+id
  put(key+'.pedido.json',JSON.stringify(p))
  progreso(id,'montaje','Preparando el montaje',20)
  ocupado=id
  hijo=fork(worker,[key],{windowsHide:true,stdio:['ignore','ignore',servidor?'ignore':'inherit','ipc']})
  hijo.on('message',({fase,n})=>{
   if(ocupado===id)progreso(id,'montaje',fase,20+Math.floor(n/p.escenas.length*75))
  })
  hijo.on('error',()=>console.error('No se pudo iniciar el proceso de montaje.'))
  hijo.once('close',codigo=>{
   if(ocupado===id){
    if(codigo===0 && r.etapa!=='video')progreso(id,'preparado','Recursos preparados',100)
    else if(codigo===0 && existsSync(path(key+'.mp4')))progreso(id,'listo','Video listo',100)
    else progreso(id,'fallido',errores.proceso,0)
   }
   hijo=null
   ocupado=null
  })
  return hijo
 }
 function resumen(){
  return {saldo:ses.saldo(),salidas:salidas(),nombre:ses.preferencias().nombre||'',proyectos:ses.proyectos().map(p=>{
   const ver=ses.abrir(p.proyecto)
   return {proyecto:p.proyecto,titulo:p.titulo,revision:p.revision,cantidad:ver.escenas.length,
    portada:ver.escenas[0],contexto:ver.contexto,fecha:ver.fecha,archivado:p.archivado===1}
  })}
 }
 function comprobar(d){
  const p=ses.abrir(d.proyecto)
  exigir(p.revision===d.revision,'Tu proyecto cambió en otra ventana. Vuelve a abrirlo.')
  return p
 }
 const guiaIA=director({db,org,ses,cliente:org===propietario?clienteDirector:null,activo:()=>org===propietario&&leerPanel(db,org)?.proveedores.some(p=>p.id==='vercel'&&p.activo&&p.credencial)})
 const agente=operacionesAgente(ses,()=>leerPanel(db,org))
 function encolar(id,etapa){
  limites?.trabajo(org)
  db.prepare('INSERT INTO etapas_render VALUES(?,?,?)').run(org,id,etapa)
  db.prepare("INSERT INTO renders VALUES(?,?,'espera','En cola',0)").run(org,id)
 }
 const editor=operacionesEditor({db,org,ses,salidas,limites,servidor,entrega:servidor?entrega:null,generarMiniaturas:miniaturas?.solicitar})
 const recursos=recursosIA({db,org,ses,editor,activo:servidor&&process.env.ABVIDEOS_CONTENEDOR==='1'})
 const produccion=operaciones({db,org,ses,agente:autor,salidas,encolar,cancelar:trabajo=>ejecutar('cancelar',{trabajo}),editor,recursos})
 editor.ensayos.transcribir=(d,x)=>recursos.iniciar({...d,tipo:'transcripcion',aceptarCreditos:5},produccion.presupuesto(d.proyecto),x)
 function ejecutar(op,d){
  if(Object.hasOwn(editor.ops,op))return editor.ops[op](d)
  if(Object.hasOwn(agente,op)){
   const r=agente[op](d)
   r.director=guiaIA.estado(d.proyecto)
   if(r.director.disponible)r.agentes=r.agentes.map(a=>a.id==='modelo'?{id:a.id,nombre:'Director IA',disponible:true}:a)
   if(r.presupuesto){
    const {video,voz,imagen,caracteres}=r.presupuesto
    const linea=x=>x&&({cantidad:x.cantidad,creditos:x.creditos})
    r.presupuesto={video:video.map(linea),voz:linea(voz),imagen:linea(imagen),incompleto:!video.length||!imagen||!!(caracteres&&!voz)}
   }
   return r
  }
  switch(op){
   case 'estado-produccion':return produccion.estado(ses.abrir(d.proyecto))
   case 'control-produccion':return produccion.editarControl(d)
   case 'responder-decision':return produccion.responderDecision(d)
   case 'crear-pedido-agente':return produccion.crearPedidoUsuario(d)
   case 'descartar-pedido-agente':return produccion.descartarPedidoUsuario(d)
   case 'inicio':return resumen()
   case 'panel':return ses.panel(d)
   case 'abrir':return ses.abrir(d.proyecto,d.revision)
   case 'crear':{
    const p=nuevo(d,ses.preferencias())
    return ses.crear(d.titulo,p.escenas,p.contexto)
   }
   case 'cuenta':return {...resumen(),...(servidor?{mcp:entrega('/mcp')}:{}),perfil:ses.perfil(),preferencias:preferencias(ses.preferencias()),
    movimientos:ses.movimientos()}
   case 'renombrar':return ses.renombrar(d.proyecto,d.titulo)
   case 'archivar':return ses.archivar(d.proyecto,d.archivado)
   case 'duplicar':{
    const p=ses.abrir(d.proyecto)
    return ses.crear(('Copia de '+p.titulo).slice(0,90),p.escenas,p.contexto,d.proyecto)
   }
   case 'preferencias':return preferencias(ses.preferencias(preferencias(d)))
   case 'exportar-datos':return ses.exportar()
   case 'guardar':{
    const p=preparar(d)
    return ses.guardar(d.proyecto,d.revision,p.escenas,p.contexto)
   }
   case 'plan-ia':{
    if(invitado){
     const {tomas}=planIA(comprobar(d))
     return {tomas:tomas.map(({id,prompt})=>({id,prompt})),disponible:false,soloCreditos:true}
    }
    if(produccion.control(d.proyecto)?.acceso){
     const {tomas,disponible}=planIA(comprobar(d))
     return {tomas,disponible,compartido:true}
    }
    return planIA(comprobar(d),leerPanel(db,org))
   }
   case 'cotizar':{
    if(invitado)exigir(d.modo===undefined,'Solo se admite la producción simulada.')
    const p=comprobar(d)
    const mudos=p.escenas.filter(s=>!s.frases.length).length
    exigir(!mudos||p.contexto.ficha?.voz==='ninguna',`Completa la narración de ${mudos===1?'1 clip':mudos+' clips'} antes de exportar.`)
    if(d.modo==='fal')exigirPrecio(planIA(p,leerPanel(db,org)))
    exigir(d.modo===undefined||d.modo==='ensayo','La generación externa está desactivada.')
    if(d.modo==='ensayo')exigir(planIA(p).disponible,'Faltan recursos de El faro de arena.')
    const q=ses.cotizar(d.proyecto)
    if(d.modo==='ensayo')db.prepare('INSERT INTO ensayos_render VALUES(?,?)').run(org,q.cotizacion)
    const {cotizacion,proyecto,revision,vence,maximo}=q
    return {...(invitado?{cotizacion,proyecto,revision,vence,maximo}:q),detalle:q.detalle.map(({escena,tipo,estimado,reserva,reutilizar})=>({escena,tipo,estimado,reserva,reutilizar})),saldo:ses.saldo()}
   }
   case 'confirmar':{
    const q=db.prepare('SELECT proyecto,revision FROM cotizaciones WHERE org=? AND cotizacion=?').get(org,d.cotizacion)
    exigir(q && q.proyecto===d.proyecto && q.revision===d.revision,'Cotización no válida')
    if(limites&&!db.prepare('SELECT 1 FROM trabajos WHERE org=? AND cotizacion=?').get(org,d.cotizacion))limites.trabajo(org)
    const j=ses.confirmar(d.cotizacion,d.cotizacion,d.tope)
    db.prepare("INSERT OR IGNORE INTO renders VALUES(?,?,'espera','En cola',0)").run(org,j.trabajo)
    return {id:j.trabajo}
   }
   case 'cancelar':{
    const r=consulta.all(org).find(x=>x.trabajo===d.trabajo)
    exigir(r && ['espera','montaje'].includes(r.estado),'El trabajo ya terminó.')
    const job=ses.cancelar(d.trabajo)
    if(ocupado===d.trabajo){
     ocupado=null
     hijo.send({cancelar:true})
    }
    if(job.estado!=='cancelando')progreso(d.trabajo,'cancelado','Cancelado',0)
    return {costo:job.costo}
   }
   case 'historial':return ses.historial(d.proyecto)
   default:throw Error('Operación desconocida')
  }
 }
 function archivo(req,res,match,vigente){
  const [,id,ext]=match
  const r=consulta.all(org).find(x=>x.trabajo===id&&x.estado==='listo')
  if(!r){res.writeHead(404).end();return}
  return servirMedio(req,res,path('web-'+id+'.'+ext),ext,vigente)
 }
 function servirMedio(req,res,file,ext,vigente){
  const stat=statSync(file,{throwIfNoEntry:false})
  if(!stat?.isFile())return res.writeHead(404).end()
  if(vigente&&!vigente())return res.writeHead(401).end()
  const total=stat.size
  const intervalo=req.headers.range
  let inicio=0,fin=total-1
  if(intervalo){
   const partes=intervalo.match(/^bytes=(\d*)-(\d*)$/)
   const fuera=()=>res.writeHead(416,{'Content-Range':'bytes */'+total}).end()
   if(!partes||(!partes[1]&&!partes[2]))return fuera()
   const [,desde,hasta]=partes
   const n=Number(desde),m=Number(hasta)
   if(!Number.isSafeInteger(n)||!Number.isSafeInteger(m))return fuera()
   inicio=desde?n:Math.max(0,total-m)
   fin=desde&&hasta?Math.min(m,fin):fin
   if(inicio>fin)return fuera()
  }
  res.setHeader('Content-Type',ext==='mp4'?'video/mp4':ext==='wav'?'audio/wav':ext==='jpg'?'image/jpeg':'application/x-subrip')
  res.setHeader('Content-Length',fin-inicio+1)
  res.setHeader('Accept-Ranges','bytes')
  if(intervalo)res.setHeader('Content-Range','bytes '+inicio+'-'+fin+'/'+total)
  res.statusCode=intervalo?206:200
  if(req.method==='HEAD'||total===0)return res.end()
  const flujo=createReadStream(file,{start:inicio,end:fin})
  const reloj=vigente?setInterval(()=>{
   if(!vigente())res.destroy()
  },500):null
  res.once('close',()=>{clearInterval(reloj);flujo.destroy()})
  flujo.on('error',()=>res.destroy()).pipe(res)
 }

 db.prepare("INSERT OR IGNORE INTO renders SELECT org,trabajo,'espera','Reanudando',0 FROM trabajos WHERE org=?").run(org)
 pesados.set(org,[procesar,()=>editor.procesar('exportacion'),editor.ensayos.procesar])
 ligeros.set(org,[()=>{if(!limites||limites.puedeProcesar())return editor.procesar('previa')},()=>voces.shift()?.()])
 function voz(frases,ritmo,vigente){
  limites?.verificarDisco()
  return new Promise((ok,fallo)=>{
   voces.push(()=>Promise.resolve().then(()=>{
    limites?.verificarDisco()
    if(vigente&&!vigente())throw Object.assign(Error('Inicia sesión en /acceso.'),{estado:401})
    return escuchar(frases,ritmo)
   }).then(ok,fallo))
   ligero(ligeros)
  })
 }
 function llamarProduccion(nombre,d){
  if(invitado&&d.modo==='ensayo')throw Error('Solo se admite la producción simulada.')
  const r=produccion.llamar(nombre,d)
  if(r.proyecto)r.estudio=entrega('/?proyecto='+r.proyecto)
  const hacerAbsoluto=x=>{
   for(const k of ['mp4','srt','original','variante','centro','lados'])
    if(typeof x?.[k]==='string'&&x[k].startsWith('/'))x[k]=entrega(x[k])
  }
  hacerAbsoluto(r)
  for(const t of [...(r.items??[]),...(r.trabajos??[])])hacerAbsoluto(t)
  return r
 }
 const importar=(entrada,datos,vigente)=>editor.importar(entrada,datos,maximoImportacion,vigente)
 const bloques=receptorBloques(importar)
 return {org,ses,autor,editor,produccion,agente,guiaIA,eventos,atender,llamarProduccion,cerrar(){
  bloques.cerrar()
  if(hijo){ocupado=null;hijo.kill()}
  editor.cerrar()
 }}
 async function atender(req,res,vigente){
  const local=host+':'+server.address().port
  const origen=origenSolicitud(req,local,publica)
  res.setHeader('Content-Security-Policy',"default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; media-src 'self' blob:; img-src 'self' data:; frame-ancestors 'none'; base-uri 'none'; form-action 'self'")
  res.setHeader('Cross-Origin-Resource-Policy','same-origin')
  res.setHeader('X-Content-Type-Options','nosniff')
  res.setHeader('Cache-Control','no-store')
  if(!origen)return res.writeHead(403).end()
  try{
   const camino=req.url.replace(/\?.*$/s,'')
   const ruta=paginas[camino]||camino
   if(servidor&&req.method==='GET'&&ruta==='/cuenta/SKILL.md'){
    res.setHeader('Content-Type','text/markdown; charset=utf-8')
    res.setHeader('Content-Disposition','attachment; filename="SKILL.md"')
    return res.end(readFileSync(skill,'utf8').replaceAll('http://127.0.0.1:4173',entrega('')))
   }
   if(req.method==='GET'&&ruta==='/eventos-produccion'){
    const id=new URL(req.url,origen).searchParams.get('proyecto')
    const leer=()=>{
     const p=db.prepare('SELECT proyecto,titulo,revision FROM proyectos WHERE org=? AND proyecto=?').get(org,id)
     exigir(p,'Proyecto inexistente.')
     return produccion.estado(p)
    }
    return eventos.conectar(res,id,leer,vigente)
   }
   const muestra=ruta.match(/^\/muestras\/(general|biblica)\.(mp4|jpg)$/)
   if(muestra&&['GET','HEAD'].includes(req.method)){
    const file=resolve(muestras,muestra[1]+'.'+muestra[2])
    if(!existsSync(file))return res.writeHead(404).end()
    return servirMedio(req,res,file,muestra[2],vigente)
   }
   if(req.method==='GET' && rutas.has(ruta)){
    res.setHeader('Content-Type',mime[extname(ruta)]+'; charset=utf-8')
    if(acceso&&ruta.endsWith('.html')){
     const html=readFileSync(resolve(publicDir,ruta.slice(1)),'utf8')
     if(ruta==='/acceso.html')return res.end(html.replace('<body ','<body data-servidor="1" '))
     const nombre=ses.preferencias().nombre||''
     return res.end(html.replace('<body ',()=>'<body data-servidor="1" data-externa="'+Number(recursos.activo)+'" data-rol="'+ses.perfil().rol+'" data-nombre="'+encodeURIComponent(nombre.toWellFormed())+'" '))
    }
    return res.end(readFileSync(resolve(publicDir,ruta.slice(1))))
   }
   const ensayo=ruta.match(/^\/ensayos-editor\/([a-f0-9-]{36})\/(original\.mp4|variante\.mp4|centro\.wav|lados\.wav)$/)
   if(ensayo&&['GET','HEAD'].includes(req.method)){
    const file=editor.ensayos.archivo(ensayo[1],ensayo[2])
    return file?servirMedio(req,res,file,ensayo[2].slice(-3),vigente):res.writeHead(404).end()
   }
   const montaje=ruta.match(/^\/montajes\/([a-f0-9-]{36})\.(mp4|srt)$/)
   if(montaje&&['GET','HEAD'].includes(req.method)){
    const file=editor.archivoMontaje(montaje[1],montaje[2])
    return file?servirMedio(req,res,file,montaje[2],vigente):res.writeHead(404).end()
   }
   const mini=ruta.match(/^\/miniaturas\/([a-f0-9-]{36})\/([a-f0-9-]{36})\/(\d{1,5})\.jpg$/)
   if(mini&&['GET','HEAD'].includes(req.method)){
    let file=null
    try{file=editor.miniatura(mini[1],mini[2],+mini[3])}catch{}
    return file?servirMedio(req,res,file,'jpg',vigente):res.writeHead(404).end()
   }
   const match=ruta.match(/^\/medios\/([a-f0-9-]{36})\.(mp4|srt)$/)
   if(match&&['GET','HEAD'].includes(req.method))return archivo(req,res,match,vigente)
   if(req.method!=='POST'||!ruta.startsWith('/api/'))return res.writeHead(404).end()
   if(ruta==='/api/importar'){
    // El archivo viaja como flujo binario para admitir videos largos sin cargarlo en memoria.
    if(req.headers.origin!==origen||req.headers['content-type']!=='application/octet-stream'||req.headers['x-abvideos-cliente'])
     return res.writeHead(403).end()
    const q=new URL(req.url,origen).searchParams
    const datos={proyecto:q.get('proyecto'),nombre:q.get('nombre')}
    const autorizada=()=>!res.destroyed&&(!vigente||vigente())
    const r=q.has('carga')?await bloques.recibir(req,q,datos,autorizada):await importar(req,datos,autorizada)
    res.setHeader('Content-Type','application/json; charset=utf-8')
    return res.end(JSON.stringify(r))
   }
   if(req.headers.origin!==origen||req.headers['content-type']!=='application/json')return res.writeHead(403).end()
   const d=await leerJson(req,ruta==='/api/guardar'?4000000:200000)
   if(vigente&&!vigente())return res.writeHead(401).end()
   if(ruta.startsWith('/api/produccion/')){
    if(req.headers['x-abvideos-cliente']!=='mcp')return res.writeHead(403).end()
    const nombre=ruta.slice('/api/produccion/'.length)
    const r=llamarProduccion(nombre,d)
    res.setHeader('Content-Type','application/json; charset=utf-8')
    return res.end(JSON.stringify(r))
   }
   if(req.headers['x-abvideos-cliente'])return res.writeHead(403).end()
   if(ruta==='/api/director'){
    ses.panel({accion:'ver'})
    const resultado=await guiaIA.consultar(d)
    res.setHeader('Content-Type','application/json; charset=utf-8')
    return res.end(JSON.stringify(resultado))
   }
   if(ruta==='/api/verificar-vercel'){
    ses.panel({accion:'ver'})
    exigir(verificarGateway&&d?.confirmar===true&&Object.keys(d).length===1,'Verificación no habilitada.')
    consultaGateway??=verificarGateway().finally(()=>{consultaGateway=null})
    const {estado}=await consultaGateway
    res.setHeader('Content-Type','application/json; charset=utf-8')
    return res.end(JSON.stringify({estado}))
   }
   if(ruta==='/api/verificar-fal'){
    ses.panel({accion:'ver'})
    exigir(verificar && d?.confirmar===true && Object.keys(d).length===1,'Verificación de fal.ai no habilitada.')
    consultaFal??=verificar().finally(()=>{consultaFal=null})
    const estado=await consultaFal
    res.setHeader('Content-Type','application/json; charset=utf-8')
    return res.end(JSON.stringify(estado))
   }
   if(ruta==='/api/cotizar-fal'){
    ses.panel({accion:'ver'})
    exigir(estimar && d?.confirmar===true && Object.keys(d).length===3,'Consulta de precios de fal.ai no habilitada.')
    comprobar(d)
    cotizacionFal??=estimar().finally(()=>{cotizacionFal=null})
    const r=await cotizacionFal
    const fallos={
     configuracion:'Revisa FAL_KEY en el archivo .env del servidor.',
     rechazo:'fal.ai rechazó la consulta de precios (HTTP '+r.codigo+').',
     sin_confirmar:'No se pudo confirmar la tarifa de cuenta en USD.',
     red:'No se pudo conectar con fal.ai.'
    }
    exigir(r.estado==='cuenta',fallos[r.estado]||'Respuesta de precios desconocida.')
    res.setHeader('Content-Type','application/json; charset=utf-8')
    return res.end(JSON.stringify({origen:'fal',tarifas:tarifasFal(r.items,leerPanel(db,org))}))
   }
   if(ruta==='/api/escuchar'){
    const p=comprobar(d),s=p.escenas.find(x=>x.id===d.escena)
    exigir(s,'Escena inexistente')
    if(servidor)exigir(s.frases.reduce((n,f)=>n+f.length,0)<=1400,'Selecciona una narración de hasta 1400 caracteres para la vista previa.')
    const wav=await voz(s.frases,p.contexto.ritmo,vigente)
    if(vigente&&!vigente())return res.writeHead(401).end()
    res.setHeader('Content-Type','audio/wav')
    return res.end(wav)
   }
   const result=ejecutar(ruta.slice(5),d)
   res.setHeader('Content-Type','application/json; charset=utf-8')
   res.end(JSON.stringify(result))
  }catch(e){
   if(!req.complete)req.resume()
   const interno=(invitado||req.url.startsWith('/api/produccion/'))&&/fal\b|elevenlabs|apimart|vercel|proveedor|USD|modelo|tarifa|gateway|costo|precio|\$/i.test(e.message)
   const error=!interno&&e.constructor===Error&&!e.code&&e.message.length<120?e.message:
    req.url==='/api/escuchar'?(process.platform==='linux'?'No se pudo sintetizar la voz de borrador.':'No se pudo sintetizar la voz de Windows.'):'No se pudo completar la operación. Revisa los datos.'
   if(e.estado===413&&!res.destroyed)res.setHeader('Connection','close')
   if(!res.destroyed)res.writeHead(e.estado??400,{'Content-Type':'application/json; charset=utf-8'}).end(JSON.stringify({error}))
  }
 }
 }
 // El anfitrión selecciona la organización. Ninguna ruta acepta un selector del cliente.
 const ajustesHttp=servidor?{headersTimeout:15000,requestTimeout:300000,keepAliveTimeout:5000,
  maxHeaderSize:16384,connectionsCheckingInterval:5000}:{}
 const server=createServer(ajustesHttp,(req,res)=>{
  if(acceso){
   const local=host+':'+server.address().port
   const llamar=(org,nombre,datos)=>{
    try{return contexto(org).llamarProduccion(nombre,datos)}
    catch(e){
     if(e.constructor===Error&&!e.code&&e.message.length<120&&!/fal\b|elevenlabs|apimart|vercel|proveedor|usd|modelo|tarifa|gateway|precio|\$/i.test(e.message))throw e
     throw Error('No se pudo completar la operación. Revisa los datos.')
    }
   }
   return acceso(req,res,local,contexto,llamar).catch(()=>{
    if(res.headersSent)res.destroy()
    else res.writeHead(500).end()
   })
  }
  let org
  try{org=resolverOrganizacion?resolverOrganizacion(req):propietario}
  catch{return res.writeHead(403).end()}
  const ctx=contexto(org)
  if(!ctx)return res.writeHead(403).end()
  return ctx.atender(req,res)
 })
 if(servidor)server.maxConnections=128
 for(const {org} of db.prepare('SELECT org FROM organizaciones').all())contexto(org)
 let reloj,limpieza
 server.once('listening',()=>{
  reloj=setInterval(()=>{
   try{if(!limites||limites.puedeProcesar())pesado(pesados)}catch{console.error('Error al consultar la cola de producción.')}
   try{ligero(ligeros)}catch{console.error('Error al consultar la cola de vistas previas y voz.')}
   try{miniaturas?.procesar()}catch{console.error('Error al consultar la cola de miniaturas.')}
  },250)
  try{limpieza=iniciarLimpieza({db,ahora})}catch{console.error('No se pudo iniciar la limpieza de caché.')}
  console.log(contenedor?'ABVideos listo en la red interna.':'ABVideos en http://'+host+':'+server.address().port)
 })
 const cerrar=server.close.bind(server)
 server.close=(...args)=>{for(const c of contextos.values())c.eventos.cerrar();return cerrar(...args)}
 server.on('close',()=>{
  clearInterval(reloj)
  limpieza?.cerrar()
  miniaturas?.cerrar()
  for(const c of contextos.values())c.cerrar()
  cola.cerrar();prov.cerrar();motor.cerrar()
 })
 return server.listen(puerto,contenedor?'0.0.0.0':host)
}
if(import.meta.main)iniciar()
