import {fps,duracion,fin} from './montaje.js'

// Intérprete local de instrucciones de montaje (ADR 021). No usa IA: reconoce pedidos de edición
// en español por palabras clave y tiempos, y los convierte en pasos por posición (aplicarPasos).
// Los análisis y las variantes se preparan aparte, tras revisar la selección.
// Resultado: {estado, pasos, hechos, notas, pendientes, pregunta}
//  estado 'aplicar'   → todo se puede aplicar.
//  estado 'confirmar' → hay pasos y también pendientes: aplicar solo con permiso para cambios parciales.
//  estado 'pregunta'  → falta un dato. No se aplica nada.
//  estado 'nada'      → no hay nada aplicable.
const pad=n=>String(n).padStart(2,'0')
const reloj=n=>pad(Math.floor(n/fps/60))+':'+pad(Math.floor(n/fps)%60)+(n%fps?':'+pad(n%fps):'')
const plano=t=>t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'')
const numero=v=>({un:1,uno:1,una:1,dos:2,tres:3,cuatro:4,cinco:5,medio:.5}[v]??Number(String(v).replace(',','.')))
export const ejemplos=['Suaviza el corte del segundo 14 y conserva la voz.','Baja la música al 30 % entre 00:10 y 00:20.',
 'Corta en el segundo 5.','Quita la imagen de 10 a 12 segundos.','Añade el subtítulo «Hola mar» de 2 a 4.',
 'Fundido a negro al final.','Recupera la imagen de la versión 3 en este tramo.']

const generativo=/\b(llueva|lluvia|llover|nieve|nevar|niebla|tormenta|de noche|anochezca|atardecer|amanecer|cielo|clima|genera|generar|regenera|imagen nueva|otra imagen|cambia (el|la|los|las) (color|ropa|fondo|cara|rostro|cielo|paisaje|escena|personaje)|reemplaza|sustituye|(anade|agrega|pon) (un|una) (personaje|persona|objeto|animal)|(quita|borra|elimina) a |voz nueva|otra voz|clona|traduce|dobla|doblaje|anima|ilustra|dibuja)\b/
const analisis=/\b(mientras hablan?|cuando hablan?|pausas?|silencios?|ruidos?|detecta|encuentra|busca|reconoce|transcribe|identifica)\b/
const conservar=/^(y )?(conserva|conservar|manten|mantener|deja|dejar|respeta|respetar|no (toques|cambies|muevas))\b/

