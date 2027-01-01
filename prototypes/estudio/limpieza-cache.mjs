import {existsSync,lstatSync,readdirSync,readFileSync,realpathSync,rmSync} from 'node:fs'
import {basename,join,relative,resolve,sep} from 'node:path'

const herramientas=resolve(import.meta.dirname,'../../.tools')
const pilotoMedios=process.env.ABVIDEOS_PILOTO_ID
if(pilotoMedios!==undefined&&!/^funnel-[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/.test(pilotoMedios))
 throw Error('Identificador inválido para el laboratorio de Funnel.')
const dir=resolve(herramientas,pilotoMedios??'faro')

const MB=1000000,GB=1000*MB
const HORA=3600000,DIA=24*HORA
const hash64=/^[a-f0-9]{64}$/
const uuid=/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/

function entero(v,predeterminado,nombre,minimo){
 if(v===undefined||v==='')return predeterminado
 if(!/^\d+$/.test(String(v))||!Number.isSafeInteger(+v)||+v<minimo)throw Error('Valor inválido para '+nombre+'.')
 return +v
}

export function configuracionLimpieza(env=process.env){
 const activa=env.ABVIDEOS_CACHE_LIMPIEZA
 if(activa!==undefined&&activa!==''&&activa!=='0'&&activa!=='1')throw Error('Valor inválido para ABVIDEOS_CACHE_LIMPIEZA.')
 return {
  activa:activa!=='0',
  maxBytes:entero(env.ABVIDEOS_CACHE_MAX_BYTES,2*GB,'ABVIDEOS_CACHE_MAX_BYTES',1),
  maxEdad:entero(env.ABVIDEOS_CACHE_MAX_EDAD_MS,7*DIA,'ABVIDEOS_CACHE_MAX_EDAD_MS',1),
  minEdad:entero(env.ABVIDEOS_CACHE_MIN_EDAD_MS,DIA,'ABVIDEOS_CACHE_MIN_EDAD_MS',1),
  tempEdad:entero(env.ABVIDEOS_TEMP_MAX_EDAD_MS,6*HORA,'ABVIDEOS_TEMP_MAX_EDAD_MS',1),
  intervalo:entero(env.ABVIDEOS_CACHE_INTERVALO_MS,HORA,'ABVIDEOS_CACHE_INTERVALO_MS',0)
 }
}

function dentro(raiz,destino){
 const rel=relative(raiz,destino)
 return rel===''||(!rel.startsWith('..')&&rel!=='..'&&!rel.startsWith(sep))
}

function infoSegura(raizReal,ruta){
 try{
  const st=lstatSync(ruta)
  if(st.isSymbolicLink())return null
  if(!dentro(raizReal,realpathSync(ruta)))return null
  return st
 }catch{return null}
}

function consulta(db,sql){
 if(!db)return []
 try{return db.prepare(sql).all()}catch{return []}
}

function leerJson(ruta){
 try{return JSON.parse(readFileSync(ruta,'utf8'))}catch{return null}
}

function agregar(protegidos,raiz,rel){
 if(typeof rel!=='string'||!rel||rel.includes('\0'))return
 const abs=resolve(raiz,rel)
 if(!dentro(resolve(raiz),abs))return
 protegidos.add(abs)
 if(/\.(mp4|pcm)$/.test(abs)){
  protegidos.add(abs+'.sha256')
  protegidos.add(abs.replace(/\.(mp4|pcm)$/,'.srt'))
 }
 if(abs.endsWith('.s16'))protegidos.add(abs+'.ok')
}

function protegerPlan(protegidos,raiz,plan){
 for(const s of plan?.timeline??[]){
  agregar(protegidos,raiz,s.file)
  agregar(protegidos,raiz,s.audioFile)
 }
}

function protegerPedido(protegidos,raiz,pedido){
 const recursos=pedido?.recursos??pedido?.pedido?.recursos
 if(recursos&&typeof recursos==='object')
  for(const r of Object.values(recursos))if(r?.archivo)agregar(protegidos,raiz,r.archivo)
 protegerPlan(protegidos,raiz,pedido?.plan??pedido)
}

function trabajosActivos(db){
 return [
  ...consulta(db,"SELECT trabajo,'web-' prefijo FROM renders WHERE estado IN ('espera','montaje')"),
  ...consulta(db,"SELECT trabajo,'montaje-' prefijo FROM montajes_render WHERE estado IN ('espera','montaje')"),
  ...consulta(db,"SELECT trabajo,'ensayo-editor-' prefijo FROM ensayos_editor WHERE estado IN ('espera','procesando')"),
  ...consulta(db,"SELECT trabajo,'tramo-' prefijo FROM solicitudes_ia WHERE estado IN ('espera','procesando')")
 ]
}

export function archivosProtegidos(db,raiz){
 const protegidos=new Set()
 for(const {archivo} of consulta(db,'SELECT DISTINCT archivo FROM recursos_proyecto'))agregar(protegidos,raiz,archivo)
 for(const {sha256} of consulta(db,'SELECT DISTINCT sha256 FROM recursos_proyecto'))
  if(hash64.test(sha256))protegidos.add(resolve(raiz,'cache/mini-'+sha256))
 const trabajos=[
  ...consulta(db,"SELECT trabajo,'web-' prefijo FROM renders"),
  ...consulta(db,"SELECT trabajo,'montaje-' prefijo FROM montajes_render"),
  ...consulta(db,"SELECT trabajo,'ensayo-editor-' prefijo FROM ensayos_editor")
 ]
 for(const {trabajo,prefijo} of trabajos){
  if(!uuid.test(trabajo))continue
  const base=prefijo+trabajo
  for(const ext of ['.mp4','.srt','.json','.f32','.plan.json','.pedido.json','-variante.mp4','-centro.wav','-lados.wav','.resultado.json'])
   agregar(protegidos,raiz,base+ext)
  protegerPlan(protegidos,raiz,leerJson(resolve(raiz,base+'.json'))??leerJson(resolve(raiz,base+'.plan.json')))
 }
 for(const {trabajo,prefijo} of trabajosActivos(db)){
  if(!uuid.test(trabajo))continue
  const base=prefijo==='tramo-'?'tramo-'+trabajo:prefijo+trabajo
  agregar(protegidos,raiz,base+(prefijo==='tramo-'?'.wav':'.pedido.json'))
  agregar(protegidos,raiz,base+'.ffconcat')
  agregar(protegidos,raiz,base+'.mp4')
  agregar(protegidos,raiz,base+'.s16')
  protegerPedido(protegidos,raiz,leerJson(resolve(raiz,(prefijo==='tramo-'?prefijo+trabajo:base)+'.pedido.json')))
  const lista=resolve(raiz,base+'.ffconcat')
  if(!existsSync(lista))continue
  try{
   for(const linea of readFileSync(lista,'utf8').split('\n')){
    const m=linea.match(/^file '([^']+)'$/)
    if(m)agregar(protegidos,raiz,m[1])
   }
  }catch{}
 }
 return protegidos
}

