'use client';

import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import {
  isOpen,
  longWords,
  minutesSince,
  quietMinutes,
  QUIET_MINUTES,
  SPANS,
  verdict,
  wholePercents,
  type LiveData,
  type LivePiece,
  type LiveSlice,
  type LiveWindow,
  type Span,
} from '../../lib/ops/live-format';
import { sessionHeaders } from '../../lib/screens/host-client';
import { KEY_FOCUS } from '../../lib/ui/controls';
import { explain } from '../../lib/ui/explain';

/** LIVE, the first thing on /admin/ops: big, plain, and read on a phone. It asks again while it is in front. */
const EVERY_MS = 15_000;
/** While the saved chats are still being counted, it asks again sooner. */
const COUNTING_MS = 3_000;
/** Numbers older than this say how old they are. */
const OLD_MINUTES = 2;
const NOTES_OLD_MINUTES = 15;

type Seen = { kind: 'loading' } | { kind: 'refused' } | { kind: 'elsewhere' } | { kind: 'failed' } | { kind: 'here'; live: LiveData; at: number };

async function ask(): Promise<Seen> {
  try {
    const headers = await sessionHeaders();
    if (headers === null) return { kind: 'refused' };
    const response = await fetch('/api/admin/ops?view=live', { headers, cache: 'no-store' });
    if (response.status === 403) return { kind: 'refused' };
    if (!response.ok) return { kind: 'failed' };
    const body = (await response.json()) as { here?: boolean; live?: LiveData };
    return body.here === true && body.live !== undefined ? { kind: 'here', live: body.live, at: Date.now() } : { kind: 'elsewhere' };
  } catch {
    return { kind: 'failed' };
  }
}

const Fault = ({ children }: { children: ReactNode }) => <p className="w-fit bg-bubble-pale px-1 text-display text-ink-bar">{children}</p>;
const Plain = ({ children }: { children: ReactNode }) => <p className="p-3 text-display text-ink">{children}</p>;

function Part({ title, count, children }: { title: string; count?: number; children: ReactNode }) {
  return (
    <section className="mt-6">
      <div className="title-line text-headline text-accent-ink">
        <span>{title}</span>
        {count === undefined ? null : <span className="text-ink">{count}</span>}
      </div>
      {children}
    </section>
  );
}

/* ---------------------------------------------------------------- waiting */

function Waiting({ live, nowMs }: { live: LiveData; nowMs: number }) {
  const notes = live.notes;
  if (notes === null) return <Plain>Can&apos;t tell right now.</Plain>;
  const asks = [...notes.waiting.map((ask) => ({ ask, kind: 'Question' })), ...notes.toLookAt.map((ask) => ({ ask, kind: 'To look at' }))];
  if (asks.length === 0) return <Plain>Nothing waits on you.</Plain>;
  return (
    <ul>
      {asks.map(({ ask, kind }) => {
        const age = minutesSince(ask.since, nowMs);
        return (
          <li key={ask.id} className="rule-pixel space-y-1 p-3" data-ask={ask.id}>
            <p className="break-words text-display text-ink">{ask.text}</p>
            <p className="text-heading text-accent-ink">
              {kind}
              {age === null ? '' : `, waiting ${longWords(age)}`}
            </p>
          </li>
        );
      })}
    </ul>
  );
}

/* ---------------------------------------------------------------- being built */

function Piece({ piece, live, nowMs }: { piece: LivePiece; live: LiveData; nowMs: number }) {
  const done = piece.steps.filter((step) => step.done).length;
  const next = piece.steps.find((step) => !step.done);
  const running = minutesSince(piece.startedAt, nowMs);
  const quiet = live.chatsFound ? quietMinutes(piece, live.wrote, nowMs) : null;
  const stopped = !['working', 'queued', 'waiting'].includes(piece.state);
  return (
    <li className="rule-pixel space-y-2 p-3" data-piece={piece.id}>
      <h3 className="break-words text-headline text-accent-ink">{piece.name}</h3>
      {piece.see === '' ? null : <p className="break-words text-display text-ink">You will see: {piece.see}</p>}
      {piece.steps.length === 0 ? (
        <p className="text-display text-ink">No steps written down.</p>
      ) : (
        <>
          <div role="img" aria-label={`${done} of ${piece.steps.length} steps done`} className="flex gap-1" data-steps={`${done}/${piece.steps.length}`}>
            {piece.steps.map((step, at) => (
              <span key={at} className={`h-5 min-w-0 flex-1 ${step.done ? 'bg-accent-ink' : 'bg-pointed'}`} />
            ))}
          </div>
          <p className="text-display text-ink">
            {done} of {piece.steps.length} steps done
          </p>
          {next === undefined ? null : <p className="break-words text-heading text-ink">Next: {next.name}</p>}
        </>
      )}
      {piece.now === '' ? null : <p className="break-words text-display text-ink">Now: {piece.now}</p>}
      {stopped ? <Fault>Stopped: {piece.state}</Fault> : null}
      {quiet === null ? (
        <p className="text-heading text-ink">Can&apos;t tell if its chat is working.</p>
      ) : quiet >= QUIET_MINUTES ? (
        <Fault>Quiet for {longWords(quiet)}</Fault>
      ) : (
        <p className="text-heading text-ink">{quiet < 1 ? 'Wrote just now' : `Last wrote ${longWords(quiet)} ago`}</p>
      )}
      <p className="text-heading text-ink">
        {running === null ? '' : `Running ${longWords(running)}. `}Time left: can&apos;t say yet.
      </p>
    </li>
  );
}

