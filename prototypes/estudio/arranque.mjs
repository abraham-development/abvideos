import {configurarOrigen} from './origen.mjs'
import {readFileSync} from 'node:fs'
if(process.env.ABVIDEOS_SERVIDOR!=='1'||process.env.ABVIDEOS_CONTENEDOR!=='1'||!configurarOrigen(process.env.ABVIDEOS_URL_PUBLICA)||process.env.ABVIDEOS_PILOTO_ID)
 throw Error('Configura el modo servidor y el origen HTTPS para Dokploy.')
if(!readFileSync('/proc/self/mountinfo','utf8').split('\n').some(l=>l.split(' ')[4]==='/app/.tools'))
 throw Error('Monta un volumen persistente en /app/.tools.')
const {iniciar}=await import('./servidor.mjs')
const app=iniciar()
for(const signal of ['SIGTERM','SIGINT'])process.once(signal,()=>app.close())
