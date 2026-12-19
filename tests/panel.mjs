import {randomUUID} from 'node:crypto'
import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Motor} from '../prototypes/motor/motor.mjs'
import {ProveedorLocal} from '../prototypes/motor/proveedor.mjs'
import {Trabajador} from '../prototypes/motor/trabajador.mjs'
import {abrir} from '../prototypes/motor/base.mjs'

function preparar(t){
 const lab='admin-'+randomUUID()
 let tiempo=Date.parse('2026-12-31T04:59:00Z')
 const reloj=()=>tiempo
 const motor=new Motor(lab,reloj),prov=new ProveedorLocal(lab),cola=new Trabajador(lab,prov,reloj)
 t.after(()=>{cola.cerrar();prov.cerrar();motor.cerrar()})
 const org=motor.crearOrganizacion('Local','ab',500)
 const s=motor.sesion(org,'ab')
 const proyecto=()=>s.crear('Prueba',[{id:'uno',descripcion:'El faro',frases:['Hola']}]).proyecto
 const cfg=()=>s.panel().config
 const uso=()=>s.panel().uso
 const guardar=d=>s.panel({version:cfg().version,...d})
 const limites=(diario,mensual=diario)=>guardar({accion:'limites',diario,mensual,valor:10000,meta:50})
 const sim=()=>guardar({accion:'ensayo',id:'imagen-fal',cantidad:1,solicitud:randomUUID()})
 const confirmar=q=>s.confirmar(q.cotizacion,q.cotizacion,q.maximo)
 cfg()
 return {s,org,motor,lab,reloj,cola,cfg,uso,guardar,proyecto,limites,confirmar,sim,avanzar:ms=>tiempo+=ms}
}
test('El panel está limitado a administradores y a una sola organización',t=>{
 const {s,org,motor,sim,uso,guardar}=preparar(t)
 for(const rol of ['autor','lector']){
  s.miembro(rol,rol)
  assert.throws(()=>motor.sesion(org,rol).panel(),/denegado/)
 }
 sim()
 const vecino=motor.sesion(motor.crearOrganizacion('Vecino','ab',100),'ab')
 assert.equal(vecino.panel().uso.diario,0)
 assert.equal(uso().diario,5000)
 assert.throws(()=>guardar({accion:'proveedor',nombre:'https://ejemplo',activo:true,credencial:true}),/nombre/)
 assert.throws(()=>guardar({accion:'limites',diario:-1,mensual:10,meta:50,valor:1}),/intervalo/)
})
test('Cambio de tarifa invalida cotizaciones y conserva importes ya aceptados',t=>{
 const {s,cfg,guardar,confirmar,proyecto,cola,uso,org}=preparar(t)
 const p=proyecto(),vieja=s.cotizar(p)
 const m=cfg().modelos[0]
 guardar({...m,accion:'modelo',creditos:9})
 assert.throws(()=>confirmar(vieja),/desactualizada/)
 const nueva=s.cotizar(p)
 const job=confirmar(nueva)
 guardar({...m,accion:'modelo',precio:12000})
 assert.equal(uso().reservado,5400)
 while(cola.paso(org)){}
 assert.equal(s.trabajo(job.trabajo).costo,11)
 assert.equal(uso().reservado,0)
 assert.equal(uso().diario,5400)
 assert.equal(s.cotizar(p).maximo,0)
 assert.equal(confirmar(nueva).trabajo,job.trabajo)
})
test('Bloqueo simultáneo de reservas y liberación al cancelar',t=>{
 const {s,limites,confirmar,proyecto,uso,sim}=preparar(t)
 limites(10000)
 const a=confirmar(s.cotizar(proyecto()))
 const q=s.cotizar(proyecto())
 assert.throws(()=>confirmar(q),/diario/)
 assert.throws(sim,/diario/)
 assert.equal(uso().diario,5400)
 s.cancelar(a.trabajo)
 assert.equal(uso().reservado,0)
 confirmar(q)
 assert.equal(uso().diario,5400)
})
test('Cierre de día y mes en Lima con reserva pendiente',t=>{
 const {s,limites,confirmar,proyecto,uso,sim,avanzar}=preparar(t)
 limites(11000,12000)
 sim()
 const a=confirmar(s.cotizar(proyecto()))
 avanzar(60000)
 assert.equal(uso().diario,5400)
 assert.equal(uso().mensual,10400)
 assert.throws(sim,/mensual/)
 avanzar(86400000)
 assert.equal(uso().mensual,5400)
 s.cancelar(a.trabajo)
 assert.equal(uso().mensual,0)
})
test('Prueba idempotente, lectura tras reinicio y saldo de usuario intacto',t=>{
 const {s,cfg,lab,reloj,org,uso,guardar}=preparar(t)
 const d={accion:'ensayo',id:'video-router',cantidad:30,solicitud:randomUUID(),version:cfg().version}
 s.panel(d)
 const otro=new Motor(lab,reloj)
 try{
  const estado=otro.sesion(org,'ab').panel(d)
  assert.equal(estado.uso.diario,2400000)
  assert.equal(estado.uso.historial.length,1)
  assert.equal(s.saldo().disponible,500)
  assert.throws(()=>guardar({...d,cantidad:42}),/utilizada/)
  assert.equal(uso().reservado,0)
 }finally{otro.cerrar()}
})
test('Credencial simulada, pausa y cambio explícito de proveedor',t=>{
 const {s,cfg,guardar,proyecto}=preparar(t)
 const p=proyecto(),c=cfg()
 guardar({...c.proveedores[0],accion:'proveedor',credencial:false})
 assert.throws(()=>s.cotizar(p),/pausado/)
 assert.throws(()=>guardar({accion:'modelo',version:c.version}),/cambió/)
 for(const m of c.modelos.filter(x=>['imagen-router','voz-router'].includes(x.id))){
  guardar({...m,accion:'modelo',preferido:true})
 }
 assert.equal(s.cotizar(p).detalle[0].entrada.cuenta.proveedor,'OpenRouter')
})
test('ElevenLabs, APIMART y Vercel se agregan una sola vez sin cambiar principales ni lo existente',t=>{
 const {s,cfg,guardar,lab,org}=preparar(t)
 const c=cfg()
 assert.deepEqual(c.proveedores.map(p=>p.nombre),['fal.ai','OpenRouter','ElevenLabs','APIMART','Vercel AI Gateway'])
 assert.equal(c.modelos.length,14)
 assert.ok(Object.values(c.preferidos).every(id=>id.endsWith('-fal')))
 const precio=id=>c.modelos.find(m=>m.id===id).precio
 assert.deepEqual(['voz-elevenlabs','voz-elevenlabs-flash','imagen-apimart','video-apimart'].map(precio),[80000,40000,8000,37700])
 assert.throws(()=>guardar({...c.proveedores[2],accion:'proveedor',nombre:'Eleven'}),/protegido/)

 const db=abrir(lab,'motor.sqlite')
 try{
  const {version,...anterior}=c
  anterior.proveedores=anterior.proveedores.slice(0,2)
  anterior.modelos=anterior.modelos.filter(m=>['fal','router'].includes(m.proveedor))
  anterior.proveedores.push({id:'propio',nombre:'elevenlabs',activo:false,credencial:false})
  db.prepare('UPDATE panel SET datos=? WHERE org=?').run(JSON.stringify(anterior),org)
 }finally{db.close()}
 const migrado=cfg()
 assert.equal(migrado.version,c.version+1)
 assert.deepEqual(migrado.proveedores.map(p=>p.id),['fal','router','propio','apimart','vercel'])
 assert.equal(migrado.modelos.length,12)
 assert.equal(cfg().version,migrado.version)
 assert.equal(s.panel().config.version,migrado.version)
})
