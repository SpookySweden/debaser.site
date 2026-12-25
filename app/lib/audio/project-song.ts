/**
 * Whether a song belongs to a member's project (SPEC-new-projects.md, the design's P7 trap). A project can be private,
 * so its songs play for whoever may open it and are written nowhere others could read them: no published queue, no
 * listen log (the public play counts are fed from it), no room's queue, no playlist, no post.
 *
 * Asked of the track's address or id, not of a mark on the track, so it holds however the song travelled (a queue kept
 * in the browser, an id that is the address). The address is the project files' own folder; the browser-only store
 * keeps sound as a data address, which is never worth publishing either.
 */
export function isProjectSong(addressOrId: string | null | undefined): boolean {
  if (typeof addressOrId !== 'string') return false;
  return addressOrId.startsWith('project:') || addressOrId.startsWith('data:audio/') || addressOrId.includes('/project-files/');
}

/** What is said where one is refused. */
export const PROJECT_SONG_STAYS = 'A PROJECT\'S SONG STAYS IN ITS PROJECT';

/** A list of queue or playlist entries with any project's song left out. */
export function withoutProjectSongs<T extends { trackId: string; link?: { url: string } }>(items: T[]): T[] {
  return items.filter((item) => !isProjectSong(item.trackId) && !isProjectSong(item.link?.url));
}

/** A post or reply must not carry a project's song, in its player or in what it is filed under (`track:<address>`). */
export function refuseProjectSongInPost(input: { track?: { src: string } | null; anchor?: { id: string } | null }): void {
  if (isProjectSong(input.track?.src) || isProjectSong(input.anchor?.id.replace(/^track:/, ''))) throw new Error(`${PROJECT_SONG_STAYS}.`);
}
