// Marco compartido por el estudio, la cuenta, la administración y el acceso (ADR 030).
// Se importa antes que el código de cada página: la barra lateral ya existe cuando ese código la consulta.
import {icon} from './iconos.js'

const pagina=document.body.dataset.pagina
const servidor=document.body.dataset.servidor==='1'
const enEstudio=pagina==='estudio'
const nav=document.getElementById('lateral')
const cabecera=document.querySelector('header')
const ancha=matchMedia('(min-width:1100px)')
const leer=clave=>{try{return localStorage.getItem(clave)}catch{return null}}
const escribir=(clave,valor)=>{try{localStorage.setItem(clave,valor)}catch{}}
const etiqueta=t=>`<span class="etiqueta">${t}</span>`

// En el estudio las secciones son acciones de la misma página. Fuera de él son enlaces.
const seccion=(id,nombre,ico)=>enEstudio?
 `<button type="button" data-do="${id}" data-nombre="${nombre}" title="${nombre}">${icon(ico,20)}${etiqueta(nombre)}</button>`:
 enlace('/'+(id==='admin'?'admin':'#'+id),id,nombre,ico)
function enlace(href,id,nombre,ico){
 return `<a href="${href}" data-ir="${id}" title="${nombre}">${icon(ico,20)}${etiqueta(nombre)}</a>`
}
function grupo(id,nombre,contenido){
 const cerrado=leer('abvideos.grupo.'+id)==='cerrado'
 return `<section class="grupo-nav grupo-${id}${cerrado?' cerrado':''}" data-grupo="${id}">
 <button type="button" class="titulo-grupo" aria-expanded="${!cerrado}" aria-controls="grupo-${id}">${etiqueta(nombre)}${icon('abajo',15)}</button>
 <div class="lista-nav" id="grupo-${id}">${contenido}</div></section>`
}

const vistasProyecto=servidor?seccion('editor','Editor','tijeras')+
 (enEstudio?'<button type="button" class="versiones-movil" data-do="historial">'+icon('historial',20)+etiqueta('Versiones')+'</button>':'')+
 enlace('/cuenta#mcp','mcp','Conectar agente','llave'):
 [['agente','Agente','magia'],['escenas','Escenas','escenas'],['guion','Guion','guion'],
  ['personajes','Personajes','personajes'],['audio','Audio','audio'],['editor','Editor','tijeras']].map(x=>seccion(...x)).join('')

if(nav){
 nav.innerHTML=`<a class="nuevo-nav" href="/?nuevo" title="Nuevo proyecto">${icon('mas',19)}${etiqueta('Nuevo proyecto')}</a>
 <div class="grupos-nav">
 ${grupo('espacio','Espacio de trabajo',enlace('/cuenta#proyectos','proyectos','Mis proyectos','carpeta')+enlace('/cuenta#videos','videos','Mis videos','video'))}
 ${grupo('proyecto','Proyecto',vistasProyecto)}
 ${grupo('administracion','Administración',seccion('admin',servidor?'Panel de administración':'Modelos y costos de IA','ajustes'))}
 </div>
 <div class="pie-nav">
 ${enEstudio?`<button type="button" id="balance" data-do="creditos" title="Créditos simulados">${icon('credito',20)}${etiqueta('Créditos')}</button>
 <button type="button" data-do="ayuda" title="Ayuda">${icon('ayuda',20)}${etiqueta('Ayuda')}</button>`:
 enlace('/cuenta#creditos','creditos','Créditos','credito')+enlace('/cuenta#privacidad','privacidad','Privacidad y ayuda','ayuda')}
 ${enEstudio?'<button type="button" class="perfil-nav" data-do="cuenta" title="Mi cuenta">':'<a class="perfil-nav" href="/cuenta#preferencias" data-ir="preferencias" title="Mi cuenta">'}
 <span class="avatar">AB</span><span class="etiqueta"><b class="nombre-perfil">Perfil local</b><small>Mi cuenta</small></span>${enEstudio?'</button>':'</a>'}
 </div>`
 for(const t of nav.querySelectorAll('.titulo-grupo'))t.onclick=()=>{
  const g=t.closest('.grupo-nav'),cerrado=g.classList.toggle('cerrado')
  t.setAttribute('aria-expanded',String(!cerrado))
  escribir('abvideos.grupo.'+g.dataset.grupo,cerrado?'cerrado':'abierto')
 }
}

