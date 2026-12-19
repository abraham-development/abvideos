import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Worker} from 'node:worker_threads'
import {once} from 'node:events'
import {abrir} from '../prototypes/motor/base.mjs'
import {randomUUID} from 'node:crypto'
import {Motor} from '../prototypes/motor/motor.mjs'
import {ProveedorLocal} from '../prototypes/motor/proveedor.mjs'
import {Trabajador,plazo} from '../prototypes/motor/trabajador.mjs'
import {interrumpir} from '../prototypes/motor/demo.mjs'

const escena = {id:'uno',descripcion:'Sol sobre las dunas',frases:['¿Quién encendió la luz?']}

function ejemplo(t,inicial=100) {
  const lab = 'test-'+randomUUID()
  let tiempo = Date.now()
  const ahora = ()=>tiempo
  const motor = new Motor(lab,ahora)
  const org = motor.crearOrganizacion('Estudio','admin',inicial)
  const s = motor.sesion(org,'admin')
  const p = s.crear('El faro',[escena]).proyecto
  const prov = new ProveedorLocal(lab)
  const w = new Trabajador(lab,prov,ahora)
  const paso = opciones=>w.paso(org,opciones)
  const cola = ()=>{
    const oferta = s.cotizar(p)
    return s.confirmar(oferta.cotizacion,randomUUID(),oferta.maximo)
  }
  t.after(()=>{
    w.cerrar()
    prov.cerrar()
    motor.cerrar()
  })
  return {lab,org,motor,s,p,prov,w,ahora,paso,cola,avanzar:ms=>{tiempo+=ms}}
}

async function simultaneos(f,peticiones) {
  const control = new Int32Array(new SharedArrayBuffer(4))
  const hilos = peticiones.map(datos=>new Worker(new URL('./motor-cliente.mjs',import.meta.url),{
    workerData:{lab:f.lab,org:f.org,fecha:f.ahora(),control,...datos}
  }))
  const fin = hilos.map(h=>once(h,'exit'))
  await Promise.all(hilos.map(h=>once(h,'message')))
  const respuestas = hilos.map(h=>once(h,'message'))
  Atomics.store(control,0,1)
  Atomics.notify(control,0)
  const valores = await Promise.all(respuestas)
  assert.ok((await Promise.all(fin)).every(([codigo])=>codigo===0))
  return valores.map(([valor])=>valor)
}

test('persiste revisiones, detecta edición obsoleta y revierte una edición inválida',t=>{
  const {s,p,lab,org,ahora} = ejemplo(t)
  const copia = s.abrir(p)
  copia.escenas[0].frases=['Un texto diferente.']
  s.guardar(p,1,copia.escenas)
  assert.throws(()=>s.guardar(p,1,[escena]),/revisión cambió/)
  assert.throws(()=>s.guardar(p,2,[escena,escena]),/repetido/)
  const otro = new Motor(lab,ahora)
  try {
    const lector = otro.sesion(org,'admin')
    assert.equal(lector.abrir(p).revision,2)
    assert.deepEqual(lector.abrir(p,1).escenas[0].frases,escena.frases)
    assert.deepEqual(lector.abrir(p).escenas,copia.escenas)
    assert.equal(lector.guardar(p,2,lector.abrir(p,1).escenas).revision,3)
  } finally { otro.cerrar() }
})

test('aísla organizaciones, lectura, recursos, reservas y cambios de rol',t=>{
  const {s,p,org,motor,cola,paso}=ejemplo(t)
  const b=motor.crearOrganizacion('Otro estudio','otra',40)
  const ajeno=motor.sesion(b,'otra')
  const oferta=s.cotizar(p)
  const job=cola()
  paso()
  const tarea=job.tareas[0].tarea
  assert.equal(s.recurso(tarea).tipo,'imagen')
  for (const consulta of [
    ()=>ajeno.abrir(p),()=>ajeno.guardar(p,1,[escena]),()=>ajeno.cotizar(p),
    ()=>ajeno.confirmar(oferta.cotizacion,'intento',40),()=>ajeno.trabajo(job.trabajo),
    ()=>ajeno.historial(p),()=>ajeno.cancelar(job.trabajo),()=>ajeno.recurso(tarea),
    ()=>motor.sesion(org,'otra').proyectos()
  ]) assert.throws(consulta,/Acceso denegado/)
  assert.deepEqual(ajeno.proyectos(),[])
  assert.equal(ajeno.saldo().disponible,40)
  s.miembro('persona','autor')
  const cuenta=motor.sesion(org,'persona')
  cuenta.guardar(p,1,[escena])
  assert.throws(()=>cuenta.miembro('tercero','autor'),/Acceso/)
  s.miembro('persona','lector')
  assert.equal(cuenta.abrir(p).revision,2)
  assert.throws(()=>cuenta.guardar(p,2,[escena]),/Acceso/)
  assert.throws(()=>cuenta.cancelar(job.trabajo),/Acceso/)
})

