import {randomUUID} from 'node:crypto'
import {exigir} from '../motor/base.mjs'
import {nuevo,preparar} from './modelo.mjs'
import {escenografia,separar,fondos} from './public/modelo.js'
import {esqueleto,aplicarEsqueleto} from './public/produccion.js'

function elegir(p,d){
 const biblica=d.plantilla==='biblica',minutos=d.minutos??10
 p.contexto.ficha={plantilla:d.plantilla,titulo:p.titulo,minutos,clipMax:10,clips:minutos*6,
  estilo:biblica?'biblico':d.estilo??'fotorrealista',formato:d.formato??'16:9',voz:'narrador',
  idioma:'Español latinoamericano',historia:d.historia??p.contexto.ficha?.historia??'',publico:'General',tomas:'2–4'}
 if(biblica)p.contexto.musica=false
}
export function crearContenido(d){
 const p=nuevo({tipo:'agente'})
 if(d.guion){
  p.escenas=d.guion.trim().split(/\n\s*\n/u).map((bloque,i)=>{
   const id=randomUUID()
   p.contexto.planos[id]=escenografia(Object.keys(fondos)[i%8],i)
   return {id,frases:separar(bloque),descripcion:'Clip '+(i+1)}
  })
 }
 elegir({...p,titulo:d.titulo},{plantilla:d.plantilla??'general',historia:d.idea})
 return preparar(p)
}
export function editar(p,n,d){
 const c=p.contexto
 function clip(id){
  const s=p.escenas.find(x=>x.id===id)
  exigir(s,'Clip inexistente.')
  return s
 }
 function modificar(s){
  const a=c.planos[s.id]
  if(d.narracion!==undefined)s.frases=separar(d.narracion)
  if(d.descripcion)s.descripcion=d.descripcion
  for(const k of ['nombre','fondo','grupo','semilla'])if(d[k]!==undefined)a[k]=d[k]
  if(d.direccion){
   a.duracion??=c.ficha?.clipMax??10
   a.tomas??=[];a.dialogo??=[];a.corte??='escena'
   for(const k of ['duracion','corte','fuente','dialogo','tomas','objetos','inicio','fin','sonido','riesgos'])
    if(Object.hasOwn(d.direccion,k))a[k]=d.direccion[k]
  }
 }
 switch(n){
  case 'elegir_plantilla':elegir(p,d);break
  case 'guardar_plan':
   if(d.biblia)c.biblia=d.biblia
   if(d.estructurar){
    exigir(c.ficha&&p.escenas.length===1&&!p.escenas[0].frases.length&&!c.grupos?.length,'Usa un proyecto vacío con plantilla.')
    return preparar(aplicarEsqueleto(c,esqueleto(c.ficha),escenografia,fondos))
   }
   break
  case 'actualizar_guion':
   exigir(d.textos.length&&new Set(d.textos.map(t=>t.clip)).size===d.textos.length,'Indica clips distintos.')
   for(const t of d.textos)clip(t.clip).frases=separar(t.narracion)
   break
  case 'editar_clip':modificar(clip(d.clip));break
  case 'duplicar_clip':{
   const s=clip(d.clip),id=randomUUID()
   p.escenas.splice(p.escenas.indexOf(s)+1,0,{...s,id})
   c.planos[id]={...c.planos[s.id],nombre:c.planos[s.id].nombre.slice(0,45)+' (copia)'}
   break
  }
  case 'quitar_clip':{
   const s=clip(d.clip)
   exigir(p.escenas.length>1,'Conserva al menos un clip.')
   p.escenas.splice(p.escenas.indexOf(s),1)
   delete c.planos[s.id]
   break
  }
  case 'agregar_clip':{
   const s={id:randomUUID(),frases:[],descripcion:d.descripcion}
   c.planos[s.id]=escenografia('dunas',p.escenas.length)
   p.escenas.push(s);modificar(s);break
  }
  case 'guardar_escena':{
   c.grupos??=[]
   const grupo=c.grupos.find(g=>g.id===d.escena)??{id:d.escena}
   if(!c.grupos.includes(grupo))c.grupos.push(grupo)
   grupo.titulo=d.titulo
   for(const k of ['momento','lugar'])if(d[k])grupo[k]=d[k]
   for(const id of d.clips??[])c.planos[clip(id).id].grupo=d.escena
   break
  }
  case 'ordenar_clips':
   exigir(d.clips.length===p.escenas.length,'Incluye todos los clips.')
   p.escenas=d.clips.map(clip);break
  case 'crear_avatar':{
   exigir(d.clips.length>0,'Selecciona al menos un clip para el avatar.')
   const avatar={id:randomUUID(),nombre:d.nombre,descripcion:d.descripcion,color:d.color??'#6847fc'}
   if(d.voz)avatar.voz=d.voz
   c.personajes.push(avatar)
   for(const id of d.clips){
    const plano=c.planos[clip(id).id]
    exigir(!plano.personaje&&!plano.personas?.length,'El clip ya tiene un personaje. Revisa su asignación.')
    plano.personaje=avatar.id
    if(plano.personas)plano.personas=[avatar.id]
    if(!['dunas','alba','noche','camino'].includes(plano.fondo))plano.fondo='camino'
   }
   break
  }
  case 'guardar_personaje':{
   const x=c.personajes.find(a=>a.id===d.personaje)??{id:d.personaje,color:'#6847fc'}
   for(const k of ['nombre','descripcion','color','vestuario','voz'])if(d[k])x[k]=d[k]
   if(!c.personajes.includes(x))c.personajes.push(x)
   break
  }
  case 'asignar_personajes':{
   const a=c.planos[clip(d.clip).id]
   a.personaje=d.personajes[0]??''
   if(a.duracion===undefined&&d.personajes.length>1)Object.assign(a,{duracion:c.ficha?.clipMax??10,corte:'escena',tomas:[],dialogo:[]})
   a.personas=d.personajes
   break
  }
  case 'configurar_voz':
   if(d.ritmo!==undefined)c.ritmo=d.ritmo
   if(d.narrar!==undefined){
    exigir(c.ficha?.plantilla==='general','Elige primero la plantilla general.')
    c.ficha.voz=d.narrar?'narrador':'ninguna'
   }
   break
  case 'configurar_musica':c.musica=d.activo;break
  case 'configurar_subtitulos':c.subtitulos=d.activo;break
  case 'restaurar_version':break
  default:throw Error('Operación de edición desconocida.')
 }
 return preparar(p)
}
