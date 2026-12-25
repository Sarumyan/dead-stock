/* Proof that the database opens from one HTML file on disk: npx vite build -c demo/db.vite.ts, then open dist/db/db.html. */
import { openOffice } from '../src/db/engine';

const began = performance.now();
const out = document.getElementById('out')!;
openOffice().then((office) => {
  const opened = Math.round(performance.now() - began);
  const ask = (sql: string) => {
    const t = performance.now();
    const r = office.run(sql);
    const ms = Math.round(performance.now() - t);
    return `${sql}\n  ${ms} ms: ${r.ok ? JSON.stringify(r.result.rows.slice(0, 6)) : r.message}`;
  };
  out.textContent = [
    `${location.protocol} opened in ${opened} ms`,
    ask('SELECT order_no, SUM(kg_in - kg_out) AS goods FROM weighbridge GROUP BY order_no HAVING goods < 40'),
    ask('SELECT LEFT(name, 6), desk FROM staff'),
    ask('SELECT COUNT(*) FROM orders, weighbridge, payments, expenses'),
    ask('DROP TABLE orders'),
  ].join('\n\n');
  document.title = 'ready';
}, (e: unknown) => { out.textContent = `FAILED ${String(e)}`; document.title = 'failed'; });
