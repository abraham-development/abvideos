import './marco.js'

const $=id=>document.getElementById(id)
const vistas=['entrar','crear']
const resultado=$('resultado')

function mostrar(id,enfocar){
 for(const v of vistas){
  $(v).hidden=v!==id
  $('tab-'+v).setAttribute('aria-selected',String(v===id))
  $('tab-'+v).tabIndex=v===id?0:-1
 }
 resultado.hidden=true
 document.title=(id==='crear'?'Crear cuenta':'Iniciar sesión')+' · ABVideos'
 if(enfocar)$('tab-'+id).focus()
}
const actual=()=>location.hash==='#crear'?'crear':'entrar'
function cambiar(id,enfocar){
 history.replaceState(null,'','#'+id)
 mostrar(id,enfocar)
}
if(document.body.dataset.servidor){
 const enlace=new URLSearchParams(location.hash.slice(1)).get('invitacion')
 const volver=new URLSearchParams(location.search).get('volver')
 history.replaceState(null,'','/acceso')
 window.addEventListener('hashchange',()=>{
  if(location.hash.startsWith('#invitacion='))location.reload()
 })
 document.querySelector('.selector').remove()
 const aviso=document.querySelector('.aviso-local')
 aviso.textContent='Acceso solo por invitación. Si olvidaste tu contraseña, pide un enlace nuevo al propietario.'
 const activar=$('crear'),entrar=$('entrar')
 for(const f of [activar,entrar]){
  f.removeAttribute('role')
  f.removeAttribute('aria-labelledby')
 }
 activar.querySelector('h1').textContent='Elige tu contraseña'
 activar.querySelector('button').textContent='Confirmar contraseña'
 activar.elements.correo.closest('label').remove()
 activar.elements.nombre.required=false
 activar.elements.nombre.placeholder='Si recuperas acceso, déjalo vacío'
 activar.hidden=!enlace
 entrar.hidden=!!enlace
 for(const f of [activar,entrar]){
  f.onsubmit=async e=>{
   e.preventDefault()
   const boton=f.querySelector('button'),campos=f.elements
   boton.disabled=true
   resultado.hidden=false
   resultado.textContent='Validando…'
   resultado.className=''
   try{
    const clave=campos.clave.value
    if(f===activar&&clave!==campos.repetir.value){resultado.textContent='Las contraseñas no coinciden.';return}
    const datos=f===activar?{enlace,nombre:campos.nombre.value.trim()||'Invitado',clave}:
     {correo:campos.correo.value,clave,recordar:campos.recordar.checked}
    const r=await fetch('/api/acceso/'+(f===activar?'activar':'entrar'),{
     method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(datos)})
    if(!r.ok){resultado.className='error';resultado.textContent=(await r.json()).error;return}
    f.reset()
    if(f===entrar){
     try{localStorage.setItem('abvideos.cierre',String(Date.now()))}catch{}
     return location.replace(/^\/(?:\?proyecto=[a-f0-9-]{36}|(?:medios|montajes)\/[a-f0-9-]{36}\.mp4)$/.test(volver)?volver:'/')
    }
    activar.hidden=true
    entrar.hidden=false
    resultado.textContent='Contraseña guardada. Inicia sesión con el correo de la invitación.'
    entrar.elements.correo.focus()
   }catch{resultado.textContent='No se pudo completar la solicitud.'}
   finally{boton.disabled=false}
  }
 }
}else{
for(const v of vistas){
 $('tab-'+v).onclick=()=>cambiar(v)
 $('tab-'+v).onkeydown=e=>{
  if(['ArrowLeft','ArrowRight'].includes(e.key))cambiar(vistas.find(x=>x!==v),true)
 }
 $(v).onsubmit=e=>{
  e.preventDefault()
  const f=e.target,distintas=v==='crear'&&f.elements.clave.value!==f.elements.repetir.value
  resultado.hidden=false
  resultado.className=distintas?'error':''
  if(distintas){
   resultado.textContent='Las contraseñas no coinciden.'
   return f.elements.repetir.focus()
  }
  for(const c of f.querySelectorAll('[type=password]'))c.value=''
  resultado.textContent=v==='crear'?
   'No se creó ninguna cuenta: el registro todavía no está conectado en esta versión local.':
   'No se inició sesión: el acceso con cuenta todavía no está conectado en esta versión local.'
 }
}
window.addEventListener('hashchange',()=>mostrar(actual()))
mostrar(actual())
}
window.ilustrar($('arte-principal'),{fondo:'dunas'})
for(const [i,fondo] of ['farol','barca','noche'].entries())
 window.ilustrar(document.querySelectorAll('.tira canvas')[i],{fondo,persona:false})
