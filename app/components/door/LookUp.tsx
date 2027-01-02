'use client';

import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { dyeFor, useSketch } from '../../lib/door/try-store';
import { hear, hush, useHeard } from '../../lib/door/hear';
import { lookUpPictures, lookUpSongs, mayAsk, READY, stillOf, type Found, type Look } from '../../lib/door/lookup';
import type { Picture, Song } from '../../lib/door/try-store';
import { dyeOf } from './Face';

/**
 * Looking something up by a word and taking it by touching it: a face (still or moving) or a song, one that can be heard before it
 * is taken. What was found lies there large, as many as the page holds; a touch takes one, and nothing is taken that was not touched.
 * The same piece serves the walk in and one's own page afterwards.
 */
const WORDS: Record<'face' | 'song', readonly string[]> = {
  face: ['cat', 'moth', 'horse', 'night', 'robot', 'flower', 'painting', 'city', 'ghost'],
  song: ['piano', 'rain', 'disco', 'guitar', '1977', 'slow', 'loud', 'night'],
};
/** What lies there before anything is looked for: a word to look for, or for songs the shelf itself, which needs no search at all. */
const FIRST = { face: WORDS.face[0], song: READY } as const;
const TYPING_MS = 450;

type Answer<Thing> = Found<Thing> & { key: string };

function useLookUp<Thing>(key: string, ask: () => Promise<Found<Thing>>) {
  const [answer, setAnswer] = useState<Answer<Thing> | null>(null);
  const asking = useRef(ask);
  useEffect(() => {
    asking.current = ask;
  });
  useEffect(() => {
    let here = true;
    const timer = window.setTimeout(() => {
      void asking
        .current()
        .catch(() => ({ things: [] as Thing[], from: '' }))
        .then((found) => {
          if (here) setAnswer({ key, ...found });
        });
    }, 0);
    return () => {
      here = false;
      window.clearTimeout(timer);
    };
  }, [key]);
  return answer;
}

/**
 * What was found, with what one already has before it, as long as one has not looked for anything yet: coming back to a step, or
 * opening another face on one's own page, never changes what is there.
 */
function useHad<Thing>(key: string, found: readonly Thing[] | undefined, taken: Thing | null, same: (one: Thing, two: Thing) => boolean): readonly Thing[] {
  const [had] = useState({ key, taken });
  return useMemo(() => {
    const things = found ?? [];
    if (had.taken === null || had.key !== key) return things;
    const mine = had.taken;
    return [mine, ...things.filter((each) => !same(each, mine))];
  }, [found, had, key, same]);
}
const samePicture = (one: Picture, two: Picture) => one.src === two.src;
const sameSong = (one: Song, two: Song) => one.title === two.title && one.credit === two.credit;

/** The words looked for: what is typed once the hand rests, or a word that was touched, at once. */
function useWords(what: 'face' | 'song') {
  const [typed, setTyped] = useState('');
  const [asked, setAsked] = useState<string>(FIRST[what]);
  useEffect(() => {
    const words = typed.trim();
    if (words.length < 2) return;
    const timer = window.setTimeout(() => setAsked(words), TYPING_MS);
    return () => window.clearTimeout(timer);
  }, [typed]);
  const field = (
    <>
      <input className="door-look-field" type="search" value={typed} onChange={(event) => setTyped(event.target.value)} placeholder={what === 'face' ? 'Look for anything' : 'A song, or who made it'} aria-label={what === 'face' ? 'Look for a picture' : 'Look for a song'} maxLength={60} enterKeyHint="search" autoComplete="off" onKeyDown={(event) => (event.key === 'Enter' ? event.currentTarget.blur() : undefined)} data-door-look />
      <div className="door-look-words" role="group" aria-label="Words to look for">
        {[...(what === 'song' ? [READY] : []), ...WORDS[what]].map((word) => (
          <button
            key={word}
            type="button"
            className="door-word"
            aria-pressed={asked === word}
            onClick={() => {
              setTyped('');
              setAsked(word);
            }}
            data-door-look-word={word}
            data-explain={word === READY ? 'Shows the songs of our own shelf.' : 'Looks for this word.'}
          >
            {word === READY ? 'OUR SHELF' : word}
          </button>
        ))}
      </div>
    </>
  );
  return { asked, field };
}

