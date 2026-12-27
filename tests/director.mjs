import {randomUUID} from 'node:crypto'
import {once} from 'node:events'
import assert from 'node:assert/strict'
import {iniciar} from '../prototypes/estudio/servidor.mjs'
import {abrir} from '../prototypes/motor/base.mjs'
import {Motor} from '../prototypes/motor/motor.mjs'
import {nuevo} from '../prototypes/estudio/modelo.mjs'
import {operacionesAgente} from '../prototypes/estudio/agente.mjs'
import {director,gateway} from '../prototypes/estudio/director.mjs'

const lab='director-'+randomUUID()
const clave='prueba-'+randomUUID(),llamadas=[]
let fallo=false
const clienteDirector=gateway(()=>clave,async(url,op)=>{
 assert.equal(url,'https://ai-gateway.vercel.sh/v1/chat/completions')
 assert.equal(op.headers.Authorization,'Bearer '+clave)
 assert.equal(op.redirect,'error')
 const cuerpo=JSON.parse(op.body)
 assert.equal(cuerpo.model,'deepseek/deepseek-v4.1-flash-1214')
 assert.ok(!op.body.includes(clave))
 llamadas.push(cuerpo.messages)
 if(fallo)throw Error(clave)
 const propuesta={idea:'Una guardiana descubre un mensaje en la costa.',duracion:3,formato:'9:16',presetEstilo:'redes'}
 const edicion=JSON.parse(cuerpo.messages.at(-1).content).contexto.fase==='edicion'
 const content=JSON.stringify(edicion?{respuesta:'brilla'}:{guion:'El mar se retira y descubre una botella.',respuesta:'¿Qué edad tiene tu protagonista? <img src=x>',propuesta})
 return Response.json({choices:[{finish_reason:'stop',message:{content}}],usage:{prompt_tokens:980,completion_tokens:135,cost:0.000228}})
})
const server=iniciar(lab,0,null,null,{clienteDirector})
await once(server,'listening')
const base='http://127.0.0.1:'+server.address().port
const api=async(op,d={})=>{
 const r=await fetch(base+'/api/'+op,{method:'POST',headers:{Origin:base,'Content-Type':'application/json'},body:JSON.stringify(d)})
 const texto=await r.text()
 assert.ok(!texto.includes(clave))
 return JSON.parse(texto)
}
try{
 const p=(await api('inicio')).proyectos[0]
 const datos={proyecto:p.proyecto,revision:p.revision,version:0,limite:5,turno:0,pregunta:'Hola'}
 // Sin confirmación explícita no consulta al gateway.
 assert.ok((await api('director',datos)).error)
 assert.equal(llamadas.length,0)

 // Primera consulta confirmada sobre el proyecto inicial (sin modificar la revisión).
 const primera=await api('director',{...datos,confirmar:true,pregunta:'Me gustaría hablar del mar.',ajustes:{pendiente:'Estilo',formato:'9:16'}})
 assert.equal(primera.turno,1)
 assert.equal(primera.historial[0].propuesta.formato,'9:16')
 assert.equal(llamadas.length,1)

 // Un turno repetido se rechaza sin llamar al gateway.
 assert.ok((await api('director',{...datos,confirmar:true})).error)
 assert.equal(llamadas.length,1)

 // Avanza el proyecto a fase ficha y luego estructura vía API del agente.
 const enFicha=await api('agente-avanzar',{proyecto:p.proyecto,revision:p.revision,version:0,entrada:{tipo:'iniciar',presetEstilo:'redes',formato:'9:16',duracion:3,idea:'Una guardiana descubre un mensaje en la costa.',agente:'simulado'}})
 const segunda=await api('director',{...datos,proyecto:p.proyecto,revision:enFicha.proyecto.revision,version:enFicha.version,turno:1,confirmar:true,pregunta:'¿Es viable?'})
 assert.equal(segunda.turno,2)
 assert.equal(JSON.parse(llamadas[1].at(-1).content).contexto.fase,'ficha')
 assert.ok(llamadas[1].length>2)

 const enEstructura=await api('agente-avanzar',{proyecto:p.proyecto,revision:enFicha.proyecto.revision,version:enFicha.version,entrada:{tipo:'confirmar'}})
 const tercera=await api('director',{...datos,proyecto:p.proyecto,revision:enEstructura.proyecto.revision,version:enEstructura.version,turno:2,confirmar:true,pregunta:'¿Cómo ordeno los clips?'})
 assert.equal(tercera.turno,3)
 assert.equal(JSON.parse(llamadas[2].at(-1).content).contexto.fase,'estructura')

 // Un error del gateway no filtra la clave y registra el consumo reservado.
 fallo=true
 const conFallo=await api('director',{...datos,proyecto:p.proyecto,revision:enEstructura.proyecto.revision,version:enEstructura.version,turno:3,confirmar:true,pregunta:'¿Qué falta?'})
 assert.ok(conFallo.error)
 assert.match(conFallo.error,/Puede haber consumo/)
 assert.ok(!conFallo.error.includes(clave))
 assert.equal(llamadas.length,4)

 // El estado público de /api/agente no expone nanodolares.
 const r=await api('agente',{proyecto:p.proyecto})
 assert.equal(r.director.turno,4)
 assert.ok(!JSON.stringify(r.director).includes('nanodolares'))

 // No se puede ampliar el límite a mitad de la conversación.
 const ultimo={...datos,proyecto:p.proyecto,revision:enEstructura.proyecto.revision,confirmar:true,turno:4,version:r.version}
 assert.ok((await api('director',{...ultimo,limite:20})).error)

 // Dos solicitudes simultáneas con el mismo turno solo llaman una vez al gateway.
 fallo=false
 await Promise.all([api('director',ultimo),api('director',ultimo)])
 assert.equal(llamadas.length,5)

 // Al alcanzar el límite (5) se rechaza el siguiente turno sin llamar al gateway.
 assert.ok((await api('director',{...ultimo,turno:5})).error)
 assert.equal(llamadas.length,5)

 // Consulta de edición asistida (fase edicion con selección) sobre un proyecto nuevo.
 const creado=await api('crear',{titulo:'Edición asistida',tipo:'guion',guion:'El sol ilumina el bosque.'})
 const ed=await api('director',{proyecto:creado.proyecto,revision:creado.revision,version:0,limite:5,turno:0,confirmar:true,
  pregunta:'Hazlo más poético',edicion:{campo:'guion',seleccion:'ilumina',opciones:[],maximo:1200}})
 assert.equal(ed.historial.at(-1).respuesta,'brilla')
 assert.equal(llamadas.at(-1).length,2)
 assert.equal(JSON.parse(llamadas.at(-1)[1].content).contexto.seleccion,'ilumina')

 console.log('Director IA verificado por API con transporte simulado, sin consumo externo.')
}finally{
 server.close()
 server.closeAllConnections()
}

