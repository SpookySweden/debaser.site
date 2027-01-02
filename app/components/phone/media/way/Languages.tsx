'use client';

import { sourceLanguageNote, SUBTITLE_CHOICES } from '../../../../lib/web/embed-language';
import { languageName } from '../../../../lib/web/language';
import { useLanguagePrefs } from '../../../../lib/web/use-language-prefs';
import type { PlayerId } from './player';

const named = (name: string) => `${name[0].toUpperCase()}${name.slice(1).toLowerCase()}`;
/** The desktop's own words, set as one reads them: small letters, but for a beginning and the name of a language. */
const calm = (note: string) =>
  note
    .toLowerCase()
    .replace(/(^|\. )([a-z])/g, (_, before: string, letter: string) => `${before}${letter.toUpperCase()}`)
    .replace(/\b[a-z]+\b/g, (word) => (SUBTITLE_CHOICES.some((each) => each.name === word.toUpperCase()) ? named(word) : word));

/** In what language a film was made, what the player one is in says of languages, and the subtitles to begin in. */
export default function Languages({ made, player, onSubtitles }: { /** The film's own language, where it is known. */ made?: string; player: PlayerId; /** Chosen, and this player can begin in it: it begins again. */ onSubtitles: () => void }) {
  const [prefs, setPrefs] = useLanguagePrefs();
  return (
    <div className="way-tongues">
      <p>
        {made === undefined ? '' : `Made in ${languageName(made)}. `}
        {calm(sourceLanguageNote(player, prefs.subtitle === 'off' ? null : prefs.subtitle))}
      </p>
      <label data-explain="The language the subtitles begin in, in player 1, now and the next time. In the others they are chosen inside the player.">
        Subtitles
        <select
          value={prefs.subtitle ?? ''}
          onChange={(event) => {
            setPrefs({ subtitle: event.target.value || null });
            if (player === 'vidsrc') onSubtitles();
          }}
        >
          <option value="">Not chosen</option>
          {SUBTITLE_CHOICES.map((each) => (
            <option key={each.code} value={each.code}>
              {named(each.name)}
            </option>
          ))}
        </select>
      </label>
    </div>
  );
}
