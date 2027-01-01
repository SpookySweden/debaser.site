'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState, useSyncExternalStore, type ReactNode, type RefObject } from 'react';
import { createPortal } from 'react-dom';
import { YouTubePlayable } from '../../../../lib/watch/youtube-player';
import { usePhoneSheet } from '../../PhoneSheet';
import type { Evening, Film, Line } from './evenings';

/* What both sketches of a room are made of. The player stands at one place in the page and is only ever moved by the style sheet. */

/** The evening as it goes on: what is on, what comes, what was said, and what one does about it. */
export function useEvening(given: Evening) {
  const [on, setOn] = useState(given.on);
  const [next, setNext] = useState(given.next);
  const [before, setBefore] = useState(given.before);
  const [said, setSaid] = useState<readonly Line[]>(given.said);
  const came = useRef(0);
  useEffect(() => {
    if (given.coming.length === 0) return;
    const timer = window.setInterval(() => {
      const one = given.coming[came.current];
      if (one === undefined) return;
      came.current += 1;
      setSaid((old) => [...old, one]);
    }, given.coming.length > 5 ? 2600 : 9000);
    return () => window.clearInterval(timer);
  }, [given]);
  const play = (film: Film) => {
    if (on !== null) setBefore((old) => [{ film: on.film, at: 'just now', said }, ...old]);
    setSaid([]);
    setNext((old) => old.filter((each) => each.id !== film.id));
    setOn({ film, by: 'YOU' });
  };
  const say = (words: string) => setSaid((old) => [...old, { id: `me-${old.length}-${words.length}`, who: 'YOU', words, when: 'now' }]);
  return { on, next, before, said, play, say, mine: given.host === null };
}

/** (Said to the player outside of a component: it is a thing of its own, not a value of ours.) */
const goTo = (player: YouTubePlayable, seconds: number) => {
  player.currentTime = seconds;
};
const hush = (player: YouTubePlayable, quiet: boolean) => {
  player.muted = quiet;
};
export const playOrHold = (player: YouTubePlayable | null, playing: boolean) => {
  if (player === null) return;
  if (playing) player.pause();
  else void player.play().catch(() => undefined);
};

/** The player of what is on, in `box`; made again only when something else is put on. */
export function usePlayer(box: RefObject<HTMLDivElement | null>, tube: string | undefined): { player: YouTubePlayable | null; playing: boolean } {
  const [player, setPlayer] = useState<YouTubePlayable | null>(null);
  const [playing, setPlaying] = useState(false);
  const given = useRef(tube);
  useEffect(() => {
    if (box.current === null || tube === undefined) return;
    // The first waits for a touch, as a phone wants it; what one puts on oneself begins at once.
    const made = new YouTubePlayable(box.current, tube, tube !== given.current);
    const on = () => setPlaying(true);
    const off = () => setPlaying(false);
    made.addEventListener('play', on);
    for (const each of ['pause', 'ended', 'error']) made.addEventListener(each, off);
    const timer = window.setTimeout(() => setPlayer(made), 0);
    return () => {
      window.clearTimeout(timer);
      made.destroy();
      setPlayer(null);
      setPlaying(false);
    };
  }, [box, tube]);
  return { player, playing };
}

const clock = (seconds: number) => `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, '0')}`;

