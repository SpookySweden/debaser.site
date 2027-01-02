'use client';

import { useRouter } from 'next/navigation';
import { Fragment, memo, useCallback, useEffect, useRef, useState, type ReactNode, type RefObject } from 'react';
import { YouTubePlayable } from '../../../../lib/watch/youtube-player';
import { toNewest } from '../seat/giving-way';
import type { Evening, Film, Line } from './evenings';

/* What sketch A of a room is made of (B is the room itself now: ../seat). The player stands at one place in the page and is only ever moved by the style sheet. */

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
  /** `at`: left at that second of the film instead of only said. */
  const say = (words: string, at?: number) => setSaid((old) => [...old, { id: `me-${old.length}-${words.length}`, who: 'YOU', words, when: '21:03', ...(at === undefined ? {} : { at }) }]);
  const hear = useCallback((line: Line) => setSaid((old) => (old.some((each) => each.id === line.id) ? old : [...old, line])), []);
  return { on, next, before, said, play, say, hear, mine: given.host === null };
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

/** The remarks left in this film come again, each as its moment goes by. */
export function useLeft(player: YouTubePlayable | null, left: readonly Line[], hear: (line: Line) => void) {
  useEffect(() => {
    if (player === null) return;
    let was = player.currentTime;
    const timer = window.setInterval(() => {
      const now = player.currentTime;
      for (const each of left) if (each.at !== undefined && each.at > was && each.at <= now && now - was < 5) hear(each);
      was = now;
    }, 500);
    return () => window.clearInterval(timer);
  }, [player, left, hear]);
}

const clock = (seconds: number) => `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, '0')}`;

/** In one's own room PLAY or PAUSE, for everybody in it; in somebody else's only the sound, on this phone. */
export function PlayKey({ player, playing, mine, onPlay, className }: { player: YouTubePlayable | null; playing: boolean; mine: boolean; onPlay: () => void; className: string }) {
  const [quiet, setQuiet] = useState(false);
  if (mine)
    return (
      <button type="button" className={className} onClick={onPlay} data-rt-play data-explain="Plays what is on, or holds it, for everybody in the room.">
        {playing ? 'PAUSE' : 'PLAY'}
      </button>
    );
  return (
    <button
      type="button"
      className={className}
      onClick={() => {
        if (player !== null) hush(player, !quiet);
        setQuiet(!quiet);
      }}
      data-rt-mute
      data-explain="Takes the sound away on this phone only, or brings it back."
    >
      {quiet ? 'SOUND' : 'MUTE'}
    </button>
  );
}

/** The whole screen for the picture. */
export const FullKey = ({ box, className }: { box: RefObject<HTMLDivElement | null>; className: string }) => (
  <button type="button" className={className} onClick={() => void box.current?.requestFullscreen?.().catch(() => undefined)} data-rt-full data-explain="Fills the whole screen with the picture.">
    FULL
  </button>
);

/** Under the picture, never on it: PLAY or PAUSE, where it is, and the whole screen. It alone is drawn again as the time goes. */
export function TimeRow({ player, playing, evening, onPlay, box }: { player: YouTubePlayable | null; playing: boolean; evening: Evening; onPlay: () => void; box: RefObject<HTMLDivElement | null> }) {
  const mine = evening.host === null;
  const [at, setAt] = useState({ now: 0, of: 0 });
  useEffect(() => {
    if (player === null) return;
    const look = () => setAt({ now: player.currentTime, of: Number.isFinite(player.duration) ? player.duration : 0 });
    const timer = window.setInterval(look, 1000);
    return () => window.clearInterval(timer);
  }, [player]);
  return (
    <div className="rt-time">
      <PlayKey player={player} playing={playing} mine={mine} onPlay={onPlay} className="rt-word" />
      <label className="rt-at">
        <span className="sr-only">Where it is</span>
        <input type="range" disabled={!mine} min={0} max={Math.max(1, Math.floor(at.of))} value={Math.floor(at.now)} onChange={(event) => { const to = Number(event.target.value); if (player !== null) goTo(player, to); setAt((old) => ({ ...old, now: to })); }} />
        <span aria-hidden="true">{at.of === 0 ? '' : !playing && at.now > 0 && evening.others.length > 0 ? 'HELD FOR EVERYBODY' : `${clock(at.now)} of ${clock(at.of)}`}</span>
      </label>
      <FullKey box={box} className="rt-word" />
    </div>
  );
}

export const useLeave = () => {
  const router = useRouter();
  return () => router.push('/m/stream');
};

/** Names, as large as words, each one touch from the person. */
export function People({ evening }: { evening: Evening }) {
  const { host } = evening;
  const others = evening.others.filter((name) => name !== host);
  // (More than two: one name and a number, or a small phone would cut the line off.)
  const shown = others.length > 2 ? 1 : others.length;
  const rest = others.length - shown;
  const person = (name: string, more = '') => (
    <button type="button" className="rt-name" data-explain="Goes to this person's page.">
      {name}
      {more}
    </button>
  );
  return (
    <p className="rt-people" data-rt-people>
      {host === null ? 'YOUR ROOM' : person(host, '’S ROOM')}
      {others.length === 0 ? (host === null ? ', only you' : '') : rest > 0 ? ': ' : ', with '}
      {others.slice(0, shown).map((name, n) => (
        <Fragment key={name}>
          {n === 0 ? '' : ' and '}
          {person(name)}
        </Fragment>
      ))}
      {rest > 0 ? ` and ${rest} more` : ''}
    </p>
  );
}

