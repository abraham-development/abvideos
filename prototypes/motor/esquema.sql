CREATE TABLE IF NOT EXISTS organizaciones (
  org TEXT PRIMARY KEY,
  nombre TEXT NOT NULL,
  inicial INTEGER NOT NULL CHECK(inicial>=0)
) STRICT;

CREATE TABLE IF NOT EXISTS miembros (
  org TEXT NOT NULL REFERENCES organizaciones,
  usuario TEXT NOT NULL,
  rol TEXT NOT NULL CHECK(rol IN ('administrador','autor','lector')),
  PRIMARY KEY(org,usuario)
) STRICT;

CREATE TABLE IF NOT EXISTS panel (
  org TEXT PRIMARY KEY REFERENCES organizaciones,
  version INTEGER NOT NULL CHECK(version>0),
  datos TEXT NOT NULL CHECK(json_valid(datos))
) STRICT;

CREATE TABLE IF NOT EXISTS ensayos (
  org TEXT NOT NULL REFERENCES organizaciones,
  solicitud TEXT NOT NULL,
  pedido TEXT NOT NULL,
  fecha INTEGER NOT NULL,
  creditos INTEGER NOT NULL,
  cuenta TEXT NOT NULL CHECK(json_valid(cuenta)),
  PRIMARY KEY(org,solicitud)
) STRICT;

CREATE TABLE IF NOT EXISTS proyectos (
  org TEXT NOT NULL REFERENCES organizaciones,
  proyecto TEXT NOT NULL,
  titulo TEXT NOT NULL,
  revision INTEGER NOT NULL,
  PRIMARY KEY(org,proyecto)
) STRICT;

CREATE TABLE IF NOT EXISTS archivados (
  org TEXT NOT NULL,
  proyecto TEXT NOT NULL,
  fecha INTEGER NOT NULL,
  PRIMARY KEY(org,proyecto),
  FOREIGN KEY(org,proyecto) REFERENCES proyectos
) STRICT;

CREATE TABLE IF NOT EXISTS preferencias (
  org TEXT NOT NULL,
  usuario TEXT NOT NULL,
  datos TEXT NOT NULL CHECK(json_valid(datos) AND length(datos)<=2000),
  PRIMARY KEY(org,usuario),
  FOREIGN KEY(org,usuario) REFERENCES miembros
) STRICT;

-- Conversación y fase del agente director de cada proyecto (ADR 014). El contenido
-- que produce el agente se guarda como revisiones normales del proyecto.
CREATE TABLE IF NOT EXISTS agentes (
  org TEXT NOT NULL,
  proyecto TEXT NOT NULL,
  version INTEGER NOT NULL CHECK(version>0),
  datos TEXT NOT NULL CHECK(json_valid(datos) AND length(datos)<=200000),
  PRIMARY KEY(org,proyecto),
  FOREIGN KEY(org,proyecto) REFERENCES proyectos
) STRICT;

-- Director IA. El turno se reserva antes de la petición, incluso si se pierde la respuesta.
CREATE TABLE IF NOT EXISTS consultas_director (
 org TEXT NOT NULL, proyecto TEXT NOT NULL, turno INTEGER NOT NULL,
 limite INTEGER NOT NULL CHECK(limite IN (5,10,20)), fecha INTEGER NOT NULL,
 estado TEXT NOT NULL, datos TEXT, entrada INTEGER, salida INTEGER,
 PRIMARY KEY(org,proyecto,turno), FOREIGN KEY(org,proyecto) REFERENCES proyectos
) STRICT;

-- Cada revisión incluye un arreglo ordenado de escenas, con identificadores estables.
CREATE TABLE IF NOT EXISTS revisiones (
  org TEXT NOT NULL,
  proyecto TEXT NOT NULL,
  revision INTEGER NOT NULL,
  escenas TEXT NOT NULL CHECK(json_valid(escenas)),
  autor TEXT NOT NULL,
  fecha INTEGER NOT NULL,
  PRIMARY KEY(org,proyecto,revision),
  FOREIGN KEY(org,proyecto) REFERENCES proyectos,
  FOREIGN KEY(org,autor) REFERENCES miembros
) STRICT;

