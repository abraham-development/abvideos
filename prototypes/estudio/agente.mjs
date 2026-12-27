import {disponible} from './public/tarifas.js'
import {exigir} from '../motor/base.mjs'
import {plantillas,estilos,duraciones} from './public/plantillas.js'
import {fichaGuiada,fases,limpiar,revisarRonda,armarFicha,esqueleto,presupuesto,validar,desdeProyecto,aplicarEsqueleto,
 bibliaVacia,etiqueta,reloj} from './public/produccion.js'
import {escenografia,fondos} from './public/modelo.js'
import {preparar} from './modelo.mjs'

// Agente director de cada proyecto (ADR 014). La versión simulada no usa red, claves ni
// modelos de lenguaje: entrevista, calcula y organiza. Un agente con LLM debe cumplir el
// mismo contrato, responder(estado, entrada, proyecto) → {estado, cambios}, y respetar las aprobaciones.
const orden=f=>fases.indexOf(f)
const clips=n=>n===1?'1 clip':n+' clips'
// Agentes que la persona puede elegir al empezar. Solo el simulado funciona sin red ni gasto.
export const agentes=[
 {id:'simulado',nombre:'Agente simulado',detalle:'Local, sin red ni costo',disponible:true},
 {id:'modelo',nombre:'Modelo de lenguaje',detalle:'próximamente',disponible:false}]
export const estadoInicial=()=>({plantilla:null,agente:'simulado',fase:'inicio',ronda:0,respuestas:{},ficha:null,mensajes:[
 {rol:'agente',texto:'Hola. Soy tu director de producción. Puedo guiarte paso a paso o puedes trabajar a mano en Escenas, Guion y Personajes. Todo queda en este proyecto.'}]})

function decir(e,rol,texto){
 e.mensajes.push({rol,texto})
 if(e.mensajes.length>120)e.mensajes.splice(0,e.mensajes.length-120)
}
function preguntarRonda(e){
 decir(e,'agente',`Ronda ${e.ronda+1} de ${plantillas[e.plantilla].rondas.length}. Responde o deja las opciones sugeridas.`)
}
function resumen(pid,r){
 return Object.entries(r).filter(([,v])=>v!=='').map(([k,v])=>{
  const t=typeof v==='number'?String(v):etiqueta(pid,k,v)
  return t.length>80?t.slice(0,77)+'…':t
 }).join(' · ')
}
function siguienteRonda(e){
 if(e.ronda+1<plantillas[e.plantilla].rondas.length){
  e.ronda++
  e.fase='entrevista'
  preguntarRonda(e)
  return
 }
 const f=e.ficha=armarFicha(e.plantilla,e.respuestas)
 e.fase='ficha'
 decir(e,'agente',`Este es el resumen del plan: ${f.minutos} min, es decir, ${f.segundos} s. Con clips de hasta ${f.clipMax} s son ${clips(f.clips)} de ${f.tomas} tomas cada uno. Revisa el costo estimado. Al confirmar organizaré las escenas y los clips en este proyecto. La versión actual quedará en Versiones y exportaciones del Editor.`)
}

