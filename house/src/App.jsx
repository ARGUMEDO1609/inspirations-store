import React, { useMemo, useState, useEffect, Suspense, lazy } from 'react';
import { Routes, Route, Link, useLocation } from 'react-router-dom';
import { ShoppingCart, User, LogOut, Loader2, X } from 'lucide-react';
import { useAuth } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';
import { useToast } from './context/ToastContext';
import { NetworkStatusProvider } from './context/NetworkStatusContext';
import { useNetworkStatus } from './context/NetworkStatusContext';
import { CartNotificationProvider } from './context/CartNotificationContext';
import CartNotificationList from './components/CartNotificationList';
import ErrorBoundary from './components/ErrorBoundary';
import {
  CartCountProvider,
  useCartCount
} from './context/CartCountContext';
import useActionCable from './api/useActionCable';
import { getClientInstanceId } from './api/axios';
import { useCartNotification } from './context/CartNotificationContext';

const Login = lazy(() => import('./pages/Login'));
const Signup = lazy(() => import('./pages/Signup'));
const Gallery = lazy(() => import('./pages/Gallery'));
const Cart = lazy(() => import('./pages/Cart'));
const ProductDetail = lazy(() => import('./pages/ProductDetail'));
const Profile = lazy(() => import('./pages/Profile'));
const Orders = lazy(() => import('./pages/Orders'));
const PaymentResult = lazy(() => import('./pages/PaymentResult'));

const ScrollToTop = () => {
  const { pathname } = useLocation();

  useEffect(() => {
    const root = document.documentElement;
    const previousScrollBehavior = root.style.scrollBehavior;
    root.style.scrollBehavior = 'auto';
    window.scrollTo(0, 0);
    root.style.scrollBehavior = previousScrollBehavior;
  }, [pathname]);

  return null;
};

const NotificationListener = ({ children }) => {
  const { toast } = useToast();
  const { user } = useAuth();
  const { notifyCart } = useCartNotification();

  const storeHandlers = useMemo(
    () => ({
      PRODUCT_CHANGE: (data) => {
        if (data.action === 'create') {
          toast({
            title: 'Nueva pieza',
            message: `Llegó ${data.product.attributes.title} a la colección.`,
            type: 'info'
          });
        }
      }
    }),
    [toast]
  );

  useActionCable('StoreChannel', storeHandlers, Boolean(user));

  const orderHandlers = useMemo(
    () => ({
      ORDER_STATUS_UPDATE: (data) => {
        if (!user) return;
        toast({
          title: 'Pedido actualizado',
          message: `Tu pedido #${data.order_id} ahora está ${data.status.toUpperCase()}.`,
          type: data.status === 'paid' ? 'success' : data.status === 'cancelled' ? 'error' : 'info'
        });
      }
    }),
    [toast, user]
  );

  useActionCable({ channel: 'OrderChannel' }, orderHandlers, Boolean(user));

  const cartHandlers = useMemo(
    () => ({
      CART_UPDATED: (data) => {
        if (!user || data.source_client_id === getClientInstanceId()) return;

        const messages = {
          created: 'Tu carrito se actualizó desde otra pestaña o sesión.',
          updated: 'La cantidad de piezas cambió en otra pestaña o sesión.',
          removed: 'Una pieza fue removida del carrito en otra pestaña o sesión.',
          cleared: 'El carrito fue vaciado en otra pestaña o sesión.',
          checked_out: 'El carrito cambió porque se completó un checkout en otra pestaña o sesión.'
        };

        notifyCart(messages[data.action] || 'El carrito cambió en otra pestaña o sesión.', 'info');
      }
    }),
    [notifyCart, user]
  );

  useActionCable({ channel: 'CartChannel' }, cartHandlers, Boolean(user));

  return children;
};

