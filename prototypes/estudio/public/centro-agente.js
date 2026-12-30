import {presetsEstilo} from './plantillas.js'
import {ilustracion} from './estilos-vista.js'

const nombresPaso={
 formato:'Formato',estilo:'Estilo',duracion:'Duración',publico:'Público',
 objetivo:'Objetivo',voz:'Voz',guion:'Guion',personajes:'Personajes',
 plan:'Plan',escenas:'Escenas',editor:'Editor',otro:'Decisión'
}
const nombresVista={agente:'Agente',escenas:'Escenas',guion:'Guion',personajes:'Personajes',audio:'Audio',editor:'Editor'}
const duracionesRapidas=[1,3,5,10,20,30]

function progresoProyecto(p){
 const c=p.contexto||{},f=c.ficha||{}
 const tieneGuion=p.escenas.some(s=>s.frases?.some(x=>x.trim()))
 const tienePersonajes=(c.personajes?.length||0)>0
 const tieneEscenas=p.escenas.length>1||(p.escenas[0]?.descripcion||'').trim().length>0
 const tieneMontaje=!!c.montaje?.pistas?.some(x=>x.clips?.length)
 return [
  {id:'formato',nombre:'Formato y estilo',listo:!!(f.formato||f.estilo||f.presetEstilo),vista:'agente',detalle:f.formato?`${f.formato}${f.duracion?' · '+f.duracion+' min':''}`:'Pendiente'},
  {id:'guion',nombre:'Guion',listo:tieneGuion,vista:'guion',detalle:tieneGuion?`${p.escenas.length} clips con texto`:'Pendiente'},
  {id:'personajes',nombre:'Personajes',listo:tienePersonajes,vista:'personajes',detalle:tienePersonajes?`${c.personajes.length} fichas`:'Opcional'},
  {id:'escenas',nombre:'Escenas',listo:tieneEscenas,vista:'escenas',detalle:tieneEscenas?`${p.escenas.length} clips`:'Pendiente'},
  {id:'audio',nombre:'Audio',listo:c.ritmo!==undefined||c.musica!==undefined,vista:'audio',detalle:f.voz==='ninguna'?'Sin voz':'Configurado'},
  {id:'editor',nombre:'Editor',listo:tieneMontaje,vista:'editor',detalle:tieneMontaje?'Montaje listo':'Sin montaje'}
 ]
}