function protegido(protegidos,ruta){
 if(protegidos.has(ruta))return true
 for(const p of protegidos)if(p.startsWith(ruta+sep)||ruta.startsWith(p+sep))return true
 if(/\.(mp4|pcm)$/.test(ruta)&&(protegidos.has(ruta+'.sha256')||protegidos.has(ruta.replace(/\.(mp4|pcm)$/,'.srt'))))return true
 return false
}

function* caminar(raizReal,carpeta){
 if(!infoSegura(raizReal,carpeta)?.isDirectory())return
 let nombres
 try{nombres=readdirSync(carpeta)}catch{return}
 for(const nombre of nombres){
  const ruta=join(carpeta,nombre),st=infoSegura(raizReal,ruta)
  if(!st)continue
  if(st.isDirectory())yield* caminar(raizReal,ruta)
  else if(st.isFile())yield {ruta,st}
 }
}

function borrarArchivo(raizReal,ruta){
 const st=infoSegura(raizReal,ruta)
 if(!st?.isFile())return 0
 try{rmSync(ruta,{force:true});return st.size}catch{return 0}
}

function borrarArbol(raizReal,ruta){
 const st=infoSegura(raizReal,ruta)
 if(!st)return 0
 if(st.isFile())return borrarArchivo(raizReal,ruta)
 if(!st.isDirectory())return 0
 let bytes=0
 try{
  for(const nombre of readdirSync(ruta))bytes+=borrarArbol(raizReal,join(ruta,nombre))
  rmSync(ruta,{recursive:true,force:true})
 }catch{}
 return bytes
}

