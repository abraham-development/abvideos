const fecha=t=>t?new Date(t).toLocaleString('es-PE',{timeZone:'America/Lima',dateStyle:'short',timeStyle:'short'}):'Sin uso'

async function tokens(datos){
 const r=await fetch('/api/acceso/tokens',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(datos)})
 const d=await r.json()
 if(!r.ok)throw Error(d.error)
 return d
}

export function mostrarConexion(contenido,direccion){
 contenido.innerHTML=`<section class="box block conexion-mcp">
 <h2>Conectar un agente</h2>
 <label>Dirección MCP<input readonly id="direccionMcp"></label>
 <p>Pídele a Codex o Claude Code que cree un video y te dé el enlace al Editor. Para editar un proyecto existente, ábrelo y usa MCP → Compartir este proyecto.</p>
 <form method="post">
  <label>Nombre del token<input name="nombre" required maxlength="60" placeholder="Por ejemplo, Codex de mi PC"></label>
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
 <section class="box block conexion-mcp">
 <h2>Configura tu cliente</h2>
 <details><summary>Codex</summary><p>Define <code>ABVIDEOS_TOKEN</code> en el entorno local de Codex y añade esto a su <code>config.toml</code>.</p><pre id="configCodex"></pre></details>
 <details><summary>Claude Code</summary><p>Define <code>ABVIDEOS_TOKEN</code> en tu entorno local para no guardar el secreto en el historial ni en texto plano. Puedes registrarlo por comando:</p><pre id="configClaude"></pre><p>O en <code>.mcp.json</code> del proyecto:</p><pre id="configClaudeJson"></pre></details>
 <p><a class="btn secondary" href="/cuenta/SKILL.md" download="SKILL.md">Descargar SKILL.md</a></p>
 </section>`
 const por=selector=>contenido.querySelector(selector)
 const panel=por('.conexion-mcp'),f=por('form'),salida=por('.token-nuevo')
 const campo=salida.querySelector('input'),aviso=por('.mcp-aviso'),lista=por('.tokens-activos')
 const claudeCfg={type:'http',url:direccion,headers:{Authorization:'Bearer ${ABVIDEOS_TOKEN}'}}
 por('#direccionMcp').value=direccion
 por('#configCodex').textContent='[mcp_servers.abvideos]\nurl = '+JSON.stringify(direccion)+'\nbearer_token_env_var = "ABVIDEOS_TOKEN"'
 por('#configClaude').textContent="claude mcp add-json --scope local abvideos '"+JSON.stringify(claudeCfg)+"'"
 por('#configClaudeJson').textContent=JSON.stringify({mcpServers:{abvideos:claudeCfg}},null,2)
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
