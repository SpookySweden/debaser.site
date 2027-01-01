'use client';

import { useEffect, useState, type ReactNode } from 'react';
import { boardGroups, shortCount, spanWords, whenWords, type OpsData, type OpsList } from '../lib/ops/ops-format';
import { sessionHeaders } from '../lib/screens/host-client';
import { explain } from '../lib/ui/explain';
import LiveView from './ops/LiveView';

/** How often the page asks again while it is in sight: the board is watched, not reloaded. */
const EVERY_MS = 30_000;

type Seen = { kind: 'loading' } | { kind: 'refused' } | { kind: 'elsewhere' } | { kind: 'failed' } | { kind: 'here'; data: OpsData };

async function ask(): Promise<Seen> {
  try {
    const headers = await sessionHeaders();
    if (headers === null) return { kind: 'refused' };
    const response = await fetch('/api/admin/ops', { headers, cache: 'no-store' });
    if (response.status === 403) return { kind: 'refused' };
    if (!response.ok) return { kind: 'failed' };
    const body = (await response.json()) as { here?: boolean; data?: OpsData };
    return body.here === true && body.data !== undefined ? { kind: 'here', data: body.data } : { kind: 'elsewhere' };
  } catch {
    return { kind: 'failed' };
  }
}

const Line = ({ children }: { children: ReactNode }) => <p className="p-3 text-label font-bold text-ink">{children}</p>;
const Fault = ({ children }: { children: ReactNode }) => <p className="w-fit bg-bubble-pale px-1 text-label text-ink-bar">{children}</p>;

function Part({ title, count, children }: { title: string; count?: string; children: ReactNode }) {
  return (
    <section className="mt-4 first:mt-0">
      <div className="title-line text-accent-ink">
        <span>{title}</span>
        {count === undefined ? null : <span className="text-ink">{count}</span>}
      </div>
      {children}
    </section>
  );
}

function Board({ data }: { data: OpsData }) {
  const groups = boardGroups(data.board);
  if (groups.length === 0) return <Line>NOTHING YET.</Line>;
  return (
    <>
      {groups.map((group) => (
        <div key={group.state}>
          <h2 className="px-2 pt-3 text-label text-accent-ink">
            {group.state.toUpperCase()} · {group.cards.length + group.more}
          </h2>
          <ul>
            {group.cards.map((card) => (
              <li key={card.id} className="rule-pixel space-y-1 p-2 text-label" data-card={card.id}>
                <p className="break-words text-ink">{card.title}</p>
                <p className="flex flex-wrap gap-x-3 text-ink">
                  {[card.id, card.size, card.lane, card.commit, whenWords(card.updated)].filter(Boolean).map((bit) => (
                    <span key={bit}>{bit}</span>
                  ))}
                </p>
                {card.waiting === '' ? null : <Fault>WAITS: {card.waiting}</Fault>}
                {card.words === '' ? null : (
                  <details>
                    <summary {...explain('Shows or hides what you asked for, in your own words.', 'So a card can be matched to the message it came from.')} className="w-fit cursor-pointer text-key text-accent-ink">
                      [ YOUR WORDS ]
                    </summary>
                    <p className="break-words pt-1 text-ink">{card.words}</p>
                  </details>
                )}
              </li>
            ))}
          </ul>
          {group.more === 0 ? null : <Line>AND {group.more} OLDER.</Line>}
        </div>
      ))}
    </>
  );
}

