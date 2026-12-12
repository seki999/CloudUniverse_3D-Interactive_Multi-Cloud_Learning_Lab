import { defineConfig } from 'vite';
import vue from '@vitejs/plugin-vue';
import { fileURLToPath, URL } from 'node:url';

export default defineConfig(({ mode }) => {
  // Support GitHub Pages sub-path deployment via VITE_BASE_PATH or relative base
  const base = process.env.VITE_BASE_PATH || (mode === 'production' ? './' : '/');

  return {
    base,
    plugins: [vue()],
    resolve: {
      alias: {
        '@': fileURLToPath(new URL('./src', import.meta.url)),
      },
    },
    build: {
      target: 'es2020',
      sourcemap: false,
      rollupOptions: {
        output: {
          manualChunks: {
            three: ['three'],
            vue: ['vue', 'vue-router', 'pinia'],
          },
        },
      },
    },
    test: {
      environment: 'jsdom',
      globals: true,
      include: ['tests/unit/**/*.spec.ts'],
      exclude: ['tests/e2e/**'],
    },
  };
});
