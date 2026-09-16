import react from '@vitejs/plugin-react';

export default {
  plugins: [react()],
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
