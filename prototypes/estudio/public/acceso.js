import './marco.js'

// Pantalla de acceso sin servicio de cuentas: valida en el navegador y no envía ni guarda nada.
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
window.ilustrar($('arte-principal'),{fondo:'dunas'})
for(const [i,fondo] of ['farol','barca','noche'].entries())
 window.ilustrar(document.querySelectorAll('.tira canvas')[i],{fondo,persona:false})
