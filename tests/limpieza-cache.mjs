import assert from 'node:assert/strict'
import {randomUUID,createHash} from 'node:crypto'
import {mkdirSync,writeFileSync,existsSync,utimesSync,symlinkSync,readFileSync,rmSync} from 'node:fs'
import {resolve} from 'node:path'
import {once} from 'node:events'
import {sesionLocal} from '../prototypes/estudio/sesion-local.mjs'
import {iniciar} from '../prototypes/estudio/servidor.mjs'
import {configuracionLimpieza,limpiarCache,iniciarLimpieza} from '../prototypes/estudio/limpieza-cache.mjs'

const hash=s=>createHash('sha256').update(s).digest('hex')
const ahora=Date.now()
const hora=3600000,dia=24*hora
const raiz=resolve('.tools/limpieza-'+randomUUID())
mkdirSync(resolve(raiz,'cache'),{recursive:true})
mkdirSync(resolve(raiz,'recursos'),{recursive:true})
mkdirSync(resolve(raiz,'voz'),{recursive:true})
mkdirSync(resolve(raiz,'tmp'),{recursive:true})

const escribir=(rel,contenido='x',edadMs=0)=>{
 const ruta=resolve(raiz,rel)
 mkdirSync(resolve(ruta,'..'),{recursive:true})
 writeFileSync(ruta,contenido)
 if(edadMs){
  const t=new Date(ahora-edadMs)
  utimesSync(ruta,t,t)
 }
 return ruta
}
const viejo=8*dia,reciente=hora,tempViejo=7*hora

assert.deepEqual(configuracionLimpieza({}),{
 activa:true,maxBytes:2000000000,maxEdad:604800000,minEdad:86400000,tempEdad:21600000,intervalo:3600000
})
assert.equal(configuracionLimpieza({ABVIDEOS_CACHE_LIMPIEZA:'0'}).activa,false)
assert.throws(()=>configuracionLimpieza({ABVIDEOS_CACHE_MAX_BYTES:'abc'}),/ABVIDEOS_CACHE_MAX_BYTES/)
assert.throws(()=>configuracionLimpieza({ABVIDEOS_CACHE_LIMPIEZA:'si'}),/ABVIDEOS_CACHE_LIMPIEZA/)
assert.equal(configuracionLimpieza({ABVIDEOS_CACHE_INTERVALO_MS:'0'}).intervalo,0)

const lab='limpieza-'+randomUUID()
const local=sesionLocal(lab)
const {db,ses,org,motor}=local
const proyecto=ses.proyectos()[0].proyecto
const huellaRecurso=hash('original-usuario')
const archivoRecurso='recursos/'+huellaRecurso+'.mp4'
escribir(archivoRecurso,'original',viejo)
ses.registrarRecurso(proyecto,{tipo:'video',nombre:'Original',archivo:archivoRecurso,sha256:huellaRecurso,datos:{duracion:30,formato:'mp4'}})

const huellaCache=hash('pieza-proyecto')
const cacheProyecto='cache/'+huellaCache+'.mp4'
escribir(cacheProyecto,'pieza-referenciada',viejo)
escribir(cacheProyecto+'.sha256',huellaCache,viejo)
ses.registrarRecurso(proyecto,{tipo:'video',nombre:'Desde render',archivo:cacheProyecto,sha256:huellaCache,datos:{duracion:30,formato:'mp4'}})

const otra=motor.crearInvitado('Otra')
const sesB=motor.sesion(otra,'invitado')
const proyB=sesB.crear('Proyecto B',ses.abrir(proyecto).escenas,ses.abrir(proyecto).contexto).proyecto
const huellaB=hash('recurso-b')
const cacheB='cache/'+huellaB+'.pcm'
escribir(cacheB,'audio-b',viejo)
sesB.registrarRecurso(proyB,{tipo:'audio',nombre:'Voz B',archivo:cacheB,sha256:huellaB,datos:{duracion:30,formato:'pcm'}})

const trabajo=randomUUID()
const exportacion='montaje-'+trabajo+'.mp4'
escribir(exportacion,'exportacion-usuario',viejo)
escribir('montaje-'+trabajo+'.srt','1\n',viejo)
escribir('montaje-'+trabajo+'.json','{}',viejo)
db.exec(`CREATE TABLE IF NOT EXISTS montajes_render(
 org TEXT NOT NULL, trabajo TEXT NOT NULL, proyecto TEXT NOT NULL, revision INTEGER NOT NULL,
 tipo TEXT NOT NULL, clave TEXT NOT NULL, inicio INTEGER NOT NULL, fin INTEGER NOT NULL,
 estado TEXT NOT NULL, fase TEXT NOT NULL, avance INTEGER NOT NULL, creado INTEGER NOT NULL,
 PRIMARY KEY(org,trabajo))`)
