import {icon} from './iconos.js'

const fecha=t=>t?new Date(t).toLocaleString('es-PE',{timeZone:'America/Lima',dateStyle:'short',timeStyle:'short'}):'Sin uso'

export const agentes=[
 {
  id:'claude',
  nombre:'Claude Code',
  descripcion:'Usa .mcp.json o claude mcp add.',
  boton:'Conectar Claude Code',
  destino:'/cuenta?agente=claude#mcp',
  icono:'claude',
  ejemploToken:'Por ejemplo, Claude Code de mi PC'
 },
 {
  id:'codex',
  nombre:'Codex',
  descripcion:'Usa ~/.codex/config.toml con tu token.',
  boton:'Conectar Codex',
  destino:'/cuenta?agente=codex#mcp',
  icono:'codex',
  ejemploToken:'Por ejemplo, Codex de mi PC'
 }
]

export function leerAgente(hash='',search=''){
 const porQuery=new URLSearchParams(search).get('agente')
 if(agentes.some(a=>a.id===porQuery))return porQuery
 const coincidencia=String(hash).match(/^#mcp-(claude|codex)$/)
 return coincidencia?coincidencia[1]:''
}

export function configuracionAgente(direccion){
 const claudeCfg={type:'http',url:direccion,headers:{Authorization:'Bearer ${ABVIDEOS_TOKEN}'}}
 return {
  claudeComando:"claude mcp add-json --scope local abvideos '"+JSON.stringify(claudeCfg)+"'",
  claudeJson:JSON.stringify({mcpServers:{abvideos:claudeCfg}},null,2),
  codexToml:'[mcp_servers.abvideos]\nurl = '+JSON.stringify(direccion)+'\nbearer_token_env_var = "ABVIDEOS_TOKEN"'
 }
}

export function tarjetasAgentes(){
 return '<div class="agentes-inicio" role="group" aria-label="Elige un agente para conectar">'+agentes.map(a=>`<article class="tarjeta-agente" data-agente="${a.id}">
  <span class="icono-agente icono-${a.id}" aria-hidden="true">${icon(a.icono,22)}</span>
  <h2>${a.nombre}</h2>
  <p>${a.descripcion}</p>
  <a class="btn primary" href="${a.destino}">${a.boton}</a>
 </article>`).join('')+'</div>'
}

async function tokens(datos){
 const r=await fetch('/api/acceso/tokens',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(datos)})
 const d=await r.json()
 if(!r.ok)throw Error(d.error)
 return d
}

