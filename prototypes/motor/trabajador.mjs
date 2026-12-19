import {randomUUID} from 'node:crypto'
import {abrir, transaccion} from './base.mjs'
import {movimiento} from './motor.mjs'

export const plazo = 30_000
const activos = "('enviando','conciliando')"

export class Trabajador {
  #db
  #proveedor
  #ahora
  constructor(laboratorio,proveedor,ahora=Date.now) {
    this.#db = abrir(laboratorio,'motor.sqlite')
    this.#proveedor = proveedor
    this.#ahora = ahora
  }
  cerrar() { this.#db.close() }

  #tomar(org) {
    const db = this.#db
    return transaccion(db,()=>{
      const ahora = this.#ahora()
      const x = db.prepare(`SELECT * FROM tareas WHERE org=? AND disponible<=?
        AND estado IN ('pendiente','enviando','conciliando')
        AND (estado!='pendiente' OR NOT EXISTS(
          SELECT 1 FROM trabajos j JOIN cotizaciones c USING(org,cotizacion)
          JOIN produccion p USING(org,proyecto)
          WHERE j.org=tareas.org AND j.trabajo=tareas.trabajo AND p.pausa!=''))
        ORDER BY estado='pendiente',disponible,rowid LIMIT 1`).get(org,ahora)
      if (!x) return null
      const turno = randomUUID()
      const nuevo = x.estado==='pendiente'
      let clave
      if (nuevo) {
        clave = randomUUID()
        x.intentos++
        db.prepare('INSERT INTO intentos VALUES(?,?,?,?,?,NULL,NULL)').run(org,x.tarea,x.intentos,clave,ahora)
      } else {
        clave = db.prepare('SELECT clave FROM intentos WHERE org=? AND tarea=? AND numero=?')
          .get(org,x.tarea,x.intentos).clave
      }
      db.prepare('UPDATE tareas SET estado=?,intentos=?,turno=?,disponible=? WHERE org=? AND tarea=?')
        .run(nuevo?'enviando':'conciliando',x.intentos,turno,ahora+plazo,org,x.tarea)
      return {...x,turno,clave,nuevo,entrada:JSON.parse(x.entrada)}
    })
  }

  #resolver(pedido,recibo) {
    const db = this.#db
    const {org,tarea,turno,clave,huella,reserva,intentos} = pedido
    return transaccion(db,()=>{
      const ahora = this.#ahora()
      const actual = db.prepare(`SELECT cancelado FROM tareas JOIN trabajos USING(org,trabajo)
        WHERE org=? AND tarea=? AND turno=? AND disponible>? AND estado IN ${activos}`).get(org,tarea,turno,ahora)
      if (!actual) return 'turno vencido'

      // Un importe desconocido o contradictorio no habilita otro envío.
      const valido = recibo?.clave===clave && recibo.huella===huella &&
        (recibo.estado==='aceptada' ?
          Number.isSafeInteger(recibo.costo) && recibo.costo>0 && recibo.costo<=reserva &&
          recibo.resultado?.tipo===pedido.tipo :
          ['ausente','temporal','rechazada'].includes(recibo.estado) && recibo.costo===0)
      if (!valido) {
        db.prepare(`UPDATE tareas SET estado='conciliando',turno=NULL,disponible=?,motivo=?
          WHERE org=? AND tarea=?`).run(ahora+plazo,'Confirmación pendiente del proveedor',org,tarea)
        return 'conciliando'
      }
      const {estado,costo,resultado} = recibo
      db.prepare('UPDATE intentos SET respuesta=?,fin=? WHERE org=? AND tarea=? AND numero=?')
        .run(JSON.stringify(recibo),ahora,org,tarea,intentos)
      if (!actual.cancelado && ['ausente','temporal'].includes(estado) && intentos<3) {
        const espera = 1000*2**(intentos-1)
        db.prepare(`UPDATE tareas SET estado='pendiente',turno=NULL,disponible=?,motivo=?
          WHERE org=? AND tarea=?`).run(ahora+espera,estado,org,tarea)
        return 'pendiente'
      }
      const exito = estado==='aceptada'
      if (exito) {
        db.prepare('INSERT INTO recursos VALUES(?,?,?,?)').run(org,huella,tarea,JSON.stringify(resultado))
        movimiento(db,org,tarea,'consumo',costo,ahora)
      }
      movimiento(db,org,tarea,'liberacion',reserva-costo,ahora)
      const final = actual.cancelado?'cancelada':exito?'lista':'fallida'
      db.prepare('UPDATE tareas SET estado=?,turno=NULL,costo=?,motivo=? WHERE org=? AND tarea=?')
        .run(final,costo,exito?null:estado,org,tarea)
      return final
    })
  }

  // Los puntos de corte son para inyectar fallos de proceso desde las pruebas.
  paso(org,{modo='normal',alTomar,alResponder}={}) {
    const pedido = this.#tomar(org)
    if (!pedido) return null
    alTomar?.(pedido)
    let recibo
    try {
      recibo = pedido.nuevo ? this.#proveedor.enviar(pedido,modo) : this.#proveedor.conciliar(pedido)
    } catch {
      // La operación remota pudo haberse confirmado antes del error de transporte.
      return this.#resolver(pedido,null)
    }
    alResponder?.(pedido,recibo)
    return this.#resolver(pedido,recibo)
  }
}
