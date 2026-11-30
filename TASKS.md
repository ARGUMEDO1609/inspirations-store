# Inspiration Store - Project Task Board

## Project Overview

**Inspiration Store** - E-commerce monorepo with React frontend and Rails API backend.

```
inspiration-store/
├── house/                 # Frontend: React + Vite + Tailwind
├── server/                # Backend: Rails 8 API + PostgreSQL
├── bin/                   # Shared scripts (dev, setup, ci)
├── docs/                  # Technical documentation
└── legacy/root_rails_app/ # Archived old Rails app
```

**Stack:**
- **Frontend:** React 19, Vite 8, Tailwind CSS 4, React Router 7, Framer Motion, Axios, Action Cable client
- **Backend:** Rails 8.1, PostgreSQL, Devise + cookie HttpOnly, Pundit, ActiveAdmin, Action Cable, Active Storage, Wompi payments
- **Testing:** RSpec, FactoryBot, Shoulda Matchers
- **CI:** bin/ci runs rubocop, brakeman, rspec, eslint, vite build

**Arquitectura de despliegue:** producción compila `house/` dentro de la imagen Rails; Rails sirve tienda, API, ActiveAdmin y Action Cable desde el mismo origen. PostgreSQL y el almacenamiento persistente de Active Storage siguen siendo servicios/datos externos.

---

## Current Status

✅ **Core e-commerce flow works:** Catalog → Auth → Cart → Order → Payment → Webhook → Order status sync  
✅ **Monorepo reorganized:** Clean separation between `house/` and `server/`  
✅ **Real-time:** Action Cable for cart, orders, and product notifications  
✅ **Admin:** ActiveAdmin with order management, products, categories, users  
✅ **Payments:** Wompi integration (checkout session + webhook validation)  
✅ **Polymorphic associations:** Reviews, Notes, Addresses on User/Order/Product  
✅ **Security hardening:** Rack::Attack, CSP, file validation, XSS sanitization  
✅ **Stimulus refresh fix:** ActiveAdmin Turbo navigation works correctly  
✅ **Last recorded CI baseline:** 155 RSpec examples, RuboCop, Brakeman, ESLint and Vite build passed (2026-08-30)
✅ **Recent checks (2026-11-30):** 163 RSpec examples passed against a clean temporary PostgreSQL database; frontend lint/build and `render.monolith.yaml` syntax passed. Full `bin/ci` (including RuboCop and Brakeman) remains pending.

---

## Completed Features

### Catalog & Navigation
- [x] Product listing with categories filter and search
- [x] Product detail page with variants (size)
- [x] Framer Motion animations on gallery and product cards
- [x] Responsive Tailwind UI with custom design system

### Authentication & User
- [x] Signup / Login with HttpOnly cookie session (Devise)
- [x] Token revocation on logout (JwtDenylist)
- [x] Current user endpoint with auto-refresh
- [x] Profile page with editable name, phone, address
- [x] Auth test coverage: signup, login, current_user, logout

### Cart & Orders
- [x] Add/remove/update quantities in cart
- [x] Stock validation on add to cart and checkout
- [x] Create order from cart (reserves stock)
- [x] Order history with status badges
- [x] Stock restoration when pending order cancelled
- [x] Real-time cart sync via Action Cable (multi-tab)

### Payments (Wompi)
- [x] Checkout session creation (`Wompi::CheckoutBuilder`)
- [x] Webhook signature validation (`Wompi::WebhookValidator`)
- [x] Webhook handler: approved/pending/declined/voided
- [x] Payment status sync → order state machine
- [x] PaymentResult pages: success / failure / pending
- [x] Fake mode for local development (`WOMPI_FAKE_MODE=true`)

### Real-time (Action Cable)
- [x] StoreChannel: product create notifications
- [x] OrderChannel: order status updates
- [x] CartChannel: cross-tab cart synchronization
- [x] Frontend connection management with auth

### Admin (ActiveAdmin)
- [x] Products CRUD with image upload (Active Storage)
- [x] Categories CRUD
- [x] Users management
- [x] Orders with state transitions: paid → shipped → completed
- [x] Reviews, Notes, Addresses as polymorphic resources
- [x] Ransack filters and scopes

### Architecture & Maintenance
- [x] Monorepo structure with shared bin scripts
- [x] API response helpers (`ApiResponses` concern)
- [x] Pundit policies for all resources
- [x] JSONAPI serializers
- [x] Rack::Attack rate limiting
- [x] Security headers middleware
- [x] **File upload validation** (images: jpeg/png/webp <5MB; 3D models: glb/gltf <15MB)
- [x] **Content Security Policy** (CSP, COOP, CORP, frame-ancestors:none)
- [x] **XSS sanitization** on reviews (Rails Html SafeListSanitizer)
- [x] **Stimulus refresh fix** for ActiveAdmin Turbo navigation
- [x] Rate limit responses with Retry-After + X-RateLimit-* headers

---

## Active Work / In Progress

