'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useRef, useState } from 'react';
import { PLATE_ON_BLACK, PLATE_ON_BLACK_PRESSED } from '../lib/ui/controls';
import { artOnDisk } from '../lib/ui/art/on-disk';
import { explain } from '../lib/ui/explain';
import { playedKeys, JOB_NAMES, type Candidate, type UpNextKey } from '../lib/watch/up-next-pick';
import { readFormat } from '../lib/watch/up-next-format';
import type { UpNextState } from '../lib/watch/use-up-next';
import { setThumb, useThumbOf } from '../lib/watch/up-next-thumbs';
import { noteAutoStarted, pressInTurn } from '../lib/watch/up-next-auto';
import { setAutoplayMode, useAutoplayMode, useCountdown } from '../lib/watch/use-up-next-auto';
import type { MediaMarkKind } from './MediaKindMark';
import MediaThumb from './media-card/MediaThumb';

export type { UpNextKey };

/**
 * Where AUTOPLAY could run: `leads`, this device plays the room (the host's, and of their devices the leading one);
 * `ranOutAt`, when the queue ran out while this page was there to see it (up-next-auto.ts).
 */
export type UpNextAuto = { leads: boolean; ranOutAt: number | null };

const MARK: Record<string, MediaMarkKind> = { video: 'video', book: 'book', music: 'audio', podcast: 'audio', audiobook: 'audio', audio: 'audio' };

/**
 * UP NEXT (SPEC-up-next.md steps 3 and 4): up to three cards on a room's black screen once its queue has ended, over the
 * three keys, or above the player bar once its queue has (BarUpNext.tsx). Nothing plays until a key is pressed, or until
 * AUTOPLAY's countdown on the first card ends (up-next-auto.ts). Each card: the source's own picture (else the kind's
 * mark), title, maker, one line saying why, which of the three it is, one key, and a thumbs up and down (a guest has
 * neither).
 */
/** What the keys say under [ EXPLAIN ], where the room's words don't fit (the player bar): what it does, and when. */
export type UpNextWords = { key: readonly [string, string]; close: readonly [string, string]; /** What the key reads where it is not PLAY (the reader's OPEN). */ label?: string };

export default function UpNextCards({
  state,
  keyKind,
  onPress,
  words,
  auto,
}: {
  state: UpNextState;
  keyKind: UpNextKey;
  /** Adds the card's thing to the room; the words are what its key then reads. Throws with words fit to show. */
  onPress: (card: Candidate) => Promise<string | null>;
  words?: UpNextWords;
  auto: UpNextAuto;
}) {
  const on = useAutoplayMode();
  // The switch is offered only where it could do something: a key that plays, on the device that plays the room.
  const autoplay = keyKind === 'play' && auto.leads;
  const nothing = !state.looking && state.cards.length === 0 ? (state.empty ?? null) : null;
  // Nothing to say (not looked yet, or closed): the screen still keeps this place. Nothing found is said (Luke, 2026-12-24).
  if (!state.looking && state.cards.length === 0 && nothing === null) return null;
  return (
    <section aria-label="Up next" className="flex w-full flex-col items-center gap-2" data-up-next={state.looking ? 'looking' : nothing !== null ? 'nothing' : 'shown'}>
      <div className="flex flex-wrap items-center justify-center gap-3">
        <h3 className="text-title text-sun">UP NEXT</h3>
        {autoplay ? (
          <button
            type="button"
            className={PLATE_ON_BLACK}
            aria-pressed={on}
            onClick={() => setAutoplayMode(!on)}
            {...explain(
              on ? 'AUTOPLAY is on: the first pick counts down ten seconds, then plays. This turns it off.' : 'AUTOPLAY is off: nothing starts until you press. This turns it on.',
              'Any press stops a countdown. The choice follows your account.',
            )}
            data-up-next-autoplay={on ? 'on' : 'off'}
          >
            [ AUTOPLAY: {on ? 'ON' : 'OFF'} ]
          </button>
        ) : null}
        <button
          type="button"
          className={PLATE_ON_BLACK}
          onClick={state.close}
          title="Close"
          {...explain(words?.close[0] ?? 'Closes the UP NEXT picks, leaving the three keys.', words?.close[1] ?? 'They come back the next time the queue runs out.')}
          data-up-next-close
        >
          [ ✕ ]
        </button>
      </div>
      {state.looking ? (
        <p role="status" className="text-label text-ink-bar">FINDING UP NEXT...</p>
      ) : nothing !== null ? (
        <div className="flex flex-wrap items-center justify-center gap-3">
          <p role="status" className="text-title text-ink-bar" data-up-next-nothing>
            {nothing === 'unread' ? 'COULD NOT READ WHAT COMES NEXT.' : 'NOTHING TO PLAY NEXT WAS FOUND.'}
          </p>
          <button type="button" className={PLATE_ON_BLACK} onClick={state.again} data-up-next-again {...explain('Looks for the next things to play once more.', 'A site that was slow or away may answer this time.')}>
            [ LOOK AGAIN ]
          </button>
        </div>
      ) : (
        <ul className="flex w-full flex-wrap items-start justify-center gap-3">
          {state.cards.map((card, at) => (
            <Card
              key={`${card.job}:${card.ref}`}
              card={card}
              keyKind={keyKind}
              onPress={onPress}
              help={words?.key}
              label={words?.label}
              rates={state.rates}
              counting={at === 0 && autoplay ? { ending: state.ending, state: { on, keyKind, ...auto, cards: state.cards.length }, after: state.cards.slice(1) } : null}
            />
          ))}
        </ul>
      )}
    </section>
  );
}

