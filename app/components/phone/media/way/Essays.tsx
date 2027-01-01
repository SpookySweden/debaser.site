'use client';

import { useMemo, useSyncExternalStore } from 'react';
import { useBrief } from '../../../../lib/web/use-brief';
import { keptNow, keptOnServer, subscribeKept } from './kept';
import { Waiting } from './Kino';
import Opens from './Opens';
import { inTurn, ofBrief, type Reading } from './readings';
import { useHeld } from './use-held';

const STEP = 20;

/** One essay as one chooses it: its title, who wrote it, and enough of what it is about to know whether one wants it. */
export function EssayRow({ reading, was }: { reading: Reading; was: boolean }) {
  return (
    <li data-was={was || undefined}>
      <Opens reading={reading}>
        <b>{reading.title}</b>
        <i>
          {[reading.by, reading.from].filter(Boolean).join(' · ')}
          {was ? ' · opened' : ''}
        </i>
        {reading.about ? <small>{reading.about}</small> : null}
      </Opens>
    </li>
  );
}

/** Long reads, and the newest research. What one has opened stands first, to go on with. */
export default function Essays() {
  const rows = useBrief(true);
  const { opened } = useSyncExternalStore(subscribeKept, keptNow, keptOnServer);
  const [only, setOnly] = useHeld('essays', 'all');
  const [many, setMany] = useHeld('essays:many', STEP);
  const essays = useMemo(() => {
    const all = (rows ?? []).map((row) => ({ paper: row.kind === 'paper', reading: ofBrief(row) })).filter((each): each is { paper: boolean; reading: Reading } => each.reading !== null && each.reading.kind === 'essay');
    // (Whoever writes most would else fill the first pages.)
    return inTurn(all, (each) => each.reading.from ?? '');
  }, [rows]);
  const outlets = useMemo(() => [...new Set(essays.filter((each) => !each.paper && each.reading.from !== 'Wikipedia').map((each) => each.reading.from ?? ''))].filter(Boolean), [essays]);
  const was = new Set(opened.map((each) => each.thing.id));
  const begun = opened.map((each) => each.thing).filter((each) => each.kind === 'essay').slice(0, 6);
  const fitting = essays.filter((each) => (only === 'all' ? !each.paper : only === 'research' ? each.paper : each.reading.from === only)).map((each) => each.reading);
  const turn = (to: string) => {
    setOnly(to);
    setMany(STEP);
  };

  if (rows === null) return <Waiting busy failed={null} again={() => undefined} tall />;
  if (essays.length === 0) return <Waiting busy={false} failed="No essays came. Is the phone online?" again={() => window.location.reload()} />;
  return (
    <>
      {begun.length > 0 ? (
        <section aria-label="You had opened">
          <h3>You had opened</h3>
          <ul className="way-again">
            {begun.map((each) => (
              <li key={each.id}>
                <Opens reading={each}>
                  <b>{each.title}</b>
                  <i>{each.from}</i>
                </Opens>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
      <p className="way-words way-slide" role="group" aria-label="Whose essays">
        {[{ id: 'all', label: 'All essays' }, ...outlets.map((each) => ({ id: each, label: each })), { id: 'research', label: 'New research' }].map((each) => (
          <button key={each.id} type="button" aria-pressed={only === each.id} onClick={() => turn(each.id)} data-explain={each.id === 'all' ? 'Shows the essays of every magazine we read.' : each.id === 'research' ? 'Shows the newest papers by scientists.' : `Shows only ${each.label}.`}>
            {each.label}
          </button>
        ))}
      </p>
      <ul className="way-essays">
        {fitting.slice(0, many).map((each) => (
          <EssayRow key={each.id} reading={each} was={was.has(each.id)} />
        ))}
      </ul>
      {fitting.length > many ? (
        <button type="button" className="way-key" onClick={() => setMany(many + STEP)} data-explain="Shows more of them below these.">
          More
        </button>
      ) : null}
    </>
  );
}
