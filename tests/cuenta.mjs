import {test} from 'node:test'
import assert from 'node:assert/strict'
import {randomUUID} from 'node:crypto'
import {Motor} from '../prototypes/motor/motor.mjs'
import {nuevo,preferencias} from '../prototypes/estudio/modelo.mjs'

const escena = {id:'uno',descripcion:'Sol sobre las dunas',frases:['¿Quién encendió la luz?']}

function ejemplo(t) {
  const motor = new Motor('test-'+randomUUID())
  const org = motor.crearOrganizacion('Estudio','admin',100)
  t.after(()=>motor.cerrar())
  return {motor,org,s:motor.sesion(org,'admin')}
}

test('renombra, archiva y restaura sin borrar versiones y conserva un proyecto activo',t=>{
  const {s} = ejemplo(t)
  const a = s.crear('Uno',[escena]).proyecto
  const b = s.crear('Dos',[escena]).proyecto
  assert.equal(s.renombrar(a,'  Faro nuevo ').titulo,'Faro nuevo')
  assert.throws(()=>s.renombrar(a,' '),/Texto vacío/)
  assert.throws(()=>s.renombrar(a,'x'.repeat(91)),/demasiado largo/)
  assert.throws(()=>s.archivar(a,'sí'),/inválido/)
  s.archivar(a,true)
  s.archivar(a,true)
  assert.deepEqual(s.proyectos().map(p=>[p.titulo,p.archivado]),[['Faro nuevo',1],['Dos',0]])
  assert.throws(()=>s.archivar(b,true),/al menos un proyecto activo/)
  assert.equal(s.abrir(a).revision,1)
  assert.deepEqual(s.archivar(a,false),{proyecto:a,archivado:false})
  assert.ok(s.proyectos().every(p=>p.archivado===0 && p.editado>0))
})

test('aísla perfil, preferencias, movimientos y exportación por organización, persona y rol',t=>{
  const {motor,org,s} = ejemplo(t)
  const p = s.crear('Uno',[escena]).proyecto
  const oferta = s.cotizar(p)
  s.confirmar(oferta.cotizacion,randomUUID(),oferta.maximo)
  const propios = s.movimientos()
  assert.ok(propios.length>0 && propios.every(m=>m.tipo==='reserva' && m.titulo==='Uno' && m.proyecto===p))
  assert.equal(propios.reduce((n,m)=>n+m.unidades,0),s.saldo().reservado)

  const b = motor.crearOrganizacion('Otro estudio','otra',40)
  const ajena = motor.sesion(b,'otra')
  assert.deepEqual(ajena.movimientos(),[])
  assert.deepEqual(ajena.exportar().proyectos,[])
  for (const intento of [()=>ajena.renombrar(p,'Mío'),()=>ajena.archivar(p,true),()=>motor.sesion(org,'otra').preferencias()])
    assert.throws(intento,/Acceso denegado/)

  s.miembro('lectora','lector')
  const l = motor.sesion(org,'lectora')
  assert.throws(()=>l.renombrar(p,'Otro'),/Acceso/)
  assert.throws(()=>l.archivar(p,true),/Acceso/)
  assert.deepEqual(l.preferencias({nombre:'Lu'}),{nombre:'Lu'})
  assert.deepEqual(s.preferencias(),{})
  assert.deepEqual(l.perfil(),{usuario:'lectora',rol:'lector',organizacion:'Estudio'})
  assert.throws(()=>s.preferencias([1]),/inválidas/)
  assert.throws(()=>s.preferencias({x:'a'.repeat(2000)}),/extensas/)

  const datos = l.exportar()
  assert.equal(datos.formato,'abvideos-datos-1')
  assert.deepEqual(datos.preferencias,{nombre:'Lu'})
  assert.deepEqual(datos.proyectos[0].actual.escenas[0].frases,escena.frases)
  assert.equal(datos.movimientos.length,propios.length)
  assert.ok(!JSON.stringify(datos).includes(b) && !JSON.stringify(datos).includes('Otro estudio'))
})

test('las preferencias se validan y solo cambian los proyectos nuevos',()=>{
  assert.deepEqual(preferencias(),{nombre:'',ritmo:-1,musica:true,subtitulos:true})
  assert.deepEqual(preferencias({nombre:' Ana ',ritmo:1,musica:false,subtitulos:false,extra:1}),
    {nombre:'Ana',ritmo:1,musica:false,subtitulos:false})
  for (const malo of [{ritmo:2},{ritmo:'0'},{musica:'sí'},{nombre:'x'.repeat(43)},{nombre:3}])
    assert.throws(()=>preferencias(malo))
  const p = nuevo({tipo:'guion',guion:'Una escena.'},{ritmo:1,musica:false,subtitulos:false})
  assert.deepEqual([p.contexto.ritmo,p.contexto.musica,p.contexto.subtitulos],[1,false,false])
  assert.equal(nuevo({tipo:'guion',guion:'Una escena.'}).contexto.ritmo,-1)
})
