import assert from 'node:assert/strict'
import {randomUUID} from 'node:crypto'
import {once,EventEmitter} from 'node:events'
import {setTimeout as esperar} from 'node:timers/promises'
import procesos from 'node:child_process'
import {syncBuiltinESMExports} from 'node:module'
import {Motor} from '../prototypes/motor/motor.mjs'
import {abrir} from '../prototypes/motor/base.mjs'
import {iniciar} from '../prototypes/estudio/servidor.mjs'
import {turno} from '../prototypes/estudio/turnos.mjs'
import {ff} from '../prototypes/faro/pintar.mjs'

const ambiguo=new Motor('ambiguo-'+randomUUID())
ambiguo.crearOrganizacion('Uno','local',10)
ambiguo.crearOrganizacion('Dos','local',10)
assert.throws(()=>ambiguo.propietarioLocal(0),/varias organizaciones/)
ambiguo.cerrar()
const lab='aislado-'+randomUUID(),db=abrir(lab,'motor.sqlite'),motor=new Motor(lab,Date.now,db)
const A=motor.crearOrganizacion('A','local',1000)
assert.equal(motor.propietarioLocal(0),A)
assert.throws(()=>motor.crearInvitado('Incompleto'),/panel/)
assert.equal(db.prepare('select count(*) n from organizaciones').get().n,1)
motor.sesion(A,'local').panel()
const B=motor.crearInvitado('B')
assert.equal(motor.propietarioLocal(0),A)
assert.equal(motor.sesion(B,'invitado').saldo().disponible,0)
assert.throws(()=>motor.sesion(B,'invitado').panel(),/Acceso/)
assert.equal(db.prepare('select count(distinct datos) n from panel').get().n,1)
assert.equal(db.prepare('select count(*) n from panel').get().n,2)
console.log('Migración, ambigüedad, reversión del alta, panel y rol de autor correctos.')

const paso=turno(),orden=[]
let actual
const tarea=k=>()=>{orden.push(k);return actual=new EventEmitter()}
const colas=new Map([[A,[tarea('A1'),tarea('A2')]],[B,[tarea('B')]]])
for(let i=0;i<4;i++){paso(colas);paso(colas);actual.emit('close')}
assert.deepEqual(orden,['A1','B','A2','B'])
let liberar
const voz=new Promise(ok=>{liberar=ok})
let previa=0
const ligero=turno(),ligeros=new Map([[A,[()=>voz]],[B,[()=>{previa++}]]])
ligero(ligeros)
ligero(ligeros)
assert.equal(previa,0)
liberar()
await voz
ligero(ligeros)
assert.equal(previa,1)

