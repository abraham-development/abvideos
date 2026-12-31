# ABVideos · Editor de video y API para agentes

Destino actual: instalación nueva en Hostinger con Dokploy. Consulta la [guía del propietario](DESPLIEGUE_DOKPLOY.md), el [traspaso a Grokbuilt](TRASPASO_GROKBUILT.md) y el [estado de verificación](PROGRESO.md). El servidor conserva el Editor, Mi cuenta, Administración y MCP. La mini PC queda para desarrollo privado.

## Laboratorio original
Investigación y laboratorio para un SaaS propio en español latinoamericano. Corte 18 de diciembre de 2026. El [estudio web local](docs/ESTUDIO_WEB.md) permite crear, editar y exportar una historia ilustrada en MP4 con voz y subtítulos. Utiliza plantillas y créditos simulados. No requiere claves ni servicios de pago.

En este equipo preparado, ejecutar `npm.cmd start` desde la raíz y abrir [ABVideos](http://127.0.0.1:4173/). La muestra del estudio está en `entregas/el-faro-de-arena-estudio.mp4`. El [primer ensayo audiovisual](docs/ENSAYO_AUDIOVISUAL.md) se conserva por separado en `entregas/el-faro-de-arena.mp4`.

## Empezar
Para continuar el desarrollo en otra sesión, sigue el [mapa para agentes](AGENTS.md) y consulta el [último traspaso](PROGRESO.md).

El [panel de administración de IA](http://127.0.0.1:4173/admin) permite comparar costos, asignar créditos, cambiar los modelos principales y probar límites con datos ficticios. Consultar la [guía de uso](docs/PANEL_IA.md).

1. Consultar [estado del proyecto](docs/ESTADO_PROYECTO.md), [reglas de trabajo](AGENTS.md) y [entorno](docs/ENTORNO.md).
2. Ver [herramientas y pruebas](docs/HERRAMIENTAS.md) antes de reproducir el laboratorio. Con el entorno preparado ejecutar `node tests/codex.mjs` y `node tests/mcp.mjs` desde esta raíz. No requieren un modelo de IA. El navegador de prueba se ejecuta sin interfaz.
3. Usar `node tests/costos.mjs --detalle` para reproducir las estimaciones sin red.
4. Ejecutar `node prototypes/motor/demo.mjs` para simular un corte, recuperar el trabajo y editar una narración. Validar con `node --test tests/motor.mjs`. El [núcleo local](docs/NUCLEO_LOCAL.md) funciona con SQLite integrado, sin servicios de pago.

## Decisiones
- [Investigación documental](research/magiclight/INVESTIGACION.md) y [matriz funcional](research/magiclight/FUNCIONALIDADES.md).
- [PRD](docs/product/PRD.md), [MVP](docs/product/MVP.md) y [plan de implementación](docs/PLAN_IMPLEMENTACION.md).
- [Arquitectura](docs/architecture/ARQUITECTURA.md), [motor](docs/architecture/MOTOR_AUDIOVISUAL.md) y [modelos](docs/architecture/MODELOS_IA.md).
- [Seguridad](docs/security/SEGURIDAD.md), [privacidad](docs/security/PRIVACIDAD.md) y [licencias](docs/security/LICENCIAS.md).
- [Mercado](docs/business/ANALISIS_MERCADO.md), [costos](docs/business/ANALISIS_COSTOS.md), [créditos](docs/business/MONETIZACION.md) y [viabilidad desde Perú](docs/business/VIABILIDAD_COMERCIAL.md).

Las fuentes externas están fechadas en cada sección. Los documentos distinguen las mediciones locales, lo publicado por terceros y los supuestos de diseño. Los binarios y perfiles no se almacenan en Git.
