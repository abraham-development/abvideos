// Núcleo de producción compartido por navegador y servidor (ADR 014).
// El proyecto es la única fuente de verdad: sus "escenas" de montaje son los clips,
// agrupados en escenas narrativas (contexto.grupos) y divididos en tomas.
// Los prompts se componen desde datos estructurados para repetir las descripciones fijas palabra por palabra.
import {separar} from './modelo.js'
import {presetsEstilo,formatosGuia,rangosDuracion,plantillas,estilos,encuadres,cortes} from './plantillas.js'
import {disponible,calcular} from './tarifas.js'

export const fases=['inicio','entrevista','concepto','ficha','estructura','biblia','guion','entrega']
export const limites={clips:720,grupos:120,lugares:20,objetos:20,tomas:8,dialogos:4,narracion:60000}

export const palabras=t=>(String(t||'').match(/[\p{L}\p{N}]+(?:['’-][\p{L}\p{N}]+)*/gu)||[]).length
const normal=t=>String(t||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^\p{L}\p{N}]+/gu,' ').trim()
const dos=n=>String(n).padStart(2,'0')
export const reloj=s=>dos(Math.floor(s/60))+':'+dos(Math.round(s%60))
export const codigo=id=>String(id).toUpperCase()

export function limpiar(v,max,campo='El texto'){
 if(v===undefined||v===null)v=''
 if(typeof v!=='string')throw Error(`${campo} no es válido.`)
 const t=v.normalize('NFC').replace(/[\u0000-\u0009\u000b-\u001f\u007f]/g,' ').replace(/[ \t]+/g,' ').trim()
 if(t.length>max)throw Error(`${campo} admite hasta ${max} caracteres.`)
 return t
}

// ── Entrevista ─────────────────────────────────────────────
export function preguntas(pid,ronda,respuestas={}){
 return (plantillas[pid]?.rondas[ronda]||[]).filter(q=>!q.si||Object.entries(q.si).every(([k,v])=>v.includes(respuestas[k])))
}
export function revisarRonda(pid,ronda,datos={}){
 const p=plantillas[pid]
 if(!p?.rondas[ronda])throw Error('Ronda desconocida.')
 if(!datos||typeof datos!=='object')throw Error('Respuestas inválidas.')
 const r={}
 for(const q of p.rondas[ronda]){
  if(q.si&&!Object.entries(q.si).every(([k,v])=>v.includes(r[k])))continue
  let v=datos[q.id]
  if(q.tipo==='opcion'){
   if(v===undefined||v==='')v=q.defecto
   if(v&&typeof v==='object'&&q.otro){
    const t=limpiar(v.otro,q.max??160,`«${q.texto}»`)
    if(!t)throw Error(`Escribe tu opción en «${q.texto}».`)
    v={otro:t}
   }else if(!q.opciones.some(o=>o.id===v))throw Error(`Elige una opción válida en «${q.texto}».`)
  }else if(q.tipo==='numero'){
   if(v===undefined||v==='')v=q.defecto
   v=Number(v)
   if(!Number.isInteger(v)||v<q.min||v>q.max)throw Error(`«${q.texto}» debe ser un número entero entre ${q.min} y ${q.max}.`)
  }else{
   v=limpiar(v,q.max,`«${q.texto}»`)
   if(!v&&!q.opcional)throw Error(`Completa «${q.texto}».`)
  }
  r[q.id]=v
 }
 return r
}
export function etiqueta(pid,id,v){
 if(v&&typeof v==='object')return v.otro
 const q=plantillas[pid].rondas.flat().find(q=>q.id===id)
 return q?.opciones?.find(o=>o.id===v)?.nombre??String(v??'')
}

// ── Ficha del proyecto ─────────────────────────────────────
export function tomasPermitidas(pid,d){
 const t=pid==='biblica'?(d<=6?[1,2]:[1,3]):d<=5?[1,2]:d<=10?[2,3]:d<=15?[3,5]:[5,8]
 return [t[0],Math.max(1,Math.min(t[1],Math.floor(d/2)))]
}
export function fichaGuiada(d){
 if(!Object.hasOwn(presetsEstilo,d.presetEstilo))throw Error('Elige un estilo disponible.')
 const p=presetsEstilo[d.presetEstilo],bib=p.plantillaBase==='biblica'
 const idea=limpiar(d.idea,d.modo==='guion'?limites.narracion:2800,'El texto')
 if(!idea)throw Error('Escribe una historia o elige una sugerencia.')
 const duracion=d.duracion??rangosDuracion.find(([a,b])=>d.rangoDuracion===a+'-'+b)?.[2]
 const clip=bib?10:d.clip??10,formato=d.formato??'16:9',modo=d.modo??'idea'
 if(![5,10,15,20].includes(clip)||!formatosGuia.includes(formato)||!['idea','guion'].includes(modo))throw Error('Revisa el formato del video.')
 const estilo=d.presetEstilo==='animacion2d'&&['anime','acuarela','novela'].includes(d.estilo)?d.estilo:p.estiloVisual
 const valor=(k,def)=>limpiar(d[k],160)||def
 const f=armarFicha(p.plantillaBase,{duracion,clip,formato,estilo,historia:bib?{otro:idea}:idea,
  publico:{otro:valor('publico','General')},idioma:{otro:valor('idioma','Español latinoamericano')},
  genero:{otro:p.nombre},voz:d.voz??p.vozDefecto,musica:{otro:p.musicaDefecto},tono:{otro:p.tono}})
 return normalizarFicha({...f,estiloLibre:d.estiloLibre,reparto:d.reparto,presetEstilo:d.presetEstilo,modo,objetivo:valor('objetivo',''),resolucion:d.resolucion??'720p',opcionVideo:d.opcionVideo??0,alcance:valor('alcance','Historia completa'),paleta:valor('paleta',p.paleta),tono:valor('tono',p.tono),
  perfil:valor('perfil',p.perfil),camara:valor('camara',p.camara),musica:valor('musica',p.musicaDefecto),
  referenciasPrioritarias:p.referenciasPrioritarias,evitar:d.evitar,esencial:d.esencial})
}

export function armarFicha(pid,r){
 const p=plantillas[pid]
 const biblica=pid==='biblica'
 const minutos=Number(r.duracion)
 const segundos=minutos*60
 const clipMax=biblica?10:r.clip
 const clips=biblica?minutos*p.reglas.clipsPorMinuto:Math.ceil(segundos/clipMax)
 let titulo=biblica?etiqueta(pid,'historia',r.historia):
  r.concepto?p.conceptos.find(c=>c.id===r.concepto)?.nombre:
  palabras(r.historia)?r.historia.split(/\s+/).slice(0,6).join(' ').replace(/[.,;:]+$/,''):'Producción sin título'
 const estilo=biblica?'biblico':r.estilo
 const [tmin,tmax]=tomasPermitidas(pid,clipMax)
 if(titulo.length>90)titulo=titulo.slice(0,89).replace(/[\uD800-\uDBFF]$/,'').trimEnd()+'…'
 const ficha={plantilla:pid,titulo:limpiar(titulo,90),minutos,segundos,clipMax,clips,estilo,
  formato:r.formato,publico:etiqueta(pid,'publico',r.publico),idioma:etiqueta(pid,'idioma',r.idioma),tomas:`${tmin}–${tmax}`}
 if(biblica)Object.assign(ficha,{fuente:typeof r.historia==='string'?p.rondas[0][0].opciones.find(o=>o.id===r.historia).detalle:'Fuente por confirmar',
  tono:etiqueta(pid,'tono',r.tono),voz:'narrador',musica:'Sin música: ambiente y efectos',historia:r.historia?.otro||''})
 else Object.assign(ficha,{genero:etiqueta(pid,'genero',r.genero),voz:r.voz,musica:etiqueta(pid,'musica',r.musica),
  historia:r.concepto?p.conceptos.find(c=>c.id===r.concepto).detalle:r.historia||'',evitar:r.evitar||''})
 return normalizarFicha(ficha)
}
const voces={narrador:'Narrador en tercera persona',primera:'Narración en primera persona',dialogos:'Diálogos de los personajes',mixto:'Narración y diálogos',ninguna:'Sin voz'}
export const nombreVoz=f=>f.plantilla==='biblica'?'Narrador en tercera persona, grabado aparte':voces[f.voz]
export function normalizarFicha(f){
 if(!f||typeof f!=='object'||!Object.hasOwn(plantillas,f.plantilla))throw Error('Ficha inválida.')
 const entero=(v,min,max)=>{if(!Number.isInteger(v)||v<min||v>max)throw Error('Ficha inválida.');return v}
 if(!Object.hasOwn(estilos,f.estilo)||!Object.hasOwn(voces,f.voz))throw Error('Ficha inválida.')
 const r={plantilla:f.plantilla,minutos:entero(f.minutos,1,60),clipMax:entero(f.clipMax,4,60),estilo:f.estilo,voz:f.voz}
 r.segundos=r.minutos*60
 r.clips=entero(f.clips,1,limites.clips)
 for(const k of ['titulo','formato','publico','idioma','tomas','fuente','tono','musica','genero','evitar'])r[k]=limpiar(f[k],k==='evitar'?500:160)
 if(f.presetEstilo){
  if(!Object.hasOwn(presetsEstilo,f.presetEstilo)||presetsEstilo[f.presetEstilo].plantillaBase!==f.plantilla)throw Error('Estilo inválido.')
  r.presetEstilo=f.presetEstilo
  if(r.presetEstilo==='libre'){
   r.estiloLibre=limpiar(f.estiloLibre,900,'El estilo libre')
   if(!r.estiloLibre||r.estilo!=='libre')throw Error('Describe el estilo visual de tu video.')
  }
  const reparto=f.reparto??[],nombres=new Set()
  if(!Array.isArray(reparto)||reparto.length>6)throw Error('Agrega hasta seis personajes en el plan.')
  r.reparto=reparto.map(x=>{
   const nombre=limpiar(x?.nombre,42),descripcion=limpiar(x?.descripcion,900),clave=normal(nombre)
   if(!clave||!descripcion||nombres.has(clave))throw Error('Revisa los nombres repetidos y completa los rasgos de cada personaje.')
   if(f.plantilla==='biblica'&&divinos.test(clave))throw Error('Usa luz, viento o fuego para sugerir la presencia divina.')
   nombres.add(clave)
   return {nombre,descripcion}
  })
  r.opcionVideo=entero(f.opcionVideo??0,0,1000)
  if(!['360p','720p'].includes(f.resolucion??'720p'))throw Error('Resolución inválida.')
  r.resolucion=f.resolucion??'720p'
  r.modo=f.modo==='guion'?'guion':'idea'
  for(const k of ['objetivo','alcance','perfil','paleta','camara','referenciasPrioritarias','esencial'])r[k]=limpiar(f[k],160)
 }
 r.historia=limpiar(f.historia,limites.narracion)
 return r
}

// Estimación previa: un tope sin regeneraciones y una reserva del 30 %.
export function presupuesto(ficha,config){
 if(!config||!ficha)return null
 const biblica=ficha.plantilla==='biblica'
 const ritmo={narrador:1.5,primera:1.5,mixto:1,dialogos:0,ninguna:0}[ficha.voz]??1.5
 const caracteres=Math.round((biblica?ficha.clips*19:ficha.segundos*ritmo)*6)
 const hojas=biblica?Math.min(6,Math.max(2,Math.ceil(ficha.minutos/4)+1)):Math.min(20,6+Math.ceil(ficha.minutos/5))
 const linea=(m,n)=>{
  const {costo,creditos}=calcular(config,m,n)
  return {id:m.id,modelo:m.nombre,proveedor:config.proveedores.find(p=>p.id===m.proveedor)?.nombre??'',cantidad:n,costo,creditos}
 }
 const usables=t=>config.modelos.filter(m=>m.tipo===t&&disponible(config,m))
 const preferido=t=>{const u=usables(t);return u.find(m=>m.id===config.preferidos?.[t])||u.sort((a,b)=>a.precio-b.precio)[0]}
 const video=usables('video').map(m=>linea(m,ficha.segundos)).sort((a,b)=>a.costo-b.costo)
 const voz=caracteres&&preferido('voz')?linea(preferido('voz'),caracteres):null
 const imagen=preferido('imagen')?linea(preferido('imagen'),hojas):null
 const base=video[0]&&imagen&&(!caracteres||voz)?video[0].costo+(voz?.costo||0)+imagen.costo:null
 return {segundos:ficha.segundos,caracteres,hojas,video,voz,imagen,base,reserva:base===null?null:Math.ceil(base*1.3)}
}

// ── Esqueleto: escenas → clips → tomas ─────────────────────
const tamanos=['ws','ms','cu','xws','mcu','ins','ecu']
const angulos=['ojos','contrapicado','hombro','picado','ojos','subjetivo']
const movimientos={1:['acercamiento','fijo','paneo'],2:['travelling','fijo','acercamiento'],3:['mano','travelling','fijo']}

export function esqueleto(ficha){
 const p=plantillas[ficha.plantilla]
 const total=ficha.clips
 const peso=p.etapas.reduce((n,e)=>n+e.peso,0)
 // Cada clip recibe la etapa dramática de su posición en la película.
 const etapa=i=>{
  if(i===0)return p.etapas[0]
  if(i===total-1&&total>2)return p.etapas.at(-1)
  let acumulado=0
  const pos=(i+.5)/total*peso
  return p.etapas.find(e=>(acumulado+=e.peso)>=pos)||p.etapas.at(-1)
 }
 const tramos=[]
 for(let i=0;i<total;i++){
  const e=etapa(i)
  if(tramos.at(-1)?.etapa===e)tramos.at(-1).n++
  else tramos.push({etapa:e,n:1})
 }
 const objetivo=total<=12?3:Math.max(p.reglas.objetivoClipsPorEscena,Math.ceil(total/(limites.grupos-p.etapas.length)))
 const grupos=[]
 for(const t of tramos){
  const partes=Math.max(1,Math.round(t.n/objetivo))
  for(let k=0;k<partes;k++){
   const n=Math.floor(t.n/partes)+(k<t.n%partes?1:0)
   if(n<2&&grupos.length&&grupos.at(-1).etapa!==t.etapa.id&&total>12){grupos.at(-1).n+=n;continue}
   grupos.push({etapa:t.etapa.id,intensidad:t.etapa.intensidad,nombre:t.etapa.nombre,n})
  }
 }
 let restante=ficha.segundos,k=0,previo=null
 return grupos.slice(0,limites.grupos).map((e,i)=>{
  const id='e'+dos(i+1)
  const clips=Array.from({length:e.n},(_,j)=>{
   const d=ficha.plantilla==='biblica'?10:Math.max(1,Math.min(ficha.clipMax,restante))
   restante-=d
   const [min,max]=tomasPermitidas(ficha.plantilla,d)
   const mid=Math.ceil((min+max)/2)
   const n=[[min,min,mid],[mid,min,max],[max,mid,max]][e.intensidad-1][j%3]
   const tomas=Array.from({length:n},(_,t)=>{
    const toma={tamano:j===0&&t===0?(i===0?'xws':'ws'):tamanos[k%7],angulo:angulos[k%6],
     movimiento:movimientos[e.intensidad][(k+t)%3],accion:''}
    if(previo&&previo.tamano===toma.tamano&&previo.angulo===toma.angulo)toma.angulo=angulos[(k+1)%6]
    k++
    return previo=toma
   })
   return {id:'c'+dos(i+1)+'-'+dos(j+1),duracion:d,corte:j===0?'escena':'angulo',fuente:'',narracion:'',dialogo:[],
    tomas,personajes:[],objetos:[],inicio:'',fin:'',sonido:'',riesgos:''}
  })
  return {id,titulo:e.nombre,etapa:e.etapa,lugar:'',momento:'',clips}
 })
}

// ── Normalización (servidor) ──────────────────────────────
const idValido=(lista,id)=>lista.some(x=>x.id===id)
function elementos(lista,prefijo,max,campos){
 if(!Array.isArray(lista)||lista.length>max)throw Error(`Admite hasta ${max} elementos.`)
 const ids=new Set()
 return lista.map((x,i)=>{
  let id=typeof x?.id==='string'&&new RegExp(`^${prefijo}-\\d{2,3}$`).test(x.id)?x.id:''
  for(let n=i+1;!id||ids.has(id);n++)id=`${prefijo}-${dos(n)}`
  ids.add(id)
  const r={id}
  for(const [k,max,nombre] of campos)r[k]=limpiar(x?.[k],max,nombre)
  if(!r.nombre)throw Error(`Falta el nombre de ${codigo(id)}.`)
  return r
 })
}
export const bibliaVacia=()=>({estilo:'',paleta:'',narrador:'',exclusiones:'',lugares:[],objetos:[]})
export function normalizarBiblia(b){
 if(!b||typeof b!=='object')throw Error('Referencias visuales inválidas.')
 return {
  estilo:limpiar(b.estilo,900,'El estilo'),
  paleta:limpiar(b.paleta,400,'La paleta'),
  narrador:limpiar(b.narrador,300,'La voz del narrador'),
  exclusiones:limpiar(b.exclusiones,500,'Las exclusiones'),
  lugares:elementos(b.lugares??[],'env',limites.lugares,[['nombre',60,'El nombre'],['descripcion',900,'La descripción'],['ambiente',200,'El ambiente sonoro']]),
  objetos:elementos(b.objetos??[],'obj',limites.objetos,[['nombre',60,'El nombre'],['descripcion',500,'La descripción']])
 }
}
export function normalizarGrupos(grupos,biblia){
 if(!Array.isArray(grupos)||grupos.length>limites.grupos)throw Error(`Usa hasta ${limites.grupos} escenas.`)
 const ids=new Set()
 return grupos.map(g=>{
  if(typeof g?.id!=='string'||!/^e\d{2,3}$/.test(g.id)||ids.has(g.id))throw Error('Escena inválida.')
  ids.add(g.id)
  const lugar=limpiar(g.lugar,10,'El lugar')
  if(lugar&&!idValido(biblia.lugares,lugar))throw Error('El lugar no existe en las referencias.')
  const etapa=limpiar(g.etapa,20)
  return {id:g.id,titulo:limpiar(g.titulo,80,'El título')||'Escena',etapa,lugar,momento:limpiar(g.momento,200,'El momento')}
 })
}
// Campos de dirección de un clip. La narración vive en las frases del clip.
export function normalizarDireccion(c,personajes,biblia,ficha){
 if(!c||typeof c!=='object')throw Error('Clip inválido.')
 const d=Number(c.duracion)
 const permitidas=ficha&&plantillas[ficha.plantilla].reglas.duraciones
 const maximo=ficha?.clipMax??60
 if(!Number.isInteger(d)||d<1||d>maximo||(permitidas&&!permitidas.includes(d)))
  throw Error(permitidas?`Duración permitida: ${permitidas.join(', ')} s.`:`La duración debe estar entre 1 y ${maximo} s.`)
 if(!Array.isArray(c.tomas)||c.tomas.length>limites.tomas)throw Error(`Cada clip lleva hasta ${limites.tomas} tomas.`)
 const tomas=c.tomas.map(t=>{
  if(!Object.hasOwn(encuadres.tamanos,t?.tamano)||!Object.hasOwn(encuadres.angulos,t?.angulo)||!Object.hasOwn(encuadres.movimientos,t?.movimiento))
   throw Error('Encuadre inválido.')
  return {tamano:t.tamano,angulo:t.angulo,movimiento:t.movimiento,accion:limpiar(t.accion,500,'La acción')}
 })
 const ids=(v,lista)=>{
  if(!Array.isArray(v)||v.length>lista.length||new Set(v).size!==v.length||!v.every(id=>idValido(lista,id)))throw Error('Referencia inexistente.')
  return v
 }
 if(!Array.isArray(c.dialogo)||c.dialogo.length>limites.dialogos)throw Error(`Hasta ${limites.dialogos} líneas de diálogo por clip.`)
 const dialogo=c.dialogo.map(x=>{
  if(!idValido(personajes,x?.personaje))throw Error('El diálogo necesita un personaje del proyecto.')
  const toma=Number(x.toma??1)
  if(!Number.isInteger(toma)||toma<1||toma>Math.max(1,tomas.length))throw Error('El diálogo apunta a una toma inexistente.')
  const linea=limpiar(x.linea,240,'La línea')
  if(!linea)throw Error('Escribe la línea de diálogo.')
  return {personaje:x.personaje,toma,pantalla:x.pantalla!==false,linea,entrega:limpiar(x.entrega,120,'La entrega')}
 })
 if(!Object.hasOwn(cortes,c.corte))throw Error('Tipo de corte inválido.')
 return {duracion:d,corte:c.corte,fuente:limpiar(c.fuente,120,'La fuente'),dialogo,tomas,
  personas:ids(c.personas??[],personajes),objetos:ids(c.objetos??[],biblia.objetos),
  inicio:limpiar(c.inicio,400,'El estado inicial'),fin:limpiar(c.fin,400,'El estado final'),
  sonido:limpiar(c.sonido,300,'El sonido'),riesgos:limpiar(c.riesgos,300,'Los riesgos')}
}

// ── Vista de producción de un proyecto ────────────────────
// Agrupa los clips en tramos contiguos de la misma escena, respetando el orden de montaje.
export function desdeProyecto(p){
 const c=p.contexto
 const biblia={...bibliaVacia(),...c.biblia,personajes:c.personajes}
 const escenas=[]
 for(const [i,s] of p.escenas.entries()){
  const a=c.planos[s.id]
  const g=c.grupos?.find(g=>g.id===a.grupo)
  const clip={id:s.id,descripcion:s.descripcion,nombre:a.nombre,narracion:s.frases.join(' '),duracion:a.duracion??10,corte:a.corte??(i?'angulo':'escena'),
   fuente:a.fuente??'',dialogo:a.dialogo??[],tomas:a.tomas??[],personajes:a.personas??(a.personaje?[a.personaje]:[]),
   objetos:a.objetos??[],inicio:a.inicio??'',fin:a.fin??'',sonido:a.sonido??'',riesgos:a.riesgos??''}
  const actual=escenas.at(-1)
  if(g&&actual?.id===g.id)actual.clips.push(clip)
  else escenas.push(g?{...g,clips:[clip]}:{id:'',titulo:a.nombre,etapa:'',lugar:'',momento:'',clips:[clip]})
 }
 return {ficha:c.ficha??null,biblia,escenas}
}
// La vista preliminar y el proyecto confirmado comparten el reparto de la narración.
export function repartirGuion(ficha,cantidad){
 if(ficha?.modo!=='guion'||!ficha.historia?.trim())return []
 const texto=ficha.historia.trim().split(/\s+/)
 const n=Math.min(texto.length,cantidad)
 return Array.from({length:n},(_,i)=>separar(texto.slice(Math.floor(i*texto.length/n),Math.floor((i+1)*texto.length/n)).join(' ')))
}
// Convierte el esqueleto en clips de montaje del proyecto, conservando ajustes de audio y personajes.
export function aplicarEsqueleto(contexto,grupos,escenografia,fondos){
 const claves=Object.keys(fondos)
 const escenas=[],planos={}
 for(const [i,g] of grupos.entries())for(const clip of g.clips){
  const {id,narracion,personajes,...direccion}=clip
  escenas.push({id,frases:[],descripcion:`${g.titulo}. Clip ${codigo(id)}.`})
  planos[id]={...escenografia(claves[i%claves.length],i),nombre:`${g.titulo} · ${codigo(id)}`.slice(0,54),grupo:g.id,...direccion,personas:[]}
 }
 repartirGuion(contexto.ficha,escenas.length).forEach((frases,i)=>{escenas[i].frases=frases})
 for(const s of escenas){
  const linea=' '+normal(s.frases.join(' '))+' '
  const a=planos[s.id]
  a.personas=(contexto.personajes??[]).filter(p=>linea.includes(' '+normal(p.nombre)+' ')).map(p=>p.id)
  if(a.personas.length)a.personaje=a.personas[0]
 }
 return {escenas,contexto:{...contexto,planos,grupos:grupos.map(({clips,...g})=>g)}}
}

// ── Composición de prompts ────────────────────────────────
const punto=t=>t&&!/[.!?…]$/.test(t)?t+'.':t
const unir=(...p)=>p.filter(Boolean).map(punto).join(' ')
const ingles=(tipo,id)=>encuadres[tipo][id][1]
const encuadre=t=>`${ingles('tamanos',t.tamano)}, ${ingles('angulos',t.angulo)}, ${ingles('movimientos',t.movimiento)}`
const estiloId=prod=>prod.ficha?.estilo??'fotorrealista'
export const estiloDe=prod=>prod.biblia.estilo||prod.ficha?.estiloLibre||estilos[estiloId(prod)].texto
const biblicaDe=prod=>prod.ficha?.plantilla==='biblica'

export function lineaTiempo(prod){
 let t=0
 const lista=[]
 for(const e of prod.escenas)for(const c of e.clips){lista.push({escena:e,clip:c,inicio:t,numero:lista.length+1});t+=c.duracion}
 return lista
}
const vestir=p=>unir(p.descripcion,p.vestuario?`Wardrobe: ${p.vestuario}`:'')

export function componerClip(prod,escena,clip,numero){
 const b=prod.biblia,biblica=biblicaDe(prod)
 const lugar=b.lugares.find(l=>l.id===escena.lugar)
 const personajes=clip.personajes.map(id=>b.personajes.find(p=>p.id===id)).filter(Boolean)
 const objetos=clip.objetos.map(id=>b.objetos.find(o=>o.id===id)).filter(Boolean)
 const direccion=unir(prod.ficha?.presetEstilo?unir(prod.ficha.tono,prod.ficha.camara):'',clip.descripcion)
 const ambiente=unir(lugar?.ambiente,clip.sonido)
 const linea=x=>{
  const p=b.personajes.find(p=>p.id===x.personaje)
  if(!p)return ''
  return biblica?`${p.nombre}: “${x.linea}”${x.entrega?` (${x.entrega})`:''}`:
   `In shot ${x.toma}, ${p.nombre} speaks ${x.pantalla?'on-screen, face clearly visible,':'off-screen over a reaction shot,'} in ${p.voz||'a natural voice'}${x.entrega?', '+x.entrega:''}: “${x.linea}”`
 }
 if(biblica){
  const hojas=personajes.map(p=>`Use the attached reference image ‘Character Sheet ${b.personajes.indexOf(p)+1}’ of ${p.nombre}; the character must match it exactly in face, hair, body, clothing, and accessories. ${vestir(p)}`)
  return [`Video ${numero}`,'Visual: Cinematic Storytelling Style',
   `CONTINUITY: ${punto(clip.inicio)||'Opening state of the story.'}`,
   ...(hojas.length?[`CHARACTERS: ${hojas.join(' ')}`]:[]),
   `WORLD: ${unir(lugar?.descripcion,escena.momento,...objetos.map(o=>o.descripcion),b.paleta,estiloDe(prod),direccion)}`,
   ...(direccion?[`Aspect ratio ${prod.ficha.formato}. ${b.exclusiones}`]:[]),
   ...clip.tomas.flatMap((t,i)=>[...(i?['HARD CUT']:[]),`SHOT ${i+1}: ${unir(encuadre(t),t.accion)}`]),
   ...(clip.dialogo.length?[`DIALOGUE: ${clip.dialogo.map(linea).filter(Boolean).join(' ')}`]:[]),
   `SOUND: ${unir(ambiente,'No music, no narration, no voice-over.')}`,
   `Duration: ${clip.duracion} seconds`].join('\n')
 }
 // Reparte la duración del clip entre sus tomas.
 let t0=0
 const tomas=clip.tomas.map((t,i)=>{
  const t1=i===clip.tomas.length-1?clip.duracion:Math.round(clip.duracion*(i+1)/clip.tomas.length)
  const s=`Shot ${i+1} (${t0}–${t1}s): ${unir(encuadre(t),t.accion)}`
  t0=t1
  return s
 })
 const presentes=personajes.map(p=>p.nombre)
 const exclusiones=[
  'The video must not show subtitles, captions, on-screen text, logos, or watermarks.',
  presentes.length?`No people other than ${presentes.join(' and ')} appear.`:'No people appear.',
  'No character changes clothing, hairstyle, age, or voice.',
  'No music and no narration are heard; both are added in editing.',
  'There are no mismatched lip movements or unexplained voices.',
  b.exclusiones,clip.riesgos,estilos[estiloId(prod)].deriva]
 return [
  unir(estiloDe(prod),b.paleta,direccion,`Aspect ratio ${prod.ficha?.formato||'16:9'}`),
  lugar?`Setting: ${unir(lugar.descripcion,escena.momento)}`:'',
  ...personajes.map(p=>`${p.nombre}: ${vestir(p)}`),
  ...objetos.map(o=>`${o.nombre}: ${punto(o.descripcion)}`),
  clip.inicio?`Story state at start: ${punto(clip.inicio)}`:'',
  ...tomas,
  ...clip.dialogo.map(linea).filter(Boolean).map(punto),
  ambiente?`Sound: ${ambiente}`:'',
  `Consistency & Exclusions: ${personajes.length?'Every named character keeps the same face, hairstyle, proportions, wardrobe, and voice across all shots. ':''}The visual style, lighting direction, and time of day stay unchanged; objects keep their current state. ${unir(...exclusiones)}`
 ].filter(Boolean).join('\n')
}

export function componerHoja(prod,tipo,x){
 const b=prod.biblia,estilo=estiloDe(prod)
 if(tipo==='personajes'&&biblicaDe(prod)){
  const n=b.personajes.indexOf(x)+1
  return `CHARACTER SHEET ${n} — ${x.nombre}\nA professional character reference sheet in 16:9 widescreen format, pure white background, clean studio setting, no environment, no scenery, no floor texture. Exactly three views of the same character arranged left to right in one image: a full-body front view, a full-body back view, and a close-up of the face, head and shoulders, facing the camera with a neutral expression. Relaxed neutral standing pose, same scale and height in both full-body views, arms slightly away from the body so the clothing is readable. Even, soft, neutral studio lighting with no dramatic shadows and no color cast. 4K photorealistic, live-action quality, realistic skin, fabrics, and materials; not a drawing, illustration, or 3D render. ${unir(x.descripcion,x.vestuario)} No words of any kind in the image: no text, labels, titles, captions, names, numbers, arrows, logos, or watermarks.\nRename the Character Sheet ${n}.`
 }
 const cuadro='A single reference sheet image in a wide 16:9 format, arranged in a clean grid of panels separated by thin neutral gray gutters. All panels share the same style, scale, and lighting.'
 const deriva=estilos[estiloId(prod)].deriva
 const titulo=`${codigo(x.id)} — ${x.nombre}`
 if(tipo==='personajes')return `${titulo}\n${cuadro} Top row: four full-body views of the character in a neutral standing pose: front, three-quarter, profile, and back. Bottom left: six head-and-shoulders panels in a 3×2 grid showing neutral, happy, angry, sad, afraid, and surprised expressions. Bottom right: one larger full-body panel with the character's signature posture. ${unir(estilo,vestir(x))} Plain neutral seamless background in every panel, even lighting, no environment, no other characters. Consistency & Exclusions: Every panel shows the same single character with an identical face, hairstyle, body proportions, and outfit. Only the angle, expression, and pose change between panels. The sheet must not include scenery, other people, props, text, labels, captions, watermarks, extra fingers, or outfit variations. ${deriva}`
 if(tipo==='lugares')return `${titulo}\n${cuadro} One large panel across the full top half and two equal panels side by side across the bottom half. ${unir(estilo,x.descripcion)} Top panel: wide establishing view. Bottom left panel: reverse angle showing the opposite side of the same space. Bottom right panel: close view of the key detail area where the main action happens. Consistency & Exclusions: Every panel shows the same space, completely empty and unoccupied, with identical architecture, materials, and lighting. It contains no people, figures, silhouettes, faces, hands, or reflections or shadows of people. No text, labels, captions, or watermarks appear. ${deriva}`
 return `${titulo}\n${cuadro} Top row: front view, three-quarter view, and side view. Bottom wide panel: extreme close-up of its most distinctive detail. ${unir(estilo,x.descripcion)} Isolated object on a neutral seamless background in every panel, resting on its own, no environment. Consistency & Exclusions: Every panel shows the same single object with identical shape, color, material, and wear. Only the viewing angle changes. The sheet must not include hands, fingers, arms, people, background scenery, text, labels, or watermarks. ${deriva}`
}

// ── Validación ────────────────────────────────────────────
const prohibidos=/\[[^\]]*\]|\{\{|\bTODO\b|see above|same as (before|above)|como se describi[oó]|igual que antes|ver arriba/i
const divinos=/^(dios( padre)?|god( the father)?|yahve|jehova|el padre)$/

export function validar(prod){
 const f=prod.ficha,b=prod.biblia,biblica=biblicaDe(prod)
 const items=[]
 const add=(nivel,lugar,mensaje)=>items.push({nivel,lugar,mensaje})
 for(const tipo of ['personajes','lugares','objetos'])for(const x of b[tipo]){
  if([x.nombre,x.descripcion,x.vestuario,x.voz,x.ambiente].some(v=>prohibidos.test(v||'')))add('error',x.id,'Usa descripciones completas, sin marcadores ni referencias cruzadas.')
  if(!x.descripcion)add('pendiente',x.id,'Falta la descripción fija.')
  if(tipo==='personajes'&&biblica&&divinos.test(normal(x.nombre)))add('error',x.id,'Dios Padre nunca se representa con rostro ni cuerpo. Usa luz, viento, fuego o silencio.')
 }
 if(prohibidos.test(b.estilo||''))add('error','estilo','El estilo no puede contener marcadores.')
 const lista=lineaTiempo(prod)
 const total=lista.reduce((n,x)=>n+x.clip.duracion,0)
 if(f){
  if(lista.length!==f.clips)add('aviso','producción',`Hay ${lista.length} clips; el plan calculó ${f.clips}.`)
  if(biblica?total>f.segundos:total!==f.segundos)add('aviso','producción',`La suma de clips es ${reloj(total)}; el plan pide ${reloj(f.segundos)}.`)
 }
 const voz=f?f.voz:'narrador'
 const vistas=new Map()
 let previa=null,dialogos=0
 for(const [i,{escena:e,clip:c}] of lista.entries()){
  const anterior=lista[i-1]?.clip
  const narr=palabras(c.narracion),dial=c.dialogo.reduce((n,x)=>n+palabras(x.linea),0)
  const pid=f?.plantilla??'general'
  const [tmin,tmax]=tomasPermitidas(pid,c.duracion)
  if(f&&c.duracion>f.clipMax)add('error',c.id,`Supera la duración máxima del modelo (${f.clipMax} s).`)
  if(c.tomas.length&&(c.tomas.length<tmin||c.tomas.length>tmax))add('aviso',c.id,`Para ${c.duracion} s se recomiendan ${tmin}–${tmax} tomas.`)
  if(!c.tomas.length)add('pendiente',c.id,'El clip no tiene tomas.')
  else if(c.tomas.every(t=>!t.accion))add('pendiente',c.id,'Faltan las acciones de las tomas.')
  if(!['ninguna','dialogos'].includes(voz)&&!narr)add('pendiente',c.id,'Falta la narración.')
  if(biblica){
   const r=plantillas.biblica.reglas
   if(narr>r.palabrasMax)add('error',c.id,`La narración tiene ${narr} palabras; el máximo es ${r.palabrasMax}.`)
   else if(narr&&narr<r.palabrasMin)add('aviso',c.id,`Narración breve (${narr} palabras); se prefieren 16–21.`)
   if(narr+dial){
    const necesaria=r.duraciones.find(d=>d>=(narr+dial)/2.5)??10
    if(c.duracion<necesaria)add('error',c.id,`La voz necesita al menos ${necesaria} s.`)
    else if(c.duracion>necesaria+2)add('aviso',c.id,`La voz cabe en ${necesaria} s; ${c.duracion} s la alarga.`)
   }
   if(!c.fuente)add('pendiente',c.id,'Falta la base del texto fuente (libro, capítulo y versículos).')
  }else if(voz!=='ninguna'&&narr+dial>c.duracion*2)add('error',c.id,`Hay ${narr+dial} palabras habladas; en ${c.duracion} s caben ${c.duracion*2}.`)
  if(e.id&&c===e.clips[0]&&!e.lugar&&f)add('pendiente',e.id,'La escena no tiene lugar asignado.')
  for(const x of c.dialogo){
   dialogos++
   if(biblica&&palabras(x.linea)>plantillas.biblica.reglas.dialogoMax)add('error',c.id,'Cada diálogo admite hasta 12 palabras.')
  }
  for(const t of c.tomas){
   if(previa&&previa.tamano===t.tamano&&previa.angulo===t.angulo)add('error',c.id,'Repite tamaño y ángulo de la toma anterior.')
   previa=t
  }
  if(c.tomas.length>1&&c.duracion/c.tomas.length<2)add('aviso',c.id,'Hay tomas de menos de 2 s.')
  if(anterior&&anterior.fin&&c.inicio&&!['escena','salto'].includes(c.corte)&&normal(anterior.fin)!==normal(c.inicio))
   add('aviso',c.id,'El estado inicial no coincide con el final del clip anterior.')
  const clave=normal(c.narracion)
  if(clave){
   if(vistas.has(clave))add('error',c.id,`Repite la narración de ${codigo(vistas.get(clave))}.`)
   else vistas.set(clave,c.id)
  }
  if(prohibidos.test([c.narracion,c.inicio,c.fin,...c.tomas.map(t=>t.accion)].join(' ')))add('error',c.id,'Quita marcadores o referencias cruzadas.')
 }
 if(biblica&&dialogos>Math.ceil(f.minutos/10*plantillas.biblica.reglas.dialogosPor10Min))
  add('aviso','producción','Hay más diálogos de los recomendados: el relato debe sostenerse en la narración.')
 const cuenta=n=>items.filter(x=>x.nivel===n).length
 return {items,errores:cuenta('error'),avisos:cuenta('aviso'),pendientes:cuenta('pendiente'),clips:lista.length,duracion:total}
}

// ── Entregables en texto ──────────────────────────────────
export function textoPrompts(prod){
 return lineaTiempo(prod).map(({escena,clip,inicio,numero})=>biblicaDe(prod)?componerClip(prod,escena,clip,numero):
  `CLIP ${codigo(clip.id)} · ${reloj(inicio)}–${reloj(inicio+clip.duracion)} · ${cortes[clip.corte]}\n${componerClip(prod,escena,clip,numero)}`).join('\n\n')+'\n'
}
export function narracionContinua(prod){
 const lista=lineaTiempo(prod),texto=lista.map(x=>x.clip.narracion).filter(Boolean).join(' ')
 const segundos=Math.ceil(palabras(texto)/2.5),video=lista.reduce((n,x)=>n+x.clip.duracion,0)
 return {texto,segundos,video}
}
export function textoNarracion(prod){
 return lineaTiempo(prod).filter(x=>x.clip.narracion).map(({clip,numero})=>`NARRACIÓN ${dos(numero)} (${codigo(clip.id)}): ${clip.narracion}`).join('\n')+'\n'
}
export function textoHojas(prod){
 const tipos=biblicaDe(prod)?['personajes']:['personajes','lugares','objetos']
 return tipos.flatMap(t=>prod.biblia[t].map(x=>componerHoja(prod,t,x))).join('\n\n')+'\n'
}