export const agenteSimulado={
 nombre:'Agente simulado',
 responder(estado,entrada,proyecto){
  const e=structuredClone(estado)
  const tipo=entrada?.tipo
  let cambios=null
  if(tipo==='volver'){
   exigir(fases.includes(entrada.fase)&&orden(entrada.fase)<orden(e.fase)&&(entrada.fase!=='concepto'||e.respuestas.concepto),'No se puede volver a esa fase.')
   e.fase=entrada.fase
   if(e.fase==='inicio')Object.assign(e,{plantilla:null,ronda:0,respuestas:{},ficha:null})
   if(e.fase==='inicio')decir(e,'agente','Empecemos de nuevo.')
   else if(e.fase==='entrevista'){e.ronda=0;preguntarRonda(e)}
   else decir(e,'agente','Volvimos a esta fase. Cuando termines, confírmala otra vez.')
   return {estado:e,cambios}
  }
  switch(e.fase){
   case 'inicio':{
    if(tipo==='iniciar'){
     if(entrada.presetEstilo){
      exigir(agentes.some(a=>a.id===entrada.agente&&a.disponible),'Ese agente aún no está disponible.')
      const ficha=fichaGuiada(entrada)
      Object.assign(e,{plantilla:ficha.plantilla,agente:entrada.agente,fase:'ficha',ficha,ronda:0,respuestas:{},
       guia:{...ficha,historia:undefined,idea:ficha.historia,duracion:ficha.minutos,clip:ficha.clipMax,agente:entrada.agente}})
      decir(e,'usuario',ficha.historia.length>2800?'Guion de '+ficha.historia.length+' caracteres.':ficha.historia)
      decir(e,'agente',`Preparé el plan de tu video de ${ficha.minutos} min en ${ficha.formato}. Revisa los ${ficha.clips} clips y el presupuesto antes de organizar las escenas.`)
      break
     }
     delete e.guia
     const id=entrada.plantilla,minutos=Number(entrada.duracion)
     exigir(Object.hasOwn(plantillas,id),'Elige el tipo de video.')
     exigir(duraciones.includes(minutos),'Elige una duración de la lista.')
     exigir(agentes.some(a=>a.id===entrada.agente&&a.disponible),'Ese agente aún no está disponible.')
     const biblica=id==='biblica'
     const idea=limpiar(entrada.idea,2800,'Tu idea')
     const respuestas={duracion:biblica?String(minutos):minutos}
     if(idea&&biblica)respuestas.historia={otro:idea}
     else if(idea)Object.assign(respuestas,{fuente:'idea',historia:idea})
     else if(!biblica)respuestas.fuente='sugerir'
     Object.assign(e,{plantilla:id,agente:entrada.agente,fase:'entrevista',ronda:0,respuestas,ficha:null})
     decir(e,'usuario',idea||`Quiero un video de ${minutos} minutos.`)
     decir(e,'agente',`Plantilla elegida · ${plantillas[id].nombre}. ${plantillas[id].saludo} Ya anoté ${minutos} minutos${idea?' y tu idea':''}. Revisa la primera ronda.`)
     preguntarRonda(e)
     break
    }
    exigir(tipo==='plantilla'&&Object.hasOwn(plantillas,entrada.id),'Elige una plantilla.')
    Object.assign(e,{plantilla:entrada.id,fase:'entrevista',ronda:0,respuestas:{},ficha:null})
    decir(e,'usuario',plantillas[entrada.id].nombre)
    decir(e,'agente',plantillas[entrada.id].saludo)
    preguntarRonda(e)
    break
   }
   case 'entrevista':{
    exigir(tipo==='respuestas','Responde la ronda actual.')
    const r=revisarRonda(e.plantilla,e.ronda,entrada.datos)
    decir(e,'usuario',resumen(e.plantilla,r))
    Object.assign(e.respuestas,r)
    if(e.ronda===0&&e.plantilla==='general'){
     delete e.respuestas.concepto
     if(r.fuente==='sugerir'){
      delete e.respuestas.historia
      e.fase='concepto'
      decir(e,'agente','Te propongo cinco conceptos pensados para video con IA: pocos personajes, lugares reconocibles y una progresión clara. Elige uno.')
      break
     }
    }
    siguienteRonda(e)
    break
   }
   case 'concepto':{
    exigir(tipo==='concepto','Elige uno de los conceptos.')
    const c=plantillas[e.plantilla].conceptos?.find(c=>c.id===entrada.id)
    exigir(c,'Concepto desconocido.')
    e.respuestas.concepto=c.id
    decir(e,'usuario',c.nombre)
    siguienteRonda(e)
    break
   }
   case 'ficha':{
    exigir(tipo==='confirmar','Confirma el plan o vuelve a la entrevista.')
    const c=proyecto.contexto
    const biblia={...bibliaVacia(),...c.biblia}
    if(e.ficha.presetEstilo){
     const f=e.ficha
     Object.assign(biblia,{estilo:f.estiloLibre||estilos[f.estilo].texto,paleta:f.paleta,narrador:f.voz==='ninguna'?'':f.perfil,exclusiones:f.evitar})
    }
    biblia.estilo||=estilos[e.ficha.estilo].texto
    if(e.plantilla==='biblica')biblia.narrador||='Deep, solemn male narrator, unhurried pace, grave and reverent, never theatrical.'
    const grupos=esqueleto(e.ficha)
    const personajes=[...c.personajes]
    for(const p of e.ficha.reparto??[]){
     if(!personajes.some(x=>x.nombre.localeCompare(p.nombre,'es',{sensitivity:'base'})===0)){
      personajes.push({...p,id:crypto.randomUUID(),color:'#6845ec'})
     }
    }
    cambios=aplicarEsqueleto({...c,personajes,ficha:e.ficha,biblia},grupos,escenografia,fondos)
    e.fase='estructura'
    decir(e,'usuario','Confirmo el plan.')
    decir(e,'agente',`Organicé ${grupos.length} escenas y ${clips(e.ficha.clips)} según el peso dramático. El gancho y el cierre son breves. La tensión y el clímax reúnen más clips y más tomas. Las tomas rotan tamaño, ángulo y movimiento para no repetir encuadres seguidos. Ya los ves en el storyboard. Puedes renombrar las escenas aquí o en Escenas. Luego aprueba la estructura.`)
    break
   }
   case 'estructura':{
    exigir(tipo==='confirmar','Aprueba la estructura para continuar.')
    e.fase='biblia'
    decir(e,'usuario','Apruebo la estructura.')
    decir(e,'agente',e.plantilla==='biblica'?
     'Ahora las referencias visuales. Crea en Personajes una referencia solo para quienes se repiten, entre 1 y 6. Nunca crees una para Dios Padre: su presencia se muestra con luz, viento, fuego o silencio. Escribe las descripciones en inglés. Se copiarán palabra por palabra en cada prompt.':
     'Ahora las referencias visuales: estilo, personajes (idealmente de 2 a 6), lugares (de 4 a 10) y objetos clave. Escribe las descripciones en inglés y con detalle. Se copiarán palabra por palabra en cada prompt para mantener la continuidad.')
    break
   }
   case 'biblia':{
    exigir(tipo==='confirmar','Confirma las referencias para continuar.')
    const prod=desdeProyecto(proyecto)
    const b=prod.biblia
    exigir(e.plantilla==='biblica'?b.personajes.length>0:b.personajes.length+b.lugares.length>0,
     e.plantilla==='biblica'?'Agrega al menos un personaje recurrente.':'Agrega al menos un personaje o un lugar.')
    exigir(!validar(prod).items.some(x=>x.nivel==='error'&&!prod.escenas.some(s=>s.clips.some(c=>c.id===x.lugar))),
     'Corrige los errores de las referencias antes de continuar.')
    e.fase='guion'
    decir(e,'usuario','Confirmo las referencias.')
    decir(e,'agente',`Ahora el guion, clip por clip: narración, acciones de cada toma, personajes y continuidad. Hazlo aquí o en Guion y Escenas. Valido cada cambio: palabras por duración, tomas por clip, encuadres repetidos, narraciones duplicadas y que cada clip empiece donde terminó el anterior.${e.plantilla==='biblica'?' Indica la base bíblica de cada clip y no inventes versículos.':''}`)
    break
   }
   case 'guion':{
    exigir(tipo==='confirmar','Confirma el guion para preparar la producción.')
    const v=validar(desdeProyecto(proyecto))
    exigir(!v.errores,`Hay ${v.errores} errores por corregir antes de preparar la producción.`)
    e.fase='entrega'
    decir(e,'usuario','Preparar la producción.')
    decir(e,'agente',`Producción lista: ${clips(v.clips)} y ${reloj(v.duracion)} en total.${v.pendientes?` Quedan ${v.pendientes} pendientes. Puedes descargar ahora y completarlos después.`:''} Primero genera y aprueba las hojas de referencia. Luego genera cada clip con sus hojas adjuntas. La narración se graba aparte y se monta encima.`)
    break
   }
   default:throw Error('La producción ya está lista. Vuelve al guion para seguir editando.')
  }
  return {estado:e,cambios}
 }
}