test('rechaza saldo, tope, revisión, cotización vencida e importes no enteros sin reservar',t=>{
  const {s,p,avanzar} = ejemplo(t,8)
  const c = s.cotizar(p)
  assert.equal(c.maximo,9)
  assert.throws(()=>s.confirmar(c.cotizacion,'x',8),/presupuesto/)
  assert.throws(()=>s.confirmar(c.cotizacion,'x',9.5),/Importe/)
  assert.throws(()=>s.confirmar(c.cotizacion,'x',9),/Saldo/)
  s.guardar(p,1,[escena])
  assert.throws(()=>s.confirmar(c.cotizacion,'x',9),/desactualizada/)
  const nueva=s.cotizar(p)
  avanzar(300000)
  assert.throws(()=>s.confirmar(nueva.cotizacion,'x',9),/vencida/)
  assert.deepEqual(s.historial(p),[])
  assert.equal(s.saldo().disponible,8)
})

test('dos confirmaciones simultáneas crean un trabajo y dos trabajadores no duplican envíos',async t=>{
  const f=ejemplo(t)
  const {s,p,prov,org}=f
  const peticion={oferta:s.cotizar(p),solicitud:'doble'}
  const [a,b]=await simultaneos(f,[peticion,peticion])
  assert.ok(a.dato)
  assert.equal(a.dato,b.dato)
  assert.equal(s.saldo().reservado,9)
  assert.throws(()=>s.confirmar(peticion.oferta.cotizacion,'doble',11),/otros datos/)
  assert.throws(()=>s.confirmar(peticion.oferta.cotizacion,'otra',9),/ya confirmada/)
  assert.throws(()=>s.confirmar(s.cotizar(p).cotizacion,'otra',9),/en proceso/)
  const res=await simultaneos(f,[{},{},{}])
  assert.equal(res.filter(x=>x.dato==='lista').length,2)
  assert.equal(res.filter(x=>x.dato===null).length,1)
  assert.deepEqual(prov.resumen(org),{recibos:2,cobros:2,unidades:7})
  assert.deepEqual(s.saldo(),{org,inicial:100,disponible:93,reservado:0,consumido:7})
  assert.equal(s.historial(p).length,6)
})

test('dos proyectos compiten por el mismo saldo sin sobregiro',async t=>{
  const f=ejemplo(t,10)
  const {s,p}=f
  const otro=s.crear('Otro',[escena]).proyecto
  const res=await simultaneos(f,[p,otro].map(k=>({oferta:s.cotizar(k),solicitud:k})))
  assert.equal(res.filter(x=>x.dato).length,1)
  assert.equal(res.filter(x=>x.error==='Saldo insuficiente').length,1)
  assert.equal(s.saldo().disponible,1)
})

test('tras el cobro y la caída real del proceso se concilia exactamente una vez',t=>{
  const {s,p,lab,org,prov,paso,ahora,avanzar,cola}=ejemplo(t)
  const job=cola()
  interrumpir(lab,org,ahora(),'despues')
  assert.equal(prov.resumen(org).cobros,1)
  assert.equal(s.saldo().consumido,0)
  avanzar(plazo)
  assert.equal(paso(),'lista')
  assert.equal(prov.resumen(org).cobros,1)
  assert.equal(s.saldo().consumido,5)
  assert.equal(paso(),'lista')
  assert.equal(paso(),null)
  assert.equal(s.trabajo(job.trabajo).costo,7)
  assert.equal(s.historial(p).filter(x=>x.tipo==='consumo').length,2)
})

