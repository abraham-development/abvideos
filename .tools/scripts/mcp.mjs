import {mkdirSync} from 'node:fs'
import {resolve,join} from 'node:path'
import {pathToFileURL} from 'node:url'
const root=resolve(import.meta.dirname,'../..')
process.chdir(root)
const id=process.argv[2]
const local=(p)=>{const dir=join(root,'.tools',p);mkdirSync(dir,{recursive:true});return dir}
const home=local('home'),tmp=local('temporary')
const chrome=join(root,'.tools/browsers/chrome-win64/chrome.exe')
const origins='http://127.0.0.1:*'
const servers={
 rea:['rea-agents/scripts/rea.mjs','mcp'],
 playwright:['@playwright/mcp/cli.js','--executable-path',chrome,'--headless','--sandbox','--isolated','--allowed-origins',origins,'--output-dir',local('resultados')],
 devtools:['chrome-devtools-mcp/out/Default/gen/src/bin/chrome-devtools-mcp.js','--executablePath',chrome,'--headless','--userDataDir',local('profiles/devtools-'+process.pid),'--no-usage-statistics','--no-performance-crux','--allowedUrlPattern='+origins+'/*','--chromeArg=--disable-background-networking']
}
if(!Object.hasOwn(servers,id)) throw Error('Servidor desconocido')
for(const k of Object.keys(process.env)) if(!/^(path|systemroot|windir|comspec|pathext|programfiles.*|commonprogramfiles.*|systemdrive|os|processor_architecture|number_of_processors)$/i.test(k)) delete process.env[k]
Object.assign(process.env,{HOME:home,USERPROFILE:home,APPDATA:local('home/roaming'),LOCALAPPDATA:local('home/local'),
 TEMP:tmp,TMP:tmp,TMPDIR:tmp,XDG_CACHE_HOME:local('cache'),XDG_CONFIG_HOME:local('home/config'),
 CODEX_HOME:local('codex-test'),npm_config_cache:local('cache'),npm_config_offline:'true',
 PLAYWRIGHT_BROWSERS_PATH:local('browsers'),CHROME_DEVTOOLS_MCP_NO_USAGE_STATISTICS:'1',
 CHROME_DEVTOOLS_MCP_NO_UPDATE_CHECKS:'1',CHROME_DEVTOOLS_MCP_NO_CONFIG_DISCOVERY:'1'})
const [file,...args]=servers[id]
process.argv=[process.execPath,join(root,'node_modules',file),...args]
await import(pathToFileURL(process.argv[1]).href)
