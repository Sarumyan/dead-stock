// Dev server for the papers demo, with its own cache so that the owners' servers do not disturb each other:
// npx vite --config demo/papers.vite.ts --bypass-lock
import { defineConfig } from 'vite';
import preact from '@preact/preset-vite';
export default defineConfig({ plugins: [preact()], cacheDir: 'node_modules/.vite-papers', server: { port: 5202, strictPort: true, hmr: false } });
