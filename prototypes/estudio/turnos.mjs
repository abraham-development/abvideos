// Cada turno conserva dos cursores: organización y tipo de trabajo dentro de ella.
// Un proceso cancelado sigue ocupando su plaza hasta recibir close.
export function turno(){
 let ultima=null,activo=false
 const siguiente=new Map()
 return contextos=>{
  if(activo)return
  const lista=[...contextos.keys()]
  const inicio=lista.indexOf(ultima)+1
  for(let i=0;i<lista.length;i++){
   const org=lista[(inicio+i)%lista.length]
   const tareas=contextos.get(org)
   for(let j=0;j<tareas.length;j++){
    const k=((siguiente.get(org)??0)+j)%tareas.length
    const trabajo=tareas[k]()
    if(!trabajo)continue
    ultima=org
    siguiente.set(org,(k+1)%tareas.length)
    activo=true
    const liberar=()=>{activo=false}
    if(trabajo.once)trabajo.once('close',liberar)
    else trabajo.then(liberar,liberar)
    return
   }
  }
 }
}
