import {readFileSync,writeFileSync,mkdirSync,copyFileSync,readdirSync,lstatSync} from 'node:fs'
import {resolve} from 'node:path'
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
 function incluir(directorio,nombre,destino=nombre){
  const origen=resolve(directorio,nombre)
  if(!lstatSync(origen).isFile())throw Error('Se requiere un archivo regular.')
  let texto=readFileSync(origen,'utf8')
  validarActivo('/'+(destino.endsWith('.js')?'app.js':destino),texto)
  if(destino==='index.html')texto=texto.replace('__ORIGEN__',url.origin)
  writeFileSync(resolve(salida,destino),texto,{flag:'wx'})
 }
 for(const f of ['plantillas.js','modelo.js','tarifas.js','produccion.js','logo.svg'])incluir(original,f)
 for(const f of ['plan.js','estudio.css'])incluir(resolve(base,'../preview'),f)
 for(const f of ['index.html','cuenta.js','sesion.js','cuenta.css','invitados.js'])incluir(base,f)
 writeFileSync(resolve(salida,'conexion.json'),JSON.stringify({url:BackendUrl.replace(/\/$/,''),publica:PublishableKey}),{flag:'wx'})
 return salida
}
