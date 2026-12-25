// Screenshots of the papers demo: node demo/papers-shots.mjs [ids|desk] [scale]
import { chromium } from 'playwright';
import { mkdirSync } from 'node:fs';
const [, , what = 'desk', scale = '1'] = process.argv; mkdirSync('shots/papers', { recursive: true });
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
const p = await b.newPage({ viewport: { width: 2060, height: 1400 }, deviceScaleFactor: +scale });
p.on('pageerror', (e) => console.log('ERROR', e.message)); p.on('console', (m) => m.type() === 'error' && console.log('CONSOLE', m.text()));
await p.goto('http://localhost:5202/demo/papers.html', { waitUntil: 'networkidle' }); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(400);
if (what === 'desk') await p.locator('#desk').screenshot({ path: 'shots/papers/desk.png' });
else for (const id of what === 'all' ? await p.locator('section[id]').evaluateAll((s) => s.map((x) => x.id)) : what.split(',')) await p.locator(id.includes('-') ? `[id="${id}"]` : `#${id} .row`).screenshot({ path: `shots/papers/${id}.png` });
// Anything that runs out of its sheet?
console.log((await p.evaluate(() => [...document.querySelectorAll('.pp')].flatMap((a) => { const r = a.getBoundingClientRect(); return [...a.querySelectorAll('.pp-ink p, .pp-ink h1, .pp-ink dd, .pp-ink td, .pp-ink h2')].filter((e) => { const q = e.getBoundingClientRect(); return !e.classList.contains('pp-sr') && q.width && (q.right > r.right + 1 || q.bottom > r.bottom + 1 || q.left < r.left - 1) && !e.closest('.pp-scale') && r.width > 300; }).map((e) => a.className + ': ' + e.textContent.slice(0, 40)); }))).join('\n') || 'nothing overflows');
await b.close();
