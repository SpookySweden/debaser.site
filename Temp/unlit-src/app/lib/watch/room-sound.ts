/**
 * The room's own volume and mute, remembered in this browser under their own key (SPEC-player-bars.md, step 2b: "own volume and
 * mute"). The music bar's volume is its own (`debaser.site...` settings of the player); the two never share a number, so a muted
 * room stays muted on the next join and your own music is not touched by it.
 */
const KEY = 'debaser.room-sound.v1';

export type RoomSound = { volume: number; muted: boolean };

export function readRoomSound(): RoomSound {
  if (typeof window === 'undefined') return { volume: 1, muted: false };
  try {
    const raw = window.localStorage.getItem(KEY);
    if (raw === null) return { volume: 1, muted: false };
    const parsed = JSON.parse(raw) as Partial<RoomSound>;
    const volume = typeof parsed.volume === 'number' && Number.isFinite(parsed.volume) ? Math.min(1, Math.max(0, parsed.volume)) : 1;
    return { volume, muted: parsed.muted === true };
  } catch {
    return { volume: 1, muted: false };
  }
}

export function saveRoomSound(sound: RoomSound): void {
  try {
    window.localStorage.setItem(KEY, JSON.stringify(sound));
  } catch {
    // Storage refused: the room still has its sound for this visit.
  }
}