const NetworkBanner = () => {
  const { isOnline, globalError, clearError } = useNetworkStatus();
  const offlineMessage = 'Sin conexión. Verifica tu red para continuar.';

  if (isOnline && !globalError) {
    return null;
  }

  const statusClasses = isOnline
    ? 'border-b border-amber-300/40 bg-amber-500/10 text-amber-200'
    : 'border-b border-rose-500/40 bg-rose-500/10 text-rose-200';
  const message = isOnline ? globalError : offlineMessage;

  return (
    <div
      className={`flex items-center justify-between gap-3 px-4 py-2 text-[10px] font-semibold uppercase tracking-[0.25em] ${statusClasses} lg:px-6`}
    >
      <span className="flex-1 text-left">
        {message || 'Ocurrió un error inesperado. Reintenta más tarde.'}
      </span>
      {isOnline && globalError && (
        <button
          onClick={clearError}
          className="rounded-full border border-white/30 px-2 py-1 text-[11px] uppercase tracking-[0.28em] transition hover:border-white"
        >
          <X size={14} />
        </button>
      )}
    </div>
  );
};

const CartLink = ({ className = '', ariaLabel = 'Abrir carrito' }) => {
  const { cartCount } = useCartCount();

  return (
    <Link to="/cart" aria-label={ariaLabel} className={`relative inline-flex items-center justify-center ${className}`}>
      <ShoppingCart size={18} />
      {cartCount > 0 && (
        <span className="absolute -top-1 -right-2 flex h-5 w-5 items-center justify-center rounded-full bg-[var(--danger)] text-[var(--ink)] text-[10px] font-semibold">
          {cartCount}
        </span>
      )}
    </Link>
  );
};

const Navbar = () => {
  const { user, logout } = useAuth();
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  return (
    <header
      className={`sticky top-0 z-50 border-b border-[var(--border-strong)] backdrop-blur-2xl transition-colors duration-300 ${
        scrolled
          ? 'bg-[rgba(251,245,238,0.48)]'
          : 'bg-[rgba(251,245,238,0.88)]'
      }`}
    >
      <div className="mx-auto flex max-w-7xl flex-col gap-4 px-4 py-4 sm:px-6 lg:flex-row lg:items-center lg:justify-between lg:px-8">
        <div className="flex items-center justify-between gap-4">
          <Link to="/" className="flex flex-col leading-none transition hover:opacity-85">
            <span className="font-display text-[2rem] tracking-[0.18em] text-[var(--text-primary)] sm:text-[2.35rem]">Inspiration</span>
            <span className="mt-1 text-[10px] uppercase tracking-[0.42em] text-[var(--text-muted)]">Store</span>
          </Link>

          <CartLink className="h-11 w-11 rounded-full border border-[var(--border-soft)] bg-[var(--surface-2)] text-[var(--text-primary)] transition hover:border-[var(--accent)] hover:text-[var(--accent)] lg:hidden" />
        </div>

        <div className="flex flex-wrap items-center gap-3 sm:gap-4 lg:justify-end">
          <nav className="order-2 flex w-full flex-wrap items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.22em] text-[var(--text-muted)] sm:gap-3 lg:order-1 lg:w-auto">
            <Link to="/" className="rounded-full px-4 py-2 transition hover:bg-[var(--surface-2)] hover:text-[var(--text-primary)]">
              Colección
            </Link>
            {user && (
              <>
                <Link to="/orders" className="rounded-full px-4 py-2 transition hover:bg-[var(--surface-2)] hover:text-[var(--text-primary)]">
                  Pedidos
                </Link>
                <Link to="/profile" className="rounded-full px-4 py-2 transition hover:bg-[var(--surface-2)] hover:text-[var(--text-primary)]">
                  Perfil
                </Link>
              </>
            )}
          </nav>

          <div className="order-1 flex items-center gap-2 sm:gap-3 lg:order-2">
            <CartLink className="hidden h-11 w-11 rounded-full border border-[var(--border-soft)] bg-[var(--surface-2)] text-[var(--text-primary)] transition hover:border-[var(--accent)] hover:text-[var(--accent)] lg:inline-flex" />

            {user ? (
              <>
                <div className="hidden items-center gap-3 rounded-full border border-[var(--border-soft)] bg-[var(--surface-2)] px-3 py-2 sm:flex">
                  <div className="flex h-8 w-8 items-center justify-center rounded-full bg-[var(--surface-3)] text-[var(--accent)]">
                    <User size={15} />
                  </div>
                  <span className="max-w-[10rem] truncate text-xs font-semibold uppercase tracking-[0.16em] text-[var(--text-primary)]">{user.name}</span>
                </div>
                <button
                  onClick={logout}
                  className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-[var(--border-soft)] bg-transparent text-[var(--text-muted)] transition hover:border-[var(--danger)] hover:text-[var(--danger)]"
                  aria-label="Cerrar sesión"
                >
                  <LogOut size={18} />
                </button>
              </>
            ) : (
              <>
                <Link
                  to="/login"
                  className="rounded-full px-4 py-2 text-[11px] font-semibold uppercase tracking-[0.22em] text-[var(--text-muted)] transition hover:bg-[var(--surface-2)] hover:text-[var(--text-primary)] sm:px-5 sm:py-3"
                >
                  Entrar
                </Link>
                <Link
                  to="/signup"
                  className="rounded-full border border-[var(--accent)] bg-[var(--accent)] px-4 py-2 text-[11px] font-semibold uppercase tracking-[0.22em] text-[var(--ink)] transition hover:translate-y-[-1px] hover:bg-[var(--accent-strong)] sm:px-5 sm:py-3"
                >
                  Crear cuenta
                </Link>
              </>
            )}
          </div>
        </div>
      </div>
    </header>
  );
};

