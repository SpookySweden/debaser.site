/**
 * The deck picked to play next, kept in this browser (SPEC-cardbot.md): DECKS sets it, LIVE reads it for the cards left
 * and the odds (push 3).
 */
export const PLAYING = 'debaser.cardbot.playing.v1';
/** `id`: the saved deck's (push 4: a finished match names the deck it was played with); absent for a pasted, unsaved code. */
export type Playing = { code: string; name: string; id?: string };

export function readPlaying(): Playing | null {
  try {
    const raw = window.localStorage.getItem(PLAYING);
    const parsed = raw ? (JSON.parse(raw) as Playing) : null;
    if (!parsed || typeof parsed.code !== 'string' || typeof parsed.name !== 'string') return null;
    return typeof parsed.id === 'string' ? { code: parsed.code, name: parsed.name, id: parsed.id } : { code: parsed.code, name: parsed.name };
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
