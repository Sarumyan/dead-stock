import { defineConfig } from 'vite';
import { viteSingleFile } from 'vite-plugin-singlefile';
export default defineConfig({
  root: 'demo', plugins: [viteSingleFile()],
  build: { outDir: '../dist/db', emptyOutDir: true, target: 'es2022', assetsInlineLimit: 100_000_000, rollupOptions: { input: 'demo/db.html' } },
});
