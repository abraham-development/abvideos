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
