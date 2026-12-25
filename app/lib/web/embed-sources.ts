/**
 * Embed sources for KINO titles: VidSrc and its fallbacks. Each uses TMDB IDs.
 * Browser-safe: no server imports.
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
  {
    id: '2embed',
    label: '2EMBED',
    host: '2embed.cc',
    movieUrl: (tmdbId) => `https://2embed.cc/embed/${tmdbId}`,
    tvUrl: (tmdbId, season, episode) =>
      season !== undefined && episode !== undefined
        ? `https://2embed.cc/embedtv/${tmdbId}&s=${season}&e=${episode}`
        : `https://2embed.cc/embedtv/${tmdbId}&s=1&e=1`,
    pattern: /^https:\/\/2embed\.cc\/embed(?:tv)?\/[1-9][0-9]{0,9}/,
  },
  {
    id: 'embedsu',
    label: 'EMBED.SU',
    host: 'embed.su',
    movieUrl: (tmdbId) => `https://embed.su/embed/movie/${tmdbId}`,
    tvUrl: (tmdbId, season, episode) =>
      season !== undefined && episode !== undefined
        ? `https://embed.su/embed/tv/${tmdbId}/${season}/${episode}`
        : `https://embed.su/embed/tv/${tmdbId}/1/1`,
    pattern: /^https:\/\/embed\.su\/embed\/(?:movie|tv)\/[1-9][0-9]{0,9}/,
  },
  {
    id: 'multiembed',
    label: 'MULTIEMBED',
    host: 'multiembed.mov',
    movieUrl: (tmdbId) => `https://multiembed.mov/?video_id=${tmdbId}&tmdb=1`,
    tvUrl: (tmdbId, season, episode) =>
      season !== undefined && episode !== undefined
        ? `https://multiembed.mov/?video_id=${tmdbId}&tmdb=1&s=${season}&e=${episode}`
        : `https://multiembed.mov/?video_id=${tmdbId}&tmdb=1`,
    pattern: /^https:\/\/multiembed\.mov\/\?video_id=[1-9][0-9]{0,9}/,
  },
  {
    id: 'autoembed',
    label: 'AUTOEMBED',
    host: 'autoembed.cc',
    movieUrl: (tmdbId) => `https://autoembed.cc/embed/oplayer.php?id=${tmdbId}`,
    tvUrl: (tmdbId, season, episode) =>
      season !== undefined && episode !== undefined
        ? `https://autoembed.cc/embed/oplayer.php?id=${tmdbId}&s=${season}&e=${episode}`
        : `https://autoembed.cc/embed/oplayer.php?id=${tmdbId}&s=1&e=1`,
    pattern: /^https:\/\/autoembed\.cc\/embed\/oplayer\.php\?id=[1-9][0-9]{0,9}/,
  },
];

/** Whether a URL matches any known embed source. */
export function isKnownEmbedUrl(url: unknown): boolean {
  if (typeof url !== 'string') return false;
  return EMBED_SOURCES.some((source) => source.pattern.test(url));
}

/** The source id for a known embed URL, or null. */
export function embedSourceId(url: string): string | null {
  for (const source of EMBED_SOURCES) {
    if (source.pattern.test(url)) return source.id;
  }
  return null;
}

/** Build an embed URL for a title on a specific source. */
export function embedUrl(sourceId: string, type: 'movie' | 'tv', tmdbId: number, season?: number, episode?: number): string | null {
  const source = EMBED_SOURCES.find((s) => s.id === sourceId);
  if (!source) return null;
  return type === 'movie' ? source.movieUrl(tmdbId) : source.tvUrl(tmdbId, season, episode);
}
