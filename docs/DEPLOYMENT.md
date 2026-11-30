# Deploy del monolito en Render

## Arquitectura preparada

- Un Web Service Rails sirve la tienda React compilada, API, ActiveAdmin y Action Cable.
- Render Postgres guarda los datos de la aplicación.
- Un disco persistente montado en `/rails/storage` guarda uploads de Active Storage.
- El contexto Docker excluye los uploads locales, logs y temporales de desarrollo; no se empaquetan datos locales en la imagen.
- Render Key Value provee Redis para Rack::Attack; se mantiene para no debilitar el rate limit de producción.
- En desarrollo, Vite y Rails siguen siendo procesos separados para HMR.

El Blueprint aislado está en `render.monolith.yaml`. Conserva `render.yaml` y los
recursos actuales sin cambios. Usa nombres nuevos para que la preparación no
reemplace el servicio actual.

## Costos y persistencia

La configuración usa planes pagos porque Render no permite discos persistentes
en el plan gratuito. El Blueprint declara Web Service Starter, Key Value Starter,
Postgres Basic 256 MB y un disco de 5 GB. Revisa los precios y el total en Render
antes de aprobar la creación; el disco se factura por separado. Los despliegues
del servicio con disco tienen una breve interrupción y no se pueden escalar a
varias instancias con ese disco adjunto.

## Crear un entorno aislado

1. Sube el repositorio a GitHub sin `.env`, claves ni archivos secretos.
2. En Render, elige **New > Blueprint** y conecta el repositorio.
3. Configura el Blueprint path como `render.monolith.yaml`.
4. Deja que Render valide el Blueprint. Revisa los tres recursos y planes
   mostrados antes de confirmar. Render pedirá
   valores para las variables marcadas `sync: false`.
5. Completa estas variables secretas:
   - `RAILS_MASTER_KEY`: contenido de `server/config/master.key`.
   - `WOMPI_PUBLIC_KEY`, `WOMPI_INTEGRITY_KEY` y `WOMPI_EVENT_SECRET`: credenciales
     de producción de Wompi. No habilites modo falso en producción.
6. Crea los recursos y espera a que el servicio responda en `/up`.

El Dockerfile construye React desde la raíz del repositorio. El entrypoint ejecuta
`db:prepare`; Rails sirve la aplicación en el puerto de Render. El nombre inicial
del host es `inspirations-store-monolith.onrender.com`.

## Migrar los datos antes de cambiar el dominio

El nuevo Blueprint crea una base PostgreSQL y un disco vacíos. No copia los datos
ni las imágenes del despliegue anterior.

1. Conserva activo el despliegue actual mientras preparas el nuevo.
2. Haz un backup de PostgreSQL y de los archivos Active Storage del entorno actual.
3. Restaura el backup de la base en la nueva base de Render y copia los archivos
   de Active Storage al disco nuevo, conservando exactamente las claves de blob.
4. Verifica `/up`, `/api/v1/health`, `/admin`, inicio de sesión, catálogo, imágenes,
   checkout, webhook Wompi y Action Cable en el host nuevo.
5. Solo después de validar los datos, cambia el dominio o el tráfico al servicio
   nuevo. Mantén el despliegue anterior disponible para volver atrás hasta confirmar
   que la nueva versión funciona.

No ejecutes `db:seed` sobre una base que ya tenga los datos migrados, salvo que
hayas revisado que las semillas sean idempotentes.

## Dominio y Wompi

Si usas un dominio propio, configúralo en el servicio y actualiza estas variables
para usar el mismo origen HTTPS:

- `APP_HOST`: hostname sin protocolo.
- `FRONTEND_URL`, `BACKEND_URL` y `CORS_ORIGINS`: origen `https://` completo.

Configura el webhook de Wompi como
`https://TU_DOMINIO/api/v1/webhooks/wompi`.

## Límites conocidos

- Un disco persistente de Render solo lo puede usar una instancia del servicio;
  esto mantiene la topología simple, pero impide escalar horizontalmente ese Web
  Service.
- PostgreSQL y Key Value son servicios administrados separados, aunque el código
  de la aplicación se despliegue como un solo Web Service.
- Render Free no conserva el filesystem de la aplicación entre deploys; no sirve
  para guardar uploads locales de Active Storage.
