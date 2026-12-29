// Un aviso por estado distinto. Cada reconexión recibe una instantánea completa.
export function canalProduccion(){
 const clientes=new Set()
 let secuencia=0
 function notificar(){
  const estados=new Map()
  for(const c of clientes){
   if(c.vigente&&!c.vigente()){c.res.end();clientes.delete(c);continue}
   if(c.res.writableNeedDrain)continue
   if(!estados.has(c.id)){
    try{estados.set(c.id,JSON.stringify(c.leer()))}
    catch{clientes.delete(c);c.res.end();continue}
   }
   const dato=estados.get(c.id)
   if(dato!==c.ultimo){
    c.ultimo=dato
    c.res.write('id: '+(++secuencia)+'\ndata: '+dato+'\n\n')
   }
  }
 }
 const reloj=setInterval(notificar,750)
 reloj.unref()
 return {
  conectar(res,id,leer,vigente){
   leer()
   res.writeHead(200,{'Content-Type':'text/event-stream','Cache-Control':'no-store'})
   const c={res,id,leer,vigente}
   clientes.add(c)
   res.once('close',()=>clientes.delete(c))
   notificar()
  },
  cerrar(){clearInterval(reloj);for(const c of clientes)c.res.end()}
 }
}
