# Cursor · Continuar ABVideos desde el panel de invitados

27 de diciembre de 2026 · Windows · D:\Proyectos\abvideos · main · HEAD e1a8f9b

Abre esta misma carpeta. El último commit es anterior al piloto. Hay cambios locales de varios agentes y archivos sin seguimiento esenciales, entre ellos infra/aws, las pruebas AWS y los ADR 026 a 029. Un clon de HEAD omitiría ese trabajo. Conserva los archivos y revisa también los que no muestra git diff.

Sigue [AGENTS.md](AGENTS.md), [Estado](docs/ESTADO_PROYECTO.md), [Progreso](PROGRESO.md) y [ADR 029](docs/decisions/029-piloto-aws.md). Comienza con las pruebas locales. El propietario eligió **solo pruebas locales** para los permisos del invitado. Las autorizaciones anteriores para cuentas temporales y Connect ya terminaron. No hay autorización nueva para acciones en AWS, publicaciones, correos, gasto ni uso de IA externa.

## Qué está funcionando

- Amplify Gen 3 Basic, us-east-1, web-abraham-abvideos, preview/source-upload, despliegue 6lsilibdwj. [URL estable de pruebas](https://preview-b23q--web-abraham-abvideos.amplify.app/). Producción quedó intacta. Para futuras operaciones autorizadas usar Chrome tiempo7046, abraham_1 y el rol despliegue-abraham-abvideos mediante el lanzador del proyecto. El operador antiguo fue eliminado.
- La web del piloto ofrece acceso cerrado, activación y recuperación por OTP, sesión persistente opcional, biblioteca y planificador. El estudio completo, editor, MCP y CLI de producción audiovisual siguen siendo locales. El panel del piloto es distinto del administrador local de proveedores.
- El titular abrió Administración en preview con cero invitados y cero abonos. Solo él puede registrar invitaciones, pausar el acceso a proyectos y agregar créditos. Los invitados pueden consultar su saldo. Los abonos se acumulan sin vencimiento. No hay débitos ni consumo de IA habilitado.
- La [migración aplicada](infra/aws/piloto/migrations/20261227061000_panel_privado.sql) fijó al único propietario existente y exige también su correo verificado. En una base vacía no se crea administrador. No editar migraciones aplicadas. Toda corrección requiere una migración posterior.

## Siguiente tarea local

1. Ejecuta desde la raíz los comandos siguientes. Los dos últimos usan Chrome de pruebas aislado. Si el entorno bloquea Chrome, registra el fallo y usa el mecanismo de permisos disponible sin desactivar el aislamiento.

   ```powershell
   git status --short --branch
   git log -5 --oneline
   node tests/aws.mjs
   node tests/aws-preview.mjs
   node tests/aws-cuenta.mjs
   ```

2. Refuerza [aws-cuenta](tests/aws-cuenta.mjs) con un invitado pausado, abono duplicado, fallo de red tras confirmar un abono y reanudación sin pérdida de saldo. La prueba actual inspecciona el SQL y simula la API. No demuestra que PostgreSQL rechace un abono real.
3. Para probar las políticas, busca PostgreSQL aislado compatible con las funciones de autenticación de Amplify. En el traspaso ni psql ni Docker estaban disponibles en PATH. Si siguen ausentes, prepara los casos locales y deja explícito qué quedó sin ejecutar. No conectes las pruebas locales a preview.
4. Verifica que un invitado activo no pueda abonarse, abonar a terceros, registrar o pausar invitados, modificar movimientos ni ver saldos ajenos. Comprueba que el administrador tampoco vea proyectos ajenos. Prueba un UUID repetido y conserva el saldo tras una pausa. La prueba real de aislamiento de proyectos pasó **antes** de aplicar la política de pausas. No se repitió después.

## Próxima mejora funcional

El [panel](infra/aws/piloto/invitados.js) registra correos en PostgreSQL. La [alta de identidad](infra/aws/alta-invitado.mjs) sigue siendo manual y separada. No se ha ejecutado este nuevo script con invitados reales. Registrar un correo no crea la cuenta ni envía OTP. El siguiente objetivo es automatizar el alta desde un servicio de servidor que valide al titular, compruebe la invitación activa, evite duplicados y permita retomar fallos parciales. Mantener cerrado el registro público y las credenciales fuera del navegador. El invitado debe elegir su contraseña con OTP.

Revisa [vista](infra/aws/piloto/index.html), [cuenta](infra/aws/piloto/cuenta.js), [cliente](infra/aws/piloto/sesion.js), [paquete permitido](infra/aws/piloto.mjs) y [despliegue](infra/aws/preview.mjs). No ejecutar activar ni la [prueba remota](tests/aws-aislamiento.mjs) durante este traspaso. No leer ni imprimir secretos, incluir .tools en paquetes o versionar .env. Actualiza PROGRESO.md al cerrar.