const SupportBar = () => (
  <div className="border-b border-[var(--border-soft)] bg-[rgba(255,255,255,0.34)]">
    <div className="mx-auto flex max-w-7xl flex-col gap-3 px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
      <div className="space-y-1">
        <p className="text-[11px] font-semibold uppercase tracking-[0.25em] text-[var(--text-muted)]">Soporte rápido</p>
        <p className="text-sm text-[var(--text-secondary)]">Respuestas directas por correo, llamada o WhatsApp.</p>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <a
          href="https://wa.me/573022069265?text=Hola%2C%20necesito%20ayuda%20con%20mi%20pedido"
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center justify-center rounded-full bg-[var(--accent)] px-4 py-2 text-[11px] font-semibold uppercase tracking-[0.22em] text-[var(--ink)] transition hover:bg-[var(--accent-strong)]"
        >
          Abrir WhatsApp
        </a>
        <a
          href="mailto:noslenque931@gmail.com"
          className="inline-flex items-center justify-center rounded-full border border-[var(--border-soft)] bg-[rgba(255,255,255,0.4)] px-4 py-2 text-[11px] font-semibold uppercase tracking-[0.22em] text-[var(--text-primary)] transition hover:border-[var(--accent)] hover:text-[var(--accent)]"
        >
          Enviar correo
        </a>
        <a
          href="tel:+573022069265"
          className="inline-flex items-center justify-center rounded-full border border-[var(--border-soft)] bg-[rgba(255,255,255,0.4)] px-4 py-2 text-[11px] font-semibold uppercase tracking-[0.22em] text-[var(--text-primary)] transition hover:border-[var(--accent)] hover:text-[var(--accent)]"
        >
          Llamar
        </a>
      </div>
    </div>
  </div>
);

