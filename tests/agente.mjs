import {test} from 'node:test'
import assert from 'node:assert/strict'
import {randomUUID} from 'node:crypto'
import {Motor} from '../prototypes/motor/motor.mjs'
import {nuevo,preparar,ejemplo as faro} from '../prototypes/estudio/modelo.mjs'
import {operacionesAgente} from '../prototypes/estudio/agente.mjs'
import {detectarPlantilla} from '../prototypes/estudio/public/portada.js'
import {fichaGuiada,narracionContinua,esqueleto,desdeProyecto,validar,componerClip,componerHoja,lineaTiempo,textoPrompts,textoNarracion,
 tomasPermitidas,revisarRonda} from '../prototypes/estudio/public/produccion.js'

function laboratorio(t) {
  const motor = new Motor('test-'+randomUUID())
  const org = motor.crearOrganizacion('Estudio','admin',100)
  t.after(()=>motor.cerrar())
  const s = motor.sesion(org,'admin')
  s.panel()
  const ops = operacionesAgente(s,()=>s.panel().config)
  const p = nuevo({tipo:'agente'})
  const proyecto = s.crear('Mi película',p.escenas,p.contexto).proyecto
  let r = ops.agente({proyecto})
  const avanzar = entrada => {
    r = ops['agente-avanzar']({proyecto,version:r.version,revision:s.abrir(proyecto).revision,entrada})
    return r
  }
  return {motor,org,s,ops,proyecto,avanzar,actual:()=>r}
}
const guardar = (s,p,fn) => {
  const copia = structuredClone(p)
  fn(copia)
  const listo = preparar(copia)
  return s.guardar(p.proyecto,p.revision,listo.escenas,listo.contexto)
}

