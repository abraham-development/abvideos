import {mkdirSync,writeFileSync} from 'node:fs'
import {resolve} from 'node:path'
import {aplicacion,comprobarCuenta,etiquetas,regionPiloto,rolDespliegue,sufijo} from './previo.mjs'

// Propuesta separada. No la instala la plantilla original.
export function permisosBackend(cuenta){
 comprobarCuenta(cuenta,cuenta)
 const app='arn:aws:amplifygen3:'+regionPiloto+':'+cuenta+':app/'+aplicacion
 const preview=app+'/environment/preview'
 return {Version:'2012-10-17',Statement:[
  {Sid:'ActivarBackend',Effect:'Allow',Action:'amplifygen3:UpdateApp',Resource:app},
  {Sid:'RamasPrueba',Effect:'Allow',Action:'amplifygen3:ListBranches',Resource:preview},
  {Sid:'ConexionPublicable',Effect:'Allow',Action:['amplifygen3:GetBranch','amplifygen3:ListApiKeys','amplifygen3:GetApiKey'],Resource:preview+'/branch/source-upload'}
 ]}
}

export function plantilla(cuenta){
 comprobarCuenta(cuenta,cuenta)
 const app='arn:aws:amplifygen3:'+regionPiloto+':'+cuenta+':app/'+aplicacion
 const servicio='amplifygen3.amazonaws.com'
 const preview=app+'/environment/preview'
 const recursos={}
 const roles=[]
 for(const ambiente of ['preview','production']){
  const nombre='Runtime'+ambiente
  recursos[nombre]={Type:'AWS::IAM::Role',Properties:{
   RoleName:'web-'+ambiente+sufijo,
   Tags:[{Key:'Project',Value:etiquetas.Project}],
   AssumeRolePolicyDocument:{Version:'2012-10-17',Statement:[{
    Effect:'Allow',Principal:{Service:servicio},Action:'sts:AssumeRole',
    Condition:{StringEquals:{'aws:SourceAccount':cuenta},ArnEquals:{'aws:SourceArn':app+'/environment/'+ambiente}}
   }]}
  }}
  roles.push({'Fn::GetAtt':[nombre,'Arn']})
 }
 // El registro inicial de Amplify requiere ambos roles. Ninguno tiene permisos de datos.
 const statements=[
  {Sid:'Registro',Action:'amplifygen3:CreateApp',Resource:app,Condition:{
   StringEquals:{'aws:RequestTag/Project':etiquetas.Project},
   'ForAllValues:StringEquals':{'aws:TagKeys':['Project']}}},
  {Sid:'EtiquetaProyecto',Action:'amplifygen3:TagResource',
   Resource:[app,preview,app+'/environment/production',preview+'/deployment/*'],
   Condition:{StringEquals:{'aws:RequestTag/Project':etiquetas.Project},
    'ForAllValues:StringEquals':{'aws:TagKeys':['Project']}}},
  {Sid:'AsignarRoles',Action:'iam:PassRole',Resource:roles,Condition:{
   StringEquals:{'iam:PassedToService':servicio}}},
  {Sid:'CargaRegional',Action:['amplifygen3:CreateSourceUpload','amplifygen3:GetSourceUpload'],
   Resource:'*',Condition:{StringEquals:{'aws:RequestedRegion':regionPiloto}}},
  {Sid:'Prueba',Action:['amplifygen3:CreateDeployment','amplifygen3:ListDeploymentsForEnvironment'],
   Resource:preview},
  {Sid:'SesionCLI',Action:['signin:AuthorizeOAuth2Access','signin:CreateOAuth2Token'],
   Resource:'arn:aws:signin:*:*:oauth2/public-client/*'}
 ]
 recursos.Permisos={Type:'AWS::IAM::RolePolicy',Properties:{
  RoleName:rolDespliegue,PolicyName:'preview'+sufijo,
  PolicyDocument:{Version:'2012-10-17',Statement:statements.map(s=>({Effect:'Allow',...s}))}
 }}
 return {AWSTemplateFormatVersion:'2010-09-09',Rules:{Destino:{Assertions:[
  {Assert:{'Fn::Equals':[{Ref:'AWS::AccountId'},cuenta]},AssertDescription:'Cuenta del piloto requerida'},
  {Assert:{'Fn::Equals':[{Ref:'AWS::Region'},regionPiloto]},AssertDescription:'Region del piloto requerida'}
 ]}},Resources:recursos}
}
if(import.meta.main){
 const datos=plantilla(process.env.ABVIDEOS_AWS_CUENTA)
 const carpeta=resolve(import.meta.dirname,'../../.tools/aws')
 mkdirSync(carpeta,{recursive:true})
 const salida=resolve(carpeta,'permisos'+sufijo+'.json')
 writeFileSync(salida,JSON.stringify(datos,null,2)+'\n')
 console.log(salida)
}
