'use client';

import type { Hearing } from './hear';
import Pic from './Pic';
import { soundFacts, type Sound } from './sounds';

/** One thing to hear: its label, its name, who it is by. A touch plays it; the one that is on says so, and a touch there pauses. */
export default function SoundRow({ sound, among, hearing, first = false, onPressed }: { sound: Sound; among: readonly Sound[]; hearing: Hearing; first?: boolean; onPressed?: (sound: Sound) => void }) {
  const on = hearing.onId === sound.id;
  const says = hearing.coming === sound.id || (on && hearing.loads) ? 'It is coming…' : hearing.none === sound.id ? 'This one can’t be played.' : on ? (hearing.playing ? 'Playing' : 'Paused') : null;
  return (
    <li className="way-sound" data-on={on || hearing.coming === sound.id || undefined}>
      <button
        type="button"
        aria-pressed={on}
        onClick={() => {
          void hearing.press(sound, among);
          if (!on) onPressed?.(sound);
        }}
        data-explain={sound.kind === 'song' ? 'Plays this, and then the ones under it. Touch it again to pause.' : 'Plays this, one part after the other. Touch it again to pause.'}
      >
        <Pic thing={sound} first={first} />
        <span>
          <b>{sound.title}</b>
          <i>{soundFacts(sound)}</i>
          {says === null ? null : <em>{says}</em>}
        </span>
      </button>
    </li>
  );
}
