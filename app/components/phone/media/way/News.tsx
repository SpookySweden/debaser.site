'use client';

import { Fragment, useEffect, useMemo, useState, useSyncExternalStore } from 'react';
import { useBrief } from '../../../../lib/web/use-brief';
import { keepNewsSeen, keptNow, keptOnServer, subscribeKept } from './kept';
import { Waiting } from './Kino';
import Opens from './Opens';
import { agoWords, ofBrief, type Reading } from './readings';
import { useHeld } from './use-held';

/** So many at first; MORE brings the rest. */
const STEP = 30;
const isShort = (reading: Reading) => reading.from === 'Wikipedia';

/** The headlines, newest first, as one reads a paper: what happened, who says so, when. Hardly a picture. */
export default function News({ today }: { today: number }) {
  const rows = useBrief(true);
  const [only, setOnly] = useHeld('news', 'all');
  const [many, setMany] = useHeld('news:many', STEP);
  const { opened } = useSyncExternalStore(subscribeKept, keptNow, keptOnServer);
  // (Where one had read to when one came: it must not move while one reads.)
  const [seen] = useState(() => keptNow().newsSeen);
  const stories = useMemo(() => {
    const all = (rows ?? []).map((row) => ({ tech: row.kind === 'tech', reading: ofBrief(row) })).filter((each): each is { tech: boolean; reading: Reading } => each.reading !== null && each.reading.kind === 'news');
    return all.sort((a, b) => (b.reading.since ?? '').localeCompare(a.reading.since ?? ''));
  }, [rows]);
  const short = stories.filter((each) => isShort(each.reading)).map((each) => each.reading);
  const news = stories.filter((each) => !isShort(each.reading));
  const outlets = useMemo(() => [...new Set(news.filter((each) => !each.tech).map((each) => each.reading.from ?? ''))].filter(Boolean).sort(), [news]);
  const fitting = news.filter((each) => (only === 'all' ? !each.tech : only === 'tech' ? each.tech : each.reading.from === only)).map((each) => each.reading);
  const shown = fitting.slice(0, many);
  const newest = news.find((each) => !each.tech)?.reading.since;
  useEffect(() => {
    if (newest === undefined) return;
    const timer = window.setTimeout(() => keepNewsSeen(newest), 4000);
    return () => window.clearTimeout(timer);
  }, [newest]);
  const turn = (to: string) => {
    setOnly(to);
    setMany(STEP);
  };
  const was = new Set(opened.map((each) => each.thing.id));
  const line = seen === null ? -1 : shown.findIndex((each) => (each.since ?? '') <= seen);
  const dayOf = (reading: Reading) => new Date(reading.since ?? today).toDateString();
  const dayName = (reading: Reading) => (dayOf(reading) === new Date(today).toDateString() ? 'Today' : dayOf(reading) === new Date(today - 86400000).toDateString() ? 'Yesterday' : 'Before that');

  if (rows === null) return <Waiting busy failed={null} again={() => undefined} tall />;
  if (stories.length === 0) return <Waiting busy={false} failed="No news came. Is the phone online?" again={() => window.location.reload()} />;
  return (
    <>
      <p className="way-words way-slide" role="group" aria-label="Whose news">
        {[{ id: 'all', label: 'All news' }, { id: 'tech', label: 'Technology' }, ...outlets.map((each) => ({ id: each, label: each }))].map((each) => (
          <button key={each.id} type="button" aria-pressed={only === each.id} onClick={() => turn(each.id)} data-explain={each.id === 'all' ? 'Shows the news of every paper and station we read.' : `Shows only ${each.label}.`}>
            {each.label}
          </button>
        ))}
      </p>
      {only === 'all' && short.length > 0 ? (
        <section className="way-short" aria-label="The world in short">
          <h3>The world in short</h3>
          <ul>
            {short.slice(0, 4).map((each) => (
              <li key={each.id}>
                <Opens reading={each}>{each.title}</Opens>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
      <ul className="way-news">
        {shown.map((each, n) => (
          <Fragment key={each.id}>
            {n === line && n > 0 ? (
              <li className="way-had">
                <span>You had read to here</span>
              </li>
            ) : null}
            {n === 0 || dayName(each) !== dayName(shown[n - 1]) ? (
              <li>
                <h3>{dayName(each)}</h3>
              </li>
            ) : null}
            <li data-was={was.has(each.id) || undefined}>
              <Opens reading={each}>
                <b>{each.title}</b>
                {each.about && each.about !== each.title ? <small>{each.about}</small> : null}
                <i>
                  {each.from} · {agoWords(each.since ?? '', today)}
                  {was.has(each.id) ? ' · opened' : ''}
                </i>
              </Opens>
            </li>
          </Fragment>
        ))}
      </ul>
      {fitting.length > many ? (
        <button type="button" className="way-key" onClick={() => setMany(many + STEP)} data-explain="Shows older news below these.">
          Older news
        </button>
      ) : null}
    </>
  );
}
