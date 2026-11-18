import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// API адрес можно переопределить: BUG_DESK_API=http://127.0.0.1:3002 npm run dev
const apiTarget = process.env.BUG_DESK_API ?? 'http://127.0.0.1:3001';

export default defineConfig({
  plugins: [react()],
  server: {
    host: '127.0.0.1',
    port: 5173,
    proxy: {
      '/api': { target: apiTarget, changeOrigin: true },
    },
  },
  preview: {
    proxy: {
      '/api': { target: apiTarget, changeOrigin: true },
    },
  },
});
