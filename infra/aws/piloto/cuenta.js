import {cliente} from './sesion.js'
import {administracion} from './invitados.js'
import {iniciar} from './plan.js'
import {espacio,fichaNueva} from './espacio.js'
import {icon} from './iconos.js'
import {datosPanel} from './panel.js'
import {iniciarPanel} from './panel-ia.js'
const el=id=>document.getElementById(id)
const mensaje=t=>{el('mensaje').textContent=t}
const fecha=t=>new Date(t).toLocaleString('es-PE',{dateStyle:'medium',timeStyle:'short'})
// trabajo es el proyecto abierto. guia solo existe si se entra en Agente.
let trabajo,guia
// Avisa antes de abandonar un proyecto con cambios sin guardar.
function puedeSalir(){
 if(trabajo?.pendiente()&&!confirm('Tienes cambios sin guardar en este proyecto. ¿Quieres salir y perderlos?'))return false
 trabajo=guia=null
 return true
}
function seccion(boton){
 const vistas={misPlanes:'inicio',irAgente:'estudio',irEscenas:'espacio',irGuion:'espacio',irPersonajes:'espacio',miCuenta:'cuenta',gestionar:'admin'}
 for(const vista of Object.values(vistas))el(vista).hidden=vista!==vistas[boton]
 for(const b in vistas){
  if(b===boton)el(b).setAttribute('aria-current','page')
  else el(b).removeAttribute('aria-current')
 }
 mensaje('')
}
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
async function ejecutar(fn,fallo){
 if(ocupado||!api)return
 ocupado=true
 const botones=[...document.querySelectorAll('button:not(:disabled)')]
 botones.forEach(b=>b.disabled=true)
 mensaje('Un momento…')
 try{await fn()}catch(e){
  mensaje(e.estado===429?'Demasiados intentos. Espera un minuto.':
   !e.estado?'No se pudo conectar con el servicio. Revisa tu conexión.':
   fallo?fallo:modo==='codigo'?'No pudimos confirmar el código. Revisa los datos o solicita otro código.':
   modo==='entrar'?'No pudimos iniciar sesión. Revisa el correo y la contraseña.':'No se completó la solicitud. Inténtalo más tarde.')
 }finally{ocupado=false;botones.forEach(b=>b.disabled=false)}
}
async function solicitar(){
 if(Date.now()<espera){mensaje('Espera un minuto antes de pedir otro código.');return}
 await api.solicitarCodigo(correo())
 espera=Date.now()+60000
 pantalla('codigo')
}
for(const b of document.querySelectorAll('[data-icono]'))b.insertAdjacentHTML('afterbegin',icon(b.dataset.icono,20))
function dato(id,n,texto){
 const fuerte=document.createElement('strong')
 fuerte.textContent=Number(n).toLocaleString('es-PE')
 el(id).replaceChildren(fuerte,' '+texto)
}
// Abre el proyecto en su espacio de trabajo. Nunca inicia la guía.
let ficha
function abrir(datos=fichaNueva(),donde='irGuion'){
 ficha=datos
 guia=null
 trabajo=espacio(el('espacio'),api.guardar,ficha,agente)
 trabajar(donde)
}
function trabajar(donde){
 if(!trabajo)return abrir(undefined,donde)
 seccion(donde)
 trabajo.mostrar(donde)
}
function agente(){
 if(!trabajo)abrir()
 seccion('irAgente')
 if(guia)guia.reanudar()
 else guia=iniciar(el('estudio'),api.guardar,ficha,()=>trabajar('irGuion'),
  {cambio:()=>trabajo.cambio(),terminar(){guia=null;trabajar('irEscenas')}})
}
for(const id of ['irEscenas','irGuion','irPersonajes'])el(id).onclick=()=>trabajar(id)
el('espacio').addEventListener('abrir-guion',()=>trabajar('irGuion'))
const irProyecto=oculto=>{for(const id of ['irAgente','irEscenas','irGuion','irPersonajes'])el(id).hidden=oculto}
async function listar(){
 seccion('misPlanes')
 const lista=el('lista')
 lista.replaceChildren()
 el('cuantos').textContent=''
 el('biblioteca').hidden=el('nuevo').hidden=false
 if(!el('gestionar').hidden)dato('saldo',(await api.invitados()).length,'invitados registrados')
 else{
  const [perfil]=await api.invitados()
  if(perfil)dato('saldo',perfil.saldo,'créditos disponibles')
  else el('saldo').textContent='Sin invitación registrada'
  if(!perfil||perfil.pausado){
   el('biblioteca').hidden=el('nuevo').hidden=true
   irProyecto(true)
   mensaje(perfil?'El acceso al estudio está pausado. Tus proyectos y créditos se conservan. Consulta al administrador.':
    'Tu correo no tiene una invitación registrada. Consulta a la persona que te invitó.')
   return
  }
  irProyecto(false)
 }
 const versiones=await api.listar()
 mensaje('')
 if(!versiones.length)lista.textContent='Todavía no hay proyectos guardados. Crea el primero para entrar a tu espacio de trabajo.'
 // Cada guardado es una fila. Las del mismo nombre se muestran juntas, con la más reciente primero.
 const grupos=new Map()
 for(const v of versiones)grupos.set(v.titulo,[...grupos.get(v.titulo)??[],v])
 dato('cuantos',grupos.size,grupos.size===1?'proyecto guardado':'proyectos guardados')
 function version(padre,v,texto){
  const b=document.createElement('button')
  b.textContent=texto
  b.onclick=()=>puedeSalir()&&ejecutar(async()=>{
   const [fila]=await api.leer(v.id)
   if(!fila?.plan?.ficha)throw Object.assign(Error(),{estado:404})
   abrir({...fichaNueva(),...fila.plan.ficha,titulo:v.titulo},'irEscenas')
  },'No se pudo abrir esta versión. Actualiza Mis proyectos e inténtalo otra vez.')
  padre.append(b)
 }
 for(const [titulo,[ultima,...previas]] of grupos){
  version(lista,ultima,titulo+' · '+fecha(ultima.creado))
  if(!previas.length)continue
  const grupo=document.createElement('details'),rotulo=document.createElement('summary')
  rotulo.textContent=previas.length===1?'1 versión anterior':previas.length+' versiones anteriores'
  grupo.append(rotulo)
  for(const v of previas)version(grupo,v,fecha(v.creado))
  lista.append(grupo)
 }
 if(versiones.length===50){
  const nota=document.createElement('p')
  nota.textContent='Se muestran las 50 versiones más recientes.'
  lista.append(nota)
 }
}
async function verCuenta(){
 seccion('miCuenta')
 el('historial').textContent='Cargando…'
 const gestor=!el('gestionar').hidden
 try{
  const abonos=gestor?[]:await api.recientes()
  el('historial').replaceChildren(...abonos.map(a=>{
   const fila=document.createElement('div'),monto=document.createElement('strong')
   monto.textContent='+'+Number(a.cantidad).toLocaleString('es-PE')
   fila.append(fecha(a.creado),monto)
   return fila
  }))
  if(!abonos.length)el('historial').textContent=gestor?'Eres el titular. Los créditos de tus invitados están en Administración.':'Aún no recibes créditos.'
 }catch(e){
  el('historial').textContent='No se pudo cargar el historial.'
  throw e
 }
}
el('activar').onclick=()=>pantalla('activar')
el('recuperar').onclick=()=>pantalla('recuperar')
el('volver').onclick=()=>pantalla('entrar')
el('reenviar').onclick=()=>ejecutar(solicitar,'No se pudo enviar otro código. Inténtalo más tarde.')
el('nuevo').onclick=()=>{if(puedeSalir())abrir()}
// Moverse por la plataforma no descarta el proyecto. La guía se retoma donde quedó.
el('irAgente').onclick=agente
el('misPlanes').onclick=()=>ejecutar(listar)
el('miCuenta').onclick=el('cuentaActiva').onclick=()=>ejecutar(verCuenta)
el('salir').onclick=()=>{
 if(puedeSalir())ejecutar(async()=>{
  try{await api.salir()}finally{location.reload()}
 })
}
window.addEventListener('beforeunload',e=>{if(trabajo?.pendiente())e.preventDefault()})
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
 el('panel').hidden=el('menu').hidden=el('cuentaActiva').hidden=false
 document.body.classList.add('dentro')
 el('correoActivo').textContent=email
 for(const a of document.querySelectorAll('.avatar'))a.textContent=email.slice(0,2).toUpperCase()
 el('usuario').textContent=email+(api.persistente()?' · Sesión guardada en este equipo.':' · Sesión temporal en esta pestaña.')
 el('datosCuenta').textContent=email+(api.persistente()?'. La sesión queda abierta en este equipo hasta que la cierres o venza.':'. La sesión se cierra al recargar o cerrar esta pestaña.')
 const gestor=await api.gestor()===true
 el('rolActivo').textContent=gestor?'Administrador':'Invitado'
 el('grupoAdmin').hidden=!gestor
 if(gestor){
  const cargar=administracion(api)
  let visible=true
  const abrirPanel=iniciarPanel({pedir:datosPanel(api),conexiones:false,lugarAviso:'avisoPanel',
   propias:{invitados:['Invitados y créditos','personajes',ver=>{
    visible=ver
    el('invitados').hidden=!ver
    if(ver)cargar()
   }]}})
  el('gestionar').hidden=false
  el('gestionar').onclick=()=>{
   seccion('gestionar')
   abrirPanel()
   if(visible)cargar()
  }
 }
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
