import {vocesGuia,presetsEstilo,plantillas,encuadres,cortes,estilos} from './plantillas.js'
import {progreso} from './portada.js'
import {renderCentroAgente} from './centro-agente.js'
import {separar} from './modelo.js'
import {repartirGuion,esqueleto,narracionContinua,desdeProyecto,validar,lineaTiempo,componerClip,componerHoja,textoPrompts,textoNarracion,
 textoHojas,reloj,codigo,palabras,tomasPermitidas,nombreVoz,preguntas} from './produccion.js'

// Sección Agente del proyecto y editores de dirección compartidos con el trabajo manual (ADR 014).
const pasos={entrevista:'Entrevista',ficha:'Resumen del plan',estructura:'Estructura',biblia:'Referencias',guion:'Guion',entrega:'Producción'}
const pestanas={ficha:'Resumen del plan',estructura:'Estructura',biblia:'Referencias',revision:'Revisión',entrega:'Producción'}
const niveles={error:'Errores',aviso:'Avisos',pendiente:'Pendientes'}
const numero=n=>n.toLocaleString('es-419')
const paso=f=>f==='concepto'?'entrevista':f

export function iniciarAgente(d){
 const {el,esc,opcion,icon}=d
 const boton=(...a)=>d.boton(...a).replace('<button ','<button type="button" ')
 const raiz=el('agente')
 let r=null,cargado=null,pestana=null,filtro='error',ocupado=false,estadoProd=null,ultimoEstadoClave=''

 const prod=()=>desdeProyecto(d.proyecto())
 async function cargar(){
  const proyecto=d.proyecto().proyecto
  const [datos,est]=await Promise.all([d.api('agente',{proyecto}),d.api('estado-produccion',{proyecto}).catch(()=>null)])
  if(proyecto!==d.proyecto().proyecto)return
  r=datos
  if(est)estadoProd=est
  cargado=proyecto
 }
 async function mostrar(){
  if(cargado!==d.proyecto().proyecto)await cargar()
  pintar()
 }
 function pestanaPorFase(){
  return {ficha:'ficha',estructura:'estructura',biblia:'biblia',guion:'revision',entrega:'entrega'}[r.estado.fase]||'ficha'
 }
 async function avanzar(entrada,boton){
  if(ocupado)return
  ocupado=true
  if(boton)boton.disabled=true
  try{
   await d.guardar()
   const p=d.proyecto()
   const nuevo=await d.api('agente-avanzar',{proyecto:p.proyecto,version:r.version,revision:p.revision,entrada})
   if(d.proyecto().proyecto!==p.proyecto)return
   if(entrada.tipo==='iniciar')try{localStorage.removeItem('abvideos.guia.'+p.proyecto)}catch{}
   const cambio=nuevo.proyecto.revision!==p.revision
   r=nuevo
   pestana=pestanaPorFase()
   if(cambio)d.montar(nuevo.proyecto,0)
   pintar()
   raiz.querySelector('#interaccion input,#interaccion button,#interaccion textarea')?.focus({preventScroll:true})
  }catch(e){
   const caja=el('error-agente')
   caja.textContent=e.message
   caja.hidden=false
  }finally{ocupado=false;if(boton)boton.disabled=false}
 }

 // ── Centro de agente externo y conversación heredada ───
 function claveCentro(est){
  const p=d.proyecto()
  return JSON.stringify([p.proyecto,p.revision,est?.presupuesto,est?.trabajos,est?.decision,est?.pedidosPendientes])
 }
 function pintar(){
  if(!r)return
  const e=r.estado
  if(e.fase==='inicio'){
   ultimoEstadoClave=claveCentro(estadoProd)
   renderCentroAgente(raiz,{proyecto:d.proyecto,estado:estadoProd,esc,icon,api:d.api,notificar:d.notificar,
    refrescarEstado(nuevo){estadoProd=nuevo;ultimoEstadoClave=claveCentro(nuevo);pintar();d.onEstadoExterno?.(nuevo)}})
   d.marcarAvance()
   return
  }
  d.marcarAvance()
  pestana??=pestanaPorFase()
  const actual=Object.keys(pasos).indexOf(paso(e.fase))
  raiz.innerHTML=`<div class="agente">
  <section class="charla" aria-label="Conversación con el agente">
   <div class="cabeza"><h2>${icon('magia',19)}Agente director</h2><span class="lab">${esc(r.agente)}</span></div>
   ${e.ficha?.presetEstilo?(e.fase==='ficha'?progreso(8):''):`<ol class="pasos">${Object.entries(pasos).map(([k,v],i)=>`<li class="${i<actual?'hecho':i===actual?'actual':''}" ${i===actual?'aria-current="step"':''}>${v}</li>`).join('')}</ol>`}
   <ol class="mensajes" role="log" aria-live="polite" aria-label="Mensajes">${e.mensajes.map(m=>`<li class="${m.rol}"><span class="visually-hidden">${m.rol==='agente'?'Agente':'Tú'}: </span>${esc(m.texto)}</li>`).join('')}</ol>
   ${guiaPaso(e)}
   <form id="interaccion" novalidate>${interaccion(e)}</form>
   <div class="error" id="error-agente" role="alert" hidden></div>
  </section>
  <section class="tablero" aria-label="Producción">
   <div class="pestanas" role="tablist">${Object.entries(pestanas).map(([k,v])=>`<button type="button" role="tab" data-pestana="${k}" aria-selected="${k===pestana}">${v}</button>`).join('')}</div>
   <div class="contenido" role="tabpanel">${({ficha:verFicha,estructura:verEstructura,biblia:verBiblia,revision:verRevision,entrega:verEntrega})[pestana]()}</div>
  </section></div>`
  const lista=raiz.querySelector('.mensajes')
  lista.scrollTop=lista.scrollHeight
 }
 // Guía visible: indica en qué paso va la persona y qué hacer después, sin depender de leer toda la conversación.
 const siguientePaso={
  entrevista:'Responde tocando una opción o escribiendo en el campo. Cuando la ronda esté completa, pulsa Continuar.',
  concepto:'Elige el concepto que más te guste. Con él, el agente arma el plan completo.',
  ficha:'Revisa el resumen del plan. Si algo no te convence, pulsa Cambiar respuestas. Si está bien, pulsa Confirmar plan y continuar.',
  estructura:'Revisa las escenas y los clips en la pestaña Estructura. Cuando estén bien, pulsa Aprobar estructura.',
  biblia:'Revisa personajes, lugares y estilo. Cuando estén listos, pulsa Confirmar referencias.',
  guion:'Revisa los errores y pendientes en la pestaña Revisión. Cuando no queden errores, pulsa Preparar producción.',
  entrega:'Tu video está listo para producirse. Usa la pestaña Producción para generarlo o descargarlo.'
 }
 function guiaPaso(e){
  const plantilla=e.ficha?.presetEstilo
  const nombres=Object.values(pasos)
  const i=Object.keys(pasos).indexOf(paso(e.fase))
  let indicacion=siguientePaso[e.fase]??''
  if(e.fase==='biblia'){
   const b=prod().biblia
   if(!b.personajes.length&&(e.plantilla==='biblica'||!b.lugares.length))indicacion=e.plantilla==='biblica'?'Falta un personaje recurrente. Abre Personajes y describe su apariencia para mantenerla entre clips.':'Agrega un personaje o un lugar para mantener la continuidad entre escenas.'
  }
  if(['guion','entrega'].includes(e.fase)){
   const v=validar(prod()),falta=v.items.find(x=>x.nivel==='error')??v.items.find(x=>x.nivel==='pendiente')
   if(falta)indicacion=`Revisa ${falta.lugar||'el guion'}. ${falta.mensaje} Consulta Revisión para ver el resto.`
  }
  return `<p class="siguiente" aria-live="polite"><strong>${plantilla?esc(pasos[e.fase]):`Paso ${i+1} de ${nombres.length} · ${esc(nombres[i])}`}</strong>${esc(indicacion)}</p>`
 }
 function interaccion(e){
  const volver=(fase,texto)=>`<button type="button" class="secondary" data-agente="volver" data-fase="${fase}">${texto}</button>`
  const reiniciar=e.fase==='inicio'?'':`<button type="button" class="link" data-agente="volver" data-fase="inicio">Empezar con otra plantilla</button>`
  if(e.fase==='entrevista')return entrevistaChat(e,reiniciar,volver)
  if(e.fase==='concepto')return `<div class="pregunta-chat"><p class="burbuja-agente">Elige el concepto que más te guste. Con uno de estos el agente arma el plan completo.</p>
   <div class="chips" role="group" aria-label="Conceptos sugeridos">${plantillas.general.conceptos.map(c=>`<button type="button" class="chip" data-concepto="${esc(c.id)}"><strong>${esc(c.nombre)}</strong><small>${esc(c.detalle)}</small></button>`).join('')}</div></div>
   <div class="acciones">${volver('entrevista','Volver')}</div>`
  const n=d.proyecto().escenas.length
  if(e.fase==='ficha')return `<p class="nota">${n>1||d.proyecto().escenas[0].frases.length?`Al confirmar, los ${n} clips actuales se reemplazan por la estructura nueva. La versión actual queda en Versiones y exportaciones del Editor.`:'Al confirmar, el agente crea las escenas y los clips en tu storyboard.'}</p>
   <div class="acciones">${volver(e.ficha?.presetEstilo?'inicio':'entrevista','Cambiar respuestas')}<button type="button" class="primary" data-agente="confirmar">${icon('check',17)}Confirmar plan y continuar</button></div>`
  if(e.fase==='estructura')return `<div class="acciones">${volver('ficha','Volver al resumen del plan')}<button type="button" class="primary" data-agente="confirmar">${icon('check',17)}Aprobar estructura</button></div>`
  if(e.fase==='biblia')return `<p class="nota">Edita personajes en Personajes y los lugares, objetos y estilo en la pestaña Referencias.</p>
   <div class="acciones">${boton('personajes','Abrir Personajes','secondary','personajes')}<button type="button" class="primary" data-agente="confirmar">${icon('check',17)}Confirmar referencias</button></div>`
  if(e.fase==='guion'){
   const v=validar(prod())
   return `<p class="nota">${v.errores} errores · ${v.avisos} avisos · ${v.pendientes} pendientes</p>
   <div class="acciones">${volver('biblia','Volver a referencias')}<button type="button" class="primary" data-agente="confirmar">${icon('check',17)}Preparar producción</button></div>`
  }
  return `<div class="acciones">${volver('guion','Volver al guion')}${reiniciar}</div>`
 }
 // ── Entrevista como conversación: el agente pregunta y la persona responde con un clic o un campo corto ──
 let asistente=null
 const respondida=q=>q.id in asistente.datos
 function asistenteDe(e){
  const clave=e.plantilla+':'+e.ronda
  if(asistente?.clave!==clave){
   const datos={}
   for(const q of plantillas[e.plantilla].rondas[e.ronda])if(e.respuestas[q.id]!==undefined)datos[q.id]=e.respuestas[q.id]
   asistente={clave,datos,otroEn:null}
  }
  return asistente
 }
 function etiqueta(q,v){
  if(v&&typeof v==='object')return v.otro
  if(q.tipo==='opcion')return q.opciones.find(o=>o.id===v)?.nombre??String(v)
  if(v===''||v===undefined)return 'Omitida'
  return String(v).length>120?String(v).slice(0,117)+'…':String(v)
 }
 function entrevistaChat(e,reiniciar,volver){
  const a=asistenteDe(e),vis=preguntas(e.plantilla,e.ronda,a.datos)
  const pendiente=vis.find(q=>!respondida(q)),hechas=vis.filter(respondida)
  const burbuja=t=>`<p class="burbuja-agente">${esc(t)}</p>`
  const historial=hechas.map((q,i)=>`${burbuja(q.texto)}<button type="button" class="respondido" data-volver-q="${i}" aria-label="Cambiar la respuesta a: ${esc(q.texto)}">${esc(etiqueta(q,a.datos[q.id]))}</button>`).join('')
  const actual=pendiente?burbuja(pendiente.texto)+campoPregunta(pendiente):burbuja('Listo. Revisa tus respuestas. Toca una para cambiarla o continúa.')
  const pie=`<div class="acciones">${e.ronda?volver('entrevista','Volver a la ronda 1'):reiniciar}${pendiente?'':`<button class="primary" type="submit">${icon('check',17)}Continuar</button>`}</div>`
  return `<div class="entrevista-chat">${historial}${actual}</div>${pie}`
 }
 function campoPregunta(q){
  if(q.tipo==='opcion'){
   if(asistente.otroEn===q.id)return `<label class="campo-chat"><span class="visually-hidden">${esc(q.texto)}: otra opción</span><input name="${q.id}" maxlength="${q.max??160}" placeholder="Escribe tu opción" required></label>
    <div class="acciones"><button class="primary" type="submit">${icon('check',17)}Enviar</button></div>`
   const otro=q.otro?`<button type="button" class="chip" data-elegir-q="${q.id}" data-valor="otro"><strong>Otra opción</strong><small>La escribo yo</small></button>`:''
   return `<div class="chips" role="group" aria-label="${esc(q.texto)}">${q.opciones.map(o=>`<button type="button" class="chip${o.id===q.defecto?' sugerida':''}" data-elegir-q="${q.id}" data-valor="${esc(o.id)}"><strong>${esc(o.nombre)}</strong>${o.detalle?`<small>${esc(o.detalle)}</small>`:''}${o.id===q.defecto?'<em>Sugerida</em>':''}</button>`).join('')}${otro}</div>`
  }
  if(q.tipo==='numero')return `<label class="campo-chat"><span class="visually-hidden">${esc(q.texto)}</span><input type="number" name="${q.id}" min="${q.min}" max="${q.max}" step="1" value="${q.defecto}" required>${q.ayuda?`<small>${esc(q.ayuda)}</small>`:''}</label>
   <div class="acciones"><button class="primary" type="submit">${icon('check',17)}Enviar</button></div>`
  const omitir=q.opcional?`<button type="button" class="secondary" data-omitir-q="${q.id}">Omitir</button>`:''
  return `<label class="campo-chat"><span class="visually-hidden">${esc(q.texto)}</span><textarea name="${q.id}" rows="${q.max>600?5:3}" maxlength="${q.max}" placeholder="Escribe aquí"></textarea></label>
   <div class="acciones">${omitir}<button class="primary" type="submit">${icon('check',17)}Enviar</button></div>`
 }
 function responder(q,valor){
  asistente.datos[q.id]=valor
  asistente.otroEn=null
  pintarEntrevista()
 }
 function elegirOpcion(t){
  const e=r.estado,q=plantillas[e.plantilla].rondas[e.ronda].find(x=>x.id===t.dataset.elegirQ)
  if(t.dataset.valor==='otro'){asistente.otroEn=q.id;return pintarEntrevista()}
  responder(q,t.dataset.valor)
 }
 function volverPregunta(i){
  const e=r.estado,vis=preguntas(e.plantilla,e.ronda,asistente.datos),hechas=vis.filter(respondida)
  for(const q of vis.slice(vis.indexOf(hechas[i])))delete asistente.datos[q.id]
  asistente.otroEn=null
  pintarEntrevista()
 }
 function enviarCampo(form,b){
  const e=r.estado,vis=preguntas(e.plantilla,e.ronda,asistente.datos),pendiente=vis.find(q=>!respondida(q))
  if(!pendiente)return avanzar({tipo:'respuestas',datos:{...asistente.datos}},b)
  const valor=form.elements[pendiente.id].value
  responder(pendiente,pendiente.tipo==='opcion'?{otro:valor}:valor)
 }
 function pintarEntrevista(){
  const caja=el('interaccion')
  caja.innerHTML=interaccion(r.estado)
  caja.scrollTop=caja.scrollHeight
  caja.querySelector('[data-elegir-q],[data-concepto],input,textarea,[type=submit]')?.focus({preventScroll:true})
 }
 raiz.addEventListener('keydown',e=>{
  if(e.target.id==='i-idea'&&e.key==='Enter'&&!e.shiftKey&&!e.isComposing){
   e.preventDefault()
   el('form-inicio').requestSubmit()
  }
 })
 raiz.addEventListener('submit',e=>{
  e.preventDefault()
  const form=e.target,b=form.querySelector('[type=submit]')
  if(form.id==='interaccion'&&r.estado.fase==='entrevista')return enviarCampo(form,b)
  if(form.id==='form-biblia')d.ejecutar(()=>guardarBiblia(form))
 })
 raiz.addEventListener('click',e=>{
  const t=e.target.closest('[data-pestana],[data-agente],[data-copiar],[data-descargar],[data-filtro],[data-quitar],[data-agregar],[data-elegir-q],[data-volver-q],[data-omitir-q],[data-concepto]')
  if(!t)return
  if(t.dataset.elegirQ!==undefined)return elegirOpcion(t)
  if(t.dataset.volverQ!==undefined)return volverPregunta(Number(t.dataset.volverQ))
  if(t.dataset.omitirQ!==undefined)return responder(plantillas[r.estado.plantilla].rondas[r.estado.ronda].find(q=>q.id===t.dataset.omitirQ),'')
  if(t.dataset.concepto!==undefined)return avanzar({tipo:'concepto',id:t.dataset.concepto},t)
  if(t.dataset.pestana){pestana=t.dataset.pestana;pintar();return raiz.querySelector(`[data-pestana="${pestana}"]`).focus()}
  const a=t.dataset.agente
  if(a==='plantilla')return avanzar({tipo:'plantilla',id:t.dataset.id},t)
  if(a==='confirmar')return avanzar({tipo:'confirmar'},t)
  if(a==='volver')return avanzar({tipo:'volver',fase:t.dataset.fase},t)
  if(t.dataset.copiar!==undefined)return copiar(t)
  if(t.dataset.descargar)return descargar(t.dataset.descargar)
  if(t.dataset.filtro){filtro=t.dataset.filtro;pintar();return raiz.querySelector(`[data-filtro="${filtro}"]`).focus()}
  if(t.dataset.agregar){
   const form=el('form-biblia'),lista=form.querySelector(`[data-lista="${t.dataset.agregar}"]`)
   lista.insertAdjacentHTML('beforeend',fila(t.dataset.agregar,{id:'',nombre:'',descripcion:'',ambiente:''}))
   lista.lastElementChild.querySelector('input').focus()
  }
  if(t.dataset.quitar!==undefined)t.closest('.elemento').remove()
 })

 // ── Tablero ──────────────────────────────────────────
 function verFicha(){
  const f=r.estado.ficha??d.proyecto().contexto.ficha
  if(!f)return '<div class="empty">El resumen del plan aparece al terminar la entrevista.</div>'
  const filas=[['Título',f.titulo],['Estilo',presetsEstilo[f.presetEstilo]?.nombre??plantillas[f.plantilla].nombre],
   ...(f.plantilla==='biblica'?[['Fuente',f.fuente],['Tono',f.tono]]:[['Género',f.genero]]),
   ['Público',f.publico],['Estilo visual',f.estiloLibre||estilos[f.estilo].nombre],['Formato',f.formato],['Voz',nombreVoz(f)],['Idioma',f.idioma],
   ['Música',f.musica],['Duración',`${f.minutos} min · ${numero(f.segundos)} s`],['Clip máximo',f.clipMax+' s'],
   ['Clips estimados',numero(f.clips)],['Tomas por clip',f.tomas],['Prompts','En inglés, con exclusiones integradas']]
  if(f.presetEstilo)filas.push(['Objetivo',f.objetivo||'Por definir'],['Modelo estimado',f.opcionVideo?'Opción '+f.opcionVideo:'Automático'],['Resolución prevista',f.resolucion],['Alcance',f.alcance],['Escenas',String(esqueleto(f).length)],['Paleta',f.paleta],['Cámara',f.camara],
   ['Dirección',f.tono],['Perfil de voz',f.perfil],['Referencias',f.referenciasPrioritarias],
   ['Contenido',f.modo==='guion'?'Guion dividido en clips':'Tema · Guion pendiente'],['Imprescindible',f.esencial||'Libre'],['Evitar',f.evitar||'Sin indicaciones'])
  const p=r.presupuesto
  const opcion=p?.video[Math.max(0,(f.opcionVideo||0)-1)]
  if(opcion&&!p.incompleto)filas.push([f.opcionVideo?'Estimación':'Desde',numero(opcion.creditos+(p.voz?.creditos||0)+(p.imagen?.creditos||0))+' créditos simulados'])
  const linea=(tipo,x)=>x?`<tr><td data-label="Recurso">${tipo}</td><td data-label="Cantidad">${numero(x.cantidad)}</td><td data-label="Créditos">${numero(x.creditos)}</td></tr>`:''
  if(f.reparto?.length)filas.push(['Personajes',f.reparto.map(x=>x.nombre).join(', ')+' · Se conservan las fichas existentes con el mismo nombre.'])
  return `<dl class="ficha">${filas.map(([k,v])=>`<div><dt>${k}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>
  ${f.historia?`<p class="historia">${esc(f.historia)}</p>`:''}
  ${p?`<h3>Costo estimado</h3><table><thead><tr><th scope="col">Recurso</th><th scope="col">Cantidad</th><th scope="col">Créditos</th></tr></thead><tbody>
  ${p.video.map((x,i)=>linea('Video · opción '+(i+1)+' (s)',x)).join('')}${linea('Voz (caracteres)',p.voz)}${linea('Hojas de referencia',p.imagen)}</tbody></table>
  <p class="nota">${p.incompleto?'Estimación incompleta. Revisa los recursos pendientes.':'Elige una opción de video al presupuestar.'} Créditos simulados. Nada se envía ni se cobra.</p>`:''}`
 }
 function verEstructura(){
  const pr=prod()
  if(!pr.escenas.some(e=>e.id))return '<div class="empty">Este proyecto aún no tiene escenas agrupadas. El agente las crea al confirmar el resumen del plan. También puedes trabajar a mano en Escenas.</div>'
  let t=0
  const filas=pr.escenas.map(e=>{
   const dur=e.clips.reduce((n,c)=>n+c.duracion,0),inicio=t
   t+=dur
   const lugar=pr.biblia.lugares.find(l=>l.id===e.lugar)
   return `<tr><td data-label="Escena"><b>${codigo(e.id)} · ${esc(e.titulo)}</b><small>${esc(plantillas[pr.ficha?.plantilla??'general'].etapas.find(x=>x.id===e.etapa)?.nombre??'')}</small></td>
   <td data-label="Lugar">${lugar?esc(lugar.nombre):'<small>Sin lugar</small>'}</td><td data-label="Clips">${e.clips.length}</td>
   <td data-label="Tiempo">${reloj(inicio)}–${reloj(t)}</td><td data-label="Acciones">${boton('editarEscena','Editar','secondary','editar',e.id)}</td></tr>`
  })
  return `<table><thead><tr><th scope="col">Escena</th><th scope="col">Lugar</th><th scope="col">Clips</th><th scope="col">Tiempo</th><th scope="col"><span class="visually-hidden">Acciones</span></th></tr></thead><tbody>${filas.join('')}</tbody></table>`
 }
 function fila(tipo,x){
  const extra=tipo==='lugares'?`<label>Ambiente sonoro<input name="ambiente" maxlength="200" value="${esc(x.ambiente)}" placeholder="Steady desert wind"></label>`:''
  return `<div class="elemento" data-id="${esc(x.id)}"><div class="linea"><label>Nombre<input name="nombre" maxlength="60" value="${esc(x.nombre)}" required></label>
  <button type="button" class="edit" data-quitar aria-label="Quitar ${esc(x.nombre||'elemento')}">${icon('borrar',16)}</button></div>
  <label>Descripción fija (en inglés)<textarea name="descripcion" rows="2" maxlength="${tipo==='lugares'?900:500}">${esc(x.descripcion)}</textarea></label>${extra}</div>`
 }
 function verBiblia(){
  const pr=prod(),b=pr.biblia
  const hojas=tipo=>b[tipo].map(x=>`<details><summary>Hoja de ${esc(x.nombre)}</summary><pre>${esc(componerHoja(pr,tipo,x))}</pre>
   <button type="button" class="secondary" data-copiar>${icon('copiar',16)}Copiar prompt</button></details>`).join('')
  return `<form id="form-biblia" class="biblia">
  ${pr.ficha?.presetEstilo?`<p class="nota">Referencias prioritarias · ${esc(pr.ficha.referenciasPrioritarias)}</p>`:''}
  <label>Estilo visual fijo<textarea name="estilo" rows="3" maxlength="900">${esc(b.estilo)}</textarea></label>
  <div class="formGrid"><label>Paleta y luz<input name="paleta" maxlength="400" value="${esc(b.paleta)}"></label>
  <label>Voz del narrador<input name="narrador" maxlength="300" value="${esc(b.narrador)}"></label></div>
  <label>Exclusiones del proyecto<input name="exclusiones" maxlength="500" value="${esc(b.exclusiones)}" placeholder="No modern objects appear."></label>
  <h3>Personajes</h3>${b.personajes.length?`<ul class="simple">${b.personajes.map(p=>`<li><b>${esc(p.id)} · ${esc(p.nombre)}</b> ${esc(p.descripcion)} ${esc(p.variantes||"")}</li>`).join('')}</ul>`:'<p class="nota">Todavía no hay personajes.</p>'}
  ${boton('personajes','Editar en Personajes','secondary','personajes')}
  <h3>Lugares</h3><div data-lista="lugares">${b.lugares.map(x=>fila('lugares',x)).join('')}</div>
  <button type="button" class="secondary" data-agregar="lugares">${icon('mas',16)}Agregar lugar</button>
  <h3>Objetos clave</h3><div data-lista="objetos">${b.objetos.map(x=>fila('objetos',x)).join('')}</div>
  <button type="button" class="secondary" data-agregar="objetos">${icon('mas',16)}Agregar objeto</button>
  <div class="acciones"><button class="primary" type="submit">${icon('check',17)}Guardar referencias</button></div>
  <h3>Prompts de hojas de referencia</h3>${hojas('personajes')}${pr.ficha?.plantilla==='biblica'?'':hojas('lugares')+hojas('objetos')}</form>`
 }
 async function guardarBiblia(form){
  const leer=tipo=>[...form.querySelectorAll(`[data-lista="${tipo}"] .elemento`)].map(x=>({id:x.dataset.id,
   nombre:x.querySelector('[name=nombre]').value,descripcion:x.querySelector('[name=descripcion]').value,
   ...(tipo==='lugares'?{ambiente:x.querySelector('[name=ambiente]').value}:{})}))
  const biblia={estilo:form.elements.estilo.value,paleta:form.elements.paleta.value,narrador:form.elements.narrador.value,
   exclusiones:form.elements.exclusiones.value,lugares:leer('lugares'),objetos:leer('objetos')}
  await d.guardarEdicion(p=>{p.contexto.biblia=biblia})
 }
 function verRevision(){
  const v=validar(prod())
  const items=v.items.filter(x=>x.nivel===filtro)
  const clips=new Set(d.proyecto().escenas.map(s=>s.id))
  return `<div class="resumen">${Object.entries(niveles).map(([k,t])=>`<button type="button" data-filtro="${k}" aria-pressed="${k===filtro}" class="${k}"><strong>${numero(v[k==='error'?'errores':k==='aviso'?'avisos':'pendientes'])}</strong>${t}</button>`).join('')}</div>
  <p class="nota">${numero(v.clips)} clips · ${reloj(v.duracion)}. Corrige primero los errores. Los pendientes no bloquean la producción.</p>
  ${items.length?`<ul class="revision">${items.slice(0,150).map(x=>`<li><span><b>${esc(codigo(x.lugar))}</b> ${esc(x.mensaje)}</span>${clips.has(x.lugar)?boton('editarClip','Editar','secondary','editar',x.lugar):''}</li>`).join('')}</ul>
  ${items.length>150?`<p class="nota">Se muestran 150 de ${numero(items.length)}.</p>`:''}`:`<div class="empty">Sin ${niveles[filtro].toLowerCase()}.</div>`}`
 }
 function verEntrega(){
  const pr=prod(),v=validar(pr)
  const lista=lineaTiempo(pr),[x]=lista
  const voz=narracionContinua(pr)
  return `<p>${numero(v.clips)} clips · ${reloj(v.duracion)} · ${v.errores} errores · ${v.pendientes} pendientes.</p>
  <div class="descargas">${[['hojas','Hojas de referencia'],['prompts','Prompts de video'],['narracion','Narración'],['produccion','Producción completa (JSON)']]
   .map(([k,t])=>`<button type="button" class="secondary" data-descargar="${k}">${icon('descarga',16)}${t}</button>`).join('')}</div>
  <details open><summary>Narración continua · ${reloj(voz.segundos)} de voz estimada / ${reloj(voz.video)} de video</summary>
   ${voz.segundos>voz.video?'<p role="alert">La voz podría durar más que el video.</p>':''}
   ${voz.texto?`<pre>${esc(voz.texto)}</pre><button type="button" data-copiar class="secondary">Copiar narración</button>`:'Aún no hay narración.'}</details>
  <details><summary>Guion sincronizado y referencias</summary>
   ${lista.map(({clip,escena,inicio})=>`<p><b>${reloj(inicio)} · ${esc(codigo(clip.id))}</b> · ${esc([escena.lugar,...clip.personajes,...clip.objetos].filter(Boolean).join(', ')||'Sin referencias')}<br>${esc(clip.narracion||'Sin narración')} · ${esc(cortes[clip.corte])}</p>`).join('')}</details>
  <div class="descargas">${['Escenas','Guion','Audio','Editor'].map(t=>`<a class="secondary" href="#${t.toLowerCase()}">${t}</a>`).join('')}</div>
  <p class="nota">Orden sugerido: genera y aprueba las hojas, luego cada clip con sus hojas adjuntas. La narración se graba aparte y se monta sobre los clips. Nada se envía desde aquí.</p>
  ${x?`<h3>Vista previa del primer prompt</h3><pre>${esc(componerClip(pr,x.escena,x.clip,1))}</pre>`:''}`
 }
 function copiar(b){
  navigator.clipboard?.writeText(b.previousElementSibling.textContent).then(()=>d.notificar('Texto copiado'),()=>d.notificar('No se pudo copiar. Selecciona el texto.'))
 }
 function descargar(tipo){
  const p=d.proyecto(),pr=prod()
  const texto={hojas:textoHojas,prompts:textoPrompts,narracion:textoNarracion}[tipo]
  const contenido=texto?texto(pr):JSON.stringify({formato:'abvideos-produccion-1',titulo:p.titulo,revision:p.revision,...pr},null,2)
  const a=document.createElement('a')
  a.href=URL.createObjectURL(new Blob([contenido],{type:texto?'text/plain;charset=utf-8':'application/json'}))
  a.download=`${p.titulo.replace(/[^\p{L}\p{N}]+/gu,'-').toLowerCase()}-${tipo}.${texto?'txt':'json'}`
  a.click()
  setTimeout(()=>URL.revokeObjectURL(a.href),1000)
 }

 // ── Editores compartidos con Escenas ─────────────────
 function editarEscena(id){
  const p=d.proyecto(),g=p.contexto.grupos.find(g=>g.id===id),lugares=p.contexto.biblia?.lugares??[]
  d.abrir('escena','Escena '+codigo(id),`<label>Título<input id="g-titulo" maxlength="80" value="${esc(g.titulo)}"></label>
  <label>Lugar<select id="g-lugar">${opcion('','Sin lugar',g.lugar)}${lugares.map(l=>opcion(l.id,l.nombre,g.lugar)).join('')}</select></label>
  <label>Momento, clima y luz (en inglés)<input id="g-momento" maxlength="200" value="${esc(g.momento)}" placeholder="Late afternoon, warm low sun, light wind"></label>
  <div class="acciones">${boton('guardarEscena','Guardar escena','primary','check',id)}</div>`)
 }
 function guardarEscena(id){
  return d.guardarEdicion(p=>Object.assign(p.contexto.grupos.find(g=>g.id===id),
   {titulo:el('g-titulo').value,lugar:el('g-lugar').value,momento:el('g-momento').value}))
 }
 function toma(t,i){
  const sel=(tipo,valor)=>`<select data-campo="${tipo}" aria-label="${{tamanos:'Tamaño',angulos:'Ángulo',movimientos:'Movimiento'}[tipo]} de la toma ${i+1}">${Object.entries(encuadres[tipo]).map(([k,v])=>opcion(k,v[0],valor)).join('')}</select>`
  return `<div class="toma"><div class="linea"><b>Toma ${i+1}</b><button type="button" class="edit" data-do="quitarToma" data-id="${i}" aria-label="Quitar toma ${i+1}">${icon('borrar',16)}</button></div>
  <div class="tres">${sel('tamanos',t.tamano)}${sel('angulos',t.angulo)}${sel('movimientos',t.movimiento)}</div>
  <textarea data-campo="accion" rows="2" maxlength="500" aria-label="Acción de la toma ${i+1}" placeholder="What happens, in English">${esc(t.accion)}</textarea></div>`
 }
 function dialogo(x,i,personas,tomas){
  return `<div class="dialogo"><div class="tres"><select data-campo="personaje" aria-label="Personaje de la línea ${i+1}">${personas.map(p=>opcion(p.id,p.nombre,x.personaje)).join('')}</select>
  <select data-campo="toma" aria-label="Toma de la línea ${i+1}">${tomas.map((_,j)=>opcion(String(j+1),'Toma '+(j+1),String(x.toma))).join('')}</select>
  <label class="check"><input type="checkbox" data-campo="pantalla" ${x.pantalla!==false?'checked':''}>En pantalla</label></div>
  <input data-campo="linea" maxlength="240" value="${esc(x.linea)}" aria-label="Línea ${i+1}" placeholder="Línea en el idioma del proyecto">
  <div class="linea"><input data-campo="entrega" maxlength="120" value="${esc(x.entrega)}" aria-label="Entrega de la línea ${i+1}" placeholder="Delivery notes, in English">
  <button type="button" class="edit" data-do="quitarDialogo" data-id="${i}" aria-label="Quitar línea ${i+1}">${icon('borrar',16)}</button></div></div>`
 }
 let borrador=null
 function editarClip(id){
  const p=d.proyecto(),s=p.escenas.find(s=>s.id===id),a=p.contexto.planos[id]
  const pr=prod(),c=lineaTiempo(pr).find(x=>x.clip.id===id).clip
  borrador={id,frases:s.frases.join(' '),grupo:a.grupo??'',dir:{duracion:c.duracion,corte:c.corte,fuente:c.fuente,dialogo:structuredClone(c.dialogo),
   tomas:structuredClone(c.tomas),personas:[...c.personajes],objetos:[...c.objetos],inicio:c.inicio,fin:c.fin,sonido:c.sonido,riesgos:c.riesgos}}
  pintarClip()
 }
 function pintarClip(){
  const p=d.proyecto(),b=borrador.dir,f=p.contexto.ficha
  const permitidas=f?.plantilla==='biblica'?plantillas.biblica.reglas.duraciones:null
  const personas=p.contexto.personajes,objetos=p.contexto.biblia?.objetos??[],grupos=p.contexto.grupos??[]
  const indice=p.escenas.findIndex(s=>s.id===borrador.id),anterior=p.escenas[indice-1]
  d.abrir('clip','Clip '+codigo(borrador.id),`<div class="clip-editor"><div class="campos">
  <label>Narración <small id="c-palabras"></small><textarea id="c-narracion" rows="3" maxlength="1100">${esc(borrador.frases)}</textarea></label>
  <div class="formGrid"><label>Duración (s)${permitidas?`<select id="c-duracion">${permitidas.map(n=>opcion(String(n),n+' s',String(b.duracion))).join('')}</select>`:
   `<input id="c-duracion" type="number" min="1" max="${f?.clipMax??60}" value="${b.duracion}">`}</label>
  <label>Corte desde el clip anterior<select id="c-corte">${Object.entries(cortes).map(([k,v])=>opcion(k,v,b.corte)).join('')}</select></label>
  ${grupos.length?`<label>Escena<select id="c-grupo">${grupos.map(g=>opcion(g.id,codigo(g.id)+' · '+g.titulo,borrador.grupo)).join('')}</select></label>`:''}
  ${f?.plantilla==='biblica'?`<label>Base del texto fuente<input id="c-fuente" maxlength="120" value="${esc(b.fuente)}" placeholder="Jonás 1:4"></label>`:''}</div>
  <fieldset><legend>Personajes en el clip</legend>${personas.length?personas.map(x=>`<label class="check"><input type="checkbox" data-persona="${x.id}" ${b.personas.includes(x.id)?'checked':''}>${esc(x.nombre)}</label>`).join(''):'<small>Crea personajes en Personajes.</small>'}</fieldset>
  ${objetos.length?`<fieldset><legend>Objetos clave</legend>${objetos.map(x=>`<label class="check"><input type="checkbox" data-objeto="${x.id}" ${b.objetos.includes(x.id)?'checked':''}>${esc(x.nombre)}</label>`).join('')}</fieldset>`:''}
  <h3>Tomas</h3><div id="c-tomas">${b.tomas.map(toma).join('')}</div>${boton('agregarToma','Agregar toma','secondary','mas')}
  <h3>Diálogo</h3><div id="c-dialogo">${b.dialogo.map((x,i)=>dialogo(x,i,personas,b.tomas)).join('')}</div>
  ${personas.length&&b.tomas.length?boton('agregarDialogo','Agregar línea','secondary','mas'):''}
  <label>Estado al empezar (en inglés)<textarea id="c-inicio" rows="2" maxlength="400">${esc(b.inicio)}</textarea></label>
  ${anterior&&p.contexto.planos[anterior.id].fin?boton('copiarFin','Usar el final del clip anterior','link','',anterior.id):''}
  <label>Estado al terminar (en inglés)<textarea id="c-fin" rows="2" maxlength="400">${esc(b.fin)}</textarea></label>
  <div class="formGrid"><label>Sonido y efectos<input id="c-sonido" maxlength="300" value="${esc(b.sonido)}"></label>
  <label>Riesgos a evitar<input id="c-riesgos" maxlength="300" value="${esc(b.riesgos)}" placeholder="The candle stays lit."></label></div></div>
  <div class="previa"><h3>Prompt del clip</h3><pre id="c-prompt"></pre><ul id="c-problemas" class="revision"></ul></div></div>
  <div class="acciones">${boton('guardarClip','Guardar clip','primary','check')}</div>`,true)
  previa()
 }
 function leerClip(){
  const m=document.querySelector('.clip-editor')
  if(!m)return
  const b=borrador.dir
  borrador.frases=el('c-narracion').value
  if(el('c-grupo'))borrador.grupo=el('c-grupo').value
  b.duracion=Number(el('c-duracion').value)
  b.corte=el('c-corte').value
  if(el('c-fuente'))b.fuente=el('c-fuente').value
  b.personas=[...m.querySelectorAll('[data-persona]:checked')].map(x=>x.dataset.persona)
  b.objetos=[...m.querySelectorAll('[data-objeto]:checked')].map(x=>x.dataset.objeto)
  b.tomas=[...m.querySelectorAll('.toma')].map(x=>({tamano:x.querySelector('[data-campo=tamanos]').value,angulo:x.querySelector('[data-campo=angulos]').value,
   movimiento:x.querySelector('[data-campo=movimientos]').value,accion:x.querySelector('[data-campo=accion]').value}))
  b.dialogo=[...m.querySelectorAll('.dialogo')].map(x=>({personaje:x.querySelector('[data-campo=personaje]').value,toma:Number(x.querySelector('[data-campo=toma]').value),
   pantalla:x.querySelector('[data-campo=pantalla]').checked,linea:x.querySelector('[data-campo=linea]').value,entrega:x.querySelector('[data-campo=entrega]').value}))
  for(const k of ['inicio','fin','sonido','riesgos'])b[k]=el('c-'+k).value
 }
 function aplicar(p){
  const s=p.escenas.find(s=>s.id===borrador.id)
  s.frases=separar(borrador.frases)
  Object.assign(p.contexto.planos[borrador.id],structuredClone(borrador.dir),borrador.grupo?{grupo:borrador.grupo}:{})
 }
 function previa(){
  leerClip()
  const n=palabras(borrador.frases),f=d.proyecto().contexto.ficha,dur=borrador.dir.duracion
  const max=f?.plantilla==='biblica'?22:dur*2
  el('c-palabras').textContent=`${n} de ${max} palabras`
  const copia=structuredClone(d.proyecto())
  aplicar(copia)
  const pr=desdeProyecto(copia),x=lineaTiempo(pr).find(x=>x.clip.id===borrador.id)
  el('c-prompt').textContent=componerClip(pr,x.escena,x.clip,x.numero)
  const [tmin,tmax]=tomasPermitidas(f?.plantilla??'general',dur||1)
  const problemas=validar(pr).items.filter(i=>i.lugar===borrador.id)
  el('c-problemas').innerHTML=`<li class="nota">Para ${dur} s: ${tmin}–${tmax} tomas.</li>`+problemas.map(i=>`<li class="${i.nivel}">${esc(i.mensaje)}</li>`).join('')
 }
 document.addEventListener('input',e=>{if(e.target.closest('.clip-editor'))previa()})
 document.addEventListener('change',e=>{if(e.target.closest('.clip-editor'))previa()})
 const reabrir=fn=>{leerClip();fn(borrador.dir);pintarClip()}
 const acciones={
  editarEscena,guardarEscena,editarClip,
  agregarToma:()=>reabrir(b=>{
   const previa=b.tomas.at(-1)
   b.tomas.push({tamano:previa?.tamano==='cu'?'ws':'cu',angulo:'ojos',movimiento:'fijo',accion:''})
  }),
  quitarToma:i=>reabrir(b=>{b.tomas.splice(+i,1);b.dialogo=b.dialogo.filter(x=>x.toma<=b.tomas.length)}),
  agregarDialogo:()=>reabrir(b=>b.dialogo.push({personaje:b.personas[0]??d.proyecto().contexto.personajes[0].id,toma:1,pantalla:true,linea:'',entrega:''})),
  quitarDialogo:i=>reabrir(b=>b.dialogo.splice(+i,1)),
  copiarFin:id=>{el('c-inicio').value=d.proyecto().contexto.planos[id].fin;previa()},
  guardarClip:()=>{
   leerClip()
   const indice=d.proyecto().escenas.findIndex(s=>s.id===borrador.id)
   return d.guardarEdicion(aplicar,indice)
  }
 }
 function avance(){
  if(r?.estado.fase==='ficha'&&r.estado.ficha?.presetEstilo)return {...r.estado.ficha,paso:8}
  return null
 }
 function actualizarConexion(est){
  const decPrev=estadoProd?.decision
  estadoProd=est
  if(!r||raiz.hidden||cargado!==d.proyecto().proyecto||r.estado.fase!=='inicio')return
  const clave=claveCentro(est)
  if(clave===ultimoEstadoClave)return
  const foco=document.activeElement
  const escribiendo=foco&&(foco.id==='dec-valor'||foco.id==='dec-nota')&&decPrev?.decision===est?.decision?.decision&&decPrev?.estado===est?.decision?.estado
  if(escribiendo)return
  pintar()
 }
 return {mostrar,acciones,editarClip,avance,editarTexto:()=>{},
  async consultarAvance(){
   if(cargado!==d.proyecto().proyecto)await cargar()
   return avance()
  },actualizarDirector(){},actualizarConexion,actualizar(){if(r&&!raiz.hidden&&cargado===d.proyecto().proyecto)pintar()},
  olvidar(){raiz.replaceChildren();estadoProd=null;ultimoEstadoClave='';cargado=null;r=null;pestana=null}}
}

export function mostrarAvance(raiz,nombre,f,proyecto,esc,editarTexto){
 raiz.hidden=true
 raiz.replaceChildren()
 const montaje=nombre==='editor'&&!proyecto.contexto.montaje
 const confirmado=!f&&montaje&&proyecto.contexto.ficha?.presetEstilo
 if(confirmado)f=proyecto.contexto.ficha
 if(!f||!['escenas','guion','personajes','audio','editor'].includes(nombre))return
 const estilo=presetsEstilo[f.presetEstilo]
 let titulo='',contenido=''
 if(nombre==='editor'||nombre==='escenas'){
  titulo=[f.formato,estilo?.nombre,f.minutos&&f.minutos+' min'].filter(Boolean).join(' · ')
  if(f.minutos&&estilo){
   const segundos=f.minutos*60,clips=f.clips??Math.ceil(segundos/f.clipMax)
   const grupos=confirmado?desdeProyecto(proyecto).escenas:esqueleto({...f,segundos,clips,plantilla:estilo.plantillaBase})
   const texto=repartirGuion(f,clips)
   let tiempo=0,i=0
   const tramos=grupos.map(g=>{
    const inicio=tiempo
    const frases=g.clips.map(c=>{
     tiempo+=c.duracion
     const linea=confirmado?c.narracion:texto[i]?.join(' ')
     i++
     return linea
    }).filter(Boolean).join(' ')
    return {inicio,fin:tiempo,n:g.clips.length,titulo:g.titulo,frases}
   })
   titulo+=` · ${grupos.length} escenas · ${i} clips`
   if(nombre==='editor'){
    contenido=`<div class="linea-prevista" aria-hidden="true">${tramos.map(t=>`<span style="flex:${t.fin-t.inicio}" title="${esc(t.titulo)}"></span>`).join('')}</div>
     <p>Distribución prevista de las escenas. El montaje se crea con videos importados o con una exportación del proyecto.</p>`
   }
   contenido+=`<ol class="escenas-previstas">${tramos.map((t,j)=>`<li><time>${reloj(t.inicio)} – ${reloj(t.fin)}</time><b>${j+1}. ${esc(t.titulo)}</b><span>${t.n} ${t.n===1?'clip':'clips'}</span>${t.frases?`<p>${esc(t.frases)}</p>`:''}</li>`).join('')}</ol>`
  }else contenido='<p>Al confirmar la duración verás la distribución de las escenas y los clips.</p>'
 }else if(nombre==='guion'){
  titulo='Guion en preparación'
  contenido=`<p>${[f.publico,f.objetivo,vocesGuia[f.voz]].filter(Boolean).map(esc).join(' · ')||'El agente te preguntará por el público, el objetivo y la voz antes de escribir.'}</p>`
  if(!f.redactando&&(f.paso===6||f.paso===7))contenido+=`<textarea id="texto-previsto" rows="4" maxlength="60000" aria-label="${titulo}" placeholder="Escribe aquí…">${esc(f.historia)}</textarea>`
  else if(f.historia)contenido+=`<p class="texto-previsto">${esc(f.historia)}</p>`
 }else if(nombre==='personajes'){
  titulo='Reparto del video'
  contenido=f.reparto?.length?`<ul>${f.reparto.map(x=>`<li><b>${esc(x.nombre||'Sin nombre')}</b> · ${esc(x.descripcion||'Rasgos pendientes')}</li>`).join('')}</ul>`:
   `<p>${f.paso===8?'Sin personajes nuevos.':'Aquí aparecerán las fichas que agregues en el paso 8.'}</p>`
 }else{
  titulo=vocesGuia[f.voz]||'Voz por definir'
  contenido=`${f.voz&&f.voz!=='ninguna'?`<p>Perfil de voz · ${esc(f.perfil)}</p>`:''}
   <p>${estilo?'Música sugerida · '+esc(f.musica):'Elige un estilo para ver la propuesta musical.'}</p>`
 }
 raiz.innerHTML=`<div class="avance-cab"><strong>${confirmado?'Plan de escenas':f.paso===8?'Plan por confirmar':'Borrador del Agente'}</strong><button class="link" data-do="agente">${f.paso===8?'Revisar plan':'Volver al Agente'} →</button></div>
  <h2>${esc(titulo)}</h2>${contenido}
  ${confirmado?'':`<small>${f.paso===8?'Confirma el plan para incorporar estos cambios.':'Este borrador se guarda en este navegador hasta revisar el plan.'} Las herramientas de abajo editan el proyecto actual.</small>`}`
 raiz.hidden=false
 const t=raiz.querySelector('#texto-previsto')
 if(t)t.oninput=()=>editarTexto(t.value)
}
