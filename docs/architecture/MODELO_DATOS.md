# Contratos de dominio propuestos · 18/12/2026
Claves opacas. Todas las referencias de negocio incluyen organización en clave externa. Las versiones son inmutables. Proyecto apunta a la revisión publicada y a la de edición. Archivo almacena metadatos y clave privada, nunca una URL permanente.

|Entidad|Campos esenciales y relaciones|
|---|---|
|Organización, usuario, membresía|id, proveedor de identidad, sujeto, rol, estado|
|Proyecto, revisión|idioma es-419, título, autor, padre, fecha, huella, versión de esquema, relación de aspecto, fps, frecuencia, presupuesto y moneda|
|Historia, capítulo|premisa, guion aprobado, índice, resumen previo, hechos canónicos y cambios de estado|
|Personaje, escenario, referencia|ficha versionada, período de vigencia, rol del archivo, licencia y prueba de consentimiento|
|Escena|capítulo, orden, lugar, tiempo narrativo, objetivo, elenco con versión, duración deseada y real, estado de aprobación|
|Plano|escena, posición, acción, cámara, referencias, miniatura, imagen, clip opcional, peso y recorte|
|Locución|narración o diálogo, hablante, turno, texto, versión de voz, diccionario y archivo de audio|
|Archivo|tipo, SHA-256, tamaño, duración en muestras, resolución, origen, propietario, retención y derechos|
|Pista, intervalo|tipo voz, ambiente, música, efecto, imagen o clip, recurso, inicio, fin exclusivo, desplazamiento y ganancia|
|Transición, subtítulo|plano de salida y entrada, tipo y solapamiento. Para texto, pista, idioma, inicio, fin, contenido y locución|
|Operación, dependencia, intento|clave idempotente, versión de insumos, proveedor, modelo, parámetros, estado, vencimiento, id externo, costo, error y archivo|
|Cotización, asiento|tarifa con vigencia, unidades, importe en micro-USD, créditos enteros, cuenta, contrapartida, operación y motivo|

Ejemplo mínimo de contrato de escena, sin datos reales ni persistencia implementada.

```json
{
  "schema": 1, "tenant": "org1", "project": "p1", "revision": 4,
  "chapter": "c1", "scene": "e1", "order": 1, "location": "dunas@2",
  "cast": ["elena@3"], "targetMs": 7000, "sampleRate": 48000,
  "shots": [{"id": "t1", "image": "img1", "camera": "acercamiento", "weight": 1}],
  "speech": [{"id":"l1","role":"narrador","voice":"voz1@1","text":"A lo lejos brillaba una luz.","audio":"a1"}],
  "tracks": [{"asset":"a1","start":0,"end":336000}],
  "cues": [{"speech":"l1","start":0,"end":336000,"text":"A lo lejos brillaba una luz."}],
  "transition": {"kind":"corte","overlap":0}
}
```

Invariantes que deben probarse al implementar: intervalos positivos, órdenes únicos por revisión, transición menor que ambas escenas, dependencias acíclicas, una liquidación por operación y tarifa, y ningún archivo de otra organización. Un recurso sin referencias solo se elimina tras su retención y sin bloqueo legal.