db.prepare("INSERT INTO montajes_render VALUES(?,?,?,?,?,?,?,?,'listo','Listo',100,?)")
 .run(org,trabajo,proyecto,1,'exportacion','clave',0,30,ahora)

const trabajoWeb=randomUUID()
const piezaPlan=hash('pieza-plan')
escribir('cache/'+piezaPlan+'.mp4','plan',viejo)
escribir('cache/'+piezaPlan+'.mp4.sha256','x',viejo)
const audioPlan=hash('audio-plan')
escribir('cache/'+audioPlan+'.pcm','pcm',viejo)
escribir('web-'+trabajoWeb+'.mp4','video-estudio',viejo)
escribir('web-'+trabajoWeb+'.json',JSON.stringify({timeline:[{file:'cache/'+piezaPlan+'.mp4',audioFile:'cache/'+audioPlan+'.pcm'}]}),viejo)
db.exec(`CREATE TABLE IF NOT EXISTS renders(
 org TEXT NOT NULL, trabajo TEXT NOT NULL, estado TEXT NOT NULL, fase TEXT NOT NULL, avance INTEGER NOT NULL,
 PRIMARY KEY(org,trabajo))`)
db.prepare("INSERT INTO renders VALUES(?,?,'listo','Video listo',100)").run(org,trabajoWeb)

const activo=randomUUID()
const piezaActiva=hash('pieza-activa')
escribir('montaje-'+activo+'.pedido.json',JSON.stringify({recursos:{a:{archivo:'recursos/'+huellaRecurso+'.mp4'}},plan:{video:[]}}),viejo)
escribir('montaje-'+activo+'.ffconcat',"ffconcat version 1.0\nfile 'cache/"+piezaActiva+".mp4'\n",viejo)
escribir('cache/'+piezaActiva+'.mp4','en-uso',viejo)
db.prepare("INSERT INTO montajes_render VALUES(?,?,?,?,?,?,?,?,'montaje','Componiendo',10,?)")
 .run(org,activo,proyecto,1,'exportacion','otra',0,30,ahora)

const sqlite=resolve('.tools/motor',lab,'motor.sqlite')
assert.ok(existsSync(sqlite))

const cacheLibre=hash('cache-libre')
escribir('cache/'+cacheLibre+'.mp4','libre-vieja',viejo)
escribir('cache/'+cacheLibre+'.mp4.sha256','y',viejo)
const cacheNueva=hash('cache-nueva')
escribir('cache/'+cacheNueva+'.mp4','libre-nueva',reciente)
escribir('cache/aud-'+hash('decodificado')+'.s16','pcm-decodificado',viejo)
escribir('cache/aud-'+hash('decodificado')+'.s16.ok','',viejo)
escribir('voz/'+hash('frase').toUpperCase()+'.wav','voz',viejo)
const miniLibre=hash('mini-libre')
escribir('cache/mini-'+miniLibre+'/00000.jpg','jpg',viejo)
escribir('cache/mini-'+miniLibre+'/listo.json','{}',viejo)
escribir('cache/mini-'+huellaRecurso+'/00000.jpg','jpg-protegida',viejo)
const partVieja=randomUUID()+'.part'
escribir('recursos/'+partVieja,'carga-vieja',tempViejo)
const partNueva=randomUUID()+'.part'
escribir('recursos/'+partNueva,'carga-nueva',hora)
const tmpRender=randomUUID()+'.mp4'
escribir('cache/'+tmpRender,'temporal-render',tempViejo)
escribir('tmp/chrome-viejo','tmp',tempViejo)
escribir('tmp/chrome-nuevo','tmp',hora)
const titulo='titulo-'+randomUUID()
escribir(titulo+'/index.html','titulo',tempViejo)
utimesSync(resolve(raiz,titulo),new Date(ahora-tempViejo),new Date(ahora-tempViejo))
escribir('web-'+trabajoWeb+'.ffconcat','ffconcat',tempViejo)
escribir('notas.txt','no-borrar',viejo)

const fuera=resolve('.tools/limpieza-fuera-'+randomUUID()+'.txt')
writeFileSync(fuera,'fuera')
symlinkSync(fuera,resolve(raiz,'cache/enlace.mp4'))

