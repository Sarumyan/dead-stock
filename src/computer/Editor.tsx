import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks';
import { Compartment, EditorState, Prec, StateEffect, StateField } from '@codemirror/state';
import { Decoration, type DecorationSet, EditorView, drawSelection, keymap, placeholder, tooltips } from '@codemirror/view';
import { defaultKeymap, history as undoable, historyKeymap } from '@codemirror/commands';
import { acceptCompletion, autocompletion, closeCompletion, completionStatus, moveCompletionSelection, selectedCompletionIndex } from '@codemirror/autocomplete';
import { bracketMatching, syntaxHighlighting } from '@codemirror/language';
import { draft, getOffice, history, outcome, save } from '../state';
import { PLACEHOLDER } from '../story/machine';
import { sound } from '../audio/sound';
import { colours, complete, language } from './sql';
import { bringTables, dismiss, editor, recall, run, setHandle, settled } from './screen';

const setMark = StateEffect.define<{ from: number; to: number } | null>();
const markField = StateField.define<DecorationSet>({
  create: () => Decoration.none,
  update(deco, tr) {
    if (tr.docChanged) deco = Decoration.none;
    for (const e of tr.effects) if (e.is(setMark)) deco = e.value ? Decoration.set(Decoration.mark({ class: 'dc-culprit' }).range(e.value.from, e.value.to)) : Decoration.none;
    return deco;
  },
  provide: (f) => EditorView.decorations.from(f),
});

/** Telephones like to type curly quotes. The books do not. */
const straight = (s: string) => s.replace(/[\u2018\u2019\u201a\u2032]/g, "'").replace(/[\u201c\u201d\u201e\u2033]/g, '"').replace(/\u00a0/g, ' ');

const hint = (narrow: boolean) => placeholder(narrow ? PLACEHOLDER.split(',')[0] : PLACEHOLDER);

