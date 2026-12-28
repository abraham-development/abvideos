import {formatosGuia,estilosPorFormato,presetsEstilo,vocesGuia} from './plantillas.js'
import {esqueleto,repartirGuion,reloj,palabras} from './produccion.js'

function nodo(padre,tipo,texto,clase){
 const n=document.createElement(tipo)
 if(texto)n.textContent=texto
 if(clase)n.className=clase
 padre.append(n)
 return n
}
// Calcula las escenas de una ficha y reparte el guion entre sus clips.
export function construir(ficha){
 const validos=estilosPorFormato[ficha.formato]
 const clave=validos.includes(ficha.estilo)?ficha.estilo:validos[0]
 const datos={...ficha,estilo:clave,plantilla:presetsEstilo[clave].plantillaBase,modo:'guion',segundos:ficha.minutos*60,clips:ficha.minutos*6,clipMax:10}
 const escenas=esqueleto(datos),partes=repartirGuion(datos,datos.clips)
 let indice=0
 for(const escena of escenas)for(const clip of escena.clips){
  const parte=partes[indice++]?.join(' ')||''
  if(ficha.voz==='ninguna')clip.fuente=parte
  else clip.narracion=parte
 }
 return {datos,escenas}
}
export function descargar({datos,escenas}){
 const a=document.createElement('a')
 a.download='plan-abvideos.json'
 a.href=URL.createObjectURL(new Blob([JSON.stringify({ficha:datos,escenas},null,2)],{type:'application/json'}))
 a.click()
 setTimeout(()=>URL.revokeObjectURL(a.href),30000)
}
export function verEscenas(contenido,ficha,escenas){
 nodo(contenido,'h2',escenas.length+' escenas · '+ficha.clips+' clips')
 nodo(contenido,'p',[ficha.formato,presetsEstilo[ficha.estilo].nombre,ficha.minutos+' min',vocesGuia[ficha.voz]].join(' · '))
 for(const [k,n] of [['publico','Público'],['objetivo','Objetivo'],['personajes','Personajes']]){
  if(!ficha[k]?.trim())continue
  nodo(contenido,'strong',n)
  nodo(contenido,'article',ficha[k])
 }
 let tiempo=0
 for(const [i,escena] of escenas.entries()){
  const bloque=nodo(contenido,'details')
  bloque.open=i===0
  nodo(bloque,'summary',reloj(tiempo)+' · '+escena.titulo+' · '+escena.clips.length+' clips')
  for(const clip of escena.clips){
   const fila=nodo(bloque,'article')
   nodo(fila,'span',reloj(tiempo)+' – '+reloj(tiempo+clip.duracion))
   fila.append(clip.narracion||clip.fuente||'Pausa visual')
   tiempo+=clip.duracion
  }
 }
}
// Con terminar, la guía edita la ficha del proyecto abierto y al final vuelve al espacio de trabajo.
export function iniciar(raiz,guardar,inicial,salir,{terminar,cambio}={}){
 const ficha=terminar?inicial:{...inicial},total=terminar?8:9
 let paso=0
 let pendiente=false
 const pasos=[
  ['formato','¿Dónde se verá tu video?','Elige el encuadre para adaptar los estilos.',()=>formatosGuia.map((f,i)=>[f,f,['Horizontal · YouTube','Vertical · Reels y Shorts','Panorámico · Cine','Cuadrado · Redes'][i]])],
  ['estilo','¿Qué estilo tienes en mente?','Estas opciones se adaptan al formato elegido.',()=>estilosPorFormato[ficha.formato].map(k=>[k,presetsEstilo[k].nombre,presetsEstilo[k].descripcion])],
  ['minutos','¿Cuánto durará el video?','Indica entre 1 y 60 minutos. Dividiremos cada minuto en seis clips de diez segundos.'],
  ['publico','¿Quién va a verlo?','Describe a la persona a la que quieres llegar.'],
  ['objetivo','¿Qué quieres conseguir?','¿Qué debería entender, sentir o hacer el público al terminar?'],
  ['voz','¿Quién llevará la narración?','Elige cómo se contará el guion.',()=>Object.entries(vocesGuia)],
  ['historia','Pega tu guion','El texto se procesa en esta pestaña. Puedes editarlo antes de crear las escenas.'],
  ['personajes','¿Quién aparece en pantalla?','Describe a tus personajes o escribe «Sin personajes».']
 ]
 function boton(padre,texto,fn,clase){
  const b=nodo(padre,'button',texto,clase)
  b.type='button'
  b.onclick=fn
  return b
 }
 function mostrar(i){
  if(i===8&&terminar)return terminar()
  paso=i
  raiz.replaceChildren()
  const [campo,titulo,ayuda,opciones]=pasos[i]||['resumen','Revisa tu plan de escenas','Descarga el plan antes de cerrar. No hay guardado en la nube ni generación de video en esta prueba.']
  nodo(raiz,'small','Paso '+(i+1)+' de '+total)
  const barra=nodo(raiz,'progress')
  barra.max=total
  barra.value=i+1
  barra.setAttribute('aria-label','Progreso')
  const h=nodo(raiz,'h1',titulo)
  h.tabIndex=-1
  h.focus()
  nodo(raiz,'p',i===8&&guardar?'Guarda una versión privada en tu cuenta o descarga el plan en este dispositivo.':ayuda)
  const contenido=nodo(raiz,'div'),pie=nodo(raiz,'footer')
  if(salir)boton(pie,'Volver al inicio',salir)
  if(i)boton(pie,'Atrás',()=>mostrar(i-1))
  if(!i&&!inicial){
   // La guía es opcional: quien ya sabe su guion puede ir directo a escribirlo.
   boton(pie,'Empezar directo en el guion',()=>{
    ficha.formato??='9:16'
    ficha.estilo??=estilosPorFormato[ficha.formato][0]
    ficha.minutos??=(ficha.formato==='9:16'?1:5)
    ficha.publico??='Público general'
    ficha.objetivo??='Contar la historia con claridad'
    ficha.voz??='narrador'
    pendiente=true
    mostrar(6)
   })
  }
  if(opciones){
   contenido.className='opciones'
   for(const [k,n,d] of opciones()){
    const b=boton(contenido,n,()=>{ficha[campo]=k;pendiente=true;cambio?.();mostrar(i+1)})
    if(d)nodo(b,'span',d)
   }
  }else if(i<8){
   const minutos=campo==='minutos'
   const t=nodo(contenido,minutos?'input':'textarea')
   t.setAttribute('aria-label',titulo)
   t.required=true
   if(minutos)Object.assign(t,{type:'number',min:1,max:60,step:1})
   else t.maxLength=campo==='historia'?60000:1000
   t.value=ficha[campo]??(minutos?(ficha.formato==='9:16'?1:5):'')
   const nota=nodo(contenido,'span')
   t.oninput=e=>{
    t.setCustomValidity('')
    // Conserva lo escrito aunque se vuelva al paso anterior.
    if(e){pendiente=true;cambio?.();if(!minutos)ficha[campo]=t.value}
    if(campo==='historia')nota.textContent=palabras(t.value)+' palabras · Referencia para '+ficha.minutos+' min de voz continua: '+ficha.minutos*150+' palabras.'
   }
   t.oninput()
   boton(pie,i===7?'Crear plan':'Continuar',()=>{
    if(!t.value.trim())t.setCustomValidity('Completa este campo para continuar.')
    if(!t.reportValidity())return
    ficha[campo]=minutos?t.valueAsNumber:t.value.trim()
    mostrar(i+1)
   },'accion')
  }else{
   const {datos,escenas}=construir(ficha)
   verEscenas(contenido,datos,escenas)
   if(guardar){
    const titulo=nodo(contenido,'input')
    titulo.setAttribute('aria-label','Nombre del proyecto')
    titulo.maxLength=120
    titulo.value=(ficha.titulo||ficha.objetivo).slice(0,120)
    const aviso=nodo(contenido,'span')
    aviso.setAttribute('role','status')
    const enviar=boton(pie,'Guardar versión',async()=>{
     if(!titulo.value.trim()){titulo.focus();return}
     enviar.disabled=true
     aviso.textContent='Guardando…'
     try{
      const nombre=titulo.value.trim()
      await guardar(nombre,{ficha:{...datos,titulo:nombre},escenas})
      pendiente=false
      aviso.textContent='Versión guardada en Mis proyectos.'
     }catch{
      aviso.textContent='No se confirmó el guardado. Descarga tu plan y revisa Mis proyectos antes de repetir.'
      enviar.disabled=false
     }
    },'accion')
    titulo.oninput=()=>{pendiente=true;ficha.titulo=titulo.value;enviar.disabled=false}
   }
   boton(pie,'Descargar plan',()=>{
    descargar({datos,escenas})
   },'accion')
   boton(pie,'Editar guion',()=>mostrar(6))
  }
 }
 raiz.hidden=false
 mostrar(inicial&&!terminar?8:0)
 return {pendiente:()=>pendiente,reanudar:()=>mostrar(paso)}
}