### Monolito y desarrollo local
- [x] Integrar el build React en la imagen Rails de producción; servir rutas SPA desde Rails.
- [x] Unificar producción en un despliegue de aplicación Rails; actualizar Compose y guías.
- [x] Mantener Vite HMR en desarrollo y reenviar API, Action Cable, Active Storage, assets y Admin a Rails.
- [x] Redirigir `/` de Rails a Vite en desarrollo y servir el frontend integrado en producción.
- [x] Mostrar vista previa de la imagen adjunta al editar un producto en ActiveAdmin.
- [x] Evitar `Cannot get a signed_id for a new record` al re-renderizar el formulario de edición con una imagen inválida; la vista previa solo genera URL para blobs persistidos.
- [ ] Resolver `502 Bad Gateway` de Vite para `/api/v1/current_user`, `/categories` y `/products`. El proxy local está configurado a `http://127.0.0.1:3000`; Docker usa `http://backend:3000`. Un 502 en todas las rutas indica que Vite no logra conectar con Rails (backend detenido, error al arrancar o destino de proxy incorrecto). Los logs disponibles muestran Rails respondiendo 200 a API el 22-Nov 13:18–13:19 y no contienen las solicitudes nuevas del error actual; en el entorno de inspección no hay servicio alcanzable en `127.0.0.1:3000`. Revisar el arranque/log del proceso `api`/servicio `backend` en el mismo entorno donde corre Vite y confirmar que Rails escucha en 3000. No se cambió el proxy porque el destino ya coincide con `bin/dev` local.
- [ ] Resolver imágenes que no cargan ni en tienda ni en ActiveAdmin. Causa confirmada: la ruta comodín de React interceptaba endpoints de Active Storage. Se añadieron rutas explícitas de blobs, representations y `disk#show` antes del comodín en `server/config/routes.rb`; `rails routes -g active_storage` confirma el orden. El blob 88 (`OIP (3).webp`) existe y Rails genera 302 a la ruta disk. Los serializers de producto y categoría ahora generan rutas proxy relativas de Active Storage, igual que el admin usa rutas Rails y el carrito ya usaba proxy. Falta reiniciar Rails y validar tienda y admin en navegador; revisar cualquier imagen antigua que aún dé 404. No mover ni borrar blobs.
- [ ] Verificar manualmente el flujo completo local tras reiniciar `bin/dev`: tienda en `localhost:5173`, API proxy, login, imágenes, Action Cable y `/admin`.

### Despliegue Render
- [x] Preparar `render.monolith.yaml` aislado con un Web Service Rails que construye React desde la raíz y disco persistente para Active Storage; conservar intactos `render.yaml` y los recursos actuales.
- [x] Documentar planes, variables, validación y migración segura de base de datos e imágenes en `docs/DEPLOYMENT.md`.
- [x] Excluir uploads, logs, temporales y el enlace local de `/storage` del contexto Docker de producción.
- [ ] Crear los recursos en Render después de revisar y aprobar los cargos de Web Service, PostgreSQL, Key Value y disco.
- [ ] Migrar y verificar una copia de PostgreSQL y Active Storage antes de mover el dominio o tráfico; mantener disponible el servicio anterior para rollback.

### Testing Improvements
- [ ] Run `bin/ci` as standard pre-push gate
- [x] Add request specs for CartItems edge cases (empty cart, variant stock, quantities)
- [x] Add mutation tests for order state machine (transitions, stock restoration, status mapping)

### Frontend Polish
- [x] Optimize bundle size — code split by route (React.lazy), main bundle 516KB→79KB gzipped
- [x] Add React Error Boundaries for graceful degradation
- [x] Fix Framer Motion animations (scale bug, double animation, layout perf, AnimatePresence)
- [x] Optimize 3D viewer (lazy load on click, isolated chunk)
- [x] Improve loading skeletons on Gallery/ProductDetail
- [x] Volver al inicio de la página al cambiar de ruta en la tienda (incluye abrir productos e iniciar sesión).
- [ ] Accessibility audit (ARIA labels, focus management)

### Backend Hardening
- [x] Add request logging correlation IDs (X-Request-Id header + JSON logs)
- [ ] Review and tune Rack::Attack thresholds for production

---

## Phase Roadmap

### Phase 1 - Production Readiness (2-3 weeks)
**Goal:** Deployable to staging with confidence

