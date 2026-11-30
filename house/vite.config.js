import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  const { VITE_PROXY_TARGET, VITE_ASSET_BASE } = loadEnv(mode, '.', 'VITE_')
  const proxyTarget = VITE_PROXY_TARGET || 'http://127.0.0.1:3000'
  const assetBase = VITE_ASSET_BASE || (mode === 'production' ? '/storefront/' : '/')

  return {
    // Rails defaults to /storefront/; standalone hosts such as Vercel set VITE_ASSET_BASE=/.
    base: mode === 'production' ? assetBase : '/',
    plugins: [react()],
    server: {
      host: '0.0.0.0',
      port: 5173,
      proxy: {
        '/api': { target: proxyTarget, changeOrigin: true },
        '/cable': { target: proxyTarget, changeOrigin: true, ws: true },
        '/rails': { target: proxyTarget, changeOrigin: true },
        '/assets': { target: proxyTarget, changeOrigin: true },
        '/admin': { target: proxyTarget, changeOrigin: true },
        '/up': { target: proxyTarget, changeOrigin: true },
        '/csp-report': { target: proxyTarget, changeOrigin: true },
      },
    },
  }
})
