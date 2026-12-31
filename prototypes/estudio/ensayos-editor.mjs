import {fork} from 'node:child_process'
import {randomUUID} from 'node:crypto'
import {existsSync,copyFileSync,statSync} from 'node:fs'
import {exigir,transaccion,huella} from '../motor/base.mjs'
import {path,put,read,json,hash} from '../faro/escenas.mjs'
import {normalizarMontaje,fps,fin} from './public/montaje.js'

const visuales=['lluvia','noche','monocromo']
const modos=['silencios','escenas','separar','transcribir',...visuales]
const base=id=>'ensayo-editor-'+id
export function ensayosEditor({db,org,ses,vigente,intervalo,pedido,guardarMontaje,mapa,miniaturas,limites,servidor}){
 const consultar=(sql,...args)=>db.prepare(sql).get(org,...args)
 const insertar=(sql,...args)=>db.prepare(sql).run(org,...args)
 const atomico=fn=>db.isTransaction?fn():transaccion(db,fn)
 const estado=(id,s)=>db.prepare('UPDATE ensayos_editor SET estado=? WHERE org=? AND trabajo=?').run(s,org,id)
 function buscar(proyecto,id){
  const r=consultar('SELECT * FROM ensayos_editor WHERE org=? AND proyecto=? AND trabajo=?',proyecto,id)
  exigir(r,'Análisis inexistente en este proyecto.')
  return r
 }
 function vista(r){
  const {proyecto,trabajo,revision,modo,estado,inicio,fin,costo}=r
  const resultado=JSON.parse(r.resultado??'{}')
  const url='/ensayos-editor/'+trabajo+'/'
  const links=estado==='listo'?{...(resultado.variante?{original:url+'original.mp4',variante:url+'variante.mp4'}:{}),
   ...(resultado.separado?{centro:url+'centro.wav',lados:url+'lados.wav'}:{})}:{}
  return {proyecto,trabajo,revision,modo,estado,inicio,fin,costo,simulado:true,resultado,...links}
 }
 function listar({proyecto,trabajo}){
  ses.abrir(proyecto)
  if(trabajo)return vista(buscar(proyecto,trabajo))
  return {proyecto,saldo:ses.saldo(),items:db.prepare('SELECT * FROM ensayos_editor WHERE org=? AND proyecto=? ORDER BY rowid DESC LIMIT 20').all(org,proyecto).map(vista)}
 }
 function iniciar(d,agente=false){
  return atomico(()=>{
   const p=vigente(d),{modo,proyecto}=d
   exigir(modos.includes(modo),'Elige una tarea de análisis o un efecto local.')
   const [inicio,fin]=intervalo(p,d,'previa')
   const x=pedido(p,inicio,fin)
   x.quemar=false
   const visual=visuales.includes(modo)
   if(visual||modo==='escenas')exigir(x.plan.video.some(c=>c.recurso||c.a),'El intervalo no contiene imagen.')
   else exigir(x.plan.audio.length,'El intervalo no contiene sonido.')
   if(visual)for(const c of x.plan.video){
    const desde=c.omitir,hasta=desde+c.largo
    const entra=c.tipo==='disolucion'?c.completo:c.entra
    const sale=c.tipo==='disolucion'?c.completo:c.sale
    exigir(!(desde>0&&desde<entra||hasta<c.completo&&hasta>c.completo-sale),
     'La selección parte una transición. Inclúyela completa o ajusta los extremos del tramo.')
   }
   const control=consultar('SELECT * FROM produccion WHERE org=? AND proyecto=?',proyecto)
   exigir(!control?.pausa,'Producción en pausa.')
   const soloAudio=['silencios','separar','transcribir'].includes(modo)
   const clave=huella([2,modo,visual||modo==='transcribir'?p.revision:null,inicio,fin,soloAudio?x.plan.audio:modo==='escenas'?x.plan.video:x])
   const anterior=consultar('SELECT * FROM ensayos_editor WHERE org=? AND proyecto=? AND clave=?',proyecto,clave)
   if(anterior&&anterior.estado!=='fallido'){
    if(anterior.estado==='descartado'){
     exigir(!agente||anterior.agente,'La persona que solicitó la variante debe volver a abrirla.')
     estado(anterior.trabajo,'listo')
    }
    if(!visual&&modo!=='transcribir'&&anterior.revision!==p.revision)
     db.prepare('UPDATE ensayos_editor SET revision=? WHERE org=? AND trabajo=?').run(p.revision,org,anterior.trabajo)
    return {...vista(buscar(proyecto,anterior.trabajo)),reutilizado:true}
   }
   if(modo==='transcribir'&&process.env.ABVIDEOS_CONTENEDOR==='1'){
    exigir(!agente,'Para transcribir desde MCP usa generar_recurso con un audio importado.')
    exigir(d.confirmarEnvio===true,'Confirma el envío del audio seleccionado.')
    limites?.trabajo(org)
    const r=servicio.transcribir(d,x)
    insertar("INSERT INTO ensayos_editor VALUES(?,?,?,?,?,?,?,?,'procesando',0,NULL,0) ON CONFLICT(org,proyecto,clave) DO UPDATE SET trabajo=excluded.trabajo,estado='procesando',resultado=NULL,agente=0",
     proyecto,r.trabajo,clave,p.revision,inicio,fin,modo)
    return vista(buscar(proyecto,r.trabajo))
   }
   const costo=visual?Math.ceil((fin-inicio)/fps):0
   if(costo){
    exigir(Number.isSafeInteger(d.tope)&&d.tope>=costo,'Confirma el costo en créditos simulados.')
    exigir(ses.saldo().disponible>=costo,'Saldo insuficiente.')
    if(agente||control?.acceso){
     const uso=consultar('SELECT * FROM consumo_total WHERE org=? AND proyecto=?',proyecto)
     exigir(control?.acceso&&control.vence>Date.now()&&control.limite>=(uso?.reservado??0)+(uso?.consumido??0)+costo,
      'Aprueba un presupuesto suficiente para el proyecto en el control MCP.')
    }
   }
   const pendientes=consultar("SELECT COUNT(*) n FROM ensayos_editor WHERE org=? AND estado IN ('espera','procesando')")
   exigir(pendientes.n<10,'Hay diez tareas en cola. Espera a que termine una.')
   limites?.trabajo(org)
   const trabajo=randomUUID()
   put(base(trabajo)+'.pedido.json',JSON.stringify({modo,pedido:x}))
   insertar("INSERT INTO ensayos_editor VALUES(?,?,?,?,?,?,?,?,'espera',?,NULL,?) ON CONFLICT(org,proyecto,clave) DO UPDATE SET trabajo=excluded.trabajo,estado='espera',resultado=NULL,agente=excluded.agente",
    proyecto,trabajo,clave,p.revision,inicio,fin,modo,costo,+agente)
   return vista(buscar(proyecto,trabajo))
  })
 }
 function decidir(d,agente=false){
  return atomico(()=>{
   const {proyecto,trabajo,accion}=d
   const p=vigente(d),r=buscar(proyecto,trabajo)
   exigir(r.estado==='listo','Este resultado ya se resolvió o aún no está listo.')
   exigir(!agente||r.agente,'Esta propuesta requiere la decisión del usuario.')
   if(accion==='descartar'){
    estado(trabajo,'descartado')
    return {proyecto:p,aplicado:false}
   }
   exigir(accion==='aplicar'&&r.revision===p.revision,'Cambió el montaje. Conserva la variante y revisa el intervalo actual.')
   const m=structuredClone(p.contexto.montaje)
   const {resultado}=vista(r)
   if(resultado.variante){
    const origen=base(trabajo)+'-variante.mp4',sha256=hash(read(origen)),archivo='recursos/'+sha256+'.mp4'
    limites?.guardarRecurso(org,archivo,statSync(path(origen)).size)
    if(!existsSync(path(archivo)))copyFileSync(path(origen),path(archivo))
    const largo=r.fin-r.inicio
    const recurso=ses.registrarRecurso(proyecto,{nombre:'Efecto local · '+r.modo,tipo:'video',archivo,sha256,datos:{duracion:largo,audio:false,formato:'mp4'}})
    // Una capa superior conserva las pistas y transiciones originales.
    let capa=m.pistas.filter(x=>x.tipo==='video').at(-1)
    if(!capa?.nombre.startsWith('Variantes locales')||capa.clips.some(c=>c.posicion<r.fin&&fin(c)>r.inicio)){
     capa={id:randomUUID(),tipo:'video',nombre:'Variantes locales',clips:[]}
     m.pistas.push(capa)
    }
    capa.clips.push({id:randomUUID(),recurso:recurso.recurso,posicion:r.inicio,entrada:0,salida:largo})
    miniaturas(recurso)
   }else{
    exigir(resultado.frases?.length,'No hay subtítulos para insertar.')
    const clips=resultado.frases.map(f=>({id:randomUUID(),texto:f.texto,posicion:f.inicio,duracion:f.fin-f.inicio}))
    exigir(!m.pistas.some(p=>p.tipo==='subtitulos'&&p.clips.some(c=>clips.some(x=>x.posicion<fin(c)&&fin(x)>c.posicion))),
     'Ya hay subtítulos en este intervalo. Revísalos antes de insertar otros.')
    m.pistas.push({id:randomUUID(),tipo:'subtitulos',nombre:'Transcripción',clips})
   }
   const nuevo=guardarMontaje(p,normalizarMontaje(m,mapa(proyecto)))
   estado(trabajo,'aplicado')
   return {proyecto:nuevo,aplicado:true}
  })
 }
 let hijo=null,cerrado=false
 // El trabajo es local. Un cierre inesperado libera la reserva sin repetir una solicitud.
 insertar("UPDATE ensayos_editor SET estado='fallido' WHERE org=? AND estado='procesando'")
 function procesar(){
  if(hijo||cerrado)return
  const r=consultar("SELECT * FROM ensayos_editor WHERE org=? AND estado='espera' ORDER BY rowid LIMIT 1")
  if(!r)return
  const control=consultar('SELECT * FROM produccion WHERE org=? AND proyecto=?',r.proyecto)
  if(control?.pausa||r.agente&&(!control?.acceso||r.costo&&(!control.limite||control.vence<=Date.now()))){
   estado(r.trabajo,'fallido')
   return
  }
  estado(r.trabajo,'procesando')
  const clave=base(r.trabajo)
  hijo=fork(new URL('./analizar-tramo.mjs',import.meta.url),[clave],{windowsHide:true,stdio:['ignore','ignore',servidor?'ignore':'inherit','ipc']})
  hijo.on('error',()=>{})
  hijo.once('close',codigo=>{
   hijo=null
   if(cerrado)return
   try{
    exigir(codigo===0,'No se pudo analizar.')
    const salida=json(clave+'.resultado.json')
    db.prepare("UPDATE ensayos_editor SET estado='listo',resultado=? WHERE org=? AND trabajo=?").run(JSON.stringify(salida),org,r.trabajo)
   }catch{estado(r.trabajo,'fallido')}
  })
  return hijo
 }
 function archivo(id,parte){
  const r=consultar("SELECT * FROM ensayos_editor WHERE org=? AND trabajo=? AND estado='listo'",id)
  if(!r)return
  const nombre=base(id)+(parte==='original.mp4'?'.mp4':'-'+parte)
  if(existsSync(path(nombre)))return path(nombre)
 }
 const servicio={iniciar,listar,decidir,procesar,archivo,cerrar(){cerrado=true;hijo?.kill()}}
 return servicio
}
