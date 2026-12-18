import {DatabaseSync} from 'node:sqlite'
import {mkdirSync} from 'node:fs'
import {resolve} from 'node:path'
import {createHash} from 'node:crypto'

export const huella = valor => createHash('sha256').update(JSON.stringify(valor)).digest('hex')

export function exigir(condicion, mensaje) {
  if (!condicion) throw new Error(mensaje)
}

export function abrir(laboratorio, nombre) {
  exigir(typeof laboratorio === 'string' && /^[a-z0-9_-]{1,80}$/.test(laboratorio), 'Laboratorio inválido')
  const dir = resolve(import.meta.dirname, '../../.tools/motor', laboratorio)
  mkdirSync(dir, {recursive:true})
  const db = new DatabaseSync(resolve(dir,nombre), {timeout:5000, enableForeignKeyConstraints:true})
  db.exec('PRAGMA journal_mode=WAL; PRAGMA synchronous=FULL; PRAGMA temp_store=MEMORY')
  return db
}

// Nunca llamar al proveedor dentro de la transacción.
export function transaccion(db, fn, escritura=true) {
  db.exec(escritura ? 'BEGIN IMMEDIATE' : 'BEGIN')
  try {
    const valor = fn()
    db.exec('COMMIT')
    return valor
  } catch (error) {
    if (db.isTransaction) db.exec('ROLLBACK')
    throw error
  }
}
