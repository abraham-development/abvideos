// Partitura original. Osciladores y ruido filtrado, sin muestras externas.
export function score(plan){
 const rate=48000, length=plan.frames*1600
 const music=new Float32Array(length*2)
 const {sin,cos,PI,exp}=Math
 let seed=27,wind=0
 function note(start,duration,midi,volume,pan,kind){
  const freq=440*2**((midi-69)/12)
  const step=2*PI*freq/rate, offset=Math.round(start*rate)
  const left=cos(pan*PI/2),right=sin(pan*PI/2)
  for(let k=0;k<duration*rate&&offset+k<length;k++){
   const t=k/rate,p=k*step
   let signal
   if(kind==='pad'){
    signal=sin(PI*t/duration)**2*(sin(p)+.39*sin(1.003*p)+.18*sin(2*p))
   }else{
    const bell=kind==='bell'
    const decay=bell?.92:1.65
    signal=Math.min(1,t/.009,(duration-t)*6)*exp(-decay*t)*
      (sin(p)+.4*exp(-2*t)*sin(p*(bell?2.71:2.006))+.18*exp(-3*t)*sin(p*4.02))
   }
   music[(offset+k)*2]+=volume*signal*left
   music[(offset+k)*2+1]+=volume*signal*right
  }
 }
 const chords=[[50,57,65,69,76],[46,53,62,65,72],[48,55,64,67,74],[45,52,60,64,69],[46,53,62,69,77],[50,57,62,66,74]]
 for(const [i,sc] of plan.timeline.entries()){
  const start=sc.position/30,d=sc.frames/30
  const c=chords[i%chords.length]
  for(let k=0;k<4;k++)note(start,d+1.25,c[k],.021,.28+.14*k,'pad')
  const pattern=i===1?[0,2]:[0,1,2,4,3,2,4,1]
  pattern.forEach((k,j)=>{
   const t=start+d*j/8
   note(t,2.85,c[k]+(k<2?12:0),.043,j%2?.38:.65,'key')
   note(t+.34,2,c[k]+(k<2?12:0),.01,j%2?.65:.38,'key')
  })
  if(sc.id==='farol')note(start+.8*d,4.3,76,.088,.59,'bell')
  if(sc.id==='lente')note(start+.7*d,3.3,81,.047,.4,'bell')
  if(sc.id==='barca')for(const u of sc.destellos??[.64,.76,.88])note(start+d*u,2.7,86,.046,.68,'bell')
 }
 for(let i=0;i<length;i++){
  seed=(1664525*seed+1013904223)>>>0
  wind=wind*.985+.015*(seed/2147483648-1)
  const env=Math.min(1,i/(rate*.35),(length-i)/(rate*1.75))
  for(const ch of [0,1]){
   const j=i*2+ch
   music[j]=env*(music[j]+wind*(.052+.034*sin(i/rate*1.5)))
  }
 }
 return Buffer.from(music.buffer)
}
