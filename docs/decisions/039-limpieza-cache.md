# 039 · Limpieza automática de caché

1/1/2027. La caché de piezas, audio decodificado, miniaturas, voz de borrador y temporales crecía sin purga en `.tools/faro` y, en el servidor, en el volumen `datos`. Ver [ADR 019](019-salida-montaje.md) y [ADR 033](033-origen-y-limites-minipc.md).

## Decisión

[`limpieza-cache.mjs`](../../prototypes/estudio/limpieza-cache.mjs) recorre solo directorios de medios y temporales conocidos. Se ejecuta al iniciar el estudio y, si el intervalo no es cero, de forma periódica. Los valores se configuran con variables opcionales documentadas en [`.env.example`](../../.env.example).

No borra la base SQLite, los originales de `recursos/`, las exportaciones del usuario (`web-*`, `montaje-*`, `ensayo-editor-*`) ni ningún archivo referenciado por `recursos_proyecto` de cualquier organización. Los planes de exportación conservan las piezas y el audio que `montaje-desde-render` necesita. Un trabajo en espera o en curso protege su pedido, concatenación y recursos.

Los temporales se retiran solo si superan `ABVIDEOS_TEMP_MAX_EDAD_MS`. La caché no referenciada se retira por antigüedad o, si supera el tope de bytes, empezando por los archivos más antiguos que ya cumplieron la edad mínima. Esa edad mínima evita borrar un archivo que un render o una carga todavía está usando. No se siguen enlaces simbólicos ni se sale del directorio de medios.

Las cuotas por invitado siguen excluyendo cachés y temporales, igual que en la fase 4.

## Verificación

`node tests/limpieza-cache.mjs` cubre conservación de proyectos, recursos, exportaciones y SQLite, respeto a trabajos activos, aislamiento entre organizaciones, tope de tamaño, antigüedad, temporales, enlaces y valores de configuración.
