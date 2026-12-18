// Láminas originales del estudio. El navegador y el exportador comparten la misma composición.
window.ilustrar = function(canvas,{fondo='dunas',color='#c72d22',semilla=0,persona=true,descripcion=''}) {
 const g=canvas.getContext('2d',{alpha:false})
 const {PI,sin,cos,pow}=Math, ink='#101c32',cream='#ffebaa'
 let seed=876+semilla
 function r(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
 function grad(y,h,...cs){const a=g.createLinearGradient(0,y,0,h);cs.forEach((c,i)=>a.addColorStop(i/(cs.length-1),c));return a}
 function rect(x,y,w,h,c){g.fillStyle=c;g.fillRect(x,y,w,h)}
 function oval(x,y,w,h,c){g.fillStyle=c;g.beginPath();g.ellipse(x,y,w,h,0,0,PI*2);g.fill()}
 function glow(x,y,r,c){const a=g.createRadialGradient(x,y,0,x,y,r);a.addColorStop(0,c);a.addColorStop(1,c.slice(0,7)+'00');rect(x-r,y-r,r*2,r*2,a)}
 function line(d,c,w=0){const a=new Path2D(d);if(w){g.strokeStyle=c;g.lineWidth=w;g.stroke(a)}else{g.fillStyle=c;g.fill(a)}}
 function poly(coords,c,w=0){line('M'+coords.join(' '),c,w)}
 function at(x,y,s,fn){g.save();g.translate(x,y);g.scale(s,s);fn();g.restore()}
 g.setTransform(canvas.width/1280,0,0,canvas.height/720,0,0)
 const noche=['farol','lente','noche'].includes(fondo)
 const dia=['camino','isla'].includes(fondo)
 const alba=fondo==='alba'
 const pal=noche?['#08132f','#15375b','#397299','#ef9c73']:dia?['#103757','#2391ae','#85d2ce','#ffdda3']:alba?['#423975','#c57897','#ffa578','#ffe6ae']:['#13274f','#41558b','#d07b85','#ffb566','#ffe6a1']
 const sx=({dunas:550,barca:895,alba:360,farol:970,lente:258,camino:387}[fondo]||725)+sin(semilla*2)*114
 const sy=fondo==='dunas'?308:noche?205:332
 const rad=noche?60:dia?50:alba?103:78
 rect(0,0,1280,720,grad(-5,438,...pal))
 glow(sx,sy,540,noche?'#8fd6ff55':dia?'#fff79188':'#ff9a3fe0')
 for(let i=0;i<320;i++){
  const x=r()*1280,y=r()*289,s=r()**3*1.45
  oval(x,y,s,s,'#fff7d999')
  if(i%47===0){rect(x-4,y,8,.6,cream);rect(x,y-4,.6,8,cream)}
 }
 // Nubes de bordes recortados y pinceladas de luz.
 function nube(x,y,w,h){
  const d=['M',x,y]
  for(let j=0;j<=85;j++){
   const k=j/85
   d.push('L',x+k*w,y-h*(.64+sin(k*14)*.22+cos(k*39)*.1+r()*.09)*sin(k*PI)-k*12)
  }
  d.push('l',w*-.25,7,'z')
  line(d.join(' '),grad(y-h,y,noche?'#192141aa':dia?'#d5ece7aa':'#66386199',noche?'#96547499':dia?'#fffbdedd':'#ffaf70'))
  for(let j=0;j<9;j++)rect(x+w*r()*.75,y+r()*9-7,w*r()*.29,r()*2,noche?'#d4907b4d':'#ffdfa38c')
 }
 for(let i=0;i<25;i++)nube(r()*1650-384,60+r()*263,76+r()*479,4+pow(r(),3)*64)
 glow(sx,sy,230,noche?'#adcffe80':'#ffd846de')
 oval(sx,sy,rad,rad,noche?'#ffeccc':'#fff4bc')
 glow(sx,sy,rad*1.42,noche?'#ffffff77':'#ffffdce3')
 for(let i=0;i<42;i++)rect(r()*1280,sy+15+r()*90,r()*177,1+r()*4,'#fff0bf5c')
 function ridge(y,h,cs){
  let d='M-10 520'
  for(let i=-10;i<1320;i+=6)d+=' L'+i+' '+(y-h*(sin(i/94)+.5*sin(i/34)+.23*cos(i/17)+.22*r()))
  line(d+'L1320 520Z',grad(y-h*1.5,469,...cs))
 }
 ridge(392,24,noche?['#494268','#ac7883']:dia?['#458098','#d8d7b0']:['#bf6372','#ffb471'])
 ridge(422,29,noche?['#212b52','#896079']:dia?['#195073','#64acad']:['#7d4363','#e47860'])
 const horizon=425
 rect(0,horizon,1280,295,grad(horizon,692,noche?'#1b5473':dia?'#419fa6':'#c7867d',dia?'#147189':'#244d70','#0e243d'))
 for(let i=0;i<1450;i++){
  const a=r(),x=r()*1280,y=horizon+246*a*a
  rect(x,y,2+r()*42,1+r()*2,Math.abs(x-sx)<23+r()*157*a?r()>.3?'#ffcb7a':'#fff8ca':'#c4e6fa42')
 }
 function birds(x,y,k,n=7){
  at(x,y,k,()=>{for(let i=0;i<n;i++)at(i*29,23*sin(i*.83)-r()*29,.46+r()*.66,()=>{
   g.rotate(r()-.5);line('M-16 -5Q-4 -6 0 1Q6 -10 19 -11Q7 -7 0 5Q-6 -3 -16 -5',ink)
  })})
 }
 function dune(y,phase,amp,period,hi,lo){
  const height=x=>y+amp*(sin((x+phase)/period)+.21*sin((x+phase)*2/period+.6))
  const points=[-10,760]
  for(let x=-10;x<1310;x+=5)points.push(x,height(x))
  points.push(1310,760)
  poly(points,grad(y-amp,y+amp,hi,lo))
  g.save();g.clip(new Path2D('M'+points.join(' ')))
  for(let j=0;j<28;j++){
   const q=[]
   for(let x=-25;x<1310;x+=10)q.push(x,height(x-j*.75)+j*j*.21)
   poly(q,j?'#faca9726':'#ffc276',j?1:4)
  }
  for(let i=0;i<1400;i++){
   const x=r()*1280
   rect(x,height(x)+r()*98,1+r()*6,1,r()>.5?'#ffd39959':'#361f3726')
  }
  g.restore()
 }
 function roof(x,y,s){
  at(x,y,s,()=>{
   rect(-3,-46,8,28,ink)
   rect(-55,-28,93,43,'#743846')
   line('M-4 -59L39 -27V15H-26V-27Z','#ffbf79')
   line('M-65 -24L-40 -62H-5L-25 -24Z','#842e34')
   line('M-30 -23L-6 -64L44 -25',ink,5)
   rect(-7,-14,15,29,ink);rect(-46,-11,11,13,'#ffcc79')
   rect(13,-11,10,11,'#462940')
  })
 }
 function tower(x,y,s){
  at(x,y,s,()=>{
   // Cara curva a contraluz, franjas de pintura, mampostería y baranda.
   const col=g.createLinearGradient(-48,0,48,0)
   ;['#ffb46b','#ffe8ac','#fdb775','#aa5760','#4c3051','#242036'].forEach((c,i)=>col.addColorStop(i/5,c))
   const red=g.createLinearGradient(-38,0,38,0)
   ;['#ff7533','#df4522','#92293b','#4d1f3a','#291c36'].forEach((c,i)=>red.addColorStop(i/4,c))
   const body='M-52 0L-32 -227H32L52 0Z'
   line(body,col)
   g.save();g.clip(new Path2D(body))
   for(let j=0;j<3;j++)at(0,-201+j*94,1,()=>line('M-60 0Q0 -15 60 0V43Q0 28 -60 43Z',red))
   for(let i=0;i<340;i++)rect(r()*100-50,r()*-226,1+r()*6,r()*3,r()>.5?'#2f18393d':'#ffffae26')
   g.restore()
   for(let j=0;j<3;j++)at(-12,-186+j*53,1,()=>{
    rect(-6,0,12,21,'#fac181');rect(-6,0,10,18,ink)
    rect(-5,1,3,13,gold);rect(-8,17,14,3,'#4b3044')
   })
   line('M-14 0V-32a13 13 0 0 1 26 0V0Z',ink)
   rect(-10,-31,5,27,'#ed893f')
   line('M-51 -236H51L30 -217H-30Z',ink)
   rect(-53,-238,106,4,'#f69945')
   for(let j=-50;j<=50;j+=10)rect(j,-263,2,27,ink)
   rect(-51,-263,104,3,ink);rect(-51,-251,104,1.5,ink)
   rect(-30,-292,60,54,ink);rect(-26,-289,52,45,'#ff8122')
   rect(-23,-287,30,40,'#ffdb68')
   for(let i=-28;i<31;i+=14)rect(i,-290,3,48,ink)
   line('M-40 -291Q-32 -309 0 -323Q31 -313 40 -291Z',red)
   line('M-40 -291Q-26 -310 0 -323Q-16 -301 -10 -291Z','#f96529')
   rect(-39,-294,78,5,ink);rect(-1,-351,2,34,ink);oval(0,-327,4,5,ink)
   line('M0 -350L31 -344L0 -338Z','#eb4923')
   glow(-8,-268,98,'#ff952197');glow(-8,-268,29,'#fffba2')
   oval(-8,-268,7,13,'#fffde1')
  })
 }
 const gold='#ffb541'
 function rock(x,y,w,h,c){
  poly([x-w,y,x-w*.65,y-h*.67,x+w*.2,y-h,x+w*.8,y-h*.64,x+w,y,x,y+5],c)
  poly([x-w,y,x-w*.65,y-h*.67,x+w*.2,y-h,x-w*.27,y-h*.43],'#f38a4d66')
 }
 function cliff(x,y,s){
  at(x,y,s,()=>{
   line('M-460 218L-290 110L-222 78L-165 21L-88 0L50 -17L270 26L495 208V480H-490Z',grad(-12,180,'#ad4c3e','#4b263b','#142139'))
   for(let j=0;j<220;j++){
    const xx=r()*630-306,yy=7+Math.abs(xx)*.5+74*r()
    rock(xx,yy,5+r()*56,9+r()*54,['#4e2941','#753845','#39243b','#28233e'][j%4])
   }
  })
 }
 function lampara(x,y,k){
  at(x,y,k,()=>{
   line('M-12 -15Q-16 -49 0 -49Q16 -49 12 -15',ink,4)
   rect(-16,-12,32,38,ink);rect(-13,-9,26,31,'#ffa732')
   line('M-21 -10L-11 -21H11L21 -10ZM-18 22H18L22 30H-22Z',ink)
   glow(0,3,83,'#ff881edb');oval(0,8,6,11,'#fff6ac');glow(0,9,27,'#fffeace9')
  })
 }
 function figura(x,y,s){
  if(!persona)return
  at(x,y,s,()=>{
   oval(-10,0,34,3,'#201932aa')
   line('M-17 -42L-15 -2L-21 0H-4L2 -38L5 -2H22L13 -6L17 -46Z',ink)
   line('M-10 -107Q-23 -80 -21 -65L-36 -24Q-15 -32 23 -33L13 -111Z',color)
   line('M2 -101Q-10 -50 -26 -30L23 -33L14 -101Z','#1b122554')
   line('M15 -104L23 -91L25 -61L19 -54L13 -78Z','#ff9b49')
   oval(2,-117,15,20,'#faac63')
   line('M19 -122Q13 -146 -10 -135Q-20 -130 -17 -116Q-15 -103 -38 -94L4 -100Q12 -107 9 -125Z',ink)
   line('M-11 -126Q-27 -107 -61 -108Q-38 -96 -11 -113Z',ink)
   line('M15 -108Q-28 -101 -53 -88Q-72 -79 -109 -93Q-88 -72 -57 -77Q-30 -84 13 -101Z',color)
   line('M-4 -102Q-56 -67 -98 -75Q-54 -60 -18 -86Z',color)
   lampara(28,-41,.39)
  })
 }
 function grass(x,y,k){
  at(x,y,k,()=>{
   for(let j=0;j<16;j++){const xx=r()*75-55
    line('M0 0Q'+xx*.3+' -27 '+xx+' '+(-15-r()*61)+'Q'+xx*.32+' -20 4 0',j%4?ink:'#ca693c')
   }
  })
 }
 if(fondo==='dunas'||fondo==='alba'||fondo==='noche'){
  const x=alba?977:936
  if(!alba)dune(493,852,59,150,'#ec8850','#9c4352')
  cliff(x,421,.99);roof(x+126,410,1.29);roof(x-82,419,.8);tower(x,408,alba?.81:1)
  birds(245,211,1.25);birds(675,287,.58,5)
  dune(582,298,87,260,'#e37a3e','#762938')
  dune(601,115,72,130,'#ffb053','#8e373a')
  // Sendero de arena iluminada.
  line('M831 453C750 523 495 481 598 564Q691 638 478 740H224Q669 632 534 562C439 488 746 519 831 453Z',grad(462,715,'#ffd173','#eb8034','#923641'))
  for(let i=0;i<35;i++){
   const a=i/34
   oval(410+165*sin(a*2.1)+(i%2)*12,713-151*a,7-5*a,3-2*a,'#823a3299')
  }
  dune(713,345,119,282,'#873238','#211b33')
  dune(683,502,130,149,'#432239','#111c30')
  for(let i=0;i<78;i++){const xx=r()*392;rock(xx,565+xx*.22+r()*98,r()*44,r()*23,ink)}
  figura(285,609,1.33)
  for(let i=0;i<28;i++){const xx=r()*248;grass(xx,567+xx*.26+r()*48,.4+r()*.87)}
  for(let i=0;i<30;i++)grass(1040+r()*250,650+r()*98,.36+r()*1.4)
 }else if(fondo==='farol'){
  dune(504,764,74,183,'#854456','#192442')
  tower(1006,489,.49)
  dune(606,230,106,144,'#cd6544','#3b243d')
  glow(490,537,370,'#fb7420a9')
  for(let i=0;i<36;i++)rock(r()*640,561+r()*176,27+r()*38,10+r()*39,ink)
  lampara(485,369,5.7)
  for(let i=0;i<24;i++)grass(r()*321,620+r()*110,1+r()*2)
 }else if(fondo==='lente'){
  rect(0,0,1280,720,'#03172aaa')
  for(let i=0;i<7;i++)rect(i*210,0,16,720,ink)
  at(652,346,1,()=>{
   oval(0,0,315,315,ink)
   oval(0,0,293,293,grad(-290,291,'#f1a856','#325267',ink))
   for(let j=0;j<18;j++){
    g.beginPath();g.arc(0,0,50+j*14,0,2*PI)
    g.strokeStyle=j%2?'#def5de80':ink;g.lineWidth=6;g.stroke()
   }
   for(let j=0;j<24;j++)oval(303*cos(j*PI/12),303*sin(j*PI/12),5,5,'#d48446')
   rect(-81,109,162,22,ink);rect(-51,131,102,158,ink)
   lampara(0,-8,4);glow(0,0,336,'#ff9b24c4')
  })
 }else if(fondo==='barca'||fondo==='isla'){
  cliff(102,411,.66);tower(114,415,.62)
  poly([105,248,1280,350,1280,564,105,255],'#ffda7e45')
  at(743,547,2,()=>{
   line('M-83 -18L85 -22L51 1H-54Z',ink)
   rect(-4,-131,4,119,ink);line('M-9 -124L-9 -28L-72 -31Q-23 -64 -9 -124Z','#892d26')
   line('M3 -114L4 -27L68 -30Q30 -58 3 -114Z','#fff1ab')
   line('M-4 -129L-40 -123L-4 -117Z','#ed5532');lampara(51,-31,.36)
  })
  birds(452,201,1.42)
 }else{
  cliff(1065,380,1.34);tower(1053,356,.75)
  dune(580,155,114,184,'#efad59','#a74940')
  dune(622,455,85,183,'#a84c3e','#262744')
  birds(231,176,1.26);figura(610,557,1.87)
 }
 if(/noche|nocturn/i.test(descripcion))rect(0,0,1280,720,'#0b235e45')
 if(/rojo|cálid|fuego/i.test(descripcion))rect(0,0,1280,720,'#ee45151c')
 // Grano reproducible y viñeta.
 const v=g.createRadialGradient(640,370,244,640,370,788)
 v.addColorStop(0,'#07071900');v.addColorStop(1,'#060c26a1');rect(0,0,1280,720,v)
 const data=g.getImageData(0,0,canvas.width,canvas.height)
 for(let i=0;i<data.data.length;i+=4){
  const a=(r()-.5)*16
  for(let j=0;j<3;j++)data.data[i+j]+=a
 }
 g.putImageData(data,0,0)
}
