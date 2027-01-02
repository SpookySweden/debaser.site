import { GAME_KEYS } from '../../lib/games/background-game';

/** ESC SETTINGS · TAB THE SITE · F11 FULL SCREEN: where the line is too long for its place it breaks between two keys, never inside one. */
export default function KeyWords() {
  return GAME_KEYS.map((key, i) => (
    <span key={key}>
      {i === 0 ? null : ' · '}
      <span className="whitespace-nowrap">{key}</span>
    </span>
  ));
}