function tarjetaDecision(dec,{esc,icon}){
 if(!dec){
  return `<section class="tarjeta-externa vacia" id="decision-agente" aria-live="polite">
   <span class="etiqueta-paso">Esperando a tu agente</span>
   <h3>Tu agente externo dirige este estudio</h3>
   <p>Abre Codex o Claude Code en tu carpeta local y pídele que trabaje en este proyecto. Cuando tu agente necesite que elijas formato, estilo, duración o apruebes un paso, aparecerá aquí una tarjeta para responder con un clic.</p>
  </section>`
 }
 const q=dec.pregunta||{}
 const paso=nombresPaso[dec.paso]||'Decisión'
 if(dec.estado==='respondida'){
  const resp=dec.respuesta||{}
  const resumen=resp.etiqueta||String(resp.valor??'')||resp.nota
  return `<section class="tarjeta-externa respondida" id="decision-agente" aria-live="polite">
   <span class="etiqueta-paso">Respuesta enviada · ${esc(paso)}</span>
   <h3>${esc(q.titulo||'Decisión respondida')}</h3>
   <p class="respuesta-usuario"><strong>Tu respuesta:</strong> ${esc(resumen.length>240?resumen.slice(0,237)+'…':resumen)}</p>
   ${resp.nota&&resp.etiqueta?`<p class="nota">Nota: ${esc(resp.nota)}</p>`:''}
   <p class="espera-agente">Esperando el siguiente paso de tu agente externo (Codex / Claude Code)…</p>
  </section>`
 }
 let control=''
 if(q.tipo==='opciones'||q.tipo==='estilos'){
  const estilos=q.tipo==='estilos'
  const opciones=q.opciones?.length?q.opciones:Object.entries(presetsEstilo).map(([id,x])=>({id,titulo:x.nombre,detalle:x.descripcion}))
  control=`<div class="chips ${estilos?'chips-estilos':''}" role="group" aria-label="${esc(q.titulo)}">
   ${opciones.map(o=>`<button type="button" class="chip ${o.sugerida?'sugerida':''}" data-dec-opcion="${esc(o.id)}" data-dec-etiqueta="${esc(o.titulo)}">
    ${estilos&&presetsEstilo[o.id]?`<div class="mini-ilustracion">${ilustracion(o.id==='cinematografico'?'general':o.id==='biblico'?'biblica':o.id,icon)}</div>`:''}
    <strong>${esc(o.titulo)}${o.sugerida?' <em>Recomendado</em>':''}</strong>
    ${o.detalle?`<small>${esc(o.detalle)}</small>`:''}
   </button>`).join('')}
  </div>
  <div class="nota-opcional">
   <input type="text" id="dec-nota" maxlength="500" placeholder="Opcional: agrega un comentario o escribe tu propia opción…" aria-label="Comentario opcional">
   <button type="button" class="secondary" id="dec-enviar-nota">Enviar texto</button>
  </div>`
 }else if(q.tipo==='numero'){
  const min=q.minimo??1,max=q.maximo??60
  control=`${dec.paso==='duracion'?`<div class="chips-linea" role="group" aria-label="Duraciones rápidas">
   ${duracionesRapidas.filter(n=>n>=min&&n<=max).map(n=>`<button type="button" class="chip-rapido" data-dec-opcion="${n}" data-dec-etiqueta="${n} min">${n} min</button>`).join('')}
  </div>`:''}
  <form id="form-dec" class="campo-chat">
   <label>Valor (${min}–${max})<input type="number" id="dec-valor" min="${min}" max="${max}" step="1" value="${Math.min(max,Math.max(min,5))}" required></label>
   <button type="submit" class="primary">Enviar respuesta ${icon('der',16)}</button>
  </form>`
 }else if(q.tipo==='texto'){
  const maxLen=dec.paso==='guion'?60000:2800
  control=`<form id="form-dec" class="campo-texto-dec">
   <textarea id="dec-valor" rows="${dec.paso==='guion'?7:3}" maxlength="${maxLen}" placeholder="Escribe o pega tu respuesta aquí…" required></textarea>
   <div class="acciones"><button type="submit" class="primary">Enviar respuesta al agente ${icon('der',16)}</button></div>
  </form>`
 }else{
  control=`<div class="acciones">
   <button type="button" class="primary" data-dec-opcion="aprobar" data-dec-etiqueta="Aprobado">${icon('check',16)}Aprobar y continuar</button>
   <button type="button" class="secondary" data-dec-opcion="cambios" data-dec-etiqueta="Pedir cambios">Pedir cambios</button>
  </div>
  <div class="nota-opcional">
   <input type="text" id="dec-nota" maxlength="1000" placeholder="Si pides cambios, indica qué ajustar…" aria-label="Detalle del cambio">
  </div>`
 }
 const irVista=q.vista&&q.vista!=='agente'?`<button type="button" class="link" data-do="${esc(q.vista)}">Revisar en ${esc(nombresVista[q.vista]||q.vista)} →</button>`:''
 return `<section class="tarjeta-externa pendiente" id="decision-agente" data-decision="${esc(dec.decision)}" aria-live="polite">
  <div class="cab-tarjeta">
   <span class="etiqueta-paso">Tu agente pregunta · ${esc(paso)}</span>
   ${irVista}
  </div>
  <h3>${esc(q.titulo||'Tu agente necesita una decisión')}</h3>
  ${q.mensaje?`<p class="mensaje-dec">${esc(q.mensaje)}</p>`:''}
  ${control}
  <p class="error" id="error-dec" role="alert" hidden></p>
 </section>`
}