export function mostrarConexion(contenido,direccion,opciones={}){
 const inicial=agentes.some(a=>a.id===opciones.agente)?opciones.agente:'claude'
 const cfg=configuracionAgente(direccion)
 contenido.innerHTML=`<section class="box block conexion-mcp">
 <h2>Conectar un agente</h2>
 <label>Dirección MCP<input readonly id="direccionMcp"></label>
 <p>Pídele a Claude Code o Codex que cree un video y te dé el enlace al Editor. Para editar un proyecto existente, ábrelo y usa MCP → Compartir este proyecto.</p>
 <form method="post">
  <label>Nombre del token<input name="nombre" required maxlength="60" placeholder="Por ejemplo, Claude Code de mi PC"></label>
  <label>Vigencia<select name="dias"><option>7</option><option selected>30</option><option>90</option></select> días</label>
  <button class="primary">Crear token</button>
 </form>
 <div class="token-nuevo" hidden>
  <label>Token nuevo<input readonly autocomplete="off"></label>
  <p>Copia este token ahora. Se muestra una sola vez.</p>
  <button type="button" class="secondary">Copiar token</button>
  <button type="button" class="secondary">Ocultar token</button>
 </div>
 <p class="mcp-aviso" role="status"></p>
 <div class="tokens-activos"></div>
 </section>
 <section class="box block conexion-mcp" id="config-cliente">
 <h2>Configura tu cliente</h2>
 <div class="tabs-agente" role="tablist" aria-label="Cliente MCP">
  ${agentes.map(a=>`<button type="button" role="tab" id="tab-${a.id}" data-agente="${a.id}" aria-controls="panel-${a.id}" aria-selected="false">${icon(a.icono,17)}${a.nombre}</button>`).join('')}
 </div>
 <div class="panel-agente" id="panel-claude" role="tabpanel" aria-labelledby="tab-claude" hidden>
  <p>Define <code>ABVIDEOS_TOKEN</code> en tu entorno local para no guardar el secreto en el historial ni en texto plano. Puedes registrarlo con <code>claude mcp add</code>:</p>
  <pre id="configClaude"></pre>
  <p>O añadirlo en <code>.mcp.json</code> de tu proyecto:</p>
  <pre id="configClaudeJson"></pre>
 </div>
 <div class="panel-agente" id="panel-codex" role="tabpanel" aria-labelledby="tab-codex" hidden>
  <p>Define <code>ABVIDEOS_TOKEN</code> en el entorno local de Codex y añade esto a <code>~/.codex/config.toml</code>:</p>
  <pre id="configCodex"></pre>
 </div>
 <p><a class="btn secondary" href="/cuenta/SKILL.md" download="SKILL.md">Descargar SKILL.md</a></p>
 </section>`
 const por=selector=>contenido.querySelector(selector)
 const panel=por('.conexion-mcp'),f=por('form'),salida=por('.token-nuevo')
 const campo=salida.querySelector('input'),aviso=por('.mcp-aviso'),lista=por('.tokens-activos')
 por('#direccionMcp').value=direccion
 por('#configCodex').textContent=cfg.codexToml
 por('#configClaude').textContent=cfg.claudeComando
 por('#configClaudeJson').textContent=cfg.claudeJson
 const tabs=[...contenido.querySelectorAll('.tabs-agente [role=tab]')]
 function seleccionarAgente(elegido,{enfocar=false,notificar=false}={}){
  const actual=agentes.find(a=>a.id===elegido)||agentes[0]
  for(const tab of tabs){
   const activo=tab.dataset.agente===actual.id
   tab.setAttribute('aria-selected',String(activo))
   tab.tabIndex=activo?0:-1
   por('#panel-'+tab.dataset.agente).hidden=!activo
  }
  f.elements.nombre.placeholder=actual.ejemploToken
  if(enfocar)por('#tab-'+actual.id).focus()
  if(notificar&&opciones.alCambiarAgente)opciones.alCambiarAgente(actual.id)
 }
 for(const tab of tabs){
  tab.onclick=()=>seleccionarAgente(tab.dataset.agente,{notificar:true})
  tab.onkeydown=e=>{
   if(!['ArrowLeft','ArrowRight','Home','End'].includes(e.key))return
   e.preventDefault()
   const idx=tabs.indexOf(tab)
   const siguiente=e.key==='Home'?0:e.key==='End'?tabs.length-1:(idx+(e.key==='ArrowRight'?1:-1)+tabs.length)%tabs.length
   seleccionarAgente(tabs[siguiente].dataset.agente,{enfocar:true,notificar:true})
  }
 }
 seleccionarAgente(inicial)
 let ocupado=false
 function ocultar(){campo.value='';salida.hidden=true}
 const [copiar,cerrar]=salida.querySelectorAll('button')
 copiar.onclick=async()=>{
  try{await navigator.clipboard.writeText(campo.value);aviso.textContent='Token copiado.'}
  catch{campo.select();aviso.textContent='Copia el token seleccionado.'}
 }
 cerrar.onclick=()=>{ocultar();f.elements.nombre.focus()}
 async function actualizar(accion){
  if(ocupado)return
  ocupado=true
  panel.setAttribute('aria-busy','true')
  aviso.textContent=''
  try{
   if(accion)await accion()
   const {tokens:activos}=await tokens({accion:'listar'})
   lista.replaceChildren()
   if(!activos.length)lista.textContent='Aún no hay tokens activos.'
   for(const t of activos){
    const fila=document.createElement('article'),nombre=document.createElement('b')
    const detalle=document.createElement('p'),revocar=document.createElement('button')
    nombre.textContent=t.nombre
    detalle.textContent='Último uso: '+fecha(t.usado)+' · Vence: '+fecha(t.vence)
    revocar.className='secondary'
    revocar.type='button'
    revocar.textContent='Revocar'
    revocar.setAttribute('aria-label','Revocar token '+t.nombre)
    revocar.onclick=()=>actualizar(async()=>{
     await tokens({accion:'revocar',id:t.id})
     ocultar()
     aviso.textContent='Token revocado.'
    })
    fila.append(nombre,detalle,revocar)
    lista.append(fila)
   }
  }catch(e){aviso.textContent=e.message}
  finally{ocupado=false;panel.removeAttribute('aria-busy')}
 }
 f.onsubmit=e=>{
  e.preventDefault()
  actualizar(async()=>{
   const {token}=await tokens({accion:'crear',nombre:f.elements.nombre.value,dias:+f.elements.dias.value})
   campo.value=token
   salida.hidden=false
   f.reset()
   campo.focus()
  })
 }
 actualizar()
}
