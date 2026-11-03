import react from '@vitejs/plugin-react';
import os from 'node:os';
import path from 'node:path';

export default {
  plugins: [react()],
  cacheDir: path.join(os.tmpdir(), 'prestacao-servicos-vite'),
  server: {
    host: '0.0.0.0',
    port: 4173,
    strictPort: false,
    watch: {
      usePolling: true,
      interval: 300
    }
  },
  preview: {
    host: '0.0.0.0',
    port: 4174,
    strictPort: false
  },
  build: {
    outDir: 'build',
    emptyOutDir: true
  }
};
