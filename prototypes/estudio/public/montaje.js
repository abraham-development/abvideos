// Montaje por pistas del Editor (ADR 018). Compartido por el navegador y el servidor.
// El tiempo se mide en cuadros a 30 por segundo. Un intervalo [inicio, fin) no incluye su fin,
// así dos clips contiguos no repiten cuadros. Los recursos originales nunca se modifican:
// cada clip solo indica qué tramo usa (entrada y salida) y dónde se coloca (posicion).
export const fps=30
export const limitesMontaje={pistas:12,clips:4000,duracion:4*3600*fps,texto:300,transicion:3*fps,imagen:5*fps,nombre:40}
// Qué recursos acepta cada tipo de pista. La pista de audio admite el sonido de un video.
export const admite={video:['video','imagen'],audio:['audio','video'],subtitulos:[]}
export const tiposTransicion=['disolucion','negro']
const pistasBase=[['video','video','Video'],['original','audio','Audio original'],['voz','audio','Voz'],
 ['musica','audio','Música'],['subtitulos','subtitulos','Subtítulos']]

function exigir(condicion,mensaje){if(!condicion)throw Error(mensaje)}
const entero=(n,min=0,max=limitesMontaje.duracion)=>Number.isSafeInteger(n)&&n>=min&&n<=max
const ident=v=>typeof v==='string'&&/^[a-z0-9-]{1,50}$/.test(v)&&v!=='constructor'
export const largo=c=>c.recurso===undefined?c.duracion:c.salida-c.entrada
export const fin=c=>c.posicion+largo(c)
export const segundos=cuadros=>cuadros/fps
export const cuadros=s=>Math.round(s*fps)
export function reloj(n){
 const s=Math.floor(n/fps),f=n%fps
 return String(Math.floor(s/60)).padStart(2,'0')+':'+String(s%60).padStart(2,'0')+(f?'.'+String(f).padStart(2,'0'):'')
}

export function montajeVacio(){
 return {fps,pistas:pistasBase.map(([id,tipo,nombre])=>({id,tipo,nombre,clips:[]})),transiciones:[],vinculos:[]}
}
export function duracion(m){
 return Math.max(0,...m.pistas.flatMap(p=>p.clips.map(fin)))
}
// Clips que tocan el intervalo [inicio, fin) en cualquier pista.
export function clipsEn(m,inicio,final){
 return m.pistas.flatMap(p=>p.clips.filter(c=>c.posicion<final&&fin(c)>inicio).map(clip=>({pista:p.id,clip})))
}

