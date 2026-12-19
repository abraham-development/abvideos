import {once} from 'node:events'
import {randomUUID} from 'node:crypto'
import {execFileSync} from 'node:child_process'
import {mkdirSync,readFileSync} from 'node:fs'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'
import {setTimeout as esperar} from 'node:timers/promises'
import {ff} from '../prototypes/faro/pintar.mjs'
import {iniciar} from '../prototypes/estudio/servidor.mjs'
import {cliente,api as web} from './abvideos-mcp.mjs'

const dir=resolve('.tools/editor-pruebas')
mkdirSync(dir,{recursive:true})
const video=resolve(dir,'corte-con-pausa.mp4')
execFileSync(ff,['-v','error','-y','-f','lavfi','-i','color=black:s=320x180:r=30:d=2[b];color=white:s=320x180:r=30:d=2[w];[b][w]concat=n=2:v=1:a=0',
 '-f','lavfi','-i',"sine=frequency=440:sample_rate=48000:d=4,volume=enable='between(t,1,2)':volume=0",
 '-c:v','libx264','-c:a','aac',video],{windowsHide:true})
const server=iniciar('analisis-'+randomUUID(),0,null,null)
await once(server,'listening')
const puerto=server.address().port,origin='http://127.0.0.1:'+puerto
const api=(n,d)=>web(puerto,n,d)
let mcp
try{
 const base=await api('crear',{tipo:'video',titulo:'Contrastes'})
 const {proyecto}=base
 const entrada=await fetch(origin+'/api/importar?proyecto='+proyecto+'&nombre=corte.mp4',
  {method:'POST',headers:{Origin:origin,'Content-Type':'application/octet-stream'},body:readFileSync(video)})
 const {recurso}=await entrada.json()
 const armado=await api('editar-montaje',{proyecto,revision:base.revision,operacion:{tipo:'agregar',recurso}})
 const {proyecto:p}=await api('editar-montaje',{proyecto,revision:armado.proyecto.revision,operacion:{tipo:'dividir',clip:armado.clips[0],cuadro:60}})
 const v={proyecto,revision:p.revision},zona={...v,inicio:15,fin:105}
 async function listo({trabajo}){
  for(let i=0;i<200;i++){
   const r=await api('resultados-tramo',{proyecto,trabajo})
   if(r.estado==='listo')return r
   assert.notEqual(r.estado,'fallido',r.modo)
   await esperar(200)
  }
  assert.fail('Tiempo agotado')
 }
 assert.equal((await api('resultados-tramo',{proyecto})).items.length,0)
 const corte=await api('analizar-tramo',{...zona,modo:'escenas'})
 assert.equal((await api('analizar-tramo',{...zona,modo:'escenas'})).trabajo,corte.trabajo)
 const resultado=await listo(corte)
 assert.deepEqual(resultado.resultado.cortes,[60])
 const {silencios}= (await listo(await api('analizar-tramo',{...zona,modo:'silencios'}))).resultado
 assert.ok(Math.abs(silencios[0].inicio-30)<=2&&Math.abs(silencios[0].fin-60)<=2)
 const otro=await api('crear',{tipo:'video',titulo:'Otro'})
 await assert.rejects(api('resultados-tramo',{proyecto:otro.proyecto,trabajo:corte.trabajo}),/inexistente/)
 const partes=await listo(await api('analizar-tramo',{...zona,modo:'separar'}))
 for(const url of [partes.centro,partes.lados])assert.equal((await fetch(origin+url,{method:'HEAD'})).status,200)
 console.log('Corte, silencio, separación, reutilización y aislamiento verificados.')
 await api('control-produccion',{...v,accion:'compartir'})
 mcp=await cliente(puerto)
 const pedir={...zona,modo:'lluvia',tope:3,solicitud:randomUUID()}
 await assert.rejects(mcp('analizar_tramo',pedir),/presupuesto/)
 await api('control-produccion',{...v,accion:'aprobar',limite:4})
 const lluvia=await mcp('analizar_tramo',pedir)
 assert.deepEqual(await mcp('analizar_tramo',pedir),lluvia)
 await assert.rejects(mcp('analizar_tramo',{...pedir,modo:'noche',solicitud:randomUUID()}),/presupuesto/)
 const {trabajo}=await listo(lluvia)
 const previo=await mcp('resultados_tramo',{proyecto,trabajo})
 for(const url of [previo.original,previo.variante])assert.equal((await fetch(url,{method:'HEAD'})).status,200)
 assert.equal((await mcp('consultar_presupuesto',{proyecto})).consumido,3)
 const propuesta=await mcp('consultar_presupuesto',{proyecto})
 assert.equal(propuesta.reservado,0)
 assert.equal(propuesta.margen,1)
 const opcion={...v,trabajo,accion:'aplicar',solicitud:randomUUID()}
 await api('control-produccion',{...v,accion:'pausar'})
 await assert.rejects(mcp('resolver_tramo',opcion),/pausa/)
 await api('control-produccion',{...v,accion:'continuar'})
 const aplicado=await mcp('resolver_tramo',opcion)
 assert.equal(aplicado.revision,p.revision+1)
 const m=(await api('abrir',{proyecto})).contexto.montaje
 assert.deepEqual(m.pistas.slice(0,-1),p.contexto.montaje.pistas)
 const c=m.pistas.at(-1).clips[0]
 assert.deepEqual([c.posicion,c.salida],[15,90])
 console.log('Presupuesto, pausa, reserva única y aplicación por MCP verificados.')
 const nuevo={...v,revision:aplicado.revision}
 const corto={...nuevo,inicio:0,fin:30,modo:'noche',tope:1}
 const noche=await api('analizar-tramo',corto)
 const mod=await api('editar-montaje',{...nuevo,operacion:{tipo:'subtitulo',posicion:0,duracion:30,texto:'Cambio manual'}})
 await listo(noche)
 const actual={proyecto,revision:mod.proyecto.revision,trabajo:noche.trabajo}
 await assert.rejects(api('resolver-tramo',{...actual,accion:'aplicar'}),/Cambió/)
 await api('resolver-tramo',{...actual,accion:'descartar'})
 assert.equal((await mcp('consultar_presupuesto',{proyecto})).consumido,4)
 console.log('Revisión tardía y descarte sin duplicar crédito verificados.')
 if(process.argv.includes('--voz')){
  const wav=resolve(dir,'prueba-dictado.wav')
  execFileSync('pwsh.exe',['-NoProfile','-NonInteractive','-Command',`
   $ErrorActionPreference='Stop'
   Add-Type -AssemblyName System.Speech
   $voz=[System.Speech.Synthesis.SpeechSynthesizer]::new()
   try{
    $voz.SelectVoiceByHints([System.Speech.Synthesis.VoiceGender]::NotSet,[System.Speech.Synthesis.VoiceAge]::NotSet,0,[System.Globalization.CultureInfo]::GetCultureInfo('es-ES'))
    $voz.SetOutputToWaveFile($env:ABVIDEOS_PRUEBA_WAV)
    $voz.Speak('Hola, buenos días. Esta es una prueba de sonido.')
   }finally{$voz.Dispose()}`],{windowsHide:true,env:{...process.env,ABVIDEOS_PRUEBA_WAV:wav}})
  const audio=await fetch(origin+'/api/importar?proyecto='+proyecto+'&nombre=voz.wav',
   {method:'POST',headers:{Origin:origin,'Content-Type':'application/octet-stream'},body:readFileSync(wav)})
  const voz=await audio.json()
  const conVoz=await api('editar-montaje',{proyecto,revision:actual.revision,operacion:{tipo:'agregar',pista:'voz',recurso:voz.recurso,posicion:120}})
  const revision=conVoz.proyecto.revision
  const r=await listo(await api('analizar-tramo',{proyecto,revision,inicio:120,fin:120+voz.datos.duracion,modo:'transcribir'}))
  assert.ok(r.resultado.frases.length>=1)
  assert.ok(r.resultado.frases.every(x=>x.inicio>=120))
  const subtitulado=await api('resolver-tramo',{proyecto,revision,trabajo:r.trabajo,accion:'aplicar'})
  assert.equal(subtitulado.proyecto.contexto.montaje.pistas.at(-1).clips.length,r.resultado.frases.length)
  console.log('Transcripción de voz local y creación de subtítulos verificadas.',r.resultado.frases.map(x=>x.texto))
 }
}finally{mcp?.cerrar();server.close()}
