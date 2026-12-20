import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Vite config: React fast refresh, and /api requests forwarded to the live route server.
export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      '/api': 'http://localhost:8787',
    },
  },
});