CREATE TABLE IF NOT EXISTS contextos (
  org TEXT NOT NULL,
  proyecto TEXT NOT NULL,
  revision INTEGER NOT NULL,
  datos TEXT NOT NULL CHECK(json_valid(datos)),
  PRIMARY KEY(org,proyecto,revision),
  FOREIGN KEY(org,proyecto,revision) REFERENCES revisiones
) STRICT;

CREATE TABLE IF NOT EXISTS cotizaciones (
  org TEXT NOT NULL,
  cotizacion TEXT NOT NULL,
  proyecto TEXT NOT NULL,
  revision INTEGER NOT NULL,
  tarifa TEXT NOT NULL,
  vence INTEGER NOT NULL,
  maximo INTEGER NOT NULL CHECK(maximo>=0),
  detalle TEXT NOT NULL CHECK(json_valid(detalle)),
  PRIMARY KEY(org,cotizacion),
  FOREIGN KEY(org,proyecto,revision) REFERENCES revisiones
) STRICT;

CREATE TABLE IF NOT EXISTS trabajos (
  org TEXT NOT NULL,
  trabajo TEXT NOT NULL,
  solicitud TEXT NOT NULL,
  cotizacion TEXT NOT NULL,
  tope INTEGER NOT NULL CHECK(tope>=0),
  autor TEXT NOT NULL,
  creado INTEGER NOT NULL,
  cancelado INTEGER NOT NULL DEFAULT 0 CHECK(cancelado IN (0,1)),
  PRIMARY KEY(org,trabajo),
  UNIQUE(org,solicitud),
  UNIQUE(org,cotizacion),
  FOREIGN KEY(org,cotizacion) REFERENCES cotizaciones,
  FOREIGN KEY(org,autor) REFERENCES miembros
) STRICT;

CREATE TABLE IF NOT EXISTS tareas (
  org TEXT NOT NULL,
  tarea TEXT NOT NULL,
  trabajo TEXT NOT NULL,
  escena TEXT NOT NULL,
  tipo TEXT NOT NULL CHECK(tipo IN ('imagen','voz')),
  huella TEXT NOT NULL,
  entrada TEXT NOT NULL CHECK(json_valid(entrada)),
  reserva INTEGER NOT NULL CHECK(reserva>=0),
  costo INTEGER NOT NULL DEFAULT 0 CHECK(costo BETWEEN 0 AND reserva),
  estado TEXT NOT NULL CHECK(estado IN
    ('pendiente','enviando','conciliando','lista','reutilizada','fallida','cancelada')),
  intentos INTEGER NOT NULL DEFAULT 0 CHECK(intentos BETWEEN 0 AND 3),
  turno TEXT,
  disponible INTEGER NOT NULL,
  motivo TEXT,
  PRIMARY KEY(org,tarea),
  UNIQUE(org,trabajo,escena,tipo),
  FOREIGN KEY(org,trabajo) REFERENCES trabajos
) STRICT;
CREATE UNIQUE INDEX IF NOT EXISTS operacion_activa ON tareas(org,huella)
  WHERE estado IN ('pendiente','enviando','conciliando');
CREATE INDEX IF NOT EXISTS cola ON tareas(org,disponible,estado);

CREATE TABLE IF NOT EXISTS intentos (
  org TEXT NOT NULL,
  tarea TEXT NOT NULL,
  numero INTEGER NOT NULL,
  clave TEXT NOT NULL UNIQUE,
  inicio INTEGER NOT NULL,
  respuesta TEXT,
  fin INTEGER,
  PRIMARY KEY(org,tarea,numero),
  FOREIGN KEY(org,tarea) REFERENCES tareas
) STRICT;

CREATE TABLE IF NOT EXISTS recursos (
  org TEXT NOT NULL,
  huella TEXT NOT NULL,
  tarea TEXT NOT NULL,
  resultado TEXT NOT NULL CHECK(json_valid(resultado)),
  PRIMARY KEY(org,huella),
  FOREIGN KEY(org,tarea) REFERENCES tareas
) STRICT;