test('caída antes de enviar, cierre del intento anterior y recuperación con espera',t=>{
  const {s,lab,org,prov,paso,ahora,avanzar,cola}=ejemplo(t)
  const job=cola()
  interrumpir(lab,org,ahora(),'antes')
  avanzar(plazo)
  assert.equal(paso(),'pendiente')
  assert.equal(prov.resumen(org).cobros,0)
  assert.equal(paso(),'lista')
  assert.equal(paso(),null)
  avanzar(1000)
  assert.equal(paso(),'lista')
  assert.equal(s.trabajo(job.trabajo).tareas[0].intentos,2)
  assert.equal(prov.resumen(org).cobros,2)
  assert.equal(s.saldo().reservado,0)
})

test('un turno vencido no puede cobrar ni aplicar su respuesta tardía',t=>{
  const {s,org,prov,paso,avanzar,cola}=ejemplo(t)
  const job=cola()
  const resultado=paso({alTomar(){
    avanzar(plazo+1)
    assert.equal(paso(),'pendiente')
  }})
  assert.equal(resultado,'turno vencido')
  assert.equal(prov.resumen(org).cobros,0)
  assert.equal(s.cancelar(job.trabajo).estado,'cancelado')
  assert.equal(s.cancelar(job.trabajo).estado,'cancelado')
  assert.equal(s.saldo().disponible,100)
})

function autorizar(t,f,limite){
 const db=abrir(f.lab,'motor.sqlite')
 t.after(()=>db.close())
 db.prepare('INSERT INTO produccion(org,proyecto,acceso,limite,vence) VALUES(?,?,1,?,?)')
  .run(f.org,f.p,limite,f.ahora()+60000)
 return db
}
test('dos clientes no pueden reservar más del límite común del proyecto',async t=>{
 const f=ejemplo(t)
 autorizar(t,f,7)
 const ofertas=['imagen','voz'].map(tipo=>({oferta:f.s.cotizar(f.p,tipo),solicitud:tipo}))
 const r=await simultaneos(f,ofertas)
 assert.equal(r.filter(x=>x.dato).length,1)
 assert.equal(r.filter(x=>/Presupuesto del proyecto/.test(x.error)).length,1)
 assert.ok(f.s.saldo().reservado<=7)
})

test('la pausa conserva pendientes y registra el resultado tardío en su revisión',t=>{
 const f=ejemplo(t)
 const db=autorizar(t,f,20)
 const trabajo=f.cola().trabajo
 f.paso({alResponder(){
  db.prepare("UPDATE produccion SET pausa='usuario' WHERE org=? AND proyecto=?").run(f.org,f.p)
  f.s.guardar(f.p,1,[{...escena,descripcion:'Luna entre nubes'}])
 }})
 assert.equal(f.paso(),null)
 assert.equal(f.s.trabajo(trabajo).revision,1)
 assert.equal(f.s.abrir(f.p).escenas[0].descripcion,'Luna entre nubes')
 assert.equal(f.s.saldo().consumido,5)
 assert.equal(f.s.saldo().reservado,3)
 f.s.cancelar(trabajo)
 assert.equal(f.s.saldo().reservado,0)
 assert.equal(f.prov.resumen(f.org).cobros,1)
})

test('la cancelación en vuelo conserva el gasto ya ocurrido y libera el resto',t=>{
  const {s,org,prov,paso,cola}=ejemplo(t)
  const job=cola()
  paso({alResponder(){
    assert.equal(s.cancelar(job.trabajo).estado,'cancelando')
    assert.equal(s.saldo().reservado,6)
  }})
  assert.equal(paso(),null)
  assert.equal(s.trabajo(job.trabajo).estado,'cancelado')
  assert.equal(prov.resumen(org).cobros,1)
  assert.equal(s.saldo().disponible,95)
  assert.equal(s.saldo().reservado,0)
})

test('rechazo terminal y máximo de dos reintentos confirmados sin costo',t=>{
  const {s,paso,cola,avanzar}=ejemplo(t)
  const job=cola()
  assert.equal(paso({modo:'temporal'}),'pendiente')
  assert.equal(paso({modo:'rechazada'}),'fallida')
  avanzar(1000)
  assert.equal(paso({modo:'temporal'}),'pendiente')
  avanzar(1999)
  assert.equal(paso(),null)
  avanzar(1)
  assert.equal(paso({modo:'temporal'}),'fallida')
  assert.equal(s.trabajo(job.trabajo).estado,'fallido')
  assert.equal(s.saldo().disponible,100)
  assert.equal(s.saldo().consumido,0)
})