function companeros(ruta){
 if(ruta.endsWith('.mp4')||ruta.endsWith('.pcm'))return [ruta+'.sha256',ruta.replace(/\.(mp4|pcm)$/,'.srt')]
 if(ruta.endsWith('.s16'))return [ruta+'.ok']
 return []
}

function relDe(raiz,ruta){return relative(raiz,ruta).split(sep).join('/')}

function esTemporal(rel){
 const n=basename(rel)
 if(n.endsWith('.part')||n.endsWith('.tmp'))return true
 if(rel.startsWith('tmp/')||rel.includes('/tmp/'))return true
 if(/^titulo-[a-f0-9-]{36}(\/|$)/.test(rel))return true
 if(/^recursos\/[a-f0-9-]{36}\.part$/.test(rel))return true
 if(/^cache\/[a-f0-9-]{36}\.(mp4|s16|wav)$/.test(rel))return true
 if(/^tramo-[a-f0-9-]{36}\.wav$/.test(rel))return true
 if(/\.\d+\.tmp$/.test(n))return true
 if(/\.\d+\.mp4$/.test(n)&&!/^(web|montaje|ensayo-editor)-/.test(n))return true
 if(/^(web|montaje|ensayo-editor)-[a-f0-9-]{36}\.(ffconcat|s16)$/.test(n))return true
 if(/^voz\/[a-f0-9-]{36}\.(entrada|salida)\.json$/.test(rel))return true
 return false
}

function esCache(rel){return rel.startsWith('cache/')||rel.startsWith('voz/')}

function recolectar(raiz,raizReal,protegidos){
 const archivos=[]
 const vistos=new Set()
 const tomar=(ruta,st)=>{
  if(vistos.has(ruta)||protegido(protegidos,ruta))return
  vistos.add(ruta)
  archivos.push({ruta,st,rel:relDe(raiz,ruta),bytes:st.size,mtime:st.mtimeMs})
 }
 for(const sub of ['cache','voz','tmp']){
  const carpeta=join(raiz,sub)
  if(existsSync(carpeta))for(const x of caminar(raizReal,carpeta))tomar(x.ruta,x.st)
 }
 const recursos=join(raiz,'recursos')
 if(existsSync(recursos)){
  try{
   for(const nombre of readdirSync(recursos)){
    if(!nombre.endsWith('.part'))continue
    const ruta=join(recursos,nombre),st=infoSegura(raizReal,ruta)
    if(st?.isFile())tomar(ruta,st)
   }
  }catch{}
 }
 let nombres=[]
 try{nombres=readdirSync(raiz)}catch{}
 for(const nombre of nombres){
  const ruta=join(raiz,nombre),st=infoSegura(raizReal,ruta)
  if(!st)continue
  if(st.isDirectory()&&/^titulo-[a-f0-9-]{36}$/.test(nombre)){
   if(protegido(protegidos,ruta))continue
   let bytes=0,mtime=st.mtimeMs
   for(const x of caminar(raizReal,ruta)){bytes+=x.st.size;mtime=Math.max(mtime,x.st.mtimeMs)}
   archivos.push({ruta,st,rel:nombre,bytes,mtime,dir:true})
   continue
  }
  if(st.isFile())tomar(ruta,st)
 }
 return archivos
}