function texto(v,max,campo){
 exigir(typeof v==='string','Escribe '+campo+'.')
 const t=v.normalize('NFC').replace(/[\u0000-\u0009\u000b-\u001f\u007f]/g,' ').replace(/[ \t]+/g,' ').trim()
 exigir(t.length>0,'Escribe '+campo+'.')
 exigir(t.length<=max,campo[0].toUpperCase()+campo.slice(1)+` admite hasta ${max} caracteres.`)
 return t
}
// Valida la estructura. Con el mapa de recursos del proyecto comprueba además tipos y límites.
export function normalizarMontaje(m,recursos=null){
 exigir(m&&typeof m==='object'&&m.fps===fps,'Montaje inválido.')
 exigir(Array.isArray(m.pistas)&&m.pistas.length>0&&m.pistas.length<=limitesMontaje.pistas,`Usa entre 1 y ${limitesMontaje.pistas} pistas.`)
 const ids=new Set(),pistaDe=new Map(),porId=new Map()
 const pistas=m.pistas.map(p=>{
  exigir(ident(p?.id)&&!pistaDe.has(p.id)&&Object.hasOwn(admite,p.tipo),'Pista inválida.')
  pistaDe.set(p.id,p.tipo)
  exigir(Array.isArray(p.clips),'Pista inválida.')
  const clips=p.clips.map(c=>{
   exigir(ident(c?.id)&&!ids.has(c.id),'Clip inválido o repetido.')
   ids.add(c.id)
   exigir(entero(c.posicion),'Posición de clip inválida.')
   let r
   if(p.tipo==='subtitulos'){
    exigir(c.recurso===undefined&&entero(c.duracion,1),'Subtítulo inválido.')
    r={id:c.id,texto:texto(c.texto,limitesMontaje.texto,'el subtítulo'),posicion:c.posicion,duracion:c.duracion}
   }else{
    exigir(ident(c.recurso)&&entero(c.entrada)&&entero(c.salida,1)&&c.salida>c.entrada,'Tramo de clip inválido.')
    r={id:c.id,recurso:c.recurso,entrada:c.entrada,salida:c.salida,posicion:c.posicion}
    if(p.tipo==='audio'&&c.volumen!==undefined){
     exigir(typeof c.volumen==='number'&&c.volumen>=0&&c.volumen<=2,'El volumen va de 0 a 2.')
     if(c.volumen!==1)r.volumen=Math.round(c.volumen*100)/100
    }
    if(recursos){
     const x=recursos.get(c.recurso)
     exigir(x,'Recurso inexistente o de otro proyecto.')
     exigir(admite[p.tipo].includes(x.tipo)&&(p.tipo!=='audio'||x.tipo==='audio'||x.datos.audio),
      `La pista ${p.nombre??p.id} no admite ese recurso.`)
     exigir(x.tipo==='imagen'||r.salida<=x.datos.duracion,'El clip excede la duración del recurso.')
    }
   }
   exigir(fin(r)<=limitesMontaje.duracion,'El montaje supera las 4 horas.')
   porId.set(r.id,{pista:p.id,clip:r})
   return r
  }).sort((a,b)=>a.posicion-b.posicion)
  for(let i=1;i<clips.length;i++)exigir(fin(clips[i-1])<=clips[i].posicion,`Los clips se superponen en la pista ${p.nombre??p.id}.`)
  const nombre=texto(p.nombre??p.id,limitesMontaje.nombre,'el nombre de la pista')
  return {id:p.id,tipo:p.tipo,nombre,clips}
 })
 exigir(ids.size<=limitesMontaje.clips,`Se admiten hasta ${limitesMontaje.clips} clips.`)
 exigir(Array.isArray(m.vinculos)&&Array.isArray(m.transiciones),'Montaje inválido.')
 const vinculado=new Set()
 const vinculos=m.vinculos.map(v=>{
  exigir(ident(v?.id)&&Array.isArray(v.clips)&&v.clips.length>1,'Vínculo inválido.')
  for(const id of v.clips){
   exigir(porId.has(id)&&!vinculado.has(id),'Vínculo inválido.')
   vinculado.add(id)
  }
  return {id:v.id,clips:[...v.clips]}
 })
 const uniones=new Set()
 const transiciones=m.transiciones.map(t=>{
  exigir(ident(t?.id)&&tiposTransicion.includes(t.tipo)&&entero(t.duracion,1,limitesMontaje.transicion),'Transición inválida.')
  exigir(pistaDe.get(t.pista)==='video','Las transiciones van en pistas de video.')
  const a=t.a==null?null:porId.get(t.a),b=t.b==null?null:porId.get(t.b)
  exigir((a||t.a==null)&&(b||t.b==null)&&(a||b),'Transición sin clips.')
  exigir((!a||a.pista===t.pista)&&(!b||b.pista===t.pista),'Transición fuera de su pista.')
  if(t.tipo==='disolucion')exigir(a&&b,'La disolución necesita dos clips.')
  if(a&&b)exigir(fin(a.clip)===b.clip.posicion,'La transición necesita clips contiguos.')
  for(const x of [a,b])if(x)exigir(t.duracion<=largo(x.clip),'La transición dura más que el clip.')
  const union=(t.a??'')+'>'+(t.b??'')
  exigir(!uniones.has(union),'Ya hay una transición en ese corte.')
  uniones.add(union)
  return {id:t.id,pista:t.pista,a:t.a??null,b:t.b??null,tipo:t.tipo,duracion:t.duracion}
 })
 return {fps,pistas,transiciones,vinculos}
}

