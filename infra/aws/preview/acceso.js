const entrada=document.querySelector('#llave'),estado=document.querySelector('#estado')
entrada.onchange=async()=>{
 const archivo=entrada.files[0]
 entrada.value=''
 if(!archivo)return
 entrada.disabled=true
 estado.textContent='Abriendo el estudio…'
 try{
  if(archivo.size!==32||!archivo.name.endsWith('.abv'))throw Error()
  const clave=await crypto.subtle.importKey('raw',await archivo.arrayBuffer(),'AES-GCM',false,['decrypt'])
  const respuesta=await fetch('./estudio.bin',{cache:'no-store'})
  if(!respuesta.ok)throw Error()
  const datos=new Uint8Array(await respuesta.arrayBuffer())
  const plano=await crypto.subtle.decrypt({name:'AES-GCM',iv:datos.slice(0,12)},clave,datos.slice(12))
  const modulos=JSON.parse(new TextDecoder().decode(plano)),urls={}
  try{
   for(const [nombre,fuente] of Object.entries(modulos)){
    const codigo=fuente.replace(/from '\.\/([\w-]+\.js)'/g,(_,f)=>"from '"+urls[f]+"'")
    urls[nombre]=URL.createObjectURL(new Blob([codigo],{type:'text/javascript'}))
   }
   const app=await import(urls['plan.js'])
   app.iniciar(document.querySelector('#estudio'))
   document.querySelector('#acceso').hidden=true
  }finally{Object.values(urls).forEach(u=>URL.revokeObjectURL(u))}
 }catch{
  estado.textContent='No se pudo abrir el estudio. Revisa el archivo de acceso y la conexión.'
 }finally{entrada.disabled=false}
}
