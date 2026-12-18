// Unidades monetarias enteras de una millonésima de USD. Solo para el simulador.
export const tipos={
 imagen:{nombre:'Imagen',unidad:'imagen de 1 MP',cantidad:'Imágenes',icono:'imagen',ejemplo:32},
 voz:{nombre:'Voz',unidad:'1000 caracteres',cantidad:'Caracteres',icono:'micro',ejemplo:4250},
 video:{nombre:'Video',unidad:'segundo a 720p',cantidad:'Segundos',icono:'video',ejemplo:30},
 guion:{nombre:'Guion',unidad:'bloque de texto',cantidad:'Bloques',icono:'guion',ejemplo:7}
}
export function disponible(config,m){
 const p=config.proveedores.find(p=>p.id===m.proveedor)
 return !!(p?.activo && p.credencial && m.activo)
}
export function calcular(config,m,cantidad){
 const voz=m.tipo==='voz'
 const costo=voz?Math.ceil(m.precio*cantidad/1000):m.precio*cantidad
 const creditos=voz?1+m.creditos*Math.ceil(cantidad/80):m.creditos*cantidad
 const ingreso=creditos*config.valor
 return {costo,creditos,ingreso,margen:100*(ingreso-costo)/ingreso,
   sugerido:Math.ceil(costo*100/((100-config.meta)*config.valor))}
}
// Convierte un importe decimal positivo en USD a millonésimas enteras sin coma flotante.
export function usdAMicro(valor){
 if(typeof valor!=='string'||!/^\d+(\.\d{1,12})?$/.test(valor))return null
 const [entero,dec='']=valor.split('.')
 const micro=BigInt(entero)*1000000n+BigInt(dec.padEnd(6,'0').slice(0,6))+(/[1-9]/.test(dec.slice(6))?1n:0n)
 return micro>0n&&micro<=100000000000n?Number(micro):null
}
// Una tarifa ausente o incompleta deja la escena pendiente. Nunca equivale a costo cero.
export function cotizarPlan({tomas,unidades,tarifas}){
 const linea=(recurso,cantidad)=>{
  const t=tarifas?.[recurso]
  const directo=Number.isSafeInteger(t?.costo)&&t.costo>0
  const unitario=Number.isSafeInteger(t?.precio)&&t.precio>0
  const creditos=Number.isSafeInteger(t?.creditos)&&t.creditos>0
  const completa=t?.estado==='completa'&&(directo||unitario)&&creditos
  return {recurso,modelo:t?.modelo,cantidad,
   costo:completa?(directo?t.costo:t.precio*cantidad):null,
   creditos:completa?(directo?t.creditos:t.creditos*cantidad):null}
 }
 const sumar=(lista,k)=>lista.some(x=>x[k]===null)?null:lista.reduce((n,x)=>n+x[k],0)
 const escenas=tomas.map(t=>{
  const lineas=[linea('imagen',unidades.imagen),...(t.animar?[linea('video',unidades.video)]:[])]
  return {id:t.id,lineas,costo:sumar(lineas,'costo'),creditos:sumar(lineas,'creditos')}
 })
 const pendientes=[...new Set(escenas.flatMap(e=>e.lineas.filter(l=>l.costo===null).map(l=>l.modelo)))]
 return {escenas,pendientes,costo:sumar(escenas,'costo'),creditos:sumar(escenas,'creditos')}
}
