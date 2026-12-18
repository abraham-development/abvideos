import {createHash} from 'node:crypto'
import {writeFileSync,mkdirSync} from 'node:fs'
const u='https://storage.googleapis.com/chrome-for-testing-public/159.0.8154.112/win64/chrome-win64.zip'
const r=await fetch(u,{redirect:'error'})
if(!r.ok)throw Error(r.status)
const b=Buffer.from(await r.arrayBuffer())
const h=r.headers.get('x-goog-hash')
console.log(b.length,h)
if(!h?.includes('md5='+createHash('md5').update(b).digest('base64')))throw Error('Integridad')
if(createHash('sha256').update(b).digest('hex')!=='15213afbf51b58d415731ad42d53fac7e2151b534c4325c2b14c5899e9ca9f31')throw Error('SHA-256 inesperado')
mkdirSync('.tools/review',{recursive:true})
mkdirSync('.tools/browsers',{recursive:true})
writeFileSync('.tools/review/chrome-win64.zip',b)
console.log(createHash('sha256').update(b).digest('hex'))