test('el agente guía un proyecto de 60 minutos y escribe la estructura en el mismo proyecto',t=>{
  const {s,proyecto,avanzar,actual} = laboratorio(t)
  assert.equal(actual().estado.fase,'inicio')
  assert.equal(actual().version,0)
  avanzar({tipo:'plantilla',id:'general'})
  assert.throws(()=>avanzar({tipo:'respuestas',datos:{fuente:'idea',duracion:30}}),/Completa «Cuéntame/)
  avanzar({tipo:'respuestas',datos:{fuente:'sugerir',duracion:60,genero:'fantasia'}})
  assert.equal(actual().estado.fase,'concepto')
  avanzar({tipo:'concepto',id:'faro'})
  assert.throws(()=>avanzar({tipo:'respuestas',datos:{clip:4}}),/entre 5 y 60/)
  const ficha = avanzar({tipo:'respuestas',datos:{estilo:'anime'}}).estado.ficha
  assert.deepEqual([ficha.titulo,ficha.segundos,ficha.clipMax,ficha.clips,ficha.tomas],['El faro de arena',3600,10,360,'2–3'])
  const pres = actual().presupuesto
  assert.ok(pres.video.length>=3 && pres.video[0].costo<=pres.video.at(-1).costo)
  assert.equal(pres.reserva,Math.ceil(pres.base*1.3))
  assert.equal(s.abrir(proyecto).escenas.length,1)

  avanzar({tipo:'confirmar'})
  const p = s.abrir(proyecto)
  assert.equal(p.revision,2)
  assert.equal(p.escenas.length,360)
  assert.equal(p.contexto.ficha.clips,360)
  assert.ok(p.contexto.grupos.length>=25 && p.contexto.grupos.length<=40)
  const prod = desdeProyecto(p)
  const tamanos = prod.escenas.map(e=>e.clips.length)
  assert.ok(Math.min(...tamanos)>=8 && Math.max(...tamanos)<=16,'Escenas de 8 a 16 clips')
  for (const {clip} of lineaTiempo(prod)) {
    const [min,max] = tomasPermitidas('general',clip.duracion)
    assert.ok(clip.tomas.length>=min && clip.tomas.length<=max)
  }
  const v = validar(prod)
  assert.equal(v.errores,0)
  assert.equal(v.duracion,3600)
  assert.ok(v.pendientes>360)

  avanzar({tipo:'confirmar'})
  assert.equal(actual().estado.fase,'biblia')
  assert.throws(()=>avanzar({tipo:'confirmar'}),/al menos un personaje o un lugar/)
  // Trabajo manual en el mismo proyecto: personaje, lugar y un clip con su narración.
  guardar(s,s.abrir(proyecto),c=>{
    c.contexto.personajes.push({id:'mara',nombre:'Mara',color:'#c72d22',descripcion:'A 12-year-old girl with dark braided hair and amber eyes.',vestuario:'A faded red wool cape over a linen dress.',voz:'a clear, curious girl voice'})
    c.contexto.biblia.lugares.push({id:'env-01',nombre:'Faro',descripcion:'A whitewashed lighthouse alone among golden dunes.',ambiente:'Steady desert wind'})
    c.contexto.grupos[0].lugar='env-01'
    const id = c.escenas[0].id
    c.escenas[0].frases = ['Nadie sabía quién encendía el faro.']
    Object.assign(c.contexto.planos[id],{personas:['mara'],inicio:'Mara walks toward the lighthouse at dusk.'})
    c.contexto.planos[id].tomas[0].accion = 'Mara climbs the last dune.'
  })
  avanzar({tipo:'confirmar'})
  assert.equal(actual().estado.fase,'guion')
  const final = desdeProyecto(s.abrir(proyecto))
  const [primero] = lineaTiempo(final)
  const prompt = componerClip(final,primero.escena,primero.clip,1)
  for (const fijo of ['A 12-year-old girl with dark braided hair and amber eyes.','A faded red wool cape over a linen dress.',
    'A whitewashed lighthouse alone among golden dunes.','Hand-drawn 2D anime film look','Consistency & Exclusions:','No people other than Mara appear.'])
    assert.ok(prompt.includes(fijo),fijo)
  assert.match(prompt,/^Shot 1 \(0–\d+s\): Extreme wide shot/m)
  assert.ok(componerHoja(final,'personajes',final.biblia.personajes[0]).includes('six head-and-shoulders panels'))
  assert.equal(textoPrompts(final).match(/^CLIP C/gm).length,360)
  assert.equal(textoNarracion(final).trim(),'NARRACIÓN 01 (C01-01): Nadie sabía quién encendía el faro.')

  avanzar({tipo:'confirmar'})
  assert.equal(actual().estado.fase,'entrega')
  assert.ok(actual().estado.mensajes.at(-1).texto.includes('pendientes'))
  avanzar({tipo:'volver',fase:'guion'})
  assert.equal(actual().estado.fase,'guion')
})

test('la plantilla bíblica respeta fuente, duraciones, diálogos y la regla de Dios Padre',t=>{
  const {s,proyecto,avanzar} = laboratorio(t)
  avanzar({tipo:'plantilla',id:'biblica'})
  avanzar({tipo:'respuestas',datos:{historia:'jonas',duracion:'5'}})
  const ficha = avanzar({tipo:'respuestas',datos:{}}).estado.ficha
  assert.deepEqual([ficha.clips,ficha.clipMax,ficha.fuente],[30,10,'[CANÓNICA — Jonás 1–4]'])
  avanzar({tipo:'confirmar'})
  const p = s.abrir(proyecto)
  const prod = desdeProyecto(p)
  const tomas = lineaTiempo(prod).map(x=>x.clip.tomas.length)
  assert.ok(new Set(tomas).size>1 && tomas.every(n=>n>=1 && n<=3),'El número de tomas varía entre 1 y 3')
  assert.ok(prod.biblia.narrador.includes('solemn'))

  const id = p.escenas[0].id
  assert.throws(()=>guardar(s,p,c=>{c.contexto.planos[id].duracion=7}),/Duración permitida: 4, 6, 8, 10/)
  const largo = 'Y el Señor envió un gran viento sobre el mar y hubo en el mar una tempestad tan grande que la nave amenazaba con romperse en pedazos'
  guardar(s,p,c=>{
    c.contexto.personajes.push({id:'dios',nombre:'Dios Padre',color:'#ffffff',descripcion:'A glowing figure.'})
    c.escenas[0].frases=[largo]
    c.contexto.planos[id].personas=['dios']
    c.contexto.planos[id].dialogo=[{personaje:'dios',toma:1,linea:'Levántate y ve a Nínive, la gran ciudad, y proclama contra ella mi palabra'}]
  })
  const v = validar(desdeProyecto(s.abrir(proyecto)))
  const errores = v.items.filter(x=>x.nivel==='error').map(x=>x.mensaje).join(' | ')
  assert.match(errores,/Dios Padre nunca se representa/)
  assert.match(errores,/La narración tiene 27 palabras; el máximo es 22/)
  assert.match(errores,/hasta 12 palabras/)
  assert.ok(v.items.some(x=>x.mensaje.startsWith('Falta la base del texto fuente')))

  const b = desdeProyecto(s.abrir(proyecto))
  const [x] = lineaTiempo(b)
  const prompt = componerClip(b,x.escena,x.clip,1)
  assert.match(prompt,/^Video 1\nVisual: Cinematic Storytelling Style\nCONTINUITY: /)
  assert.match(prompt,/‘Character Sheet 1’ of Dios Padre/)
  assert.match(prompt,/SOUND: No music, no narration, no voice-over\.\nDuration: 10 seconds$/)
  assert.ok(!prompt.includes(largo),'La narración no entra en el prompt de video')
  avanzar({tipo:'confirmar'})
  assert.throws(()=>avanzar({tipo:'confirmar'}),/Corrige los errores de las referencias/)
})

