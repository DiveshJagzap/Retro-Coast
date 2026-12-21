import { defineConfig } from 'vite';
// base './' keeps the build working on GitHub Pages sub-paths and Netlify alike.
export default defineConfig({
  base: './',
  build: { target: 'es2018', outDir: 'dist', chunkSizeWarningLimit: 900,
    rollupOptions: { output: { manualChunks: { three: ['three'] } } } },
});
