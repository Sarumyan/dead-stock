import { useEffect, useRef, useState } from 'preact/hooks';
import type { TargetedKeyboardEvent } from 'preact';
import '@fontsource/anonymous-pro/latin-700.css';
import './computer.css';
import { act, disk, diskWaiting, getOffice, openPapers, outcome } from '../state';
import { Boot } from './Boot';
import { Editor } from './Editor';
import { Tables } from './Tables';
import { Answer } from './Answer';
import { Manual } from './Manual';
import { CardFile } from './CardFile';
import { Disk, Floppy } from './Disk';
import { attach, backToEditor, booted, editor, broad, closePanel, diskLeft, dismiss, drawer, openCards, openDisk, openManual, panel, papersOut, reply, run, toggleWide, unfold, wants, wishDisk } from './screen';

export { closeWindows, diskHand, diskLeaves, openCards, openDisk, openManual } from './screen';

/** The books are opened by somebody else; wait for them if they are late. */
function useOffice() {
  const [, again] = useState(0);
  const office = getOffice();
  useEffect(() => {
    if (office) return;
    const t = setInterval(() => { if (getOffice()) again((n) => n + 1); }, 100);
    return () => clearInterval(t);
  }, [office]);
  return office;
}

/** Fills its container. The room draws the monitor around it. */
export function Computer() {
  const office = useOffice();
  const root = useRef<HTMLDivElement>(null);
  const hasDisk = disk.value;
  const open = panel.value;
  const ready = booted.value && !!office;
  const said = reply.value && reply.value.of === outcome.value ? reply.value : null;
  const canAttach = !!outcome.value?.ok && wants.value === 'box';

  const keys = (e: TargetedKeyboardEvent<HTMLDivElement> | KeyboardEvent) => {
    if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
    // F5, F6, F11 and F12 stay with the browser: reload, way out, full screen, tools.
    if (/^F([1-4]|[7-9]|10)$/.test(e.key)) e.preventDefault();
    if (!ready || e.repeat) return;
    const toggle = (name: string, f: () => void) => (open === name ? closePanel() : f());
    if (e.key === 'F1') toggle('manual', () => openManual());
    else if (e.key === 'F3') { if (hasDisk) toggle('cards', openCards); }
    else if (open === 'none' && e.key === 'F2') run();
    else if (open === 'none' && e.key === 'F4') toggleWide();
    else if (open === 'none' && e.key === 'F9') attach();
    else if (e.key === 'Escape' && open !== 'none') { e.preventDefault(); if (open !== 'disk' || disk.value) closePanel(); }
  };

  /* The function keys work from anywhere on the desk. Escape does too, once no paper wants it. */
  const far = (e: KeyboardEvent) => {
    const el = root.current;
    if (!el || e.defaultPrevented || el.contains(e.target as Node) || !/^(F[12349]|Escape)$/.test(e.key)) return;
    if (el.closest('[inert]') || getComputedStyle(el).visibility === 'hidden') return;
    if (act.value === 'title' || act.value === 'falseEnding' || openPapers.value.includes('letter')) return;
    if (e.key === 'Escape') {
      if (papersOut.value || !ready) return;
      if (open === 'none') { if (dismiss()) e.preventDefault(); return; }
    }
    if (!ready && office && !e.repeat && !(e.altKey || e.ctrlKey || e.metaKey || e.shiftKey)) {
      if (e.key === 'F1') openManual();
      else if (e.key === 'F2') { booted.value = true; backToEditor(); }
    }
    keys(e);
  };
  /** Somebody types while the focus is nowhere, or on a button of this program: that belongs in the question. */
  const letters = (e: KeyboardEvent) => {
    const el = root.current;
    if (!el || !ready || open !== 'none' || e.defaultPrevented || e.isComposing || e.altKey || e.ctrlKey || e.metaKey || [...e.key].length !== 1) return;
    if (el.closest('[inert]') || getComputedStyle(el).visibility === 'hidden') return;
    if (act.value === 'title' || act.value === 'falseEnding' || openPapers.value.includes('letter')) return;
    const at = document.activeElement;
    const nowhere = !at || at === document.body || at === el;
    const onButton = !!at?.closest('.dc-main') && !at.matches('input, [contenteditable=true]') && e.key !== ' ';
    // The letter itself follows the focus.
    if (nowhere || onButton) editor()?.focus();
  };
  const latest = useRef(far);
  latest.current = (e) => { far(e); letters(e); };
  useEffect(() => {
    const f = (e: KeyboardEvent) => latest.current(e);
    addEventListener('keydown', f);
    return () => removeEventListener('keydown', f);
  }, []);

  const Key = ({ k, label, on, off }: { k: string; label: string; on: () => void; off?: boolean }) => (
    <button type="button" class={`dc-key${label ? '' : ' is-none'}`} disabled={off} onClick={on}><kbd>{k}</kbd><span>{label}</span></button>
  );

  return (
    <div class={`dc${openPapers.value.includes('letter') ? ' is-quiet' : ''}`} ref={root} tabIndex={-1} onKeyDown={keys}>
      {!ready ? <Boot /> : (
        <>
          <div class="dc-main" inert={open !== 'none'}>
            <header class="dc-menu">
              <h1><span>Halvet &amp; Sorn</span> Office records</h1>
              <button type="button" class="dc-drawerbtn" aria-expanded={drawer.value} onClick={() => { drawer.value = !drawer.value; }}>Tables</button>
              <span class="dc-drivea">A: {hasDisk ? 'cards' : 'empty'}</span>
            </header>
            {diskWaiting.value && !diskLeft.value && (
              <div class="dc-waiting" role="status">
                <Floppy /><span>There is a floppy disk on the desk.</span>
                <button type="button" class="dc-btn" onClick={wishDisk}>Put it in drive A:</button>
              </div>
            )}
            <div class={`dc-work${drawer.value ? ' is-drawer' : ''}${broad.value ? ' is-wide' : ''}${said ? ' has-reply' : ''}`}>
              {broad.value && <button type="button" class="dc-strip" aria-expanded={false} aria-label="Tables, open the list" title="Open the list of tables" onClick={unfold}><span>Tables</span></button>}
              <Tables tables={office.tables()} />
              <div class="dc-right">
                <Editor />
                <Answer />
              </div>
            </div>
            {said && (
              <p class={`dc-moll ${said.ok ? 'is-yes' : 'is-no'}`} role="status">
                {/* The sentence itself stands on the form. A telephone does not show both, so there it comes along. */}
                <span class="dc-short"><b>{`B${said.place.slice(1)}`}</b>{!said.ok && ' See the form.'}</span>
                <span class="dc-full"><b>{`Mrs Moll, ${said.place}`}</b> {said.say}</span>
              </p>
            )}
          </div>
          {open !== 'none' && (
            <div class="dc-veil" onPointerDown={(e) => { if (e.target === e.currentTarget && open !== 'disk') closePanel(); }}>
              {open === 'manual' && <Manual />}
              {open === 'cards' && <CardFile />}
              {open === 'disk' && <Disk />}
            </div>
          )}
          <nav class="dc-keys" aria-label="Function keys">
            <Key k="F1" label="Manual" on={() => (open === 'manual' ? closePanel() : openManual())} off={open === 'disk' && !hasDisk} />
            <Key k="F2" label="Run" on={run} off={open !== 'none'} />
            <Key k="F3" label={hasDisk ? 'Card file' : ''} on={() => (open === 'cards' ? closePanel() : openCards())} off={!hasDisk || open === 'disk'} />
            <Key k="F4" label={broad.value ? 'Tables' : 'Wide'} on={toggleWide} off={open !== 'none' || papersOut.value} />
            <Key k="F9" label="Attach" on={attach} off={open !== 'none' || !canAttach} />
          </nav>
        </>
      )}
      <div class="dc-glass" aria-hidden="true" />
    </div>
  );
}
