import {icon} from './iconos.js'
import {separar,estimar,aspecto} from './modelo.js'
import {codigo,palabras,desdeProyecto,narracionContinua,nombreVoz} from './produccion.js'

export function crearSecciones(d){
 const {el,boton,esc,opcion,campo,pad,reloj,api,ejecutar}=d
 const raiz=el('espacio')
 let pendiente=false
 const actual=()=>d.proyecto()
 const datos=()=>actual().contexto
 const lista=()=>actual().escenas
 const plano=s=>datos().planos[s.id]
 const unidad=()=>datos().grupos?.length?'Clip':'Escena'
 const nombres=()=>lista().map((s,i)=>opcion(i,pad(i+1)+' · '+plano(s).nombre,d.indice())).join('')
 const selector=()=>`<label>${unidad()}<select id="escena-seccion">${nombres()}</select></label>`
 function cabecera(nombre,titulo,detalle,accion=''){
  return `<div class="titulo-vista"><div><h1 tabindex="-1">${icon(nombre,26)}${titulo}</h1>
   <p id="detalle-vista">${detalle}</p></div>${accion}</div>`
 }
 function guion(){
  let anterior
  const indices=[],lineas=[]
  lista().forEach((s,i)=>{
   const a=plano(s),g=datos().grupos?.find(g=>g.id===a.grupo)
   if(g&&g!==anterior){
    const rotulo=esc(codigo(g.id)+' · '+g.titulo)
    indices.push(`<strong>${rotulo}</strong>`)
    lineas.push(`<h2>${rotulo}</h2>`)
   }
   anterior=g
   const num=g?esc(codigo(s.id)):pad(i+1)
   indices.push(`<button data-salto="${i}"><small>${num}</small><span class="cut">${esc(a.nombre)}</span></button>`)
   lineas.push(`<section class="pasaje" data-linea="${i}">
    <div class="renglon"><label for="n${i}">${g?'Clip':'Escena'} ${num}</label><small id="tiempo-${i}"></small></div>
    <input aria-label="Título ${num}" id="n${i}" maxlength="54" value="${esc(a.nombre)}">
    <textarea rows="2" id="s${i}" aria-label="Narración ${num}" placeholder="Escribe aquí la narración…">${esc(s.frases.join('\n'))}</textarea>
   </section>`)
  })
  raiz.innerHTML=cabecera('guion','Guion','',boton('aplicarGuion','Guardar guion','primary','check'))+
   `${datos().ficha?.presetEstilo?`<details><summary>Historia y narración continua</summary><p>${esc(datos().ficha.historia)}</p><p id="bloque-voz"></p></details>`:''}
   <div class="escritura"><aside class="indice-guion"><h2>Índice</h2><div>${indices.join('')}</div></aside>
   <div class="manuscrito">${lineas.join('')}</div></div>`
  const botones=raiz.querySelectorAll('[data-salto]')
  const palabrasPorClip=[],segundos=[]
  function medir(i){
   const s=lista()[i]
   palabrasPorClip[i]=palabras(s.frases.join(' '))
   segundos[i]=s.frases.length?estimar(s,datos().ritmo):0
   el('tiempo-'+i).textContent=segundos[i]?'≈ '+reloj(segundos[i]):'Sin narración'
  }
  function resumen(){
   if(el('bloque-voz'))el('bloque-voz').textContent=lista().map(s=>s.frases.join(' ')).filter(Boolean).join(' ')||'Aún no hay narración.'
   const suma=a=>a.reduce((n,x)=>n+x,0)
   el('detalle-vista').textContent=lista().length+(unidad()==='Clip'?' clips':' escenas')+' · '+suma(palabrasPorClip)+' palabras · ≈ '+reloj(suma(segundos))+' de lectura'
  }
  function marcar(i){
   raiz.querySelector('[data-salto][aria-current]')?.removeAttribute('aria-current')
   botones[i].setAttribute('aria-current','true')
  }
  function ajustar(t){t.style.height='auto';t.style.height=t.scrollHeight+4+'px'}
  for(const [i,b] of botones.entries()){
   medir(i)
   const t=el('s'+i)
   b.onclick=()=>{
    t.focus({preventScroll:true})
    t.closest('section').scrollIntoView({block:'center'})
   }
  }
  resumen();marcar(d.indice())
  const hoja=raiz.querySelector('.manuscrito')
  const textos=[...hoja.querySelectorAll('textarea')]
  const altos=textos.map(t=>t.scrollHeight)
  textos.forEach((t,i)=>t.style.height=altos[i]+4+'px')
  hoja.onfocusin=e=>marcar(+e.target.closest('[data-linea]').dataset.linea)
  hoja.oninput=e=>{
   const i=+e.target.closest('[data-linea]').dataset.linea
   if(e.target.tagName==='INPUT'){
    plano(lista()[i]).nombre=e.target.value
    botones[i].lastElementChild.textContent=e.target.value
   }else{
    lista()[i].frases=separar(e.target.value)
    ajustar(e.target);medir(i);resumen()
   }
   d.modificar()
  }
 }
 function personajes(id){
  const personajes=datos().personajes
  const p=personajes.find(x=>x.id===(id??(plano(lista()[d.indice()]).personaje||personajes[0]?.id)))
  const veces=x=>lista().filter(s=>plano(s).personaje===x.id).length
  raiz.innerHTML=cabecera('personajes','Personajes',personajes.length===1?'1 personaje en el proyecto':personajes.length+' personajes en el proyecto',boton('ficha','Crear personaje','primary','mas'))+
   `<div class="reparto"><aside class="biblioteca"><h2>Reparto</h2>
   ${personajes.map(x=>`<button data-do="ficha" data-id="${esc(x.id)}" aria-pressed="${x===p}">
    <span class="inicial" style="--capa:${x.color}">${esc(x.nombre[0].toUpperCase())}</span>
    <span class="cut">${esc(x.nombre)}<small>${veces(x)} ${veces(x)===1?'asignación':'asignaciones'}</small></span></button>`).join('')||'<p>Crea tu primer personaje y asígnalo a la historia.</p>'}</aside>
   <div class="datos-persona">
    <h2>${p?'Ficha de personaje':'Nuevo personaje'}</h2>
    <div class="nombre-color">${campo('persona','Nombre',p?.nombre,42)}<label>Color de capa<input type="color" id="color" value="${p?.color||'#c72d22'}"></label></div>
    <label>Descripción fija<textarea id="bio" rows="5" maxlength="900" placeholder="Rasgos físicos y detalles distintivos">${esc(p?.descripcion)}</textarea></label>
    <label>Variantes de vestuario o estado<input id="variantes" maxlength="500" value="${esc(p?.variantes)}" placeholder="Ej. Acto 2, capa mojada y botas con barro"></label>
    <label>Vestuario<input id="vestuario" maxlength="500" value="${esc(p?.vestuario)}" placeholder="Prendas, materiales y accesorios"></label>
    <label>Voz<input id="voz-persona" maxlength="300" value="${esc(p?.voz)}" placeholder="Tono, ritmo y acento"></label>
    <p>Para los prompts de video, escribe las descripciones en inglés.</p>
    <div class="acciones">${boton('cancelarFicha','Descartar','secondary','',p?.id||'')}${boton('guardarPersona',p?'Guardar cambios':'Crear y asignar','primary','check',p?.id||'')}</div>
   </div>
   <aside class="destino"><h2>Asignación</h2>${selector()}<canvas id="preview-persona" width="480" height="270" aria-label="Ilustración de la escena"></canvas>
   <p id="estado-asignacion"></p><div id="usar-persona"></div>
   <small>Las escenas sin figura cambian a «El camino» al asignar un personaje.</small></aside></div>`
  const asignacion=()=>{
   const s=lista()[d.indice()],asignado=plano(s).personaje
   const seleccionado=personajes.find(x=>x.id===asignado)
   el('estado-asignacion').textContent=seleccionado?'En escena · '+seleccionado.nombre:'Sin personaje asignado'
   d.dibujar(el('preview-persona'),aspecto(s,datos()))
   el('usar-persona').innerHTML=p&&asignado!==p.id?boton('asignar','Asignar a esta escena','tint','personajes',p.id):''
  }
  el('escena-seccion').onchange=e=>{d.elegir(+e.target.value);asignacion()}
  raiz.querySelector('.datos-persona').oninput=()=>{
   pendiente=true
   el('detalle-vista').textContent='Ficha con cambios sin guardar'
  }
  asignacion()
  if(id==='')el('persona').focus()
 }

 function audio(){
  const c=datos()
  const f=c.ficha,voz=f?.presetEstilo?narracionContinua(desdeProyecto(actual())):null
  const ajuste=(id,titulo,texto)=>`<label class="interruptor"><span>${titulo}<small>${texto}</small></span>
   <input type="checkbox" id="${id}" ${c[id]?'checked':''}></label>`
  raiz.innerHTML=cabecera('audio','Audio y subtítulos','Configuración para todo el proyecto',boton('guardarAudio','Guardar ajustes','primary','check'))+
   `<div class="mezcla"><div class="pistas-audio">
    <h2>${icon('micro',20)} Narración</h2>
    ${voz?`<p>Dirección sugerida · ${esc(f.idioma)} · ${esc(nombreVoz(f))} · ${esc(f.perfil)} · ${esc(f.musica)}</p>
    <p>Voz estimada ${reloj(voz.segundos)} / Video ${reloj(voz.video)} ${voz.segundos>voz.video?'· La voz excede el video':''}</p>`:''}
    <div class="voz-local"><strong>Helena</strong><small>Español de España · Voz local de Windows</small></div>
    <label>Ritmo de lectura<select id="ritmo">${['Pausado','Normal','Ágil','Rápido'].map((k,i)=>opcion(i-2,k,c.ritmo)).join('')}</select></label>
    <h2>${icon('ajustes',20)} Mezcla final</h2>
    ${ajuste('musica','Música original','Incluye la pista instrumental al exportar.')}
    ${ajuste('subtitulos','Subtítulos en pantalla','Integra el texto de la narración en el MP4.')}
   </div><div class="audicion">
    <h2>Prueba de voz</h2>${selector()}
    <div class="lectura"><span>${icon('audio',24)}<small id="duracion-prueba"></small></span>
    <p id="texto-prueba"></p><button id="oir-prueba" data-do="escuchar" class="primary">${icon('play',15)}Escuchar</button></div>
    <small>Escucha el ritmo de la narración. La música se mezcla al exportar.</small>
   </div></div>`
  function muestra(){
   const s=lista()[d.indice()]
   el('texto-prueba').textContent=s.frases.join(' ')||'Escribe la narración en Guion para escuchar esta escena.'
   el('duracion-prueba').textContent=s.frases.length?'≈ '+reloj(estimar(s,c.ritmo)):'Sin narración'
   el('oir-prueba').disabled=!s.frases.length
  }
  el('escena-seccion').onchange=e=>{d.elegir(+e.target.value);muestra()}
  raiz.querySelector('.pistas-audio').onchange=()=>{
   Object.assign(c,{ritmo:+el('ritmo').value,musica:el('musica').checked,subtitulos:el('subtitulos').checked})
   d.modificar();muestra()
  }
  muestra()
 }
 // Versiones y exportaciones del Editor (antes Historial). El enlace #historial sigue llegando aquí.
 function historial(){
  const n=actual().revision,salidas=d.salidas()
  raiz.innerHTML=cabecera('historial','Versiones y exportaciones',`Versión actual · ${n}   /   ${salidas.length} ${salidas.length===1?'exportación de escenas':'exportaciones de escenas'}`,
   boton('editor','Volver al Editor','secondary','izq'))+
   `<div class="registro"><aside class="versiones"><h2>Versiones guardadas</h2>
    <div>${Array.from({length:n},(_,i)=>`<button data-version="${n-i}">${icon('historial',16)}Versión ${n-i}${i?'':'<small>Actual</small>'}</button>`).join('')}</div></aside>
    <section><h2>Vista de la versión</h2><div id="detalle-version" aria-live="polite"></div></section>
    <aside class="exportaciones"><h2>Montajes del Editor</h2><div id="lista-montajes"><p>Cargando…</p></div>
    <h2 class="separado">Exportaciones de escenas</h2><div id="lista-salidas"></div></aside></div>`
  ejecutar(async()=>{
   const lista=(await api('estado-montaje',{proyecto:actual().proyecto})).filter(t=>t.tipo==='exportacion')
   const caja=el('lista-montajes')
   if(!caja)return
   caja.innerHTML=lista.map(t=>`<div class="salida"><strong>Versión ${t.revision} · ${t.estado==='listo'?'lista':esc(t.fase)}</strong>
    ${t.estado==='listo'?`<small>${reloj(t.resumen.segundos)} · ${t.resumen.reutilizadas} de ${t.resumen.piezas} piezas reutilizadas</small>
    <video controls preload="metadata" aria-label="Montaje de la versión ${t.revision}" src="${t.mp4}"></video>
    <div class="row"><a download="montaje-version-${t.revision}.mp4" href="${t.mp4}">${icon('descarga',15)} MP4</a><a download="montaje-version-${t.revision}.srt" href="${t.srt}">Subtítulos SRT</a></div>
    ${t.enlace?`<a href="${esc(t.enlace)}">Enlace privado al MP4</a>`:''}`:`<small>${t.avance} %</small>`}</div>`).join('')||
    '<p>Exporta el montaje desde el Editor para verlo y descargarlo aquí.</p>'
  })
  const detalle=el('detalle-version')
  async function mostrar(numero){
   for(const b of raiz.querySelectorAll('[data-version]'))b.setAttribute('aria-pressed',String(+b.dataset.version===numero))
   detalle.dataset.version=numero
   detalle.textContent='Cargando versión…'
   const p=numero===n?actual():await api('abrir',{proyecto:actual().proyecto,revision:numero})
   if(+detalle.dataset.version!==numero||!detalle.isConnected)return
   const fecha=new Date(p.fecha).toLocaleString('es-PE',{dateStyle:'medium',timeStyle:'short'})
   detalle.innerHTML=`<h3>Versión ${numero}</h3><small>${esc(fecha)} · ${p.escenas.length} ${p.escenas.length===1?'escena':'escenas'}</small>
    ${numero!==n?`<p>Restaurar conserva todas las versiones y crea una nueva.</p><div class="acciones izquierda">${boton('restaurar','Restaurar esta versión','tint','historial',numero)}
     ${boton('edRestaurarVersion','Restaurar solo el montaje','secondary','tijeras',numero)}</div>`:''}
    <div class="texto-version">${p.escenas.map((s,i)=>`<strong>${pad(i+1)} · ${esc(p.contexto.planos[s.id].nombre)}</strong><p>${esc(s.frases.join(' '))||'Sin narración'}</p>`).join('')}</div>`
  }
  for(const b of raiz.querySelectorAll('[data-version]'))b.onclick=()=>ejecutar(()=>mostrar(+b.dataset.version))
  ejecutar(()=>mostrar(n))
  actualizarSalidas()
 }
 function actualizarSalidas(){
  const cont=el('lista-salidas')
  if(!cont)return
  const salidas=d.salidas()
  const contenido=salidas.map(r=>`<div class="salida"><strong>Versión ${r.revision} · ${esc(r.estado)}</strong>
    <small>${r.costo} créditos simulados · ${r.reusados} recursos reutilizados</small>
    ${r.estado==='listo'?`<video controls preload="metadata" aria-label="Video de la versión ${r.revision}" src="/medios/${r.trabajo}.mp4"></video>
    <div class="row"><a download href="/medios/${r.trabajo}.mp4">${icon('descarga',15)} MP4</a><a download href="/medios/${r.trabajo}.srt">Subtítulos SRT</a></div>`:boton('progreso','Ver estado','tint','der',r.trabajo)}</div>`).join('')||'<p>Cuando exportes un video, podrás verlo y descargarlo aquí.</p>'
  if(cont.dataset.estados!==contenido){
   cont.innerHTML=contenido
   cont.dataset.estados=contenido
  }
 }
 const vistas={guion,personajes,audio,historial,...d.vistas}
 return {
  mostrar(nombre,id){
   pendiente=false
   raiz.hidden=!Object.hasOwn(vistas,nombre)
   if(raiz.hidden)raiz.replaceChildren()
   else vistas[nombre](id,raiz)
  },
  actualizarSalidas,
  pendiente:()=>pendiente
 }
}