// ── Operaciones ───────────────────────────────────────
// Cada operación recibe una copia y devuelve {montaje, clips} ya validado. «clips» lista
// los identificadores nuevos. Los errores se explican en español para personas y agentes.
const nuevoId=()=>globalThis.crypto.randomUUID()
function buscar(m,id){
 for(const p of m.pistas){
  const clip=p.clips.find(c=>c.id===id)
  if(clip)return {pista:p,clip}
 }
 throw Error('Clip inexistente.')
}
function grupo(m,id){
 return m.vinculos.find(v=>v.clips.includes(id))?.clips??[id]
}
function pista(m,id,tipo){
 const p=m.pistas.find(x=>x.id===id)
 exigir(p,'Pista inexistente.')
 if(tipo)exigir(p.tipo===tipo,`La pista ${p.nombre} no es de ${tipo==='subtitulos'?'subtítulos':tipo}.`)
 return p
}
function quitarDeVinculos(m,ids){
 for(const v of m.vinculos)v.clips=v.clips.filter(x=>!ids.includes(x))
 m.vinculos=m.vinculos.filter(v=>v.clips.length>1)
}
// Tras mover o recortar, una transición que ya no une clips contiguos se retira.
function podar(m){
 const donde=id=>{try{return buscar(m,id).clip}catch{return null}}
 m.transiciones=m.transiciones.filter(t=>{
  const a=t.a&&donde(t.a),b=t.b&&donde(t.b)
  if((t.a&&!a)||(t.b&&!b))return false
  if(a&&b&&fin(a)!==b.posicion)return false
  return [a,b].every(x=>!x||t.duracion<=largo(x))
 })
}
function finalPista(p){return Math.max(0,...p.clips.map(fin))}
// Deja visible solo [desde, hasta) del clip, sin moverlo de su lugar en el montaje.
function acortar(c,desde,hasta){
 if(c.recurso===undefined)return Object.assign(c,{posicion:desde,duracion:hasta-desde})
 const entrada=c.entrada+desde-c.posicion
 return Object.assign(c,{entrada,salida:entrada+hasta-desde,posicion:desde})
}

