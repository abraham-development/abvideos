// Políticas reales en un PostgreSQL desechable. No acepta direcciones: nunca se conecta a preview.
// Uso: definir ABVIDEOS_PG_BIN con la carpeta bin de PostgreSQL 15 o superior.
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {spawnSync} from 'node:child_process'
import {existsSync,mkdirSync,mkdtempSync,readFileSync} from 'node:fs'
import {createServer} from 'node:net'
import {once} from 'node:events'
import {resolve} from 'node:path'

const bin=process.env.ABVIDEOS_PG_BIN,ext=process.platform==='win32'?'.exe':''
if(!bin||!['initdb','pg_ctl','psql'].every(x=>existsSync(resolve(bin,x+ext)))){
 console.log('OMITIDA. Falta PostgreSQL local (ABVIDEOS_PG_BIN). Las políticas no se ejecutaron.')
 process.exit(0)
}
// Sin variables PG* heredadas: podrían apuntar a otro servidor.
const env=Object.fromEntries(Object.entries(process.env).filter(([k])=>!/^PG/i.test(k)))
const ejecutar=(programa,args,input)=>spawnSync(resolve(bin,programa+ext),args,{env,input,encoding:'utf8',windowsHide:true,timeout:60000,
 stdio:programa==='pg_ctl'?'ignore':'pipe'})
