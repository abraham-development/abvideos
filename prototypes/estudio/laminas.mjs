import {chromium} from 'playwright'
import {resolve} from 'node:path'
import {mkdirSync,writeFileSync} from 'node:fs'
import {dir,pilotoMedios} from '../faro/pintar.mjs'
const base=resolve(import.meta.dirname,'../../.tools')
export async function navegador(){
 const tmp=pilotoMedios?resolve(dir,'tmp'):resolve(base,'estudio/tmp')
 mkdirSync(tmp,{recursive:true})
 const env={TEMP:tmp,TMP:tmp,HOME:tmp,USERPROFILE:tmp,LOCALAPPDATA:tmp,APPDATA:tmp}
 for(const k of ['SystemRoot','PATH','WINDIR','ProgramFiles','COMSPEC','PATHEXT','SystemDrive'])env[k]=process.env[k]
 return chromium.launch({executablePath:resolve(base,'browsers/chrome-win64/chrome.exe'),env,chromiumSandbox:true,headless:true})
}
export async function crearLaminas(pendientes){
 if(!pendientes.length)return
 const browser=await navegador()
 try{
  const page=await browser.newPage({offline:true})
  await page.addScriptTag({path:resolve(import.meta.dirname,'public/arte.js')})
  for(const {visual,ruta} of pendientes){
   const foto=await page.evaluate(v=>{
    const c=document.createElement('canvas')
    c.width=1600;c.height=900
    window.ilustrar(c,v)
    return c.toDataURL('image/jpeg',.95).split(',')[1]
   },visual)
   writeFileSync(ruta,Buffer.from(foto,'base64'))
  }
 }finally{await browser.close()}
}
