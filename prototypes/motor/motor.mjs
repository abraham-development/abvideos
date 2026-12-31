import {randomUUID as id} from 'node:crypto'
import {readFileSync} from 'node:fs'
import {abrir, exigir, transaccion} from './base.mjs'
import {normalizar, planificar, texto, idioma} from './plan.mjs'
import {administrar,leerPanel,versionPanel,validarTope} from './administracion.mjs'

const esquema = readFileSync(new URL('./esquema.sql',import.meta.url),'utf8')
const acceso = 'Acceso denegado o recurso inexistente'
const unidades = n => exigir(Number.isSafeInteger(n) && n>=0,'Importe inválido')

export function movimiento(db, org, tarea, tipo, cantidad, fecha) {
  unidades(cantidad)
  if (cantidad) db.prepare('INSERT INTO movimientos VALUES(?,?,?,?,?)').run(org,tarea,tipo,cantidad,fecha)
}

export class Motor {
  #db
  #ahora
  constructor(laboratorio, ahora=Date.now, conexion=null) {
    this.#db = conexion ?? abrir(laboratorio, 'motor.sqlite')
    const db=this.#db
    const vista=db.prepare("SELECT sql FROM sqlite_schema WHERE type='view' AND name='saldos'").get()
    if(vista&&!/\babonos\b/i.test(vista.sql)){
      // Reemplazar la vista anterior y crear su nueva fuente en la misma transacción.
      transaccion(db,()=>db.exec('DROP VIEW saldos;\n'+esquema))
    }else db.exec(esquema)
    const uso=db.prepare("SELECT sql FROM sqlite_schema WHERE type='view' AND name='uso_editor'").get()
    if(!uso.sql.includes('solicitudes_ia'))transaccion(db,()=>db.exec('DROP VIEW uso_editor;\n'+esquema))
    this.#ahora = ahora
  }

  cerrar() { this.#db.close() }

  // Alta de pruebas reservada al proceso local que prepara el laboratorio.
  crearOrganizacion(nombre, administrador, saldo) {
    unidades(saldo)
    const org = id()
    return transaccion(this.#db, () => {
      this.#db.prepare('INSERT INTO organizaciones VALUES(?,?,?)').run(org,texto(nombre),saldo)
      this.#db.prepare('INSERT INTO miembros VALUES(?,?,?)').run(org,texto(administrador),'administrador')
      return org
    })
  }

  propietarioLocal(saldo) {
    unidades(saldo)
    const db=this.#db
    return transaccion(db,()=>{
      const marca=db.prepare('SELECT org FROM propietario_local WHERE unico=1').get()
      if(marca)return marca.org
      const filas=db.prepare('SELECT org FROM organizaciones LIMIT 2').all()
      exigir(filas.length<2,'Hay varias organizaciones sin propietario marcado. Identifica al propietario antes de iniciar el estudio.')
      const org=filas[0]?.org??id()
      if(!filas.length){
        db.prepare('INSERT INTO organizaciones VALUES(?,?,?)').run(org,'Estudio local',saldo)
        db.prepare("INSERT INTO miembros VALUES(?,'local','administrador')").run(org)
      }
      exigir(db.prepare("SELECT 1 FROM miembros WHERE org=? AND usuario='local' AND rol='administrador'").get(org),'Falta el administrador local del estudio.')
      db.prepare('INSERT INTO propietario_local VALUES(1,?)').run(org)
      return org
    })
  }

  crearInvitado(nombre) {
    const db=this.#db,org=id()
    const alta=()=>{
      db.prepare('INSERT INTO organizaciones VALUES(?,?,0)').run(org,texto(nombre))
      db.prepare("INSERT INTO miembros VALUES(?,'local','administrador'),(?,'invitado','autor'),(?,'produccion-local','autor')").run(org,org,org)
      const copia=db.prepare('INSERT INTO panel SELECT ?,1,datos FROM panel JOIN propietario_local USING(org)').run(org)
      exigir(copia.changes===1,'Falta el panel del propietario.')
      return org
    }
    return db.isTransaction?alta():transaccion(db,alta)
  }

