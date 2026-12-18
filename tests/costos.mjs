import assert from 'node:assert/strict'
// USD. Hipótesis de consumo y operación en docs/business/ANALISIS_COSTOS.md.
const modos={economica:0,equilibrada:1,premium:6}
function estimar(min,clipsPorMin){
 const tokens=((2000+min*1000)*0.30+min*500*1.20)/1e6
 const imagenes=(2+min*6)*0.014
 const voz=min*850*30/1e6
 const clips=min*clipsPorMin*6*0.10
 const ia=tokens+imagenes+voz+clips
 const reintentos=ia*0.10, fallos=ia*0.05
 const musica=0, almacenamiento=min*0.08*0.025, transferencia=min*0.04*0.10
 const proceso=min*0.01, render=min*0.02, infraestructura=0.10
 const costo=ia+reintentos+fallos+musica+almacenamiento+transferencia+proceso+render+infraestructura
 // Sensibilidad con un cambio hipotético de S/ 3,50 por USD.
 const piso=3.50/3.50
 const umbral=Math.max((costo+0.20)/(1-0.0399),costo+piso)
 const comision=Math.max(piso,umbral*0.0399+0.20)
 assert.ok(Math.abs(umbral-comision-costo)<1e-9)
 return {min,tokens,imagenes,voz,clips,reintentos,fallos,musica,almacenamiento,transferencia,proceso,render,infraestructura,costo,umbral}
}
let previo=0
for(const min of [3,5,10,20,30,50,60]){
 const filas=Object.values(modos).map(n=>estimar(min,n))
 const [a,b,c]=filas.map(f=>f.costo)
 assert.ok(a>previo&&a<b&&b<c)
 assert.ok(Math.abs(b-a-min*0.69)<1e-9)
 previo=a
 if(process.argv.includes('--detalle'))console.table(filas)
 console.log('|'+[min,...filas.map(x=>x.costo.toFixed(2)),...filas.map(x=>(Math.ceil(x.umbral*100)/100).toFixed(2))].join('|')+'|')
}
