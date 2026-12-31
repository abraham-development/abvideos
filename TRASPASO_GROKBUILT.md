# Entrega de ABVideos a Grokbuilt

El propietario hará el despliegue. Tu tarea es preparar y publicar el código revisado en el repositorio de GitHub que indique el propietario. Confirma el destino y la visibilidad antes de enviar. El 31/12/2026 el propietario eligió público. No cambies el VPS ni Tailscale.

1. Lee [PROGRESO](PROGRESO.md), [la decisión técnica](docs/decisions/038-hostinger.md) y [la guía de despliegue](DESPLIEGUE_DOKPLOY.md). Parte de la carpeta de trabajo local. La base anterior es b005a52. Verifica también los archivos nuevos sin seguimiento.
2. Ejecuta `git status --short --branch`, `git log -5 --oneline`, `git diff --check`, `node tests/entrega-git.mjs` y `node tests/dokploy.mjs`. El detector es heurístico. Revisa además los cambios, los binarios y secretos de la historia que vayas a publicar. Si aparece una credencial, detén la publicación y acuerda rotación y saneamiento. No reescribas el historial sin autorización.
3. Incluye Dockerfile, ambos archivos de exclusión, .env.example, los cambios de prototypes, el bloqueo independiente de HyperFrames, las pruebas, la guía del agente y la documentación. No adjuntes .env, .tools, perfiles, datos, copias, credenciales, entregas ni archivos externos. Los scripts ya versionados en .tools/scripts son código. El directorio infra/aws es histórico y no forma parte de la imagen.
4. Revisa `git diff --cached --name-status` y `git diff --cached --check`. Confirma el commit en main local cuando lo apruebe el propietario. Publica solo la rama autorizada, sin forzar, y comunica el hash y la URL. Si existe una rama remota divergente, detente y compara. No habilites despliegue automático.
5. Entrega al propietario la guía. La imagen Linux y las llamadas comerciales requieren verificación independiente. Ninguna prueba de esta entrega requiere claves reales.

El plan para alojar la aplicación en la mini PC y el antiguo TRASPASO_CURSOR.md quedaron sustituidos. El agente se conecta al dominio del VPS mediante /mcp. No se instala ABVideos en la máquina del invitado.
