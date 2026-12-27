#!/usr/bin/env node
import {randomUUID} from 'node:crypto'
import {existsSync,mkdirSync,readFileSync,writeFileSync} from 'node:fs'
import {resolve} from 'node:path'
import {fileURLToPath} from 'node:url'
import {llamar} from '../mcp/cliente-estudio.mjs'
import {herramientas} from '../mcp/herramientas.mjs'

const raizRepo=resolve(fileURLToPath(new URL('../..',import.meta.url)))
const rutaMcp=resolve(raizRepo,'prototypes/mcp/servidor.mjs')
const rutaSkill=resolve(raizRepo,'skills/abvideos-director/SKILL.md')

function ayuda(){
 console.log(`ABVideos CLI — Puente local hacia el estudio visual (puerto ${process.env.ABVIDEOS_PUERTO||4173})

Uso:
  abvideos proyectos
  abvideos abrir <proyecto>
  abvideos estado <proyecto>
  abvideos pedidos <proyecto> [--estado pendiente|resuelto|descartado|todos]
  abvideos decision pedir <proyecto> --revision <n> --paso <paso> --titulo <texto> --tipo <tipo> [--mensaje <texto>] [--vista <vista>] [--opciones '<json>'] [--minimo <n>] [--maximo <n>]
  abvideos decision leer <proyecto> [--decision <id>] [--esperar] [--timeout <seg>]
  abvideos tool <nombre> [--json '<objeto>' | --archivo <ruta.json>]
  abvideos tools
  abvideos init [carpeta]

Variables de entorno:
  ABVIDEOS_PUERTO   Puerto local del estudio (por defecto 4173)`)
}

function banderas(args){
 const pos=[],opts={}
 for(let i=0;i<args.length;i++){
  const a=args[i]
  if(a.startsWith('--')){
   const k=a.slice(2)
   const sig=args[i+1]
   if(sig===undefined||sig.startsWith('--'))opts[k]=true
   else{opts[k]=sig;i++}
  }else pos.push(a)
 }
 return {pos,opts}
}

const esperarMs=ms=>new Promise(r=>setTimeout(r,ms))

function initCarpeta(destino){
 const dir=resolve(destino||'.')
 mkdirSync(dir,{recursive:true})
 // 1. .mcp.json para Claude Code (preserva servidores previos si ya existe)
 const mcpArchivo=resolve(dir,'.mcp.json')
 let mcpJson={mcpServers:{}}
 if(existsSync(mcpArchivo)){
  try{mcpJson=JSON.parse(readFileSync(mcpArchivo,'utf8'))}catch{}
  mcpJson.mcpServers??={}
 }
 mcpJson.mcpServers.abvideos={type:'stdio',command:'node',args:[rutaMcp]}
 writeFileSync(mcpArchivo,JSON.stringify(mcpJson,null,2)+'\n','utf8')

 // 2. .codex/config.toml para Codex (solo si no contiene ya abvideos)
 const codexDir=resolve(dir,'.codex')
 mkdirSync(codexDir,{recursive:true})
 const codexArchivo=resolve(codexDir,'config.toml')
 const tomlRuta=rutaMcp.replace(/\\/g,'\\\\')
 const bloque=`\n[mcp_servers.abvideos]\ncommand = "node"\nargs = ["${tomlRuta}"]\n`
 if(!existsSync(codexArchivo)){
  writeFileSync(codexArchivo,'# Configuración MCP local generada por ABVideos CLI\n'+bloque.trimStart(),'utf8')
 }else{
  const actual=readFileSync(codexArchivo,'utf8')
  if(!actual.includes('[mcp_servers.abvideos]'))writeFileSync(codexArchivo,actual.trimEnd()+'\n'+bloque,'utf8')
 }

 // 3. Copiar SKILL.md portable en .abvideos/SKILL.md
 const abDir=resolve(dir,'.abvideos')
 mkdirSync(abDir,{recursive:true})
 const skillDest=resolve(abDir,'SKILL.md')
 if(existsSync(rutaSkill))writeFileSync(skillDest,readFileSync(rutaSkill,'utf8'),'utf8')

 return {carpeta:dir,archivos:{mcp:mcpArchivo,codex:codexArchivo,skill:skillDest},
  siguiente:'Inicia el estudio con npm start, abre http://127.0.0.1:4173/#agente y ejecuta Codex o Claude Code en esta carpeta.'}
}

