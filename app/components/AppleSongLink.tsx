'use client';

import { appleSongPage } from '../lib/audio/apple-song';
import { explain } from '../lib/ui/explain';

/** The way to a song's own page at Apple, beside half a minute of it. Nothing for any other sound. */
export default function AppleSongLink({ src, title, className }: { src: string | null; title: string; className: string }) {
  const page = appleSongPage(src);
  return page === null ? null : (
    <a className={className} href={page} target="_blank" rel="noreferrer" aria-label={`${title} at Apple Music`} data-apple-song {...explain('Opens this song at Apple Music, in a new tab.')}>
      AT APPLE MUSIC
    </a>
  );
}
