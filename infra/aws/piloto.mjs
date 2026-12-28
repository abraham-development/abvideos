import {readFileSync,writeFileSync,mkdirSync,copyFileSync,readdirSync,lstatSync} from 'node:fs'
import {resolve,extname} from 'node:path'
import {createHash} from 'node:crypto'
import {validarActivo} from './paquete.mjs'

const base=resolve(import.meta.dirname,'piloto')
const original=resolve(import.meta.dirname,'../../prototypes/estudio/public')
export function prepararBackend(salida,conexion){
 const raiz=resolve(salida,'..')
 copyFileSync(resolve(base,'amplify.jsonc'),resolve(raiz,'amplify.jsonc'))
 mkdirSync(resolve(raiz,'migrations'))
 for(const f of readdirSync(resolve(base,'migrations'))){
  const origen=resolve(base,'migrations',f)
  if(!/^\d{14}_[a-z0-9_]+\.sql$/.test(f)||!lstatSync(origen).isFile())throw Error('Migración no válida.')
  copyFileSync(origen,resolve(raiz,'migrations',f))
 }
 if(!conexion)return salida
 const {BackendUrl,PublishableKey}=conexion
 const url=new URL(BackendUrl)
 if(url.protocol!=='https:'||!url.hostname.endsWith('.backend.amplify.app')||url.username||url.password||url.search||url.hash||
  !PublishableKey||typeof PublishableKey!=='string'||conexion.EnvironmentName!=='preview'||
  conexion.AppName!=='web-abraham-abvideos')throw Error('Falta la configuración pública de preview.')
 const textos=new Map()
 function incluir(directorio,nombre,destino=nombre){
  const origen=resolve(directorio,nombre)
  if(!lstatSync(origen).isFile())throw Error('Se requiere un archivo regular.')
  let texto=readFileSync(origen,'utf8')
  validarActivo('/'+(destino.endsWith('.js')?'app.js':destino),texto)
  // Los estilos del panel local se limitan a su contenedor para no alterar el resto del piloto.
  if(destino==='admin.css')texto='#panelIA{\n'+texto+'\n}\n'
  if(destino==='index.html')texto=texto.replace('__ORIGEN__',url.origin)
  textos.set(destino,texto)
 }
 for(const f of ['plantillas.js','modelo.js','tarifas.js','produccion.js','iconos.js','panel-ia.js','panel-datos.js','logo.svg'])incluir(original,f)
 incluir(original,'admin.css')
 for(const f of ['plan.js','estudio.css'])incluir(resolve(base,'../preview'),f)
 for(const f of ['index.html','cuenta.js','sesion.js','cuenta.css','invitados.js','panel.js','espacio.js'])incluir(base,f)
 textos.set('conexion.json',JSON.stringify({url:BackendUrl.replace(/\/$/,''),publica:PublishableKey}))
 // La red de AWS ignora ?v= al guardar copias. Cada versión usa nombres propios para no mezclar archivos.
 const version=createHash('sha256').update(JSON.stringify([...textos])).digest('hex').slice(0,12)
 const publico=n=>n==='index.html'?n:n.slice(0,-extname(n).length)+'-'+version+extname(n)
 for(const [nombre,texto] of textos){
  const enlazado=texto.replace(/(["'])\.\/([a-z0-9-]+\.(?:js|css|svg|json))\1/g,(_,q,n)=>{
   if(!textos.has(n))throw Error('Falta en el paquete: '+n)
   return q+'./'+publico(n)+q
  })
  writeFileSync(resolve(salida,publico(nombre)),enlazado,{flag:'wx'})
 }
 return salida
}
