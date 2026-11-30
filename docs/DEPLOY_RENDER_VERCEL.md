# Deploy producción: Rails con tienda integrada

## Arquitectura

- Una aplicación Rails sirve el frontend React compilado, la API, ActiveAdmin y Action Cable.
- PostgreSQL se mantiene como servicio administrado.
- Redis/Key Value sigue siendo necesario para rate limiting.
- Para archivos subidos, usa almacenamiento persistente del proveedor o S3/R2.

## Render

1. Crear PostgreSQL y copiar `DATABASE_URL`/password.
2. Crear Redis/Key Value y copiar `REDIS_URL`.
3. Crear un Web Service desde este repositorio:
   - Root Directory: raíz del repositorio (vacío).
   - Runtime: Docker.
   - Dockerfile Path: `server/Dockerfile`.
   - Docker Build Context: raíz del repositorio.
   - Health Check Path: `/up`.
4. Configurar las variables requeridas:
   - `RAILS_ENV=production`
   - `RACK_ENV=production`
   - `RAILS_SERVE_STATIC_FILES=true`
   - `SECRET_KEY_BASE=<openssl rand -hex 64>`
   - `DEVISE_JWT_SECRET_KEY=<openssl rand -hex 64>`
   - `DATABASE_URL=<postgresql://...>`
   - `SERVER_DATABASE_PASSWORD=<password de postgres>`
   - `REDIS_URL=<redis://...>`
   - `WOMPI_PUBLIC_KEY=<prod public key>`
   - `WOMPI_INTEGRITY_KEY=<prod integrity key>`
   - `WOMPI_EVENT_SECRET=<prod event secret>`
   - `WOMPI_CURRENCY=COP`
   - `WOMPI_FAKE_MODE=false`
   - `FRONTEND_URL=https://APP_HOST`
   - `BACKEND_URL=https://APP_HOST`
   - `APP_HOST=APP_HOST` (solo hostname, sin protocolo)
   - `CORS_ORIGINS=https://APP_HOST`
   - `SOLID_QUEUE_IN_PUMA=1`
5. Desplegar. El build de Rails compila también `house/` dentro de la imagen.

## Verificación

- Tienda: `https://APP_HOST/`
- Health: `https://APP_HOST/up` y `https://APP_HOST/api/v1/health`
- Admin: `https://APP_HOST/admin`
- Configurar Wompi webhook: `https://APP_HOST/api/v1/webhooks/wompi`
- Revisar signup/login, catálogo, carrito, checkout, webhook y Action Cable.

El frontend usa el mismo origen para API y WebSocket. El plan de Vercel deja de ser necesario para servir la tienda.

## Notas

- Las URLs permitidas deben incluir `https://` en `FRONTEND_URL` y `CORS_ORIGINS`; `APP_HOST` lleva el hostname sin protocolo.
- No guardar secretos reales en Markdown ni `.env`.
- Si el proveedor no permite crear automáticamente las bases `cache`, `queue` y `cable`, ajustar la configuración de multi-database antes del primer deploy.
- No confiar en el disco efímero del servicio para archivos de Active Storage.
