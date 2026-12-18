import {workerData, parentPort} from 'node:worker_threads'
import {Motor} from '../prototypes/motor/motor.mjs'
import {ProveedorLocal} from '../prototypes/motor/proveedor.mjs'
import {Trabajador} from '../prototypes/motor/trabajador.mjs'

const {lab,org,fecha,control,solicitud,oferta} = workerData
const reloj = ()=>fecha
const motor = new Motor(lab,reloj)
const proveedor = new ProveedorLocal(lab)
const trabajador = new Trabajador(lab,proveedor,reloj)
try {
  parentPort.postMessage('preparado')
  if (Atomics.wait(control,0,0,8000)==='timed-out') throw Error('Tiempo de espera agotado')
  const dato = oferta ?
    motor.sesion(org,'admin').confirmar(oferta.cotizacion,solicitud,oferta.maximo).trabajo :
    trabajador.paso(org)
  parentPort.postMessage({dato})
} catch(error) {
  parentPort.postMessage({error:error.message})
} finally {
  trabajador.cerrar()
  proveedor.cerrar()
  motor.cerrar()
}
