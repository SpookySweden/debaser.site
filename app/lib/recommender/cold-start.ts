import type { Taste } from '../web/recommend';
import { keyOf, type LanePick } from './engine';

/**
 * FOR YOU for an account with nothing to go on yet (R1130-58, VISITOR 26: "DISCOVER FOR YOU random for a new account"). With no history the engine scores every pick 0
 * and lays them out in a shuffle that changes daily, which reads as noise. So the page says so in one line and leads with what people here are playing, from reads it
 * already makes: the public play counts (`music_play_counts`: no names, hidden accounts and anyone with listening hidden left out) and the open rooms live now. What
 * people play is an ORDER only: no number is ever drawn (MEDIA's rule), and none of the words below has a digit. Pure, so `Temp/check-for-you-cold.cjs` holds it.
 */

export const COLD_LINE_BARE = 'NOTHING TO GO ON YET. OPEN, PLAY OR READ A FEW THINGS AND THESE PICKS LEARN FROM THEM.';
export const COLD_LINE = `${COLD_LINE_BARE} FIRST, WHAT PEOPLE HERE ARE PLAYING.`;
export const COLD_SONG_WHY = 'PEOPLE HERE PLAY THIS';
export const COLD_ROOM_WHY = 'PLAYING IN AN OPEN ROOM NOW';

/**
 * The line to show a cold account: the last sentence ("FIRST, WHAT PEOPLE HERE ARE PLAYING.") only when something is there to lead with, a song somebody has played
 * among the SONGS shown or an open room with something on (Luke's coordinator, 2026-12-01). Otherwise the lanes are as they were and the line says no more than is true.
 */
export function coldLine(leads: boolean): string {
  return leads ? COLD_LINE : COLD_LINE_BARE;
}

/** Whether anything shown leads by what people play: a SONGS pick made by `coldSongPicks`, or an open room with something on. */
export function leadsWithPlays(songs: readonly { why: string }[], roomsOn: boolean): boolean {
  return roomsOn || songs.some((pick) => pick.why === COLD_SONG_WHY);
}

/**
 * True once what the picks learn from has been read and holds nothing: no history row of any kind (a single one ends it), no browser taste, no learned lesson.
 * `ready` is false while the history or the lessons are still being read, so a reader who has some never sees the line flash.
 * `failed` is true when any of those reads failed (an error, or no answer): an empty answer from a failed read says nothing, so the page stays as it was.
 */
export function nothingToGoOn(input: { ready: boolean; failed: boolean; rows: readonly unknown[]; taste: Taste; lessons: readonly unknown[] }): boolean {
  if (!input.ready || input.failed) return false;
  const { taste } = input;
  return input.rows.length === 0 && input.lessons.length === 0 && Object.keys(taste.tags).length === 0 && Object.keys(taste.creators).length === 0 && Object.keys(taste.platforms).length === 0;
}

/** Songs somebody has played, most played first (then A to Z), as the SONGS lane's picks. Empty when nobody has played any, so the lane keeps its ordinary picks. */
export function coldSongPicks<S extends { plays: number; track: { src: string; title: string } }>(songs: readonly S[], size: number): LanePick<S>[] {
  return songs
    .filter((song) => song.plays > 0)
    .sort((a, b) => b.plays - a.plays || a.track.title.localeCompare(b.track.title))
    .slice(0, size)
    .map((song) => ({ key: keyOf('song', song.track.src), item: song, why: COLD_SONG_WHY, fresh: false }));
}

/** Open rooms with something on right now first (the order they came in otherwise), and those say why. */
export function coldRoomPicks<T extends { current: unknown | null }>(picks: readonly LanePick<T>[]): LanePick<T>[] {
  const on = picks.filter((pick) => pick.item.current !== null).map((pick) => ({ ...pick, why: COLD_ROOM_WHY }));
  const quiet = picks.filter((pick) => pick.item.current === null);
  return [...on, ...quiet];
}
