import assert from 'node:assert/strict'
import {ff} from '../prototypes/faro/pintar.mjs'
import {inspect,run,json,read,hash} from '../prototypes/faro/escenas.mjs'

const base='el-faro-de-arena-ia'
const plan=json(base+'.json')
assert.deepEqual(plan.timeline.map(x=>x.origen),['1.png','2.png','3.mp4','4.png','5.mp4','7.png'])
for(const s of plan.timeline)assert.equal(hash(read('fal1/'+s.origen)),s.originalHash)
const texto=String(read(base+'.srt'))
assert.equal(texto, String(read('web-ccbf8dc6-43dc-414f-8938-81edb81d8be7.srt')))
assert.equal(texto.match(/ --> /g).length,12)
for(const sufijo of ['.mp4','-subtitulado.mp4']){
 const archivo='../../entregas/'+base+sufijo
 const [v,a]=inspect(archivo).streams
 assert.deepEqual([v.width,v.height,v.codec_name,v.avg_frame_rate,+v.nb_frames],[1280,720,'h264','30/1',1052])
 assert.deepEqual([a.codec_name,a.channels,+a.sample_rate],['aac',2,48000])
 assert.ok(Math.abs(+v.duration- +a.duration)<1/30)
 assert.equal(hash(read(archivo)),hash(read(base+sufijo)))
 // Medir la luz de la barca, excluyendo el faro y los subtítulos.
 const s=plan.timeline[4]
 const pixels=run(ff,['-ss',String(s.position/30),'-i',archivo,'-frames:v',String(s.frames),
  '-vf','scale=400:224,crop=110:52:230:100,format=gray','-f','rawvideo','-'])
 const area=110*52,brillo=[]
 for(let i=0;i<pixels.length;i+=area)brillo.push(pixels.subarray(i,i+area).reduce((sum,p)=>sum+Math.max(0,p-215),0))
 const picos=[]
 for(const [i,b] of brillo.entries()){
  if(b<700)continue
  if(!picos.length||i-picos.at(-1)>20)picos.push(i)
  else if(b>brillo[picos.at(-1)])picos[picos.length-1]=i
 }
 assert.equal(picos.length,3)
 const diferencias=picos.map((p,i)=>Math.abs(p-s.destellos[i]*s.frames)/30)
 console.log(sufijo,'Destellos en cuadros',picos,'Diferencia máxima en segundos',Math.max(...diferencias))
 assert.ok(Math.max(...diferencias)<.2)
}
