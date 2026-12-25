import { box, outcome } from '../state';
import { BOOT, EMPTY_CASE, EMPTY_DATE, EMPTY_LIKE, EMPTY_RESULT } from '../story/machine';
import { Grid } from './Grid';
import { attach, beyond, dismiss, kept, openManual, wants } from './screen';

const NOTHING = { none: EMPTY_RESULT, case: EMPTY_CASE, like: EMPTY_LIKE, date: EMPTY_DATE };

const count = (n: number) => (n === 1 ? '1 row' : `${n.toLocaleString('en-GB')} rows`);

/** The page of the manual that answers this complaint, if one plainly does. */
function pageFor(raw: string): string | undefined {
  if (/misuse of aggregate/i.test(raw)) return 'heaps';
  if (/ambiguous|interrupted/i.test(raw)) return 'joining';
  return undefined;
}

export function Answer() {
  const o = outcome.value;
  const good = o?.ok ? o.result : kept.value;
  const failed = o && !o.ok ? o : null;
  const empty = o?.ok && !o.result.rows.length ? NOTHING[o.nearMiss ?? 'none'] : '';
  const b = box.value;
  const can = wants.value;
  const more = good && !failed ? beyond.value : null;

  return (
    <section class="dc-win dc-result" aria-label="Answer">
      <h2 class="dc-title">Answer</h2>
      {good && !failed && (
        <div class="dc-rows">
          <span role="status">{count(good.rows.length)}</span>
          {more && <button type="button" class="dc-more" onClick={more.go} aria-label={`${more.more} more columns to the right`}><i>+</i>{more.more}<span> more column{more.more === 1 ? '' : 's'}</span></button>}
        </div>
      )}
      <div class="dc-stage">
        {good ? <Grid key={`${good.sql}|${good.ms}|${good.rows.length}`} result={good} dim={!!failed} /> : !failed && <p class="dc-quiet"><span>{BOOT[3]} </span><span>{BOOT[4]}</span></p>}
        {failed && (
          <div class={`dc-box dc-says is-${failed.quip ?? 'error'}`} role="alert">
            <h3 class="dc-boxtitle">I. Dolk</h3>
            <p>{failed.message}</p>
            <div class="dc-row">
              <button type="button" class="dc-btn" onClick={dismiss}>OK</button>
              {!failed.quip && <button type="button" class="dc-btn" onClick={() => openManual(pageFor(failed.raw))}>Manual</button>}
            </div>
          </div>
        )}
        {empty && <div class="dc-box dc-says is-empty" role="status"><h3 class="dc-boxtitle">I. Dolk</h3><p>{empty}</p></div>}
      </div>
      <div class="dc-row dc-attach">
        <button type="button" class="dc-btn dc-btn-main" disabled={!o?.ok || can !== 'box'} onClick={attach} title="F9">Attach to Form 9</button>
        <span class="dc-for">{can === 'sign' ? 'Please sign Form 9' : can === 'box' && b ? `Box ${b.number}` : 'Every box is filled'}</span>
      </div>
    </section>
  );
}
