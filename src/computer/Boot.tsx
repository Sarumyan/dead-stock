import { useEffect, useRef, useState } from 'preact/hooks';
import { BOOT } from '../story/machine';
import { backToEditor, booted, calm } from './screen';

/** Lines between blank lines belong together. Only the name of the firm keeps a line to itself; the screen breaks the rest. */
const parts = BOOT.reduce<{ line: string; i: number }[][]>((all, line, i) => {
  if (!line) all.push([]); else all[all.length - 1].push({ line, i });
  return all;
}, [[]]);

export function Boot() {
  const [n, setN] = useState(calm() ? BOOT.length : 0);
  const root = useRef<HTMLDivElement>(null);
  const begin = () => { booted.value = true; backToEditor(); };

  useEffect(() => {
    if (n >= BOOT.length) return;
    const t = setTimeout(() => setN(n + 1), n === 0 ? 350 : BOOT[n - 1] ? 150 : 60);
    return () => clearTimeout(t);
  }, [n]);
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (['Shift', 'Control', 'Alt', 'Meta', 'Tab', 'Escape', 'F5', 'F11', 'F12'].includes(e.key)) return;
      const a = document.activeElement;
      if (a && a !== document.body && !root.current?.contains(a)) return;
      e.preventDefault();
      begin();
    };
    addEventListener('keydown', key);
    return () => removeEventListener('keydown', key);
  }, []);

  return (
    <div class="dc-boot" ref={root} onClick={begin}>
      <div class="dc-boottext">
        {parts.map((p, k) => <p key={k}>{p.map(({ line, i }) => <span key={i} class={i < n ? '' : 'is-off'}>{line} </span>)}</p>)}
      </div>
      <button type="button" class="dc-btn dc-btn-main">Begin</button>
    </div>
  );
}
