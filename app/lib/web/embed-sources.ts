/**
 * Embed sources for KINO titles, best quality first. Each uses TMDB IDs. Browser-safe: no server imports.
 *
 * Tried in a real browser on 2026-12-25 (a film and Dragon Ball's second episode): VidSrc plays, at 1080 lines. Taken out, since a key
 * that can't play is worse than none: EMBED.SU (its address is a news page now), MULTIEMBED (sends its frame to Google) and AUTOEMBED (its
 * address is gone). 2EMBED plays, but only unsandboxed and with a false "I'm not a robot" box over the film: out until Luke says otherwise.
 */

export type EmbedSource = {
  id: string;
  label: string;
  host: string;
  movieUrl: (tmdbId: number) => string;
  tvUrl: (tmdbId: number, season?: number, episode?: number) => string;
  pattern: RegExp;
};

export const EMBED_SOURCES: readonly EmbedSource[] = [
  {
    id: 'vidsrc',
    label: 'VIDSRC',
    host: 'vidsrc.sh',
    movieUrl: (tmdbId) => `https://vidsrc.sh/embed/movie/${tmdbId}`,
    tvUrl: (tmdbId, season, episode) =>
      season !== undefined && episode !== undefined
        ? `https://vidsrc.sh/embed/tv/${tmdbId}/${season}/${episode}`
        : `https://vidsrc.sh/embed/tv/${tmdbId}`,
    pattern: /^https:\/\/vidsrc\.sh\/embed\/(?:movie|tv)\/[1-9][0-9]{0,9}(?:\/[1-9][0-9]{0,4}\/[1-9][0-9]{0,4})?$/,
  },
];

/**
 * Fallback embed sources (Luke, 2026-12-26: "we need some extra sources for times like this"): listed alongside VidSrc without an
 * availability check, so there is always something to try when VidSrc's player says MEDIA NOT FOUND. Best quality first.
 * Checked live on 2026-12-26: vidlink.pro (HTTP 200, player UI for TMDB IDs), nontongo.win (HTTP 200, player UI for TMDB IDs).
 */
export const FALLBACK_EMBED_SOURCES: readonly EmbedSource[] = [
  {
    id: 'vidlink',
    label: 'VIDLINK',
    host: 'vidlink.pro',
    movieUrl: (tmdbId) => `https://vidlink.pro/movie/${tmdbId}`,
    tvUrl: (tmdbId, season, episode) =>
      season !== undefined && episode !== undefined
        ? `https://vidlink.pro/tv/${tmdbId}/${season}/${episode}`
        : `https://vidlink.pro/tv/${tmdbId}`,
    pattern: /^https:\/\/vidlink\.pro\/(?:movie|tv)\/[1-9][0-9]{0,9}(?:\/[1-9][0-9]{0,4}\/[1-9][0-9]{0,4})?$/,
  },
  {
    id: 'nontongo',
    label: 'NONTONGO',
    host: 'www.nontongo.win',
    movieUrl: (tmdbId) => `https://www.nontongo.win/embed/movie/${tmdbId}`,
    tvUrl: (tmdbId, season, episode) =>
      season !== undefined && episode !== undefined
        ? `https://www.nontongo.win/embed/tv/${tmdbId}/${season}/${episode}`
        : `https://www.nontongo.win/embed/tv/${tmdbId}`,
    pattern: /^https:\/\/www\.nontongo\.win\/embed\/(?:movie|tv)\/[1-9][0-9]{0,9}(?:\/[1-9][0-9]{0,4}\/[1-9][0-9]{0,4})?$/,
  },
];

/**
 * These players refuse to start in any sandboxed frame ("This content can't be embedded in a sandboxed frame"), so theirs has none, as in
 * a room since 347ba053d. Only an address that matches `pattern` is ever framed so.
 */
export const EMBED_SOURCE_SANDBOX: string | undefined = undefined;

const ALL_SOURCES = [...EMBED_SOURCES, ...FALLBACK_EMBED_SOURCES];

/** Whether a URL matches any known embed source. */
export function isKnownEmbedUrl(url: unknown): boolean {
  if (typeof url !== 'string') return false;
  return ALL_SOURCES.some((source) => source.pattern.test(url));
}

/** The source id for a known embed URL, or null. */
export function embedSourceId(url: string): string | null {
  for (const source of ALL_SOURCES) {
    if (source.pattern.test(url)) return source.id;
  }
  return null;
}

/** Build an embed URL for a title on a specific source. */
export function embedUrl(sourceId: string, type: 'movie' | 'tv', tmdbId: number, season?: number, episode?: number): string | null {
  const source = ALL_SOURCES.find((s) => s.id === sourceId);
  if (!source) return null;
  return type === 'movie' ? source.movieUrl(tmdbId) : source.tvUrl(tmdbId, season, episode);
}