export function Editor() {
  const host = useRef<HTMLDivElement>(null);
  /** Lines of a long question that do not fit while it is folded. */
  const [below, setBelow] = useState(0);
  // An error needs room for its words, so then the question stays small as well.
  const small = settled.value || outcome.value?.ok === false;
  const look = () => {
    const s = host.current?.querySelector('.cm-scroller');
    setBelow(s ? Math.max(0, Math.round((s.scrollHeight - s.clientHeight) / 24)) : 0);
  };
  useLayoutEffect(look, [small, outcome.value]);

  useEffect(() => {
    const ph = new Compartment();
    // The element itself, not the ref: the ref is empty while the editor is being taken away.
    const el = host.current!;
    const isNarrow = () => el.clientWidth < 460;
    const always = (f: () => void) => () => { f(); return true; };
    const view = new EditorView({
      parent: el,
      state: EditorState.create({
        doc: draft.peek(),
        selection: { anchor: draft.peek().length },
        extensions: [
          Prec.highest(keymap.of([
            { key: 'Mod-Enter', run: always(run) },
            { key: 'Ctrl-Enter', run: always(run) },
            { key: 'Ctrl-ArrowUp', run: always(() => recall(-1)) },
            { key: 'Ctrl-ArrowDown', run: always(() => recall(1)) },
            // Tab takes the first word of the list. Enter takes one only after an arrow key, otherwise it begins a new line.
            { key: 'Tab', run: (v) => { if (completionStatus(v.state) === 'active' && (selectedCompletionIndex(v.state) ?? -1) < 0) moveCompletionSelection(true)(v); return acceptCompletion(v); } },
            { key: 'Escape', run: (v) => { if (completionStatus(v.state)) return false; return dismiss(); } },
          ])),
          undoable(), drawSelection(), bracketMatching(), EditorView.lineWrapping, markField,
          keymap.of([...defaultKeymap.filter((k) => k.key !== 'Mod-Enter'), ...historyKeymap]),
          language(), syntaxHighlighting(colours),
          // The list stays inside the screen of the computer, whatever lies around it.
          tooltips({ tooltipSpace: () => { const r = (el.closest('.dc-main') ?? el).getBoundingClientRect(); return { left: r.left + 4, top: r.top, right: r.right - 12, bottom: r.bottom }; } }),
          autocompletion({ override: [complete], selectOnOpen: false, icons: false, maxRenderedOptions: 40, interactionDelay: 30 }),
          ph.of(hint(isNarrow())),
          EditorView.clipboardInputFilter.of(straight),
          EditorView.inputHandler.of((v, from, to, text) => {
            const s = straight(text);
            if (s === text) return false;
            v.dispatch({ changes: { from, to, insert: s }, selection: { anchor: from + s.length }, userEvent: 'input.type' });
            return true;
          }),
          EditorView.contentAttributes.of({ 'aria-label': 'Your question, in SQL', spellcheck: 'false', autocapitalize: 'off', autocorrect: 'off' }),
          EditorView.updateListener.of((u) => {
            if (settled.peek() && (u.docChanged || (u.selectionSet && u.transactions.some((tr) => tr.isUserEvent('select'))))) settled.value = false;
            if ((u.focusChanged || u.docChanged) && u.view.hasFocus && !u.state.doc.toString().trim()) bringTables();
            if (!u.docChanged) return;
            draft.value = u.state.doc.toString();
            if (u.transactions.some((tr) => tr.isUserEvent('input.type') || tr.isUserEvent('delete'))) sound.play('key');
          }),
          EditorView.domEventHandlers({ blur: () => { save(true); }, mousedown: () => { settled.value = false; } }),
        ],
      }),
    });

    setHandle({
      focus: () => view.focus(),
      replace(text) {
        view.dispatch({ changes: { from: 0, to: view.state.doc.length, insert: text }, selection: { anchor: text.length }, scrollIntoView: true, userEvent: 'input.replace' });
        view.focus();
      },
      insert(text, kind) {
        const doc = view.state.doc.toString();
        const { from, to } = view.state.selection.main;
        const before = doc.slice(0, from);
        let s = text;
        if (kind === 'table' && !doc.trim()) {
          s = `SELECT * FROM ${text}`;
          view.dispatch({ changes: { from: 0, to: doc.length, insert: s }, selection: { anchor: s.length }, userEvent: 'input.insert' });
          view.focus();
          return;
        }
        const last = /(\w+|\*)\s*$/.exec(before)?.[1]?.toLowerCase();
        const columns = (getOffice()?.tables() ?? []).flatMap((x) => x.columns);
        let start = from;
        // A second name after a first one wants a comma between them.
        if (kind === 'column' && last && (last === '*' || columns.includes(last))) { s = `, ${text}`; start = before.trimEnd().length; }
        else if (before && !/[\s(.]$/.test(before)) s = ` ${s}`;
        if (/^\w/.test(doc.slice(to))) s += ' ';
        view.dispatch({ changes: { from: start, to, insert: s }, selection: { anchor: start + s.length }, scrollIntoView: true, userEvent: 'input.insert' });
        view.focus();
      },
      top() { requestAnimationFrame(() => { view.scrollDOM.scrollTop = 0; }); },
      hush() { closeCompletion(view); },
      mark(word) {
        if (!word) { view.dispatch({ effects: setMark.of(null) }); return; }
        const doc = view.state.doc.toString();
        const safe = word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        const all = [...doc.matchAll(new RegExp(/^\w/.test(word) ? `\\b${safe}\\b` : safe, 'gi'))];
        // SQLite does not say which one; only underline when there is no doubt.
        const at = all.length === 1 ? all[0].index : -1;
        view.dispatch({ effects: setMark.of(at < 0 ? null : { from: at, to: at + word.length }) });
        if (at >= 0) view.dispatch({ effects: EditorView.scrollIntoView(at) });
      },
    });

    // Another part of the game (a reopened exhibit, a new case) may set the draft.
    const stop = draft.subscribe((text) => {
      if (text !== view.state.doc.toString()) view.dispatch({ changes: { from: 0, to: view.state.doc.length, insert: text }, selection: { anchor: text.length } });
    });
    const size = new ResizeObserver(() => { if (!el.isConnected) return; view.dispatch({ effects: ph.reconfigure(hint(isNarrow())) }); look(); });
    size.observe(el);
    return () => { stop(); size.disconnect(); setHandle(null); view.destroy(); };
  }, []);

  const clear = () => { draft.value = ''; dismiss(); editor()?.focus(); };
  const more = settled.value && !!outcome.value?.ok && below > 0;
  const none = !history.value.length;
  return (
    <section class="dc-win dc-ask" aria-label="Question">
      <h2 class="dc-title">Question</h2>
      <div class={`dc-editor${small ? ' is-settled' : ''}${more ? ' is-more' : ''}`} ref={host} />
      {more && (
        <button type="button" class="dc-below" onClick={() => { settled.value = false; editor()?.focus(); }}>{`${below} more line${below === 1 ? '' : 's'}`}</button>
      )}
      <div class="dc-tools">
        <button type="button" class="dc-btn dc-btn-main" onClick={run} title="F2 or Ctrl+Enter">Run</button>
        <button type="button" class="dc-btn" disabled={none} onClick={() => recall(-1)} title="Earlier question, Ctrl+Up" aria-label="Earlier question">Earlier</button>
        <button type="button" class="dc-btn" disabled={none} onClick={() => recall(1)} title="Later question, Ctrl+Down" aria-label="Later question">Later</button>
        <button type="button" class="dc-btn dc-wipe" disabled={!draft.value} onClick={clear}>Clear</button>
      </div>
      {draft.value && <button type="button" class="dc-clear" onClick={clear} aria-label="Clear the question" title="Clear the question">{'\u00d7'}</button>}
    </section>
  );
}
