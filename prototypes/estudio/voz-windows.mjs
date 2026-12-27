import {execFile} from 'node:child_process'
import {promisify} from 'node:util'
import {resolve} from 'node:path'
const ejecutar=promisify(execFile)
const voz=resolve(import.meta.dirname,'../faro/voz.ps1')
// PowerShell 7 si está en el PATH. Si no, el de Windows con la política de PowerShell 7
// solo para este proceso. Las directivas de grupo siguen prevaleciendo.
const consolas=[['pwsh.exe',[]],['powershell.exe',['-ExecutionPolicy','RemoteSigned']]]
let consola
async function powershell(args,opciones){
 for(const [exe,extra] of consola?[consola]:consolas){
  try{
   const r=await ejecutar(exe,['-NoProfile','-NonInteractive',...extra,...args],opciones)
   consola=[exe,extra]
   return r
  }catch(e){if(e.code!=='ENOENT')throw e}
 }
 throw Error('Falta PowerShell para la voz de Windows.')
}

export function sintetizarWindows(pedido,cwd){
 return powershell(['-File',voz,'-Pedido',pedido],{cwd,windowsHide:true,timeout:90000})
}