export function renderCentroAgente(raiz,{proyecto,estado,esc,icon,api,notificar,refrescarEstado}){
 const p=proyecto()
 const est=estado||{presupuesto:{compartido:false,pausa:'',solicitado:false,saldo:0,limite:null,consumido:0,reservado:0},trabajos:[],decision:null,pedidosPendientes:[]}
 const pre=est.presupuesto||{}
 const compartido=!!pre.compartido
 const trabajoActivo=est.trabajos?.find(t=>['espera','montaje'].includes(t.estado))
 const estadoTexto=!compartido?'Proyecto privado (MCP desactivado)':pre.pausa?'Agente en pausa':trabajoActivo?`${trabajoActivo.fase} · ${trabajoActivo.avance}%`:'Listo para Codex / Claude Code'
 const promptArranque=`Usa el MCP abvideos y la guía de skills/abvideos-director/SKILL.md. Abre el proyecto "${p.titulo}" (id: ${p.proyecto}) y guíame paso a paso desde el formato usando pedir_decision para que yo responda en la web.`
 const pasos=progresoProyecto(p)
 const pedidos=est.pedidosPendientes||[]

 raiz.innerHTML=`<div class="centro-externo">
  <section class="panel-conexion" aria-label="Conexión con agente externo">
   <div class="cab-centro">
    <div>
     <span class="insignia-modo ${compartido?'activo':''}">${icon('magia',15)}Extensión visual · MCP y CLI</span>
     <h2>${esc(p.titulo)}</h2>
     <p class="estado-linea" id="estado-agente-externo">${esc(estadoTexto)}</p>
    </div>
    <div class="acciones-centro">
     ${!compartido
      ?`<button type="button" class="primary" id="activar-mcp">Conectar con Codex / Claude Code</button>`
      :`<button type="button" class="secondary" id="pausar-mcp">${pre.pausa?'Reanudar agente':'Pausar agente'}</button>
        <button type="button" class="secondary" data-do="conexion">Créditos y control</button>`}
    </div>
   </div>
   <details class="config-externa" ${compartido?'':'open'}>
    <summary>Cómo conectar Codex o Claude Code a este proyecto</summary>
    <div class="guia-conectar">
     <p>Trabaja desde tu carpeta local con Codex o Claude Code. ABVideos recibe los cambios por MCP o CLI y actualiza Escenas, Guion, Personajes, Audio y Editor en vivo.</p>
     <div class="bloque-copia">
      <label>1. Prompt inicial para tu agente</label>
      <pre id="prompt-arranque">${esc(promptArranque)}</pre>
      <button type="button" class="secondary" data-copiar="#prompt-arranque">Copiar prompt</button>
     </div>
     <div class="bloque-copia">
      <label>2. Inicializar carpeta local por CLI (crea .mcp.json, .codex/config.toml y SKILL.md)</label>
      <pre id="cmd-cli">node prototypes/cli/abvideos.mjs init .</pre>
      <button type="button" class="secondary" data-copiar="#cmd-cli">Copiar comando</button>
     </div>
    </div>
   </details>
  </section>

  ${tarjetaDecision(est.decision,{esc,icon})}

  <section class="mapa-video" aria-label="Avance del video">
   <div class="cab-mapa">
    <h3>Mapa del video</h3>
    <small>Cada sección se sincroniza en vivo con tu agente y también puedes editarla a mano.</small>
   </div>
   <div class="cuadricula-pasos">
    ${pasos.map((x,i)=>`<button type="button" class="tarjeta-paso ${x.listo?'listo':''}" data-do="${x.vista}">
     <span class="num-paso">${x.listo?'✓':i+1}</span>
     <strong>${esc(x.nombre)}</strong>
     <small>${esc(x.detalle)}</small>
    </button>`).join('')}
   </div>
  </section>

  ${pedidos.length?`<section class="bandeja-pedidos" aria-label="Pedidos enviados a tu agente">
   <div class="cab-mapa"><h3>Pedidos pendientes para tu agente (${pedidos.length})</h3><small>Tu agente los lee con <code>leer_pedidos_usuario</code>.</small></div>
   <ul>${pedidos.map(x=>`<li>
    <div><strong>${esc(nombresVista[x.seccion]||x.seccion)}</strong> · ${esc(x.mensaje)}</div>
    <button type="button" class="link" data-descartar-pedido="${esc(x.pedido)}">Descartar</button>
   </li>`).join('')}</ul>
  </section>`:''}
 </div>`

 const activar=raiz.querySelector('#activar-mcp')
 if(activar)activar.onclick=async()=>{
  activar.disabled=true
  try{
   const nuevo=await api('control-produccion',{proyecto:p.proyecto,revision:p.revision,accion:'compartir'})
   refrescarEstado(nuevo)
   notificar('Proyecto compartido. Codex y Claude Code ya pueden conectarse por MCP y CLI.')
  }catch(e){notificar(e.message)}
  finally{activar.disabled=false}
 }
 const pausar=raiz.querySelector('#pausar-mcp')
 if(pausar)pausar.onclick=async()=>{
  pausar.disabled=true
  try{
   const accion=pre.pausa?'continuar':'pausar'
   const nuevo=await api('control-produccion',{proyecto:p.proyecto,revision:est.revision||p.revision,accion})
   refrescarEstado(nuevo)
   notificar(accion==='pausar'?'Agente en pausa':'Agente reanudado')
  }catch(e){notificar(e.message)}
  finally{pausar.disabled=false}
 }
 for(const b of raiz.querySelectorAll('[data-copiar]'))b.onclick=async()=>{
  const txt=raiz.querySelector(b.dataset.copiar)?.textContent||''
  try{await navigator.clipboard.writeText(txt);notificar('Copiado al portapapeles')}
  catch{notificar('No se pudo copiar automáticamente; selecciona el texto.')}
 }
 for(const b of raiz.querySelectorAll('[data-descartar-pedido]'))b.onclick=async()=>{
  b.disabled=true
  try{
   const nuevo=await api('descartar-pedido-agente',{proyecto:p.proyecto,pedido:b.dataset.descartarPedido})
   refrescarEstado(nuevo)
  }catch(e){notificar(e.message);b.disabled=false}
 }

 enlazarDecision(raiz,p,api,refrescarEstado,notificar)
}