function Models({ data }: { data: OpsData }) {
  const { queue, map } = data;
  return (
    <>
      <p className="flex flex-wrap gap-x-4 p-2 text-label text-ink">
        <span>CLAUDE TOKENS SAVED {shortCount(data.savedAll)}</span>
        <span>
          DRAFTS {queue.waiting} WAITING · {queue.ready} TO REVIEW · {queue.failed} FAILED
        </span>
        {map === null ? null : (
          <span>
            CODE MAP {map.mapped} OF {map.total}
          </span>
        )}
      </p>
      {data.days.length === 0 ? (
        <Line>NOTHING YET.</Line>
      ) : (
        <ul>
          {data.days.map((day) => (
            <li key={day.date} className="rule-pixel flex flex-wrap gap-x-4 gap-y-1 p-2 text-label text-ink">
              <span className="text-accent-ink">{whenWords(day.date)}</span>
              <span>
                {day.answered} OF {day.asked} ANSWERED
              </span>
              <span>{spanWords(day.seconds / 60)}</span>
              <span>SAVED {shortCount(day.saved)}</span>
              {day.models.map((model) => (
                <span key={model.provider}>
                  {model.provider.toUpperCase()} {model.answered}/{model.asked}
                </span>
              ))}
              {day.refused === 0 ? null : <span>{day.refused} REFUSED BY THE GUARD</span>}
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

function Card({ data }: { data: OpsData }) {
  if (data.card.length === 0) return <Line>NOTHING YET.</Line>;
  return (
    <ul>
      {data.card.map((day) => (
        <li key={day.date} className="rule-pixel flex flex-wrap gap-x-4 gap-y-1 p-2 text-label text-ink">
          <span className="text-accent-ink">{whenWords(day.date)}</span>
          <span>WORKING {spanWords(day.busy)}</span>
          <span>FREE {spanWords(day.idle)}</span>
          <span>GAMING {spanWords(day.game)}</span>
          <span>OFF OR AWAY {spanWords(day.away)}</span>
        </li>
      ))}
    </ul>
  );
}

function Night({ data }: { data: OpsData }) {
  const { night } = data;
  if (night === null) return <Line>NOTHING YET.</Line>;
  const line = [whenWords(night.date), night.finished ? `${night.passed} OF ${night.total} PASSED` : '', night.minutes > 0 ? spanWords(night.minutes) : '', night.commit].filter(Boolean);
  return (
    <>
      <p className="flex flex-wrap gap-x-4 p-2 text-label text-ink">
        {line.map((bit) => (
          <span key={bit}>{bit}</span>
        ))}
      </p>
      {night.stopped !== '' ? (
        <Line>STOPPED: {night.stopped.toUpperCase()}. IT RUNS AGAIN ANOTHER NIGHT.</Line>
      ) : !night.finished ? (
        <Fault>THE RUN DIDN&apos;T FINISH.</Fault>
      ) : night.failed.length === 0 ? (
        <Line>ALL GREEN.</Line>
      ) : (
        <Fault>{night.failed.length} BROKE:</Fault>
      )}
      <ul>
        {night.failed.map((failure) => (
          <li key={failure.name} className="rule-pixel space-y-1 break-words p-2 text-label text-ink">
            <p className="text-accent-ink">{failure.name}</p>
            {failure.why === '' ? null : <p>{failure.why}</p>}
            {failure.said === '' ? null : <p>IT SAID: {failure.said}</p>}
          </li>
        ))}
      </ul>
      {night.knownRed.length === 0 ? null : <p className="break-words p-2 text-label text-ink">RED ON PURPOSE: {night.knownRed.join(', ')}</p>}
      {night.notJudged.length === 0 ? null : <p className="break-words p-2 text-label text-ink">NOT JUDGED (STALE BUILD): {night.notJudged.join(', ')}</p>}
    </>
  );
}

function Lists({ lists }: { lists: OpsList[] }) {
  if (lists.length === 0) return <Line>NOTHING YET.</Line>;
  return (
    <>
      {lists.map((list) => (
        <div key={list.date}>
          <h2 className="px-2 pt-3 text-label text-accent-ink">{whenWords(list.date)}</h2>
          <ul>
            {list.lines.map((line, at) => (
              <li key={at} className="rule-pixel break-words p-2 text-label text-ink">
                {line}
              </li>
            ))}
          </ul>
        </div>
      ))}
    </>
  );
}

export default function OpsDesk() {
  const [seen, setSeen] = useState<Seen>({ kind: 'loading' });

  useEffect(() => {
    let gone = false;
    const look = async () => {
      const next = await ask();
      // A miss after a good look keeps the good look on screen.
      if (!gone) setSeen((was) => (next.kind === 'failed' && was.kind === 'here' ? was : next));
    };
    void look();
    const timer = window.setInterval(() => {
      if (document.visibilityState === 'visible') void look();
    }, EVERY_MS);
    return () => {
      gone = true;
      window.clearInterval(timer);
    };
  }, []);

  // LIVE comes first and asks for itself; what the page showed before is folded below it, nothing taken away.
  if (seen.kind === 'refused' || seen.kind === 'elsewhere') return <OpsView seen={seen} />;
  return (
    <>
      <LiveView />
      <details className="mt-8">
        <summary {...explain('Shows or hides the rest of the desk: the board, the night checks, the free models and the lists.', 'What this page showed before LIVE.')} className="w-fit cursor-pointer px-3 py-2 text-display text-accent-ink">
          [ THE REST OF THE DESK ]
        </summary>
        <div className="fold-body">
          <OpsView seen={seen} />
        </div>
      </details>
    </>
  );
}

/** What the page says for each answer it can get. On its own so a check can render it without a server. */
export function OpsView({ seen }: { seen: Seen }) {
  if (seen.kind === 'loading') return <Line>LOADING...</Line>;
  if (seen.kind === 'refused') return <Line>NOT FOR THIS ACCOUNT.</Line>;
  if (seen.kind === 'elsewhere') return <Line>NOT ON THIS HOST.</Line>;
  if (seen.kind === 'failed') return <Fault>THE PAGE DIDN&apos;T LOAD.</Fault>;
  const { data } = seen;
  return (
    <>
      <Part title="THE BOARD">
        <Board data={data} />
      </Part>
      <Part title="NIGHT CHECKS">
        <Night data={data} />
      </Part>
      <Part title="FREE MODELS">
        <Models data={data} />
      </Part>
      <Part title="GRAPHICS CARD">
        <Card data={data} />
      </Part>
      <Part title="CHANGELOG">
        <Lists lists={data.changelog} />
      </Part>
      <Part title="BUG HUNT">
        <Lists lists={data.bughunt} />
      </Part>
      <Part title="LORE">
        <Lists lists={data.lore} />
      </Part>
    </>
  );
}
