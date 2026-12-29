export function configurarOrigen(valor){
 if(valor===undefined||valor==='')return null
 let url
 try{url=new URL(valor)}catch{}
 if(url?.protocol!=='https:'||url.origin!==valor)throw Error('ABVIDEOS_URL_PUBLICA debe ser un origen HTTPS exacto.')
 return url
}

export function origenSolicitud(req,local,publica){
 let origen
 if(req.headers.host===local)origen='http://'+local
 else if(publica&&req.headers.host===publica.host)origen=publica.origin
 if(!origen||req.headers.origin!==undefined&&req.headers.origin!==origen)return null
 return origen
}
