import {test} from 'node:test'
import assert from 'node:assert/strict'
import {montajeVacio,operar,aplicarPasos,fin} from '../prototypes/estudio/public/montaje.js'
import {interpretar} from '../prototypes/estudio/public/instrucciones.js'

const recursos=new Map([['a',{tipo:'video',datos:{duracion:600,audio:true}}],['musica',{tipo:'audio',datos:{duracion:900}}]])
let n=0
const ctx={recursos,id:()=>'k'+(++n)}
function base(){
 let {montaje:m,clips:[v]}=operar(montajeVacio(),{tipo:'agregar',recurso:'a'},ctx)
 ;({montaje:m}=operar(m,{tipo:'agregar',recurso:'musica',posicion:0},ctx))
 const r=operar(m,{tipo:'dividir',clip:v,cuadro:420},ctx)
 return {m:r.montaje,a:v,b:r.clips[0]}
}
const pista=(m,id)=>m.pistas.find(p=>p.id===id).clips
// Lo que importa del resultado, sin identificadores.
const firma=m=>JSON.stringify({pistas:m.pistas.map(p=>p.clips.map(({id,...c})=>c)),
 transiciones:m.transiciones.map(({id,a,b,...t})=>({...t,a:a&&fin(m.pistas.flatMap(p=>p.clips).find(c=>c.id===a)),b:b&&m.pistas.flatMap(p=>p.clips).find(c=>c.id===b).posicion}))})

test('«suaviza el corte del segundo 14» da lo mismo que la transición manual',()=>{
 const {m,a,b}=base()
 const r=interpretar('Suaviza el corte del segundo 14 y conserva la voz.',{montaje:m})
 assert.equal(r.estado,'aplicar')
 assert.deepEqual(r.pasos,[{accion:'disolver',corte:420,duracion:30}])
 assert.deepEqual(r.hechos,['Disolución de 1 s en el corte de 00:14.'])
 assert.match(r.notas[0],/conserva la voz/)
 const manual=operar(m,{tipo:'transicion',pista:'video',a,b,efecto:'disolucion',duracion:30},ctx).montaje
 assert.equal(firma(aplicarPasos(m,r.pasos,ctx).montaje),firma(manual))
 assert.deepEqual(interpretar('disolución rápida en 00:14',{montaje:m}).pasos,[{accion:'disolver',corte:420,duracion:15}])
 assert.deepEqual(interpretar('transición de 2 segundos en el segundo 14',{montaje:m}).pasos,[{accion:'disolver',corte:420,duracion:60}])
})

test('lo que requiere generación queda pendiente y se explica antes de aplicar el resto',()=>{
 const {m}=base()
 const r=interpretar('Haz que llueva en los dos planos, suaviza el cambio entre ellos y conserva la voz',{montaje:m,seleccion:{inicio:300,fin:600}})
 assert.equal(r.estado,'confirmar')
 assert.equal(r.pasos.length,1)
 assert.match(r.pendientes[0],/«Haz que llueva en los dos planos» requiere generar.*simulados/)
 const solo=interpretar('Cambia el cielo por uno de noche',{montaje:m})
 assert.deepEqual([solo.estado,solo.pasos.length,solo.pendientes.length],['nada',0,1])
 assert.match(interpretar('Encuentra todas las pausas de la entrevista',{montaje:m}).pendientes[0],/analizar el material/)
 assert.match(interpretar('Hazlo más épico',{montaje:m}).pendientes[0],/No entendí/)
})

test('si falta un dato pregunta en lugar de suponer',()=>{
 let {m,b}=base()
 ;({montaje:m}=operar(m,{tipo:'dividir',clip:b,cuadro:500},ctx))
 const r=interpretar('Suaviza el corte',{montaje:m,seleccion:{inicio:0,fin:900}})
 assert.equal(r.estado,'pregunta')
 assert.match(r.pregunta,/Hay 2 cortes: 00:14, 00:16:20/)
 assert.equal(interpretar('Suaviza todos los cortes',{montaje:m,seleccion:{inicio:0,fin:900}}).pasos.length,2)
 assert.match(interpretar('Suaviza el corte del segundo 25',{montaje:m}).pregunta,/No hay un corte cerca de 00:25/)
 assert.match(interpretar('Corta aquí',{montaje:m}).pregunta,/En qué segundo/)
 assert.match(interpretar('Añade un subtítulo de 1 a 2',{montaje:m}).pregunta,/Qué texto/)
 assert.match(interpretar('Recupera la imagen',{montaje:m}).pregunta,/De qué versión/)
 assert.match(interpretar('Quita esto',{montaje:m}).pregunta,/Qué tramo/)
 assert.equal(interpretar('',{montaje:m}).estado,'pregunta')
 assert.match(interpretar('Corta en 5',{montaje:null}).pregunta,/arma el montaje/)
})