  // El proceso anfitrión identifica al actor. Cada llamada comprueba otra vez su rol.
  sesion(org, actor) {
    const db = this.#db
    const ahora = this.#ahora
    const usuario = texto(actor)
    const uno = (sql,...args) => db.prepare(sql).get(org,...args)
    const todos = (sql,...args) => db.prepare(sql).all(org,...args)
    const guardar = (sql,...args) => db.prepare(sql).run(org,...args)
    function ejecutar(permiso, fn) {
      // Una operación compuesta puede tener ya una transacción de escritura.
      const operar = () => {
        const rol = uno('SELECT rol FROM miembros WHERE org=? AND usuario=?',usuario)?.rol
        exigir(rol==='administrador' || (rol==='autor' && permiso!=='administrar') ||
          (rol==='lector' && ['leer','propio'].includes(permiso)), acceso)
        return fn()
      }
      return db.isTransaction ? operar() : transaccion(db,operar,permiso!=='leer')
    }
    function proyectoActual(proyecto) {
      const p = uno('SELECT * FROM proyectos WHERE org=? AND proyecto=?',proyecto)
      exigir(p,acceso)
      return p
    }
    function cargar(proyecto, revision) {
      const p = proyectoActual(proyecto)
      const r = uno('SELECT * FROM revisiones WHERE org=? AND proyecto=? AND revision=?',
        proyecto,revision ?? p.revision)
      exigir(r,acceso)
      const meta=uno('SELECT datos FROM contextos WHERE org=? AND proyecto=? AND revision=?',proyecto,r.revision)
      return {...r,titulo:p.titulo,idioma,escenas:JSON.parse(r.escenas),contexto:meta?JSON.parse(meta.datos):null}
    }
    // Un montaje solo puede usar recursos de su proyecto y dentro de su duración.
    function verificarMontaje(proyecto,contexto) {
      const pistas = contexto?.montaje?.pistas
      if (!Array.isArray(pistas)) return
      const vistos = new Map()
      for (const c of pistas.flatMap(p=>Array.isArray(p?.clips)?p.clips:[])) {
        if (c?.recurso===undefined) continue
        if (!vistos.has(c.recurso)) vistos.set(c.recurso,
          uno('SELECT tipo,datos FROM recursos_proyecto WHERE org=? AND proyecto=? AND recurso=?',proyecto,c.recurso))
        const r = vistos.get(c.recurso)
        exigir(r,'Recurso inexistente o de otro proyecto.')
        exigir(r.tipo==='imagen' || c.salida<=JSON.parse(r.datos).duracion,'El clip excede la duración del recurso.')
      }
    }
    function recursos(proyecto) {
      return todos(`SELECT recurso,tipo,nombre,archivo,sha256,datos,creado FROM recursos_proyecto
        WHERE org=? AND proyecto=? ORDER BY rowid`,proyecto).map(r=>({...r,datos:JSON.parse(r.datos)}))
    }
    function versionar(proyecto,revision,escenas,contexto) {
      verificarMontaje(proyecto,contexto)
      guardar('INSERT INTO revisiones VALUES(?,?,?,?,?,?)',
        proyecto,revision,JSON.stringify(normalizar(escenas)),usuario,ahora())
      if(contexto) guardar('INSERT INTO contextos VALUES(?,?,?,?)',proyecto,revision,JSON.stringify(contexto))
      return cargar(proyecto,revision)
    }
    function saldo() {
      const s=uno('SELECT * FROM saldos WHERE org=?')
      const u=uno('SELECT SUM(reservado) r,SUM(consumido) c FROM uso_editor WHERE org=?')
      return {...s,disponible:s.disponible-u.r-u.c,reservado:s.reservado+u.r,consumido:s.consumido+u.c}
    }
    function preferencias() {
      const r = uno('SELECT datos FROM preferencias WHERE org=? AND usuario=?',usuario)
      return r ? JSON.parse(r.datos) : {}
    }
    function movimientos(limite=-1) {
      return todos(`SELECT m.tipo,m.unidades,m.fecha,t.escena,t.tipo recurso,j.trabajo,c.proyecto,c.revision,p.titulo
        FROM movimientos m JOIN tareas t USING(org,tarea) JOIN trabajos j USING(org,trabajo)
        JOIN cotizaciones c USING(org,cotizacion) JOIN proyectos p USING(org,proyecto)
        WHERE org=? ORDER BY m.rowid DESC LIMIT ?`,limite)
    }
    function tareas(trabajo) {
      return todos(`SELECT tarea,escena,tipo,estado,intentos,reserva,costo,huella,motivo
        FROM tareas WHERE org=? AND trabajo=? ORDER BY rowid`,trabajo)
    }
    function estado(trabajo) {
      const t = uno(`SELECT t.*, c.proyecto,c.revision,c.maximo,c.tarifa
        FROM trabajos t JOIN cotizaciones c USING(org,cotizacion)
        WHERE org=? AND trabajo=?`,trabajo)
      exigir(t,acceso)
      const items = tareas(trabajo)
      const activo = items.some(x=>['pendiente','enviando','conciliando'].includes(x.estado))
      const estado = t.cancelado ? (activo?'cancelando':'cancelado') :
        activo ? 'en curso' : items.some(x=>x.estado==='fallida') ? 'fallido' : 'listo'
      return {...t,estado,tareas:items,costo:items.reduce((a,x)=>a+x.costo,0)}
    }
    function agente(proyecto) {
      proyectoActual(proyecto)
      const r = uno('SELECT version,datos FROM agentes WHERE org=? AND proyecto=?',proyecto)
      return r ? {version:r.version,datos:JSON.parse(r.datos)} : {version:0,datos:null}
    }
    return Object.freeze({
      panel: (d={accion:'ver'})=>ejecutar('administrar',()=>administrar(db,org,d,ahora())),
      miembro: (persona,rol) => ejecutar('administrar',()=>{
        const nuevo = texto(persona)
        exigir(nuevo!==usuario && ['autor','lector'].includes(rol),'Cambio de rol inválido')
        guardar(`INSERT INTO miembros VALUES(?,?,?)
          ON CONFLICT(org,usuario) DO UPDATE SET rol=excluded.rol`,nuevo,rol)
      }),
      // Al duplicar, «origen» comparte sus recursos con la copia para que el montaje siga siendo válido.
      crear: (titulo,escenas,contexto,origen) => ejecutar('editar',()=>{
        const proyecto = id()
        guardar('INSERT INTO proyectos VALUES(?,?,?,1)',proyecto,texto(titulo))
        if (origen!==undefined) {
          proyectoActual(origen)
          db.prepare(`INSERT INTO recursos_proyecto SELECT org,?,recurso,tipo,nombre,archivo,sha256,datos,creado
            FROM recursos_proyecto WHERE org=? AND proyecto=?`).run(proyecto,org,origen)
        }
        return versionar(proyecto,1,escenas,contexto)
      }),
      recursos: proyecto => ejecutar('leer',()=>{
        proyectoActual(proyecto)
        return recursos(proyecto)
      }),
      // El llamador analiza el archivo. El motor aísla por proyecto y limita los metadatos.
      registrarRecurso: (proyecto,{tipo,nombre,archivo,sha256,datos}) => ejecutar('editar',()=>{
        proyectoActual(proyecto)
        exigir(['video','imagen','audio','subtitulos'].includes(tipo),'Tipo de recurso inválido')
        exigir(typeof archivo==='string' && /^(recursos|cache)\/[a-f0-9]{64}(\.[a-z0-9]{2,4})?$/.test(archivo),'Archivo de recurso inválido')
        exigir(typeof sha256==='string' && /^[a-f0-9]{64}$/.test(sha256),'Huella inválida')
        exigir(datos && typeof datos==='object' && (tipo!=='video'&&tipo!=='audio' || Number.isSafeInteger(datos.duracion)&&datos.duracion>0),'Datos de recurso inválidos')
        const existente = uno('SELECT recurso FROM recursos_proyecto WHERE org=? AND proyecto=? AND archivo=?',proyecto,archivo)
        if (existente) return recursos(proyecto).find(r=>r.recurso===existente.recurso)
        const recurso = id()
        guardar('INSERT INTO recursos_proyecto VALUES(?,?,?,?,?,?,?,?,?)',proyecto,recurso,tipo,texto(nombre,120),archivo,sha256,
          JSON.stringify(datos),ahora())
        return recursos(proyecto).find(r=>r.recurso===recurso)
      }),
      proyectos: () => ejecutar('leer',()=>todos(`SELECT p.*,
          EXISTS(SELECT 1 FROM archivados a WHERE a.org=p.org AND a.proyecto=p.proyecto) archivado,
          (SELECT fecha FROM revisiones r WHERE r.org=p.org AND r.proyecto=p.proyecto AND r.revision=p.revision) editado
        FROM proyectos p WHERE p.org=? ORDER BY p.rowid`)),
      renombrar: (proyecto,titulo) => ejecutar('editar',()=>{
        proyectoActual(proyecto)
        db.prepare('UPDATE proyectos SET titulo=? WHERE org=? AND proyecto=?').run(texto(titulo,90),org,proyecto)
        return proyectoActual(proyecto)
      }),
      archivar: (proyecto,archivar) => ejecutar('editar',()=>{
        exigir(typeof archivar==='boolean','Valor de archivo inválido')
        proyectoActual(proyecto)
        const archivado = !!uno('SELECT 1 FROM archivados WHERE org=? AND proyecto=?',proyecto)
        if (archivar && !archivado) {
          const activos = uno(`SELECT count(*) n FROM proyectos p WHERE p.org=? AND NOT EXISTS(
            SELECT 1 FROM archivados a WHERE a.org=p.org AND a.proyecto=p.proyecto)`).n
          exigir(activos>1,'Conserva al menos un proyecto activo.')
          guardar('INSERT INTO archivados VALUES(?,?,?)',proyecto,ahora())
        }
        if (!archivar && archivado) guardar('DELETE FROM archivados WHERE org=? AND proyecto=?',proyecto)
        return {proyecto,archivado:archivar}
      }),
      perfil: () => ejecutar('leer',()=>({
        usuario,
        rol:uno('SELECT rol FROM miembros WHERE org=? AND usuario=?',usuario).rol,
        organizacion:uno('SELECT nombre FROM organizaciones WHERE org=?').nombre
      })),
      // El llamador valida el contenido. El motor solo aísla y limita el tamaño.
      preferencias: datos => ejecutar(datos===undefined?'leer':'propio',()=>{
        if (datos!==undefined) {
          exigir(datos && typeof datos==='object' && !Array.isArray(datos),'Preferencias inválidas')
          const json = JSON.stringify(datos)
          exigir(json.length<=2000,'Preferencias demasiado extensas')
          guardar(`INSERT INTO preferencias VALUES(?,?,?)
            ON CONFLICT(org,usuario) DO UPDATE SET datos=excluded.datos`,usuario,json)
        }
        return preferencias()
      }),
      movimientos: () => ejecutar('leer',()=>movimientos(500)),
      exportar: () => ejecutar('leer',()=>({
        formato:'abvideos-datos-1',
        exportado:ahora(),
        usuario,
        organizacion:uno('SELECT nombre FROM organizaciones WHERE org=?').nombre,
        preferencias:preferencias(),
        saldo:saldo(),
        proyectos:todos('SELECT proyecto,titulo,revision FROM proyectos WHERE org=? ORDER BY rowid').map(p=>({
          ...p,
          archivado:!!uno('SELECT 1 FROM archivados WHERE org=? AND proyecto=?',p.proyecto),
          actual:cargar(p.proyecto),
          agente:agente(p.proyecto).datos,
          recursos:recursos(p.proyecto).map(({recurso,tipo,nombre,sha256})=>({recurso,tipo,nombre,sha256}))
        })),
        movimientos:movimientos()
      })),
      abrir: (proyecto,revision) => ejecutar('leer',()=>cargar(proyecto,revision)),
      guardar: (proyecto,esperada,escenas,contexto) => ejecutar('editar',()=>{
        exigir(proyectoActual(proyecto).revision===esperada, 'La revisión cambió. Vuelve a abrir el proyecto.')
        guardar('UPDATE proyectos SET revision=revision+1 WHERE org=? AND proyecto=?',proyecto)
        return versionar(proyecto,esperada+1,escenas,contexto)
      }),
      saldo: () => ejecutar('leer',saldo),
      cotizar: (proyecto,recurso=null) => ejecutar('editar',()=>{
        const p = cargar(proyecto)
        const config=leerPanel(db,org),tarifa=versionPanel(config)
        const detalle = planificar(proyecto,p.escenas,clave =>
          !!uno('SELECT 1 FROM recursos WHERE org=? AND huella=?',clave),config)
          .filter(x=>(!recurso||x.tipo===recurso) && !(x.tipo==='voz' && p.contexto?.ficha?.voz==='ninguna'))
        const maximo = detalle.reduce((sum,x)=>sum+x.reserva,0)
        const cotizacion = id(), vence = ahora()+300_000
        guardar('INSERT INTO cotizaciones VALUES(?,?,?,?,?,?,?,?)',
          cotizacion,proyecto,p.revision,tarifa,vence,maximo,JSON.stringify(detalle))
        return {cotizacion,proyecto,revision:p.revision,tarifa,vence,maximo,detalle}
      }),
      confirmar: (cotizacion,clave,tope) => ejecutar('editar',()=>{
        const solicitud = texto(clave)
        unidades(tope)
        const existe = uno('SELECT * FROM trabajos WHERE org=? AND solicitud=?',solicitud)
        if (existe) {
          exigir(existe.cotizacion===cotizacion && existe.tope===tope,'Clave de solicitud usada con otros datos')
          return estado(existe.trabajo)
        }
        const c = uno('SELECT * FROM cotizaciones WHERE org=? AND cotizacion=?',cotizacion)
        exigir(c,acceso)
        exigir(!uno('SELECT 1 FROM trabajos WHERE org=? AND cotizacion=?',cotizacion),'Cotización ya confirmada')
        const config=leerPanel(db,org)
        exigir(c.tarifa===versionPanel(config) && c.vence>ahora() && proyectoActual(c.proyecto).revision===c.revision,
          'Cotización vencida o desactualizada')
        exigir(c.maximo<=tope,'El costo supera el presupuesto')
        const control=uno('SELECT * FROM produccion WHERE org=? AND proyecto=?',c.proyecto)
        if(control?.acceso){
          exigir(!control.pausa,'Producción en pausa.')
          exigir(control.limite!==null && control.vence>ahora(),'Autoriza el presupuesto en el estudio.')
          const uso=uno('SELECT * FROM consumo_total WHERE org=? AND proyecto=?',c.proyecto)
          exigir((uso?.consumido??0)+(uso?.reservado??0)+c.maximo<=control.limite,'Presupuesto del proyecto insuficiente.')
        }
        exigir(c.maximo<=saldo().disponible,'Saldo insuficiente')
        const trabajo = id(), fecha = ahora()
        const detalle=JSON.parse(c.detalle)
        validarTope(db,org,config,fecha,detalle.reduce((n,x)=>n+(x.entrada.cuenta?.costo??0),0))
        guardar('INSERT INTO trabajos VALUES(?,?,?,?,?,?,?,0)',trabajo,solicitud,cotizacion,tope,usuario,fecha)
        for (const item of detalle) {
          const tarea = id()
          const result = uno('SELECT 1 FROM recursos WHERE org=? AND huella=?',item.huella)
          exigir(!!result===item.reutilizar,'Cambió la disponibilidad de recursos. Vuelve a cotizar.')
          exigir(!uno(`SELECT 1 FROM tareas WHERE org=? AND huella=? AND estado IN
            ('pendiente','enviando','conciliando')`,item.huella),'El recurso ya está en proceso')
          guardar(`INSERT INTO tareas(org,tarea,trabajo,escena,tipo,huella,entrada,reserva,estado,disponible)
            VALUES(?,?,?,?,?,?,?,?,?,?)`,tarea,trabajo,item.escena,item.tipo,item.huella,
            JSON.stringify(item.entrada),item.reserva,result?'reutilizada':'pendiente',fecha)
          movimiento(db,org,tarea,'reserva',item.reserva,fecha)
        }
        return estado(trabajo)
      }),
      trabajo: trabajo => ejecutar('leer',()=>estado(trabajo)),
      historial: proyecto => ejecutar('leer',()=>{
        proyectoActual(proyecto)
        return todos(`SELECT m.*,t.trabajo,t.escena,t.tipo recurso,c.proyecto,c.revision,c.tarifa,j.autor
          FROM movimientos m JOIN tareas t USING(org,tarea) JOIN trabajos j USING(org,trabajo)
          JOIN cotizaciones c USING(org,cotizacion) WHERE org=? AND c.proyecto=? ORDER BY m.rowid`,proyecto)
      }),
      recurso: tarea => ejecutar('leer',()=>{
        const r = uno(`SELECT resultado FROM tareas JOIN recursos USING(org,huella)
          WHERE org=? AND tareas.tarea=? AND estado IN ('lista','reutilizada')`,tarea)
        exigir(r,acceso)
        return JSON.parse(r.resultado)
      }),
      cancelar: trabajo => ejecutar('editar',()=>{
        const t = estado(trabajo)
        if (t.estado!=='en curso') return t
        guardar('UPDATE trabajos SET cancelado=1 WHERE org=? AND trabajo=?',trabajo)
        for (const x of t.tareas.filter(t=>t.estado==='pendiente')) {
          guardar("UPDATE tareas SET estado='cancelada' WHERE org=? AND tarea=?",x.tarea)
          movimiento(db,org,x.tarea,'liberacion',x.reserva,ahora())
        }
        return estado(trabajo)
      }),
      agente: proyecto => ejecutar('leer',()=>agente(proyecto)),
      // Guarda el estado del agente y, si hay contenido, una revisión nueva del proyecto
      // en la misma transacción. El estudio valida el contenido antes de llamar.
      dirigir: (proyecto,{version,datos,revision,escenas,contexto}) => ejecutar('editar',()=>{
        exigir(agente(proyecto).version===version,'El agente avanzó en otra ventana. Vuelve a abrir el proyecto.')
        exigir(datos && typeof datos==='object' && !Array.isArray(datos),'Estado del agente inválido')
        const json = JSON.stringify(datos)
        exigir(json.length<=200000,'La conversación del agente es demasiado extensa')
        let p = null
        if (escenas) {
          exigir(proyectoActual(proyecto).revision===revision,'La revisión cambió. Vuelve a abrir el proyecto.')
          guardar('UPDATE proyectos SET revision=revision+1 WHERE org=? AND proyecto=?',proyecto)
          p = versionar(proyecto,revision+1,escenas,contexto)
        }
        guardar(`INSERT INTO agentes VALUES(?,?,1,?) ON CONFLICT(org,proyecto)
          DO UPDATE SET version=version+1,datos=excluded.datos`,proyecto,json)
        return {...agente(proyecto),proyecto:p??cargar(proyecto)}
      })
    })
  }
}