const operaciones={
 dividir(m,{clip,cuadro},ctx){
  const {clip:c}=buscar(m,clip)
  exigir(Number.isSafeInteger(cuadro)&&c.posicion<cuadro&&cuadro<fin(c),'El corte debe caer dentro del clip.')
  const nuevos=[],derecha=[]
  // Los subtítulos no se parten: quedan del lado donde empiezan.
  for(const id of grupo(m,clip)){
   const {pista:p,clip:x}=buscar(m,id)
   if(x.posicion>=cuadro){derecha.push(x.id);continue}
   if(p.tipo==='subtitulos'||fin(x)<=cuadro)continue
   const parte=cuadro-x.posicion,id2=ctx.id()
   const r={...x,id:id2,entrada:x.entrada+parte,posicion:cuadro}
   x.salida=x.entrada+parte
   p.clips.push(r)
   nuevos.push(id2)
   for(const t of m.transiciones)if(t.a===x.id)t.a=id2
  }
  const resto=[...nuevos,...derecha]
  if(resto.length>1||derecha.length){
   quitarDeVinculos(m,derecha)
   if(resto.length>1)m.vinculos.push({id:ctx.id(),clips:resto})
  }
  return nuevos
 },
 mover(m,{clip,posicion,pista:destino}){
  exigir(entero(posicion),'Posición inválida.')
  const {pista:p,clip:c}=buscar(m,clip),delta=posicion-c.posicion
  if(destino&&destino!==p.id){
   const q=pista(m,destino,p.tipo)
   p.clips.splice(p.clips.indexOf(c),1)
   q.clips.push(c)
  }
  for(const id of grupo(m,clip)){
   const {clip:x}=buscar(m,id)
   exigir(x.posicion+delta>=0,'El clip quedaría antes del inicio.')
   x.posicion+=delta
  }
  return []
 },
 recortar(m,{clip,inicio,fin:final},ctx){
  exigir(entero(inicio)&&entero(final,1)&&final>inicio,'Recorte inválido.')
  const {clip:c}=buscar(m,clip),antes={posicion:c.posicion,largo:largo(c)}
  for(const id of grupo(m,clip)){
   const {pista:p,clip:x}=buscar(m,id)
   const sincronizado=x===c||(p.tipo!=='subtitulos'&&x.posicion===antes.posicion&&largo(x)===antes.largo)
   if(!sincronizado)continue
   if(p.tipo==='subtitulos'){Object.assign(x,{posicion:inicio,duracion:final-inicio});continue}
   const entrada=x.entrada+(inicio-x.posicion),salida=entrada+(final-inicio)
   exigir(entrada>=0,'No hay material antes del inicio del recurso.')
   const r=ctx.recursos?.get(x.recurso)
   exigir(!r||r.tipo==='imagen'||salida<=r.datos.duracion,'No hay material después del final del recurso.')
   Object.assign(x,{entrada,salida,posicion:inicio})
  }
  return []
 },
 eliminar(m,{clip,vinculados=true}){
  const ids=vinculados?grupo(m,clip):[buscar(m,clip).clip.id]
  for(const p of m.pistas)p.clips=p.clips.filter(c=>!ids.includes(c.id))
  quitarDeVinculos(m,ids)
  return []
 },
 volumen(m,{clip,valor}){
  const {pista:p,clip:c}=buscar(m,clip)
  exigir(p.tipo==='audio','El volumen se ajusta en las pistas de audio.')
  exigir(typeof valor==='number'&&valor>=0&&valor<=2,'El volumen va de 0 a 2.')
  c.volumen=valor
  return []
 },
 vincular(m,{clips},ctx){
  exigir(Array.isArray(clips)&&new Set(clips).size>1,'Elige al menos dos clips.')
  for(const id of clips)buscar(m,id)
  quitarDeVinculos(m,clips)
  m.vinculos.push({id:ctx.id(),clips:[...new Set(clips)]})
  return []
 },
 desvincular(m,{clip}){
  buscar(m,clip)
  quitarDeVinculos(m,[clip])
  return []
 },
 agregar(m,{recurso,pista:destino,posicion,duracion:dur},ctx){
  const r=ctx.recursos?.get(recurso)
  exigir(r,'Recurso inexistente o de otro proyecto.')
  if(r.tipo==='subtitulos'){
   const p=pista(m,destino??'subtitulos','subtitulos'),base=posicion??0
   exigir(entero(base),'Posición inválida.')
   return r.datos.subtitulos.map(s=>{
    const id=ctx.id()
    p.clips.push({id,texto:s.texto,posicion:base+s.inicio,duracion:s.fin-s.inicio})
    return id
   })
  }
  const p=pista(m,destino??(r.tipo==='audio'?'musica':'video'))
  exigir(admite[p.tipo].includes(r.tipo),`La pista ${p.nombre} no admite ese recurso.`)
  const conSonido=r.tipo==='video'&&p.tipo==='video'&&r.datos.audio
  let audio=null
  if(conSonido){
   audio=m.pistas.find(x=>x.id==='original')
   if(!audio){
    exigir(m.pistas.length<limitesMontaje.pistas,'No hay espacio para otra pista.')
    audio={id:'original',tipo:'audio',nombre:'Audio original',clips:[]}
    m.pistas.splice(1,0,audio)
   }
  }
  const lugar=posicion??Math.max(finalPista(p),audio?finalPista(audio):0)
  exigir(entero(lugar),'Posición inválida.')
  const salida=r.tipo==='imagen'?dur??limitesMontaje.imagen:r.datos.duracion
  exigir(entero(salida,1),'Duración inválida.')
  const id=ctx.id()
  p.clips.push({id,recurso,entrada:0,salida,posicion:lugar})
  if(!audio)return [id]
  const id2=ctx.id()
  audio.clips.push({id:id2,recurso,entrada:0,salida,posicion:lugar})
  m.vinculos.push({id:ctx.id(),clips:[id,id2]})
  return [id,id2]
 },
 subtitulo(m,{clip,pista:destino,posicion,duracion:dur,texto:t},ctx){
  if(clip){
   const {pista:p,clip:c}=buscar(m,clip)
   exigir(p.tipo==='subtitulos','Ese clip no es un subtítulo.')
   if(t!==undefined)c.texto=t
   if(posicion!==undefined)c.posicion=posicion
   if(dur!==undefined)c.duracion=dur
   return []
  }
  const p=pista(m,destino??'subtitulos','subtitulos'),id=ctx.id()
  p.clips.push({id,texto:t,posicion,duracion:dur})
  return [id]
 },
 transicion(m,{pista:destino='video',a=null,b=null,efecto,duracion:dur},ctx){
  pista(m,destino,'video')
  m.transiciones=m.transiciones.filter(t=>!((t.a??null)===a&&(t.b??null)===b))
  const id=ctx.id()
  m.transiciones.push({id,pista:destino,a,b,tipo:efecto,duracion:dur})
  return [id]
 },
 // Trae de un montaje anterior (ctx.origen) todo el montaje, o solo [inicio, fin) de algunas pistas.
 // Fuera del tramo y en las demás pistas nada cambia. Los clips que el tramo corta pierden su vínculo
 // para no arrastrar al moverlos partes que ya no les corresponden.
 restaurar(m,{inicio,fin:final,pistas},ctx){
  const o=ctx.origen??montajeVacio()
  if(inicio===undefined&&final===undefined&&pistas===undefined){
   Object.assign(m,structuredClone(o))
   return []
  }
  const a=inicio??0,z=final??Math.max(duracion(m),duracion(o))
  exigir(entero(a)&&entero(z,1)&&z>a,'Intervalo inválido.')
  const ids=pistas??[...new Set([...m.pistas,...o.pistas].map(p=>p.id))]
  exigir(Array.isArray(ids)&&ids.length,'Elige al menos una pista.')
  const nuevos=[],mapa=new Map(),enteros=new Set(),tocados=[]
  for(const id of ids){
   const vieja=o.pistas.find(p=>p.id===id)
   let actual=m.pistas.find(p=>p.id===id)
   exigir(actual||vieja,'Pista inexistente.')
   if(!actual){
    exigir(m.pistas.length<limitesMontaje.pistas,'No hay espacio para otra pista.')
    actual={id,tipo:vieja.tipo,nombre:vieja.nombre,clips:[]}
    m.pistas.push(actual)
   }
   exigir(!vieja||vieja.tipo===actual.tipo,`La pista ${actual.nombre} cambió de tipo y no se puede restaurar.`)
   // Vaciar el tramo en el montaje actual.
   const quedan=[]
   for(const c of actual.clips){
    if(fin(c)<=a||c.posicion>=z){quedan.push(c);continue}
    tocados.push(c.id)
    if(c.posicion<a)quedan.push(acortar({...c},c.posicion,a))
    if(fin(c)>z){
     const derecha=acortar({...c,id:ctx.id()},z,fin(c))
     quedan.push(derecha)
     nuevos.push(derecha.id)
     for(const t of m.transiciones)if(t.a===c.id)t.a=derecha.id
    }
   }
   actual.clips=quedan
   // Copiar el tramo del montaje anterior.
   for(const c of vieja?.clips??[]){
    if(fin(c)<=a||c.posicion>=z)continue
    const copia=acortar({...c,id:ctx.id()},Math.max(c.posicion,a),Math.min(fin(c),z))
    if(c.posicion>=a&&fin(c)<=z)enteros.add(c.id)
    mapa.set(c.id,copia.id)
    actual.clips.push(copia)
    nuevos.push(copia.id)
   }
  }
  quitarDeVinculos(m,tocados)
  for(const v of o.vinculos){
   const restaurados=v.clips.filter(id=>mapa.has(id)).map(id=>mapa.get(id))
   if(restaurados.length>1)m.vinculos.push({id:ctx.id(),clips:restaurados})
  }
  for(const t of o.transiciones){
   const usa=[t.a,t.b].filter(Boolean)
   if(usa.every(id=>enteros.has(id)))m.transiciones.push({...t,id:ctx.id(),a:t.a&&mapa.get(t.a),b:t.b&&mapa.get(t.b)})
  }
  return nuevos
 },
 // Deja vacío [inicio, fin) en las pistas indicadas. Lo posterior no se desplaza.
 vaciar(m,{inicio,fin:final,pistas},ctx){
  exigir(inicio!==undefined&&final!==undefined,'Indica el tramo que quieres vaciar.')
  operaciones.restaurar(m,{inicio,fin:final,pistas},{...ctx,origen:{...montajeVacio(),pistas:[]}})
  return []
 },
 // Cambia el volumen solo dentro de [inicio, fin): los clips que cruzan los bordes se dividen.
 volumenTramo(m,{pista:destino,inicio,fin:final,valor},ctx){
  const p=pista(m,destino,'audio')
  exigir(entero(inicio)&&entero(final,1)&&final>inicio,'Intervalo inválido.')
  exigir(typeof valor==='number'&&valor>=0&&valor<=2,'El volumen va de 0 a 2.')
  for(const borde of [inicio,final]){
   const c=p.clips.find(x=>x.posicion<borde&&borde<fin(x))
   if(c)operaciones.dividir(m,{clip:c.id,cuadro:borde},ctx)
  }
  const dentro=p.clips.filter(c=>c.posicion>=inicio&&fin(c)<=final)
  exigir(dentro.length,`La pista ${p.nombre} no tiene sonido en ese tramo.`)
  for(const c of dentro)c.volumen=valor
  return []
 },
 quitarTransicion(m,{transicion}){
  exigir(m.transiciones.some(t=>t.id===transicion),'Transición inexistente.')
  m.transiciones=m.transiciones.filter(t=>t.id!==transicion)
  return []
 }
}
export const tiposOperacion=Object.keys(operaciones)

