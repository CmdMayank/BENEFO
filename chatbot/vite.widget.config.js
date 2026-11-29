import { resolve } from 'node:path';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

/**
 * Independent library build configuration for embedding SchemeSahayakWidget
 * into another React application without bundling the standalone demo shell.
 */
export default defineConfig({
  plugins: [react()],
  publicDir: false,
  build: {
    outDir: 'dist-widget',
    emptyOutDir: true,
    lib: {
      entry: resolve(import.meta.dirname, 'src/index.js'),
      name: 'SchemeSahayakWidget',
      formats: ['es', 'cjs'],
      fileName: (format) =>
        format === 'es'
          ? 'scheme-sahayak-widget.js'
          : 'scheme-sahayak-widget.cjs',
      cssFileName: 'scheme-sahayak-widget',
    },
    rollupOptions: {
      external: ['react', 'react-dom', 'react/jsx-runtime'],
      output: {
        exports: 'named',
        globals: {
          react: 'React',
          'react-dom': 'ReactDOM',
        },
      },
    },
  },
});
