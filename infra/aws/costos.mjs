// Referencia Linux x86 us-east-1, 20 GB de disco temporal incluidos.
// https://aws.amazon.com/fargate/pricing/
export function escenario(trabajos,segundos,otrosUSD){
 if(!Number.isSafeInteger(trabajos)||trabajos<0||!Number.isSafeInteger(segundos)||segundos<=0||
    (otrosUSD!==undefined&&(!Number.isFinite(otrosUSD)||otrosUSD<0)))throw Error('Escenario inválido')
 const computo=trabajos*Math.max(60,segundos)*(4*0.000011244+8*0.000001235)
 const total=otrosUSD===undefined?null:computo+otrosUSD
 return {computo,total,estado:computo>5||total>5?'supera el objetivo':total===null?'faltan costos':'dentro del objetivo'}
}
if(import.meta.main){
 for(const trabajos of [0,30,120]){
  const {computo,estado}=escenario(trabajos,900)
  console.log(trabajos,'trabajos de 15 min · CPU y memoria US$',computo.toFixed(2),'·',estado)
 }
}