async function ejecutar(argv){
 const [cmd,...resto]=argv
 if(!cmd||cmd==='ayuda'||cmd==='--help'||cmd==='-h'){ayuda();return}
 const {pos,opts}=banderas(resto)

 if(cmd==='init'){
  console.log(JSON.stringify(initCarpeta(pos[0]),null,2))
  return
 }
 if(cmd==='tools'){
  for(const h of herramientas)console.log(`${h.name.padEnd(26)} ${h.annotations.readOnlyHint?'[lectura] ':'[escritura]'} ${h.description}`)
  return
 }
 if(cmd==='proyectos'){
  console.log(JSON.stringify(await llamar('listar_proyectos',{}),null,2))
  return
 }
 if(cmd==='abrir'){
  if(!pos[0])throw Error('Indica el identificador del proyecto: abvideos abrir <proyecto>')
  console.log(JSON.stringify(await llamar('abrir_proyecto',{proyecto:pos[0]}),null,2))
  return
 }
 if(cmd==='estado'){
  if(!pos[0])throw Error('Indica el identificador del proyecto: abvideos estado <proyecto>')
  console.log(JSON.stringify(await llamar('consultar_estado',{proyecto:pos[0]}),null,2))
  return
 }
 if(cmd==='pedidos'){
  if(!pos[0])throw Error('Indica el identificador del proyecto: abvideos pedidos <proyecto>')
  const datos={proyecto:pos[0],...(opts.estado?{estado:opts.estado}:{})}
  console.log(JSON.stringify(await llamar('leer_pedidos_usuario',datos),null,2))
  return
 }
 if(cmd==='decision'){
  const sub=pos[0],proyecto=pos[1]
  if(sub==='pedir'){
   if(!proyecto)throw Error('Uso: abvideos decision pedir <proyecto> --revision <n> --paso <paso> --titulo <t> --tipo <tipo>')
   const datos={
    proyecto,revision:Number(opts.revision),solicitud:opts.solicitud||randomUUID(),
    paso:opts.paso,titulo:opts.titulo,tipo:opts.tipo,
    ...(opts.mensaje?{mensaje:opts.mensaje}:{}),
    ...(opts.vista?{vista:opts.vista}:{}),
    ...(opts.opciones?{opciones:JSON.parse(opts.opciones)}:{}),
    ...(opts.minimo!==undefined?{minimo:Number(opts.minimo)}:{}),
    ...(opts.maximo!==undefined?{maximo:Number(opts.maximo)}:{})
   }
   console.log(JSON.stringify(await llamar('pedir_decision',datos),null,2))
   return
  }
  if(sub==='leer'){
   if(!proyecto)throw Error('Uso: abvideos decision leer <proyecto> [--decision <id>] [--esperar]')
   const datos={proyecto,...(opts.decision?{decision:opts.decision}:{})}
   const limiteMs=(Number(opts.timeout)||300)*1000
   const inicio=Date.now()
   while(true){
    const r=await llamar('consultar_decision',datos)
    if(!opts.esperar||!r.decision||r.decision.estado!=='pendiente'||Date.now()-inicio>=limiteMs){
     console.log(JSON.stringify(r,null,2))
     return
    }
    await esperarMs(500)
   }
  }
  throw Error('Subcomando de decision inválido. Usa: pedir | leer')
 }
 if(cmd==='tool'){
  const nombre=pos[0]
  if(!nombre)throw Error('Uso: abvideos tool <nombre> [--json \'{...}\' | --archivo ruta.json]')
  const t=herramientas.find(x=>x.name===nombre)
  if(!t)throw Error('Herramienta desconocida: '+nombre)
  const crudo=opts.archivo?readFileSync(resolve(opts.archivo),'utf8'):(opts.json||'{}')
  const datos=JSON.parse(crudo)
  if(!t.annotations.readOnlyHint&&!datos.solicitud)datos.solicitud=randomUUID()
  console.log(JSON.stringify(await llamar(nombre,datos),null,2))
  return
 }
 throw Error('Comando desconocido: '+cmd+'. Usa "abvideos ayuda".')
}

ejecutar(process.argv.slice(2)).catch(e=>{
 console.error('Error:',e.message)
 process.exit(1)
})