-- Cada asiento transfiere unidades enteras entre dos cuentas del mismo cliente.
CREATE TABLE IF NOT EXISTS movimientos (
  org TEXT NOT NULL,
  tarea TEXT NOT NULL,
  tipo TEXT NOT NULL CHECK(tipo IN ('reserva','consumo','liberacion')),
  unidades INTEGER NOT NULL CHECK(unidades>0),
  fecha INTEGER NOT NULL,
  PRIMARY KEY(org,tarea,tipo),
  FOREIGN KEY(org,tarea) REFERENCES tareas
) STRICT;

CREATE TABLE IF NOT EXISTS abonos (
 operacion TEXT PRIMARY KEY,
 org TEXT NOT NULL REFERENCES organizaciones,
 cantidad INTEGER NOT NULL CHECK(cantidad BETWEEN 1 AND 1000000),
 fecha INTEGER NOT NULL
) STRICT;
CREATE INDEX IF NOT EXISTS abonos_org ON abonos(org);

CREATE VIEW IF NOT EXISTS saldos AS
WITH totales AS (
  SELECT o.org, o.inicial+coalesce((SELECT sum(a.cantidad) FROM abonos a WHERE a.org=o.org),0) inicial,
    sum(CASE WHEN tipo='reserva' THEN unidades WHEN tipo='liberacion' THEN -unidades ELSE 0 END) comprometido,
    sum(CASE WHEN tipo='consumo' THEN unidades ELSE 0 END) consumido
  FROM organizaciones o LEFT JOIN movimientos USING(org) GROUP BY o.org
)
SELECT org,inicial,inicial-comprometido disponible,comprometido-consumido reservado,consumido FROM totales;

-- Extensión aditiva. Sin fila, el proyecto anterior sigue siendo privado.
CREATE TABLE IF NOT EXISTS produccion (
  org TEXT NOT NULL, proyecto TEXT NOT NULL,
  acceso INTEGER NOT NULL DEFAULT 0, pausa TEXT NOT NULL DEFAULT '',
  limite INTEGER CHECK(limite>=0), solicitado INTEGER NOT NULL DEFAULT 0,
  aprobado_por TEXT, aprobado_en INTEGER, vence INTEGER,
  PRIMARY KEY(org,proyecto), FOREIGN KEY(org,proyecto) REFERENCES proyectos
) STRICT;
CREATE TABLE IF NOT EXISTS solicitudes_agente (
  org TEXT NOT NULL, solicitud TEXT NOT NULL, proyecto TEXT NOT NULL,
  huella TEXT NOT NULL, resultado TEXT NOT NULL CHECK(json_valid(resultado)),
  PRIMARY KEY(org,solicitud), FOREIGN KEY(org,proyecto) REFERENCES proyectos
) STRICT;
-- Recursos del Editor (ADR 018). Cada fila autoriza a un proyecto a usar un archivo
-- inmutable, guardado por su huella. El mismo archivo puede pertenecer a varios proyectos.
CREATE TABLE IF NOT EXISTS recursos_proyecto (
  org TEXT NOT NULL, proyecto TEXT NOT NULL, recurso TEXT NOT NULL,
  tipo TEXT NOT NULL CHECK(tipo IN ('video','imagen','audio','subtitulos')),
  nombre TEXT NOT NULL, archivo TEXT NOT NULL, sha256 TEXT NOT NULL,
  datos TEXT NOT NULL CHECK(json_valid(datos) AND length(datos)<=400000),
  creado INTEGER NOT NULL,
  PRIMARY KEY(org,proyecto,recurso), FOREIGN KEY(org,proyecto) REFERENCES proyectos
) STRICT;
CREATE VIEW IF NOT EXISTS consumo_proyecto AS
  SELECT c.org,c.proyecto, SUM(t.costo) consumido,
    SUM(CASE WHEN t.estado IN ('pendiente','enviando','conciliando') THEN t.reserva ELSE 0 END) reservado
  FROM tareas t JOIN trabajos j USING(org,trabajo) JOIN cotizaciones c USING(org,cotizacion)
  GROUP BY c.org,c.proyecto;

