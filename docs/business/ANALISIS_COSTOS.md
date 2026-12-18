# Costo por proyecto · escenario del 18/12/2026
Proyección reproducible en USD. No se compró inferencia. El [ensayo audiovisual](../ENSAYO_AUDIOVISUAL.md) no utilizó API de pago y no permite estimar el costo real de un video con IA. Ejecutar `node tests/costos.mjs --detalle` para el desglose, con pruebas de monotonía, diferencia por clip y cobertura de la comisión.

## Entradas
|Rubro|Supuesto por proyecto de m minutos|Tarifa o hipótesis|
|---|---|---|
|Guion|2 000 + 1 000m tokens de entrada, 500m salida|[DeepSeek Flash](https://api-docs.deepseek.com/quick_start/pricing) punta sin caché, 0,30 y 1,20 por millón|
|Ilustraciones|2 referencias + 6m planos hasta 1 MP|[FLUX.2 klein 4B](https://help.bfl.ai/articles/7986977817-what-are-the-costs-associated-with-using-your-models), base 0,014 por imagen|
|Voz|850 caracteres por minuto|[Chirp 3 HD](https://cloud.google.com/text-to-speech/pricing), 30 por millón sin franquicia|
|Clips|Económica 0, equilibrada 1 y premium 6 clips de 6 s por minuto|[Veo 3.1 Fast vía fal](https://fal.ai/models/fal-ai/veo3.1/fast), 0,10 por segundo sin audio a 720p, referencia de texto a video|
|Repeticiones|10 % de IA para revisiones y 5 % para fallos facturables|Reserva estadística hipotética, no tarifa de proveedor ni límite de trabajo|
|Música y efectos|0 de licencia marginal si son propios o se omiten|Recalcular si se contrata catálogo o generación|
|Almacenamiento y salida|0,08 GB-mes y 0,04 GB descargados por minuto|Supuestos 0,025/GB-mes y 0,10/GB|
|Proceso y render|Preparación y montaje|Supuestos 0,01 y 0,02 por minuto|
|Infraestructura compartida|Asignación de base de datos, cola y monitoreo|Supuesto 0,10 por proyecto|

Todos los modos conservan las imágenes base y narración. En el económico se usan encuadres y transiciones. En el equilibrado se anima 10 % del tiempo y en premium 60 %. La edición con referencias puede tener otro precio. La duración larga se extrapola linealmente y no representa capacidad demostrada.

## Resultados
C = costo operativo modelado antes de pago, redondeado al centavo. U = ingreso bruto hipotético mínimo para recuperar C más una comisión por proyecto, redondeado hacia arriba. E, B y P significan económica, equilibrada y premium.

|Min|C E|C B|C P|U E|U B|U P|
|---:|---:|---:|---:|---:|---:|---:|
|3|0.62|2.69|13.04|1.63|3.70|14.05|
|5|0.95|4.40|21.65|1.95|5.40|22.76|
|10|1.76|8.66|43.16|2.77|9.67|45.17|
|20|3.39|17.19|86.19|4.40|18.20|89.99|
|30|5.02|25.72|129.22|6.03|27.00|134.81|
|50|8.28|42.78|215.28|9.29|44.77|224.44|
|60|9.91|51.31|258.31|10.92|53.66|269.26|

Se simula una comisión internacional de max(3,99 % × ingreso + USD 0,20, USD 1). [CulqiOnline](https://ayuda.culqi.com/portal/es/kb/articles/cual-es-la-comision-de-culqionline) indica un mínimo de S/ 3,50 para montos inferiores a S/ 87,72. Se usa como sensibilidad un tipo de cambio supuesto S/ 3,50 por USD y un piso simplificado. No reproduce la liquidación exacta, IGV, otras comisiones ni conversión real. Para suscripciones distribuir una comisión por cobro entre trabajos.

Ejemplo de cinco minutos económicos: USD 0,0051 de texto, 0,448 de imágenes y 0,1275 de voz. Al multiplicar 0,5806 por 1,15 y sumar 0,28 se obtiene 0,94769. Cada clip adicional agrega USD 0,69 con la provisión asumida. Subir el costo del segundo de 0,10 a 0,15 añade USD 10,35 a cinco minutos premium.

**U no es precio recomendado ni rentabilidad.** Restan adquisición, soporte, licencias, impuestos, devoluciones, diferencias de cambio y otros fijos. Contribución = venta neta menos costo variable y pago. Resultado del período = contribución acumulada menos gastos fijos, evitando contar dos veces la asignación de infraestructura.

## Pasar de estimaciones a datos
Capturar tarifa versionada, canal, región, unidades cotizadas y facturadas, intentos, rechazos, uso de caché, bytes-día, CPU/GPU, segundos útiles y total pagado por operación. Conciliar con factura. Publicar mediana y percentil 95 por minuto **aceptado**, incluyendo descartes. Si cambia un precio o se supera el techo, suspender y recotizar. Elegir el modelo admisible más económico que cumpla el mínimo de calidad, con consentimiento al cambiar proveedor.
