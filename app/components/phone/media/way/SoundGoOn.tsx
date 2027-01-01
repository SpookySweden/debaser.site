'use client';

import { useState } from 'react';
import { useHeardBefore, type Hearing } from './hear';
import { keptNow } from './kept';
import Pic from './Pic';
import { longWords, type Sound } from './sounds';

/** What one has begun to hear, each where one left it. */
export default function SoundGoOn({ kinds, title, hearing, onPressed }: { kinds: readonly Sound['kind'][]; title: string; hearing: Hearing; onPressed?: (sound: Sound) => void }) {
  // (What is touched in the list below comes here the next time: now it would push the list away under the finger.)
  const [then] = useState(() => new Set(keptNow().heard.map((each) => each.thing.id)));
  const mine = useHeardBefore().filter((each) => then.has(each.thing.id) && kinds.includes(each.thing.kind)).slice(0, 12);
  if (mine.length === 0) return null;
  return (
    <section aria-label={title}>
      <h3>{title}</h3>
      <div className="way-goon way-goon-sounds">
        {mine.map(({ thing, index, at }) => (
          <button
            key={thing.id}
            type="button"
            onClick={() => {
              void hearing.press(thing, mine.map((each) => each.thing), hearing.onId === thing.id ? undefined : thing.kind === 'song' ? { index: 0, at: 0 } : { index, at });
              onPressed?.(thing);
            }}
            aria-label={`Go on with ${thing.title}`}
            data-explain={thing.kind === 'song' ? 'Plays this again, from its beginning.' : 'Goes on with this where you stopped.'}
          >
            <Pic thing={thing} />
            <b>{thing.title}</b>
            <i>{hearing.onId === thing.id ? (hearing.playing ? 'Playing' : 'Paused') : thing.kind === 'song' ? thing.by : `Part ${index + 1}${at > 5 ? `, at ${longWords(at)}` : ''}`}</i>
          </button>
        ))}
      </div>
    </section>
  );
}
