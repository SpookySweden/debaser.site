import { PHONE_ROOT } from '../paths';

/**
 * MY MUSIC on the phone (SPEC-android-app.md, step 5): one screen, its parts as tabs, the tab in the address
 * (`/m/music?tab=queue`) so a link, the back key and a reload land on the same one. Pure, so a check can hold it.
 */

export type MusicTab = 'now' | 'queue' | 'lists' | 'radio' | 'history' | 'mine' | 'files';

export type MusicTabDef = { key: MusicTab; label: string; explain: string };

/** In the order the strip draws them: what plays, what plays next, then what you keep. */
export const MUSIC_TABS: readonly MusicTabDef[] = [
  { key: 'now', label: 'NOW PLAYING', explain: 'Shows the song that is playing, with its keys: play, pause, skip, scrub and like.' },
  { key: 'queue', label: 'QUEUE', explain: 'Shows what plays next. Drag a row by its handle, or use its arrows, to change the order.' },
  { key: 'lists', label: 'PLAYLISTS', explain: 'Shows your playlists, to play one or add it to the queue.' },
  { key: 'radio', label: 'RADI-OH', explain: 'Shows what you have been listening to lately, kept so you can jump straight back in.' },
  { key: 'history', label: 'HISTORY', explain: 'Shows everything you played on the site, newest first, to play it again.' },
  { key: 'mine', label: 'MY MUSIC', explain: 'Shows your own library: the songs you liked and your playlists, with a search.' },
  { key: 'files', label: 'FILES AUDIO', explain: 'Shows the songs the site holds itself, the AUDIO tab of the FILES page.' },
];

export const MUSIC_ROOT = `${PHONE_ROOT}/music`;

/** The tab an address asks for; anything else (or nothing) is NOW PLAYING. */
export function parseMusicTab(value: string | null | undefined): MusicTab {
  const asked = (value ?? '').trim().toLowerCase();
  return MUSIC_TABS.find((tab) => tab.key === asked)?.key ?? 'now';
}

/** The address of one tab: NOW PLAYING is the bare screen. */
export function musicTabAddress(tab: MusicTab): string {
  return tab === 'now' ? MUSIC_ROOT : `${MUSIC_ROOT}?tab=${tab}`;
}