test('volumen por tramo, cortes, tramos vacíos, subtítulos, fundidos, mover y recuperar',()=>{
 const {m}=base()
 const vol=interpretar('Baja la música entre 00:10 y 00:20',{montaje:m})
 assert.deepEqual(vol.pasos,[{accion:'volumen',pista:'musica',inicio:300,fin:600,valor:.5}])
 const conVolumen=aplicarPasos(m,vol.pasos,ctx).montaje
 assert.deepEqual(pista(conVolumen,'musica').map(c=>[c.posicion,c.volumen??1]),[[0,1],[300,.5],[600,1]])
 assert.equal(interpretar('Sube la música al 120 %',{montaje:m}).pasos[0].valor,1.2)
 assert.equal(interpretar('Silencia el audio original de 1 a 2 segundos',{montaje:m}).pasos[0].pista,'original')

 assert.deepEqual(interpretar('Corta en el segundo 5',{montaje:m}).pasos,[{accion:'dividir',cuadro:150}])
 const cortado=aplicarPasos(m,interpretar('Corta en el segundo 5',{montaje:m}).pasos,ctx).montaje
 assert.equal(pista(cortado,'video').length,3)

 const quitar=interpretar('Quita la imagen de 10 a 12 segundos',{montaje:m})
 assert.deepEqual(quitar.pasos,[{accion:'vaciar',inicio:300,fin:360,pistas:['video']}])
 const hueco=aplicarPasos(m,quitar.pasos,ctx).montaje
 assert.deepEqual(pista(hueco,'video').map(c=>[c.posicion,fin(c)]),[[0,300],[360,420],[420,600]])
 assert.equal(pista(hueco,'original').length,2,'El sonido no se toca')

 assert.deepEqual(interpretar('Añade el subtítulo «Hola mar» de 2 a 4.',{montaje:m}).pasos,[{accion:'subtitulo',inicio:60,fin:120,texto:'Hola mar'}])
 const negro=interpretar('Fundido a negro al final',{montaje:m})
 assert.deepEqual(negro.pasos,[{accion:'negro',al:'final',cuadro:600,duracion:30}],'Al final de la imagen, no de la música')
 assert.equal(aplicarPasos(m,negro.pasos,ctx).montaje.transiciones[0].tipo,'negro')

 const mover=interpretar('Mueve el clip del segundo 15 al 25',{montaje:m})
 assert.deepEqual(mover.pasos,[{accion:'mover',desde:450,hasta:750}])
 assert.deepEqual(pista(aplicarPasos(m,mover.pasos,ctx).montaje,'video').map(c=>c.posicion),[0,750])

 const anterior=structuredClone(m)
 const recuperar=interpretar('Recupera la imagen de la versión 3 en este tramo',{montaje:hueco,seleccion:{inicio:300,fin:600}})
 assert.deepEqual(recuperar.pasos,[{accion:'restaurar',revision:3,inicio:300,fin:600,pistas:['video']}])
 const vuelto=aplicarPasos(hueco,recuperar.pasos,{...ctx,versiones:v=>v===3?anterior:null}).montaje
 assert.deepEqual(pista(vuelto,'video').map(c=>[c.posicion,fin(c)]),[[0,300],[300,420],[420,600]])
 assert.throws(()=>aplicarPasos(m,[{accion:'disolver',corte:111,duracion:30}],ctx),/Ya no hay un corte en 00:03/)
})

test('una condición de análisis no se convierte en una edición de todo el tramo',()=>{
 const opciones={montaje:base().m,seleccion:{inicio:30,fin:120}}
 for(const texto of ['Baja la música mientras habla la narradora entre 00:10 y 00:20',
  'Elimina los silencios','Quita el ruido del audio','Borra las pausas de 1 a 3']){
  const r=interpretar(texto,opciones)
  assert.equal(r.estado,'nada',texto)
  assert.deepEqual(r.pasos,[])
  assert.match(r.pendientes[0],/analizar/)
 }
 const mezcla=interpretar('Elimina los silencios y corta en el segundo 5',opciones)
 assert.equal(mezcla.estado,'confirmar')
 assert.deepEqual(mezcla.pasos,[{accion:'dividir',cuadro:150}])
})

test('solo vacía destinos claros y respeta las negaciones',()=>{
 const opciones={montaje:base().m,seleccion:{inicio:30,fin:120}}
 for(const texto of ['Quita el logo','Borra la marca de agua del video','No cortar en el segundo 5','Quita todo excepto la voz']){
  assert.equal(interpretar(texto,opciones).estado,'pregunta',texto)
 }
 assert.deepEqual(interpretar('Quita el audio del video',opciones).pasos[0].pistas,['original'])
 assert.deepEqual(interpretar('Quita todo',opciones).pasos,[{accion:'vaciar',inicio:30,fin:120}])
})

test('los tiempos, signos y órdenes entre comillas solo son texto de subtítulo',()=>{
 const opciones={montaje:base().m}
 const texto='Corta en el segundo 5, baja la música y elimina los silencios. Lluvia.'
 const r=interpretar('Añade el subtítulo «'+texto+'» de 1,5 a 3.5 segundos y corta en el segundo 8',opciones)
 assert.deepEqual(r.pasos,[{accion:'subtitulo',inicio:45,fin:105,texto},{accion:'dividir',cuadro:240}])
 assert.equal(interpretar('Pon el subtítulo «Hola, corta en el segundo 3',opciones).estado,'pregunta')
})
