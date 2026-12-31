const nombres={escenas:'Detectar cortes y color',silencios:'Encontrar silencios',transcribir:'Transcribir en español',separar:'Separar centro y ambiente',lluvia:'Lluvia',noche:'Noche',monocromo:'Blanco y negro'}
const efectos=['lluvia','noche','monocromo']
const guia={escenas:'cortes?|escenas?|planos?',silencios:'silencios?|pausas?',transcribir:'transcrib\\w*|transcripci[oó]n',separar:'separ\\w*',lluvia:'lluvia|llueva|llover',noche:'noche|anochezca',monocromo:'blanco y negro|monocromo'}
export function crearAnalisis({el,api,boton,esc,codigo,p,actualizarSaldo,seleccion,aplicado,ir}){
 let items=[],actual=null,timer,turno=0
 const area=()=>el('ed-analisis')
 const opciones=lista=>lista.map(k=>'<option value="'+k+'">'+nombres[k]+'</option>').join('')
 const html=`<details class="ed-analisis" id="ed-analisis">
  <summary>Análisis y variantes del tramo</summary>
  <div class="ed-acciones"><select id="ed-modo" aria-label="Tarea del intervalo">
   <optgroup label="Análisis">${opciones(Object.keys(nombres).slice(0,4))}</optgroup>
   <optgroup label="Efectos simulados">${opciones(efectos)}</optgroup></select>
   ${boton('edAnalizar','Analizar selección','tint','play')}</div>
  <small id="ed-estimacion"></small>
  <small id="ed-saldo"></small>
  <select aria-label="Resultados anteriores" id="ed-resultados" hidden></select>
  <div id="ed-resultado" aria-live="polite"></div>
 </details>`
 function estimar(){
  if(!area())return
  const modo=el('ed-modo').value,{inicio,fin}=seleccion(),s=Math.ceil((fin-inicio)/30)
  const visual=efectos.includes(modo)
  area().querySelector('[data-do=edAnalizar]').textContent=visual?'Preparar variante':'Analizar selección'
  const precio=modo==='transcribir'&&document.body.dataset.externa==='1'?'Transcripción externa · 5 créditos. Requiere presupuesto MCP.':visual?'Simulación local · hasta '+s+' créditos simulados. Descartar no devuelve el consumo.':'Procesamiento local · sin créditos.'
  el('ed-estimacion').textContent=codigo(inicio)+' – '+codigo(fin)+' · '+(s>60?'Selecciona hasta 60 segundos.':precio)
 }
 function mostrar(){
  if(!area())return
  const sel=el('ed-resultados'),out=el('ed-resultado')
  const r=items.find(x=>x.trabajo===actual)??items[0]
  sel.hidden=!r
  if(!r){out.innerHTML='';return}
  actual=r.trabajo
  sel.innerHTML=items.map(x=>'<option value="'+x.trabajo+'">'+nombres[x.modo]+' · '+codigo(x.inicio)+' – '+codigo(x.fin)+' · v'+x.revision+' · '+x.estado+'</option>').join('')
  sel.value=actual
  const {resultado:z,estado,costo}=r
  if(estado!=='listo'){
   out.textContent=estado==='fallido'?(r.modo==='transcribir'?'No se pudo transcribir. Revisa el estado con el administrador antes de repetir.':'No se pudo procesar. Revisa el material y el presupuesto.') :
    ['espera','procesando'].includes(estado)?(r.modo==='transcribir'&&document.body.dataset.externa==='1'?'Transcribiendo · 5 créditos reservados.':'Procesando el tramo · '+costo+' créditos simulados reservados.'):'Resultado '+estado+'.'
   return
  }
  const vigente=r.revision===p().revision
  const intervalo=(a,b,t)=>boton('edIrResultado',t,'secondary','',a+'-'+b)
  let cuerpo=vigente?'':'<p>El montaje cambió. Este resultado pertenece a una versión anterior.</p>'
  if(z.cortes){
   cuerpo+='<p>Luminosidad media '+z.luminosidad+' % · RGB '+z.color.join(', ')+' · '+z.cortes.length+' posibles cortes</p>'
   cuerpo+=z.cortes.map(c=>intervalo(Math.max(r.inicio,c-15),Math.min(c+15,r.fin),codigo(c))).join(' ')
  }
  if(z.silencios)cuerpo+='<p>'+z.silencios.length+' silencios de al menos 0,4 s en la mezcla.</p>'+z.silencios.map(x=>intervalo(x.inicio,x.fin,codigo(x.inicio)+' – '+codigo(x.fin))).join(' ')
  if(z.frases)cuerpo+='<p>Transcripción automática · revisa el texto y los tiempos antes de insertarlos.</p>'+(z.frases.map(x=>'<p>'+codigo(x.inicio)+' · '+esc(x.texto)+'</p>').join('')||'No se reconocieron frases.')
  if(z.separado)cuerpo+='<p>Separación estéreo aproximada. El centro puede incluir música y en mono los lados quedan en silencio.</p>'+['centro','lados'].map(k=>'<label>'+k+'<audio controls preload="none" src="'+r[k]+'"></audio></label>').join('')
  if(z.variante)cuerpo+='<p>Efecto simulado · '+costo+' créditos simulados consumidos</p><div class="ed-comparar">'+['original','variante'].map(k=>'<figure><figcaption>'+(k==='original'?'Original':nombres[r.modo])+'</figcaption><video playsinline controls preload="auto" aria-label="'+(k==='original'?'Original':'Variante')+'" src="'+r[k]+'"></video></figure>').join('')+'</div><button type="button" id="ed-comparar" class="secondary">Reproducir juntos</button>'
  if(z.variante||z.frases?.length)cuerpo+='<div class="ed-acciones">'+(vigente?boton('edAceptarResultado',z.variante?'Aplicar variante':'Insertar subtítulos','primary','check',actual):'')+boton('edDescartarResultado','Descartar','secondary','',actual)+'</div>'
  out.innerHTML=cuerpo
  if(z.variante){
   const [a,b]=out.querySelectorAll('video'),btn=el('ed-comparar')
   const parar=()=>{a.pause();b.pause();btn.textContent='Reproducir juntos'}
   btn.onclick=async()=>{
    if(!a.paused||!b.paused){parar();return}
    a.currentTime=b.currentTime=0
    b.muted=true
    btn.textContent='Pausar ambos'
    try{await Promise.all([a.play(),b.play()])}catch{parar()}
   }
   a.onended=b.onended=parar
  }
  if(!vigente)for(const b of out.querySelectorAll('[data-do=edIrResultado]'))b.disabled=true
 }
 async function cargar(){
  clearTimeout(timer)
  const turnoActual=++turno,raiz=area(),id=p().proyecto
  if(!raiz)return
  const r=await api('resultados-tramo',{proyecto:id})
  if(turnoActual!==turno||area()!==raiz||p()?.proyecto!==id)return
  items=r.items
  actualizarSaldo(r.saldo)
  el('ed-saldo').textContent='Saldo · '+r.saldo.disponible+' disponibles · '+r.saldo.reservado+' reservados · '+r.saldo.consumido+' consumidos'
  mostrar()
  if(items.some(x=>['espera','procesando'].includes(x.estado)))timer=setTimeout(()=>{
   if(raiz.isConnected&&area()===raiz&&p()?.proyecto===id)cargar().catch(()=>{el('ed-resultado').textContent='Vuelve a abrir el análisis para consultar el resultado.'})
  },900)
 }
 function conectar(){
  if(!area())return
  el('ed-modo').onchange=estimar
  el('ed-resultados').onchange=e=>{actual=e.target.value;mostrar()}
  area().ontoggle=()=>{if(area()?.open)cargar().catch(()=>{})}
  estimar()
 }
 function sugerir(texto){
  const modo=Object.keys(guia).find(k=>new RegExp('\\b(?:'+guia[k]+')\\b','i').test(texto))
  if(!modo||!area())return
  el('ed-modo').value=modo
  area().open=true
  estimar()
 }
 async function resolver(trabajo,accion){
  const {proyecto,revision}=p()
  const r=await api('resolver-tramo',{proyecto,revision,trabajo,accion})
  if(r.aplicado)aplicado(r.proyecto,revision)
  await cargar()
 }
 return {html,conectar,estimar,sugerir,cargar,acciones:{
  async edAnalizar(){
   const {proyecto,revision}=p(),{inicio,fin}=seleccion(),modo=el('ed-modo').value
   const confirmarEnvio=modo==='transcribir'&&document.body.dataset.externa==='1'
   if(confirmarEnvio&&!confirm('¿Enviar el audio del intervalo a un servicio externo por 5 créditos? Revisa los tiempos aproximados antes de aplicar.'))return
   const r=await api('analizar-tramo',{proyecto,revision,inicio,fin,modo,confirmarEnvio,tope:Math.ceil((fin-inicio)/30)})
   actual=r.trabajo
   await cargar()
  },
  edIrResultado:id=>ir(...id.split('-').map(Number)),
  edAceptarResultado:id=>resolver(id,'aplicar'),
  edDescartarResultado:id=>resolver(id,'descartar')
 }}
}
