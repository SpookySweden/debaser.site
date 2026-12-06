import { createWindowSlot } from '../ui/window-slot';

/**
 * The IMPORT window's open-or-shut (SPEC-downloads-playlists.md part 3), kept apart from every page as DOWNLOADS' is.
 * `[ IMPORT A PLAYLIST ]` on the PLAYLISTS shelf opens it; `[ RE-PICK ]` on a saved import opens it with that playlist;
 * `[ FIND ANOTHER ]` (R1205-22) opens it with that playlist and the YouTube videos CHECK SONGS found gone.
 */

export type ImportWindowState = { open: boolean; playlistId: string | null; gone: readonly string[] };

const NONE: readonly string[] = [];
const SHUT: ImportWindowState = { open: false, playlistId: null, gone: NONE };
const slot = createWindowSlot<ImportWindowState>(SHUT);

export const importWindowState = slot.state;
export const importWindowServerState = (): ImportWindowState => SHUT;
export const subscribeToImportWindow = slot.subscribe;

const sameIds = (a: readonly string[], b: readonly string[]) => a.length === b.length && a.every((id, i) => id === b[i]);

export function openImport(playlistId: string | null = null, gone: readonly string[] = NONE): void {
  const now = slot.state();
  if (!now.open || now.playlistId !== playlistId || !sameIds(now.gone, gone)) slot.set({ open: true, playlistId, gone: playlistId === null ? NONE : gone });
}

export function closeImport(): void {
  if (slot.state().open) slot.set(SHUT);
}

/** The window has taken the playlist it was opened with (or let it go): a later open asks again. */
export function settleImportPlaylist(): void {
  const now = slot.state();
  if (now.open && now.playlistId !== null) slot.set({ open: true, playlistId: null, gone: NONE });
}
