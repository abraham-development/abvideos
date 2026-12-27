import {Motor} from '../motor/motor.mjs'
import {abrir} from '../motor/base.mjs'
import {ProveedorLocal} from '../motor/proveedor.mjs'
import {Trabajador} from '../motor/trabajador.mjs'
import {ejemplo} from './modelo.mjs'

export function sesionLocal(lab,inicioVacio){
 const db=abrir(lab,'motor.sqlite')
 const motor=new Motor(lab,Date.now,db)
 const prov=new ProveedorLocal(lab)
 const cola=new Trabajador(lab,prov)
 const org=db.prepare('SELECT org FROM organizaciones LIMIT 1').get()?.org ??
   motor.crearOrganizacion('Estudio local','local',inicioVacio?0:1000)
 const ses=motor.sesion(org,'local')
 ses.miembro('produccion-local','autor')
 const autor=motor.sesion(org,'produccion-local')
 ses.panel()
 if(!inicioVacio&&!ses.proyectos().length){
  const p=ejemplo()
  ses.crear('El faro de arena',p.escenas,p.contexto)
 }
 return {db,motor,prov,cola,org,ses,autor}
}