/** All that was said, the newest first (`said` is in the order it was). A remark has its moment in front; touched, the film goes there. */
export const Said = memo(function Said({ said, player }: { said: readonly Line[]; player: YouTubePlayable | null }) {
  const lines = [...said].reverse();
  return (
    <ul className="rt-said">
      {lines.map((each, n) => (
        <li key={each.id} data-rt-earlier={n === 1 || undefined} data-rt-remark={each.at === undefined ? undefined : each.at}>
          <p className="rt-who">
            {each.at === undefined ? null : (
              <button type="button" className="rt-moment" onClick={() => (player === null || each.at === undefined ? undefined : goTo(player, each.at))} data-rt-moment data-explain="A remark left at this moment of the film. Goes there.">
                {clock(each.at)}
              </button>
            )}
            <strong>{each.who}</strong> {each.at === undefined ? (/^\d/.test(each.when) ? `at ${each.when}` : each.when) : `comment, ${each.when}`}
          </p>
          <p className="rt-words">{each.words}</p>
        </li>
      ))}
    </ul>
  );
});

/** What comes next (or, with nothing on, what one could go on with); in one's own room one touch plays it. */
export function Next({ next, mine, empty = false, onPlay }: { next: readonly Film[]; mine: boolean; /** Nothing is on: where the picture would be it says PUT SOMETHING ON already. */ empty?: boolean; onPlay: (film: Film) => void }) {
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
      {empty ? null : (
        <button type="button" className="rt-line" onClick={() => router.push('/m/media?type=video')} data-rt-put data-explain="Goes to MEDIA, to put a film, a video or a song on here.">
          PUT SOMETHING ON
        </button>
      )}
    </>
  );
}

/** Everything else a room can do, in plain words; what belongs to the host is only there for the host. */
export function More({ evening, player, onNext, onLeave }: { evening: Evening; player: YouTubePlayable | null; /** What comes next, where the phone has no room to say it. */ onNext?: () => void; onLeave: () => void }) {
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
      {onNext === undefined ? null : (
        <button type="button" className="rt-line" onClick={onNext} data-explain="Shows what comes next, and puts something on.">
          WHAT COMES NEXT
        </button>
      )}
      <button type="button" className="rt-line rt-choice" onClick={() => { if (player !== null) hush(player, !quiet); setQuiet(!quiet); }} data-explain="Takes the sound away on this phone only, or brings it back.">
        SOUND <strong>{quiet ? 'OFF' : 'ON'}</strong>
      </button>
      {turn('SUBTITLES', ['OFF', 'ENGLISH', 'GERMAN'])}
      {turn('PICTURE', ['BEST', 'SAVES DATA'])}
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
        <button type="button" className="rt-line" onClick={onLeave} data-explain="Leaves this room; the others stay in it.">
          LEAVE THE ROOM
        </button>
      )}
    </>
  );
}

/**
 * Where one writes: at the foot, over the keyboard. SEND says it to who is here. Beside it, as soon as there is a word, stands the
 * moment of the film at which one began: touched, the same words are left there as a comment, for whoever watches that moment later.
 */
export function Writer({ evening, player, onSay, onDone }: { evening: Evening; player: YouTubePlayable | null; onSay: (words: string, at?: number) => void; onDone: () => void }) {
  const [words, setWords] = useState('');
  const [began, setBegan] = useState<number | null>(null);
  const [asked, setAsked] = useState(false);
  const field = useRef<HTMLInputElement>(null);
  useEffect(() => field.current?.focus({ preventScroll: true }), []);
  const written = words.trim() !== '';
  const send = (at?: number) => {
    if (!written) return;
    if (evening.me === null) {
      setAsked(true);
      return;
    }
    onSay(words.trim(), at);
    onDone();
    toNewest();
  };
  return (
    <form
      className="rt-writer"
      onSubmit={(event) => {
        event.preventDefault();
        send();
      }}
    >
      {asked ? <p role="status">WHAT SHALL THE OTHERS CALL YOU? YOUR WORDS ARE KEPT.</p> : null}
      <div>
        <input
          ref={field}
          value={words}
          onChange={(event) => {
            const next = event.target.value;
            if (next.trim() === '') setBegan(null);
            else if (began === null && player !== null) setBegan(Math.floor(player.currentTime));
            setWords(next);
          }}
          placeholder="Say something"
          aria-label="Say something"
          enterKeyHint="send"
          data-rt-field
        />
        <div className="rt-keys">
          <button type="button" className="rt-word" onClick={onDone} data-rt-back data-explain="Puts the keyboard away.">
            BACK
          </button>
          {written && began !== null ? (
            <button type="button" className="rt-pin" onClick={() => send(began)} data-rt-pin data-explain="Leaves these words at this moment of the film, for whoever watches it later.">
              COMMENT AT {clock(began)}
            </button>
          ) : null}
          {written ? (
            <button type="submit" className="rt-send" data-rt-send data-explain="Says it to everybody in the room.">
              SEND
            </button>
          ) : null}
        </div>
      </div>
    </form>
  );
}

/** Before the first touch a phone plays nothing, and the player is black: it says what to do. */
export const Begin = ({ begun }: { begun: boolean }) => (begun ? null : <p className="rt-begin">TOUCH TO WATCH</p>);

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
