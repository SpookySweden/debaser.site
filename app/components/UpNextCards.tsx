'use client';

import Link from 'next/link';
import { useState } from 'react';
import { PLATE_ON_BLACK } from '../lib/ui/controls';
import { explain } from '../lib/ui/explain';
import { playedKeys, JOB_NAMES, type Candidate } from '../lib/watch/up-next-pick';
import { readFormat } from '../lib/watch/up-next-format';
import type { UpNextState } from '../lib/watch/use-up-next';
import MediaKindMark, { type MediaMarkKind } from './MediaKindMark';

/**
 * What a card's key does for this viewer: `play` (a crown: into the queue, so it starts), `add` (onto their own list),
 * `login` (a guest), or no key (somebody who may not add here).
 */
export type UpNextKey = 'play' | 'add' | 'login' | null;

const MARK: Record<string, MediaMarkKind> = { video: 'video', book: 'text', music: 'audio', podcast: 'audio', audiobook: 'audio', audio: 'audio' };

/**
 * UP NEXT (SPEC-up-next.md step 3): up to three cards on a room's black screen once its queue has ended, over the
 * three keys. Nothing plays until a key is pressed. Each card: the source's own picture (else the kind's mark), title,
 * maker, one line saying why, which of the three it is, and one key. The thumbs of a later step are not drawn.
 */
export default function UpNextCards({
  state,
  keyKind,
  onPress,
}: {
  state: UpNextState;
  keyKind: UpNextKey;
  /** Adds the card's thing to the room; the words are what its key then reads. Throws with words fit to show. */
  onPress: (card: Candidate) => Promise<string | null>;
}) {
  // Nothing to say (not looked yet, closed, or nothing fitted): the screen still keeps this place.
  if (!state.looking && state.cards.length === 0) return null;
  return (
    <section aria-label="Up next" className="flex w-full flex-col items-center gap-2" data-up-next={state.looking ? 'looking' : 'shown'}>
      <div className="flex items-center gap-3">
        <h3 className="text-title text-sun">UP NEXT</h3>
        <button
          type="button"
          className={PLATE_ON_BLACK}
          onClick={state.close}
          title="Close"
          {...explain('Closes the UP NEXT picks, leaving the three keys.', 'They come back the next time the queue runs out.')}
          data-up-next-close
        >
          [ ✕ ]
        </button>
      </div>
      {state.looking ? (
        <p role="status" className="text-label text-ink-bar">FINDING UP NEXT...</p>
      ) : (
        <ul className="flex w-full flex-wrap items-start justify-center gap-3">
          {state.cards.map((card) => (
            <Card key={`${card.job}:${card.ref}`} card={card} keyKind={keyKind} onPress={onPress} />
          ))}
        </ul>
      )}
    </section>
  );
}

function Card({ card, keyKind, onPress }: { card: Candidate; keyKind: UpNextKey; onPress: (card: Candidate) => Promise<string | null> }) {
  const [broken, setBroken] = useState(false);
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

  return (
    <li className="flex min-w-32 max-w-44 flex-1 basis-32 flex-col gap-1 text-center" data-up-next-card={card.job} data-up-next-ref={playedKeys(card.ref).own} data-up-next-format={readFormat(card.clues)}>
      <span className="text-label text-sun">{JOB_NAMES[card.job]}</span>
      <span className="flex aspect-video w-full items-center justify-center overflow-hidden bg-ink-plate">
        {card.picture !== null && !broken ? (
          // eslint-disable-next-line @next/next/no-img-element -- hotlinked from the platform, never proxied or copied (SPEC-web.md)
          <img src={card.picture} alt="" loading="lazy" decoding="async" referrerPolicy="no-referrer" onError={() => setBroken(true)} className="block h-full w-full object-cover" />
        ) : (
          <MediaKindMark kind={MARK[readFormat(card.clues)]} size="small" />
        )}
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
            keyKind === 'play' ? 'Queues this on the room’s screen, so it starts.' : 'Adds this to your list in the room.',
            keyKind === 'play' ? 'The same as adding it in the queue search with a crown.' : 'Somebody with a crown puts it into the queue.',
          )}
          data-up-next-key={keyKind}
        >
          [ {words ?? (keyKind === 'play' ? '▶ PLAY' : '+ ADD')} ]
        </button>
      ) : null}
      {problem !== null ? <span role="alert" className="mx-auto w-fit bg-bubble-pale px-1 text-label text-ink-bar">{problem}</span> : null}
    </li>
  );
}