test('la portada inicia el agente con duración, idea y agente elegidos',t=>{
  const {avanzar,actual} = laboratorio(t)
  const base = {tipo:'iniciar',plantilla:'general',duracion:30,agente:'simulado',idea:'  Un faro en el desierto  '}
  assert.deepEqual(actual().agentes.map(a=>[a.id,a.disponible]),[['simulado',true],['modelo',false]])
  assert.throws(()=>avanzar({...base,duracion:7}),/duración de la lista/)
  assert.throws(()=>avanzar({...base,agente:'modelo'}),/aún no está disponible/)
  assert.throws(()=>avanzar({...base,agente:'x'}),/aún no está disponible/)
  assert.throws(()=>avanzar({...base,plantilla:'otra'}),/tipo de video/)
  assert.throws(()=>avanzar({...base,plantilla:'biblica',idea:'x'.repeat(2801)}),/hasta 2800/)
  assert.equal(actual().estado.fase,'inicio')
  const e = avanzar(base).estado
  assert.deepEqual([e.fase,e.plantilla,e.agente,e.ronda],['entrevista','general','simulado',0])
  assert.deepEqual(e.respuestas,{duracion:30,fuente:'idea',historia:'Un faro en el desierto'})
  // La entrevista parte de lo anotado y exige solo lo que falta.
  const f = avanzar({tipo:'respuestas',datos:{...e.respuestas}})
  assert.equal(f.estado.respuestas.duracion,30)
  avanzar({tipo:'volver',fase:'inicio'})
  const b = avanzar({tipo:'iniciar',plantilla:'biblica',duracion:50,agente:'simulado',idea:''}).estado
  assert.deepEqual(b.respuestas,{duracion:'50'})
  const g = avanzar({tipo:'respuestas',datos:{historia:'jonas',duracion:'50'}})
  avanzar({tipo:'respuestas',datos:{}})
  assert.equal(g.estado.respuestas.duracion,'50')
  assert.equal(actual().estado.ficha.minutos,50)
  assert.equal(actual().estado.ficha.clips,300)
})

test('la selección automática distingue ideas claras, vacías y ambiguas',()=>{
 for(const idea of ['Moisés cruza el mar Rojo','La historia de David y Goliat','La historia de Noé'])assert.equal(detectarPlantilla(idea),'biblica')
 for(const idea of ['Una astronauta descubre una ciudad en Marte','Película de terror',''])assert.equal(detectarPlantilla(idea),'general')
 for(const idea of ['El bien y el mal','David','Noé en Marte'])assert.equal(detectarPlantilla(idea),null)
})

