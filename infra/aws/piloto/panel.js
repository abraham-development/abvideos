// Guarda el panel de IA en el backend. Las reglas son las mismas del estudio local.
import {inicial,completar,cambiar,cuenta,entero,exigir,resumir,comprobarTope} from './panel-datos.js'

const conflicto='La configuración cambió. Abre otra vez la sección para actualizarla.'
export function datosPanel(api){
 async function leer(){
  let [fila]=await api.panel()
  if(!fila){
   try{[fila]=await api.crearPanel(inicial())}catch(e){
    if(e.estado!==409)throw e
    ;[fila]=await api.panel()
   }
  }
  if(!fila)throw Error('No se pudo abrir la configuración.')
  const {version,datos}=fila
  if(completar(datos)){
   const [nueva]=await api.guardarPanel(version,datos)
   if(!nueva)throw Error(conflicto)
   return {...nueva.datos,version:nueva.version}
  }
  return {...datos,version}
 }
 const consumo=async()=>resumir((await api.pruebas()).map(f=>({
  fecha:Date.parse(f.creado),creditos:f.cuenta.creditos,cuenta:f.cuenta,origen:'Prueba del panel'})),Date.now())
 async function operar(d){
  let config=await leer()
  if(d.accion==='ver')return {config,uso:await consumo()}
  exigir(config.version===d.version,conflicto)
  if(d.accion==='ensayo'){
   const a=cuenta(config,config.modelos.find(m=>m.id===d.id),entero(d.cantidad,1,100000))
   comprobarTope(await consumo(),config,a.costo)
   // El mismo UUID identifica un reintento tras perder la respuesta.
   try{await api.probarCosto(d.solicitud,a)}catch(e){if(e.estado!==409)throw e}
  }else{
   const {version,...datos}=config
   cambiar(datos,d)
   const [fila]=await api.guardarPanel(version,datos)
   exigir(fila,conflicto)
   config={...fila.datos,version:fila.version}
  }
  return {config,uso:await consumo()}
 }
 return async d=>{
  try{return await operar(d)}catch(e){
   if(e.estado||e.name==='TypeError'||e.name==='TimeoutError')
    throw Error('No se pudo confirmar la operación. Revisa tu conexión y abre otra vez la sección.')
   throw e
  }
 }
}