/** Under the picture, never on it: PLAY or PAUSE, where it is, and the whole screen. It alone is drawn again as the time goes. */
export function TimeRow({ player, playing, box }: { player: YouTubePlayable | null; playing: boolean; box: RefObject<HTMLDivElement | null> }) {
  const [at, setAt] = useState({ now: 0, of: 0 });
  useEffect(() => {
    if (player === null) return;
    const look = () => setAt({ now: player.currentTime, of: Number.isFinite(player.duration) ? player.duration : 0 });
    const timer = window.setInterval(look, 1000);
    return () => window.clearInterval(timer);
  }, [player]);
  return (
    <div className="rt-time">
      <button type="button" className="rt-word" onClick={() => playOrHold(player, playing)} data-rt-play data-explain="Plays what is on, or holds it. In a room it does so for everybody.">
        {playing ? 'PAUSE' : 'PLAY'}
      </button>
      <label className="rt-at">
        <span className="sr-only">Where it is</span>
        <input type="range" min={0} max={Math.max(1, Math.floor(at.of))} value={Math.floor(at.now)} onChange={(event) => { const to = Number(event.target.value); if (player !== null) goTo(player, to); setAt((old) => ({ ...old, now: to })); }} />
        <span aria-hidden="true">{at.of === 0 ? '' : `${clock(at.now)} of ${clock(at.of)}`}</span>
      </label>
      <button type="button" className="rt-word" onClick={() => void box.current?.requestFullscreen?.().catch(() => undefined)} data-explain="Fills the whole screen with the picture.">
        FULL
      </button>
    </div>
  );
}

const headLine = () => document.querySelector('.disc-head-line');
/** LEAVE stands in the head, for a room that is somebody else's. One's own is never left, only turned away from. */
export function LeaveWord({ onLeave }: { onLeave: () => void }) {
  const head = useSyncExternalStore(() => () => undefined, headLine, () => null);
  if (head === null) return null;
  return createPortal(
    <button type="button" className="disc-word rt-leave" onClick={onLeave} data-rt-leave data-explain="Leaves this room. HOME only turns away from it, and it plays on.">
      LEAVE
    </button>,
    head,
  );
}

export const useLeave = () => {
  const router = useRouter();
  return () => router.push('/m/stream');
};

/** Names, as large as words, each one touch from the person. */
export function People({ evening }: { evening: Evening }) {
  const { others } = evening;
  const shown = others.length > 2 ? 2 : others.length;
  return (
    <p className="rt-people" data-rt-people>
      <span>HERE:</span>
      {others.slice(0, shown).map((name) => (
        <button key={name} type="button" className="rt-name" data-explain="Goes to this person's page.">
          {name}
        </button>
      ))}
      <span>{others.length === 0 ? 'only you' : others.length > shown ? `and ${others.length - shown + 1} more` : 'and you'}</span>
    </p>
  );
}

export function Said({ lines }: { lines: readonly Line[] }) {
  return (
    <ul className="rt-said">
      {lines.map((each) => (
        <li key={each.id}>
          <p className="rt-who">
            <strong>{each.who}</strong> {each.when}
          </p>
          <p className="rt-words">{each.words}</p>
        </li>
      ))}
    </ul>
  );
}

/** What comes next (or, with nothing on, what one could go on with); in one's own room one touch plays it. */
export function Next({ next, mine, onPlay }: { next: readonly Film[]; mine: boolean; onPlay: (film: Film) => void }) {
  const router = useRouter();
  return (
    <>
      {next.map((each) => (
        <button key={each.id} type="button" className="rt-row" disabled={!mine} onClick={() => onPlay(each)} data-rt-next data-explain="Plays this now, for everybody in the room.">
          <span>
            <strong>{each.name}</strong>
            <small>{each.facts}</small>
          </span>
          {mine ? <em>PLAY</em> : null}
        </button>
      ))}
      <button type="button" className="rt-line" onClick={() => router.push('/m/media?type=video')} data-rt-put data-explain="Goes to MEDIA, to put a film, a video or a song on here.">
        PUT SOMETHING ON
      </button>
    </>
  );
}

/** A sheet from the foot, over everything but the picture; the phone's own back shuts it. */
export function Sheet({ label, onClose, children }: { label: string; onClose: () => void; children: (shut: (then?: () => void) => void) => ReactNode }) {
  const shut = usePhoneSheet(true, onClose);
  return (
    <section className="rt-sheet" role="dialog" aria-label={label} data-rt-sheet>
      <header>
        <h2>{label}</h2>
        <button type="button" className="rt-word" onClick={() => shut()} data-rt-shut data-explain="Shuts this.">
          CLOSE
        </button>
      </header>
      <div className="rt-sheet-in">{children(shut)}</div>
    </section>
  );
}