const config={activa:true,maxBytes:2000000000,maxEdad:7*dia,minEdad:dia,tempEdad:6*hora,intervalo:0}
const r=limpiarCache({raiz,db,ahora,config})
assert.ok(r.borrados>0)

assert.equal(readFileSync(resolve(raiz,archivoRecurso),'utf8'),'original')
assert.equal(readFileSync(resolve(raiz,cacheProyecto),'utf8'),'pieza-referenciada')
assert.ok(existsSync(resolve(raiz,cacheProyecto+'.sha256')))
assert.equal(readFileSync(resolve(raiz,cacheB),'utf8'),'audio-b')
assert.equal(readFileSync(resolve(raiz,exportacion),'utf8'),'exportacion-usuario')
assert.ok(existsSync(resolve(raiz,'montaje-'+trabajo+'.srt')))
assert.equal(readFileSync(resolve(raiz,'web-'+trabajoWeb+'.mp4'),'utf8'),'video-estudio')
assert.ok(existsSync(resolve(raiz,'cache/'+piezaPlan+'.mp4')))
assert.ok(existsSync(resolve(raiz,'cache/'+audioPlan+'.pcm')))
assert.ok(existsSync(resolve(raiz,'montaje-'+activo+'.pedido.json')))
assert.ok(existsSync(resolve(raiz,'cache/'+piezaActiva+'.mp4')))
assert.ok(existsSync(resolve(raiz,'cache/mini-'+huellaRecurso+'/00000.jpg')))
assert.ok(existsSync(sqlite))
assert.equal(readFileSync(fuera,'utf8'),'fuera')
assert.ok(existsSync(resolve(raiz,'cache/'+cacheNueva+'.mp4')))
assert.ok(existsSync(resolve(raiz,'recursos/'+partNueva)))
assert.ok(existsSync(resolve(raiz,'tmp/chrome-nuevo')))
assert.ok(existsSync(resolve(raiz,'notas.txt')))

assert.equal(existsSync(resolve(raiz,'cache/'+cacheLibre+'.mp4')),false)
assert.equal(existsSync(resolve(raiz,'cache/aud-'+hash('decodificado')+'.s16')),false)
assert.equal(existsSync(resolve(raiz,'voz/'+hash('frase').toUpperCase()+'.wav')),false)
assert.equal(existsSync(resolve(raiz,'cache/mini-'+miniLibre+'/00000.jpg')),false)
assert.equal(existsSync(resolve(raiz,'recursos/'+partVieja)),false)
assert.equal(existsSync(resolve(raiz,'cache/'+tmpRender)),false)
assert.equal(existsSync(resolve(raiz,'tmp/chrome-viejo')),false)
assert.equal(existsSync(resolve(raiz,titulo)),false)
assert.equal(existsSync(resolve(raiz,'web-'+trabajoWeb+'.ffconcat')),false)

const a=hash('lru-a'),b=hash('lru-b'),c=hash('lru-c')
escribir('cache/'+a+'.mp4','aaaaaaaaaa',3*dia)
escribir('cache/'+b+'.mp4','bbbbbbbbbb',2*dia)
escribir('cache/'+c+'.mp4','cccccccccc',dia+hora)
const tamano=limpiarCache({raiz,db,ahora,config:{...config,maxEdad:30*dia,maxBytes:25,minEdad:dia}})
assert.ok(tamano.borrados>=1)
assert.equal(existsSync(resolve(raiz,'cache/'+a+'.mp4')),false)
assert.ok(existsSync(resolve(raiz,cacheProyecto)))
assert.ok(existsSync(resolve(raiz,archivoRecurso)))

assert.deepEqual(limpiarCache({raiz,db,ahora,config:{...config,activa:false}}),{borrados:0,bytes:0,omitido:true})

const periodico=iniciarLimpieza({db,raiz,tmpExtra:[],env:{ABVIDEOS_CACHE_INTERVALO_MS:'0',ABVIDEOS_CACHE_MIN_EDAD_MS:'1',ABVIDEOS_CACHE_MAX_EDAD_MS:'1',ABVIDEOS_TEMP_MAX_EDAD_MS:'1'}})
assert.equal(periodico.config.intervalo,0)
periodico.cerrar()

const servidor=iniciar('limpieza-srv-'+randomUUID(),0,null,null,{inicioVacio:true})
await once(servidor,'listening')
await new Promise(ok=>servidor.close(ok))

rmSync(raiz,{recursive:true,force:true})
rmSync(fuera,{force:true})
motor.cerrar()
console.log('Limpieza de caché, conservación de proyectos y aislamiento correctos.')