test('sin respuesta fiable se preserva la reserva y solo se consulta, sin reenviar',t=>{
  const {s,lab,org,prov,ahora,avanzar,cola,paso}=ejemplo(t)
  const job=cola()
  let envios=0
  const inestable = new Trabajador(lab,{
    enviar(x){envios++;prov.enviar(x);throw Error('Se perdió la conexión')},
    conciliar(x){return {...prov.conciliar(x),costo:999}}
  },ahora)
  try {
    assert.equal(inestable.paso(org),'conciliando')
    avanzar(plazo)
    assert.equal(inestable.paso(org),'conciliando')
    assert.equal(envios,1)
    assert.equal(s.saldo().reservado,9)
    avanzar(plazo)
    assert.equal(paso(),'lista')
    assert.equal(prov.resumen(org).cobros,1)
    assert.equal(s.trabajo(job.trabajo).tareas[0].intentos,1)
  } finally { inestable.cerrar() }
})

test('corregir voz conserva imagen y restaurar la revisión reutiliza todo',t=>{
  const {s,p,paso,cola}=ejemplo(t)
  const inicial=cola()
  const antigua=s.cotizar(p)
  paso(); paso()
  assert.throws(()=>s.confirmar(antigua.cotizacion,'vieja',9),/disponibilidad/)
  s.guardar(p,1,[{...escena,frases:['La luz vuelve.']}])
  const edicion=cola()
  assert.equal(edicion.maximo,3)
  assert.equal(edicion.tareas[0].estado,'reutilizada')
  assert.deepEqual(s.recurso(edicion.tareas[0].tarea),s.recurso(inicial.tareas[0].tarea))
  paso()
  s.guardar(p,2,[escena])
  const vuelta=cola()
  assert.equal(vuelta.maximo,0)
  assert.equal(vuelta.estado,'listo')
  assert.equal(paso(),null)
  assert.equal(s.saldo().consumido,9)
})

test('un fallo de escritura revierte resultado y consumo juntos antes de conciliar',t=>{
  const {s,p,lab,org,prov,paso,ahora,avanzar,cola}=ejemplo(t)
  const job=cola()
  const db=abrir(lab,'motor.sqlite')
  t.after(()=>db.close())
  // El disparador existe solo en esta base de prueba y falla en el primer instante.
  db.exec(`CREATE TRIGGER fallo_local BEFORE INSERT ON movimientos
    WHEN NEW.tipo='liberacion' AND NEW.fecha=${ahora()}
    BEGIN SELECT RAISE(ABORT,'Fallo de escritura simulado'); END`)
  assert.throws(()=>paso(),/Fallo de escritura simulado/)
  assert.equal(prov.resumen(org).cobros,1)
  assert.equal(s.saldo().reservado,9)
  assert.equal(s.saldo().consumido,0)
  assert.equal(db.prepare('SELECT count(*) n FROM recursos').get().n,0)
  assert.equal(s.historial(p).length,2)
  avanzar(plazo)
  assert.equal(paso(),'lista')
  assert.equal(s.recurso(job.tareas[0].tarea).tipo,'imagen')
  assert.equal(prov.resumen(org).cobros,1)
  assert.equal(s.saldo().consumido,5)
  assert.equal(paso(),'lista')
  assert.equal(s.saldo().reservado,0)
  assert.deepEqual(db.prepare('PRAGMA foreign_key_check').all(),[])
  assert.equal(db.prepare('PRAGMA integrity_check').get().integrity_check,'ok')
})

test('un recurso ocupado al final del plan revierte también las reservas anteriores',t=>{
  const {s,p,cola,paso}=ejemplo(t)
  const primero=cola()
  s.guardar(p,1,[{...escena,descripcion:'Nueva ilustración'}])
  const antes=s.saldo()
  // La nueva imagen se podría reservar, pero la voz original sigue en proceso.
  assert.throws(()=>cola(),/en proceso/)
  assert.deepEqual(s.saldo(),antes)
  assert.equal(s.historial(p).length,2)
  paso()
  paso()
  assert.equal(s.trabajo(primero.trabajo).revision,1)
  const segundo=cola()
  assert.equal(segundo.revision,2)
  assert.equal(segundo.maximo,6)
  assert.equal(segundo.tareas[1].estado,'reutilizada')
  assert.equal(paso(),'lista')
  assert.equal(s.saldo().reservado,0)
})