const video=procesos.execFileSync(ff,['-v','error','-f','lavfi','-i','color=orange:s=320x180:r=30:d=2','-c:v','libx264','-pix_fmt','yuv420p','-f','mp4','-movflags','frag_keyframe+empty_moov','pipe:1'],{windowsHide:true})
let activos=0,maximo=0,total=0
const original=procesos.fork
procesos.fork=(...args)=>{
 const hijo=original(...args)
 total++
 maximo=Math.max(maximo,++activos)
 hijo.once('close',()=>activos--)
 return hijo
}
syncBuiltinESMExports()
let identidad=A,server,url
async function iniciarLab(){
 server=iniciar(lab,0,null,null,{resolverOrganizacion:()=>identidad})
 await once(server,'listening')
 url='http://127.0.0.1:'+server.address().port
}
async function cerrar(){
 const fin=once(server,'close')
 server.close()
 server.closeAllConnections()
 await fin
}
async function peticion(org,ruta,d){
 identidad=org
 const headers={Origin:url}
 if(ruta.startsWith('/api/produccion/'))headers['x-abvideos-cliente']='mcp'
 if(d)headers['Content-Type']=d===video?'application/octet-stream':'application/json'
 const r=await fetch(url+ruta,{headers,method:d?'POST':'GET',body:d===video?video:JSON.stringify(d),signal:AbortSignal.timeout(10000)})
 if(!d&&r.ok){await r.body.cancel();return [r.status]}
 return [r.status,await r.text()]
}
async function api(org,op,d={}){
 const [estado,cuerpo]=await peticion(org,'/api/'+op,d)
 assert.equal(estado,200,op+' '+cuerpo)
 return JSON.parse(cuerpo)
}
async function privado(ruta,datos){
 const prueba=id=>peticion(B,ruta(id),datos?.(id))
 const ajeno=await prueba(real)
 assert.ok(ajeno[0]>=400,ruta(real))
 assert.deepEqual(ajeno,await prueba(falso),ruta(real))
}
const importar=id=>'/api/importar?nombre=color.mp4&proyecto='+id.proyecto
async function preparar(org,titulo){
 const p=await api(org,'crear',{tipo:'video',titulo})
 const [estado,cuerpo]=await peticion(org,importar(p),video)
 assert.equal(estado,200,cuerpo)
 const {recurso}=JSON.parse(cuerpo)
 const {proyecto:q}=await api(org,'editar-montaje',{proyecto:p.proyecto,revision:p.revision,operacion:{tipo:'agregar',recurso}})
 return {proyecto:q.proyecto,revision:q.revision,recurso}
}
const falso=Object.fromEntries(['proyecto','trabajo','recurso','ensayo','medio'].map(k=>[k,randomUUID()]))
let real
try{
 await iniciarLab()
 assert.equal((await peticion(undefined,'/api/inicio',{}))[0],403)
 assert.equal((await peticion(randomUUID(),'/api/inicio',{}))[0],403)
 assert.equal((await peticion(B,'/api/panel',{accion:'ver'}))[0],400)
 const a=await preparar(A,'Uno'),b=await preparar(B,'Dos')
 const ver=await api(A,'abrir',a)
 await api(A,'control-produccion',{...a,accion:'compartir'})
 await api(A,'control-produccion',{...a,accion:'aprobar',limite:4})
 assert.equal((await api(B,'inicio',{org:A})).proyectos.length,1)
 assert.equal((await api(B,'produccion/listar_proyectos')).total,0)
 assert.equal((await api(A,'produccion/abrir_proyecto',{proyecto:a.proyecto})).proyecto,a.proyecto)
 const ta=await api(A,'exportar-montaje',a)
 const tb=await api(B,'exportar-montaje',b)
 assert.equal(db.prepare("select count(*) n from montajes_render where estado in ('montaje','espera')").get().n,2)
 const ensayo=await api(A,'analizar-tramo',{...a,inicio:0,fin:30,modo:'lluvia',tope:3,solicitud:randomUUID()})
 const demo=(await api(A,'inicio')).proyectos.find(p=>p.proyecto!==a.proyecto)
 const {cotizacion,maximo:tope}=await api(A,'cotizar',demo)
 const {id:medio}=await api(A,'confirmar',{...demo,cotizacion,tope})
 real={...a,trabajo:ta.trabajo,ensayo:ensayo.trabajo,medio}
 for(const op of ['abrir','duplicar','exportar-montaje','cotizar','produccion/abrir_proyecto','produccion/listar_escenas'])
  await privado(()=>'/api/'+op,x=>({proyecto:x.proyecto,revision:a.revision}))
 await privado(()=>'/api/guardar',x=>({...ver,proyecto:x.proyecto}))
 await privado(()=>'/api/cancelar',x=>({trabajo:x.medio}))
 await privado(()=>'/api/cancelar-montaje',x=>({trabajo:x.trabajo}))
 await privado(importar,()=>video)
 const eventos=x=>'/eventos-produccion?proyecto='+x.proyecto
 assert.equal((await peticion(A,eventos(a)))[0],200)
 await privado(eventos)
 console.log('Aislamiento de proyectos, importación, cancelación, herramientas y avisos correcto.')
 for(let i=0;;i++){
  const filas=db.prepare('select estado from montajes_render union all select estado from ensayos_editor union all select estado from renders').all()
  if(filas.length===4&&filas.every(r=>r.estado==='listo'))break
  assert.ok(i<600&&!filas.some(r=>r.estado==='fallido'),JSON.stringify(filas))
  await esperar(200)
 }
 assert.equal(maximo,1)
 assert.equal(total,4)
 console.log('Dos exportaciones, un análisis y un montaje. Máximo de procesos pesados simultáneos:',maximo)
 for(const ruta of [x=>'/medios/'+x.medio+'.mp4',x=>'/montajes/'+x.trabajo+'.mp4',
   x=>'/miniaturas/'+x.proyecto+'/'+x.recurso+'/0.jpg',x=>'/ensayos-editor/'+x.ensayo+'/original.mp4']){
  assert.equal((await peticion(A,ruta(real)))[0],200,ruta(real))
  await privado(ruta)
 }
 assert.equal((await peticion(B,'/montajes/'+tb.trabajo+'.mp4'))[0],200)
 db.exec("update montajes_render set estado='montaje'")
 await cerrar()
 await iniciarLab()
 for(let i=0;db.prepare("select count(*) n from montajes_render where estado='listo'").get().n!==2;i++){
  assert.ok(i<300)
  await esperar(200)
 }
 assert.equal(maximo,1)
 assert.equal(total,6)
 console.log('Medios privados y recuperación de ambas organizaciones tras reinicio correctos.')
}finally{
 if(server?.listening)await cerrar()
 procesos.fork=original
 syncBuiltinESMExports()
 motor.cerrar()
}