export function FaceLookUp({ taken, onTake }: { taken: Picture | null; onTake: (picture: Picture) => void }) {
  const { asked, field } = useWords('face');
  const [look, setLook] = useState<Look>('picture');
  const key = `${look}:${asked}`;
  const answer = useLookUp(key, () => (mayAsk(asked) ? lookUpPictures(asked, look) : Promise.resolve({ things: [], from: '' })));
  const things = useHad(key, answer?.things, taken, samePicture);
  const last = useRef('');
  const take = (picture: Picture) => {
    last.current = picture.src;
    onTake(picture);
    // A moving face stands still among others: its first picture is made once, here.
    if (picture.moves) void stillOf(picture.small).then((still) => (last.current === picture.src ? onTake({ ...picture, still }) : undefined));
  };
  return (
    <div className="door-look">
      <div className="door-look-kinds" role="group" aria-label="Which pictures">
        <button type="button" className="door-word" aria-pressed={look === 'picture'} onClick={() => setLook('picture')} data-door-kind="picture" data-explain="Looks for pictures that stand still.">
          PICTURES
        </button>
        <button type="button" className="door-word" aria-pressed={look === 'moving'} onClick={() => setLook('moving')} data-door-kind="moving" data-explain="Looks for GIFs, pictures that move.">
          GIFS
        </button>
        <OwnPicture onPicture={take} />
      </div>
      {field}
      <Things
        asked={key}
        waiting={answer === null || answer.key !== key}
        refused={!mayAsk(asked)}
        things={things}
        idOf={(each) => each.src}
        taken={taken?.src ?? null}
        onTake={take}
        draw={(each) => (
          // Shown from where they lie; never copied by looking.
          // eslint-disable-next-line @next/next/no-img-element
          <img src={each.small} alt={each.title} loading="lazy" draggable={false} referrerPolicy="no-referrer" />
        )}
        label={(each) => each.title || 'a picture'}
      />
      <p className="door-look-from">{answer?.from ?? ''}</p>
    </div>
  );
}

export function SongLookUp({ taken, onTake }: { taken: Song | null; onTake: (song: Song) => void }) {
  const { asked, field } = useWords('song');
  // What is kept on a profile is played there for its own sake: with accounts behind the door only songs that are free for that.
  const shelfOnly = useSketch().which === 'real';
  const answer = useLookUp(asked, () => (mayAsk(asked) ? lookUpSongs(asked) : Promise.resolve({ things: [], from: '' })));
  const things = useHad(asked, answer?.things, taken, sameSong);
  const heard = useHeard();
  useEffect(() => hush, []);
  const take = (song: Song) => {
    if (song.hear === null) hush();
    else hear(song.hear);
    onTake(song);
  };
  return (
    <div className="door-look door-look-songs">
      {shelfOnly ? null : field}
      <Things
        asked={asked}
        waiting={answer === null || answer.key !== asked}
        note={answer?.key === asked ? answer.note : undefined}
        refused={!mayAsk(asked)}
        things={things}
        idOf={(each) => `${each.title} ${each.credit}`}
        taken={taken === null ? null : `${taken.title} ${taken.credit}`}
        onTake={take}
        draw={(each) => (
          <>
            {/* (Over the cover's foot: nothing beside or under it moves when a song begins.) */}
            <span className="door-look-cover">
              <SongCover of={each} />
              {heard !== null && heard === each.hear ? <em>PLAYING</em> : null}
            </span>
            <span className="door-look-song">
              {/* (Without a cover its name is written there already, large.) */}
              {each.cover === null ? null : <strong>{each.title}</strong>}
              <span>{each.credit}</span>
            </span>
          </>
        )}
        label={(each) => `${each.title}, ${each.credit}`}
      />
      <div className="door-look-from door-look-apple">
        <span>{answer?.from ?? ''}</span>
        {taken === null ? null : <AtApple song={taken} />}
      </div>
    </div>
  );
}

