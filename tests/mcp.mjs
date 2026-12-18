import {spawn} from 'node:child_process'
import {createInterface} from 'node:readline'
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'
import {createServer} from 'node:http'
import {resolve} from 'node:path'
import {once} from 'node:events'
import assert from 'node:assert/strict'
const output='.tools/resultados'
mkdirSync(output,{recursive:true})
const site=createServer((req,res)=>{
 const js=req.url==='/editor.js'
 res.setHeader('Content-Type',(js?'text/javascript':'text/html')+'; charset=utf-8')
 res.end(readFileSync('prototypes/escenas/'+(js?'editor.js':'index.html')))
}).listen(0,'127.0.0.1')
await once(site,'listening')
const url='http://127.0.0.1:'+site.address().port+'/'
async function check(name){
 const child=spawn(process.execPath,['.tools/scripts/mcp.mjs',name],{stdio:['pipe','pipe','inherit'],windowsHide:true})
 const done=once(child,'exit')
 const lines=createInterface({input:child.stdout})
 const send=o=>child.stdin.write(JSON.stringify({jsonrpc:'2.0',...o})+'\n')
 let id=0
 const request=async(method,params={})=>{
   send({id:++id,method,params})
   for(;;){
    const [line]=await Promise.race([once(lines,'line'),done.then(()=>{throw Error('Servidor cerrado')})])
    const r=JSON.parse(line)
    if(r.method==='roots/list'){send({id:r.id,result:{roots:[{uri:new URL('file:///'+process.cwd().replaceAll('\\','/')+'/').href}]}});continue}
    if(r.id!==id)continue
    if(r.error||r.result?.isError)throw Error(JSON.stringify(r).slice(-1450))
    return r.result
   }
 }
 const call=async(tool,args={})=>(await request('tools/call',{name:tool,arguments:args})).content.filter(c=>c.type==='text').map(c=>c.text).join('\n')
 const limit=setTimeout(()=>child.kill(),60000)
 try{
  const info=await request('initialize',{protocolVersion:'2025-06-18',capabilities:{roots:{}},clientInfo:{name:'abvideos',version:'1.0.0'}})
  send({method:'notifications/initialized'})
  const {tools}=await request('tools/list')
  writeFileSync(output+'/'+name+'.json',JSON.stringify(tools,null,2))
  console.log(name,info.serverInfo,tools.length,tools.map(t=>t.name).filter(n=>/javascript|snapshot|evaluate|screenshot|analy[sz]e$/.test(n)))
  if(name==='rea'){
   const result=await call('analyze_javascript_application',{input_path:resolve('prototypes/escenas')})
   writeFileSync(output+'/analisis.txt',result)
   const {coverage,artifact}=JSON.parse(result).summary.normalized_result
   assert.equal(artifact.path,resolve('prototypes/escenas'))
   assert.equal(coverage.examined,2)
   assert.equal(coverage.status,'complete-within-view')
   console.log(coverage)
  }else if(name==='playwright'){
   console.log((await call('browser_navigate',{url})).slice(0,300))
   assert.match(await call('browser_snapshot'),/Agregar escena/)
   await call('browser_click',{target:'button'})
   assert.match(await call('browser_snapshot'),/2 escenas/)
   const file='escenas-'+Date.now()+'.png'
   console.log((await call('browser_take_screenshot',{filename:output+'/'+file,scale:'css',type:'png'})).slice(0,260))
   assert.equal(readFileSync(output+'/'+file).toString('ascii',1,4),'PNG')
  }else{
   const page=await call('new_page',{url})
   console.log(page.slice(0,230))
   const pageId=Number(page.match(/(\d+): .*http:\/\/127/)[1])
   assert.match(await call('take_snapshot',{pageId}),/Agregar escena/)
   const perf=await call('evaluate_script',{pageId,function:"()=>{const n=performance.getEntriesByType('navigation')[0];return {titulo:document.title,domMs:n.domContentLoadedEventEnd,cargaMs:n.loadEventEnd,recursos:performance.getEntriesByType('resource').length}}"})
   console.log(perf)
   assert.match(perf,/Prueba de escenas/)
  }
 }finally{
  clearTimeout(limit)
  child.stdin.end()
  const timer=setTimeout(()=>child.kill(),4000)
  await done
  clearTimeout(timer)
 }
}
try{for(const id of (process.argv.length>2?process.argv.slice(2):['rea','playwright','devtools']))try{await check(id)}catch(e){console.error(id,e.message);process.exitCode=1}}finally{site.close()}