function Building({ live, nowMs }: { live: LiveData; nowMs: number }) {
  if (live.notes === null) return <Plain>Can&apos;t tell right now.</Plain>;
  const open = live.notes.pieces.filter(isOpen);
  if (open.length === 0) return <Plain>Nothing is being built.</Plain>;
  return (
    <ul>
      {open.map((piece) => (
        <Piece key={piece.id} piece={piece} live={live} nowMs={nowMs} />
      ))}
    </ul>
  );
}

/* ---------------------------------------------------------------- where Claude goes */

const under = (percent: number) => (percent < 1 ? 'under 1%' : `${percent}%`);

function Bar({ slice, percent }: { slice: LiveSlice; percent: number }) {
  return (
    <li className="space-y-1 px-3 py-2" data-share={slice.key}>
      <p className="flex items-baseline justify-between gap-3 text-display text-ink">
        <span className="min-w-0 break-words">{slice.name}</span>
        <span className="shrink-0 text-headline text-accent-ink">{under(percent)}</span>
      </p>
      <div aria-hidden="true" className="h-4 bg-pointed">
        <div className="h-full bg-accent-ink" style={{ width: `${percent}%` }} />
      </div>
    </li>
  );
}

/** A split of the whole. The tiny ones are folded together, and every one is still there to open. */
function Split({ title, slices }: { title: string; slices: LiveSlice[] }) {
  const all = wholePercents(slices);
  const small = all.filter((one) => one.percent < 2);
  const folded = small.length > 2 ? small : [];
  const shown = all.filter((one) => !folded.includes(one));
  const rest = folded.reduce((sum, one) => sum + one.percent, 0);
  return (
    <div data-split={title}>
      <h3 className="px-3 pt-4 text-headline text-ink">{title}</h3>
      <ul>
        {shown.map(({ slice, percent }) => (
          <Bar key={slice.key} slice={slice} percent={percent} />
        ))}
      </ul>
      {folded.length === 0 ? null : (
        <details className="px-3 py-2">
          <summary {...explain('Shows or hides the chats that took very little.', 'So that nothing is left out of the 100.')} className={`w-fit cursor-pointer text-display text-accent-ink ${KEY_FOCUS}`}>
            [ {folded.length} SMALL ONES: {under(rest)} ]
          </summary>
          <ul>
            {folded.map(({ slice, percent }) => (
              <Bar key={slice.key} slice={slice} percent={percent} />
            ))}
          </ul>
        </details>
      )}
    </div>
  );
}

function Claude({ live, span, onSpan }: { live: LiveData; span: Span; onSpan: (span: Span) => void }) {
  const shares: LiveWindow | undefined = live.shares?.[span];
  const again = shares?.spent.find((slice) => slice.key === 'again');
  const percents = shares === undefined ? [] : wholePercents(shares.spent);
  const againPercent = percents.find((one) => one.slice.key === again?.key)?.percent ?? 0;
  const counted = minutesSince(live.countedAt, Date.parse(live.now));
  return (
    <>
      <div className="flex flex-wrap gap-3 p-3" role="group" aria-label="How far back">
        {SPANS.map((one) => (
          <button
            key={one.span}
            type="button"
            aria-pressed={span === one.span}
            onClick={() => onSpan(one.span)}
            {...explain(`Shows the shares of Claude for ${one.key.toLowerCase()}.`, 'Shares only, never how much was used altogether.')}
            className={`key cursor-pointer px-2 py-2 text-display ${KEY_FOCUS} ${span === one.span ? 'key-fill key-on [--key-fill:var(--color-ink)] text-paper' : ''}`}
          >
            [ {one.key} ]
          </button>
        ))}
      </div>
      {!live.chatsFound ? (
        <Plain>The saved chats can&apos;t be read.</Plain>
      ) : shares === undefined ? (
        <Plain>Still counting the saved chats. A few seconds.</Plain>
      ) : shares.answers === 0 ? (
        <Plain>Nothing in this time.</Plain>
      ) : (
        <>
          <Split title="By piece" slices={shares.pieces} />
          <Split title="By model" slices={shares.models} />
          <Split title="By kind of work" slices={shares.kinds} />
          <Split title="What it is spent on" slices={shares.spent} />
          {shares.again === null ? null : (
            <p className="px-3 py-2 text-display text-ink" data-again>
              Waste to watch: {under(againPercent)} is reading the same chat again. {shares.again.name} does {under(Math.round(shares.again.part * 100))} of that.
            </p>
          )}
        </>
      )}
      <p className="p-3 text-heading text-ink">
        About: worked out from the counts in the saved chats, at Anthropic&apos;s list prices.
        {counted !== null && counted >= OLD_MINUTES ? ` Counted ${longWords(counted)} ago.` : ''}
        {live.leftOut.length > 0 ? ` Left out (no price): ${live.leftOut.join(', ')}.` : ''}
      </p>
    </>
  );
}

