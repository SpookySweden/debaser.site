import type { ItemAlt, PlaylistItem } from '../audio/library';

/**
 * SEE THEM (SPEC-playlist-versions.md push 2, R1206-06): what an imported song's row in a playlist shows about the
 * versions SAVE kept (push 1). No React here, so a check reads exactly what the row draws.
 *
 * - `MATCH 95%`: the fit of the version that plays, and why ("OFFICIAL AUDIO, SAME LENGTH: THE CLOSEST OF THE 5
 *   VERSIONS FOUND").
 * - `[ VERSIONS (4) ]`: the other versions, best first, each with its score, source, channel, length and reasons.
 * - A song with no fit (a list made by hand, a song added by hand, an import saved before scores were kept) shows
 *   neither: its row is as it was.
 * - TRY is everyone's who can play; USE THIS only the owner's (`versionKeys`).
 */

export type VersionsRow = {
  /** The fit of the version that plays, 0 to 100. */
  match: number;
  reasons: string[];
  /** The other versions, best first. */
  versions: ItemAlt[];
  /** How many versions were found in all: the one that plays and the others. */
  found: number;
};

/** The row's versions, or null for a song with no fit (nothing to show: the row is as it was). */
export function versionsRow(item: PlaylistItem): VersionsRow | null {
  if (item.fit === undefined) return null;
  const versions = [...(item.alts ?? [])].sort((a, b) => b.score - a.score);
  return { match: item.fit.score, reasons: item.fit.reasons, versions, found: versions.length + 1 };
}

const SOURCE_WORDS: Record<NonNullable<ItemAlt['source']>, string> = {
  youtube: 'YOUTUBE',
  'youtube-music': 'YOUTUBE MUSIC',
  archive: 'INTERNET ARCHIVE',
  debaser: 'DEBASER',
};

/** Where a version is from, as the row says it. */
export function sourceWords(alt: Pick<ItemAlt, 'source'>): string {
  return SOURCE_WORDS[alt.source ?? 'youtube'];
}

/** MATCH's explain: its reasons, and that it is the closest of the versions found. */
export function matchWhy(row: VersionsRow): string {
  const reasons = row.reasons.length > 0 ? row.reasons.join(', ') : 'THE BEST SCORE';
  return row.found === 1 ? `${reasons}: THE ONLY VERSION FOUND` : `${reasons}: THE CLOSEST OF THE ${row.found} VERSIONS FOUND`;
}

/** A version's length as the row says it (3:05); empty when it isn't known. */
export function lengthWords(seconds: number | undefined): string {
  if (seconds === undefined || !Number.isFinite(seconds) || seconds < 0) return '';
  const whole = Math.round(seconds);
  return `${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, '0')}`;
}

/** One version's line under the row: score, source, channel, length and reasons. */
export function versionWords(alt: ItemAlt): string {
  return [`${alt.score}%`, versionDetails(alt)].filter((part) => part !== '').join(' · ');
}

/** The same line without the score, which the row shows in its own column so a cut title never hides it. */
export function versionDetails(alt: ItemAlt): string {
  return [sourceWords(alt), alt.channel, lengthWords(alt.seconds), alt.reasons.join(', ')].filter((part) => part !== '').join(' · ');
}

/** The keys on each version: TRY for anyone who can play, USE THIS for the playlist's owner only. */
export function versionKeys(who: { owner: boolean; canPlay: boolean }): ('try' | 'use')[] {
  return [...(who.canPlay ? (['try'] as const) : []), ...(who.owner ? (['use'] as const) : [])];
}

/**
 * The bar's one line when the picked version won't play and the next best plays in its place, with the song's real
 * title (the original's, as the other platform listed it, else the version's own).
 */
export function fallbackNote(title: string): string {
  return `${title.toUpperCase()}: THE PICKED VERSION WON'T PLAY, PLAYING THE NEXT BEST`;
}
