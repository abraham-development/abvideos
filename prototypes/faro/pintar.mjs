import {chromium} from 'playwright'
import {resolve} from 'node:path'
import {mkdirSync,writeFileSync,readFileSync} from 'node:fs'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import assert from 'node:assert/strict'
const herramientas=resolve(import.meta.dirname,'../../.tools')
export const pilotoMedios=process.env.ABVIDEOS_PILOTO_ID
if(pilotoMedios!==undefined&&!/^funnel-[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/.test(pilotoMedios))
 throw Error('Identificador inválido para el laboratorio de Funnel.')
export const dir=resolve(herramientas,pilotoMedios??'faro')
const linux=process.platform==='linux'
export const ff=linux?'/usr/bin/ffmpeg':resolve(dir,'../media/ffmpeg-9.1-essentials_build/bin/ffmpeg.exe')
export const probe=linux?'/usr/bin/ffprobe':resolve(ff,'../ffprobe.exe')
export const chrome=linux?'/usr/bin/google-chrome-stable':resolve(herramientas,'browsers/chrome-win64/chrome.exe')
export const arte=readFileSync(resolve(import.meta.dirname,'arte.js'),'utf8')
export const historia=JSON.parse(readFileSync(resolve(import.meta.dirname,'historia.json')))
mkdirSync(dir,{recursive:true})
export async function pintar(tareas,preview=false){
 if(!tareas.length)return
 const tmp=resolve(dir,'tmp')
 mkdirSync(tmp,{recursive:true})
 const env={TEMP:tmp,TMP:tmp,HOME:tmp,USERPROFILE:tmp,LOCALAPPDATA:tmp,APPDATA:tmp}
 for(const k of ['SystemRoot','PATH','WINDIR','ProgramFiles','COMSPEC','PATHEXT','SystemDrive'])env[k]=process.env[k]
 const browser=await chromium.launch({executablePath:chrome,headless:true,chromiumSandbox:true,env})
 try{
  const page=await browser.newPage({offline:true,viewport:{width:1280,height:720}})
  await page.addScriptTag({content:arte})
  const draw=async (...args)=>Buffer.from(await page.evaluate(a=>window.pintar(...a),args),'base64')
  for(const {id,frames,file,cues} of tareas){
   if(preview){writeFileSync(resolve(dir,id+'.jpg'),await draw(id,id==='barca'?64:42,101));continue}
   const enc=spawn(ff,['-loglevel','error','-n','-f','image2pipe','-framerate','30','-c:v','mjpeg','-i','pipe:0','-an','-pix_fmt','yuv420p','-c:v','libx264','-threads','6','-preset','veryfast','-crf','16','-video_track_timescale','30000',file],{cwd:dir,stdio:['pipe','ignore','inherit'],windowsHide:true})
   const done=once(enc,'exit')
   enc.stdin.on('error',()=>{})
   try{
    for(let i=0;i<frames;i++){
     const img=await draw(id,i,frames,cues.find(c=>i>=c.start&&i<c.end)?.text)
     if(enc.stdin.destroyed)throw Error('Falló la codificación de '+id)
     if(!enc.stdin.write(img))await once(enc.stdin,'drain')
    }
   }finally{enc.stdin.end()}
   assert.equal((await done)[0],0,'Error de render')
   console.log(id,frames,'fotogramas')
  }
 }finally{await browser.close()}
}
if(import.meta.main)await pintar(historia.escenas,true)
