import assert from 'node:assert/strict'
import {escenario} from '../infra/aws/costos.mjs'
import {plantilla} from '../infra/aws/permisos.mjs'
import {prepararRegistro} from '../infra/aws/registro.mjs'
import {entorno} from '../infra/aws/cli.mjs'
import {readdirSync} from 'node:fs'
import {paquete,validarActivo} from '../infra/aws/paquete.mjs'
import {aplicacion,comprobarCuenta,comprobarRecurso,comprobarSesion,etiquetas,existeAplicacion} from '../infra/aws/previo.mjs'
import {rutas} from '../prototypes/estudio/archivos-web.mjs'
import lectura from '../infra/aws/lectura-consola-abraham-abvideos.json' with {type:'json'}

assert.deepEqual(lectura.Statement.map(s=>s.Action),[
 'amplifygen3:ListApps','user-subscriptions:GetCurrentPlanDetails'
])
assert.equal(lectura.Statement[0].Condition.StringEquals['aws:RequestedRegion'],'us-east-1')
assert.ok(lectura.Statement.every(s=>s.Effect==='Allow'&&!s.NotAction))

for(const archivo of ['/.env','/../app.js','/secret.js','/sesion.sqlite','/clip.mp4'])
 assert.throws(()=>validarActivo(archivo,''))
assert.throws(()=>validarActivo('/app.js','FAL_KEY=prueba'))
const salida=paquete()
assert.deepEqual(readdirSync(salida).sort(),[...rutas].map(x=>x.slice(1)).sort())
const id='000000003687'
const fallaCLI=stderr=>()=>{throw Object.assign(new Error('CLI'),{stderr})}
assert.equal(existeAplicacion(()=> '{}'),true)
assert.equal(existeAplicacion(fallaCLI("App 'web-abraham-abvideos' not found.\r\n")),false)
assert.throws(()=>existeAplicacion(fallaCLI('AccessDenied')))
const restringido=app=>(servicio,recurso,accion,...args)=>{
 if(recurso==='app')return fallaCLI('not authorized to perform: amplifygen3:ListEnvironments')()
 assert.deepEqual([servicio,recurso,accion,...args.slice(0,4)],['amplifygen3','env','get','--app',aplicacion,'--env','preview'])
 return JSON.stringify({AppName:app,EnvironmentName:'preview',Type:'PREVIEW'})
}
assert.equal(existeAplicacion(restringido(aplicacion)),true)
assert.throws(()=>existeAplicacion(restringido('otra')))
assert.throws(()=>existeAplicacion(fallaCLI("App 'otra' not found.")))
assert.throws(()=>plantilla('000000000000'))
const recursos=plantilla(id).Resources
assert.equal(recursos.Permisos.Properties.RoleName,'despliegue-abraham-abvideos')
for(const env of ['preview','production']){
 const rol=recursos['Runtime'+env].Properties
 assert.deepEqual(rol.Tags,[{Key:'Project',Value:etiquetas.Project}])
 assert.equal(rol.Policies,undefined)
 const confianza=rol.AssumeRolePolicyDocument.Statement[0]
 assert.equal(confianza.Principal.Service,'amplifygen3.amazonaws.com')
 assert.equal(confianza.Condition.ArnEquals['aws:SourceArn'],'arn:aws:amplifygen3:us-east-1:'+id+':app/'+aplicacion+'/environment/'+env)
}
const reglas=recursos.Permisos.Properties.PolicyDocument.Statement
const permisoEtiqueta=reglas.find(x=>x.Sid==='EtiquetaProyecto')
const arnApp='arn:aws:amplifygen3:us-east-1:'+id+':app/web-abraham-abvideos'
assert.equal(permisoEtiqueta.Action,'amplifygen3:TagResource')
assert.deepEqual(permisoEtiqueta.Resource,[arnApp,arnApp+'/environment/preview',
 arnApp+'/environment/production',arnApp+'/environment/preview/deployment/*'])
assert.deepEqual(permisoEtiqueta.Condition,{
 StringEquals:{'aws:RequestTag/Project':'abraham-abvideos'},
 'ForAllValues:StringEquals':{'aws:TagKeys':['Project']}})
assert.equal(reglas.find(x=>x.Sid==='Prueba').Resource.split('/').at(-1),'preview')
assert.equal(reglas.find(x=>x.Sid==='AsignarRoles').Condition.StringEquals['iam:PassedToService'],'amplifygen3.amazonaws.com')
assert.deepEqual(reglas.filter(x=>x.Resource==='*').map(x=>x.Sid),['CargaRegional'])
assert.deepEqual(reglas.flatMap(x=>x.Action).filter(a=>a.startsWith('iam:')),['iam:PassRole'])
assert.equal(entorno().AWS_ACCESS_KEY_ID,undefined)
assert.equal(entorno().AWS_REGION,'us-east-1')
assert.equal(escenario(30,900).computo.toFixed(2),'1.48')
assert.equal(escenario(0,900).total,null)
assert.equal(escenario(30,900,4).estado,'supera el objetivo')
assert.equal(escenario(120,900).estado,'supera el objetivo')
assert.throws(()=>escenario(1,2,-1))
comprobarCuenta(id,id)
const sesion={Account:id,Arn:'arn:aws:sts::'+id+':assumed-role/despliegue-abraham-abvideos/abraham_1'}
comprobarSesion(id,sesion)
assert.throws(()=>prepararRegistro(id,{...sesion,Arn:sesion.Arn.replace('/abraham_1','/operador-abraham-abvideos')}))
assert.throws(()=>prepararRegistro(id,{...sesion,Arn:'arn:aws:iam::'+id+':user/abraham_1'}))
assert.throws(()=>prepararRegistro('111111113687',sesion))
const alta=prepararRegistro(id,sesion)
assert.deepEqual(Object.keys(alta).sort(),['AppName','DefaultEnvironmentsConfiguration','Tags'])
assert.equal(alta.AppName,aplicacion)
assert.deepEqual(alta.Tags,{Project:'abraham-abvideos'})
assert.deepEqual(alta.DefaultEnvironmentsConfiguration.map(e=>e.EnvironmentType),['PREVIEW','PRODUCTION'])
for(const e of alta.DefaultEnvironmentsConfiguration){
 const nombre=recursos['Runtime'+e.EnvironmentType.toLowerCase()].Properties.RoleName
 assert.deepEqual(e.EnvironmentPermissionsConfig,{ExecutionRoleArn:'arn:aws:iam::'+id+':role/'+nombre,PermissionMode:'SCOPED'})
}
for(const Arn of ['arn:aws:iam::'+id+':root',sesion.Arn.replace(id,'111111113687'),
 sesion.Arn.replace('despliegue','otro'),sesion.Arn.replace('abraham_1',''),undefined])
 assert.throws(()=>comprobarSesion(id,{Account:id,Arn}))
assert.throws(()=>comprobarCuenta(id,'111111113687'))
assert.throws(()=>comprobarCuenta('',''))
assert.equal(aplicacion,'web-abraham-abvideos')
comprobarRecurso(aplicacion,etiquetas)
assert.throws(()=>comprobarRecurso('web',etiquetas))
assert.throws(()=>comprobarRecurso('web-abraham-abvideos',{...etiquetas,Name:'web'}))
console.log(rutas.size,'archivos verificados en',salida)
