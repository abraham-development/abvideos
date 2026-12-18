export const fondos={dunas:'Las dunas',farol:'El farol',camino:'El camino',lente:'La lente',barca:'La barca',alba:'El amanecer',isla:'La isla',noche:'Medianoche'}
export const descripciones=[
 'Una joven con capa roja contempla un faro entre las dunas de Ica al atardecer. El sol dorado se refleja en el mar.',
 'Un farol encendido entre las dunas bajo el cielo nocturno.',
 'El camino por la costa lleva hasta la torre del faro.',
 'Una lente circular de cristal concentra la luz del farol.',
 'Una barca de vela cruza el mar bajo un cielo anaranjado.',
 'El sol asoma tras las montañas y pinta de rosa el mar.',
 'Un velero navega frente a la costa bajo un cielo azul.',
 'Una noche estrellada sobre el faro de Ica.'
]
export const escenografia=(fondo,i)=>({fondo,semilla:0,nombre:Object.values(fondos)[Object.keys(fondos).indexOf(fondo)]||'Escena '+(i+1),personaje:''})
export function aspecto(scene,meta){
 const a=meta.planos[scene.id],p=meta.personajes.find(x=>x.id===a.personaje)
 return {fondo:a.fondo,semilla:a.semilla,color:p?.color,persona:!!p,descripcion:scene.descripcion}
}
export function separar(texto){
 const frases=[]
 for(const parte of texto.trim().split(/\n+|(?<=[.!?])\s+/u)){
  let linea=''
  for(const palabra of parte.split(/\s+/).filter(Boolean)){
   if(linea && (linea+' '+palabra).length>65){frases.push(linea);linea=''}
   linea=(linea+' '+palabra).trim()
  }
  if(linea)frases.push(linea)
 }
 return frases
}
export function estimar(s,ritmo){
 return Math.max(2,Math.round(s.frases.join(' ').length/(14+ritmo)+.45*s.frases.length+.5))
}
