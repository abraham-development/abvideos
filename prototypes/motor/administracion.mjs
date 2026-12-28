import {exigir} from './base.mjs'
import {inicial,completar,cambiar,cuenta,entero,resumir,comprobarTope,protegidos} from '../estudio/public/panel-datos.js'
export {cuenta,protegidos}

export function abrirPanel(db,org){
 db.prepare('INSERT OR IGNORE INTO panel VALUES(?,1,?)').run(org,JSON.stringify(inicial()))
 const {version,...c}=leerPanel(db,org)
 if(completar(c))db.prepare('UPDATE panel SET version=version+1,datos=? WHERE org=? AND version=?')
  .run(JSON.stringify(c),org,version)
}
export function leerPanel(db,org){
 const r=db.prepare('SELECT * FROM panel WHERE org=?').get(org)
 return r?{...JSON.parse(r.datos),version:r.version}:null
}
export const versionPanel=c=>c?'panel-'+c.version:'simulacion-1'

export function consumo(db,org,fecha){
 const filas=db.prepare(`SELECT j.creado fecha,t.estado,t.costo creditos,
   json_extract(t.entrada,'$.cuenta') cuenta,p.titulo origen
   FROM tareas t JOIN trabajos j USING(org,trabajo)
   JOIN cotizaciones c USING(org,cotizacion) JOIN proyectos p USING(org,proyecto)
   WHERE t.org=? AND json_type(t.entrada,'$.cuenta')='object'
   AND (t.costo>0 OR t.estado IN ('pendiente','enviando','conciliando'))
   UNION ALL SELECT fecha,'lista',creditos,cuenta,'Prueba del panel' FROM ensayos WHERE org=?
   ORDER BY fecha DESC`).all(org,org)
 return resumir(filas.map(f=>({...f,cuenta:JSON.parse(f.cuenta)})),fecha)
}
export function validarTope(db,org,c,fecha,costo){
 if(c&&costo)comprobarTope(consumo(db,org,fecha),c,costo)
}
export function administrar(db,org,d,fecha){
 abrirPanel(db,org)
 const c=leerPanel(db,org)
 if(d.accion==='ensayo'){
  exigir(typeof d.solicitud==='string'&&/^[a-f0-9-]{36}$/.test(d.solicitud),'Solicitud inválida.')
  const anterior=db.prepare('SELECT pedido FROM ensayos WHERE org=? AND solicitud=?').get(org,d.solicitud)
  const pedido=JSON.stringify([d.version,d.id,d.cantidad])
  if(anterior)exigir(anterior.pedido===pedido,'Solicitud ya utilizada.')
  else{
   exigir(c.version===d.version,'La configuración cambió. Actualiza el panel.')
   const a=cuenta(c,c.modelos.find(m=>m.id===d.id),entero(d.cantidad,1,100000))
   validarTope(db,org,c,fecha,a.costo)
   db.prepare('INSERT INTO ensayos VALUES(?,?,?,?,?,?)').run(org,d.solicitud,pedido,fecha,a.creditos,JSON.stringify(a))
  }
 }else if(d.accion!=='ver'){
  exigir(c.version===d.version,'La configuración cambió. Actualiza el panel.')
  cambiar(c,d)
  const {version,...datos}=c
  db.prepare('UPDATE panel SET version=version+1,datos=? WHERE org=?').run(JSON.stringify(datos),org)
 }
 return {config:leerPanel(db,org),uso:consumo(db,org,fecha)}
}
