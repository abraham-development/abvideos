// Ilustración procedural. Todas las posiciones usan un lienzo lógico de 1280 × 720.
const canvas = document.createElement('canvas')
canvas.width=1280
canvas.height=720
const g=canvas.getContext('2d',{alpha:false})
const pi=Math.PI, {sin,cos,exp,pow}=Math
const ink='#0a1a29', ivory='#fff2c9', gold='#ffb854'
function rnd(i){const n=sin(i*31.374+7)*28732.87;return n-Math.floor(n)}
function layer(x,y,k,draw){
  g.save();g.translate(x,y);g.scale(k,k);draw();g.restore()
}
function box(x,y,w,h,c){g.fillStyle=c;g.fillRect(x,y,w,h)}
function path(d,c,stroke=0){
  const shape=new Path2D(d)
  if(stroke){g.strokeStyle=c;g.lineWidth=stroke;g.stroke(shape)}
  else{g.fillStyle=c;g.fill(shape)}
}
function oval(x,y,w,h,c){
  g.fillStyle=c;g.beginPath();g.ellipse(x,y,w,h,0,0,pi*2);g.fill()
}
function fill(x,y,r,c){
  const a=g.createRadialGradient(x,y,0,x,y,r)
  a.addColorStop(0,c);a.addColorStop(1,c.slice(0,7)+'00')
  box(x-r,y-r,2*r,2*r,a)
}
function grad(a,b,...colors){
  const gr=g.createLinearGradient(0,a,0,b)
  colors.forEach((v,i)=>gr.addColorStop(i/(colors.length-1),v))
  return gr
}
const grain=document.createElement('canvas')
grain.width=1280;grain.height=720
const paper=grain.getContext('2d'), px=paper.createImageData(1280,720)
for(let i=0;i<px.data.length;i+=4){
  px.data.fill(rnd(i)>0.5?255:0,i,i+3);px.data[i+3]=rnd(i+1)*19
}
paper.putImageData(px,0,0)
function sky(t,light,sx,sy,r){
  const palette=light?['#162a4c','#795474','#e08161','#ffcf79']:['#061327','#0d344d','#226680','#8ab5ab']
  box(0,0,1280,720,grad(0,530,...palette))
  for(let i=0;i<230;i++){
    const x=rnd(i)*1280,y=rnd(i+300)*410
    g.globalAlpha=(1-y/410)*(.56+.35*sin(2*t+i))
    const s=rnd(i+400)*1.6
    oval(x,y,s,s,ivory)
    if(i%21===0){box(x-4,y,8,.6,ivory);box(x,y-4,.6,8,ivory)}
  }
  g.globalAlpha=1
  fill(sx,sy,r*3.9,light?'#ff97248a':'#a6fff949')
  oval(sx,sy,r,r,light?'#ffe59b':'#daeddd')
  for(let i=0;i<25;i++){
    const x=rnd(i+532)*1650-220+t*(1+i%5),y=140+rnd(i+400)*330
    const w=rnd(i+88)*210+12
    path('M'+x+' '+y+'q'+w*.6+' -12 '+w+' -4l62 5z',light?'#ffd3ae33':'#9dd9da20')
  }
}
function mountain(t,y,c){
  let d='M-50 730'
  for(let i=-2;i<38;i++)d+=' L'+(i*40-t)+' '+(y+rnd(i)*22+38*sin(i*.52))
  path(d+'L1450 730Z',c)
}
function dune(y,offset,amp,stride,bright,shade,depth){
  const curve=x=>y+amp*(sin((x+offset)/stride)+.24*sin((x+offset)*2/stride+1.25))
  let d='M-80 800'
  for(let x=-80;x<1430;x+=8)d+='L'+x+' '+curve(x)
  g.save()
  path(d+'L1430 800Z',grad(y-amp,y+amp*1.7,bright,shade))
  g.clip(new Path2D(d+'L1430 800Z'))
  for(let i=0;i<8;i++){
    let l='M-70 '+curve(-70)
    for(let x=-70;x<1400;x+=12)l+=' L'+x+' '+(curve(x+i*2)+2+i*i*.55)
    path(l,i?'#ffe29b20':'#ffe29b96',i?1:2)
  }
  for(let i=0;i<depth;i++){
    const x=(rnd(i)*1600+1600-offset%1600)%1600-120
    box(x,curve(x)+rnd(i+250)*142,2+rnd(i+50)*11,1,'#ffc88042')
  }
  g.restore()
}
function birds(x,y,k,t){
  layer(x-t*26,y+sin(t)*4,k,()=>{
    for(let i=0;i<5;i++)layer(i*34,i%2*19-i*6,1-i*.09,()=>{
      const h=-4+6*sin(t*3.8+i)
      path('M-13 '+h+' Q-5 -5 0 0Q6 -5 13 '+h+' Q5 -2 0 3Q-5 -2 -13 '+h,ink)
    })
  })
}
function beam(x,y,angle,l,opacity){
  layer(x,y,1,()=>{
    g.rotate(angle);g.globalAlpha=opacity
    const b=g.createLinearGradient(0,0,l,0)
    b.addColorStop(0,'#ffec9bee');b.addColorStop(.42,'#ffdf82a3');b.addColorStop(1,'#ffcf6400')
    path('M0 -6 L'+l+' -135v270L0 6Z',b)
    path('M0 -2 L'+l+' -62v84L0 2Z',b)
  })
}
function tower(x,y,k,on){
  layer(x,y,k,()=>{
    // Torre de adobe con escalera, terraza y linterna facetada.
    path('M-49 4L-29 -184H29L50 4Z',ink)
    path('M-44 2L-26 -178H9L15 2Z','#ac5740')
    path('M-44 2L-26 -178H-8L-20 2Z','#f5ae66')
    path('M-33 -115L34 -129L37 -101L-37 -86Z','#422f3a')
    for(let j=0;j<3;j++){
      box(-6,-158+j*40,9,16,ink)
      box(-5,-157+j*40,4,13,'#ffbf61')
    }
    path('M-12 1v-23a12 12 0 0 1 24 0V1Z',ink)
    path('M-44 -192H44L30 -177H-30Z',ink)
    for(let j=-42;j<44;j+=12)box(j,-208,2,20,ink)
    box(-44,-209,88,2,ink);box(-26,-241,52,50,ink)
    box(-22,-236,44,39,on?ivory:'#345169')
    for(let i=-11;i<=11;i+=11)box(i,-237,2,41,ink)
    path('M-35 -240Q-24 -259 0 -265Q26 -257 35 -240Z',ink)
    box(-1,-281,2,22,ink);oval(0,-278,4,4,gold)
    if(on){fill(0,-217,105,'#ff9900bd');fill(0,-217,42,'#fff7acff')}
  })
}
function lantern(x,y,k,on,t){
  layer(x,y,k,()=>{
    path('M-10 -12Q-15 -45 0 -45Q15 -45 10 -12',ink,3)
    path('M-19 -10L-11 -21H11L19 -10ZM-16 20H16L19 27H-19Z',ink)
    box(-15,-10,30,30,on?'#ffb026':'#488099')
    path('M-15 18V-10H-9L-12 18Z','#ffffff55')
    box(-16,-10,3,32,ink);box(13,-10,3,32,ink)
    if(on){
      const flutter=sin(t*10)*.9+sin(t*25)*.45
      fill(0,6,52+flutter*3,'#ff8e08cc')
      path('M-1 15Q-10 11 '+flutter+' -6Q12 14 -1 15',ivory)
      fill(0,5,12,'#fffaccf5')
    }
  })
}
function elena(x,y,k,t,run=false){
  const step=run?sin(t*10):0
  layer(x,y-(run?Math.abs(step)*4:0),k,()=>{
    for(const a of [-1,1])layer(a*5,-34,1,()=>{
      g.rotate(step*a*.76+a*.12)
      path('M-6 0L-4 32L-5 36H12Q13 32 5 30L6 0Z',ink)
    })
    path('M-9 -87Q-19 -67 -24 -30Q-8 -24 20 -30L10 -74L6 -87Z','#da6031')
    path('M-7 -79L-16 -29L-25 -31L-13 -77Z','#742e32')
    path('M-13 -72Q-36 -82 -29 -46L-18 -42Z','#172338')
    path('M0 -73L22 -55L37 -60',ink,7)
    lantern(39,-40,.45,!run,t)
    oval(0,-95,15,17,'#e5925c')
    path('M-14 -79Q-24 -106 -8 -113Q10 -119 17 -101L7 -103Q10 -86 -4 -79Z',ink)
    oval(-16,-102,10,9,ink);oval(12,-96,1.3,1.4,ink)
    box(-14,-85,25,8,'#f7b545')
    let ribbon='M-7 -82'
    for(let i=0;i<100;i+=2)ribbon+='L'+(-7-i)+' '+(-82+sin(i*.074-t*4)*i*.1-i*.11)
    for(let i=98;i>=0;i-=2)ribbon+='L'+(-7-i)+' '+(-74+sin(i*.074-t*4)*i*.1-i*.14)
    path(ribbon,'#f6ac39')
  })
}
function surf(t,y,light,sx){
  box(0,y,1280,720-y,grad(y,720,light?'#ce866c':'#346d81','#114258',ink))
  for(let i=0;i<450;i++){
    const a=rnd(i+420),l=4+36*a
    const x=rnd(i)*1320+sin(t+i)*7, yy=y+a*a*260
    box(x,yy,l,1+2*a,Math.abs(x-sx)<35+130*a? '#ffdb878c':'#82ccda38')
  }
}
function dust(t){
  for(let i=0;i<136;i++){
    const x=(1400*rnd(i)+t*(18+30*rnd(i+1)))%1400-50
    const y=240+460*rnd(i+29)+sin(t+i)*9
    oval(x,y,1+rnd(i)*2.4,.7,'#ffe0a678')
  }
}
function frame(id,i,total,caption){
  const t=i/30,u=i/(total-1)
  g.resetTransform()
  sky(t,id==='dunas'||id==='alba',id==='alba'?366:900,id==='alba'?361-35*u:244,id==='dunas'?134:88)
  if(id==='dunas'){
    mountain(10*u,420,'#965060')
    dune(482,18*u,70,200,'#ff9957','#863e43',140)
    tower(895-u*16,410,1.04,true)
    dune(468,244+28*u,49,230,'#f4a350','#763044',160)
    dune(586,200+58*u,84,255,'#a95043','#391f36',220)
    dune(705,915+100*u,112,208,'#372b40',ink,90)
    birds(1040,151,.85,t)
    g.save()
    g.globalAlpha=Math.min(1,t*2,(1-u)*5)
    g.fillStyle=ivory;g.font='94px Georgia';g.fillText('El faro',101,180)
    g.font='italic 103px Georgia';g.fillText('de arena',96,276)
    box(106,311,84,2,gold)
    g.restore()
  }else if(id==='farol'){
    mountain(0,408,'#164159')
    dune(535,330,79,280,'#396074','#102636',170)
    dune(621,200,82,180,'#b56744','#162434',100)
    const on=u<.388
    if(on){fill(470,457,350,'#ed5c1377');fill(477,493,264,'#ffb92744')}
    layer(466,122,6.6+.6*u,()=>{
      g.rotate(sin(t*2)*.045)
      box(-1.5,-25,3,28,ink)
      lantern(0,43,1,on,t)
    })
    for(let j=0;j<12;j++){
      const a=(t*280+j*103)%1660-240
      path('M'+a+' '+(260+j*18)+'q80 -30 233 -6','#ffd99540',1.3)
    }
    if(!on)for(let j=0;j<12;j++){
      const s=(u-.388)*3-rnd(j)*.23
      if(s>0&&s<1)oval(470+405*s,405-s*(100+160*rnd(j+1)),4*(1-s),2*(1-s),gold)
    }
  }else if(id==='camino'){
    mountain(u*28,404,'#184153')
    dune(499,77+54*u,60,182,'#488089','#142b43',100)
    const tx=1140-110*u
    path('M'+(tx-225)+' 500L'+(tx-56)+' 405h111l220 76v165h-490Z','#263246')
    tower(tx,415,1.21,false)
    dune(498,240+77*u,79,240,'#c77b55','#4b3743',150)
    const x=275+u*541
    const y=535-75*u+18*sin(6*u)
    path('M0 '+(y+58)+'L'+x+' '+(y-1)+'L1280 '+(y-85)+'V720H0Z',grad(y-84,680,'#9a5344','#1c273b'))
    oval(x,y+2,62,5,'#0a142688')
    elena(x,y,1.6+.22*u,t,true)
    dune(705,920+410*u,93,195,'#172c40',ink,80)
  }else if(id==='lente'){
    box(0,0,1280,720,'#08192999')
    for(let x=50;x<1280;x+=294)box(x,0,14,720,ink)
    const on=u>.25
    layer(640,314,1+.13*u,()=>{
      oval(0,0,246,246,'#0d2334')
      oval(0,0,231,231,grad(-220,224,'#558e91','#244463','#153040'))
      for(let j=0;j<15;j++){
        g.beginPath();g.arc(0,0,34+j*14,0,pi*2)
        g.strokeStyle=j%2?'#aad3b559':'#06162799';g.lineWidth=6;g.stroke()
      }
      for(let j=0;j<24;j++)oval(238*cos(j*pi/12),238*sin(j*pi/12),3,3,'#ac7f57')
      const a=Math.min(1,Math.max(0,(u-.37)*3))
      const x=-335*(1-a*a*(3-2*a))
      box(-86,85,172,20,ink);box(-42,105,84,138,ink)
      lantern(x,6,3,on,t)
      if(a===1){fill(0,0,466,'#ffb22bdc');fill(0,0,175,'#ffedade0')}
    })
    if(u>.7)beam(640,314,-.5+(u-.7)*1.9,940,Math.min(1,(u-.7)*10))
  }else if(id==='barca'){
    mountain(0,398,'#195469')
    surf(t,430,false,900)
    tower(156,432,1.3,true)
    path('M0 388L220 425L349 485H0Z',ink)
    beam(156,150,.08+.35*sin(u*3.5),1260,.7)
    const x=967-63*u,y=490+sin(2*t)*4
    layer(x,y,1.18,()=>{
      g.rotate(sin(t*1.8)*.035)
      path('M-83 -17L79 -22L50 1H-54Z',ink)
      box(-4,-131,4,119,ink)
      path('M-10 -119L-11 -32L-72 -32Q-43 -46 -10 -119Z','#bf805f')
      path('M3 -110L4 -33L57 -35Q12 -57 3 -110Z','#ebb877')
      path('M-4 -129L-35 -124L-4 -117Z','#ed643d')
      for(const beat of [.64,.76,.88]){
        const q=exp(-pow((u-beat)*34,2))
        if(q>.01){g.globalAlpha=q;fill(60,-36,112,'#ffac2aff');oval(60,-36,9,9,ivory);g.globalAlpha=1}
      }
    })
  }else{
    mountain(0,397,'#8d5360')
    surf(t,415,true,366)
    birds(525,209,1.25,t)
    dune(608,380+25*u,104,202,'#ea9259','#603344',140)
    tower(1106-38*u,514,1.87,true)
    dune(621,0+48*u,103,231,'#3c3441',ink,70)
    layer(840-38*u,525,1,()=>{
      g.translate(0,0);g.scale(-1,1);elena(0,0,1.73,t)
    })
    path('M620 617L752 528L846 516L942 535L1280 520V720H520Z',ink)
  }
  dust(t)
  box(0,532,1280,188,grad(532,711,'#07162600','#061122de'))
  g.drawImage(grain,0,0)
  if(caption){
    g.save()
    g.font='600 35px "Segoe UI"'
    g.textAlign='center'
    const w=g.measureText(caption).width
    if(w>1140)throw Error('Dividir el subtítulo largo')
    g.fillStyle='#071526d9'
    g.beginPath();g.roundRect(640-w/2-22,594,w+44,64,12);g.fill()
    g.fillStyle='#fffbef';g.fillText(caption,640,637)
    g.restore()
  }
  return canvas.toDataURL('image/jpeg',.95).split(',')[1]
}
window.pintar=frame
