import { defineConfig } from 'vite';

const host = process.env.VITE_PREVIEW_HOST || '';

export default defineConfig({
  server: {
    host: '0.0.0.0',
    port: 3000,
    strictPort: true,
    allowedHosts: host ? [host] : [],
    hmr: { clientPort: 443, protocol: 'wss' },
  },
  build: {
    target: 'es2020',
    chunkSizeWarningLimit: 2000,
  },
});
