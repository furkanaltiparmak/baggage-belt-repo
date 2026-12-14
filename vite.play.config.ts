import { defineConfig } from 'vite';

// The admin panel's play-test page (play.html + src/play.ts): one level, nothing saved or sent.
// Built into the server folder and served behind the panel login at /play/.
export default defineConfig({
  base: '/play/',
  define: { __APP_VERSION__: JSON.stringify('panel-test'), __APP_BUILDS__: JSON.stringify({ ios: null, android: null }) },
  build: {
    target: 'es2020',
    outDir: 'server/railway/play',
    emptyOutDir: true,
    chunkSizeWarningLimit: 2000,
    rollupOptions: { input: 'play.html' },
  },
});
