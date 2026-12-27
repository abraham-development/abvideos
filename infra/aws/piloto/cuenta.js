import {cliente} from './sesion.js?v=20261227b'
import {administracion} from './invitados.js?v=20261227b'
import {iniciar} from './plan.js'
const el=id=>document.getElementById(id)
const mensaje=t=>{el('mensaje').textContent=t}
let api,modo='entrar',espera=0,ocupado=false
const correo=()=>el('correo').value.trim()
function pantalla(m){
 modo=m
 const entrada=m==='entrar',codigo=m==='codigo'
 el('recordar').hidden=!entrada
 el('titulo').textContent=entrada?'Entra a tu estudio':codigo?'Revisa tu correo':m==='activar'?'Activa tu invitación':'Recupera tu cuenta'
 el('ayuda').textContent=entrada?'Acceso exclusivo para cuentas invitadas.':codigo?
  'Si el correo tiene una invitación, recibirás un código válido por 10 minutos. Elige una contraseña de al menos 12 caracteres.':
  'Escribe el correo de tu invitación para solicitar un código de un solo uso.'
 el('correo').readOnly=codigo
 el('grupoCodigo').hidden=el('codigo').disabled=!codigo
 el('grupoClave').hidden=el('clave').disabled=!(entrada||codigo)
 el('grupoRepetir').hidden=el('repetir').disabled=!codigo
 for(const id of ['clave','repetir','codigo'])el(id).value=''
 el('clave').minLength=codigo?12:1
 el('clave').autocomplete=codigo?'new-password':'current-password'
 el('rotulo').textContent=codigo?'Nueva contraseña':'Contraseña'
 el('enviar').textContent=entrada?'Iniciar sesión':codigo?'Confirmar contraseña':'Enviar código'
 el('activar').hidden=el('recuperar').hidden=!entrada
 el('volver').hidden=entrada
 el('reenviar').hidden=!codigo
 mensaje('')
 el(codigo?'codigo':'correo').focus()
}
async function ejecutar(fn){
 if(ocupado||!api)return
 ocupado=true
 const botones=[...document.querySelectorAll('button:not(:disabled)')]
 botones.forEach(b=>b.disabled=true)
 mensaje('Un momento…')
 try{await fn()}catch(e){
  mensaje(e.estado===429?'Demasiados intentos. Espera un minuto.':
   !e.estado?'No se pudo conectar con el servicio. Revisa tu conexión.':
   modo==='codigo'?'No pudimos confirmar el código. Revisa los datos o solicita otro código.':
   modo==='entrar'?'No pudimos iniciar sesión. Revisa el correo y la contraseña.':'No se completó la solicitud. Inténtalo más tarde.')
 }finally{ocupado=false;botones.forEach(b=>b.disabled=false)}
}
async function solicitar(){
 if(Date.now()<espera){mensaje('Espera un minuto antes de pedir otro código.');return}
 await api.solicitarCodigo(correo())
 espera=Date.now()+60000
 pantalla('codigo')
}
function abrir(ficha){
 el('biblioteca').hidden=true
 mensaje('')
 iniciar(el('estudio'),api.guardar,ficha)
}
async function listar(){
 el('admin').hidden=true
 el('biblioteca').hidden=false
 el('estudio').hidden=true
 const lista=el('lista')
 lista.replaceChildren()
 if(el('gestionar').hidden){
  const [perfil]=await api.invitados()
  el('saldo').hidden=false
  el('saldo').textContent=perfil?Number(perfil.saldo).toLocaleString('es-PE')+' créditos disponibles':'Invitación pendiente'
  if(!perfil||perfil.pausado){
   el('biblioteca').hidden=true
   mensaje('El acceso al estudio está pausado. Consulta al administrador.')
   return
  }
 }
 const versiones=await api.listar()
 mensaje(versiones.length?'':'Todavía no hay proyectos guardados.')
 for(const v of versiones){
  const b=document.createElement('button')
  b.textContent=v.titulo+' · '+new Date(v.creado).toLocaleString('es-PE')
  b.onclick=()=>ejecutar(async()=>{
   const [fila]=await api.leer(v.id)
   if(!fila?.plan?.ficha)throw Error()
   abrir(fila.plan.ficha)
  })
  lista.append(b)
 }
}
el('activar').onclick=()=>pantalla('activar')
el('recuperar').onclick=()=>pantalla('recuperar')
el('volver').onclick=()=>pantalla('entrar')
el('reenviar').onclick=()=>ejecutar(solicitar)
el('nuevo').onclick=()=>abrir()
el('misPlanes').onclick=()=>ejecutar(listar)
el('salir').onclick=()=>ejecutar(async()=>{
 try{await api.salir()}finally{location.reload()}
})
el('formulario').onsubmit=e=>{
 e.preventDefault()
 ejecutar(async()=>{
  const password=el('clave').value
  if(modo==='codigo'){
   if(password.length<12||password!==el('repetir').value){
    mensaje('Usa al menos 12 caracteres y comprueba que las contraseñas coincidan.')
    el('repetir').focus()
    return
   }
   await api.confirmar(correo(),el('codigo').value,password)
   pantalla('entrar')
   mensaje('Contraseña actualizada. Ya puedes iniciar sesión.')
   el('clave').focus()
  }else if(modo==='entrar'){
   await mostrarCuenta(await api.ingresar(correo(),password,el('persistir').checked))
  }else await solicitar()
 })
}
async function mostrarCuenta(email){
 el('formulario').reset()
 modo='cuenta'
 el('acceso').hidden=true
 el('panel').hidden=false
 el('usuario').textContent=email+(api.persistente()?' · Sesión guardada en este equipo.':' · Sesión temporal en esta pestaña.')
 if(await api.gestor()===true)administracion(api)
 await listar()
}
window.addEventListener('abvideos-sesion-finalizada',()=>{
 if(modo==='cuenta')location.reload()
})
window.addEventListener('storage',e=>{
 if(api?.persistente()&&(!e.key||e.key===api.clave))location.reload()
})
window.addEventListener('pageshow',e=>{if(e.persisted)location.reload()})
el('acceso').hidden=true
mensaje('Comprobando tu sesión…')
try{
 const config=await fetch('./conexion.json',{cache:'no-store'}).then(r=>r.json())
 api=cliente(config)
 const email=await api.restaurar()
 if(email)await mostrarCuenta(email)
 else mensaje('')
}catch{
 mensaje('No se pudo recuperar tu sesión o tus proyectos. Revisa tu conexión y recarga la página.')
}finally{
 el('acceso').hidden=modo==='cuenta'
 el('enviar').disabled=false
}
