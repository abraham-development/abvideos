# Ensayo del núcleo de generación · 18/12/2026

El [motor local](../prototypes/motor/motor.mjs) conserva proyectos y revisiones completas de sus escenas, permisos, cotizaciones, trabajos y movimientos. El [simulador](../prototypes/motor/proveedor.mjs) devuelve un color y dimensiones por imagen, y una duración hipotética por frase de narración. Los cargos son créditos ficticios. No hay conexión a proveedores de IA, precios comerciales ni pagos. El [montaje MP4](ENSAYO_AUDIOVISUAL.md) continúa como prueba separada.

## Repetir y examinar
Desde la raíz con Node 26.13.1 se ejecutan estas dos órdenes sin red.

```powershell
node --test tests/motor.mjs
node prototypes/motor/demo.mjs
```

También se pueden ejecutar con npm mediante `npm.cmd run test:motor` y `npm.cmd run motor`. La [demostración](../prototypes/motor/demo.mjs) crea una carpeta nueva bajo `.tools/motor/demo-<id>` e imprime la ruta del informe JSON. Contiene la identificación del proyecto, el estado al interrumpir y conciliar, tareas, costos y movimientos. En la misma carpeta quedan motor.sqlite y proveedor.sqlite. Los ensayos aislados usan carpetas test-<id>. Estas salidas permanecen fuera de Git.

Para volver a consultar un proyecto desde un módulo local de confianza, usar `new Motor(informe.laboratorio)` y `motor.sesion(informe.saldo.org, 'editora')`. Leer `sesion.abrir(informe.proyecto, 1)` o `sesion.abrir(informe.proyecto)` para la última revisión. Cerrar el motor al terminar. Quien controla el proceso proporciona la identidad. El usuario final nunca debe poder elegir libremente esos identificadores.

## Resultado reproducido con El faro de arena

|Momento|Cargos en el simulador|Disponible|Reservado|Consumido|
|---|---:|---:|---:|---:|
|Interrupción con el primer recibo ya guardado|1|44|56|0|
|Después de conciliar el recibo|1|45|50|5|
|Primera revisión completa|12|56|0|44|
|Tras corregir la voz de la escena camino|13|54|0|46|

Cada fila conserva 100 créditos entre las tres cuentas. Se verificó la persistencia con una terminación abrupta del proceso hijo, código 86, antes de liquidar. El reloj de la prueba avanza 30 segundos para recuperar el turno vencido sin esperar en tiempo real. La conciliación toma precedencia sobre los nuevos envíos. La segunda revisión conserva 11 de los 12 recursos. El corte y la reanudación no añadieron cargos.

## Reglas del ejercicio
1. El administrador crea autores y lectores. Cada acceso comprueba el rol vigente y la organización. El guardado requiere la revisión esperada. Restaurar una versión crea otra sin perder el registro histórico.
2. Una [cotización](../prototypes/motor/plan.mjs) dura cinco minutos y se vincula a la revisión. La imagen cuesta cinco unidades de prueba. La voz cuesta una más el número de bloques de 80 caracteres, redondeado hacia arriba. Reservar una unidad adicional por recurso nuevo permite probar la devolución de sobrantes. No hay conversión a dinero.
3. Al confirmar, la misma solicitud con la misma cotización y tope devuelve el trabajo existente. Un tope insuficiente, una revisión distinta, la falta de saldo o una operación duplicada impiden la reserva entera. Las huellas incluyen proyecto, escena, tipo, modelo, idioma y datos de entrada relevantes. Cambiar `frases` afecta la voz y cambiar `descripcion` o `variante` afecta la imagen.
4. El [trabajador](../prototypes/motor/trabajador.mjs) atiende una operación por llamada. Se registran intento y clave antes de enviar. Al vencer un turno se consulta al proveedor. Si falta el recibo, el simulador cierra esa clave definitivamente antes de autorizar otro intento. Solo se repite tras ausencia demostrada o fallo temporal sin cargo, como máximo dos veces, con esperas de uno y dos segundos. Las respuestas inciertas o fuera de presupuesto quedan en conciliación.
5. Se confirma resultado y consumo en la misma transacción y se libera el excedente. Cancelar libera las reservas pendientes, espera las operaciones en curso y contabiliza las que llegaron a cobrarse. Si el gasto sigue incierto, el sistema conserva la reserva.

## Validación y límites
Pasaron las 14 [pruebas automatizadas](../tests/motor.mjs) con el [ejecutor integrado de Node](https://nodejs.org/api/test.html). Incluyen dos organizaciones, reducción de permisos, edición obsoleta, restauración, competencia por saldo con conexiones independientes, envío duplicado, cancelación en vuelo, dos cortes de proceso, turnos vencidos y fallos de escritura. Un disparador simulado interrumpió la liquidación después de registrar el consumo. La transacción revirtió también el resultado, y se recuperó con un solo cargo. Se comprobaron integridad de SQLite y claves foráneas en ese caso.

Durante la implementación se corrigieron el alta inicial de proyecto, el orden de conciliación y una consulta con columna ambigua al recuperar recursos. Ver [decisión de persistencia](decisions/003-nucleo-local.md) y [esquema](../prototypes/motor/esquema.sql). Pendientes el flujo de interfaz a exportación, seguridad de identidad real, ejecución distribuida y conexión con servicios externos.
