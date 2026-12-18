import {abrir, exigir, huella, transaccion} from './base.mjs'

// Adaptador exclusivo del laboratorio. Devuelve descriptores, sin inferencia ni medios reales.
function generar(entrada) {
  const {tipo, datos} = entrada
  if (tipo==='imagen') {
    const color = '#'+huella(datos).slice(0,6)
    return {estado:'aceptada', costo:entrada.cuenta?.creditos??5, resultado:{tipo,color,ancho:1280,alto:720}}
  }
  exigir(tipo==='voz','Modalidad no disponible')
  const caracteres = [...datos.frases.join(' ')].length
  const duracionesMs = datos.frases.map(f=>Math.round([...f].length*60000/850))
  return {estado:'aceptada', costo:entrada.cuenta?.creditos??(1+Math.ceil(caracteres/80)),
    resultado:{tipo,voz:datos.voz,duracionesMs}}
}

export class ProveedorLocal {
  #db
  constructor(laboratorio) {
    this.#db = abrir(laboratorio,'proveedor.sqlite')
    this.#db.exec(`CREATE TABLE IF NOT EXISTS recibos(
      clave TEXT PRIMARY KEY, org TEXT NOT NULL, huella TEXT NOT NULL,
      respuesta TEXT NOT NULL CHECK(json_valid(respuesta))
    ) STRICT`)
  }
  cerrar() { this.#db.close() }

  #resolver(pedido, resolver) {
    const {org,clave,huella:recurso} = pedido
    return transaccion(this.#db,()=>{
      const previo = this.#db.prepare('SELECT * FROM recibos WHERE clave=?').get(clave)
      if (previo) {
        exigir(previo.org===org && previo.huella===recurso,'La clave no corresponde al pedido')
        return JSON.parse(previo.respuesta)
      }
      const respuesta = {clave,huella:recurso,...resolver()}
      this.#db.prepare('INSERT INTO recibos VALUES(?,?,?,?)').run(clave,org,recurso,JSON.stringify(respuesta))
      return respuesta
    })
  }

  enviar(pedido,modo='normal') {
    return this.#resolver(pedido,()=>{
      if (modo==='temporal' || modo==='rechazada') return {estado:modo,costo:0}
      exigir(modo==='normal','Fallo simulado desconocido')
      return generar(pedido.entrada)
    })
  }

  // Si no hay recibo, sellar la clave atómicamente. Un envío tardío con la misma
  // clave solo leerá la constancia de ausencia y ya no podrá realizar un cargo.
  conciliar(pedido) {
    return this.#resolver(pedido,()=>({estado:'ausente',costo:0}))
  }

  resumen(org) {
    return {...this.#db.prepare(`SELECT count(*) recibos,
      count(*) FILTER (WHERE respuesta->>'estado'='aceptada') cobros,
      coalesce(sum(respuesta->>'costo'),0) unidades FROM recibos WHERE org=?`).get(org)}
  }
}
