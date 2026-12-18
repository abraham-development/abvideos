import {exigir, huella} from './base.mjs'
import {cuenta} from './administracion.mjs'

export const tarifa = 'simulacion-1'
export const idioma = 'es-419'

export function texto(valor, limite=200) {
  exigir(typeof valor==='string' && valor.trim() && valor.length<=limite, 'Texto vacío o demasiado largo')
  return valor.trim().normalize('NFC')
}

export function normalizar(escenas) {
  exigir(Array.isArray(escenas) && escenas.length>0 && escenas.length<=500, 'Número de escenas inválido')
  const ids = new Set()
  return escenas.map(e => {
    const id = texto(e?.id,80)
    exigir(!ids.has(id), 'Identificador de escena repetido')
    ids.add(id)
    exigir(Array.isArray(e.frases) && e.frases.length>0 && e.frases.length<=100,'Frases inválidas')
    return {id, descripcion:texto(e.descripcion,2000), frases:e.frases.map(f=>texto(f,1000)),
      voz:texto(e.voz ?? 'narradora-local'), variante:texto(e.variante ?? 'inicial')}
  })
}

// Valores ficticios. Se reserva una unidad adicional por operación y se devuelve al liquidar.
export function planificar(proyecto, escenas, enCache, config=null) {
  return escenas.flatMap(e => {
    const imagen = {descripcion:e.descripcion, variante:e.variante}
    const voz = {frases:e.frases, voz:e.voz}
    return [['imagen',imagen,5], ['voz',voz,1+Math.ceil([...e.frases.join(' ')].length/80)]]
      .map(([tipo,datos,costo]) => {
        const modelo=config?.preferidos[tipo]
        const entrada = {modelo:!modelo||modelo===tipo+'-fal'?'local-1':modelo, idioma, tipo, datos}
        const clave = huella([proyecto,e.id,entrada])
        const reutilizar = enCache(clave)
        if(config&&!reutilizar){
          entrada.cuenta=cuenta(config,config.modelos.find(m=>m.id===modelo),
            tipo==='voz'?[...e.frases.join(' ')].length:1)
          costo=entrada.cuenta.creditos
        }
        return {escena:e.id, tipo, entrada, huella:clave, reutilizar,
          estimado:reutilizar ? 0 : costo, reserva:reutilizar ? 0 : costo+1}
      })
  })
}
