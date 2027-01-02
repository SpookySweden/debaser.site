'use client';

import Link from 'next/link';
import { useMemo, useState } from 'react';
import FindLine, { useTyped } from './FindLine';
import { Waiting } from './Kino';
import Row from './Row';
import { firstOf } from './Showing';
import { askFilms, askVideos, useList } from './use-lists';
import { useSteady } from './use-steady';
import type { Play, WatchPart } from './WatchView';

const ASKED: Readonly<Record<WatchPart, string>> = { kino: 'A film or a series', youtube: 'Anything on YouTube', all: 'Anything to watch' };

/** FIND, in the view one is in: what is found comes while one types, and a touch on it plays. */
export default function Find({ part, today, had, onPlay, onLeave }: { part: WatchPart; today: number; /** What was typed when one left for the whole list. */ had: string; onPlay: Play; onLeave: (typed: string) => void }) {
  const { typed, setTyped, words, coming } = useTyped(had);
  const [music, setMusic] = useState<'off' | 'only'>('off');
  const kino = part === 'kino';
  const named = part !== 'youtube';
  const films = useList(named && words !== '' ? `find:movies:${words}` : null, (page, signal) => askFilms('movies', words, page, signal));
  const shows = useList(named && words !== '' ? `find:shows:${words}` : null, (page, signal) => askFilms('shows', words, page, signal));
  const videos = useList(!kino && words !== '' ? `find:${part}:${words}` : null, (page, signal) => askVideos(words, part === 'youtube' ? ['youtube', 'peertube'] : ['youtube', 'internet_archive', 'peertube'], page, signal));
  const titles = useMemo(() => {
    const low = words.toLowerCase();
    // The name itself first, then those that begin with it; else as the list gave them, films and series in turn.
    const both = Array.from({ length: Math.max(films.things.length, shows.things.length) }, (_, n) => [films.things[n], shows.things[n]]).flat().filter((each) => each !== undefined);
    const near = (title: string) => (title.toLowerCase() === low ? 0 : title.toLowerCase().startsWith(low) ? 1 : 2);
    return both.map((thing, at) => ({ thing, at })).sort((a, b) => near(a.thing.title) - near(b.thing.title) || a.at - b.at).map((each) => each.thing);
  }, [films.things, shows.things, words]);
  // (In ALL the titles that bear the name stand first, then the videos.)
  const low = words.toLowerCase();
  const asking = films.busy || shows.busy || videos.busy;
  const mixed = kino ? titles : [...(named ? titles.filter((thing) => thing.title.toLowerCase().includes(low)).slice(0, 4) : []), ...videos.things];
  const steady = useSteady(words, mixed, asking);
  const found = music === 'only' && !kino ? steady.filter((thing) => thing.music) : steady;
  const clips = kino ? 0 : steady.filter((thing) => thing.music).length;
  const busy = coming || asking;
  const failed = kino ? (films.failed ?? shows.failed) : videos.failed;

  return (
    <section className="way-find" aria-label="Find">
      <FindLine asked={ASKED[part]} typed={typed} onTyped={setTyped} />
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
        <ul className="way-list">
          {found.map((thing) => (
            <Row key={thing.id} thing={thing} today={today} told={part !== 'youtube' || thing.platform !== 'youtube'} onPlay={() => onPlay(firstOf(thing), found)} />
          ))}
        </ul>
        {words !== '' && (busy || found.length === 0) ? <Waiting busy={busy} failed={failed ?? `Nothing by “${words}”.`} again={kino ? films.again : videos.again} tall={found.length === 0} /> : null}
        {!kino && !busy && videos.more !== null ? (
          <button type="button" className="way-key" onClick={videos.more} data-explain="Brings more of what was found.">
            More
          </button>
        ) : null}
        {words !== '' && !busy ? (
          <p className="way-also">
            <Link href={`/m/media?q=${encodeURIComponent(words)}`} onClick={() => onLeave(typed)} data-explain="Asks every source for these words: videos, sound, pictures and reading, in one list. The phone's back leads here again.">
              Look everywhere for “{words}”
            </Link>
          </p>
        ) : null}
      </div>
    </section>
  );
}
