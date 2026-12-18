import {readFileSync,writeFileSync} from 'node:fs'
import {resolve} from 'node:path'
import {fileURLToPath} from 'node:url'
import {randomUUID} from 'node:crypto'
import {spawnSync} from 'node:child_process'
import assert from 'node:assert/strict'
import {Motor} from './motor.mjs'
import {ProveedorLocal} from './proveedor.mjs'
import {Trabajador,plazo} from './trabajador.mjs'

export function interrumpir(lab,org,fecha,fase) {
  const script = fileURLToPath(new URL('./corte.mjs',import.meta.url))
  const hijo = spawnSync(process.execPath,[script,lab,org,String(fecha),fase],
    {windowsHide:true,timeout:15000,encoding:'utf8'})
  assert.equal(hijo.status,86,hijo.error?.message || hijo.stderr || 'No se produjo el corte esperado')
}

function ejecutar() {
  const historia = JSON.parse(readFileSync(new URL('../faro/historia.json',import.meta.url)))
  const lab = 'demo-'+randomUUID()
  let reloj = Date.now()
  const ahora = ()=>reloj
  const inicio = new Motor(lab,ahora)
  const org = inicio.crearOrganizacion('Estudio de prueba','editora',100)
  const primera = inicio.sesion(org,'editora')
  const escenas = historia.escenas.map(e=>({...e,descripcion:'El faro de arena · '+e.id}))
  const proyecto = primera.crear(historia.titulo,escenas).proyecto
  const cotizada = primera.cotizar(proyecto)
  const trabajo = primera.confirmar(cotizada.cotizacion,'primera',cotizada.maximo).trabajo
  inicio.cerrar()

  interrumpir(lab,org,reloj,'despues')
  const motor = new Motor(lab,ahora)
  const sesion = motor.sesion(org,'editora')
  const proveedor = new ProveedorLocal(lab)
  const trabajador = new Trabajador(lab,proveedor,ahora)
  try {
    const alCorte = {motor:sesion.saldo(),proveedor:proveedor.resumen(org)}
    assert.equal(alCorte.proveedor.cobros,1)
    assert.equal(alCorte.motor.consumido,0)
    reloj += plazo+1
    assert.equal(trabajador.paso(org),'lista')
    assert.deepEqual(proveedor.resumen(org),alCorte.proveedor)
    const alRecuperar = {motor:sesion.saldo(),proveedor:proveedor.resumen(org)}
    while (trabajador.paso(org)!==null) reloj++
    const original = sesion.trabajo(trabajo)
    assert.equal(original.estado,'listo')
    const primeraRevision = {motor:sesion.saldo(),proveedor:proveedor.resumen(org)}
    assert.equal(primeraRevision.motor.reservado,0)
    assert.equal(primeraRevision.proveedor.cobros,original.tareas.length)
    assert.equal(primeraRevision.proveedor.unidades,original.costo)
    const cambios = sesion.abrir(proyecto).escenas
    cambios.find(e=>e.id==='camino').frases[1]='Elena subió por la escalera de la torre.'
    sesion.guardar(proyecto,1,cambios)
    const segunda = sesion.cotizar(proyecto)
    const edicion = sesion.confirmar(segunda.cotizacion,'segunda',segunda.maximo)
    while (trabajador.paso(org)!==null) reloj++
    const final = sesion.trabajo(edicion.trabajo)
    const reutilizados = final.tareas.filter(x=>x.estado==='reutilizada').length
    assert.equal(reutilizados,11)
    assert.equal(final.estado,'listo')
    const saldo = sesion.saldo(), recibos = proveedor.resumen(org)
    assert.equal(recibos.cobros,13)
    assert.equal(saldo.reservado,0)
    assert.equal(recibos.unidades,saldo.consumido)
    const datos = {laboratorio:lab,unidad:'créditos ficticios',proyecto,alCorte,alRecuperar,
      primeraRevision,original,final,reutilizados,saldo,recibos,movimientos:sesion.historial(proyecto)}
    const informe = resolve(import.meta.dirname,'../../.tools/motor',lab,'informe.json')
    writeFileSync(informe,JSON.stringify(datos,null,2),{flag:'wx'})
    console.log('Simulación local de El faro de arena. Sin gasto externo.')
    console.table([
      {etapa:'Corte',cobros:alCorte.proveedor.cobros,...alCorte.motor},
      {etapa:'Tras conciliar',cobros:alRecuperar.proveedor.cobros,...alRecuperar.motor},
      {etapa:'Primera revisión',cobros:primeraRevision.proveedor.cobros,...primeraRevision.motor},
      {etapa:'Tras editar',cobros:recibos.cobros,...saldo}
    ],['etapa','cobros','disponible','reservado','consumido'])
    console.log('Costo original y costo de edición en créditos ficticios:',original.costo,final.costo)
    console.log('Recursos reutilizados:',reutilizados,'de',final.tareas.length)
    console.log('Informe:',informe)
  } finally {
    trabajador.cerrar()
    proveedor.cerrar()
    motor.cerrar()
  }
}

if (import.meta.main) ejecutar()
