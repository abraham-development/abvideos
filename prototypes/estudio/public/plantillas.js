// Plantillas del agente director. Basadas en research/plantillas (ADR 014).
// Los textos para el usuario están en es-419. Los textos de estilo que se copian en
// los prompts de generación van en inglés, como recomiendan ambas referencias.

const opcion=(id,nombre,detalle='')=>({id,nombre,detalle})

export const estilos={
 libre:{nombre:'Estilo libre',texto:'',deriva:'Keep the custom visual style consistent across all shots.'},
 fotorrealista:{nombre:'Cine fotorrealista 35 mm',
  texto:'Cinematic photorealistic live-action film still, shot on a cinema camera with real 35mm lenses, soft natural film grain, gentle contrast, realistic skin texture with visible pores, motivated natural lighting, restrained filmic color grading, no digital or plastic look.',
  deriva:'At no point does the image become a cartoon, anime, illustration, painting, or 3D render.'},
 animacion3d:{nombre:'Animación 3D estilizada',
  texto:'Stylized 3D animated feature film look, soft global illumination, rounded appealing character proportions, rich but harmonious colors, subtle subsurface scattering on skin, clean detailed textures.',
  deriva:'At no point does the image become photorealistic live-action, 2D anime, or a flat illustration.'},
 anime:{nombre:'Anime 2D dibujado a mano',
  texto:'Hand-drawn 2D anime film look, clean confident line art, cel-shaded coloring with soft gradients, painted backgrounds with watercolor texture, expressive eyes, cinematic lighting.',
  deriva:'At no point does the image become photorealistic, live-action, or 3D-rendered.'},
 acuarela:{nombre:'Acuarela pintada a mano',
  texto:'Hand-painted watercolor illustration look, visible cold-press paper texture, soft bleeding edges, translucent layered washes, muted warm palette, gentle natural light.',
  deriva:'At no point does the image become photorealistic, 3D-rendered, or digitally smooth.'},
 novela:{nombre:'Novela gráfica',
  texto:'Graphic novel look, bold ink outlines, flat shadow shapes, limited dramatic palette, strong chiaroscuro lighting, subtle halftone texture.',
  deriva:'At no point does the image become photorealistic, 3D-rendered, or softly painted.'},
 plastilina:{nombre:'Stop-motion de plastilina',
  texto:'Handcrafted stop-motion claymation look, sculpted plasticine characters with visible fingerprints, miniature practical sets, soft studio lighting, slight frame-to-frame imperfection.',
  deriva:'At no point does the image become photorealistic, 2D-animated, or digitally smooth.'},
 biblico:{nombre:'Realismo cinematográfico de época',
  texto:'Cinematic storytelling style, shot on a cinema camera with real lenses on location, natural film grain, realistic skin texture with visible pores, natural imperfections, practical period lighting from sun, oil lamps, torches, and firelight, restrained filmic color grading with true skin tones, natural motion blur as in 24 fps footage, no digital or plastic look.',
  deriva:'Avoid plastic or waxy skin, airbrushed look, CGI, 3D render, video-game look, illustration, painterly look, over-sharpening, HDR look, glowing edges, perfect symmetry, stock-photo look, and modern objects.'}
}

// Etapas dramáticas con su peso relativo y la intensidad que guía el número de tomas.
const etapas=[
 ['gancho','Gancho',6,1],['planteamiento','Planteamiento',14,1],['desarrollo','Desarrollo',20,2],
 ['tension','Tensión creciente',22,3],['giro','Giro',10,3],['climax','Clímax',14,3],
 ['consecuencias','Consecuencias',8,2],['cierre','Cierre',6,1]
].map(([id,nombre,peso,intensidad])=>({id,nombre,peso,intensidad}))

// Duraciones que se ofrecen al empezar con el agente. La entrevista permite ajustarlas.
export const duraciones=[5,10,20,30,40,50]

