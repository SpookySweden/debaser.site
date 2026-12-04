import { createWindowSlot } from '../ui/window-slot';

/**
 * The IMPORT window's open-or-shut (SPEC-downloads-playlists.md part 3), kept apart from every page as DOWNLOADS' is.
 * `[ IMPORT A PLAYLIST ]` on the PLAYLISTS shelf opens it; `[ RE-PICK ]` on a saved import opens it with that playlist.
 */

export type ImportWindowState = { open: boolean; playlistId: string | null };

const SHUT: ImportWindowState = { open: false, playlistId: null };
const slot = createWindowSlot<ImportWindowState>(SHUT);

export const importWindowState = slot.state;
export const importWindowServerState = (): ImportWindowState => SHUT;
export const subscribeToImportWindow = slot.subscribe;

export function openImport(playlistId: string | null = null): void {
  const now = slot.state();
  if (!now.open || now.playlistId !== playlistId) slot.set({ open: true, playlistId });
}

export function closeImport(): void {
  if (slot.state().open) slot.set(SHUT);
}

/** The window has taken the playlist it was opened with (or let it go): a later open asks again. */
export function settleImportPlaylist(): void {
  const now = slot.state();
  if (now.open && now.playlistId !== null) slot.set({ open: true, playlistId: null });
}
