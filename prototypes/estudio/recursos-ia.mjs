import {randomUUID} from 'node:crypto'
import {exigir} from '../motor/base.mjs'
import {path} from '../faro/escenas.mjs'
import {conector,maxAudio} from './conectores.mjs'
import {grafico} from './grafico.mjs'
import {mezclaLocal} from './analizar-tramo.mjs'
import {rmSync} from 'node:fs'

// Tarifas internas por solicitud. El operador define el límite global en créditos.
export const tarifas={texto:1,voz:5,transcripcion:5,video:50,grafico:0}
const servidores=new WeakSet()
export function recursosIA({db,org,ses,editor,env=process.env,conectar=conector,activo=false}){
 if(!servidores.has(db)){
  db.exec("UPDATE solicitudes_ia SET estado=CASE WHEN estado='espera' OR costo=0 THEN 'fallido' ELSE 'conciliar' END WHERE estado IN ('espera','procesando')")
  servidores.add(db)
 }
 const uno=(sql,...a)=>db.prepare(sql).get(org,...a)
 const estado=(id,valor,resultado=null)=>db.prepare('UPDATE solicitudes_ia SET estado=?,resultado=? WHERE org=? AND trabajo=?')
  .run(valor,JSON.stringify(resultado),org,id)
 function consultar({proyecto,trabajo}){
  const fila=uno('SELECT estado,costo,resultado FROM solicitudes_ia WHERE org=? AND proyecto=? AND trabajo=?',proyecto,trabajo)
  exigir(fila,'Trabajo inexistente.')
  return {proyecto,trabajo,estado:fila.estado,creditos:fila.costo,resultado:JSON.parse(fila.resultado)}
 }
 function iniciar(d,presupuesto,tramo=null){
  const {tipo,proyecto,texto}=d,costo=tarifas[tipo],trabajo=randomUUID()
  exigir(activo,'El servicio de recursos está desactivado.')
  exigir(d.aceptarCreditos===costo,'Confirma la tarifa de '+costo+' créditos.')
  const mes=new Date().toISOString().slice(0,7)
  if(costo){
   const limite=db.prepare('SELECT cantidad FROM limite_ia WHERE id=1').get()?.cantidad??Number(env.ABVIDEOS_IA_MENSUAL??0)
   const total=db.prepare("SELECT coalesce(sum(costo),0) n FROM solicitudes_ia WHERE mes=? AND estado!='fallido'").get(mes).n
   exigir(Number.isSafeInteger(limite)&&total+costo<=limite,'Límite mensual insuficiente.')
   exigir(presupuesto.margen>=costo,'Saldo o autorización del proyecto insuficiente.')
  }
  exigir(!db.prepare("SELECT 1 FROM solicitudes_ia WHERE estado IN ('espera','procesando')").get(),'Hay una generación activa. Intenta más tarde.')
  let archivo
  if(tramo){
   exigir(presupuesto.compartido&&!presupuesto.pausa,'Activa y autoriza el proyecto en MCP.')
   archivo=path('tramo-'+trabajo+'.wav')
  }else if(tipo==='transcripcion'){
   const audio=ses.recursos(proyecto).find(r=>r.recurso===d.recurso&&r.tipo==='audio'&&/\.(mp3|wav)$/.test(r.archivo))
   exigir(audio&&audio.datos.bytes<=maxAudio,'Selecciona un MP3 o WAV importado de hasta 64 MiB.')
   archivo=path(audio.archivo)
  }else exigir(texto?.trim()&&(tipo!=='grafico'||texto.length<=56),'Revisa el texto. El título admite hasta 56 caracteres.')
  const ejecutar=tipo==='grafico'?grafico:conectar(tipo,{env})
  db.prepare("INSERT INTO solicitudes_ia(org,proyecto,trabajo,mes,tipo,costo,estado) VALUES(?,?,?,?,?,?,'espera')").run(org,proyecto,trabajo,mes,tipo,costo)
  const vigente=()=>db.isOpen&&!!uno("SELECT 1 FROM produccion WHERE org=? AND proyecto=? AND acceso=1 AND pausa='' AND NOT EXISTS(SELECT 1 FROM estado_cuentas WHERE org=produccion.org AND pausada=1) AND NOT EXISTS(SELECT 1 FROM archivados a WHERE a.org=produccion.org AND a.proyecto=produccion.proyecto)",proyecto)
  setImmediate(async()=>{
   let enviado=false
   try{
    if(!uno("SELECT 1 FROM solicitudes_ia WHERE org=? AND trabajo=? AND estado='espera'",trabajo))return
    if(!vigente()||ses.abrir(proyecto).revision!==d.revision)throw Error()
    estado(trabajo,'procesando')
    if(tramo)await mezclaLocal(tramo,archivo)
    if(!vigente()||costo&&!uno("SELECT 1 FROM produccion WHERE org=? AND proyecto=? AND limite IS NOT NULL AND vence>?",proyecto,Date.now()))throw Error()
    enviado=costo>0
    const remoto=id=>db.prepare('UPDATE solicitudes_ia SET remoto=? WHERE org=? AND trabajo=?').run(id,org,trabajo)
    const r=await ejecutar({texto,archivo,remoto})
    if(!vigente())throw Error()
    let resultado
    if(r.flujo){
     const recurso=await editor.importar(r.flujo,{proyecto,nombre:tipo+'-'+trabajo+'.'+r.ext},undefined,vigente)
     resultado={recurso:recurso.recurso}
    }else{
     exigir(typeof r.texto==='string'&&r.texto.trim()&&r.texto.length<=60000,'Texto inválido.')
     resultado={texto:r.texto}
     if(tramo){
      const partes=r.texto.trim().match(/[\s\S]{1,100}/gu)
      const tiempo=i=>d.inicio+Math.floor(i*(d.fin-d.inicio)/partes.length)
      const frases=partes.map((texto,i)=>({texto,inicio:tiempo(i),fin:tiempo(i+1)}))
      db.prepare("UPDATE ensayos_editor SET estado='listo',resultado=? WHERE org=? AND trabajo=?").run(JSON.stringify({frases}),org,trabajo)
     }
    }
    estado(trabajo,'listo',resultado)
   }catch{
    if(db.isOpen){
     estado(trabajo,enviado?'conciliar':'fallido')
     if(tramo)db.prepare("UPDATE ensayos_editor SET estado='fallido' WHERE org=? AND trabajo=?").run(org,trabajo)
    }
   }finally{if(tramo)rmSync(archivo,{force:true})}
  })
  return consultar({proyecto,trabajo})
 }
 return {consultar,iniciar,activo}
}
