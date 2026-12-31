import {exigir} from '../motor/base.mjs'

const cadena=(maxLength=90)=>({type:'string',minLength:1,maxLength})
const entero=(minimum=1,maximum=Number.MAX_SAFE_INTEGER)=>({type:'integer',minimum,maximum})
const opcion=(...valores)=>({type:'string',enum:valores})
const texto=cadena(2800),id=cadena(80),objeto={type:'object'},activo={type:'boolean'}
const lista={type:'array',items:id,maxItems:720}
const pagina={desde:entero(0),cantidad:entero(1,50)}
const plantilla=opcion('general','biblica')
const herramientas=[]
function registrar(name,description,campos={},requeridos=[],escritura=false){
 const proyecto=!['listar_proyectos','crear_proyecto'].includes(name)
 const properties={...(proyecto?{proyecto:id}:{}),...(escritura?{
  ...(proyecto?{revision:entero()}:{}),solicitud:{...id,description:'Identificador único. Repetir solo para reintentar la misma acción.'}
 }:{}),...campos}
 const required=[...(proyecto?['proyecto']:[]),...(escritura?(proyecto?['revision','solicitud']:['solicitud']):[]),...requeridos]
 herramientas.push({name,description,inputSchema:{type:'object',properties,required,additionalProperties:false},
  annotations:{readOnlyHint:!escritura,openWorldHint:false}})
}
const cambiar=(n,d,c,r)=>registrar(n,d,c,r,true)
registrar('listar_proyectos','Lista proyectos compartidos desde el estudio. Índices desde cero.',pagina)
registrar('abrir_proyecto','Lee el resumen, revisión, personajes, plantilla, plan y presupuesto del proyecto.')
registrar('listar_escenas','Lista clips en orden con el grupo narrativo, texto y dirección. Índices desde cero.',pagina)
registrar('listar_versiones','Consulta revisiones guardadas en orden descendente.',pagina)
registrar('comparar_versiones','Compara dos revisiones por identificador de clip.',{a:entero(),b:entero(),...pagina},['a','b'])
registrar('consultar_produccion','Consulta el plan creativo, el progreso y los créditos del proyecto.')
registrar('revisar_produccion','Valida continuidad, narración, referencias y tiempos. Devuelve hallazgos paginados.',pagina)
registrar('leer_entregable','Lee por fragmentos el guion, las instrucciones visuales o las hojas de referencia del proyecto.',{
 tipo:opcion('guion','prompts','hojas'),desde:entero(0)},['tipo'])
registrar('consultar_estado','Consulta pausa, avances, trabajos y presupuesto.')
registrar('consultar_entregas','Lista entregas locales por revisión con enlaces a MP4 y SRT.',pagina)
registrar('consultar_presupuesto','Consulta el máximo, saldo, consumo y reservas en créditos simulados.')
registrar('cotizar_proyecto','Calcula el costo del montaje local en créditos simulados. No autoriza el gasto.')
cambiar('crear_proyecto','Crea un proyecto compartido. Separa los clips con una línea en blanco o comienza con una idea.',{
 titulo:cadena(),guion:cadena(60000),idea:texto,plantilla},['titulo'])
cambiar('elegir_plantilla','Configura la ficha sin sustituir clips. Indica la duración objetivo en minutos.',{
 plantilla,minutos:entero(1,60),formato:opcion('16:9','9:16','1:1'),estilo:id,historia:texto},['plantilla'])
cambiar('guardar_plan','Guarda la guía visual. Opcionalmente crea el esqueleto de clips en un proyecto vacío.',{
 biblia:objeto,estructurar:activo})
const datosClip={narracion:{type:'string',maxLength:2800},descripcion:cadena(500),nombre:cadena(54),grupo:id,
 fondo:id,semilla:entero(0,99999),direccion:{type:'object',description:'Duración, tomas, diálogo y corte del clip según la dirección del estudio.'}}
cambiar('editar_clip','Modifica solo los campos indicados de un clip. Usa el id de clip devuelto por listar_escenas.',{clip:id,...datosClip},['clip'])
cambiar('agregar_clip','Agrega un clip al final del montaje.',datosClip,['descripcion'])
cambiar('duplicar_clip','Inserta una copia del clip justo después del original.',{clip:id},['clip'])
cambiar('quitar_clip','Quita un clip del montaje conservando la revisión anterior. Requiere petición explícita.',{clip:id},['clip'])
cambiar('actualizar_guion','Actualiza por id uno o varios textos. Conserva los clips omitidos.',{
 textos:{type:'array',items:{type:'object',properties:{clip:id,narracion:datosClip.narracion},required:['clip','narracion'],additionalProperties:false},maxItems:720}},['textos'])
