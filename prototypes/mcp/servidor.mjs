import {createInterface} from 'node:readline'
import {llamar} from './cliente-estudio.mjs'
import {fallo,responder} from './mensajes.mjs'

// stdout se reserva para JSON-RPC.
for await(const linea of createInterface({input:process.stdin,crlfDelay:Infinity})){
 if(!linea.trim())continue
 let mensaje,respuesta
 try{mensaje=JSON.parse(linea)}catch{respuesta=fallo(null,-32700,'JSON inválido.')}
 respuesta??=await responder(mensaje,llamar)
 if(respuesta)process.stdout.write(JSON.stringify(respuesta)+'\n')
}