/** Everything else a room can do, in plain words; what belongs to the host is only there for the host. */
export function More({ evening, player, onLeave }: { evening: Evening; player: YouTubePlayable | null; onLeave: () => void }) {
  const mine = evening.host === null;
  const [quiet, setQuiet] = useState(false);
  const [turned, setTurned] = useState<Record<string, number>>({});
  const turn = (what: string, choices: readonly string[]) => (
    <button key={what} type="button" className="rt-line rt-choice" onClick={() => setTurned((old) => ({ ...old, [what]: ((old[what] ?? 0) + 1) % choices.length }))} data-explain="Changes this to the next choice.">
      {what} <strong>{choices[(turned[what] ?? 0) % choices.length]}</strong>
    </button>
  );
  return (
    <>
      <button type="button" className="rt-line rt-choice" onClick={() => { if (player !== null) hush(player, !quiet); setQuiet(!quiet); }} data-explain="Takes the sound away on this phone only, or brings it back.">
        SOUND <strong>{quiet ? 'OFF' : 'ON'}</strong>
      </button>
      {turn('WORDS UNDER IT', ['NONE', 'ENGLISH', 'GERMAN'])}
      {turn('PICTURE', ['AS GOOD AS IT GETS', 'SAVES DATA'])}
      <button type="button" className="rt-line" data-explain="Makes a link that lets somebody in.">
        ASK SOMEBODY IN
      </button>
      {evening.me !== null ? (
        <button type="button" className="rt-line" data-explain="Opens the board everybody in the room can draw on.">
          DRAW TOGETHER
        </button>
      ) : null}
      {mine ? turn('WHO MAY COME IN', ['ONLY WHO I ASK', 'EVERYBODY', 'WITH A PASSWORD']) : null}
      {mine ? turn('WHO MAY PUT THINGS ON', ['EVERYBODY HERE', 'ONLY ME']) : null}
      {mine ? (
        <button type="button" className="rt-line" data-explain="Gives the room a name.">
          NAME THE ROOM
        </button>
      ) : (
        <button type="button" className="rt-line" onClick={onLeave} data-explain="Leaves this room.">
          LEAVE THE ROOM
        </button>
      )}
    </>
  );
}

/** Where one writes: at the foot, over the keyboard. */
export function Writer({ evening, onSay, onDone }: { evening: Evening; onSay: (words: string) => void; onDone: () => void }) {
  const [words, setWords] = useState('');
  const [asked, setAsked] = useState(false);
  const field = useRef<HTMLInputElement>(null);
  useEffect(() => field.current?.focus({ preventScroll: true }), []);
  return (
    <form
      className="rt-writer"
      onSubmit={(event) => {
        event.preventDefault();
        if (words.trim() === '') return;
        if (evening.me === null) {
          setAsked(true);
          return;
        }
        onSay(words.trim());
        onDone();
      }}
    >
      {asked ? <p role="status">WHAT SHALL THE OTHERS CALL YOU? YOUR WORDS ARE KEPT.</p> : null}
      <div>
        <input ref={field} value={words} onChange={(event) => setWords(event.target.value)} placeholder="Say something" aria-label="Say something" enterKeyHint="send" data-rt-field />
        <button type={words.trim() === '' ? 'button' : 'submit'} className="rt-send" onClick={() => (words.trim() === '' ? onDone() : undefined)} data-rt-send data-explain="Says it to everybody in the room, or puts the keyboard away.">
          {words.trim() === '' ? 'BACK' : 'SEND'}
        </button>
      </div>
    </form>
  );
}

/** What stands where the picture would be: a song's name, or that nothing is on. */
export function NoPicture({ film }: { film: Film | null }) {
  const router = useRouter();
  if (film !== null) return <p className="rt-song">{film.name}</p>;
  return (
    <div className="rt-nothing">
      <p>NOTHING IS ON</p>
      <button type="button" className="rt-send" onClick={() => router.push('/m/media?type=video')} data-rt-put data-explain="Goes to MEDIA, to put a film, a video or a song on here.">
        PUT SOMETHING ON
      </button>
    </div>
  );
}