const roles={administrador:'Administrador',autor:'Autor',lector:'Lector',invitado:'Invitado'}
const acceso=document.createElement('div')
acceso.className='acceso-cuenta'
cabecera.querySelector('.right').append(acceso)
function pintarAcceso(datos){
 if(!datos){
  if(servidor)return
  acceso.innerHTML=`<a class="btn entrar" href="/acceso#entrar">Iniciar sesión</a><a class="btn registrarse" href="/acceso#crear">Crear cuenta</a>`
  return
 }
 const nombre=datos.nombre||'Perfil local'
 const letras=iniciales(datos.nombre)
 const rol=roles[datos.rol]||datos.rol||'Administrador'
 acceso.innerHTML='<a class="cuenta-activa" href="/cuenta#preferencias"><span class="avatar"></span><span class="cuenta-datos"><b></b><small></small></span></a>'
 acceso.firstElementChild.title='Cuenta conectada: '+nombre+' ('+rol+')'
 acceso.querySelector('.avatar').textContent=letras
 acceso.querySelector('b').textContent=nombre
 acceso.querySelector('small').textContent=rol
 if(servidor){
  const salir=document.createElement('button')
  salir.textContent='Cerrar sesión'
  salir.className='btn cerrar-sesion'
  salir.title='Cerrar sesión'
  salir.onclick=async()=>{
   try{
    const r=await fetch('/api/acceso/salir',{method:'POST',headers:{'Content-Type':'application/json'},body:'{}'})
    if(!r.ok&&r.status!==401)throw Error()
    escribir('abvideos.cierre',String(Date.now()))
    location.replace('/acceso')
   }catch{salir.textContent='Reintentar cierre'}
  }
  acceso.append(salir)
 }
}
if(pagina==='acceso')pintarAcceso(null)
else{
 perfil(decodeURIComponent(document.body.dataset.nombre||''))
 if(servidor){
  window.addEventListener('pageshow',e=>{if(e.persisted)location.reload()})
  window.addEventListener('storage',e=>{if(e.key==='abvideos.cierre')location.replace('/acceso')})
 }
}

if(nav){
 const raiz=document.documentElement
 const alternar=document.createElement('button')
 alternar.type='button'
 alternar.id='alternar-lateral'
 alternar.setAttribute('aria-controls','lateral')
 alternar.innerHTML=icon('lateral',20)
 cabecera.querySelector('.marca').after(alternar)
 const velo=document.createElement('div')
 velo.id='velo'
 document.body.append(velo)
 raiz.classList.toggle('plegada',leer('abvideos.lateral')==='plegada')
 // Con espacio, la barra empuja el contenido y recuerda su estado. Sin espacio, se abre por encima.
 const abierta=()=>ancha.matches?!raiz.classList.contains('plegada'):raiz.classList.contains('menu-abierto')
 function reflejar(){
  const si=abierta(),texto=si?'Contraer menú':'Expandir menú'
  alternar.setAttribute('aria-expanded',String(si))
  alternar.setAttribute('aria-label',texto)
  alternar.title=texto
 }
 function flotante(abrir,devolver=true){
  if(raiz.classList.contains('menu-abierto')===abrir)return
  raiz.classList.toggle('menu-abierto',abrir)
  document.querySelector('main').inert=abrir
  reflejar()
  if(abrir)nav.querySelector('a,button').focus()
  else if(devolver)alternar.focus()
 }
 alternar.onclick=()=>{
  if(!ancha.matches)return flotante(!abierta())
  escribir('abvideos.lateral',raiz.classList.toggle('plegada')?'plegada':'abierta')
  reflejar()
 }
 velo.onclick=()=>flotante(false)
 nav.addEventListener('click',e=>{if(e.target.closest('a,[data-do]'))flotante(false,false)})
 document.addEventListener('keydown',e=>{if(e.key==='Escape')flotante(false)})
 ancha.addEventListener('change',()=>{flotante(false,false);reflejar()})
 reflejar()
 // Las transiciones se activan después del primer dibujo para no animar la carga.
 requestAnimationFrame(()=>requestAnimationFrame(()=>raiz.classList.add('marco-listo')))
}

export function marcar(id){
 for(const a of nav.querySelectorAll('[data-ir]')){
  if(a.dataset.ir===id)a.setAttribute('aria-current','page')
  else a.removeAttribute('aria-current')
 }
}
export function iniciales(nombre){
 return (nombre||'').split(/\s+/).filter(Boolean).slice(0,2).map(x=>[...x][0]).join('').toLocaleUpperCase('es-419')||'AB'
}
export function perfil(nombre,rol=document.body.dataset.rol||'administrador'){
 const letras=iniciales(nombre)
 if(nav){
  nav.querySelector('.avatar').textContent=letras
  nav.querySelector('.nombre-perfil').textContent=nombre||'Perfil local'
  const admin=nav.querySelector('[data-grupo="administracion"]')
  if(admin)admin.hidden=rol!=='administrador'
 }
 if(pagina!=='acceso')pintarAcceso({nombre,rol})
}
