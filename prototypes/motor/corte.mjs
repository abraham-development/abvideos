// Se ejecuta en otro proceso. La salida abrupta deja al motor sin confirmación.
import {ProveedorLocal} from './proveedor.mjs'
import {Trabajador} from './trabajador.mjs'

const [lab,org,fecha,fase] = process.argv.slice(2)
const proveedor = new ProveedorLocal(lab)
const trabajador = new Trabajador(lab,proveedor,()=>Number(fecha))
const cortar = () => process.exit(86)
trabajador.paso(org,fase==='antes' ? {alTomar:cortar} : {alResponder:cortar})
throw new Error('No se encontró trabajo para la prueba de interrupción')
