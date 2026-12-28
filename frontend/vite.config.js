import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Vite config:
// When your React code calls fetch('/api/jobs'), Vite automatically forwards
// it to your Node.js Express server running on http://localhost:5000.
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      '/api': {
        target: 'http://127.0.0.1:5001',
        changeOrigin: true,
      },
    },
  },
});
