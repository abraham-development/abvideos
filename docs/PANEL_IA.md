# Administración de IA · guía de prueba

Versión local del 18/12/2026. Con el estudio iniciado desde la raíz mediante `npm.cmd start`, abre [Administración de IA](http://127.0.0.1:4173/admin) o elige **Admin. IA** en el editor. Si ya tenías el estudio abierto, recarga la pestaña después de guardar.

## Recorrido sugerido

En **Proveedores → Verificar conexión** puedes hacer una [consulta real sin generación](decisions/007-fal-consulta.md). Los interruptores de las tarjetas siguen siendo ficticios y no alteran la clave. La consulta no modifica las tarifas del simulador.

1. En **Comparar** selecciona **Video** y escribe 30 segundos. Veo 3.1 Fast a 720p sin audio da US$ 2,40 para OpenRouter y US$ 3,00 para fal.ai con los valores iniciales. El cálculo excluye recargas y otros costos. Es una proyección de precio, sin generación ni medición de calidad.
2. Elige **Probar costo**. Primero se muestran el costo y los créditos equivalentes. Solo **Registrar prueba** añade la operación al historial y al gasto de prueba del día y del mes. El saldo de créditos de los proyectos se conserva. Cada confirmación por separado cuenta, incluso si eliges el mismo modelo y cantidad otra vez.
3. En **Proveedores** puedes agregar un proveedor ficticio o pausar uno existente. La credencial de prueba es un interruptor. No se solicitan ni verifican secretos. Nunca introduzcas claves en los nombres. Pausar un proveedor deshabilita el uso de todos sus modelos para consumos nuevos.
4. En **Modelos** filtra por tipo o proveedor. Con el lápiz puedes editar la tarifa, los créditos y la disponibilidad. Para cambiar de proveedor marca **Usar como principal de este tipo** en otro modelo y guarda. Hay una selección por tipo. Si se pausa el principal, se requiere elegir otro o reactivarlo. No se realiza una sustitución automática.
5. En **Límites y margen** cambia el valor por crédito, la meta y los topes. Los valores iniciales son ficticios. Cada crédito equivale a US$ 0,01, la meta es 50 %, el tope diario es US$ 5 y el mensual US$ 50. Los límites usan la hora de Lima. Cero bloquea nuevas operaciones con costo. Los cambios invalidan cotizaciones abiertas. Los pedidos confirmados conservan sus valores.
6. En **Consumo** revisa las últimas 100 operaciones de prueba, incluidas las reservas pendientes del editor. Los acumulados cubren todo el período. Las exportaciones anteriores a la instalación del panel mantienen su historial de créditos sin inventar costos en dólares.

## Cómo interpretar los números

El catálogo incluye cuatro proveedores y 14 modelos. **ElevenLabs** ofrece Eleven Multilingual v2 a US$ 0,08 y Eleven Flash v2.5 a US$ 0,04 por 1000 caracteres. **APIMART** ofrece FLUX.3 Image Klein a US$ 0,008 por imagen y MiniMax H3 Max a US$ 0,0377 por segundo (768P, nivel Gold). Son tarifas públicas del 18/12/2026, según el [ADR 012](decisions/012-elevenlabs-apimart.md), y ninguna se verificó con una solicitud facturada. Al abrir el panel, los proveedores del catálogo que falten se agregan una sola vez. Si ya existe uno con el mismo nombre, no se duplica. No cambian los modelos principales, que siguen siendo los de fal.ai. El plan de IA del editor solo usa modelos de fal.ai.

Los precios de partida de imágenes, voz y video provienen de la [comparación documentada](decisions/005-agregadores.md). Las tarifas son editables y no se actualizan desde internet. El bloque de guion usa un ejemplo ficticio de 1000 tokens de entrada y 500 de salida. El importe por imagen supone 1 MP sin edición. La voz usa el precio por 1000 caracteres prorrateado. Los créditos de voz se calculan por solicitud, con una base de 1 más los créditos indicados por cada bloque iniciado de 80 caracteres. El comparador trata la cantidad como una solicitud. El editor procesa la voz de cada escena por separado.

El margen mostrado es la diferencia entre ingreso simulado y tarifa del modelo, dividida entre el ingreso simulado. La sugerencia redondea al entero superior los créditos necesarios para la meta. No descuenta comisiones del intermediario, impuestos, reintentos, equipos ni almacenamiento. La referencia comercial completa se trata en el [análisis de costos](business/ANALISIS_COSTOS.md). El margen es informativo. Los límites sí se aplican al confirmar.

El **plan de IA** del editor cotiza cada escena para FLUX.2 Klein 4B y MiniMax H3 Max. Por defecto usa las tarifas simuladas del panel (donde MiniMax H3 Max aparece pendiente hasta agregarlo en **Modelos**). Con **Precios de fal.ai** consulta la estimación real de la cuenta sin alterar el panel ni mezclar precios simulados con reales. Ver [ADR 010](decisions/010-cotizacion-escenas.md) y [ADR 011](decisions/011-estimacion-fal-escenas.md).

Solo las operaciones nuevas de imagen y voz se presupuestan en el estudio. El motor conserva su reserva de seguridad de un crédito extra por recurso nuevo y libera el sobrante al liquidar. Cambiar la tarifa conserva la posibilidad de reutilización. Cambiar el modelo cambia la identidad del recurso simulado. El MP4 sigue usando ilustración programada, voz de Windows y FFmpeg. Guion y video generativo se ensayan exclusivamente en el comparador.

## Acceso y pruebas

El servicio funciona en una sola computadora de confianza. El perfil local tiene permisos de administrador. Cualquier persona que pueda usar el servicio en ese equipo tiene el mismo acceso. No hay autenticación web ni aislamiento entre personas que usan ese perfil. No exponer el puerto a internet. Los datos quedan en la base del estudio dentro de `.tools/motor/estudio`. Ver [decisión y pruebas](decisions/006-panel-simulado.md).