/** The countdown's facts, on the first card alone; `after`: the picks behind it, for when it will not take. */
type Counting = { ending: string; state: Parameters<typeof useCountdown>[0]['state']; after: readonly Candidate[] } | null;

const NEVER: Parameters<typeof useCountdown>[0]['state'] = { on: false, keyKind: null, leads: false, ranOutAt: null, cards: 0 };

function Card({
  card,
  keyKind,
  onPress,
  help,
  label,
  rates,
  counting,
}: {
  card: Candidate;
  keyKind: UpNextKey;
  onPress: (card: Candidate) => Promise<string | null>;
  help?: readonly [string, string];
  label?: string;
  rates: boolean;
  counting: Counting;
}) {
  const box = useRef<HTMLLIElement>(null);
  const [busy, setBusy] = useState(false);
  const [words, setWords] = useState<string | null>(null);
  const [problem, setProblem] = useState<string | null>(null);

  async function press() {
    setBusy(true);
    setProblem(null);
    try {
      setWords(await onPress(card));
    } catch (failure) {
      setProblem(failure instanceof Error ? failure.message : 'IT COULD NOT BE ADDED.');
    }
    setBusy(false);
  }

  /** The countdown's own press: this pick, else the next, and what took is remembered should it not play. */
  async function playByItself(after: readonly Candidate[]) {
    setBusy(true);
    setProblem(null);
    try {
      const took = await pressInTurn([card, ...after], onPress);
      noteAutoStarted(took.card, took.rest);
      setWords(took.words);
    } catch (failure) {
      setProblem(failure instanceof Error ? failure.message : 'IT COULD NOT BE ADDED.');
    }
    setBusy(false);
  }

  const left = useCountdown({ ending: counting?.ending ?? null, state: counting?.state ?? NEVER, box, fire: () => void playByItself(counting?.after ?? []) });

  return (
    <li ref={box} className="flex min-w-32 max-w-44 flex-1 basis-32 flex-col gap-1 text-center" data-up-next-card={card.job} data-up-next-ref={playedKeys(card.ref).own} data-up-next-format={readFormat(card.clues)}>
      <span className="text-label text-sun">{JOB_NAMES[card.job]}</span>
      <span className="flex aspect-video w-full items-center justify-center overflow-hidden bg-ink-plate">
        <MediaThumb src={card.picture} kind={MARK[readFormat(card.clues)]} />
      </span>
      <span className="line-clamp-2 break-words text-key text-ink-bar" title={card.title}>{card.title}</span>
      {card.maker !== '' ? <span className="truncate text-label text-ink-bar">{card.maker}</span> : null}
      <span className="line-clamp-2 break-words text-label text-ink-bar" data-up-next-why>{card.why}</span>
      {keyKind === 'login' ? (
        <Link href="/account" className={PLATE_ON_BLACK} {...explain('Goes to the ACCOUNT page to log in or make an account.', 'Logged in, you can add things to this room.')}>
          [ LOG IN TO ADD ]
        </Link>
      ) : keyKind !== null ? (
        <button
          type="button"
          className={PLATE_ON_BLACK}
          disabled={busy || words !== null}
          onClick={() => void press()}
          {...explain(
            help?.[0] ?? (keyKind === 'play' ? 'Queues this on the room’s screen, so it starts.' : 'Adds this to your list in the room.'),
            help?.[1] ?? (keyKind === 'play' ? 'The same as adding it in the queue search with a crown.' : 'Somebody with a crown puts it into the queue.'),
          )}
          data-up-next-key={keyKind}
        >
          [ {words ?? (label ?? (keyKind === 'play' ? '▶ PLAY' : '+ ADD'))} ]
        </button>
      ) : null}
      {rates ? <Thumbs card={card} /> : null}
      {/* Under the keys, and its room kept, so the countdown moves nothing as it starts or stops. */}
      {counting !== null ? (
        <span role="status" className="min-h-8 text-label text-sun" data-up-next-count={left ?? ''}>
          {left === null ? null : `PLAYS IN ${left} · PRESS TO STOP`}
        </span>
      ) : null}
      {problem !== null ? <span role="alert" className="mx-auto w-fit bg-bubble-pale px-1 text-label text-ink-bar">{problem}</span> : null}
    </li>
  );
}

