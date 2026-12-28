// Reglas del panel de IA sin acceso a datos. Las usan el motor local y el piloto en AWS.
import {disponible,calcular,tipos} from './tarifas.js'

export function exigir(condicion,mensaje){
 if(!condicion)throw Error(mensaje)
}
// Tarifas públicas del 18/12/2026 (ADR 012). Solo simulación: sin claves ni envíos.
const catalogo=[
 {id:'elevenlabs',nombre:'ElevenLabs',modelos:[
  ['voz-elevenlabs','voz','Eleven Multilingual v2',80000,1],
  ['voz-elevenlabs-flash','voz','Eleven Flash v2.5',40000,1]]},
 {id:'apimart',nombre:'APIMART',modelos:[
  ['imagen-apimart','imagen','FLUX.3 Image Klein',8000,2],
  ['video-apimart','video','MiniMax H3 Max',37700,8]]},
 {id:'vercel',nombre:'Vercel AI Gateway',modelos:[]}
]
export const protegidos=['fal','router',...catalogo.map(p=>p.id)]
// Agrega lo que falte del catálogo sin tocar lo existente ni los modelos principales.
export function completar(c){
 let cambio=false
 for(const p of catalogo){
  if(c.proveedores.some(x=>x.id===p.id||x.nombre.toLowerCase()===p.nombre.toLowerCase()))continue
  if(c.proveedores.length>=20||c.modelos.length+p.modelos.length>100)continue
  c.proveedores.push({id:p.id,nombre:p.nombre,activo:true,credencial:true})
  for(const [id,tipo,nombre,precio,creditos] of p.modelos)
   c.modelos.push({id,proveedor:p.id,tipo,nombre,activo:true,precio,creditos})
  cambio=true
 }
 return cambio
}
export function inicial(){
 const proveedores=['fal.ai','OpenRouter'].map((nombre,i)=>({
   id:i?'router':'fal',nombre,activo:true,credencial:true
 }))
 const modelos=[]
 function par(tipo,nombre,fal,router,creditos){
  for(const p of proveedores) modelos.push({
   id:tipo+'-'+p.id,proveedor:p.id,tipo,nombre,activo:true,
   precio:p.id==='fal'?fal:router,creditos
  })
 }
 par('imagen','FLUX.2 Klein 4B',5000,14000,5)
 par('voz','Eleven Multilingual v2',100000,80000,1)
 par('video','Veo 3.1 Fast',100000,80000,22)
 par('guion','Guion de prueba',1000,1000,1)
 for(const p of proveedores)modelos.push({id:'kokoro-'+p.id,proveedor:p.id,tipo:'voz',
  nombre:p.id==='fal'?'Kokoro español':'Kokoro 82M',activo:true,precio:p.id==='fal'?20000:990,creditos:1})
 const c={proveedores,modelos,preferidos:Object.fromEntries(Object.keys(tipos).map(t=>[t,t+'-fal'])),
  diario:5000000,mensual:50000000,valor:10000,meta:50}
 completar(c)
 return c
}

export function entero(n,min,max){
 exigir(Number.isSafeInteger(n)&&n>=min&&n<=max,'Cantidad fuera del intervalo permitido.')
 return n
}
function nombre(s){
 exigir(typeof s==='string' && /^[\p{L}\p{N} .+()-]{2,45}$/u.test(s.trim()) &&
  !/\S{30}/u.test(s),'Usa un nombre breve, sin claves ni enlaces.')
 return s.trim().normalize('NFC')
}
function bandera(x){
 exigir(typeof x==='boolean','Valor de activación inválido.')
 return x
}
export function cambiar(c,d){
 if(d.accion==='limites'){
  c.diario=entero(d.diario,0,1e11)
  c.mensual=entero(d.mensual,c.diario,1e11)
  c.valor=entero(d.valor,1,1000000)
  c.meta=entero(d.meta,0,99)
 }else if(d.accion==='proveedor'){
  const p=d.id?c.proveedores.find(p=>p.id===d.id):{id:crypto.randomUUID()}
  exigir(p && (d.id||c.proveedores.length<20),'Proveedor inexistente o límite alcanzado.')
  const n=nombre(d.nombre)
  exigir(!c.proveedores.some(x=>x!==p&&x.nombre.toLowerCase()===n.toLowerCase()),'Ya existe ese proveedor.')
  if(protegidos.includes(p.id))exigir(n===p.nombre,'Nombre de catálogo protegido.')
  Object.assign(p,{nombre:n,activo:bandera(d.activo),credencial:bandera(d.credencial)})
  if(!d.id)c.proveedores.push(p)
 }else if(d.accion==='modelo'){
  const m=d.id?c.modelos.find(m=>m.id===d.id):{id:crypto.randomUUID()}
  exigir(m&&(d.id||c.modelos.length<100),'Modelo inexistente o límite alcanzado.')
  exigir(Object.hasOwn(tipos,d.tipo)&&c.proveedores.some(p=>p.id===d.proveedor),'Revisa el tipo y el proveedor.')
  const n=nombre(d.nombre)
  if(d.id)exigir(m.tipo===d.tipo&&m.proveedor===d.proveedor&&m.nombre===n,'La identidad del modelo cambió.')
  exigir(!c.modelos.some(x=>x!==m&&x.proveedor===d.proveedor&&x.tipo===d.tipo&&x.nombre.toLowerCase()===n.toLowerCase()),'El modelo ya existe.')
  Object.assign(m,{nombre:n,tipo:d.tipo,proveedor:d.proveedor,activo:bandera(d.activo),
   precio:entero(d.precio,1,100000000),creditos:entero(d.creditos,1,10000)})
  if(!d.id)c.modelos.push(m)
  if(d.preferido){
   exigir(disponible(c,m),'Habilita el modelo, su proveedor y la credencial simulada.')
   c.preferidos[m.tipo]=m.id
  }
 }else throw Error('Cambio desconocido.')
}


// Períodos según la fecha de confirmación en Lima. Las reservas abiertas
// siguen contando al cruzar un período hasta obtener una respuesta definitiva.
export function resumir(filas,fecha){
 const lima=t=>new Date(t-5*3600000).toISOString().slice(0,10)
 const hoy=lima(fecha)
 let diario=0,mensual=0,reservado=0
 const historial=[]
 for(const f of filas){
  const a=f.cuenta,dia=lima(f.fecha)
  const pendiente=!f.creditos
  if(pendiente)reservado+=a.costo
  if(pendiente||dia===hoy)diario+=a.costo
  if(pendiente||dia.slice(0,7)===hoy.slice(0,7))mensual+=a.costo
  if(historial.length<100)historial.push({fecha:f.fecha,origen:f.origen,...a,pendiente})
 }
 return {diario,mensual,reservado,historial}
}
export function comprobarTope(uso,c,costo){
 exigir(uso.diario+costo<=c.diario,'El costo supera el límite diario de simulación.')
 exigir(uso.mensual+costo<=c.mensual,'El costo supera el límite mensual de simulación.')
}
export function cuenta(c,m,n){
 exigir(m&&disponible(c,m),'Modelo pausado. Elige otro principal en Administración de IA.')
 const {costo,creditos,ingreso}=calcular(c,m,n)
 return {tipo:m.tipo,modelo:m.nombre,proveedor:c.proveedores.find(p=>p.id===m.proveedor).nombre,
   cantidad:n,costo,creditos,ingreso}
}
