import assert from 'node:assert/strict'
import {mkdirSync,copyFileSync,writeFileSync} from 'node:fs'
import {resolve} from 'node:path'
import {ff,historia} from '../prototypes/faro/pintar.mjs'
import {read,json,hash,inspect,run,samples,path} from '../prototypes/faro/escenas.mjs'
import {srt} from '../prototypes/faro/montaje.mjs'

const name='el-faro-de-arena'
const original=json('borrador.json'),final=json(name+'.json')
const changed=[],summary=[]
const alt=historia.borrador
const total=final.timeline.length
assert.equal(total,6)
for(const plan of [original,final]){
 const file=plan.version+'.mp4'
 assert.equal(hash(read(file)),plan.sha256)
 const [v,a]=inspect(file).streams
 assert.deepEqual([v.codec_name,v.width,v.height,v.avg_frame_rate,a.codec_name,a.sample_rate,a.channels],
   ['h264',1280,720,'30/1','aac','48000',2])
 assert.equal(Number(v.nb_frames),plan.frames)
 assert.ok(Math.abs(+v.duration- +a.duration)<.001)
 assert.ok(+v.duration>=30&&+v.duration<=60)
 assert.equal(String(read(plan.version+'.srt')),srt(plan))
 assert.equal(plan.apiUSD,0)
 let next=0
 for(const scene of plan.timeline){
  assert.equal(scene.position,next)
  assert.equal(hash(read(scene.file)),scene.videoHash)
  assert.equal(hash(read(scene.audioFile)),scene.audioHash)
  let end=0
  for(const cue of scene.cues){
   assert.ok(cue.start>=end&&cue.end>cue.start&&cue.end<=scene.frames)
   end=cue.end
  }
  next+=scene.frames
 }
 assert.equal(next,plan.frames)
 run(ff,['-xerror','-i',file,'-f','null','-'])
}
// Contrastar señal de voz de cada frase con la mezcla decodificada. Las
// marcas de contenedor por sí solas no detectarían una pista desplazada.
const pcm=b=>new Int16Array(b.buffer,b.byteOffset,b.length/2)
const output=pcm(run(ff,['-i',name+'.mp4','-vn','-ac','1','-ar','48000','-f','s16le','-']))
for(const [i,s] of final.timeline.entries()){
 const old=original.timeline[i]
 assert.equal(s.id,old.id)
 assert.deepEqual(s.cues.map(c=>c.text),historia.escenas[i].frases)
 if(s.videoHash!==old.videoHash)changed.push(s.id)
 assert.equal(s.audioHash!==old.audioHash,s.id===alt.escena)
 const input=pcm(read(s.audioFile))
 for(const [j,c] of s.cues.entries()){
  assert.equal(c.key!==old.cues[j].key,s.id===alt.escena&&j===alt.indice)
  let xy=0,xx=0,yy=0
  for(let k=c.start*samples;k<c.end*samples;k++){
   const x=input[k],y=output[k+s.position*samples]
   xy+=x*y;xx+=x*x;yy+=y*y
  }
  const correlation=xy/Math.sqrt(xx*yy)
  assert.ok(correlation>.70,'Revisar sincronía de '+c.text+' '+correlation)
  summary.push(Number(correlation.toFixed(3)))
 }
}
assert.deepEqual(changed,[alt.escena])
assert.notEqual(original.frames,final.frames)
assert.equal(summary.length,12)
console.log({cambios:changed,cuadros:final.frames,correlaciones:summary,sha256:final.sha256})
if(process.argv.includes('--entregar')){
 const out=resolve(import.meta.dirname,'../entregas')
 mkdirSync(out,{recursive:true})
 for(const ext of ['mp4','srt'])copyFileSync(path(name+'.'+ext),resolve(out,name+'.'+ext))
 writeFileSync(resolve(out,'portada.jpg'),run(ff,['-ss','1.25','-i',name+'.mp4','-frames:v','1','-q:v','2','-c:v','mjpeg','-f','image2pipe','-']))
}
