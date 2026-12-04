import { createWindowSlot } from '../ui/window-slot';

/**
 * The DOWNLOADS window's open-or-shut (SPEC-downloads-playlists.md part 4), kept apart from every page as HISTORY's is
 * (`app/lib/history/history-window.ts`). `?downloads=1` on any page opens it; so do the shelf key and Ctrl+J.
 */

export type DownloadsWindowState = { open: boolean };

const SHUT: DownloadsWindowState = { open: false };
const slot = createWindowSlot<DownloadsWindowState>(SHUT);

export const downloadsWindowState = slot.state;
export const downloadsWindowServerState = (): DownloadsWindowState => SHUT;
export const subscribeToDownloadsWindow = slot.subscribe;

export const DOWNLOADS_HREF = '/forum?downloads=1';

export function openDownloads(): void {
  if (!slot.state().open) slot.set({ open: true });
}

export function closeDownloads(): void {
  if (slot.state().open) slot.set(SHUT);
}

export function toggleDownloads(): void {
  if (slot.state().open) closeDownloads();
  else openDownloads();
}

export function downloadsRequested(search: string): boolean {
  return new URLSearchParams(search).get('downloads') !== null;
}

/** Shutting the window spends `?downloads=1`, so the window does not open straight back up from the address. */
export function downloadsAddressSpentByClose(search: string): boolean {
  return downloadsRequested(search);
}