export const plantillas={
 general:{
  nombre:'Cinematográfica general',
  descripcion:'Ficción, aventura, suspenso, infantil o documental dramatizado de 1 a 60 minutos.',
  saludo:'Hola. Soy tu director de producción. Te haré pocas preguntas y propondré lo que falte. Puedes aceptar las opciones sugeridas.',
  rondas:[
   [
    {id:'fuente',texto:'¿De dónde parte tu historia?',tipo:'opcion',defecto:'idea',opciones:[
     opcion('idea','Tengo una idea','Cuéntala con el detalle que quieras'),
     opcion('guion','Tengo un guion','Pégalo completo o un resumen'),
     opcion('sugerir','Sugiéreme temas','Te propongo cinco conceptos')]},
    {id:'historia',texto:'Cuéntame tu idea o pega tu guion',tipo:'texto',max:2800,si:{fuente:['idea','guion']}},
    {id:'genero',texto:'Género',tipo:'opcion',defecto:'drama',otro:true,opciones:[
     opcion('drama','Drama'),opcion('aventura','Aventura'),opcion('suspenso','Suspenso'),opcion('terror','Terror'),
     opcion('fantasia','Fantasía'),opcion('ciencia','Ciencia ficción'),opcion('infantil','Infantil'),opcion('documental','Documental dramatizado')]},
    {id:'publico',texto:'Público',tipo:'opcion',defecto:'todo',opciones:[
     opcion('todo','Todo público'),opcion('13','Mayores de 13'),opcion('16','Mayores de 16'),opcion('adultos','Adultos')]},
    {id:'duracion',texto:'Duración total en minutos',tipo:'numero',min:1,max:60,defecto:10}
   ],[
    {id:'estilo',texto:'Estilo visual',tipo:'opcion',defecto:'fotorrealista',
     opciones:['fotorrealista','animacion3d','anime','acuarela','novela','plastilina'].map(id=>opcion(id,estilos[id].nombre))},
    {id:'formato',texto:'Formato',tipo:'opcion',defecto:'16:9',opciones:[
     opcion('16:9','16:9 horizontal'),opcion('2.39:1','2.39:1 panorámico'),opcion('9:16','9:16 vertical'),opcion('1:1','1:1 cuadrado')]},
    {id:'voz',texto:'Voz',tipo:'opcion',defecto:'narrador',opciones:[
     opcion('narrador','Narrador en tercera persona'),opcion('primera','Narración en primera persona'),
     opcion('dialogos','Diálogos de los personajes'),opcion('mixto','Narración y diálogos'),opcion('ninguna','Sin voz')]},
    {id:'idioma',texto:'Idioma de la voz',tipo:'opcion',defecto:'es-419',otro:true,opciones:[
     opcion('es-419','Español latinoamericano'),opcion('es-ES','Español de España'),opcion('en','Inglés'),opcion('pt-BR','Portugués')]},
    {id:'clip',texto:'Duración máxima de clip de tu modelo de video, en segundos',tipo:'numero',min:5,max:60,defecto:10,
     ayuda:'Confírmala en la documentación del modelo. El agente no la supone.'},
    {id:'musica',texto:'Música',tipo:'opcion',defecto:'orquestal',otro:true,opciones:[
     opcion('orquestal','Orquestal cinematográfica'),opcion('ambiental','Ambiental mínima'),opcion('ninguna','Sin música')]},
    {id:'evitar',texto:'¿Algo que deba evitarse o una escena imprescindible? (opcional)',tipo:'texto',max:500,opcional:true}
   ]
  ],
  conceptos:[
   {id:'faro',nombre:'El faro de arena',detalle:'Fantasía · Una niña que vive en un faro en medio del desierto descubre quién lo enciende cada noche. Pocos personajes y luz nocturna: ideal para continuidad.'},
   {id:'funcion',nombre:'La última función',detalle:'Drama · El proyectorista de un cine de pueblo prepara la última proyección antes del cierre. Un solo lugar con variaciones de luz.'},
   {id:'senal',nombre:'Señales del páramo',detalle:'Ciencia ficción · Una radioaficionada andina capta una señal que repite su propia voz. Paisajes amplios y tensión creciente.'},
   {id:'mapa',nombre:'El mapa bordado',detalle:'Aventura familiar · Dos hermanos siguen un mapa bordado por su abuela hasta un pueblo que no figura en ningún registro.'},
   {id:'marea',nombre:'Marea baja',detalle:'Suspenso · Un pescador encuentra en su red un objeto que no debería existir. Clima y objeto clave dan continuidad.'}
  ],
  reglas:{clipsPorMinuto:null,duraciones:null,palabrasPorSegundo:2,palabrasMin:0,dialogoMax:null,musicaEnPrompt:false,
   referencias:['personajes','lugares','objetos'],objetivoClipsPorEscena:12},
  etapas
 },
 biblica:{
  nombre:'Historias bíblicas narradas',
  descripcion:'Relatos canónicos y apócrifos fieles a la fuente, con narrador solemne y sin música de fondo.',
  saludo:'Comencemos por la historia, la duración y el formato.',
  rondas:[
   [
    {id:'historia',texto:'Historia',tipo:'opcion',defecto:'isaac',otro:true,max:2800,opciones:[
     opcion('isaac','Abraham y el sacrificio de Isaac','[CANÓNICA — Génesis 22:1–19]'),
     opcion('jonas','Jonás y la gran tormenta','[CANÓNICA — Jonás 1–4]'),
     opcion('judit','Judit y Holofernes','[DEUTEROCANÓNICA — Judit 8–13]'),
     opcion('vigilantes','La caída de los Vigilantes','[APÓCRIFA — 1 Enoc 6–11]')]},
    {id:'duracion',texto:'Duración',tipo:'opcion',defecto:'5',opciones:['1','3','5','10','20','30','40','50'].map(n=>opcion(n,n+(n==='1'?' minuto':' minutos')))},
    {id:'formato',texto:'Formato',tipo:'opcion',defecto:'16:9',opciones:[
     opcion('9:16','9:16 vertical'),opcion('16:9','16:9 cinematográfico'),opcion('1:1','1:1 cuadrado')]}
   ],[
    {id:'publico',texto:'Público',tipo:'opcion',defecto:'general',opciones:[
     opcion('general','Público general'),opcion('fe','Público cristiano'),opcion('estudio','Estudio bíblico'),
     opcion('jovenes','Jóvenes adultos'),opcion('familias','Familias'),opcion('todos','Todo público')]},
    {id:'idioma',texto:'Idioma del narrador',tipo:'opcion',defecto:'es-419',otro:true,opciones:[
     opcion('es-419','Español'),opcion('en','Inglés'),opcion('pt-BR','Portugués'),opcion('ar','Árabe'),opcion('hi','Hindi')]},
    {id:'tono',texto:'Tono',tipo:'opcion',defecto:'estremecedor',opciones:[
     opcion('estremecedor','Estremecedor y sobrecogedor'),opcion('epico','Solemne y épico'),opcion('ominoso','Oscuro y ominoso'),
     opcion('humano','Emotivo y humano'),opcion('profetico','Profético y apocalíptico'),opcion('suspenso','Tenso y de suspenso')]}
   ]
  ],
  reglas:{clipsPorMinuto:6,duraciones:[4,6,8,10],palabrasPorSegundo:2.5,palabrasMin:16,palabrasMax:22,dialogoMax:12,
   dialogosPor10Min:6,musicaEnPrompt:false,referencias:['personajes'],objetivoClipsPorEscena:10,estilo:'biblico'},
  etapas
 }
}