test('la plantilla bíblica guarda el guion completo y limita solo el título',t=>{
 const {avanzar}=laboratorio(t)
 const idea='La estrella de Belén guio el viaje. '.repeat(65).trim()
 const r=avanzar({tipo:'iniciar',plantilla:'biblica',duracion:10,agente:'simulado',idea})
 avanzar({tipo:'respuestas',datos:r.estado.respuestas})
 const {estado}=avanzar({tipo:'respuestas',datos:{}})
 assert.equal(estado.ficha.historia,idea)
 assert.ok(estado.ficha.titulo.length<=90)
})

test('el agente aísla organizaciones, respeta roles y detecta cambios concurrentes',t=>{
  const {motor,org,s,ops,proyecto,avanzar,actual} = laboratorio(t)
  avanzar({tipo:'plantilla',id:'general'})
  const antes = actual()
  assert.throws(()=>ops['agente-avanzar']({proyecto,version:0,revision:1,entrada:{tipo:'respuestas',datos:{fuente:'sugerir'}}}),/otra ventana/)
  assert.throws(()=>ops['agente-avanzar']({proyecto,version:antes.version,revision:9,entrada:{tipo:'respuestas',datos:{}}}),/cambió en otra ventana/)
  assert.throws(()=>avanzar({tipo:'confirmar'}),/Responde la ronda/)
  assert.throws(()=>avanzar({tipo:'volver',fase:'guion'}),/No se puede volver/)
  assert.throws(()=>avanzar({tipo:'respuestas',datos:{fuente:'otra'}}),/opción válida/)

  s.miembro('lectora','lector')
  const lectora = operacionesAgente(motor.sesion(org,'lectora'),()=>null)
  assert.equal(lectora.agente({proyecto}).estado.fase,'entrevista')
  assert.throws(()=>lectora['agente-avanzar']({proyecto,version:actual().version,revision:1,entrada:{tipo:'volver',fase:'inicio'}}),/Acceso denegado/)
  const otra = motor.crearOrganizacion('Otro estudio','otra',10)
  const ajena = operacionesAgente(motor.sesion(otra,'otra'),()=>null)
  assert.throws(()=>ajena.agente({proyecto}),/Acceso denegado/)
  assert.ok(!JSON.stringify(motor.sesion(otra,'otra').exportar()).includes('Mi película'))
  assert.equal(s.exportar().proyectos[0].agente.fase,'entrevista')
})

test('los proyectos manuales siguen funcionando y el modelo valida la dirección de cada clip',()=>{
  const p = faro()
  const prod = desdeProyecto(p)
  assert.equal(prod.ficha,null)
  assert.equal(prod.escenas.length,p.escenas.length)
  assert.equal(validar(prod).errores,0)
  const id = p.escenas[0].id
  const malo = (fn,error) => {const c=structuredClone(p);fn(c);assert.throws(()=>preparar(c),error)}
  malo(c=>{c.contexto.planos[id].grupo='e99'},/Escena inexistente/)
  malo(c=>Object.assign(c.contexto.planos[id],{duracion:8,corte:'angulo',dialogo:[],tomas:[{tamano:'gigante',angulo:'ojos',movimiento:'fijo'}]}),/Encuadre inválido/)
  malo(c=>Object.assign(c.contexto.planos[id],{duracion:8,corte:'angulo',dialogo:[],tomas:[],personas:['nadie']}),/inexistente/)
  malo(c=>{c.contexto.biblia={lugares:[{id:'env-01',nombre:''}]}},/Falta el nombre/)
  const vacio = nuevo({tipo:'agente'})
  assert.deepEqual(vacio.escenas[0].frases,[])
  assert.deepEqual(revisarRonda('general',0,{fuente:'guion',historia:'  Un guion.  '}).historia,'Un guion.')
})