-- Ensayos del Editor. Una fila por contenido y operación dentro de cada proyecto.
CREATE TABLE IF NOT EXISTS ensayos_editor(
 org TEXT NOT NULL, proyecto TEXT NOT NULL, trabajo TEXT NOT NULL, clave TEXT NOT NULL,
 revision INTEGER NOT NULL, inicio INTEGER NOT NULL, fin INTEGER NOT NULL, modo TEXT NOT NULL,
 estado TEXT NOT NULL, costo INTEGER NOT NULL CHECK(costo>=0), resultado TEXT, agente INTEGER NOT NULL,
 PRIMARY KEY(org,trabajo), UNIQUE(org,proyecto,clave), FOREIGN KEY(org,proyecto) REFERENCES proyectos
) STRICT;
CREATE TABLE IF NOT EXISTS limite_ia(
 id INTEGER PRIMARY KEY CHECK(id=1), cantidad INTEGER NOT NULL CHECK(cantidad>=0)
) STRICT;
CREATE TABLE IF NOT EXISTS solicitudes_ia(
 org TEXT NOT NULL, proyecto TEXT NOT NULL, trabajo TEXT NOT NULL, mes TEXT NOT NULL,
 tipo TEXT NOT NULL, costo INTEGER NOT NULL CHECK(costo>=0), estado TEXT NOT NULL,
 resultado TEXT, remoto TEXT, PRIMARY KEY(org,trabajo),
 FOREIGN KEY(org,proyecto) REFERENCES proyectos
) STRICT;
CREATE VIEW IF NOT EXISTS uso_editor AS
 SELECT org,proyecto,
 SUM(CASE WHEN estado IN ('espera','procesando','conciliar') THEN costo ELSE 0 END) reservado,
 SUM(CASE WHEN estado IN ('listo','aplicado','descartado') THEN costo ELSE 0 END) consumido
 FROM (SELECT org,proyecto,estado,costo FROM ensayos_editor UNION ALL
 SELECT org,proyecto,estado,costo FROM solicitudes_ia) GROUP BY org,proyecto;
CREATE VIEW IF NOT EXISTS consumo_total AS
 SELECT org,proyecto,SUM(consumido) consumido,SUM(reservado) reservado FROM
 (SELECT org,proyecto,consumido,reservado FROM consumo_proyecto UNION ALL
 SELECT org,proyecto,consumido,reservado FROM uso_editor) GROUP BY org,proyecto;

-- Interacción bidireccional con agentes externos (ADR 028).
CREATE TABLE IF NOT EXISTS decisiones_agente (
  org TEXT NOT NULL, proyecto TEXT NOT NULL, decision TEXT NOT NULL,
  paso TEXT NOT NULL, estado TEXT NOT NULL CHECK(estado IN ('pendiente','respondida','cancelada')),
  pregunta_json TEXT NOT NULL CHECK(json_valid(pregunta_json) AND length(pregunta_json)<=20000),
  respuesta_json TEXT CHECK(respuesta_json IS NULL OR (json_valid(respuesta_json) AND length(respuesta_json)<=65000)),
  creado INTEGER NOT NULL, respondido INTEGER,
  PRIMARY KEY(org,proyecto,decision), FOREIGN KEY(org,proyecto) REFERENCES proyectos
) STRICT;
CREATE INDEX IF NOT EXISTS decisiones_proyecto ON decisiones_agente(org,proyecto,creado DESC);

CREATE TABLE IF NOT EXISTS pedidos_usuario (
  org TEXT NOT NULL, proyecto TEXT NOT NULL, pedido TEXT NOT NULL,
  seccion TEXT NOT NULL CHECK(seccion IN ('agente','escenas','guion','personajes','audio','editor')),
  objetivo_json TEXT NOT NULL CHECK(json_valid(objetivo_json) AND length(objetivo_json)<=4000),
  mensaje TEXT NOT NULL, estado TEXT NOT NULL CHECK(estado IN ('pendiente','resuelto','descartado')),
  nota TEXT, creado INTEGER NOT NULL, resuelto INTEGER,
  PRIMARY KEY(org,proyecto,pedido), FOREIGN KEY(org,proyecto) REFERENCES proyectos
) STRICT;
CREATE INDEX IF NOT EXISTS pedidos_proyecto ON pedidos_usuario(org,proyecto,estado,creado DESC);

CREATE TABLE IF NOT EXISTS propietario_local (
 unico INTEGER PRIMARY KEY CHECK(unico=1),
 org TEXT NOT NULL REFERENCES organizaciones
) STRICT;