export const encuadres={
 tamanos:{xws:['Plano general extremo','Extreme wide shot'],ws:['Plano general','Wide shot'],ms:['Plano medio','Medium shot'],
  mcu:['Plano medio corto','Medium close-up'],cu:['Primer plano','Close-up'],ecu:['Primerísimo primer plano','Extreme close-up'],ins:['Plano detalle','Insert detail shot']},
 angulos:{ojos:['A la altura de los ojos','eye-level'],contrapicado:['Contrapicado','low-angle'],picado:['Picado','high-angle'],
  hombro:['Sobre el hombro','over-the-shoulder'],subjetivo:['Subjetivo','point-of-view'],cenital:['Cenital','bird\'s-eye']},
 movimientos:{fijo:['Fijo','static camera'],acercamiento:['Acercamiento lento','slow push-in'],paneo:['Paneo suave','gentle pan'],
  travelling:['Travelling','smooth tracking move'],grua:['Grúa','crane move'],mano:['Cámara en mano','subtle handheld']}
}
export const cortes={escena:'Nueva escena',angulo:'Nuevo ángulo',accion:'Corte en la acción',reaccion:'Corte a reacción',salto:'Salto de tiempo'}

export const rangosDuracion=[[0,5,3],[5,10,8],[10,20,15],[20,30,25],[30,40,35],[40,50,45]]
export const formatosGuia=['16:9','9:16','2.39:1','1:1']
export const vocesGuia={narrador:'Tercera persona',primera:'Primera persona',dialogos:'Diálogos',mixto:'Mixta',ninguna:'Sin voz'}
const estilo=(nombre,descripcion,estiloVisual,paleta,tono,camara,vozDefecto,perfil,musicaDefecto,referenciasPrioritarias,ideas)=>({
 nombre,descripcion,estiloVisual,paleta,tono,camara,vozDefecto,perfil,musicaDefecto,referenciasPrioritarias,
 plantillaBase:estiloVisual==='biblico'?'biblica':'general',conceptosSugeridos:ideas.split('|')
})
export const estilosPorFormato={
 '9:16':['redes','producto','libre'],
 '16:9':['cinematografico','biblico','epico','animacion2d','animacion3d','documental','libre'],
 '2.39:1':['cinematografico','epico','biblico','libre'],
 '1:1':['producto','redes','animacion2d','libre']
}
export const presetsEstilo={
 libre:estilo('Estilo libre','Describe tu propia propuesta visual','libre','','','','narrador','Natural y cercana','A elección','Referencias del usuario','Un día en mi ciudad|Una transformación inesperada|El origen de una idea'),
 epico:estilo('Épico / Histórico','Imperios, leyendas y grandes hazañas','fotorrealista','Bronce, ocre y sombras profundas','Solemne y majestuoso','Grandes planos abiertos y recorridos lentos','narrador','Grave y pausada','Orquestal épica','Armaduras, fortalezas y símbolos','El último mensajero del Tahuantinsuyo|La ciudad que resistió cien inviernos|Una navegante en el fin del mundo|El juramento de los guardianes de piedra|El sitio de una fortaleza en los Andes'),
 cinematografico:estilo('Cinematográfico realista','Drama, aventura y ciencia ficción','fotorrealista','Azul frío, ámbar y tonos naturales','Dramático e íntimo','Primeros planos expresivos y cambios de ángulo','mixto','Cercana y expresiva','Ambiental cinematográfica','Vestuario, localizaciones y objetos clave','El misterio del faro de arena|La última señal de una estación orbital|Un pianista vuelve a su barrio de Lima|El tren que solo llega durante la lluvia|Dos hermanas y una cámara olvidada'),
 animacion2d:estilo('Animación 2D','Cuentos ilustrados, anime y cómic','anime','Coral, turquesa y amarillo vivo','Ágil y aventurero','Encuadres limpios y cortes fluidos','narrador','Cálida y expresiva','Melódica y dinámica','Siluetas, trazo y fondos pintados','El zorro que dibujó la luna|Una niña colecciona sonidos perdidos|El pueblo de las cometas|La escuela de nubes viajeras|La montaña que aprendió a cantar'),
 animacion3d:estilo('Animación 3D','Mundos de fantasía y personajes expresivos','animacion3d','Tonos luminosos y acentos vivos','Divertido y emotivo','Movimientos suaves y acercamientos expresivos','narrador','Enérgica y alegre','Orquestal ligera','Rostro, silueta y materiales','Un robot aprende a cuidar una planta|El viaje de una gota de agua|Una luciérnaga busca su luz|El taller de juguetes imposibles|Una alpaca vuela sobre los Andes'),
 biblico:estilo('Videos bíblicos','Relatos de fe y pasajes narrados','biblico','Oro, piedra y luz de lámparas','Reverente y reflexivo','Planos amplios y ritmo contemplativo','narrador','Profunda y serena','Orquestal solemne','Personajes por etapa, lugares y símbolos','La estrella de Belén · Mateo 2:1–12|David y Goliat · 1 Samuel 17|El éxodo · Éxodo 14|Jonás y la tormenta · Jonás 1|El buen samaritano · Lucas 10:25–37'),
 redes:estilo('Shorts y Reels','Consejos, tendencias y demostraciones rápidas','fotorrealista','Colores vivos y contraste alto','Directo y cercano','Primer plano centrado y cortes ágiles','primera','Conversacional y dinámica','Percusión ligera','Protagonista, objetos y acciones','Tres trucos para grabar mejor con el celular|Un día en mi taller en un minuto|Cómo preparar un desayuno rápido|Un error común al cuidar plantas|Antes y después de ordenar un espacio'),
 producto:estilo('Marketing y ventas','Productos, beneficios y llamadas a la acción','fotorrealista','Colores de marca sobre fondos limpios','Claro y convincente','Detalles del producto y demostración en uso','narrador','Segura y cercana','Rítmica y moderna','Producto, empaque y manos','Demuestra cómo se usa tu producto|Del problema a la solución en tres planos|Qué incluye tu pedido|Cómo se elabora un producto artesanal|Invita a conocer tu tienda'),
 documental:estilo('Documental / Explicativo','Naturaleza, ciencia e historias reales','fotorrealista','Neutros naturales y verdes suaves','Claro e informativo','Paneos estables y planos descriptivos','narrador','Clara y neutral','Ambiental mínima','Entornos, mapas y conceptos visuales','Cómo se forma la corriente de Humboldt|El ciclo del agua en los Andes|Qué ocurre al dormir|De la semilla al café peruano|El origen de los volcanes')
}
