'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { Waiting } from './Kino';
import Pic from './Pic';
import { firstOf } from './Showing';
import { factsOf } from './things';
import { askFilms, askVideos, useList } from './use-lists';
import { Tube } from './Videos';
import type { Play, WatchPart } from './WatchView';

const ASKED: Readonly<Record<WatchPart, string>> = { kino: 'A film or a series', youtube: 'Anything on YouTube', all: 'Any video' };

/** FIND, in the view one is in: what is found comes while one types, and a touch on it plays. */
export default function Find({ part, today, onPlay }: { part: WatchPart; today: number; onPlay: Play }) {
  const [typed, setTyped] = useState('');
  const [words, setWords] = useState('');
  const [music, setMusic] = useState<'off' | 'only'>('off');
  const field = useRef<HTMLInputElement>(null);
  useEffect(() => field.current?.focus(), []);
  useEffect(() => {
    const timer = window.setTimeout(() => setWords(typed.trim().length < 2 ? '' : typed.trim()), 320);
    return () => window.clearTimeout(timer);
  }, [typed]);
  const kino = part === 'kino';
  const films = useList(kino && words !== '' ? `find:movies:${words}` : null, (page, signal) => askFilms('movies', words, page, signal));
  const shows = useList(kino && words !== '' ? `find:shows:${words}` : null, (page, signal) => askFilms('shows', words, page, signal));
  const videos = useList(!kino && words !== '' ? `find:${part}:${words}` : null, (page, signal) => askVideos(words, part === 'youtube' ? ['youtube', 'peertube'] : ['youtube', 'internet_archive', 'peertube'], page, signal));
  const titles = useMemo(() => {
    const low = words.toLowerCase();
    // The name itself first, then those that begin with it; else as the list gave them, films and series in turn.
    const both = Array.from({ length: Math.max(films.things.length, shows.things.length) }, (_, n) => [films.things[n], shows.things[n]]).flat().filter((each) => each !== undefined);
    const near = (title: string) => (title.toLowerCase() === low ? 0 : title.toLowerCase().startsWith(low) ? 1 : 2);
    return both.map((thing, at) => ({ thing, at })).sort((a, b) => near(a.thing.title) - near(b.thing.title) || a.at - b.at).map((each) => each.thing);
  }, [films.things, shows.things, words]);
  const found = kino ? titles : music === 'only' ? videos.things.filter((thing) => thing.music) : videos.things;
  const clips = kino ? 0 : videos.things.filter((thing) => thing.music).length;
  const busy = words !== typed.trim() && typed.trim().length > 1 ? true : kino ? films.busy || shows.busy : videos.busy;
  const failed = kino ? (films.failed ?? shows.failed) : videos.failed;

  return (
    <section className="way-find" aria-label="Find">
      <div className="way-find-line">
        <input ref={field} value={typed} onChange={(event) => setTyped(event.target.value)} placeholder={ASKED[part]} aria-label={ASKED[part]} autoComplete="off" autoCapitalize="off" autoCorrect="off" spellCheck={false} enterKeyHint="search" onKeyDown={(event) => (event.key === 'Enter' ? field.current?.blur() : undefined)} />
        {typed !== '' ? (
          <button
            type="button"
            onClick={() => {
              setTyped('');
              field.current?.focus();
            }}
            data-explain="Takes away what you typed, to look for something else."
          >
            Clear
          </button>
        ) : null}
      </div>
      <div className="way-find-found">
        {clips > 0 ? (
          <p className="way-words">
            <button type="button" aria-pressed={music === 'only'} onClick={() => setMusic((now) => (now === 'only' ? 'off' : 'only'))} data-explain="Shows only the music videos among these. Touch it again and everything comes back.">
              Only music videos ({clips})
            </button>
          </p>
        ) : null}
        <p role="status" className="sr-only">
          {words === '' ? '' : busy ? 'Looking' : `${found.length} found`}
        </p>
        {kino ? (
          <ul className="way-films">
            {found.map((thing) => (
              <li key={thing.id}>
                <button type="button" onClick={() => onPlay(firstOf(thing), found)} data-explain="Plays this.">
                  <Pic thing={thing} />
                  <span>
                    <b>{thing.title}</b>
                    <i>{factsOf(thing, today, true)}</i>
                    {thing.about ? <small>{thing.about}</small> : null}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <ul className="way-videos">
            {found.map((thing) => (
              <Tube key={thing.id} thing={thing} today={today} told={part === 'all' || thing.platform !== 'youtube'} onPlay={() => onPlay(firstOf(thing), found)} />
            ))}
          </ul>
        )}
        {words !== '' && (busy || found.length === 0) ? <Waiting busy={busy} failed={failed ?? `Nothing by “${words}”.`} again={kino ? films.again : videos.again} tall={found.length === 0} /> : null}
        {!kino && !busy && videos.more !== null ? (
          <button type="button" className="way-key" onClick={videos.more} data-explain="Brings more of what was found.">
            More
          </button>
        ) : null}
      </div>
    </section>
  );
}