export function decisionEditor(raiz,dec,p,api,refrescarEstado,notificar,esc,icon){
 if(raiz.querySelector('[data-decision]')?.dataset.decision===dec.decision)return
 raiz.innerHTML=tarjetaDecision({...dec,pregunta:{...dec.pregunta,vista:''}},{esc,icon})
 enlazarDecision(raiz,p,api,refrescarEstado,notificar)
}

function enlazarDecision(raiz,p,api,refrescarEstado,notificar){
 const tarjeta=raiz.querySelector('#decision-agente[data-decision]')
 if(tarjeta){
  const decId=tarjeta.dataset.decision
  const errEl=tarjeta.querySelector('#error-dec')
  async function enviarRespuesta(valor,etiqueta,nota=''){
   errEl.hidden=true
   for(const b of tarjeta.querySelectorAll('button'))b.disabled=true
   try{
    const nuevo=await api('responder-decision',{proyecto:p.proyecto,decision:decId,valor,etiqueta,nota})
    refrescarEstado(nuevo)
    notificar('Respuesta enviada a tu agente.')
   }catch(e){
    errEl.textContent=e.message;errEl.hidden=false
    for(const b of tarjeta.querySelectorAll('button'))b.disabled=false
   }
  }
  for(const b of tarjeta.querySelectorAll('[data-dec-opcion]'))b.onclick=()=>{
   const nota=tarjeta.querySelector('#dec-nota')?.value?.trim()||''
   enviarRespuesta(b.dataset.decOpcion,b.dataset.decEtiqueta,nota)
  }
  const btnNota=tarjeta.querySelector('#dec-enviar-nota')
  if(btnNota)btnNota.onclick=()=>{
   const nota=tarjeta.querySelector('#dec-nota')?.value?.trim()||''
   if(!nota){errEl.textContent='Escribe tu respuesta antes de enviar.';errEl.hidden=false;return}
   enviarRespuesta(nota,nota,'')
  }
  const formDec=tarjeta.querySelector('#form-dec')
  if(formDec)formDec.onsubmit=e=>{
   e.preventDefault()
   const inp=tarjeta.querySelector('#dec-valor')
   if(!inp.reportValidity())return
   const v=inp.type==='number'?Number(inp.value):inp.value.trim()
   enviarRespuesta(v,inp.type==='number'?v+' min':v,'')
  }
 }
}
