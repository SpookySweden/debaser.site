'use client';

import { useMemo, type ReactNode } from 'react';
import type { Hearing } from './hear';
import FindLine, { useTyped } from './FindLine';
import { Waiting } from './Kino';
import type { ListenPart } from './ListenView';
import { Sieves, SongsAndVideos, type Sieve } from './Music';
import { nearness } from './readings';
import SoundRow from './SoundRow';
import { onceEach, type Sound } from './sounds';
import { askSounds, askVideos, useList } from './use-lists';
import { useHeld } from './use-held';
import type { Play } from './WatchView';

const ASKED: Readonly<Record<ListenPart, string>> = { music: 'A song or a singer', radio: 'A radio show', aloud: 'A book read aloud' };
const NAMES: Readonly<Record<ListenPart, string>> = { music: 'Music', radio: 'Radio', aloud: 'Read aloud' };
const ORDER: readonly ListenPart[] = ['music', 'aloud', 'radio'];
const FEW = 4;

/** FIND behind LISTEN: the part one is in first and whole, a few of each other under it. */
export default function FindListen({ part, today, hearing, play, onPressed }: { part: ListenPart; today: number; hearing: Hearing; play: Play; onPressed: (sound: Sound) => void }) {
  const { typed, setTyped, words, coming } = useTyped();
  const [sieve, setSieve] = useHeld<Sieve>('find:music:sieve', 'all');
  const songs = useList<Sound>(words === '' ? null : `find:songs:${words}`, (page, signal) => askSounds({ of: 'songs', q: words }, page, signal));
  const aloud = useList<Sound>(words === '' ? null : `find:aloud:${words}`, (page, signal) => askSounds({ of: 'aloud', q: words }, page, signal));
  const radio = useList<Sound>(words === '' ? null : `find:radio:${words}`, (page, signal) => askSounds({ of: 'radio', q: words }, page, signal));
  const clips = useList(words === '' ? null : `find:clips:${words}`, (page, signal) => askVideos(`${words} music video`, ['youtube'], page, signal));
  const near = (things: readonly Sound[]) => things.map((each, at) => ({ each, at, near: Math.min(nearness(each.title, words), nearness(each.by ?? '', words)) })).sort((a, b) => a.near - b.near || a.at - b.at).map(({ each }) => each);
  const videos = useMemo(() => clips.things.filter((each) => each.music), [clips.things]);
  const found: Readonly<Record<ListenPart, readonly Sound[]>> = { music: near(songs.things), aloud: onceEach(near(aloud.things)), radio: onceEach(near(radio.things)) };
  const rows = (things: readonly Sound[]): ReactNode => (
    <ul className="way-list way-sounds" data-large>
      {things.map((each) => (
        <SoundRow key={each.id} sound={each} among={things} hearing={hearing} onPressed={onPressed} />
      ))}
    </ul>
  );
  const list = part === 'music' ? (sieve === 'videos' ? clips : songs) : part === 'aloud' ? aloud : radio;
  const busy = coming || list.busy || (part === 'music' && sieve === 'all' && clips.busy);
  const empty = part === 'music' ? (sieve === 'songs' || found.music.length > 0 ? found.music.length === 0 : videos.length === 0) : found[part].length === 0;
  const nothing = part === 'music' && sieve === 'videos' ? videos.length === 0 : empty;
  const others = ORDER.filter((each) => each !== part && found[each].length > 0);
  return (
    <section className="way-find" aria-label="Find something to hear">
      <FindLine asked={ASKED[part]} typed={typed} onTyped={setTyped} />
      <div className="way-find-found">
        {part === 'music' && words !== '' ? <Sieves sieve={sieve} onSieve={setSieve} /> : null}
        <p role="status" className="sr-only">
          {words === '' ? '' : busy ? 'Looking' : `${found[part].length + (part === 'music' ? videos.length : 0)} found`}
        </p>
        {words === '' && !coming ? null : !busy && nothing && list.failed === null && others.length > 0 ? (
          <p className="way-find-not">Nothing in {NAMES[part].toLowerCase()}, but here:</p>
        ) : busy || nothing ? (
          <Waiting busy={busy} failed={list.failed ?? `Nothing in ${NAMES[part].toLowerCase()} by “${words}”.`} again={list.again} />
        ) : part === 'music' ? (
          <SongsAndVideos sounds={found.music} videos={videos} sieve={sieve} today={today} hearing={hearing} play={play} />
        ) : (
          rows(found[part])
        )}
        {!busy && list.more !== null ? (
          <button type="button" className="way-key" onClick={list.more} data-explain="Brings more of what was found.">
            More
          </button>
        ) : null}
        {busy || words === ''
          ? null
          : others.map((each) => (
              <section key={each} aria-label={NAMES[each]}>
                <h3>{NAMES[each]}</h3>
                {rows(found[each].slice(0, FEW))}
              </section>
            ))}
      </div>
    </section>
  );
}
