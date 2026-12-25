/* Own dev server with its own cache, so that it does not disturb the others: npx vite -c demo/computer.vite.ts */
import { fileURLToPath } from 'node:url';
import { mergeConfig } from 'vite';
import base from '../vite.config.ts';
export default mergeConfig(base, {
  root: fileURLToPath(new URL('..', import.meta.url)),
  cacheDir: 'node_modules/.vite-computer',
  server: { port: 5203, strictPort: true },
});
