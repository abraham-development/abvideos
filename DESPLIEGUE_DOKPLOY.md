# ABVideos en Dokploy · Guía del propietario

Instalación nueva en Hostinger KVM 4, Linux x86-64. Una instancia con almacenamiento propio. No importar la base ni los archivos de Windows. Los pasos de esta guía quedan a cargo del propietario.

## 1. Comprobar que la imagen pasó las pruebas

En GitHub abre **Actions → Imagen Linux** y confirma que el commit que vas a desplegar esté en verde. Esa ejecución construye la imagen en Linux, sin claves, y prueba Chrome, FFmpeg, voz de borrador, Editor, MCP, aislamiento de cuentas y persistencia. No sustituye la prueba con tu dominio ni mide la convivencia con tus otras aplicaciones.

## 2. Crear el servicio

1. En Dokploy crea un proyecto independiente y dentro un servicio **Compose** de tipo **Docker Compose**. No uses **Application** ni **Stack**: funcionan sobre Swarm, que descarta el perfil de seguridad y Chrome no arranca.
2. En **Source** elige el repositorio de GitHub, rama `main` y archivo `./docker-compose.yml`. Durante la etapa de desarrollo, **Autodeploy** queda activado mediante el webhook de GitHub: cada `push` a `main` publica la versión nueva con el mismo volumen de datos. Al pasar a producción habrá que revisar esa decisión.
3. En **Environment** pega esta línea con tu dominio, en HTTPS y sin barra final. Lo demás tiene valores iniciales. Las opciones están en [.env.example](.env.example). No definas ABVIDEOS_PILOTO_ID.

   ```text
   ABVIDEOS_URL_PUBLICA=https://videos.tudominio.com
   ```

4. En **Domains** añade el mismo dominio, servicio `abvideos`, puerto de contenedor **4173** y HTTPS con Let's Encrypt. Antes, el DNS debe apuntar al VPS. No publiques el puerto en el host.
5. Pulsa **Deploy**.

El archivo Compose ya define el volumen persistente `datos`, 2 vCPU, 4 GiB de RAM, la memoria compartida de Chrome y el [perfil de seguridad](seccomp.json). El perfil es el predeterminado de Docker más el permiso para crear espacios de nombres, que Chrome necesita para aislarse. No actives el modo privilegiado. Al actualizar, Compose detiene la instancia anterior antes de iniciar la nueva.

Revisa primero la RAM y el disco libres. Con menos de 20 GB libres, la aplicación rechaza subidas y trabajos nuevos. Los límites iniciales son 500 MB por archivo, 5 GB por invitado y dos trabajos admitidos.

**No uses «Deploy with fresh volumes» ni marques «Also delete its volumes».** Ambas opciones borran cuentas, proyectos y videos.

## 3. Primer acceso y verificación sin costo externo

1. Despliega y revisa que la comprobación de salud devuelva HTTP 204 en `/salud`. En **Containers → Open Terminal** ejecuta `node prototypes/estudio/propietario.mjs` una sola vez. Introduce correo y contraseña de 12 a 128 caracteres dos veces para la clave. La entrada está oculta. No pases secretos por argumentos.
2. Abre `/acceso` y luego `/admin`. Crea dos invitados ficticios. Verifica el aislamiento en sesiones separadas y que solo el titular pueda abonar. Mantén en cero el límite de generación externa.
3. Desde otra red, en Linux, entra como invitado en **Mi cuenta → Conectar agente**. Crea un token temporal y usa la dirección HTTPS indicada. En Bash, desde un directorio de prueba, ejecuta lo siguiente sustituyendo el dominio. El token se lee sin eco y Claude expande la variable.

```bash
read -rs -p "Token temporal de ABVideos: " ABVIDEOS_TOKEN
export ABVIDEOS_TOKEN
claude mcp add-json --scope local abvideos-prueba '{"type":"http","url":"https://videos.example.org/mcp","headers":{"Authorization":"Bearer ${ABVIDEOS_TOKEN}"}}'
claude mcp list
claude
```

   Alternativa por archivo `.mcp.json` en Claude Code (con `ABVIDEOS_TOKEN` definido en el entorno, sin escribir el token en el archivo):

