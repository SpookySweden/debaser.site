import type { AudioTrack } from '../audio/tracks';
import { MAX_MATCHES, rankCandidates, type MatchCandidate, type ScoredMatch, type SourceSong } from './match';

/**
 * The site's own songs as a place a song may be found, for IMPORT 2 (SPEC-downloads-playlists.md part 3). Matched in
 * the browser: the IMPORT window already has the music shelf (`getMusicRepository().listTracks()`), so nothing about it
 * goes to the server or outside. Each song's credit is its artist; a pick is saved by its own track id, the way a song
 * added to a playlist by hand is, so it plays from the shelf like any other.
 */

/** `3:07` or `1:02:03` as seconds; undefined for `--:--` or anything else. */
function seconds(length: string): number | undefined {
  if (!/^\d{1,3}(:\d{2}){1,2}$/.test(length.trim())) return undefined;
  return length.trim().split(':').reduce((total, part) => total * 60 + Number(part), 0);
}

/** The shelf as candidates: the site's own uploads only (a MEDIA track looked up from its id is not one). */
export function siteCandidates(tracks: readonly AudioTrack[]): MatchCandidate[] {
  return tracks
    .filter((track) => track.id && track.title && track.src && !track.id.startsWith('web:'))
    .map((track) => {
      const length = seconds(track.length);
      const credit = track.credit.trim();
      return {
        id: `site:${track.id}`,
        title: track.title,
        channel: credit,
        ...(length !== undefined ? { durationSeconds: length } : {}),
        source: 'debaser' as const,
        ...(credit ? { artists: [credit] } : {}),
        trackId: track.id,
        url: track.src,
      };
    });
}

const lean = (match: ScoredMatch) => match.score + (match.official ? 2 : 0);

/**
 * The site's matches for a song joined to the server's, ranked together the way the matcher ranks one source's
 * (`rankCandidates`: two points' lean to official audio), each once, at most `MAX_MATCHES`.
 */
export function withSiteMatches(song: SourceSong, found: readonly ScoredMatch[], site: readonly MatchCandidate[]): ScoredMatch[] {
  const ours = site.length === 0 ? [] : rankCandidates(song, site);
  if (ours.length === 0) return [...found];
  const seen = new Set<string>();
  return [...ours, ...found]
    .filter((match) => (seen.has(match.id) ? false : (seen.add(match.id), true)))
    .sort((a, b) => lean(b) - lean(a))
    .slice(0, MAX_MATCHES);
}
