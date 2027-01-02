'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { hear, hush, useHeard } from '../../lib/door/hear';
import { coverOf } from '../../lib/door/lookup';
import { NAME_MAX, PEOPLE, tidyName, type Person, type Said } from '../../lib/door/try-people';
import SongName from '../SongName';
import { SongCover } from './LookUp';
import { goDeck } from '../../lib/disc/route';
import { forgetTryPage } from '../../lib/door/try-page';
import { change, startAgain, useSketch, type Song } from '../../lib/door/try-store';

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
    <label className="door-in-place-at">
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
      {big ? <span aria-hidden="true">CHANGE</span> : null}
    </label>
  );
}

/** What was changed last, for a few seconds, with the way back. */
export function useKept() {
  const { which, me } = useSketch();
  const [fault, setFault] = useState<string | null>(null);
  const [undo, setUndo] = useState<{ patch: Parameters<typeof change>[0]; n: number } | null>(null);
  useEffect(() => {
    if (undo === null) return;
    const timer = window.setTimeout(() => setUndo(null), 6000);
    return () => window.clearTimeout(timer);
  }, [undo]);
  const keep = (patch: Parameters<typeof change>[0]) => {
    if (me === null) return;
    const before = Object.fromEntries(Object.keys(patch).map((key) => [key, me[key as keyof typeof me]]));
    setFault(null);
    void change(patch).then((wrong) => {
      setFault(wrong);
      // (A first picture or song can't be put back to none on the site, so there is no way back to offer.)
      const back = wrong === null && !(which === 'real' && Object.values(before).some((each) => each === null));
      setUndo((was) => (back ? { patch: before, n: (was?.n ?? 0) + 1 } : null));
    });
  };
  const note = (
    <div className="door-kept" role="status">
      {fault === null ? null : (
        <p data-door-fault>
          {fault}
          <button type="button" className="door-word" onClick={() => setFault(null)} data-door-fault-shut data-explain="Shuts these words; nothing else changes.">
            OK
          </button>
        </p>
      )}
      {undo === null ? null : (
        <p key={undo.n}>
          KEPT.{' '}
          <button
            type="button"
            className="door-word"
            onClick={() => {
              void change(undo.patch).then(setFault);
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

/** A song with its cover: its own, or the one Apple has for it, once that has come. */
function useCovered(song: Song): Song {
  const [found, setFound] = useState<{ hear: string | null; cover: string | null } | null>(null);
  const { hear: sound, cover } = song;
  useEffect(() => {
    if (cover !== null) return;
    let here = true;
    void coverOf(sound).then((came) => (here && came !== null ? setFound({ hear: sound, cover: came }) : undefined));
    return () => {
      here = false;
    };
  }, [sound, cover]);
  return cover === null && found !== null && found.hear === sound ? { ...song, cover: found.cover } : song;
}

/** The song somebody wears: its cover, and half a minute of it at a touch. */
export function SongOf({ song }: { song: Song }) {
  const heard = useHeard();
  const covered = useCovered(song);
  const [asked, setAsked] = useState(false);
  const on = song.hear === null ? asked : heard === song.hear;
  useEffect(() => hush, []);
  const press = () => {
    if (song.hear === null) setAsked(!on);
    else if (on) hush();
    else hear(song.hear);
  };
  return (
    <div className="door-song">
      <SongCover of={covered} />
      <button type="button" className="door-play" aria-pressed={on} onClick={press} aria-label={`${on ? 'Pause' : 'Play'} ${song.title}`} data-door-play data-explain="Plays or pauses the song on this page.">
        {on ? 'PAUSE' : 'PLAY'}
      </button>
      <p>
        <strong>
          <SongName title={song.title} src={song.hear} />
        </strong>
        <span>{song.credit}</span>
      </p>
    </div>
  );
}

/** What somebody has written here, and what was written to them; a name leads to the person. */
export function Lately({ person, own }: { person: Person; own: boolean }) {
  const { me } = useSketch();
  const address = usePersonAddress();
  const phone = usePathname().startsWith('/m');
  const router = useRouter();
  const [mine, setMine] = useState<readonly Said[]>([]);
  const [words, setWords] = useState('');
  const [reached, setReached] = useState('');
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
      {person.real ? null : (
      <section>
        <h2>SAID TO {own ? 'YOU' : person.name}</h2>
        <ul className="door-said">
          {said.map((each, index) => {
            const who = PEOPLE.find((one) => one.name === each.who);
            return (
              <li key={index}>
                {who === undefined ? <strong>{each.who}</strong> : <Link href={address(who.id)}>{each.who}</Link>}
                {who === undefined ? null : <em className="door-example">EXAMPLE</em>}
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
      )}
      {own ? null : (
        <div className="door-reach">
          <button type="button" className="door-word" onClick={() => setReached('A letter is written here.')} data-door-letter data-explain="Writes a letter to this person.">
            WRITE A LETTER
          </button>
          <button type="button" className="door-word" onClick={() => setReached('Somebody who spoils the place is reported, or blocked, here.')} data-door-report data-explain="Reports or blocks this person.">
            REPORT OR BLOCK
          </button>
          {reached === '' ? null : <p role="status">{reached} (Not in the sketch.)</p>}
        </div>
      )}
      {own && !person.real ? (
        <button
          type="button"
          className="door-again"
          onClick={() => {
            forgetTryPage();
            startAgain();
            if (phone) goDeck();
            else router.push('/forum');
          }}
          data-door-again
          data-explain="For this sketch only: forgets you and shows the door again."
        >
          Sketch: start again at the door
        </button>
      ) : null}
    </div>
  );
}

export { NAME_MAX };
