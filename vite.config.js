import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Vite config: React fast refresh, and /api requests forwarded to the local server (server/index.js).
export default defineConfig({
  plugins: [react()],
  // '@/…' in an import means src/… (jsconfig.json tells the same to the editor).
  resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
  server: {
    proxy: {
      '/api': 'http://localhost:8787',
    },
  },
});
