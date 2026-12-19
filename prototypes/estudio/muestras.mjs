// Preparación manual y local. Los archivos finales se excluyen de Git.
import {resolve} from 'node:path'
import {mkdirSync,writeFileSync} from 'node:fs'
import {randomUUID} from 'node:crypto'
import {ff} from '../faro/pintar.mjs'
import {run,inspect,path} from '../faro/escenas.mjs'
import {navegador} from './laminas.mjs'
import {locucion} from './medios.mjs'

const destino=resolve(import.meta.dirname,'../../.tools/estudio/muestras')
const cuadros=resolve(destino,randomUUID())
mkdirSync(cuadros,{recursive:true})

// Belén al anochecer. La cámara avanza entre planos a distinta profundidad.
function belen(t){
 const c=document.createElement('canvas')
 c.width=960;c.height=540
 const g=c.getContext('2d'),{sin,cos,PI}=Math
 let seed=171
 const azar=()=> (seed=seed*16807%2147483647)/2147483647
 function ruta(d,color){g.fillStyle=color;g.fill(new Path2D(d))}
 function circulo(x,y,r,color){g.beginPath();g.arc(x,y,r,0,PI*2);g.fillStyle=color;g.fill()}
 function luz(x,y,r,color){
  const a=g.createRadialGradient(x,y,0,x,y,r)
  a.addColorStop(0,color);a.addColorStop(1,'#ffaf4900')
  circulo(x,y,r,a)
 }
 const cielo=g.createLinearGradient(0,0,0,395)
 ;['#061431','#173461','#735882','#f59266','#ffdb82'].forEach((v,i)=>cielo.addColorStop(i/4,v))
 g.fillStyle=cielo;g.fillRect(0,0,960,540)
 for(let i=0;i<650;i++){
  const x=azar()*960,y=azar()*270
  g.globalAlpha=(.55+.38*sin(2*t+i))*(1-y/310)
  circulo(x,y,azar()*1.6,'#fff6dc')
 }
 g.globalAlpha=1
 const x=598-2*t,y=100+2*t
 luz(x,y,195,'#ffcc8155')
 luz(x,y,52,'#fff2b3')
 ruta('M'+x+' '+(y-55)+'l4 51 46 4 -46 4 -4 85 -4 -85 -46 -4 46 -4Z','#fff9ce')
 circulo(x,y,6,'white')
 luz(x,y,18+6*sin(t*2),'white')
 for(let i=0;i<4;i++){
  let d='M-80 540'
  for(let j=-80;j<=1100;j+=16)d+='L'+(j-i*t*1.6)+' '+(315+i*35+sin(j/99+i)*24+cos(j/53)*7-azar()*11)
  ruta(d+'V540Z',['#bd6262','#824663','#502e51','#2b2040'][i])
 }
 g.save()
 g.translate(590-4*t,326)
 g.scale(1+t*.014,1+t*.014)
 g.translate(-590,-326)
 for(let fila=0;fila<5;fila++){
  for(let j=0;j<23;j++){
   const a=180+j*32+azar()*21,b=294+fila*26+Math.abs(590-a)*.23+azar()*22
   const w=22+azar()*34,h=24+azar()*27
   const color=['#99505a','#77374c','#562b45','#40213b','#291b34'][fila]
   g.fillStyle=color;g.fillRect(a,b,w,h+80)
   if(azar()>.62)circulo(a+w*.5,b,w*.41,color)
   g.fillStyle='#ffac6960';g.fillRect(a,b,3,h)
   g.fillStyle='#ffbc7e99';g.fillRect(a,b,w,1.5)
   for(let k=0;k<3;k++){
    const u=a+6+k*w/4,v=b+7+azar()*7
    if(azar()>.4){
     luz(u,v,20,'#ff9130a0')
     g.fillStyle='#ffe6a2';g.fillRect(u,v,4,8)
    }
   }
  }
 }
 g.restore()
 luz(590-4*t,292,116,'#ffce7577')
 function palma(a,b,k){
  g.save();g.translate(a,b);g.scale(k,k)
  const oscuro='#10152b'
  ruta('M-16 0Q22 -150 6 -228L16 -228Q36 -140 15 0Z',oscuro)
  g.translate(11,-225)
  for(let i=0;i<13;i++){
   g.save()
   g.scale(i%2?-1:1,1)
   g.rotate(-1.35+i*.17+sin(t*1.3+i)*.023)
   const largo=94+azar()*66
   for(let n=0;n<largo;n+=3){
    const v=n*n*.0037-n*.22
    const h=sin(PI*n/largo)*(14+azar()*20)
    ruta('M'+n+' '+v+'l4 0 13 '+h+'Z',oscuro)
   }
   g.restore()
  }
  g.restore()
 }
 palma(915-12*t,480,.83)
 palma(105-15*t,464,1.36)
 palma(208-15*t,455,.73)
 ruta('M0 402Q220 410 396 485T960 414V540H0Z','#0b1125')
 for(let i=0;i<46;i++){
  const u=(azar()*1000+t*12)%1000,v=520-((azar()*225+t*10)%225)
  g.globalAlpha=.4+.35*sin(i+t*2)
  circulo(u,v,azar()*2.2,'#ffd880')
 }
 return c.toDataURL('image/jpeg',.94).split(',')[1]
}

function guardar(id,args,segundos){
 const archivo=resolve(destino,id+'.mp4')
 run(ff,['-y',...args,'-t',String(segundos),'-vf','scale=960:540,setsar=1','-c:v','libx264',
  '-crf','19','-pix_fmt','yuv420p','-c:a','aac','-movflags','+faststart',archivo])
 const {streams,format}=inspect(archivo)
 if(streams[0].codec_name!=='h264'||streams[1]?.codec_name!=='aac'||Math.abs(+format.duration-segundos)>.1)throw Error('Muestra incompleta')
 run(ff,['-y','-ss','1','-i',archivo,'-frames:v','1',resolve(destino,id+'.jpg')])
 console.log(id,format.duration)
}
const voz=await locucion(['Una estrella iluminó el cielo de Belén.','Y los viajeros siguieron su luz.'],-1)
const segundos=Math.max(6,Math.ceil(voz.frames/30))
if(segundos>10)throw Error('La voz supera la duración prevista.')
const browser=await navegador()
try{
 const page=await browser.newPage({offline:true})
 for(let i=0;i<24*segundos;i++){
  writeFileSync(resolve(cuadros,i+'.jpg'),Buffer.from(await page.evaluate(belen,i/24),'base64'))
 }
}finally{await browser.close()}
guardar('biblica',['-framerate','24','-i',resolve(cuadros,'%d.jpg'),'-f','s16le','-ar','48000','-ac','1','-i',path(voz.audioFile),'-af','apad'],segundos)
guardar('general',['-ss','12','-i',resolve('entregas/el-faro-de-arena-ia.mp4'),'-af','afade=t=in:d=0.15,afade=t=out:st=4.85:d=0.15'],5)
