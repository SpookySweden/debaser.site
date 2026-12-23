/**
 * VidSrc embed URLs: browser-safe, no server imports. The server-side availability checker is in vidsrc.ts.
 */

const VIDSRC_HOST = 'vidsrc.sh';

/** A VidSrc embed URL for a movie. */
export function vidsrcMovieEmbed(tmdbId: number): string {
  return `https://${VIDSRC_HOST}/embed/movie/${tmdbId}`;
}

/** A VidSrc embed URL for a TV episode. Omitting season/episode shows VidSrc's own season picker. */
export function vidsrcTvEmbed(tmdbId: number, season?: number, episode?: number): string {
  if (season !== undefined && episode !== undefined) {
    return `https://${VIDSRC_HOST}/embed/tv/${tmdbId}/${season}/${episode}`;
  }
  return `https://${VIDSRC_HOST}/embed/tv/${tmdbId}`;
}

export type VidsrcAvailability = {
  available: boolean;
};

const VIDSRC_EMBED_PATTERN = /^https:\/\/vidsrc\.sh\/embed\/(?:movie|tv)\/[1-9][0-9]{0,9}(?:\/[1-9][0-9]{0,4}\/[1-9][0-9]{0,4})?$/;

/** Whether a URL is a valid VidSrc embed: https on vidsrc.sh, the exact embed path shape, nothing else. */
export function isVidsrcEmbedUrl(url: unknown): boolean {
  return typeof url === 'string' && VIDSRC_EMBED_PATTERN.test(url);
}