function tiempos(n){
 const r=[]
 const re=/(\d{1,2}):(\d{2})(?::(\d{2}))?|(?:segundos?|seg)\s+(\d+(?:[.,]\d+)?)|(\d+(?:[.,]\d+)?)\s*(?:segundos?|seg|s)\b|minutos?\s+(\d+(?:[.,]\d+)?)|(\d+(?:[.,]\d+)?)\s*minutos?|\b(?:de|desde|entre|al|a|y|hasta|del|el)\s+(\d+(?:[.,]\d+)?)\b(?!\s*%|:)/g
 let m,unidad=fps
 while((m=re.exec(n))){
  let c
  if(m[1])c=(+m[1]*60+ +m[2])*fps+ +(m[3]??0)
  else if(m[4]??m[5]){c=Math.round(numero(m[4]??m[5])*fps);unidad=fps}
  else if(m[6]??m[7]){c=Math.round(numero(m[6]??m[7])*60*fps);unidad=60*fps}
  else if(r.length||/\b(de|desde|entre)\s+\d/.test(n))c=Math.round(numero(m[8])*unidad)
  else continue
  r.push(c)
 }
 // «de 10 a 20 segundos»: la unidad aparece solo al final.
 const rango=n.match(/\b(?:de|desde|entre)\s+(\d+(?:[.,]\d+)?)\s+(?:a|al|y|hasta)\s+(\d+(?:[.,]\d+)?)\s*(segundos?|seg|s|minutos?)\b/)
 if(rango){
  const u=rango[3].startsWith('m')?60*fps:fps
  return [Math.round(numero(rango[1])*u),Math.round(numero(rango[2])*u)]
 }
 return r
}
function duracionPedida(n){
 const m=n.match(/\b(?:de|durante|que dure)\s+(\d+(?:[.,]\d+)?|un|una|dos|tres|medio)\s+(segundos?|segundo|s)\b/)
 if(m)return {cuadros:Math.max(1,Math.round(numero(m[1])*fps)),texto:m[0]}
 if(/\b(rapid[oa]|breve|corta)\b/.test(n))return {cuadros:15}
 if(/\b(lent[oa]|larga)\b/.test(n))return {cuadros:2*fps}
 return null
}
function pistasNombradas(n,m){
 const audio=m.pistas.filter(p=>p.tipo==='audio')
 const r=[]
 if(/\bmusica\b/.test(n))r.push(...audio.filter(p=>p.id==='musica'||plano(p.nombre).includes('musica')))
 if(/\b(voz|narracion|narrador|narradora|locucion)\b/.test(n))r.push(...audio.filter(p=>p.id==='voz'||plano(p.nombre).includes('voz')))
 if(/\b(audio|sonido) (original|del video)\b/.test(n))r.push(...audio.filter(p=>p.id==='original'))
 const imagen=/\b(imagen|video|plano|planos|toma)\b/.test(n.replace(/\b(audio|sonido) del video\b/g,'')),subtitulos=/\bsubtitulos?\b/.test(n)
 const sonido=/\b(audio|sonido)\b/.test(n)&&!r.length
 return {audio:[...new Set(sonido?audio:r)],imagen,subtitulos}
}
function volumenPedido(n){
 const p=n.match(/(\d{1,3})\s*%/)
 if(p)return Math.min(2,+p[1]/100)
 if(/\b(silencia|silenciar|mutea|sin sonido|quita el sonido|apaga)\b/.test(n))return 0
 if(/\ba la mitad\b/.test(n))return .5
 const sube=/\b(sube|subir|aumenta|mas fuerte|mas alto)\b/.test(n)
 if(/\bun poco\b/.test(n))return sube?1.3:.7
 return sube?1.5:.5
}
// El contenido de un subtítulo es texto literal, incluso si contiene órdenes o tiempos.
const literal=/«[^»]*»|“[^”]*”|"[^"]*"|'[^']*'/g
function clausulasDe(texto){
 const mascara=texto.replace(literal,t=>'_'.repeat(t.length))
 if(/[«»"“”']/.test(mascara))return null
 const separador=/[;\n]+|(?<!\d)[.,]\s*(?:y\s+)?|[.,](?!\d)\s*(?:y\s+)?|\s+y\s+(?=(?:suaviza|baja|sube|silencia|corta|divide|quita|elimina|borra|añade|anade|agrega|pon|haz|hace|mueve|lleva|recupera|restaura|vuelve|funde|conserva|mantén|manten|deja|cambia|genera|ajusta)\b)/gi
 const partes=[]
 let inicio=0
 for(const m of mascara.matchAll(separador)){
  partes.push(texto.slice(inicio,m.index).trim())
  inicio=m.index+m[0].length
 }
 partes.push(texto.slice(inicio).trim())
 return partes.filter(Boolean)
}
function cortes(m){
 const r=[]
 for(const p of m.pistas.filter(p=>p.tipo==='video'))
  for(const c of p.clips)if(p.clips.some(x=>x.posicion===fin(c)))r.push(fin(c))
 return [...new Set(r)].sort((a,b)=>a-b)
}

export function interpretar(texto,{montaje:m,seleccion=null}={}){
 const r={estado:'nada',pasos:[],hechos:[],notas:[],pendientes:[],pregunta:null}
 if(typeof texto!=='string'||!texto.trim())return {...r,pregunta:'Escribe qué quieres cambiar.',estado:'pregunta'}
 if(texto.length>500)throw Error('La instrucción admite hasta 500 caracteres.')
 if(!m)return {...r,estado:'pregunta',pregunta:'Primero arma el montaje: importa archivos o usa la última exportación.'}
 const total=duracion(m)
 const clausulas=clausulasDe(texto)
 if(!clausulas)return {...r,estado:'pregunta',pregunta:'Revisa las comillas del texto antes de aplicar la instrucción.'}
 const preguntar=t=>{r.pregunta??=t}
 for(const original of clausulas){
  const textos=original.match(literal)??[]
  const n=plano(original.replace(literal,' '))
  const subtitulo=/\b(subtitulo|subtitulos|rotulo|letrero|texto)\b/.test(n)&&/\b(anade|agrega|pon|escribe|inserta|crea)\b/.test(n)
  if(textos.length&&(!subtitulo||textos.length>1)){preguntar('Escribe una instrucción por subtítulo con el texto entre comillas.');continue}
  const marcas=tiempos(n.replace(duracionPedida(n)?.texto??'\u0000',''))
  const explicito=marcas.length>=2?{inicio:Math.min(marcas[0],marcas[1]),fin:Math.max(marcas[0],marcas[1])}:null
  const tramo=explicito??(/\b(este tramo|la seleccion|lo seleccionado|aqui|esto)\b/.test(n)||!marcas.length?seleccion:null)
  if(conservar.test(n)){r.notas.push(`«${original}»: no se cambia.`);continue}
  if(/\b(no|nunca|excepto)\b/.test(n)){preguntar('Indica solo los cambios que quieres aplicar, sin negaciones ni excepciones.');continue}
  if(subtitulo){
   const t=textos[0]?.slice(1,-1).trim()
   if(!t){preguntar('¿Qué texto lleva el subtítulo? Escríbelo entre comillas: «Hola».');continue}
   if(t.length>300){preguntar('Acorta el subtítulo a 300 caracteres o menos.');continue}
   if(!tramo){preguntar('¿En qué tramo va el subtítulo? Selecciónalo o indica, por ejemplo, «de 2 a 4 segundos».');continue}
   r.pasos.push({accion:'subtitulo',inicio:tramo.inicio,fin:tramo.fin,texto:t})
   r.hechos.push('Subtítulo «'+t+'» de '+reloj(tramo.inicio)+' a '+reloj(tramo.fin)+'.')
   continue
  }
  if(analisis.test(n)||/\b(separa|separar|transcripcion)\b/.test(n)){
   r.pendientes.push('«'+original+'» requiere analizar el material. Revisa la selección y elige una tarea de análisis local. No se cambia el montaje.')
   if(explicito&&explicito.fin<=total&&explicito.fin>explicito.inicio)r.intervalo=explicito
   continue
  }
  if(generativo.test(n)||/\b(blanco y negro|monocromo)\b/.test(n)){
   r.pendientes.push(`«${original}» requiere generar o cambiar contenido. Puedes probar efectos simulados. La generación externa está desactivada.`)
   if(explicito&&explicito.fin<=total&&explicito.fin>explicito.inicio)r.intervalo=explicito
   continue
  }
  // Transición entre planos.
  if(/\b(suaviza|suavizar|disolucion|disuelve|disolver|encadena|transicion|cambio suave|mezcla los planos)\b/.test(n)&&!/\bnegro\b/.test(n)){
   const dur=duracionPedida(n)?.cuadros??fps
   const todos=cortes(m)
   let elegidos
   if(marcas.length===1){
    const cerca=todos.filter(c=>Math.abs(c-marcas[0])<=fps)
    if(!cerca.length){preguntar(`No hay un corte cerca de ${reloj(marcas[0])}.${todos.length?' Los cortes están en '+todos.map(reloj).join(', ')+'.':' El montaje no tiene cortes.'}`);continue}
    elegidos=[cerca.sort((a,b)=>Math.abs(a-marcas[0])-Math.abs(b-marcas[0]))[0]]
   }else{
    const zona=tramo??{inicio:0,fin:total}
    elegidos=todos.filter(c=>c>zona.inicio&&c<zona.fin)
    if(!elegidos.length){preguntar(`No encuentro cortes entre ${reloj(zona.inicio)} y ${reloj(zona.fin)}. ¿En qué segundo está el corte?`);continue}
    if(elegidos.length>1&&!/\b(todos|cada|los cortes|todas)\b/.test(n)){
     preguntar(`Hay ${elegidos.length} cortes: ${elegidos.map(reloj).join(', ')}. ¿Cuál suavizo? También puedes pedir «todos los cortes».`);continue
    }
   }
   for(const c of elegidos){
    r.pasos.push({accion:'disolver',corte:c,duracion:dur})
    r.hechos.push(`Disolución de ${(dur/fps).toString().replace('.',',')} s en el corte de ${reloj(c)}.`)
   }
   continue
  }
  if(/\b(fundido|funde|fundir|oscurece|fade)\b/.test(n)||/\ba negro\b/.test(n)){
   const dur=duracionPedida(n)?.cuadros??fps
   const inicio=/\b(inicio|principio|comienzo|empieza|entrada)\b/.test(n)
   const zona=tramo??{inicio:0,fin:total}
   // El fundido va donde empieza o termina la imagen dentro del tramo, no donde termina la música.
   const bordes=m.pistas.filter(p=>p.tipo==='video').flatMap(p=>p.clips.flatMap(c=>[c.posicion,fin(c)]))
   const cuadro=marcas.length===1?marcas[0]:inicio?Math.min(...bordes.filter(x=>x>=zona.inicio),zona.fin):Math.max(...bordes.filter(x=>x<=zona.fin),zona.inicio)
   r.pasos.push({accion:'negro',al:inicio?'inicio':'final',cuadro,duracion:dur})
   r.hechos.push(`Fundido a negro ${inicio?'al entrar':'al salir'} en ${reloj(cuadro)}.`)
   continue
  }
  if(/\b(corta|cortar|divide|dividir|parte|partir)\b/.test(n)&&!/\b(recorta)\b/.test(n)){
   const puntos=marcas.length?marcas:tramo?[tramo.inicio,tramo.fin]:[]
   if(!puntos.length){preguntar('¿En qué segundo corto? Por ejemplo: «corta en el segundo 14».');continue}
   for(const c of puntos.filter(c=>c>0&&c<total)){
    r.pasos.push({accion:'dividir',cuadro:c})
    r.hechos.push(`Corte en ${reloj(c)}.`)
   }
   continue
  }
  if(/\b(baja|bajar|sube|subir|silencia|silenciar|mutea|volumen|mas fuerte|mas bajo|sin sonido|quita el sonido)\b/.test(n)){
   const {audio}=pistasNombradas(n,m)
   const conSonido=m.pistas.filter(p=>p.tipo==='audio'&&p.clips.length)
   const destino=audio.length?audio.filter(p=>p.clips.length):conSonido.length===1?conSonido:[]
   if(!destino.length){preguntar(`¿De qué pista cambio el volumen? Hay: ${conSonido.map(p=>p.nombre).join(', ')||'ninguna con sonido'}.`);continue}
   const zona=tramo??{inicio:0,fin:total}
   const valor=volumenPedido(n)
   for(const p of destino){
    r.pasos.push({accion:'volumen',pista:p.id,inicio:zona.inicio,fin:zona.fin,valor})
    r.hechos.push(`${p.nombre} al ${Math.round(valor*100)} % de ${reloj(zona.inicio)} a ${reloj(zona.fin)}.`)
   }
   continue
  }
  if(/\b(mueve|mover|lleva|desplaza)\b/.test(n)){
   const destino=marcas.at(-1)
   const origen=marcas.length>=2?marcas[0]:seleccion?.inicio
   if(destino===undefined||origen===undefined){preguntar('¿Qué clip muevo y a qué segundo? Por ejemplo: «mueve el clip del segundo 20 al 30».');continue}
   r.pasos.push({accion:'mover',desde:origen,hasta:destino})
   r.hechos.push(`El clip de ${reloj(origen)} empieza en ${reloj(destino)}.`)
   continue
  }
  if(/\b(recupera|restaura|vuelve a|como estaba)\b/.test(n)){
   const v=n.match(/\bversion\s+(\d+)\b/)
   if(!v){preguntar('¿De qué versión lo recupero? Por ejemplo: «recupera la imagen de la versión 3».');continue}
   const {audio,imagen,subtitulos}=pistasNombradas(n,m)
   const pistas=[...(imagen?m.pistas.filter(p=>p.tipo==='video'):[]),...audio,...(subtitulos?m.pistas.filter(p=>p.tipo==='subtitulos'):[])].map(p=>p.id)
   const completo=/\b(todo|completo|entero)\b/.test(n)||(!tramo&&!pistas.length)
   if(completo){
    r.pasos.push({accion:'restaurar',revision:+v[1]})
    r.hechos.push(`Montaje completo de la versión ${v[1]}.`)
   }else{
    const zona=tramo??{inicio:0,fin:total}
    r.pasos.push({accion:'restaurar',revision:+v[1],inicio:zona.inicio,fin:zona.fin,...(pistas.length?{pistas}:{})})
    r.hechos.push(`${pistas.length?'Pistas '+pistas.map(id=>m.pistas.find(p=>p.id===id).nombre).join(', '):'Todas las pistas'} de la versión ${v[1]}, de ${reloj(zona.inicio)} a ${reloj(zona.fin)}.`)
   }
   continue
  }
  if(/\b(quita|quitar|elimina|eliminar|borra|borrar|saca|sacar)\b/.test(n)){
   if(!tramo){preguntar('¿Qué tramo quito? Selecciónalo o indica, por ejemplo, «de 10 a 12 segundos».');continue}
   // Vaciar sin pistas afecta a todo el montaje. Exigir un destino claro.
   const objeto=n.replace(/^(?:quita|quitar|elimina|eliminar|borra|borrar|saca|sacar)\s*/,'')
    .replace(/\s*\b(?:de|desde|entre|del)\s+(?=(?:el )?(?:segundo|minuto|\d)).*$/,'').trim()
   const general=/^(?:todo|todo el tramo|todas las pistas|esto|la seleccion|lo seleccionado|este tramo|el tramo)$/.test(objeto)
   const pista=/^(?:(?:el|la|los|las)\s+)?(?:imagen|video|plano|planos|toma|voz|narracion|locucion|musica|audio(?: original| del video)?|sonido(?: original| del video)?|subtitulos?)$/
   if(!general&&!objeto.split(/\s+y\s+/).every(x=>pista.test(x))){
    preguntar('¿Qué quieres quitar? Indica una pista, por ejemplo «quita la imagen», o «quita todo» para todas las pistas.')
    continue
   }
   const {audio,imagen,subtitulos}=pistasNombradas(n,m)
   const pistas=[...(imagen?m.pistas.filter(p=>p.tipo==='video'):[]),...audio,...(subtitulos?m.pistas.filter(p=>p.tipo==='subtitulos'):[])].map(p=>p.id)
   if(!general&&!pistas.length){preguntar('No encuentro esa pista en el montaje. ¿Cuál quieres quitar?');continue}
   r.pasos.push({accion:'vaciar',inicio:tramo.inicio,fin:tramo.fin,...(pistas.length?{pistas}:{})})
   r.hechos.push(`${pistas.length?'Se quitan '+pistas.map(id=>m.pistas.find(p=>p.id===id).nombre).join(', '):'Se quita todo'} de ${reloj(tramo.inicio)} a ${reloj(tramo.fin)}. Lo posterior no se desplaza.`)
   continue
  }
  r.pendientes.push(`No entendí «${original}». Prueba, por ejemplo: ${ejemplos[0]}`)
 }
 r.estado=r.pregunta?'pregunta':r.pasos.length?(r.pendientes.length?'confirmar':'aplicar'):'nada'
 if(r.pregunta)r.pasos=[]
 return r
}