/* ---------------------------------------------------------------- the view */

/** What is drawn for each answer. On its own so a check can render it without a server. `stale`: minutes since the last good look. */
export function LiveBoard({ seen, span, onSpan, stale = 0 }: { seen: Seen; span: Span; onSpan: (span: Span) => void; stale?: number }) {
  if (seen.kind === 'loading') return <Plain>LOADING...</Plain>;
  if (seen.kind === 'refused') return <Plain>NOT FOR THIS ACCOUNT.</Plain>;
  if (seen.kind === 'elsewhere') return <Plain>NOT ON THIS HOST.</Plain>;
  if (seen.kind === 'failed') return <Fault>LIVE DIDN&apos;T LOAD.</Fault>;
  const { live } = seen;
  const nowMs = Date.parse(live.now) + stale * 60_000;
  const call = verdict(live);
  const written = live.notes === null ? null : minutesSince(live.notes.writtenAt, nowMs);
  const asks = live.notes === null ? undefined : live.notes.waiting.length + live.notes.toLookAt.length;
  return (
    <section aria-label="Live">
      <div className="space-y-2 p-3">
        <p className="text-4xl text-accent-ink" data-verdict={call.word}>
          {call.word}
        </p>
        <p className="break-words text-headline text-ink">{call.why}</p>
        {stale >= OLD_MINUTES ? <Fault>Can&apos;t reach the site. These are {longWords(stale)} old.</Fault> : null}
        {live.notesOld ? <Fault>The notes can&apos;t be read just now. These are the last good ones.</Fault> : null}
        {written !== null && written >= NOTES_OLD_MINUTES ? <p className="text-heading text-ink">Notes written {longWords(written)} ago.</p> : null}
      </div>
      <Part title="WAITING ON YOU" count={asks}>
        <Waiting live={live} nowMs={nowMs} />
      </Part>
      <Part title="BEING BUILT">
        <Building live={live} nowMs={nowMs} />
      </Part>
      <Part title="WHERE CLAUDE GOES">
        <Claude live={live} span={span} onSpan={onSpan} />
      </Part>
    </section>
  );
}

export default function LiveView() {
  const [seen, setSeen] = useState<Seen>({ kind: 'loading' });
  const [span, setSpan] = useState<Span>('today');
  const [stale, setStale] = useState(0);
  const last = useRef<Seen>({ kind: 'loading' });

  const look = useCallback(async () => {
    const next = await ask();
    // A miss after a good look keeps the good look on screen, and says how old it is.
    const kept = next.kind === 'failed' && last.current.kind === 'here' ? last.current : next;
    last.current = kept;
    setSeen(kept);
    setStale(kept.kind === 'here' ? (Date.now() - kept.at) / 60_000 : 0);
    return kept;
  }, []);

  useEffect(() => {
    let gone = false;
    let timer: number | undefined;
    const turn = async () => {
      if (document.visibilityState === 'visible') await look();
      if (gone) return;
      const counting = last.current.kind === 'here' && last.current.live.shares === null && last.current.live.chatsFound;
      timer = window.setTimeout(turn, counting ? COUNTING_MS : EVERY_MS);
    };
    void turn();
    // Coming back to the page looks at once rather than waiting out the turn.
    const back = () => {
      if (document.visibilityState === 'visible') void look();
    };
    document.addEventListener('visibilitychange', back);
    return () => {
      gone = true;
      window.clearTimeout(timer);
      document.removeEventListener('visibilitychange', back);
    };
  }, [look]);

  return <LiveBoard seen={seen} span={span} onSpan={setSpan} stale={stale} />;
}
