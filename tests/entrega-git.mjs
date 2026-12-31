import {execFileSync} from 'node:child_process'
import {readFileSync} from 'node:fs'
const git=(...args)=>execFileSync('git',args,{encoding:'utf8',maxBuffer:128*1024**2})
const privados=/(?:^|\/)(?:\.env(?!\.example$)|\.aws\/|\.secrets\/|\.tools\/(?!scripts\/)|entregas\/)|\.(?:sqlite.*|db|pem|key|mp4|har|abv)$/i
const secretos=/(?:-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----|(?:gh[pousr]_|github_pat_|sk-[a-zA-Z]|sk_|xoxb-)[\w-]{24,}|AKIA[A-Z0-9]{16}|(?:FAL_KEY|AI_GATEWAY_API_KEY|APIMART_API_KEY|ELEVENLABS_API_KEY)\s*=\s*["']?[\w:-]{18,})/
const problemas=new Set()
function revisar(ruta,contenido){
 if(privados.test(ruta)||contenido.split(/\r?\n/).some(linea=>secretos.test(linea)))problemas.add(ruta)
}
const rutas=git('ls-files','--cached','--others','--exclude-standard','-z').split('\0').filter(Boolean)
for(const ruta of rutas)revisar(ruta,readFileSync(ruta,'utf8'))
const historia=git('log','--all','--full-history','-m','--no-renames','--format=commit %H','-p','-U0')
let archivo='historial'
for(const linea of historia.split('\n')){
 if(linea.startsWith('diff --git ')){archivo=linea.split(' b/').at(-1);revisar(archivo,'')}
 else if(linea.startsWith('+')||linea.startsWith('    '))revisar(archivo,linea)
}
console.log(rutas.length,'archivos e historial local revisados. Alertas:',problemas.size)
if(problemas.size){console.error([...problemas]);process.exitCode=1}