cambiar('guardar_escena','Crea o modifica una escena narrativa con id e01, e02, etc. y agrupa clips existentes.',{
 escena:id,titulo:cadena(80),clips:lista,momento:cadena(200),lugar:id},['escena','titulo'])
cambiar('ordenar_clips','Reordena todos los clips por identificador sin eliminarlos.',{clips:lista},['clips'])
cambiar('crear_avatar','Crea un avatar ilustrado local y lo coloca en los clips indicados. La figura tiene diseño fijo y color de vestuario configurable. Nombre, descripción y voz quedan como referencia. Usa listar_escenas para elegir clips.',{
 nombre:cadena(42),descripcion:cadena(900),color:cadena(7),voz:cadena(300),clips:lista
},['nombre','descripcion','clips'])
cambiar('guardar_personaje','Crea o modifica un personaje con id estable en minúsculas.',{
 personaje:id,nombre:cadena(42),descripcion:cadena(900),color:cadena(7),vestuario:cadena(500),voz:cadena(300)},['personaje','nombre','descripcion'])
cambiar('asignar_personajes','Asigna los personajes del clip en orden. Una lista vacía los quita.',{clip:id,personajes:lista},['clip','personajes'])
cambiar('configurar_voz','Configura el ritmo de narración local y permite desactivarla en la plantilla general.',{ritmo:entero(-2,1),narrar:activo})
cambiar('configurar_musica','Activa o desactiva la música del montaje.',{activo},['activo'])
cambiar('configurar_subtitulos','Activa o desactiva los subtítulos incrustados.',{activo},['activo'])
cambiar('restaurar_version','Recupera una revisión como nueva versión y conserva el historial.',{origen:entero()},['origen'])
cambiar('solicitar_aprobacion','Solicita al usuario que autorice el presupuesto en el estudio. No concede créditos.')
cambiar('pausar_produccion','Pausa nuevos trabajos del agente y conserva las reservas.')
cambiar('reanudar_produccion','Reanuda una pausa iniciada por el agente. Una pausa manual requiere intervención del usuario.')
cambiar('cancelar_trabajo','Cancela el trabajo indicado de este proyecto.',{trabajo:id},['trabajo'])
// Editor de video (ADR 021). Tiempos en cuadros de 30 por segundo; el fin de un intervalo no se incluye.
const cuadro=entero(0,432000)
cambiar('analizar_tramo','Procesa hasta 60 segundos locales. Los efectos visuales son simulaciones a un crédito simulado por segundo redondeado hacia arriba. Requieren tope y presupuesto aprobado. Consulta resultados_tramo.',{
 modo:opcion('silencios','escenas','transcribir','separar','lluvia','noche','monocromo'),inicio:cuadro,fin:cuadro,tope:entero(0,60)},['modo','inicio','fin'])
registrar('resultados_tramo','Consulta avances y resultados por intervalo, en cuadros de 30 por segundo.',{trabajo:id})
cambiar('resolver_tramo','Aplica o descarta una variante o transcripción solicitada por agente. Aplicar crea otra revisión.',{trabajo:id,accion:opcion('aplicar','descartar')},['trabajo','accion'])
registrar('consultar_montaje','Lee el montaje del Editor: pistas, clips con posición, entrada y salida en cuadros de 30 por segundo, transiciones, vínculos, recursos autorizados y avisos.')
registrar('estado_montaje','Lista las vistas previas y exportaciones del montaje con su avance y enlaces locales.')
cambiar('preparar_montaje','Abre una exportación de escenas del mismo proyecto en el Editor con pistas de video, voz, música y subtítulos. Elige el trabajo con consultar_entregas. Requiere que todavía no haya un montaje.',{trabajo:id},['trabajo'])
cambiar('instruir_montaje','Interpreta una instrucción de montaje en español (por ejemplo «suaviza el corte del segundo 14») y la aplica si no hay dudas. Sin tiempos en la instrucción, usa inicio y fin. Devuelve una pregunta si falta un dato. Lo que requiere generar o analizar queda pendiente; para aplicar el resto, repite con parcial=true y otra solicitud.',{
 instruccion:cadena(500),inicio:cuadro,fin:cuadro,parcial:activo},['instruccion'])
cambiar('editar_montaje','Aplica una operación del Editor con los mismos campos que la interfaz: agregar, dividir, mover, recortar, eliminar, volumen, vincular, desvincular, subtitulo, transicion (con efecto disolucion o negro), quitarTransicion, vaciar o volumenTramo. Usa los id de consultar_montaje.',{
 operacion:{type:'object',description:'Por ejemplo {"tipo":"dividir","clip":"…","cuadro":420}.'}},['operacion'])
