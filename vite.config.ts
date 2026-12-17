import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

const bitjitaProxy = {
  '/api/bitjita': {
    target: 'https://bitjita.com',
    changeOrigin: true,
    rewrite: (p: string) => p.replace(/^\/api\/bitjita/, '/api'),
    headers: {
      'User-Agent': 'BitCraftMaterialsCalculator/1.0',
    },
  },
};

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    port: 5173,
    proxy: bitjitaProxy,
  },
  preview: {
    proxy: bitjitaProxy,
  },
});
