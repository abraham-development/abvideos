import {readFileSync,mkdirSync,rmSync,writeFileSync} from 'node:fs'
import {execFile} from 'node:child_process'
import {promisify} from 'node:util'
import {navegador} from './laminas.mjs'
import {ff,chrome} from '../faro/pintar.mjs'
import {delimiter,dirname,isAbsolute} from 'node:path'
import {path} from '../faro/escenas.mjs'
import {randomUUID} from 'node:crypto'

export async function grafico({texto}){
 const tmp=path('titulo-'+randomUUID())
 mkdirSync(tmp)
 try{
  const cli=process.env.ABVIDEOS_HYPERFRAMES_CLI
  if(cli){
   if(!isAbsolute(cli))throw Error('Configura una ruta absoluta a HyperFrames.')
   const titulo=texto.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
   const html=readFileSync(new URL('titulo.html',import.meta.url),'utf8')
   writeFileSync(tmp+'/index.html',html.replace('<h1>Título de apertura</h1>',()=>'<h1>'+titulo+'</h1>'))
   const env={HOME:tmp,USERPROFILE:tmp,TEMP:tmp,TMP:tmp,PATH:dirname(ff)+delimiter+process.env.PATH,
    HYPERFRAMES_BROWSER_PATH:chrome,HYPERFRAMES_CHROME_SANDBOX:'1',HYPERFRAMES_NO_TELEMETRY:'1',HYPERFRAMES_NO_UPDATE_CHECK:'1'}
   if(process.platform==='win32')for(const k of ['SystemRoot','WINDIR','COMSPEC','PATHEXT','ProgramFiles'])env[k]=process.env[k]
   await promisify(execFile)(process.execPath,[cli,'render','--workers','1','--fps','30','-o','titulo.mp4'],{cwd:tmp,env,timeout:180000,windowsHide:true})
   return {flujo:[readFileSync(tmp+'/titulo.mp4')],ext:'mp4'}
  }
  const browser=await navegador()
  try{
   const pagina=await browser.newPage({offline:true,viewport:{width:1280,height:720}})
   await pagina.setContent(readFileSync(new URL('titulo.html',import.meta.url),'utf8'))
   await pagina.evaluate(t=>{document.querySelector('h1').textContent=t},texto)
   for(let i=0;i<90;i++){
    await pagina.evaluate(t=>window.cuadro(t),i/30)
    await pagina.screenshot({path:tmp+'/'+i+'.png'})
   }
  }finally{await browser.close()}
  await promisify(execFile)(ff,['-v','error','-framerate','30','-i','%d.png','-c:v','libx264','-threads','2','-pix_fmt','yuv420p','titulo.mp4'],{cwd:tmp,timeout:60000})
  return {flujo:[readFileSync(tmp+'/titulo.mp4')],ext:'mp4'}
 }finally{rmSync(tmp,{recursive:true,force:true})}
}
