# ABVideos · laboratorio de video narrado
Primera etapa de investigación y diseño para un SaaS propio en español latinoamericano. Corte 18 de diciembre de 2026. La única interfaz ejecutable es una prueba de escenas. No genera medios, llama a proveedores ni procesa pagos.

## Empezar
1. Consultar [estado del proyecto](docs/ESTADO_PROYECTO.md), [reglas de trabajo](AGENTS.md) y [entorno](docs/ENTORNO.md).
2. Ver [herramientas y pruebas](docs/HERRAMIENTAS.md) antes de reproducir el laboratorio. Con el entorno preparado ejecutar `node tests/codex.mjs` y `node tests/mcp.mjs` desde esta raíz. No requieren un modelo de IA. El navegador de prueba se ejecuta sin interfaz.
3. Usar `node tests/costos.mjs --detalle` para reproducir las estimaciones sin red.

## Decisiones
- [Investigación documental](research/magiclight/INVESTIGACION.md) y [matriz funcional](research/magiclight/FUNCIONALIDADES.md).
- [PRD](docs/product/PRD.md), [MVP](docs/product/MVP.md) y [plan de implementación](docs/PLAN_IMPLEMENTACION.md).
- [Arquitectura](docs/architecture/ARQUITECTURA.md), [motor](docs/architecture/MOTOR_AUDIOVISUAL.md) y [modelos](docs/architecture/MODELOS_IA.md).
- [Seguridad](docs/security/SEGURIDAD.md), [privacidad](docs/security/PRIVACIDAD.md) y [licencias](docs/security/LICENCIAS.md).
- [Mercado](docs/business/ANALISIS_MERCADO.md), [costos](docs/business/ANALISIS_COSTOS.md), [créditos](docs/business/MONETIZACION.md) y [viabilidad desde Perú](docs/business/VIABILIDAD_COMERCIAL.md).

Las fuentes externas están fechadas en cada sección. Los documentos distinguen las mediciones locales, lo publicado por terceros y los supuestos de diseño. Los binarios y perfiles no se almacenan en Git.
