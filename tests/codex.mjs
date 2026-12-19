import {spawn} from 'node:child_process'
import {createInterface} from 'node:readline'
import {resolve} from 'node:path'
import {mkdirSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const home=resolve('.tools/codex-test')
mkdirSync(home,{recursive:true})
writeFileSync(home+'/config.toml',"[projects.'"+process.cwd()+"']\ntrust_level = \"trusted\"\n[analytics]\nenabled = false\n")
const env={CODEX_HOME:home,USERPROFILE:home,HOME:home,TMP:home,TEMP:home}
for(const k of ['PATH','SystemRoot','ComSpec','PATHEXT','ProgramFiles','WINDIR']) env[k]=process.env[k]
const proc=spawn('codex.exe',['app-server'],{env,windowsHide:true})
proc.stderr.resume()
const ask=o=>proc.stdin.write(JSON.stringify(o)+'\n')
const timer=setTimeout(()=>proc.kill(),45000)
let ok=false
try{
 ask({method:'initialize',id:1,params:{clientInfo:{name:'abvideos',version:'1.0.0'}}})
 for await(const line of createInterface({input:proc.stdout})){
  const {id,result,error}=JSON.parse(line)
  if(error) throw Error(error.message)
  if(id===1){
   ask({method:'initialized'})
   ask({method:'thread/start',id:3,params:{cwd:process.cwd(),ephemeral:true}})
  }
  if(id===3)ask({method:'mcpServerStatus/list',id:2,params:{threadId:result.thread.id}})
  if(id===2){
   const catalog=result.data.map(x=>[x.name,x.serverInfo?.version,Object.keys(x.tools).length,x.toolsError])
   console.log(catalog)
   for(const name of ['rea','devtools','playwright','abvideos'])assert.ok(catalog.some(([n,v,count,error])=>n===name&&v&&count&&!error))
   assert.ok(result.data.find(x=>x.name==='abvideos').tools.editar_clip)
   ok=true
   break
  }
 }
 assert.ok(ok)
}finally{clearTimeout(timer);proc.stdin.end();proc.kill()}
