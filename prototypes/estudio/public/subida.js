export const tamanoBloque=4_000_000
const transitorios=new Set([409,429,502,503,504])

async function enviarBloque(enviar,url,body,grande,avisar){
 for(let intento=0;;intento++){
  let respuesta
  try{
   respuesta=await enviar(url,{method:'POST',headers:{'Content-Type':'application/octet-stream'},body})
   const datos=await respuesta.json()
   if(respuesta.ok||!grande||!transitorios.has(respuesta.status)||intento===9)return {respuesta,datos}
  }catch{
   if(!grande||intento===9)throw Error('Se interrumpió la carga. Vuelve a seleccionar el archivo cuando recuperes la conexión.')
  }
  const segundos=respuesta?.status===429?60:Math.min(30,2**intento)
  avisar(segundos)
  await new Promise(resolve=>setTimeout(resolve,segundos*1000))
 }
}

export async function subirArchivo(archivo,proyecto,notificar,enviar=fetch){
 const ruta='/api/importar?'+new URLSearchParams({proyecto,nombre:archivo.name})
 const grande=archivo.size>tamanoBloque
 const carga=grande?crypto.randomUUID():null
 let inicio=0
 do{
  const fin=Math.min(inicio+tamanoBloque,archivo.size)
  const url=grande?ruta+'&carga='+carga+'&total='+archivo.size+'&inicio='+inicio:ruta
  const body=grande?archivo.slice(inicio,fin):archivo
  const {respuesta,datos}=await enviarBloque(enviar,url,body,grande,segundos=>
   notificar('Carga al '+Math.floor(inicio/archivo.size*100)+' %. Reintentando en '+segundos+' s…'))
  if(!respuesta.ok)throw Error(archivo.name+': '+(datos.error||'No se pudo importar.'))
  if(datos.recurso&&fin===archivo.size)return datos
  if(datos.recibidos!==fin||fin===archivo.size)throw Error('El servidor no confirmó la carga.')
  inicio=fin
  notificar('Importando '+archivo.name+' · '+Math.floor(inicio/archivo.size*100)+' %')
 }while(inicio<archivo.size)
}