test('guía por estilo, ficha reversible y guion sincronizado sin perder palabras',t=>{
 const {avanzar,s,proyecto}=laboratorio(t)
 const idea='La luna iluminó el valle. Un zorro levantó la mirada. Las estrellas bailaron en silencio.'
 const entrada={tipo:'iniciar',agente:'simulado',presetEstilo:'animacion2d',estilo:'acuarela',idea,modo:'guion',
  reparto:[{nombre:'Zorro',descripcion:'Pelaje rojizo'}],formato:'2.39:1',duracion:1,clip:10,paleta:'Azules y rojos'}
 const antes=s.abrir(proyecto).revision
 assert.equal(avanzar(entrada).estado.fase,'ficha')
 assert.equal(s.abrir(proyecto).revision,antes)
 assert.equal(avanzar({tipo:'volver',fase:'inicio'}).estado.guia.idea,idea)
 avanzar(entrada)
 const p=avanzar({tipo:'confirmar'}).proyecto
 assert.equal(p.contexto.biblia.paleta,entrada.paleta)
 const zorro=p.contexto.personajes.find(x=>x.nombre==='Zorro')
 assert.ok(zorro)
 for(const x of p.escenas)assert.equal(p.contexto.planos[x.id].personas.includes(zorro.id),x.frases.join(' ').includes('zorro'))
 assert.throws(()=>fichaGuiada({...entrada,reparto:[...entrada.reparto,...entrada.reparto]}),/repetidos/)
 assert.equal(p.contexto.ficha.estilo,'acuarela')
 assert.equal(p.escenas.length,6)
 assert.equal(narracionContinua(desdeProyecto(p)).texto,idea)
 assert.equal(narracionContinua(desdeProyecto(p)).video,60)
})
test('los seis estilos respetan el tiempo elegido y rechazan ajustes inválidos',()=>{
 for(const presetEstilo of ['cinematografico','epico','animacion2d','animacion3d','biblico','documental']){
  for(const duracion of [1,3,8,15,25,35,45,50,60]){
   const f=fichaGuiada({presetEstilo,duracion,idea:'El viaje',clip:5})
   const clips=esqueleto(f).flatMap(g=>g.clips)
   assert.equal(clips.length,f.clips)
   assert.equal(clips.reduce((s,c)=>s+c.duracion,0),duracion*60)
   if(presetEstilo==='biblico')assert.equal(f.clips,duracion*6)
  }
 }
 const base={presetEstilo:'documental',idea:'El mar',rangoDuracion:'30-40'}
 assert.equal(fichaGuiada(base).minutos,35)
 for(const x of [{duracion:0},{duracion:61},{idea:' '},{clip:0},{formato:'otro'},{presetEstilo:'constructor'}])assert.throws(()=>fichaGuiada({...base,...x}))
})

test('estilo libre vertical conserva la descripción en la ficha, las referencias y los clips',t=>{
 const {avanzar,s,proyecto}=laboratorio(t)
 const estiloLibre='Collage de papel con sombras suaves'
 const entrada={tipo:'iniciar',agente:'simulado',presetEstilo:'libre',formato:'9:16',duracion:1,modo:'guion',idea:'Una ola avanza sobre la arena.'}
 assert.throws(()=>fichaGuiada(entrada),/Describe el estilo/)
 assert.throws(()=>fichaGuiada({...entrada,estiloLibre:'x'.repeat(901)}),/900/)
 avanzar({...entrada,estiloLibre})
 avanzar({tipo:'confirmar'})
 const prod=desdeProyecto(s.abrir(proyecto))
 assert.equal(prod.ficha.estiloLibre,estiloLibre)
 assert.equal(prod.biblia.estilo,estiloLibre)
 for(const e of prod.escenas)for(const clip of e.clips)assert.ok(componerClip(prod,e,clip,1).includes(estiloLibre))
})

test('un guion largo conserva el final al revisar y confirmar el plan',t=>{
 const {avanzar}=laboratorio(t)
 const idea='El cielo sobre el mar cambia de color. '.repeat(1450)+'Termina el viaje.'
 const entrada={tipo:'iniciar',agente:'simulado',presetEstilo:'documental',duracion:60,modo:'guion',idea}
 const plan=avanzar(entrada)
 assert.equal(plan.estado.ficha.historia,idea)
 assert.equal(plan.estado.guia.idea,idea)
 const p=avanzar({tipo:'confirmar'}).proyecto
 assert.equal(narracionContinua(desdeProyecto(p)).texto,idea)
 assert.throws(()=>fichaGuiada({...entrada,idea:'x'.repeat(60001)}),/60000/)
})
