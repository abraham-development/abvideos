// Espacio de trabajo de un proyecto. No tiene pasos: cada sección se abre y se edita en cualquier orden.
import {formatosGuia,estilosPorFormato,presetsEstilo,vocesGuia} from './plantillas.js'
import {palabras} from './produccion.js'
import {construir,descargar,verEscenas} from './plan.js'

export const fichaNueva=()=>({formato:'16:9',estilo:estilosPorFormato['16:9'][0],minutos:5,voz:'narrador',
 titulo:'',publico:'',objetivo:'',historia:'',personajes:''})
export function espacio(raiz,guardar,ficha,irAgente){
 let pendiente=false,actual='irGuion',cambios=0
 const nodo=(padre,tipo,texto,clase)=>{
  const n=document.createElement(tipo)
  if(texto)n.textContent=texto
  if(clase)n.className=clase
  padre.append(n)
  return n
 }
 raiz.replaceChildren()
 const barra=nodo(raiz,'div','','barra')
 const titulo=nodo(barra,'input')
 titulo.placeholder='Nombre del proyecto'
 titulo.setAttribute('aria-label','Nombre del proyecto')
 titulo.maxLength=120
 titulo.required=true
 titulo.value=ficha.titulo??''
 const enviar=nodo(barra,'button','Guardar','accion')
 const bajar=nodo(barra,'button','Descargar')
 const aviso=nodo(raiz,'p','','estadoProyecto')
 aviso.setAttribute('role','status')
 const contenido=nodo(raiz,'div','','hoja')
 function cambio(){
  cambios++
  pendiente=true
  aviso.textContent='Cambios sin guardar'
 }
 titulo.oninput=()=>{ficha.titulo=titulo.value;cambio()}
 enviar.onclick=async()=>{
  if(!titulo.value.trim()){titulo.value='';titulo.reportValidity();return}
  const nombre=titulo.value.trim(),marca=cambios
  enviar.disabled=true
  aviso.textContent='Guardando…'
  try{
   const {datos,escenas}=construir(ficha)
   await guardar(nombre,{ficha:{...datos,titulo:nombre},escenas})
   // Lo escrito mientras se guardaba sigue pendiente.
   if(marca===cambios){pendiente=false;aviso.textContent='Guardado en Mis proyectos'}
   else aviso.textContent='Cambios sin guardar'
  }catch{
   aviso.textContent='No se confirmó el guardado. Descarga una copia y revisa Mis proyectos antes de repetir.'
  }finally{enviar.disabled=false}
 }
 bajar.onclick=()=>descargar(construir(ficha))
 function texto(padre,campo,nombre,ayuda,max){
  const l=nodo(padre,'label',nombre),t=nodo(l,'textarea')
  t.placeholder=ayuda
  t.maxLength=max
  t.value=ficha[campo]??''
  t.oninput=()=>{ficha[campo]=t.value;cambio()}
  return t
 }
 function lista(padre,campo,nombre,opciones){
  const l=nodo(padre,'label',nombre),s=nodo(l,'select')
  for(const [k,n] of opciones)s.add(new Option(n,k,false,k===ficha[campo]))
  s.onchange=()=>{ficha[campo]=s.value;cambio();if(campo==='formato')mostrar('irGuion')}
 }
 const vistas={
  irGuion(){
   nodo(contenido,'h1','Guion')
   const t=texto(contenido,'historia','Texto del video','Escribe o pega aquí tu guion. Se reparte solo en escenas.',60000)
   const nota=nodo(contenido,'span'),escribir=t.oninput
   const contar=()=>{nota.textContent=palabras(t.value)+' palabras · Referencia para '+ficha.minutos+' min de voz continua: '+ficha.minutos*150+' palabras.'}
   t.oninput=()=>{escribir();contar()}
   contar()
   nodo(contenido,'h2','Ajustes del video')
   const ajustes=nodo(contenido,'div','','ajustes')
   lista(ajustes,'formato','Formato',formatosGuia.map(f=>[f,f]))
   if(!estilosPorFormato[ficha.formato].includes(ficha.estilo))ficha.estilo=estilosPorFormato[ficha.formato][0]
   lista(ajustes,'estilo','Estilo',estilosPorFormato[ficha.formato].map(k=>[k,presetsEstilo[k].nombre]))
   lista(ajustes,'voz','Narración',Object.entries(vocesGuia))
   const l=nodo(ajustes,'label','Duración (minutos)'),m=nodo(l,'input')
   Object.assign(m,{type:'number',min:1,max:60,step:1,required:true,value:ficha.minutos})
   m.oninput=()=>{if(m.validity.valid){ficha.minutos=m.valueAsNumber;contar();cambio()}}
   m.onblur=()=>{m.value=ficha.minutos}
   const mas=nodo(contenido,'details')
   nodo(mas,'summary','Público y objetivo (opcional)')
   texto(mas,'publico','¿Quién va a verlo?','',1000)
   texto(mas,'objetivo','¿Qué quieres conseguir?','',1000)
  },
  irPersonajes(){
   nodo(contenido,'h1','Personajes')
   texto(contenido,'personajes','¿Quién aparece en pantalla?','Describe a cada personaje. Puedes dejarlo vacío.',1000)
  },
  irEscenas(){
   nodo(contenido,'h1','Escenas')
   if(!ficha.historia?.trim()){
    nodo(contenido,'p','Las escenas aparecen aquí cuando escribes tu guion.')
    const fila=nodo(contenido,'div','','ajustes')
    nodo(fila,'button','Escribir el guion','accion').onclick=()=>raiz.dispatchEvent(new Event('abrir-guion'))
    nodo(fila,'button','Prefiero que me guíe Agente').onclick=irAgente
    return
   }
   const {datos,escenas}=construir(ficha)
   verEscenas(contenido,datos,escenas)
  }
 }
 function mostrar(cual=actual){
  actual=cual
  if(titulo.value!==ficha.titulo)titulo.value=ficha.titulo??''
  contenido.replaceChildren()
  vistas[cual]()
 }
 return {mostrar,cambio,pendiente:()=>pendiente}
}