/** Luke's thumb drawings (`mark-thumb-up`, `mark-thumb-down` in app/lib/ui/art/slots.ts), shown at 16px; until they land, words alone. */
const THUMBS = [
  { up: true, word: 'UP', src: '/assets/icons/thumb-up.png' },
  { up: false, word: 'DOWN', src: '/assets/icons/thumb-down.png' },
].map((thumb) => ({ ...thumb, drawn: artOnDisk(thumb.src) }));

/**
 * Thumbs up and down for one card (SPEC-up-next.md "Thumbs"): neither lit means no opinion, a lit one pressed again
 * takes it back. The cards on show never reshuffle for it.
 */
function Thumbs({ card }: { card: Candidate }) {
  const ref = playedKeys(card.ref).own;
  const rated = useThumbOf(ref);
  const [failed, setFailed] = useState(false);

  async function rate(up: boolean) {
    setFailed(false);
    const thing = { ref, format: readFormat(card.clues), title: card.title, maker: card.maker };
    if (!(await setThumb(thing, rated === up ? null : up))) setFailed(true);
  }

  return (
    <span className="flex flex-wrap items-center justify-center gap-1" data-up-next-thumbs={rated === null ? '' : rated ? 'up' : 'down'}>
      {THUMBS.map((thumb) => (
        <button
          key={thumb.word}
          type="button"
          className={rated === thumb.up ? PLATE_ON_BLACK_PRESSED : PLATE_ON_BLACK}
          aria-pressed={rated === thumb.up}
          aria-label={`Thumbs ${thumb.word.toLowerCase()}: ${card.title}`}
          onClick={() => void rate(thumb.up)}
          {...explain(
            rated === thumb.up ? `Takes your thumbs ${thumb.word.toLowerCase()} back.` : thumb.up ? 'Thumbs up: more like this is suggested to you.' : 'Thumbs down: this is never offered again, and things like it a bit less.',
            'Only you see it. Your account’s PRIVACY tab lists your thumbs.',
          )}
          data-up-next-thumb={thumb.word.toLowerCase()}
        >
          [ {thumb.drawn ? (
            // The file as drawn (32x32, k=2): the optimiser would resample it and blur it.
            <Image src={thumb.src} alt="" width={16} height={16} unoptimized loading="eager" className="inline-block size-4 rounded-none align-middle" />
          ) : null} {thumb.word} ]
        </button>
      ))}
      {failed ? <span role="alert" className="bg-bubble-pale px-1 text-label text-ink-bar">NOT SAVED.</span> : null}
    </span>
  );
}