// ── Salida ───────────────────────────────────────────
// Traduce el montaje en piezas contiguas de video, clips de audio y subtítulos para el
// intervalo [inicio, fin). La misma descripción sirve para la vista previa y la exportación.
// En video, una pista posterior cubre a las anteriores. Una disolución se centra en el corte y
// no cambia la duración: usa material más allá de los extremos y, si no existe, congela un cuadro.
export function planificarSalida(m,recursos,{inicio=0,fin:final=duracion(m)}={}){
 exigir(entero(inicio)&&entero(final,1)&&final>inicio,'Intervalo inválido.')
 const avisos=[],T=Math.max(duracion(m),final)
 const total=id=>{const r=recursos.get(id);return r.tipo==='imagen'?Infinity:r.datos.duracion}
 const capas=m.pistas.filter(p=>p.tipo==='video')
 const cortes=[...new Set([0,T,...capas.flatMap(p=>p.clips.flatMap(c=>[c.posicion,fin(c)]))])].sort((a,b)=>a-b)
 const punteros=capas.map(()=>0),tramos=[]
 for(let k=0;k<cortes.length-1;k++){
  const x=cortes[k],y=cortes[k+1]
  let visible=null
  for(let j=capas.length-1;j>=0&&!visible;j--){
   const clips=capas[j].clips
   while(punteros[j]<clips.length&&fin(clips[punteros[j]])<=x)punteros[j]++
   const c=clips[punteros[j]]
   if(c&&c.posicion<=x)visible=c
  }
  const ultimo=tramos.at(-1)
  if(ultimo&&ultimo.clip===visible){ultimo.largo+=y-x;continue}
  tramos.push({clip:visible,posicion:x,largo:y-x})
 }
 const piezas=tramos.map(t=>t.clip?{tipo:'clip',recurso:t.clip.recurso,desde:t.clip.entrada+t.posicion-t.clip.posicion,
  posicion:t.posicion,largo:t.largo,clip:t.clip.id,entra:0,sale:0}:{tipo:'negro',posicion:t.posicion,largo:t.largo})
 const donde=t=>{
  const i=piezas.findIndex(p=>p.clip===t.a&&p.posicion+p.largo===fin(clipDe(t.a)))
  const j=piezas.findIndex(p=>p.clip===t.b&&p.posicion===clipDe(t.b).posicion)
  return [i,j]
 }
 const clipDe=id=>capas.flatMap(p=>p.clips).find(c=>c.id===id)
 const transiciones=[...m.transiciones].sort((x,y)=>x.tipo===y.tipo?0:x.tipo==='disolucion'?-1:1)
 for(const t of transiciones){
  const corte=t.a?fin(clipDe(t.a)):clipDe(t.b).posicion
  const [i,j]=donde(t)
  if((t.a&&i<0)||(t.b&&j<0)||(t.a&&t.b&&j!==i+1)){
   avisos.push(`La transición de ${reloj(corte)} queda cubierta por otra pista y no se aplica.`)
   continue
  }
  const antes=Math.floor(t.duracion/2),despues=t.duracion-antes
  if(t.tipo==='negro'){
   if(t.a&&t.b){piezas[i].sale=Math.min(despues,piezas[i].largo);piezas[j].entra=Math.min(antes||1,piezas[j].largo)}
   else if(t.a)piezas[i].sale=Math.min(t.duracion,piezas[i].largo)
   else piezas[j].entra=Math.min(t.duracion,piezas[j].largo)
   continue
  }
  const a=piezas[i],b=piezas[j]
  if(a.largo<antes||b.largo<despues||a.tipo!=='clip'||b.tipo!=='clip'){
   avisos.push(`La disolución de ${reloj(corte)} no cabe en clips tan cortos y no se aplica.`)
   continue
  }
  const desdeA=a.desde+a.largo-antes,faltaA=Math.max(0,desdeA+t.duracion-total(a.recurso))
  const desdeB=b.desde-antes,faltaB=Math.max(0,-desdeB)
  if(faltaA||faltaB)avisos.push(`Falta material para la disolución de ${reloj(corte)}: `+
   [faltaA&&`el último cuadro del clip anterior se repite ${faltaA} cuadros`,
    faltaB&&`el primer cuadro del clip siguiente se repite ${faltaB} cuadros`].filter(Boolean).join(' y ')+'. La duración no cambia.')
  a.largo-=antes
  Object.assign(b,{desde:b.desde+despues,posicion:b.posicion+despues,largo:b.largo-despues})
  piezas.splice(j,0,{tipo:'disolucion',posicion:corte-antes,largo:t.duracion,
   a:{recurso:a.recurso,desde:desdeA,largo:t.duracion-faltaA,congelar:faltaA},
   b:{recurso:b.recurso,desde:Math.max(0,desdeB),largo:t.duracion-faltaB,congelar:faltaB}})
 }
 // Recorte al intervalo. «omitir» y «completo» permiten aplicar fundidos exactos a una parte de la pieza.
 const video=[]
 for(const p of piezas.filter(p=>p.largo>0)){
  const omitir=Math.max(0,inicio-p.posicion),hasta=Math.min(final,p.posicion+p.largo)-p.posicion
  if(hasta<=omitir)continue
  const x={...p,posicion:p.posicion+omitir-inicio,largo:hasta-omitir,omitir,completo:p.largo}
  delete x.clip
  if(x.tipo==='clip')x.desde+=omitir
  video.push(x)
 }
 const audio=m.pistas.filter(p=>p.tipo==='audio').flatMap(p=>p.clips.filter(c=>c.posicion<final&&fin(c)>inicio).map(c=>{
  const desde=Math.max(c.posicion,inicio)
  return {pista:p.id,recurso:c.recurso,desde:c.entrada+desde-c.posicion,posicion:desde-inicio,
   largo:Math.min(fin(c),final)-desde,volumen:c.volumen??1}
 }))
 const subtitulos=m.pistas.filter(p=>p.tipo==='subtitulos').flatMap(p=>p.clips.filter(c=>c.posicion<final&&fin(c)>inicio)
  .map(c=>({texto:c.texto,inicio:Math.max(c.posicion,inicio)-inicio,fin:Math.min(fin(c),final)-inicio})))
  .sort((a,b)=>a.inicio-b.inicio)
 return {inicio,fin:final,duracion:final-inicio,video,audio,subtitulos,avisos}
}
// Posiciones del montaje con la imagen visible, para la tira de miniaturas.
export function miniaturasEn(m,recursos,cada=2*fps,cuadrosPorMiniatura=2*fps){
 const capas=m.pistas.filter(p=>p.tipo==='video'),T=duracion(m),r=[]
 for(let x=0;x<T;x+=cada){
  let c=null
  for(let j=capas.length-1;j>=0&&!c;j--)c=capas[j].clips.find(k=>k.posicion<=x&&x<fin(k))??null
  r.push(c?{posicion:x,recurso:c.recurso,indice:recursos.get(c.recurso)?.tipo==='imagen'?0:
   Math.floor((c.entrada+x-c.posicion)/cuadrosPorMiniatura)}:{posicion:x,recurso:null,indice:0})
 }
 return r
}

