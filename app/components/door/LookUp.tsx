'use client';

import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { hear, hush, useHeard } from '../../lib/door/hear';
import { lookUpPictures, lookUpSongs, mayAsk, stillOf, type Look } from '../../lib/door/lookup';
import type { Picture, Song } from '../../lib/door/try-store';

/**
 * Looking something up by a word and taking it by touching it: a face (still or moving) or a song, one that can be heard before it
 * is taken. Two ways to look through what was found: `grid`, many at once, a touch takes one (sketch A); `riffle`, one large at a
 * time, and the one a hand brings to the middle is taken (sketch B). Nothing is ever taken that was not touched. The same piece serves the walk in and one's own page afterwards.
 */
type Way = 'grid' | 'riffle';
const WORDS: Record<'face' | 'song', readonly string[]> = {
  face: ['cat', 'moth', 'horse', 'night', 'robot', 'flower', 'painting', 'city', 'ghost'],
  song: ['piano', 'rain', 'disco', 'guitar', '1977', 'slow', 'loud', 'night'],
};
const TYPING_MS = 450;

type Answer<Thing> = { key: string; things: Thing[]; from: string };

function useLookUp<Thing>(key: string, ask: () => Promise<{ things: Thing[]; from: string }>) {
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

/** Something else is looked for than before. */
function useAnew(key: string, onAnew: (() => void) | undefined) {
  const before = useRef(key);
  const tell = useRef(onAnew);
  useEffect(() => {
    tell.current = onAnew;
  });
  useEffect(() => {
    if (before.current === key) return;
    before.current = key;
    tell.current?.();
  }, [key]);
}

/** The words looked for: what is typed once the hand rests, or a word that was touched, at once. */
function useWords(what: 'face' | 'song') {
  const [typed, setTyped] = useState('');
  const [asked, setAsked] = useState(WORDS[what][0]);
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
        {WORDS[what].map((word) => (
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
            data-explain="Looks for this word."
          >
            {word}
          </button>
        ))}
      </div>
    </>
  );
  return { asked, field };
}

export function FaceLookUp({ how, taken, onTake, onAnew }: { how: Way; taken: Picture | null; onTake: (picture: Picture) => void; /** Other things are laid out now. */ onAnew?: () => void }) {
  const { asked, field } = useWords('face');
  const [look, setLook] = useState<Look>('picture');
  const key = `${look}:${asked}`;
  useAnew(key, onAnew);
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
    <div className="door-look" data-how={how}>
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
        how={how}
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
          <img src={how === 'riffle' ? each.src : each.small} alt={each.title} loading="lazy" draggable={false} referrerPolicy="no-referrer" />
        )}
        label={(each) => each.title || 'a picture'}
      />
      <p className="door-look-from">{answer?.from ?? ''}</p>
    </div>
  );
}

export function SongLookUp({ how, taken, onTake, onAnew }: { how: Way; taken: Song | null; onTake: (song: Song) => void; /** Other things are laid out now. */ onAnew?: () => void }) {
  const { asked, field } = useWords('song');
  useAnew(asked, onAnew);
  const answer = useLookUp(asked, () => (mayAsk(asked) ? lookUpSongs(asked) : Promise.resolve({ things: [], from: '' })));
  const things = useHad(asked, answer?.things, taken, sameSong);
  const heard = useHeard();
  useEffect(() => hush, []);
  const touched = useRef(false);
  const take = (song: Song) => {
    if (song.hear !== null && (how === 'grid' || touched.current)) hear(song.hear);
    onTake(song);
  };
  return (
    <div className="door-look door-look-songs" data-how={how} onPointerDown={() => (touched.current = true)} onKeyDown={() => (touched.current = true)}>
      {field}
      <Things
        how={how}
        asked={asked}
        waiting={answer === null || answer.key !== asked}
        refused={!mayAsk(asked)}
        things={things}
        idOf={(each) => `${each.title} ${each.credit}`}
        taken={taken === null ? null : `${taken.title} ${taken.credit}`}
        onTake={take}
        draw={(each) => (
          <>
            {each.cover === null ? null : (
              // The song's own cover, shown from where it lies.
              // eslint-disable-next-line @next/next/no-img-element
              <img src={each.cover} alt="" loading="lazy" draggable={false} referrerPolicy="no-referrer" />
            )}
            <span className="door-look-song">
              <strong>{each.title}</strong>
              <span>
                {how === 'grid' && heard !== null && heard === each.hear ? <em>PLAYING</em> : null} {each.credit}
              </span>
            </span>
          </>
        )}
        label={(each) => `${each.title}, ${each.credit}`}
      />
      <p className="door-look-from">{answer?.from ?? ''}</p>
    </div>
  );
}

function Things<Thing>({ how, asked, waiting, refused, things, idOf, taken, onTake, draw, label }: { how: Way; asked: string; waiting: boolean; refused: boolean; things: readonly Thing[]; idOf: (thing: Thing) => string; taken: string | null; onTake: (thing: Thing) => void; draw: (thing: Thing) => React.ReactNode; label: (thing: Thing) => string }) {
  const box = useRef<HTMLDivElement>(null);
  const middle = useRef(-1);
  /** Whether a hand has been on what lies here now. */
  const handled = useRef(false);
  const hand = () => {
    handled.current = true;
  };
  const settle = () => {
    const on = box.current;
    if (how !== 'riffle' || on === null || !handled.current) return;
    const centre = on.scrollLeft + on.clientWidth / 2;
    const gaps = [...on.children].map((each) => Math.abs((each as HTMLElement).offsetLeft + (each as HTMLElement).offsetWidth / 2 - centre));
    const near = gaps.indexOf(Math.min(...gaps));
    if (near < 0 || near === middle.current || things[near] === undefined) return;
    middle.current = near;
    onTake(things[near]);
  };
  // New things begin at their beginning, and none of them is taken yet.
  useLayoutEffect(() => {
    middle.current = -1;
    handled.current = false;
    box.current?.scrollTo({ left: 0, top: 0, behavior: 'instant' });
  }, [asked, things, waiting]);
  const resting = useRef(0);
  const touch = (index: number) => {
    onTake(things[index]);
    middle.current = index;
    const on = box.current;
    const thing = on?.children[index] as HTMLElement | undefined;
    if (how === 'riffle' && on !== null && thing !== undefined) on.scrollTo({ left: thing.offsetLeft - (on.clientWidth - thing.offsetWidth) / 2, behavior: 'smooth' });
  };
  const none = refused ? 'We do not look for that here.' : things.length === 0 && !waiting ? 'Nothing found. Another word?' : null;
  return (
    <div
      ref={box}
      className="door-things"
      aria-busy={waiting}
      data-waiting={waiting || undefined}
      onPointerDown={hand}
      onWheel={hand}
      onKeyDown={hand}
      onScroll={() => {
        window.clearTimeout(resting.current);
        resting.current = window.setTimeout(settle, 140);
      }}
      data-door-things
    >
      {none !== null ? (
        <p className="door-read" role="status">
          {none}
        </p>
      ) : (
        things.map((each, index) => (
          <button key={idOf(each)} type="button" aria-pressed={idOf(each) === taken} aria-label={label(each)} onClick={() => touch(index)} data-door-thing={index} data-explain="Takes this one: it is yours until you touch another.">
            {draw(each)}
          </button>
        ))
      )}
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