```json
{
  "mcpServers": {
    "abvideos": {
      "type": "http",
      "url": "https://videos.example.org/mcp",
      "headers": {
        "Authorization": "Bearer ${ABVIDEOS_TOKEN}"
      }
    }
  }
}
```

   Para Codex, define `ABVIDEOS_TOKEN` en el entorno y añade esto a `~/.codex/config.toml` (o `.codex/config.toml` de un proyecto confiable):

```toml
[mcp_servers.abvideos]
url = "https://videos.example.org/mcp"
bearer_token_env_var = "ABVIDEOS_TOKEN"
```

4. Pide crear un proyecto de prueba, generar un título local con `generar_recurso` de tipo `grafico` y cero créditos, consultar el trabajo e insertar el recurso en el montaje. Observa el Editor mientras el agente recorta un clip. Exporta MP4 y revisa duración, imagen, audio y desplazamiento. Comprueba cambios en vivo y una carga sintética de 500 MB. El segundo invitado no debe ver el proyecto.
5. Revoca el token y verifica el rechazo al intentar listar proyectos. Retira la conexión de prueba con `claude mcp remove abvideos-prueba --scope local` y ejecuta `unset ABVIDEOS_TOKEN`. Si usaste Codex o `.mcp.json`, retira también esa configuración de prueba.
6. Redespliega la misma versión con el mismo volumen. Comprueba sesión, proyectos, saldos y archivos. Revisa la [guía de producción de Dokploy](https://docs.dokploy.com/docs/core/applications/going-production).

## 4. Habilitar IA real solo cuando corresponda

Introduce únicamente las claves de los servicios elegidos en Dokploy. Las claves habilitan el transporte. El límite mensual inicial de cero, el saldo y la aprobación por proyecto son controles independientes. En modo servidor tanto el propietario como los invitados inician con saldo cero, así que también debes abonar a tu propia cuenta en `/admin` antes de probar IA de pago o exportaciones de escenas con créditos.

| Función | Variable | Créditos internos por solicitud |
|---|---|---:|
| Texto | AI_GATEWAY_API_KEY y ABVIDEOS_MODELO_TEXTO | 1 |
| Voz | ELEVENLABS_API_KEY y ABVIDEOS_VOZ_ID | 5 |
| Transcripción | ELEVENLABS_API_KEY | 5 |
| Video | ABVIDEOS_VIDEO=fal con FAL_KEY o apimart con APIMART_API_KEY | 50 |
| Título animado | HyperFrames de la imagen | 0 |

Los créditos son tarifas internas iniciales. No limitan el precio en dinero del proveedor. Confirma disponibilidad, precio y cuotas en cada cuenta antes de habilitar el servicio. Para APIMart, si la descarga utiliza otro dominio HTTPS, valida el dominio oficial antes de incluirlo en ABVIDEOS_CDN_APIMART. No uses comodines ni enlaces que envíen los invitados.

En Administración establece un máximo mensual en créditos para todo el servidor y abona a la cuenta que hará la prueba. El valor guardado en SQLite tiene prioridad sobre ABVIDEOS_IA_MENSUAL. En el Editor comparte el proyecto y aprueba su presupuesto por 30 días. La primera prueba real necesita permiso sobre el contenido que se enviará y el gasto.

Solicita un recurso por vez. Si el estado es **conciliar**, no repitas la generación. Comprueba la operación en la cuenta externa y en Administración confirma el cargo o libera la reserva solo con evidencia. Una respuesta incierta no se reintenta automáticamente. Si hubo cobro sin entrega, conservar el identificador y gestionar la recuperación con el proveedor. El presupuesto cero bloquea solicitudes nuevas. No cancela las ya enviadas.

## 5. Copias y vuelta atrás

Espera a que terminen las tareas, detén solo ABVideos y respalda el volumen completo con acceso restringido y cifrado. Incluye motor/servidor, SQLite y sus archivos WAL, faro y demás medios. Guarda el hash desplegado y conserva las claves aparte. Programa copias según tu política de retención.

Antes de actualizar, restaura una copia en un volumen nuevo y aislado con IA desactivada. Comprueba integridad de SQLite, acceso, créditos y reproducción de un MP4. Si la actualización falla, detén ABVideos, recupera la imagen anterior y monta la copia compatible. Conserva el volumen fallido para diagnóstico. No uses dos instancias sobre la misma base. No reconectes una copia con trabajos externos pendientes sin conciliarlos.
