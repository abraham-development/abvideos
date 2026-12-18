import {createHash} from 'node:crypto'
import {mkdirSync,writeFileSync,readFileSync,existsSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'
process.chdir(resolve(import.meta.dirname,'../..'))
const base='ffmpeg-9.1-essentials_build'
const hash='b9bbbb3acece000cbeec994f856649354e52c773807841e78908374b24d658fd'
const zip='.tools/review/'+base+'.zip'
mkdirSync('.tools/review',{recursive:true})
mkdirSync('.tools/media',{recursive:true})
const sum=bytes=>createHash('sha256').update(bytes).digest('hex')
if(!existsSync(zip)){
 const r=await fetch('https://github.com/GyanD/codexffmpeg/releases/download/9.1/'+base+'.zip')
 assert.ok(r.ok,'No se pudo descargar el ZIP '+r.status)
 const b=Buffer.from(await r.arrayBuffer())
 assert.equal(sum(b),hash)
 writeFileSync(zip,b,{flag:'wx'})
}
assert.equal(sum(readFileSync(zip)),hash)
const files=['ffmpeg.exe','ffprobe.exe'].map(f=>base+'/bin/'+f)
const list=execFileSync('tar',['-tf',zip],{encoding:'utf8'}).split(/\r?\n/)
assert.ok(files.every(f=>list.filter(x=>x===f).length===1))
console.log(hash,list.filter(f=>/\.(exe|cmd|bat|ps1|dll)$/i.test(f)))
if(process.argv.includes('--extraer')){
 execFileSync('tar',['-xf',zip,'-C','.tools/media',...files])
 const expected=['ed8f66cb877087a96f5bbb40a2944f0e764f2ad8870d5cb647360d912e62bc07',
  'df0199f606faa88e9ad192732a7c3987acfb647663534c297772e17730611a08']
 for(const [index,f] of files.entries()){
  assert.equal(sum(readFileSync('.tools/media/'+f)),expected[index])
  console.log(f,expected[index])
 }
}
