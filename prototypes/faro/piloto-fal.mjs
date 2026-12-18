// Montaje sin red. Los originales del proyecto se conservan en .tools/faro/fal1.
import {copyFileSync,constants,existsSync,mkdirSync} from 'node:fs'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'
import {ff} from './pintar.mjs'
import {run,path,json,put,hash,read,inspect} from './escenas.mjs'
import {assemble} from './montaje.mjs'

const base='web-ccbf8dc6-43dc-414f-8938-81edb81d8be7'
const plan=json(base+'.plan.json')
const version='el-faro-de-arena-ia'
const destino=resolve('entregas')
mkdirSync(destino,{recursive:true})
const fuentes=['1.png','2.png','3.mp4','4.png','5.mp4','7.png']
assert.equal(plan.timeline.length,fuentes.length)
for(const [i,s] of plan.timeline.entries()){
 const fuente='fal1/'+fuentes[i]
 const video=fuente.endsWith('.mp4')
 let filtro
 if(video){
  const v=inspect(fuente).streams.find(v=>v.codec_type==='video')
  assert.equal(v.avg_frame_rate,'24/1')
  const corte=i===4?25:0
  const total=Number(v.nb_frames)-corte
  assert.ok(total>0)
  // Omitir el primer pulso de la barca y alinear los otros tres con la partitura.
  if(i===4)s.destellos=[44,74,105].map(f=>(f-corte)/total)
  filtro='trim=start_frame='+corte+',settb=AVTB,setpts=(PTS-STARTPTS)*'+
   (s.frames*24/(total*30))+',fps=30,tpad=stop_mode=clone:stop=2,scale=1280:-2,crop=1280:720'
 }else{
  const z=i===5?'1.09-0.09*on/':'1+0.095*on/'
  const eje=[.54,.37,0,.5,0,.47][i]
  filtro="scale=4096:2304,zoompan=z='"+z+(s.frames-1)+"':x='(iw-iw/zoom)*"+eje+
    "':y='(ih-ih/zoom)*0.48':d="+s.frames+":s=1280x720:fps=30"
 }
 filtro+=',setsar=1'
 if(i===0)filtro+=',fade=in:s=0:n=10'
 if(i===5)filtro+=',fade=out:s='+(s.frames-11)+':n=10'
 s.origen=fuentes[i]
 s.originalHash=hash(read(fuente))
 s.file='cache/'+hash(JSON.stringify(['fal1',s.originalHash,s.frames,filtro]))+'.mp4'
 s.reused=existsSync(path(s.file))
 if(!s.reused)run(ff,['-n','-i',fuente,'-an','-vf',filtro,'-frames:v',String(s.frames),
  '-c:v','libx264','-preset','veryfast','-crf','15','-pix_fmt','yuv420p','-video_track_timescale','30000',s.file])
 assert.equal(+inspect(s.file).streams[0].nb_frames,s.frames)
 s.videoHash=hash(read(s.file))
}
plan.version=version
put(version+'.plan.json',JSON.stringify(plan))
assemble(version)
const estilo='FontName=Segoe UI,Fontsize=13,Bold=1,BorderStyle=3,OutlineColour=&H600E1420,Outline=2,Shadow=0,MarginV=20'
const subt=version+'-subtitulado.mp4'
if(!existsSync(path(subt)))run(ff,['-n','-i',version+'.mp4','-vf',"subtitles="+version+".srt:force_style='"+estilo+"'",
 '-c:v','libx264','-crf','16','-preset','fast','-c:a','copy','-movflags','+faststart',subt])
const [v,a]=inspect(subt).streams
assert.equal(+v.nb_frames,plan.frames)
assert.ok(Math.abs(+v.duration- +a.duration)<.05)
run(ff,['-xerror','-i',subt,'-f','null','-'])
for(const file of [version+'.mp4',version+'.srt',subt]){
 const salida=resolve(destino,file)
 if(!existsSync(salida))copyFileSync(path(file),salida,constants.COPYFILE_EXCL)
 assert.equal(hash(read(file)),hash(read(salida)))
}
