import {lstatSync,readFileSync,mkdirSync,mkdtempSync,writeFileSync} from 'node:fs'
import {resolve} from 'node:path'
import {rutas} from '../../prototypes/estudio/archivos-web.mjs'

const raiz=resolve(import.meta.dirname,'../..')
const fuente=resolve(raiz,'prototypes/estudio/public')

export function validarActivo(ruta,contenido){
 if(!rutas.has(ruta)||!/^\/[a-z0-9-]+\.(js|css|html|svg)$/.test(ruta))
  throw Error('Archivo fuera del inventario de la interfaz')
 if(/-----BEGIN [^\n]*PRIVATE KEY|(?:AKIA|ASIA)[A-Z0-9]{16}|(?:FAL_KEY|ELEVENLABS_API_KEY|APIMART_API_KEY|AI_GATEWAY_API_KEY|AWS_SECRET_ACCESS_KEY)\s*[:=]|\b(?:sk-ant-|sk-proj-|vck_)[\w-]{16,}/i.test(contenido))
  throw Error('Posible credencial en '+ruta)
}

export function paquete(){
 const archivos=[]
 for(const ruta of rutas){
  const nombre=ruta.slice(1),origen=resolve(fuente,nombre)
  if(!lstatSync(origen).isFile())throw Error('Se requiere un archivo regular')
  const contenido=readFileSync(origen)
  validarActivo(ruta,contenido)
  archivos.push({nombre,contenido})
 }
 const base=resolve(raiz,'.tools/aws')
 mkdirSync(base,{recursive:true})
 const destino=mkdtempSync(resolve(base,'web-'))
 for(const {nombre,contenido} of archivos)writeFileSync(resolve(destino,nombre),contenido,{flag:'wx'})
 return destino
}
if(import.meta.main)console.log('Interfaz local para revisión:',paquete())
