import assert from 'node:assert/strict'
import {execFile} from 'node:child_process'
import {promisify} from 'node:util'
import {randomUUID} from 'node:crypto'
import {readdirSync,readFileSync,writeFileSync,existsSync} from 'node:fs'
import {resolve} from 'node:path'

// Emula una sesión sin la política heredada de la terminal del agente.
delete process.env.PSExecutionPolicyPreference
const {locucion}=await import('../prototypes/estudio/medios.mjs')
const ejecutar=promisify(execFile)
const dir=resolve('.tools/faro/voz')
const script=resolve('prototypes/faro/voz.ps1')
const wavs=()=>readdirSync(dir).filter(f=>f.endsWith('.wav')).length

// Las claves de Windows PowerShell 5.1 deben coincidir con las que generó PowerShell 7.
const previos=readdirSync(dir).filter(f=>f.endsWith('.salida.json')&&existsSync(resolve(dir,f.replace('salida','entrada')))).slice(0,3)
assert.ok(previos.length,'No hay pedidos de voz anteriores para comparar.')
const antes=wavs()
for(const f of previos){
 const pedido=randomUUID()
 writeFileSync(resolve(dir,pedido+'.entrada.json'),readFileSync(resolve(dir,f.replace('salida','entrada'))))
 await ejecutar('powershell.exe',['-NoProfile','-NonInteractive','-ExecutionPolicy','RemoteSigned','-File',script,'-Pedido',pedido],{windowsHide:true,timeout:90000})
 const nuevo=JSON.parse(readFileSync(resolve(dir,pedido+'.salida.json'),'utf8'))
 assert.deepEqual(nuevo,JSON.parse(readFileSync(resolve(dir,f),'utf8').replace(/^\uFEFF/,'')))
}
assert.equal(wavs(),antes,'Se regeneró audio que ya estaba en caché.')
console.log('Claves compatibles en',previos.length,'pedidos de PowerShell 7')

const frase='Prueba de compatibilidad: la gaviota cruzó el mar al amanecer.'
const r=await locucion([frase],-1)
assert.ok(r.frames>20&&r.cues[0].text===frase&&/Spanish|Español/i.test(r.nombre))
console.log('Voz local disponible:',r.nombre,'·',r.frames,'cuadros')
