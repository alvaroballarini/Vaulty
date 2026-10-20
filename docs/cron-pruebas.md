# Configuración y pruebas del cron

`GET /api/cron/recurring-transactions` compara el encabezado `Authorization` con `Bearer ${process.env.CRON_SECRET}`. Si el servidor no tiene `CRON_SECRET`, o no coincide con la petición, devuelve `401 Unauthorized` antes de procesar movimientos. La sesión de usuario no interviene.

La configuración se llama `CRON_SECRET` en todos los entornos. No hay un valor fijo ni alternativo en la ruta o el workflow.

## Prueba local

Cambiar únicamente `CRON_SECRET` en el `.env` de la raíz y reiniciar el servidor si estaba abierto:

```dotenv
CRON_SECRET=tu_valor
```

Abrir `cron.http` con REST Client de VS Code y ejecutar la petición local. El encabezado usa `Authorization: Bearer {{$dotenv CRON_SECRET}}`, que lee automáticamente el `.env`. El archivo está en la raíz porque REST Client busca `.env` junto al archivo `.http`. No hace falta copiar el valor al código ni al archivo de peticiones.

## Prueba del despliegue

La URL `https://vaultytest.vercel.app` usa la configuración de Vercel, no el `.env` de la computadora.

1. En el proyecto de Vercel, abrir Settings → Environment Variables.
2. Configurar `CRON_SECRET` con el mismo valor del `.env`, sin incluir `Bearer`.
3. Seleccionar el entorno que sirve la URL probada: Production para el dominio de producción, o Preview si se prueba una vista previa.
4. Crear un nuevo despliegue mediante Redeploy. Los cambios de variables no se aplican a los despliegues existentes.
5. Ejecutar la petición de Vercel de `cron.http`.

## Cómo adjuntarlo al cron de GitHub

1. En GitHub, abrir el repositorio → Settings → Secrets and variables → Actions.
2. En la pestaña Secrets, elegir New repository secret.
3. En Name poner `CRON_SECRET`.
4. En Secret pegar únicamente el valor del `.env`, sin comillas ni el prefijo `Bearer`.
5. Guardar con Add secret. Para cambiarlo después, editar ese mismo secreto.
6. Desde Actions → Process Recurring Transactions → Run workflow se puede ejecutar manualmente el cron.

El único workflow del cron es `.github/workflows/recurring-transactions-cron.yml`. GitHub inyecta el secreto al ejecutar el paso:

```yaml
env:
  CRON_SECRET: ${{ secrets.CRON_SECRET }}
```

El comando lo adjunta como encabezado HTTP:

```bash
-H "Authorization: Bearer $CRON_SECRET"
```

El workflow informa un error explícito si el secreto no está configurado. Conserva su ejecución cada diez minutos, manual y al hacer push a `main`. La referencia antigua de la raíz se eliminó para evitar configuraciones contradictorias.

El `.env` local, las variables de Vercel y los secretos de GitHub son configuraciones independientes. Al cambiar el código de autorización, actualizar el mismo valor en los tres lugares; reiniciar el servidor local y desplegar de nuevo en Vercel. GitHub toma el valor actualizado en las siguientes ejecuciones. El `.env` permanece excluido de Git.

## Comprobaciones automáticas

`node --test tests/cron-authorization.test.mjs` comprueba la ruta real con el procesador de movimientos simulado: acepta el código cuando coincide, respeta un cambio de secreto y rechaza credenciales ausentes, incorrectas, sin Bearer o con un secreto de servidor diferente. Sus valores ficticios (incluido `123456789`) son datos aislados de prueba; no configuran la aplicación ni necesitan modificarse al cambiar `.env`. No llama al despliegue ni escribe movimientos en la base.

Las peticiones manuales de `cron.http` y el workflow de GitHub sí ejecutan el procesador contra la base del entorno elegido.

Referencias: [variables y nuevos despliegues en Vercel](https://vercel.com/docs/environment-variables/managing-environment-variables), [secretos de GitHub Actions](https://docs.github.com/en/actions/how-tos/write-workflows/choose-what-workflows-do/use-secrets), [variables dotenv de REST Client](https://github.com/Huachao/vscode-restclient#system-variables).
