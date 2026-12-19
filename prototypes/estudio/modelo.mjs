import {randomUUID} from 'node:crypto'
import {exigir} from '../motor/base.mjs'
import {texto} from '../motor/plan.mjs'
import {historia} from '../faro/pintar.mjs'
import {fondos,descripciones,escenografia,aspecto,separar} from './public/modelo.js'
import {limites,limpiar,bibliaVacia,normalizarBiblia,normalizarFicha,normalizarGrupos,normalizarDireccion} from './public/produccion.js'
import {normalizarMontaje} from './public/montaje.js'

export const ejemplo=()=>{
 const personaje={id:'elena',nombre:'Elena',color:'#c72d22',descripcion:'Guardiana del faro. Cabello oscuro, capa roja y un farol de mano.'}
 const contexto={ritmo:-1,musica:true,subtitulos:true,personajes:[personaje],planos:{}}
 const escenas=historia.escenas.map((e,i)=>{
  contexto.planos[e.id]={...escenografia(e.id,i),personaje:['dunas','camino','alba'].includes(e.id)?'elena':''}
  return {...e,descripcion:descripciones[i]}
 })
 return preparar({contexto,escenas})
}
export const ritmos=[-2,-1,0,1]
export const basicas={nombre:'',ritmo:-1,musica:true,subtitulos:true}
export function preferencias(d={}){
 const p={...basicas,...d}
 exigir(typeof p.nombre==='string'&&p.nombre.trim().length<=42,'Usa un nombre de hasta 42 caracteres.')
 exigir(ritmos.includes(p.ritmo),'Ritmo inválido')
 exigir(typeof p.musica==='boolean'&&typeof p.subtitulos==='boolean','Valor de audio inválido')
 return {nombre:p.nombre.trim().normalize('NFC'),ritmo:p.ritmo,musica:p.musica,subtitulos:p.subtitulos}
}
export function nuevo({tipo,guion},ajustes={}){
 const {ritmo,musica,subtitulos}=preferencias(ajustes)
 if(tipo==='agente'||tipo==='video'){
  const id=randomUUID()
  const descripcion=tipo==='video'?'Proyecto de edición. Importa tus archivos en el Editor.':'Clip inicial. El agente director propondrá la estructura.'
  return preparar({escenas:[{id,frases:[],descripcion}],
   contexto:{ritmo,musica,subtitulos,personajes:[],planos:{[id]:escenografia('dunas',0)}}})
 }
 const base=texto(guion,2800)
 const bloques=tipo==='idea' ? [
   'Todo empezó con una pregunta. '+base,
   'Al caer la tarde, una luz cambió el rumbo de la historia.',
   'A la mañana siguiente, el viaje apenas comenzaba.'
 ] : base.split(/\n\s*\n/).filter(x=>x.trim())
 const contexto={ritmo,musica,subtitulos,personajes:[],planos:{}}
 const escenas=bloques.map((bloque,i)=>{
  const id=randomUUID(),n=i%8
  contexto.planos[id]=escenografia(Object.keys(fondos)[n],i)
  return {id,frases:separar(bloque),descripcion:descripciones[n]}
 })
 return preparar({contexto,escenas})
}

function identificador(dato){
 exigir(typeof dato==='string' && /^[a-z0-9-]{1,50}$/.test(dato) && dato!=='constructor','Identificador incorrecto')
 return dato
}
// Cada elemento de "escenas" es un clip de montaje. Los clips pueden agruparse en
// escenas narrativas (grupos) y llevar campos de dirección (ADR 014).
export function preparar({escenas,contexto:c}){
 exigir(Array.isArray(escenas)&&escenas.length>0&&escenas.length<=limites.clips,`Usa entre 1 y ${limites.clips} clips.`)
 exigir(ritmos.includes(c.ritmo),'Ritmo inválido')
 exigir(Array.isArray(c.personajes)&&c.personajes.length<=24,'Solo se admiten 24 personajes.')
 const personajes=c.personajes.map(p=>{
  exigir(/^#[0-9a-f]{6}$/i.test(p.color),'Color de personaje inválido')
  const r={id:identificador(p.id),nombre:texto(p.nombre,42),descripcion:texto(p.descripcion,900),color:p.color}
  for(const [k,max] of [['vestuario',500],['variantes',500],['voz',300]])if(p[k])r[k]=limpiar(p[k],max)
  return r
 })
 exigir(new Set(personajes.map(p=>p.id)).size===personajes.length,'Personaje repetido')
 const contexto={ritmo:c.ritmo,musica:!!c.musica,subtitulos:!!c.subtitulos,personajes,planos:{}}
 const biblia=c.biblia?normalizarBiblia(c.biblia):bibliaVacia()
 if(c.biblia)contexto.biblia=biblia
 if(c.ficha)contexto.ficha=normalizarFicha(c.ficha)
 if(c.grupos)contexto.grupos=normalizarGrupos(c.grupos,biblia)
 if(c.montaje)contexto.montaje=normalizarMontaje(c.montaje)
 let longitud=0
 const items=escenas.map(s=>{
  const id=identificador(s.id),a=c.planos[id]
  exigir(a && Object.hasOwn(fondos,a.fondo) && Number.isInteger(a.semilla) && a.semilla>=0 && a.semilla<100000,'Ilustración incorrecta')
  exigir(!a.personaje || personajes.some(p=>p.id===a.personaje),'Personaje inexistente')
  const plano={nombre:texto(a.nombre,54),fondo:a.fondo,semilla:a.semilla,personaje:a.personaje||''}
  if(a.grupo){
   exigir(contexto.grupos?.some(g=>g.id===a.grupo),'Escena inexistente')
   plano.grupo=a.grupo
  }
  if(a.duracion!==undefined)Object.assign(plano,normalizarDireccion(a,personajes,biblia,contexto.ficha))
  contexto.planos[id]=plano
  exigir(Array.isArray(s.frases),'Revisa la narración.')
  const frases=separar(s.frases.join('\n'))
  exigir(frases.every(f=>f.length<=65 && /[\p{L}\p{N}]/u.test(f)),'Revisa la narración. Usa frases con palabras y evita palabras de más de 65 caracteres.')
  longitud+=frases.join(' ').length
  const item={id,frases,descripcion:texto(s.descripcion,500),voz:'SAPI-'+c.ritmo}
  const visual=aspecto(item,contexto)
  item.variante=JSON.stringify([visual.fondo,visual.semilla,visual.color])
  return item
 })
 exigir(longitud<=limites.narracion,`Se admiten hasta ${limites.narracion} caracteres de narración.`)
 return {escenas:items,contexto}
}