export function operacionesAgente(ses,config,agente=agenteSimulado){
 function respuesta(r,proyecto){
  const ficha=r.datos.ficha??proyecto.contexto.ficha
  const panel=config()
  const opcionesVideo=panel?.modelos.filter(m=>m.tipo==='video'&&disponible(panel,m)).length??0
  return {version:r.version,estado:r.datos,agente:agente.nombre,agentes,opcionesVideo,presupuesto:presupuesto(ficha,panel)}
 }
 return {
  agente:d=>{
   const r=ses.agente(d.proyecto)
   return respuesta({version:r.version,datos:r.datos??estadoInicial()},ses.abrir(d.proyecto))
  },
  'agente-avanzar':d=>{
   const actual=ses.agente(d.proyecto)
   const proyecto=ses.abrir(d.proyecto)
   exigir(proyecto.revision===d.revision,'Tu proyecto cambió en otra ventana. Vuelve a abrirlo.')
   if(d.entrada?.tipo==='iniciar'&&d.entrada.presetEstilo&&d.entrada.opcionVideo){
    const panel=config(),n=panel?.modelos.filter(m=>m.tipo==='video'&&disponible(panel,m)).length??0
    exigir(d.entrada.opcionVideo<=n,'Revisa la opción de video disponible.')
   }
   const {estado,cambios}=agente.responder(actual.datos??estadoInicial(),d.entrada,proyecto)
   const contenido=cambios?preparar(cambios):{}
   const r=ses.dirigir(d.proyecto,{version:d.version,datos:estado,revision:d.revision,...contenido})
   return {...respuesta(r,r.proyecto),proyecto:r.proyecto}
  }
 }
}
