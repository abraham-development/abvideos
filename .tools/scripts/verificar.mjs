import {readFileSync,writeFileSync} from 'node:fs'
import {verify, createHash} from 'node:crypto'
import assert from 'node:assert/strict'
const registry='https://registry.npmjs.org/'
const get=async path=>{
  const res=await fetch(registry+path,{redirect:'error'})
  assert.ok(res.ok,path)
  return res
}
const {keys}=await (await get('-/npm/v1/keys')).json()
const repos={'rea-agents':'morluto/rea','@playwright/mcp':'microsoft/playwright-mcp','chrome-devtools-mcp':'ChromeDevTools/chrome-devtools-mcp',playwright:'microsoft/playwright','playwright-core':'microsoft/playwright'}
Object.assign(repos,{'@fal-ai/client':'fal-ai/fal-js','@msgpack/msgpack':'msgpack/msgpack-javascript','eventsource-parser':'rexxars/eventsource-parser',robot3:'matthewp/robot'})
const entries=Object.entries(JSON.parse(readFileSync('package-lock.json')).packages).slice(1).filter(([,v])=>!v.inBundle&&!v.optional)
assert.equal(entries.length,Object.keys(repos).length)
const data=await Promise.all(entries.map(async ([k,v])=>{
 const name=k.slice(13),ver=v.version
 assert.ok(Object.hasOwn(repos,name))
 const info=await (await get(name)).json()
 const {repository,license,scripts,dist}=info.versions[ver]
 assert.ok(repository.url.endsWith('github.com/'+repos[name]+'.git'))
 for(const s of ['preinstall','install','postinstall']) assert.ok(!scripts?.[s])
 assert.equal(dist.integrity,v.integrity)
 assert.equal(dist.tarball,v.resolved)
 assert.ok(dist.tarball.startsWith(registry))
 const payload=Buffer.from(name+'@'+ver+':'+dist.integrity)
 const signed=dist.signatures.some(({keyid,sig})=>{
   const key=keys.find(k=>k.keyid===keyid)
   return key && verify('sha256',payload,{key:Buffer.from(key.key,'base64'),type:'spki',format:'der'},Buffer.from(sig,'base64'))
 })
 assert.ok(signed)
 const bytes=await (await get(v.resolved.slice(registry.length))).arrayBuffer()
 assert.equal('sha512-'+createHash('sha512').update(new Uint8Array(bytes)).digest('base64'),v.integrity)
 return {name,ver,date:info.time[ver],repo:repository.url,license,signed,integrity:v.integrity,attestation:dist.attestations?.url}
}))
writeFileSync('.tools/review/firmas.json',JSON.stringify(data,null,2))
console.table(data.map(({name,ver,date,signed,attestation})=>({name,ver,date,signed,attestation:!!attestation})))
