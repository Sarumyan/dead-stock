/* Usage: npx vite --port 5205 & node demo/sound-measure.mjs [table] [pictures] [places] [harmony] */
import { chromium } from 'playwright';
import { writeFileSync, mkdirSync } from 'node:fs';
const want = process.argv.slice(2), all = want.length === 0;
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome' }), p = await b.newPage();
p.on('pageerror', (e) => console.log('ERROR', e.message)); p.on('console', (m) => m.type() !== 'debug' && console.log(m.text()));
await p.goto('http://localhost:5205/demo/sound-measure.html'); await p.waitForFunction(() => window.api);
mkdirSync('shots', { recursive: true });
const save = (n, url) => writeFileSync(`shots/sound-${n}.png`, Buffer.from(url.split(',')[1], 'base64'));
if (all || want.includes('table')) for (const n of await p.evaluate(() => api.names)) { const r = await p.evaluate((n) => api.measure(n), n); console.log(Object.entries(r).map(([k, v]) => k === 'name' ? String(v).padEnd(12) : `${k} ${v}`.padEnd(k.length + 7)).join('')); }
if (all || want.includes('harmony')) console.log(JSON.stringify(await p.evaluate(() => api.harmony()), null, 1));
if (all || want.includes('pictures')) {
  for (const [n, t] of [['tubeWhoosh', 1], ['tubeThump', 1], ['stampYes', 1], ['paper', 3], ['pen', 1], ['bark', 1], ['floppy', 1], ['lampOn', 2], ['key', 3], ['reward', 1]]) save(n, await p.evaluate(([n, t]) => api.picture(n, t), [n, t]));
  const a = await p.evaluate(() => api.arrival()); save('arrival', a.url); console.log('arrival peak', a.peak.toFixed(1));
}
if (all || want.includes('places')) for (const [w, s, off] of [['office', 240, 0], ['radio', 150, 0], ['radio', 12, 0], ['office', 20, 14], ['radio', 20, 14]]) { const r = await p.evaluate(([w, s, off]) => api.place(w, s, off || undefined), [w, s, off]); save(`${w}-${s}`, r.url); delete r.url; console.log(w, s, 's', JSON.stringify(r)); }
await b.close();
