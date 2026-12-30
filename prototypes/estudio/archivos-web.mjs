const rutas=new Set(['/index.html','/estudio.css','/app.js','/modelo.js','/arte.js','/iconos.js','/logo.svg'])
for(const ruta of ['/admin.html','/admin.js','/admin.css','/tarifas.js','/cuenta.html','/cuenta.js','/cuenta.css',
 '/asistencia.js','/director.js','/agente.js','/agente.css','/plantillas.js','/produccion.js'])rutas.add(ruta)
const paginas={'/':'/index.html','/admin':'/admin.html','/cuenta':'/cuenta.html','/acceso':'/acceso.html'}
for(const ruta of ['/marco.js','/marco.css','/acceso.html','/acceso.js','/acceso.css'])rutas.add(ruta)
for(const ruta of ['/panel-ia.js','/panel-datos.js'])rutas.add(ruta)
rutas.add('/invitados.js')
rutas.add('/conectar-mcp.js')
rutas.add('/portada.js')
rutas.add('/centro-agente.js')
rutas.add('/estilos-vista.js')
rutas.add('/secciones.js')
rutas.add('/secciones.css')
rutas.add('/conexion.js')
rutas.add('/montaje.js')
rutas.add('/editor-video.js')
rutas.add('/subida.js')
rutas.add('/analisis.js')
rutas.add('/editor-video.css')

export {rutas,paginas}