const Footer = () => (
  <footer id="seleccion-con-proposito" className="mt-24 scroll-mt-28 border-t border-[var(--border-strong)] bg-[var(--bg-elevated)] py-14 sm:mt-32 sm:py-20">
    <div className="mx-auto grid max-w-7xl gap-10 px-4 sm:px-6 lg:grid-cols-[1.35fr_1fr_1fr] lg:px-8">
      <div>
        <p className="text-[10px] uppercase tracking-[0.4em] text-[var(--text-muted)]">Inspiration Store</p>
        <h2 className="mt-3 max-w-md font-display text-4xl leading-none tracking-[0.04em] text-[var(--text-primary)] sm:text-5xl">
         Cada pieza elegida por algo más que verse bien
        </h2>
      </div>
      <div>
        <p className="text-[10px] uppercase tracking-[0.3em] text-[var(--text-muted)]">Explora</p>
        <div className="mt-4 flex flex-col gap-3 text-sm text-[var(--text-secondary)]">
          <a href="/#coleccion-semanal" className="transition hover:text-[var(--accent)]">Colección semanal</a>
          <a href="/#piezas-destacadas" className="transition hover:text-[var(--accent)]">Piezas destacadas</a>
         
        </div>
      </div>
      <div>
        <p className="text-[10px] uppercase tracking-[0.3em] text-[var(--text-muted)]">Soporte</p>
        <div className="mt-4 flex flex-col gap-3 text-sm text-[var(--text-secondary)]">
          <a href="mailto:noslenque931@gmail.com" className="transition hover:text-[var(--accent)]">noslenque931@gmail.com</a>
          <a href="tel:+573022069265" className="transition hover:text-[var(--accent)]">302 206 9265</a>
          <a
            href="https://wa.me/573022069265?text=Hola%2C%20necesito%20ayuda%20con%20mi%20pedido"
            target="_blank"
            rel="noreferrer"
            className="transition hover:text-[var(--accent)]"
          >
            WhatsApp de soporte
          </a>
        </div>
      </div>
    </div>
    <div className="mx-auto mt-10 max-w-7xl border-t border-[var(--border-soft)] px-4 pt-6 sm:px-6 lg:px-8">
      <p className="text-center text-[11px] uppercase tracking-[0.22em] text-[var(--text-muted)]">
        &copy; {new Date().getFullYear()} Inspiration Store. Todos los derechos reservados.
      </p>
    </div>
  </footer>
);

const App = () => {
  const { loading } = useAuth();

  return (
    <NetworkStatusProvider>
      <ScrollToTop />
      <CartCountProvider>
        <CartNotificationProvider>
          <ToastProvider>
            <NotificationListener>
              <CartNotificationList />
              <div className="min-h-screen bg-[radial-gradient(circle_at_top,var(--glow),transparent_38%),linear-gradient(180deg,#fbf5ee,#f1e7db)] text-[var(--text-primary)] selection:bg-[var(--accent)]/30 selection:text-[var(--text-primary)]">
                <NetworkBanner />
                <SupportBar />
                {loading ? (
                  <div className="flex min-h-[70vh] items-center justify-center py-28">
                    <Loader2 className="h-12 w-12 animate-spin text-[var(--accent)]" />
                  </div>
                ) : (
                  <>
                    <Navbar />
                    <main className="mx-auto max-w-7xl px-4 pb-24 sm:px-6 lg:px-8 lg:pb-32">
                      <ErrorBoundary>
                        <Suspense
                          fallback={
                            <div className="flex min-h-[70vh] items-center justify-center py-28">
                              <Loader2 className="h-12 w-12 animate-spin text-[var(--accent)]" />
                            </div>
                          }
                        >
                          <Routes>
                            <Route path="/" element={<Gallery />} />
                            <Route path="/product/:id" element={<ProductDetail />} />
                            <Route path="/cart" element={<Cart />} />
                            <Route path="/profile" element={<Profile />} />
                            <Route path="/orders" element={<Orders />} />
                            <Route path="/payment/success" element={<PaymentResult variant="success" />} />
                            <Route path="/payment/failure" element={<PaymentResult variant="failure" />} />
                            <Route path="/payment/pending" element={<PaymentResult variant="pending" />} />
                            <Route path="/payment/result" element={<PaymentResult />} />
                            <Route path="/login" element={<Login />} />
                            <Route path="/signup" element={<Signup />} />
                          </Routes>
                        </Suspense>
                      </ErrorBoundary>
                    </main>
                    <Footer />
                  </>
                )}
              </div>
            </NotificationListener>
          </ToastProvider>
        </CartNotificationProvider>
      </CartCountProvider>
    </NetworkStatusProvider>
  );
};

export default App;
