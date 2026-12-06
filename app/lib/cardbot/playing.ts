/**
 * The deck picked to play next, kept in this browser (SPEC-cardbot.md): DECKS sets it, LIVE reads it for the cards left
 * and the odds (push 3).
 */
export const PLAYING = 'debaser.cardbot.playing.v1';
export type Playing = { code: string; name: string };

export function readPlaying(): Playing | null {
  try {
    const raw = window.localStorage.getItem(PLAYING);
    const parsed = raw ? (JSON.parse(raw) as Playing) : null;
    return parsed && typeof parsed.code === 'string' && typeof parsed.name === 'string' ? parsed : null;
  } catch {
    return null;
  }
}

export function keepPlaying(playing: Playing | null): void {
  try {
    if (playing) window.localStorage.setItem(PLAYING, JSON.stringify(playing));
    else window.localStorage.removeItem(PLAYING);
  } catch {
    /* storage off: the pick lasts this visit only */
  }
}
