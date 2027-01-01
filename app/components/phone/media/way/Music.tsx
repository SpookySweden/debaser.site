'use client';

import { useMemo, type ReactNode } from 'react';
import { SOUND_SORTS } from '../../../../lib/web/shelf';
import type { Hearing } from './hear';
import { Waiting } from './Kino';
import Row from './Row';
import { firstOf } from './Showing';
import SoundGoOn from './SoundGoOn';
import SoundRow from './SoundRow';
import type { Sound } from './sounds';
import type { Watch } from './things';
import { askSounds, askVideos, useList } from './use-lists';
import { useHeld } from './use-held';
import type { Play } from './WatchView';

export type Sieve = 'all' | 'songs' | 'videos';
const SIEVES: readonly { id: Sieve; label: string; explain: string }[] = [
  { id: 'all', label: 'All', explain: 'Shows songs, and music videos among them.' },
  { id: 'songs', label: 'Songs', explain: 'Shows only what is to be heard.' },
  { id: 'videos', label: 'Music videos', explain: 'Shows only music videos, told by their titles and who put them up.' },
];
/** What YouTube is asked for each sort. */
const CLIPS: Readonly<Record<string, string>> = { concerts: 'full concert live', classical: 'classical orchestra live concert', dance: 'big band swing live', ambient: 'ambient music video', jazz: 'jazz live concert', blues: 'blues live concert' };

/** Songs, music videos, or both: after every third song a video, so neither hides the other. */
export function SongsAndVideos({ sounds, videos, sieve, today, hearing, play }: { sounds: readonly Sound[]; videos: readonly Watch[]; sieve: Sieve; today: number; hearing: Hearing; play: Play }) {
  const rows: ReactNode[] = [];
  const song = (each: Sound, n: number) => <SoundRow key={each.id} sound={each} among={sounds} hearing={hearing} first={n < 5} />;
  const clip = (each: Watch) => <Row key={each.id} thing={each} today={today} told={false} onPlay={() => play(firstOf(each), videos)} />;
  if (sieve === 'songs') rows.push(...sounds.map(song));
  else if (sieve === 'videos') rows.push(...videos.map(clip));
  else {
    let next = 0;
    sounds.forEach((each, n) => {
      rows.push(song(each, n));
      if (n % 3 === 2 && next < videos.length) rows.push(clip(videos[next++]));
    });
    rows.push(...videos.slice(next).map(clip));
  }
  return <ul className="way-list way-sounds">{rows}</ul>;
}

/** The filter itself: the same words in the list and in what FIND finds. */
export function Sieves({ sieve, onSieve }: { sieve: Sieve; onSieve: (to: Sieve) => void }) {
  return (
    <p className="way-words way-line" role="group" aria-label="Songs or music videos">
      {SIEVES.map((each) => (
        <button key={each.id} type="button" aria-pressed={sieve === each.id} onClick={() => onSieve(each.id)} data-explain={`${each.explain} Touch another word for the others.`}>
          {each.label}
        </button>
      ))}
    </p>
  );
}

/** MUSIC: a sort of music, a touch, and it plays on by itself. */
export default function Music({ today, hearing, play }: { today: number; hearing: Hearing; play: Play }) {
  const [sort, setSort] = useHeld('music', 'jazz');
  const [sieve, setSieve] = useHeld<Sieve>('music:sieve', 'all');
  const label = SOUND_SORTS.songs.find((each) => each.id === sort)?.label ?? '';
  const songs = useList<Sound>(`songs:${sort}`, (page, signal) => askSounds({ of: 'songs', sort }, page, signal), true);
  const clips = useList(sieve === 'songs' ? null : `clips:${sort}`, (page, signal) => askVideos(CLIPS[sort] ?? `${label.replace(/['’]/g, '')} official music video`, ['youtube'], page, signal), true);
  const videos = useMemo(() => clips.things.filter((each) => each.music), [clips.things]);
  const list = sieve === 'videos' ? clips : songs;
  const empty = sieve === 'videos' ? videos.length === 0 : songs.things.length === 0;
  return (
    <>
      <SoundGoOn kinds={['song']} title="Heard lately" hearing={hearing} />
      <p className="way-words way-slide" role="group" aria-label="What sort of music">
        {SOUND_SORTS.songs.map((each) => (
          <button key={each.id} type="button" aria-pressed={sort === each.id} onClick={() => setSort(each.id)} data-explain={`Shows ${each.label.toLowerCase()}: what most people hear first.`}>
            {each.label}
          </button>
        ))}
      </p>
      <Sieves sieve={sieve} onSieve={setSieve} />
      {/* (The songs hold the page's order: videos come among them only when both are there.) */}
      {empty ? <Waiting busy={list.busy} failed={list.failed} again={list.again} tall /> : <SongsAndVideos sounds={songs.things} videos={sieve === 'all' && clips.busy ? [] : videos} sieve={sieve} today={today} hearing={hearing} play={play} />}
      {!empty && list.busy ? <Waiting busy failed={null} again={list.again} /> : null}
      {list.more !== null ? (
        <button type="button" className="way-key" onClick={list.more} data-explain="Brings more of them.">
          More
        </button>
      ) : null}
    </>
  );
}