// recursos: Map id → {tipo, datos}. id: generador de identificadores (para pruebas).
// Pasos por posición, como los que produce el intérprete de instrucciones (ADR 021). Se resuelven
// contra el montaje que va quedando, así un paso puede usar el resultado del anterior.
// ctx.versiones(revision) devuelve el montaje de una versión anterior para «restaurar».
export function aplicarPasos(montaje,pasos,ctx={}){
 let m=montaje??montajeVacio()
 const clips=[]
 const videos=()=>m.pistas.filter(p=>p.tipo==='video'&&p.clips.length)
 const enCuadro=(cuadro,lista=videos())=>{
  for(const p of [...lista].reverse()){
   const c=p.clips.find(x=>x.posicion<=cuadro&&cuadro<fin(x))
   if(c)return {pista:p,c}
  }
  return null
 }
 for(const paso of pasos){
  let op
  if(paso.accion==='disolver'){
   const par=videos().map(p=>({p,a:p.clips.find(c=>fin(c)===paso.corte),b:p.clips.find(c=>c.posicion===paso.corte)})).find(x=>x.a&&x.b)
   exigir(par,`Ya no hay un corte en ${reloj(paso.corte)}.`)
   op={tipo:'transicion',pista:par.p.id,a:par.a.id,b:par.b.id,efecto:'disolucion',duracion:Math.min(paso.duracion,largo(par.a),largo(par.b))}
  }else if(paso.accion==='negro'){
   const x=enCuadro(paso.al==='final'?paso.cuadro-1:paso.cuadro)
   exigir(x,`No hay imagen en ${reloj(paso.cuadro)} para el fundido.`)
   op={tipo:'transicion',pista:x.pista.id,[paso.al==='final'?'a':'b']:x.c.id,efecto:'negro',duracion:Math.min(paso.duracion,largo(x.c))}
  }else if(paso.accion==='dividir'){
   const x=enCuadro(paso.cuadro)
   exigir(x&&x.c.posicion<paso.cuadro,`No hay un clip que cortar en ${reloj(paso.cuadro)}.`)
   op={tipo:'dividir',clip:x.c.id,cuadro:paso.cuadro}
  }else if(paso.accion==='mover'){
   const x=enCuadro(paso.desde)??enCuadro(paso.desde,m.pistas.filter(p=>p.tipo==='audio'))
   exigir(x,`No hay un clip en ${reloj(paso.desde)}.`)
   op={tipo:'mover',clip:x.c.id,posicion:paso.hasta}
  }else if(paso.accion==='vaciar')op={tipo:'vaciar',inicio:paso.inicio,fin:paso.fin,pistas:paso.pistas}
  else if(paso.accion==='volumen')op={tipo:'volumenTramo',pista:paso.pista,inicio:paso.inicio,fin:paso.fin,valor:paso.valor}
  else if(paso.accion==='subtitulo')op={tipo:'subtitulo',posicion:paso.inicio,duracion:paso.fin-paso.inicio,texto:paso.texto}
  else if(paso.accion==='restaurar'){
   exigir(ctx.versiones,'No se pueden consultar versiones anteriores.')
   op={tipo:'restaurar',...(paso.inicio!==undefined?{inicio:paso.inicio,fin:paso.fin,pistas:paso.pistas}:{})}
   const r=operar(m,op,{...ctx,origen:ctx.versiones(paso.revision)})
   m=r.montaje;clips.push(...r.clips)
   continue
  }else throw Error('Paso de montaje desconocido.')
  const r=operar(m,op,ctx)
  m=r.montaje;clips.push(...r.clips)
 }
 return {montaje:m,clips}
}

// origen: montaje de una versión anterior, solo para «restaurar».
export function operar(montaje,op,{recursos=null,id=nuevoId,origen=null}={}){
 exigir(op&&Object.hasOwn(operaciones,op.tipo),'Operación de montaje desconocida.')
 const m=structuredClone(montaje??montajeVacio())
 const clips=operaciones[op.tipo](m,op,{recursos,id,origen})
 podar(m)
 return {montaje:normalizarMontaje(m,recursos),clips}
}
