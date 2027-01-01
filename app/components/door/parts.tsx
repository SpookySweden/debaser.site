'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { NAME_MAX, PEOPLE, SONGS, tidyName, type Person, type Said } from '../../lib/door/try-people';
import { goDeck } from '../../lib/disc/route';
import { change, startAgain, useSketch } from '../../lib/door/try-store';

export const WORDS_MAX = 60;

/** The address of a person, on the phone or on the desktop. */
export function usePersonAddress() {
  const phone = usePathname().startsWith('/m');
  return (id: string) => (phone ? `/m/profile/${id}` : `/profile/${id}`);
}

/**
 * Words on one's own page, changed where they stand: a touch puts the cursor in them, in the same size at the same spot, and
 * leaving them keeps them. Escape puts back what was there.
 */
export function InPlace({ value, empty, label, max, className, big = false, onKeep }: { value: string; empty: string; label: string; max: number; className: string; big?: boolean; onKeep: (words: string) => void }) {
  const [words, setWords] = useState(value);
  const [seen, setSeen] = useState(value);
  if (seen !== value) {
    setSeen(value);
    setWords(value);
  }
  const field = useRef<HTMLTextAreaElement>(null);
  // As tall as its words, so that nothing under it is hidden.
  useEffect(() => {
    const on = field.current;
    if (on === null) return;
    on.style.height = '0';
    on.style.height = `${on.scrollHeight}px`;
  }, [words]);
  return (
    <textarea
      ref={field}
      rows={1}
      className={`door-in-place ${className}`}
      aria-label={label}
      placeholder={empty}
      value={words}
      maxLength={max}
      enterKeyHint="done"
      autoCapitalize={big ? 'characters' : 'sentences'}
      spellCheck={!big}
      onChange={(event) => setWords(event.target.value.replace(/\n/g, ' '))}
      onKeyDown={(event) => {
        if (event.key === 'Enter') {
          event.preventDefault();
          event.currentTarget.blur();
        } else if (event.key === 'Escape') {
          event.stopPropagation();
          setWords(value);
          window.setTimeout(() => field.current?.blur(), 0);
        }
      }}
      onBlur={() => {
        const tidy = tidyName(words);
        if (big && tidy.length < 2) setWords(value);
        else if (tidy !== value) onKeep(big ? tidy.toUpperCase() : tidy);
      }}
      data-door-words={label}
    />
  );
}

/** What was changed last, for a few seconds, with the way back. */
export function useKept() {
  const { me } = useSketch();
  const [undo, setUndo] = useState<{ patch: Parameters<typeof change>[0]; n: number } | null>(null);
  useEffect(() => {
    if (undo === null) return;
    const timer = window.setTimeout(() => setUndo(null), 6000);
    return () => window.clearTimeout(timer);
  }, [undo]);
  const keep = (patch: Parameters<typeof change>[0]) => {
    if (me === null) return;
    const before = Object.fromEntries(Object.keys(patch).map((key) => [key, me[key as keyof typeof me]]));
    change(patch);
    setUndo((was) => ({ patch: before, n: (was?.n ?? 0) + 1 }));
  };
  const note = (
    <div className="door-kept" role="status">
      {undo === null ? null : (
        <p key={undo.n}>
          KEPT.{' '}
          <button
            type="button"
            className="door-word"
            onClick={() => {
              change(undo.patch);
              setUndo(null);
            }}
            data-door-undo
            data-explain="Puts back what was there before."
          >
            UNDO
          </button>
        </p>
      )}
    </div>
  );
  return { keep, note };
}

/** A picture of one's own from the phone or the computer, cut to a square no larger than it is ever shown. */
export function PictureKey({ onPicture, children }: { onPicture: (src: string) => void; children: React.ReactNode }) {
  const SIDE = 900;
  const take = async (file: File | undefined) => {
    if (file === undefined) return;
    const shot = await createImageBitmap(file).catch(() => null);
    if (shot === null) return;
    const side = Math.min(shot.width, shot.height);
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = Math.min(SIDE, side);
    canvas.getContext('2d')?.drawImage(shot, (shot.width - side) / 2, (shot.height - side) / 2, side, side, 0, 0, canvas.width, canvas.height);
    onPicture(canvas.toDataURL('image/jpeg', 0.86));
  };
  return (
    <label className="door-go door-file">
      {children}
      <input type="file" accept="image/*" className="sr-only" onChange={(event) => void take(event.target.files?.[0])} data-door-file />
    </label>
  );
}

/** The song somebody wears. In the sketch nothing sounds: the key only shows that it would. */
export function Song({ song }: { song: number }) {
  const [on, setOn] = useState(false);
  const { title, credit } = SONGS[song];
  return (
    <div className="door-song">
      <button type="button" className="door-play" aria-pressed={on} onClick={() => setOn(!on)} aria-label={`${on ? 'Pause' : 'Play'} ${title}`} data-door-play data-explain="Plays or pauses the song on this page.">
        {on ? 'PAUSE' : 'PLAY'}
      </button>
      <p>
        <strong>{title}</strong>
        <span>{credit}</span>
      </p>
    </div>
  );
}

/** What somebody has written here, and what was written to them; a name leads to the person. */
export function Lately({ person, own }: { person: Person; own: boolean }) {
  const { me, which } = useSketch();
  const address = usePersonAddress();
  const phone = usePathname().startsWith('/m');
  const router = useRouter();
  const [mine, setMine] = useState<readonly Said[]>([]);
  const [words, setWords] = useState('');
  const say = (event: FormEvent) => {
    event.preventDefault();
    if (words.trim() === '' || me === null) return;
    setMine((before) => [...before, { who: me.name, words: words.trim() }]);
    setWords('');
  };
  const said = [...person.said, ...mine];
  return (
    <div className="door-lower">
      {person.about === '' ? null : <p className="door-read">{person.about}</p>}
      {person.posts.length === 0 ? null : (
        <section>
          <h2>{person.name} WROTE</h2>
          <ul className="door-posts">
            {person.posts.map((post) => (
              <li key={post.title}>
                <strong>{post.title}</strong>
                <span>{post.replies} replies</span>
              </li>
            ))}
          </ul>
        </section>
      )}
      <section>
        <h2>SAID TO {own ? 'YOU' : person.name}</h2>
        <ul className="door-said">
          {said.map((each, index) => {
            const who = PEOPLE.find((one) => one.name === each.who);
            return (
              <li key={index}>
                {who === undefined ? <strong>{each.who}</strong> : <Link href={address(who.id)}>{each.who}</Link>}
                <span>{each.words}</span>
              </li>
            );
          })}
        </ul>
        {own || me === null ? null : (
          <form className="door-say" onSubmit={say}>
            <input value={words} onChange={(event) => setWords(event.target.value)} placeholder={`Say something to ${person.name}`} aria-label={`Say something to ${person.name}`} maxLength={400} enterKeyHint="send" data-door-say />
            <button type="submit" className="door-word" data-door-say-go data-explain="Puts your words on this page.">
              SAY IT
            </button>
          </form>
        )}
      </section>
      {own ? (
        <button
          type="button"
          className="door-again"
          onClick={() => {
            startAgain();
            if (phone) goDeck();
            else router.push('/forum');
          }}
          data-door-again
          data-explain="For this sketch only: forgets you and shows the door again."
        >
          Sketch {which?.toUpperCase()}: start again at the door
        </button>
      ) : null}
    </div>
  );
}

export { NAME_MAX };