export function limpiarCache({raiz=dir,db=null,ahora=Date.now(),config=configuracionLimpieza(),tmpExtra=[]}={}){
 if(!config.activa)return {borrados:0,bytes:0,omitido:true}
 const raizAbs=resolve(raiz)
 if(!existsSync(raizAbs))return {borrados:0,bytes:0}
 let raizReal
 try{raizReal=realpathSync(raizAbs)}catch{return {borrados:0,bytes:0}}
 const protegidos=archivosProtegidos(db,raizAbs)
 const archivos=recolectar(raizAbs,raizReal,protegidos)
 for(const extra of tmpExtra){
  if(!extra||!existsSync(extra))continue
  let extraReal
  try{extraReal=realpathSync(extra)}catch{continue}
  if(dentro(raizReal,extraReal))continue
  for(const x of caminar(extraReal,extraReal)){
   if(protegido(protegidos,x.ruta))continue
   archivos.push({ruta:x.ruta,st:x.st,rel:x.ruta,bytes:x.st.size,mtime:x.st.mtimeMs,fuera:true,raizExtra:extraReal})
  }
 }
 let borrados=0,bytes=0
 const quitar=item=>{
  const base=item.fuera?item.raizExtra:raizReal
  const n=item.dir?borrarArbol(base,item.ruta):borrarArchivo(base,item.ruta)
  if(!n)return
  borrados++
  bytes+=n
  if(item.dir||item.fuera)return
  for(const extra of companeros(item.ruta)){
   if(protegido(protegidos,extra))continue
   const m=borrarArchivo(raizReal,extra)
   if(m){borrados++;bytes+=m}
  }
 }
 for(const item of archivos){
  const temporal=item.dir||item.fuera||esTemporal(item.rel)
  if(temporal&&ahora-item.mtime>=config.tempEdad)quitar(item)
 }
 const cache=archivos.filter(x=>!x.dir&&!x.fuera&&esCache(x.rel)&&existsSync(x.ruta)&&!protegido(protegidos,x.ruta))
 const vencidos=cache.filter(x=>ahora-x.mtime>=Math.max(config.minEdad,config.maxEdad)).sort((a,b)=>a.mtime-b.mtime)
 for(const item of vencidos)quitar(item)
 let vivos=cache.filter(x=>existsSync(x.ruta))
 let total=vivos.reduce((n,x)=>n+x.bytes,0)
 if(total>config.maxBytes){
  for(const item of vivos.filter(x=>ahora-x.mtime>=config.minEdad).sort((a,b)=>a.mtime-b.mtime)){
   if(total<=config.maxBytes)break
   quitar(item)
   if(!existsSync(item.ruta))total-=item.bytes
  }
 }
 return {borrados,bytes}
}

function temporalesEstudio(){
 const extras=[resolve(dir,'tmp')]
 if(!pilotoMedios)extras.push(resolve(dir,'../estudio/tmp'))
 return extras
}

export function iniciarLimpieza({db,env=process.env,ahora=Date.now,raiz=dir,tmpExtra}={}){
 const config=configuracionLimpieza(env)
 const extras=tmpExtra??temporalesEstudio()
 let reloj,ocupado=false
 const pasar=()=>{
  if(!config.activa||ocupado)return null
  ocupado=true
  try{return limpiarCache({raiz,db,ahora:ahora(),config,tmpExtra:extras})}
  catch{console.error('No se pudo limpiar la caché.');return null}
  finally{ocupado=false}
 }
 pasar()
 if(config.activa&&config.intervalo>0){
  reloj=setInterval(pasar,config.intervalo)
  reloj.unref?.()
 }
 return {config,pasar,cerrar(){clearInterval(reloj)}}
}
