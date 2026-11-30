# Inspiration Store

Repositorio principal de `Inspiration Store`.

## Estructura activa

- `house/`: frontend en React + Vite + Tailwind.
- `server/`: aplicación Rails 8 con API, PostgreSQL, JWT, ActiveAdmin y Action Cable; en producción sirve también el build React.
- `bin/dev`: arranca Vite con recarga instantánea y Rails para API/Admin en desarrollo.

## Cómo correr el proyecto en desarrollo

Desde la raíz:

```bash
bin/dev
```

## Scripts útiles en la raíz

- `bin/setup`: prepara `server/` y `house/`.
- `bin/ci`: corre checks del backend y del frontend.
- `bin/rails`: delega al backend real en `server/`.

## Estructura heredada

La app Rails antigua de la raíz ya no vive en la raíz del repositorio. Fue archivada en:

- `legacy/root_rails_app/`

Esa copia se conserva solo por compatibilidad y referencia histórica.

## Resumen

El flujo activo del proyecto está en:

- `house/`
- `server/`

## Arquitectura y enfoque

- `server/`: aplicación Rails 8 con PostgreSQL, JWT, Pundit, ActiveAdmin, Action Cable y pagos Wompi. Expone `api/v1`, centraliza errores mediante `ApiResponses` y sirve la tienda compilada.
- `house/`: frontend React + Vite + Tailwind. Vite da recarga instantánea en desarrollo y reenvía las peticiones de API/Action Cable a Rails. En producción, Rails sirve el build compilado de la tienda.

## Documentación clave

- `docs/DEPLOYMENT.md`: checklist de despliegue y variables para la aplicación integrada.
- `docs/api-validation-and-errors.md`: formato estándar de errores JSON y validaciones críticas (`Order`, `CartItem`, `Product`, `Address`, `User`, etc.).
- `TASKS.md`: tablero vivo con el estado del flujo de compra, mejoras de admin, testing y preparación de producción; actualízalo cada vez que completes fases grandes.

## Pruebas, arranque y QA

- `bin/dev`: levanta Vite en el puerto 5173 y Rails en el 3000; usa `http://localhost:5173` para la tienda.
- `bin/setup`: instala dependencias, prepara DB y paquetes para ambos lados.
- `bin/ci`: corre `bundle exec rspec`, lint del backend, `npm run lint` y `npm run build`. Ideal antes de cualquier push o release.

## Estado del frontend

- La app ya tiene un banner persistente que informa sobre la red y errores globales, con un botón de reintento en galerías vacías o cuando falla la carga de productos.
- Se mantiene el carrito, checkout e historial de pedidos con toques de UX: loaders, notificaciones y mensajes específicos sobre stock, direcciones o pagos (contra entrega y Wompi).