cambiar('restaurar_montaje','Recupera el montaje de la revisión «origen» como versión nueva. Con inicio, fin y pistas recupera solo ese tramo de esas pistas y conserva el resto.',{
 origen:entero(),inicio:cuadro,fin:cuadro,pistas:lista},['origen'])
cambiar('previsualizar_montaje','Prepara una vista previa local de hasta 60 s (1800 cuadros) del montaje. Consulta estado_montaje para el enlace.',{inicio:cuadro,fin:cuadro},['inicio','fin'])
cambiar('exportar_montaje','Exporta el montaje completo a MP4 y SRT con FFmpeg local, sin créditos. Consulta estado_montaje para el avance.')
for(const [accion,detalle] of Object.entries({generar_imagenes:'ilustraciones locales',generar_narracion:'pistas de voz locales',
 generar_clips:'clips locales con imágenes y voz',exportar_video:'el MP4 y los subtítulos'})){
 cambiar(accion,'Prepara '+detalle+' con créditos simulados. Requiere aprobación previa. Consulta el avance con consultar_estado.',
  accion==='exportar_video'?{modo:opcion('local','ensayo')}: {})
}
// Interacción bidireccional con el estudio web (ADR 028).
const opcionDecision={type:'object',properties:{id:id,titulo:cadena(120),detalle:cadena(240),sugerida:activo},required:['id','titulo'],additionalProperties:false}
cambiar('pedir_decision','Publica una pregunta o tarjeta interactiva en el estudio web para que el usuario responda a punta de clic o texto. Reemplaza cualquier decisión pendiente anterior del proyecto.',{
 paso:opcion('formato','estilo','duracion','publico','objetivo','voz','guion','personajes','plan','escenas','editor','otro'),
 titulo:cadena(160),mensaje:texto,
 tipo:opcion('opciones','estilos','texto','numero','confirmar'),
 opciones:{type:'array',items:opcionDecision,maxItems:12},
 vista:opcion('agente','escenas','guion','personajes','audio','editor'),
 minimo:entero(0,60000),maximo:entero(1,60000)},['paso','titulo','tipo'])
registrar('consultar_decision','Consulta la respuesta del usuario en la web a una decisión publicada por pedir_decision. Si omites decision, devuelve la más reciente.',{decision:id})
registrar('leer_pedidos_usuario','Lista los pedidos granulares enviados por el usuario desde Escenas, Guion, Personajes, Audio o Editor hacia el agente externo.',{
 estado:opcion('pendiente','resuelto','descartado','todos'),...pagina})
cambiar('resolver_pedido_usuario','Marca como resuelto un pedido del usuario tras aplicar el cambio solicitado.',{pedido:id,nota:cadena(500)},['pedido'])
cambiar('generar_recurso','Usa servicios externos con autorización. aceptarCreditos por tipo: texto 1, voz 5, transcripcion 5 (recurso MP3 o WAV), video 50, grafico 0 (título local de hasta 56 caracteres). Consulta el trabajo antes de continuar.',
 {tipo:opcion('texto','voz','transcripcion','video','grafico'),texto:cadena(2400),recurso:id,aceptarCreditos:entero(0,1000000)},['tipo','aceptarCreditos'])
herramientas.at(-1).annotations.openWorldHint=true
registrar('consultar_recurso','Consulta el estado y el resultado del trabajo. No repitas una generación pendiente de conciliación.',{trabajo:id},['trabajo'])
export {herramientas}
function validar(v,s){
 const ok=s.type==='integer'?Number.isSafeInteger(v)&&v>=s.minimum&&v<=s.maximum:
  s.type==='string'?typeof v==='string'&&(s.enum?s.enum.includes(v):v.length>=(s.minLength??0)&&v.length<=s.maxLength):
  s.type==='array'?Array.isArray(v)&&v.length<=s.maxItems:s.type==='object'?v!==null&&typeof v==='object'&&!Array.isArray(v):typeof v==='boolean'
 exigir(ok,'Valor de herramienta inválido.')
 if(s.items)for(const item of v)validar(item,s.items)
 if(s.properties){
  exigir(s.required.every(k=>Object.hasOwn(v,k))&&Object.keys(v).every(k=>Object.hasOwn(s.properties,k)),'Revisa los campos de la herramienta.')
  for(const k of Object.keys(v))validar(v[k],s.properties[k])
 }
}
export function comprobarHerramienta(nombre,datos){
 const t=herramientas.find(x=>x.name===nombre)
 exigir(t,'Herramienta desconocida.')
 validar(datos,t.inputSchema)
 return t.annotations.readOnlyHint
}