const libre=createServer().listen(0,'127.0.0.1')
await once(libre,'listening')
const puerto=String(libre.address().port)
libre.close()
await once(libre,'close')
mkdirSync('.tools/aws',{recursive:true})
const datos=resolve(mkdtempSync(resolve('.tools/aws/pg-')),'datos')
const psql=sql=>ejecutar('psql',['-X','-qAt','-v','ON_ERROR_STOP=1','-v','VERBOSITY=verbose','-h','127.0.0.1','-p',puerto,'-U','postgres','-d','postgres'],sql)
function base(sql){
 const r=psql(sql)
 assert.equal(r.status,0,r.stderr)
 return r.stdout.trim()
}
const como=(id,sql)=>psql(`select set_config('prueba.uid','${id}',false),set_config('prueba.email','${id}@example.com',false);
set role authenticated;
${sql};`)
// La primera línea de salida es la configuración de identidad.
const filas=(id,sql)=>{
 const r=como(id,sql)
 assert.equal(r.status,0,r.stderr)
 return r.stdout.trim().split(/\r?\n/).slice(1).join('\n')
}
const rechaza=(id,sql,codigo='42501')=>{
 const r=como(id,sql)
 assert.notEqual(r.status,0,'Se aceptó: '+sql)
 assert.match(r.stderr,new RegExp(codigo),r.stderr)
}
const migracion=f=>readFileSync(resolve('infra/aws/piloto/migrations',f),'utf8')
let activo=false
try{
 const inicio=ejecutar('initdb',['-D',datos,'-U','postgres','-A','trust','-E','UTF8','--no-locale'])
 assert.equal(inicio.status,0,inicio.stderr)
 activo=true
 assert.equal(ejecutar('pg_ctl',['-D',datos,'-w','-l',resolve(datos,'../registro.log'),'-o',`-p ${puerto} -c listen_addresses=127.0.0.1`,'start']).status,0)
 base(`create role anon; create role authenticated; create schema auth;
create table auth."user"(id text primary key,email text);
create function auth.uid() returns text language sql stable as $$select nullif(current_setting('prueba.uid',true),'')$$;
create function auth.email() returns text language sql stable as $$select nullif(current_setting('prueba.email',true),'')$$;
create function auth.jwt() returns jsonb language sql stable as $$select '{"email_verified":true}'::jsonb$$;
grant usage on schema auth,public to anon,authenticated;
insert into auth."user" values('titular','titular@example.com'),('ana','ana@example.com'),('beto','beto@example.com');`)
 base(migracion('20261221181016_proyectos_privados.sql'))
 const plan=`'{"ficha":{},"escenas":[]}'`
 base(`insert into public.proyectos(propietario,titulo,plan) values('titular','Privado',${plan})`)
 // Solo cambia el resumen del correo del titular por uno sintético.
 const resumen=createHash('sha256').update('titular@example.com').digest('hex')
 const panel=migracion('20261227061000_panel_privado.sql'),adaptado=panel.replace(/[a-f0-9]{64}/,resumen)
 assert.notEqual(panel,adaptado)
 base(adaptado)
 base(migracion('20261227184500_panel_ia.sql'))

 const id=n=>`00000000-0000-4000-8000-00000000000${n}`
 const abono=(n,quien,cantidad=100)=>`insert into public.abonos(operacion,correo,cantidad) values('${id(n)}','${quien}@example.com',${cantidad})`
 const saldo=(quien,de)=>filas(quien,`select saldo from public.resumen_invitados() where correo='${de}@example.com'`)
 const pausar=v=>filas('titular',`update public.invitados set pausado=${v} where correo='ana@example.com'`)

 filas('titular',"insert into public.invitados(correo) values('ana@example.com')")
 filas('titular',"insert into public.invitados(correo) values('beto@example.com')")
 filas('titular',abono(1,'ana'))
 filas('titular',abono(2,'beto',40))
 rechaza('titular',abono(1,'ana'),'23505')
 rechaza('titular',abono(3,'ana',0),'23514')
 assert.equal(saldo('titular','ana'),'100')

 // Un invitado activo no administra créditos ni accesos.
 assert.equal(filas('ana','select public.es_gestor()'),'f')
 rechaza('ana',abono(4,'ana'))
 rechaza('ana',abono(4,'beto'))
 rechaza('ana',"insert into public.invitados(correo) values('otra@example.com')")
 rechaza('ana',"insert into public.administradores(usuario) values('ana')")
 rechaza('ana','update public.abonos set cantidad=999')
 rechaza('ana','delete from public.abonos')
 filas('ana','update public.invitados set pausado=true')
 assert.equal(base('select count(*) from public.invitados where pausado'),'0')
 assert.equal(filas('ana','select correo,saldo from public.resumen_invitados()'),'ana@example.com|100')
 assert.equal(filas('ana','select count(*) from public.abonos'),'1')

 // Proyectos separados, también para el titular.
 filas('ana',`insert into public.proyectos(titulo,plan) values('De Ana',${plan})`)
 rechaza('ana',`insert into public.proyectos(propietario,titulo,plan) values('beto','Ajeno',${plan})`)
 assert.equal(filas('ana','select titulo from public.proyectos'),'De Ana')
 assert.equal(filas('beto','select count(*) from public.proyectos'),'0')
 assert.equal(filas('titular','select titulo from public.proyectos'),'Privado')

 // La pausa bloquea proyectos y abonos, y conserva el saldo.
 pausar(true)
 assert.equal(filas('ana','select count(*) from public.proyectos'),'0')
 rechaza('ana',`insert into public.proyectos(titulo,plan) values('En pausa',${plan})`)
 rechaza('titular',abono(5,'ana'))
 filas('ana','update public.invitados set pausado=false')
 assert.equal(filas('ana','select pausado from public.invitados'),'t')
 assert.equal(saldo('ana','ana'),'100')
 pausar(false)
 assert.equal(filas('ana','select titulo from public.proyectos'),'De Ana')
 assert.equal(saldo('ana','ana'),'100')

 // Panel de IA: solo el titular lo ve o modifica, con control de versión.
 const crearPanel=`insert into public.panel_ia(datos) values('{"meta":50}')`
 rechaza('ana',crearPanel)
 filas('titular',crearPanel)
 rechaza('titular',crearPanel,'23505')
 const cambio=v=>`update public.panel_ia set version=${v+1},datos='{"meta":60}' where version=${v} returning version`
 assert.equal(filas('ana',cambio(1)),'')
 assert.equal(filas('titular',cambio(1)),'2')
 assert.equal(filas('titular',cambio(1)),'')
 assert.equal(filas('ana','select count(*) from public.panel_ia'),'0')
 const ensayo=`insert into public.pruebas_panel(operacion,cuenta) values('${id(7)}','{"costo":1}')`
 rechaza('ana',ensayo)
 filas('titular',ensayo)
 rechaza('titular',ensayo,'23505')
 rechaza('titular','delete from public.pruebas_panel')
 assert.equal(filas('ana','select count(*) from public.pruebas_panel'),'0')
 for(const t of ['panel_ia','pruebas_panel'])assert.match(psql('set role anon; select * from public.'+t).stderr,/42501/)

 const anonimo=psql('set role anon; select * from public.abonos;')
 assert.match(anonimo.stderr,/42501/)
 console.log('Políticas ejecutadas en PostgreSQL desechable. Créditos exclusivos del titular, aislamiento y pausa correctos.')
}finally{
 if(activo)ejecutar('pg_ctl',['-D',datos,'-m','immediate','stop'])
}
