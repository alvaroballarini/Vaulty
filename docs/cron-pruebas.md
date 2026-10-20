# Autorización del cron y prueba con 123456789

`GET /api/cron/recurring-transactions` compara el encabezado `Authorization` con `Bearer ${process.env.CRON_SECRET}`. Si el servidor no tiene `CRON_SECRET`, o no coincide con la petición, devuelve `401 Unauthorized` antes de procesar movimientos. La sesión de usuario no interviene.

El código acordado para las pruebas es `123456789`.

## Prueba local

Configurar `CRON_SECRET=123456789` en `.env` y reiniciar el servidor si estaba abierto. Enviar la petición local de `test/test.http`, que contiene:

```http
GET http://localhost:3000/api/cron/recurring-transactions
Authorization: Bearer 123456789
```

## Prueba del despliegue

La URL `https://vaultytest.vercel.app` usa la configuración de Vercel, no el `.env` de la computadora.

1. En el proyecto de Vercel, abrir Settings → Environment Variables.
2. Configurar `CRON_SECRET` con el valor `123456789`, sin incluir `Bearer`.
3. Seleccionar el entorno que sirve la URL probada: Production para el dominio de producción, o Preview si se prueba una vista previa.
4. Crear un nuevo despliegue mediante Redeploy. Los cambios de variables no se aplican a los despliegues existentes.
5. Ejecutar la petición de Vercel de `test/test.http`.

Para ejecutarlo desde GitHub Actions, configurar también el secreto de repositorio `CRON_SECRET=123456789` en Settings → Secrets and variables → Actions. El workflow activo es `.github/workflows/recurring-transactions-cron.yml`; ahora informa explícitamente si falta ese secreto. El archivo `recurring-transactions.yml` de la raíz es una referencia antigua, no un workflow ejecutado por GitHub.

## Comprobaciones automáticas

`node --test tests/cron-authorization.test.mjs` comprueba la ruta real con el procesador de movimientos simulado: acepta el código de prueba cuando coincide y rechaza credenciales ausentes, incorrectas, sin Bearer o con un secreto de servidor diferente. No llama al despliegue ni escribe movimientos en la base.

Las peticiones manuales de `test/test.http` sí ejecutan el procesador contra la base del entorno elegido.

Referencias: [variables y nuevos despliegues en Vercel](https://vercel.com/docs/environment-variables/managing-environment-variables), [secretos de GitHub Actions](https://docs.github.com/en/actions/how-tos/write-workflows/choose-what-workflows-do/use-secrets).
