import {execFileSync} from 'node:child_process'
import {createHash} from 'node:crypto'
import {existsSync,readFileSync,writeFileSync,renameSync,mkdirSync} from 'node:fs'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'
import {arte,dir,ff,probe,historia,pintar} from './pintar.mjs'

export const hash=b=>createHash('sha256').update(b).digest('hex')
export const path=f=>resolve(dir,f)
export const read=f=>readFileSync(path(f))
export const save=(f,b)=>writeFileSync(path(f),b)
export const json=f=>JSON.parse(read(f))
export const run=(exe,args)=>execFileSync(exe,['-v','error',...args],{cwd:dir,windowsHide:true,maxBuffer:64*1024*1024})
export const inspect=f=>JSON.parse(run(probe,['-show_streams','-show_format','-of','json',f]))
export const samples=1600
export const version=process.argv.includes('--borrador')?'borrador':'el-faro-de-arena'
export const put=(f,bytes)=>{
 const temp=f+'.'+process.pid+'.tmp'
 save(temp,bytes)
 renameSync(path(temp),path(f))
}
export function pcm(key){
 assert.match(key,/^[A-F0-9]{64}$/)
 const bytes=run(ff,['-i','voz/'+key+'.wav','-ar','48000','-ac','1','-f','s16le','-'])
 const data=new Int16Array(bytes.buffer,bytes.byteOffset,bytes.length/2)
 let a=0,b=data.length
 while(a<b&&Math.abs(data[a])<100)a++
 while(b>a&&Math.abs(data[b-1])<100)b--
 assert.ok(b-a>240,'Voz vacía o demasiado corta')
 return data.slice(Math.max(0,a-2400),b+4800)
}
export async function build(){
 const voice=json('voz/indice.json')
 const scenes=structuredClone(historia.escenas)
 const alt=historia.borrador
 if(version==='borrador')scenes.find(e=>e.id===alt.escena).frases[alt.indice]=alt.texto
 const tasks=[],timeline=[]
 let position=0
 mkdirSync(path('cache'),{recursive:true})
 for(const {id,frases} of scenes){
  assert.match(id,/^[a-z]+$/)
  let cursor=id==='dunas'?46:10
  const lines=frases.map(text=>{
   const key=voice.frases[text],audio=pcm(key)
   const start=cursor,end=start+Math.ceil(audio.length/samples)
   cursor=end+9
   return {text,key,audio,start,end}
  })
  const frames=cursor+(id==='alba'?49:5)
  const cues=lines.map(({text,start,end,key})=>({text,start,end,key}))
  const track=new Int16Array(frames*samples)
  for(const line of lines)track.set(line.audio,line.start*samples)
  const audio=Buffer.from(track.buffer)
  const audioHash=hash(audio)
  const audioFile='cache/'+audioHash+'.pcm'
  if(!existsSync(path(audioFile))||hash(read(audioFile))!==audioHash)put(audioFile,audio)
  const digest=hash(JSON.stringify([id,frames,cues,hash(arte),hash(read('../../prototypes/faro/pintar.mjs')),'ffmpeg9.1-chrome159.0.8154.112']))
  const file='cache/'+digest+'.mp4'
  const reused=existsSync(path(file))&&existsSync(path(file+'.sha256'))&&hash(read(file))===String(read(file+'.sha256'))
  if(!reused)tasks.push({id,frames,cues,file:file+'.'+process.pid+'.mp4',target:file})
  timeline.push({id,position,frames,cues,audioFile,audioHash,file,reused})
  position+=frames
 }
 console.log('Escenas para renderizar:',tasks.map(t=>t.id).join(', ')||'ninguna')
 for(const t of tasks){
  await pintar([t])
  const v=inspect(t.file).streams[0]
  assert.equal(Number(v.nb_frames),t.frames)
  renameSync(path(t.file),path(t.target))
  put(t.target+'.sha256',hash(read(t.target)))
 }
 for(const sc of timeline)sc.videoHash=hash(read(sc.file))
 const plan={version,voice:voice.voz,frames:position,seconds:position/30,timeline}
 put(version+'.plan.json',JSON.stringify(plan,null,2))
 console.log(plan.seconds,'segundos')
}
if(import.meta.main)await build()