/** The way to a song's own page at Apple, under Apple's own badge, as it asks wherever half a minute of one is heard. */
export function AtApple({ song }: { song: Song }) {
  return song.page === undefined ? null : (
    <a className="door-apple" href={song.page} target="_blank" rel="noreferrer" data-door-apple data-explain="Opens this song at Apple Music, in a new tab.">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="https://toolbox.marketingtools.apple.com/api/v2/badges/listen-on-apple-music/badge/en-us" alt={`Listen to ${song.title} on Apple Music`} draggable={false} referrerPolicy="no-referrer" />
    </a>
  );
}

/** A song's cover: its own, shown from where it lies, over its name in large letters, which stay where there is none or it does not come. */
export function SongCover({ of }: { of: Song }) {
  const [gone, setGone] = useState<string | null>(null);
  return (
    <span className="door-cover" style={dyeOf(dyeFor(of.title))}>
      <span aria-hidden="true">{of.title}</span>
      {of.cover === null || gone === of.cover ? null : (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={of.cover} alt="" loading="lazy" draggable={false} referrerPolicy="no-referrer" onError={() => setGone(of.cover)} />
      )}
    </span>
  );
}

function Things<Thing>({ asked, waiting, note, refused, things, idOf, taken, onTake, draw, label }: { asked: string; waiting: boolean; /** Said over what lies here, when it is not what was asked for. */ note?: string; refused: boolean; things: readonly Thing[]; idOf: (thing: Thing) => string; taken: string | null; onTake: (thing: Thing) => void; draw: (thing: Thing) => React.ReactNode; label: (thing: Thing) => string }) {
  const box = useRef<HTMLDivElement>(null);
  // New things begin at their beginning.
  useLayoutEffect(() => {
    box.current?.scrollTo({ left: 0, top: 0, behavior: 'instant' });
  }, [asked, things, waiting]);
  const none = refused ? 'We do not look for that here.' : things.length === 0 && !waiting ? 'Nothing found. Another word?' : (note ?? null);
  return (
    <div ref={box} className="door-things" aria-busy={waiting} data-waiting={waiting || undefined} data-door-things>
      {none === null ? null : (
        <p className="door-read" role="status" data-door-note>
          {none}
        </p>
      )}
      {things.map((each, index) => (
        <button key={idOf(each)} type="button" aria-pressed={idOf(each) === taken} aria-label={label(each)} onClick={() => onTake(each)} data-door-thing={index} data-explain="Takes this one: it is yours until you touch another.">
          {draw(each)}
        </button>
      ))}
    </div>
  );
}

/** A picture of one's own, from the phone or the computer, cut to a square no larger than it is ever shown. */
function OwnPicture({ onPicture }: { onPicture: (picture: Picture) => void }) {
  const SIDE = 900;
  const take = async (file: File | undefined) => {
    if (file === undefined) return;
    const shot = await createImageBitmap(file).catch(() => null);
    if (shot === null) return;
    const side = Math.min(shot.width, shot.height);
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = Math.min(SIDE, side);
    canvas.getContext('2d')?.drawImage(shot, (shot.width - side) / 2, (shot.height - side) / 2, side, side, 0, 0, canvas.width, canvas.height);
    const src = canvas.toDataURL('image/jpeg', 0.86);
    onPicture({ src, small: src, moves: false, title: 'My own picture', by: '' });
  };
  return (
    <label className="door-word door-file">
      MY OWN
      <input type="file" accept="image/*" className="sr-only" onChange={(event) => void take(event.target.files?.[0])} data-door-file />
    </label>
  );
}