| Task | Status | Notes |
|------|--------|-------|
| Environment configs (staging/production) | ⬜ | `.env.production` templates in `server/.env.example` |
| Database migration strategy | ✅ | `rails db:migrate` works clean |
| Asset compilation (ActiveAdmin CSS) | ✅ | `npm run build:css` in server/ |
| Health check endpoint | ✅ | `/api/v1/health` with DB check, version info, timestamp |
| Structured logging (JSON) | ✅ | JSON formatter in production with request context tags |
| Error tracking (Sentry) | ✅ | `sentry-ruby` + `sentry-rails` (backend), `@sentry/react` (frontend) with replay |
| CDN for Active Storage | ⬜ | Configure CloudFront/S3 |
| SSL/TLS termination | ⬜ | Handled by platform (Heroku/Railway/Render) |
| **Rack::Attack hardening** | ✅ | Login 5/min, signup 3/10min, cart 30/min, checkout 10/5min |
| **Security headers (CSP, COOP, CORP)** | ✅ | Frame-ancestors:none, strict referrer-policy |
| **File upload validation** | ✅ | Images <5MB, 3D <15MB, type checking |
| **XSS sanitization** | ✅ | Reviews sanitized with SafeListSanitizer |
| **Idempotency keys (webhooks)** | ✅ | `webhook_events` table with unique constraint, claim/release pattern |
| **Composite DB indexes** | ✅ | orders(user_id, status), orders(user_id, created_at), cart_items(user_id, product_id, variant_id) |
| **Error tracking (Sentry)** | ✅ | `sentry-ruby` + `sentry-rails` (backend), `@sentry/react` (frontend) with replay |
| **E2E checkout test** | ✅ | Full flow: cart → checkout → webhook → order status (3 specs) |
| **3D viewer optimization** | ✅ | React.lazy + isolated chunk (273KB gz, loads only on user click) |

### Phase 2 - Operational Excellence (ongoing)
**Goal:** Reduce manual ops, improve observability

| Task | Status | Notes |
|------|--------|-------|
| Admin dashboard metrics (orders/day, revenue) | ⬜ | ActiveAdmin dashboard customization |
| Automated stock alerts | ⬜ | Sidekiq cron + ActionMailer |
| Order export (CSV/Excel) | ⬜ | ActiveAdmin batch action |
| Customer communication templates | ⬜ | Order confirmation, shipped, delivered |
| Refund flow (admin-initiated) | ⬜ | Wompi void + stock restore |

### Phase 3 - Growth Features (backlog)
**Goal:** Business value additions

| Feature | Status | Notes |
|---------|--------|-------|
| Wishlist / favorites | ⬜ | New polymorphic `Favorite` model |
| Product reviews (public) | ✅ | Model exists, needs frontend |
| Discount codes / coupons | ⬜ | New `Promotion` model + checkout integration |
| Guest checkout | ⬜ | Optional email capture, link to account later |
| Email marketing integration | ⬜ | MailerLite / Brevo webhook |
| Analytics events (GA4/PostHog) | ⬜ | Frontend event layer + backend sync |

---

## Known Technical Debt

| Area | Issue | Priority |
|------|-------|----------|
| **Frontend bundle** | ~~516KB gzipped single chunk~~ → 79KB main + lazy pages | ✅ Resolved |
| **CartContext** | setState in useEffect warnings (eslint disabled) | Low - refactor to useReducer |
| **Wompi fake mode** | Hardcoded test keys in checkout_builder | Low - use env vars only |
| **Action Cable** | No connection recovery logging | Low - add reconnect attempts counter |
| **Admin CSS** | Tailwind + ActiveAdmin asset pipeline friction | Medium - consider ViewComponent migration |
| **Rate limiting** | Only IP-based, no user-ID based for auth endpoints | Medium - add user-based limits |

---

## Commands Reference

```bash
# Setup (run once)
bin/setup

# Development (Vite HMR + Rails API)
bin/dev

# Backend only
cd server && bin/rails s

# Frontend only
cd house && npm run dev

# Full CI locally
bin/ci

# Backend tests
cd server && bundle exec rspec

# Backend lint + security
cd server && bundle exec rubocop && bundle exec brakeman

# Frontend lint + build
cd house && npm run lint && npm run build

# Database
cd server && rails db:migrate && rails db:seed

# Production deploy
# Follow docs/DEPLOYMENT.md; Rails image serves the compiled React storefront.
```

---

## Environment Variables

### Backend (`server/.env`)
```bash
# Required
DATABASE_URL=postgresql://...
DEVISE_JWT_SECRET_KEY=...  # Solo para tokens de ActionCable
WOMPI_PUBLIC_KEY=pub_...
WOMPI_INTEGRITY_KEY=...
WOMPI_EVENT_SECRET=...
WOMPI_FAKE_MODE=true  # local dev

# Optional
FRONTEND_URL=http://localhost:5173
RAILS_LOG_LEVEL=debug
```

### Frontend (`house/.env`)
```bash
# Optional in Docker development; local bin/dev defaults to 127.0.0.1:3000
VITE_PROXY_TARGET=http://backend:3000
```

---

## Documentation References

- `docs/DEPLOYMENT.md` - Production deployment checklist
- `docs/api-validation-and-errors.md` - API error codes and validation rules
- `AGENTS.md` - Repository guidelines for AI agents
- `README.md` - Project overview and quick start

---

*Last updated: 2026-11-20*
*Recent validation: frontend lint/build, Rails route syntax, and Docker Compose configuration pass; full local browser flow remains pending.*
*Security hardening: Rack::Attack, CSP, file validation, XSS sanitization, Stimulus fix, webhook idempotency, Sentry error tracking, correlation IDs*
