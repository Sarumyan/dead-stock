import { useEffect, useRef, useState } from 'preact/hooks';
import type { TargetedKeyboardEvent } from 'preact';
import '@fontsource/anonymous-pro/latin-700.css';
import './computer.css';
import { disk, diskWaiting, getOffice, outcome } from '../state';
import { Boot } from './Boot';
import { Editor } from './Editor';
import { Tables } from './Tables';
import { Answer } from './Answer';
import { Manual } from './Manual';
import { CardFile } from './CardFile';
import { Disk, Floppy } from './Disk';
import { attach, booted, closePanel, drawer, openCards, openDisk, openManual, panel, reply, run, toggleWide, wants, wide } from './screen';

export { closeWindows, openCards, openDisk, openManual } from './screen';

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

  const keys = (e: TargetedKeyboardEvent<HTMLDivElement>) => {
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    // F5, F6, F11 and F12 stay with the browser: reload, way out, full screen, tools.
    if (/^F([1-4]|[7-9]|10)$/.test(e.key)) e.preventDefault();
    if (!ready) return;
    const toggle = (name: string, f: () => void) => (open === name ? closePanel() : f());
    if (e.key === 'F1') toggle('manual', () => openManual());
    else if (e.key === 'F3') { if (hasDisk) toggle('cards', openCards); }
    else if (open === 'none' && e.key === 'F2') run();
    else if (open === 'none' && e.key === 'F4') toggleWide();
    else if (open === 'none' && e.key === 'F9') attach();
    else if (e.key === 'Escape' && open !== 'none') { e.preventDefault(); if (open !== 'disk' || disk.value) closePanel(); }
  };

  const Key = ({ k, label, on, off }: { k: string; label: string; on: () => void; off?: boolean }) => (
    <button type="button" class="dc-key" disabled={off} onClick={on}><kbd>{k}</kbd><span>{label}</span></button>
  );

  return (
    <div class="dc" ref={root} tabIndex={-1} onKeyDown={keys}>
      {!ready ? <Boot /> : (
        <>
          <div class="dc-main" inert={open !== 'none'}>
            <header class="dc-menu">
              <h1><span>Halvet &amp; Sorn</span> Office records</h1>
              <button type="button" class="dc-drawerbtn" aria-expanded={drawer.value} onClick={() => { drawer.value = !drawer.value; }}>Tables</button>
              <span class="dc-drivea">A: {hasDisk ? 'cards' : 'empty'}</span>
            </header>
            {diskWaiting.value && (
              <div class="dc-waiting" role="status">
                <Floppy /><span>There is a floppy disk on the desk.</span>
                <button type="button" class="dc-btn" onClick={openDisk}>Put it in drive A:</button>
              </div>
            )}
            <div class={`dc-work${drawer.value ? ' is-drawer' : ''}${wide.value ? ' is-wide' : ''}`}>
              <Tables tables={office.tables()} />
              <div class="dc-right">
                <Editor />
                <Answer />
              </div>
            </div>
            {said && (
              <p class={`dc-moll ${said.ok ? 'is-yes' : 'is-no'}`} role="status">
                <b>{`Mrs Moll, box ${said.box}: ${said.ok ? 'filled.' : 'not yet.'}`}</b> {said.say}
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
            <Key k="F1" label="Manual" on={() => (open === 'manual' ? closePanel() : openManual())} />
            <Key k="F2" label="Run" on={run} off={open !== 'none'} />
            <Key k="F3" label={hasDisk ? 'Card file' : ''} on={() => (open === 'cards' ? closePanel() : openCards())} off={!hasDisk || open === 'disk'} />
            <Key k="F4" label={wide.value ? 'Tables' : 'Wide'} on={toggleWide} off={open !== 'none'} />
            <Key k="F9" label="Attach" on={attach} off={open !== 'none' || !canAttach} />
          </nav>
        </>
      )}
      <div class="dc-glass" aria-hidden="true" />
    </div>
  );
}
