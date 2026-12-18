import assert from 'node:assert/strict'
import {renameSync} from 'node:fs'
import {score} from './musica.mjs'
import {ff,historia} from './pintar.mjs'
import {version,run,inspect,put,hash,read,json,path,samples} from './escenas.mjs'

export function srt(plan){
 const time=f=>new Date(Math.round(f*1000/30)).toISOString().slice(11,23).replace('.',',')
 let n=0
 return plan.timeline.flatMap(s=>s.cues.map(c=>
   (++n)+'\n'+time(s.position+c.start)+' --> '+time(s.position+c.end)+'\n'+c.text+'\n'
 )).join('\n')
}
export function assemble(destino=version,titulo=historia.titulo,musica=true){
 const version=destino
 const plan=json(version+'.plan.json')
 const list=[],audio=[]
 let frame=0
 for(const s of plan.timeline){
  assert.equal(frame,s.position)
  assert.match(s.file,/^cache\/[a-f0-9]{64}\.mp4$/)
  assert.equal(hash(read(s.file)),s.videoHash)
  const pcm=read(s.audioFile)
  assert.equal(hash(pcm),s.audioHash)
  assert.equal(pcm.length,s.frames*samples*2)
  list.push("file '"+s.file+"'")
  audio.push(pcm)
  frame+=s.frames
 }
 assert.equal(frame,plan.frames)
 put(version+'.ffconcat','ffconcat version 1.0\n'+list.join('\n')+'\n')
 put(version+'.s16',Buffer.concat(audio))
 put(version+'.f32',musica?score(plan):Buffer.alloc(frame*samples*8))
 const temp=version+'.'+process.pid+'.mp4'
 run(ff,['-n','-f','concat','-safe','1','-i',version+'.ffconcat',
  '-f','s16le','-ar','48000','-ac','1','-i',version+'.s16',
  '-f','f32le','-ar','48000','-ac','2','-i',version+'.f32',
  '-filter_complex','[1:a]highpass=f=75,acompressor=threshold=0.11:ratio=2.3:attack=9:release=140:makeup=1.7,pan=stereo|c0=c0|c1=c0[v];[v][2:a]amix=inputs=2:normalize=0:weights=1 0.67,loudnorm=I=-16:TP=-1.7:LRA=9,aresample=48000,apad,atrim=end_sample='+frame*samples+',asetpts=N/SR/TB[mix]',
  '-map','0:v:0','-map','[mix]','-c:v','copy','-c:a','aac','-b:a','192k',
  '-metadata:s:a:0','language=spa','-metadata','title='+titulo,'-movflags','+faststart',temp])
 const data=inspect(temp)
 const [video,sound]=data.streams
 assert.equal(video.codec_name,'h264')
 assert.equal(Number(video.nb_frames),frame)
 assert.equal(sound.codec_name,'aac')
 assert.ok(Math.abs(Number(sound.duration)-Number(video.duration))<.1)
 run(ff,['-xerror','-i',temp,'-f','null','-'])
 const digest=hash(read(temp))
 put(version+'.srt',srt(plan))
 put(version+'.json',JSON.stringify({...plan,sha256:digest,apiUSD:0,bytes:Number(data.format.size),
  media:data.streams.map(({codec_name,width,height,sample_rate,channels,duration,nb_frames})=>
    ({codec_name,width,height,sample_rate,channels,duration,nb_frames}))},null,2))
 renameSync(path(temp),path(version+'.mp4'))
 console.log(version,video.duration,sound.duration,'s',data.format.size,'bytes',digest)
}
if(import.meta.main)assemble()