const db=abrir(lab,'fases.sqlite'),motor=new Motor(lab,Date.now,db)
try{
 const org=motor.crearOrganizacion('Prueba','prueba',100)
 const ses=motor.sesion(org,'prueba')
 ses.panel()
 const p=nuevo({tipo:'agente'}),proyecto=ses.crear('Prueba',p.escenas,p.contexto).proyecto
 const ops=operacionesAgente(ses,()=>ses.panel().config)
 const avanzar=(entrada,version)=>ops['agente-avanzar']({proyecto,entrada,version,revision:ses.abrir(proyecto).revision})
 const segundo=ses.crear('Borrador',p.escenas,p.contexto)
 avanzar({tipo:'iniciar',presetEstilo:'documental',idea:'El mar',agente:'simulado',duracion:1},0)
 avanzar({tipo:'confirmar'},1)
 const guia=director({db,org,ses,cliente:clienteDirector,activo:()=>true})
 const muestra=await guia.consultar({proyecto:segundo.proyecto,revision:ses.abrir(segundo.proyecto).revision,version:0,turno:0,limite:5,
  confirmar:true,pregunta:'Redacta un guion sobre el mar',ajustes:{pendiente:'Guion',objetivo:'Enseñar',formato:'9:16',estilo:'redes',duracion:1}})
 assert.match(muestra.historial[0].guion,/botella/)
 assert.equal(muestra.historial[0].propuesta,null)
 assert.equal(JSON.parse(llamadas.at(-1).at(-1).content).contexto.objetivo,'Enseñar')
 assert.equal(guia.estado(proyecto).turno,0)
 for(const [turno,fase] of ['biblia','guion','entrega'].entries()){
  const a=ses.agente(proyecto),revision=ses.abrir(proyecto).revision
  ses.dirigir(proyecto,{version:a.version,datos:{...a.datos,fase},revision})
  const r=await guia.consultar({proyecto,revision,version:a.version+1,turno,confirmar:true,limite:5,pregunta:'¿Qué falta?'})
  assert.equal(JSON.parse(llamadas.at(-1).at(-1).content).contexto.fase,fase)
  assert.equal(r.historial.at(-1).propuesta,null)
  assert.equal(ses.abrir(proyecto).revision,revision)
 }
 console.log('Contexto de biblia, guion y entrega verificado sin modificar el proyecto.')
}finally{motor.cerrar()}
