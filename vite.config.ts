import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// BASE_PATH: "/menti-dunyalari/" on GitHub Pages (github.io address), "/" when run locally.
const base = process.env.BASE_PATH || '/';

export default defineConfig({
  base,
  plugins: [react()],
  build: { outDir: 'dist', chunkSizeWarningLimit: 1600 },
  preview: { port: Number(process.env.PORT) || 4190 },
});
