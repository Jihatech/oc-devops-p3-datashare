import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Le front proxifie /api vers le back-end NestJS (port 3001) en développement.
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      '/api': {
        target: process.env.VITE_PROXY_TARGET || 'http://localhost:3001',
        changeOrigin: true,
      },
    },
  },
  build: {
    outDir: 'build',
    sourcemap: false,
  },
});
