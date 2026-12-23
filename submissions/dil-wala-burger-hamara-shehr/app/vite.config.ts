import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

const api = `http://localhost:${process.env.PORT || 4000}`;

export default defineConfig({
  root: 'client',
  plugins: [react(), tailwindcss()],
  server: { port: 5173, proxy: { '/api': api, '/uploads': api } },
  build: { outDir: '../dist', emptyOutDir: true, chunkSizeWarningLimit: 600 },
});
