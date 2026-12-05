'use client';

import { useEffect, useState } from 'react';
import { fetchSeries } from '../lib/watch/series-client';
import { archivePreviewFile, PREVIEW_LONGEST_MS, type HoverPreview as Preview } from '../lib/web/hover-preview';
import type { WebItem } from '../lib/web/types';

/**
 * The muted preview over a MEDIA window card's picture (R1205-10 stage 1; `app/lib/web/hover-preview.ts` says what plays and
 * when). Drawn only while its card is the one resting: the platform's own player as a bare muted frame, or an Archive
 * file in a plain muted `<video>`. It never takes the pointer or the focus (the card's own press stays under it), it is
 * hidden from screen readers (the card says everything), and after 30 s the still comes back.
 */
export default function HoverPreview({ preview, platform, title }: { preview: Preview; platform: WebItem['platform']; title: string }) {
  const [over, setOver] = useState(false);
  const [file, setFile] = useState<string | null>(null);

  useEffect(() => {
    const timer = window.setTimeout(() => setOver(true), PREVIEW_LONGEST_MS);
    return () => window.clearTimeout(timer);
  }, []);

  // An Archive video: its first file, through the site's own series route (never archive.org's pages from here).
  const archiveId = preview.kind === 'archive' ? preview.id : null;
  useEffect(() => {
    if (archiveId === null) return;
    let live = true;
    fetchSeries({ source: 'internet_archive', id: archiveId }).then(
      (read) => {
        if (live) setFile(archivePreviewFile(read.episodes));
      },
      () => undefined,
    );
    return () => {
      live = false;
    };
  }, [archiveId]);

  if (over) return null;
  const layer = 'pointer-events-none absolute inset-0 block h-full w-full border-0 bg-paper object-cover';
  if (preview.kind === 'frame')
    return (
      <iframe
        src={preview.src}
        title={`Muted preview: ${title}`}
        aria-hidden="true"
        tabIndex={-1}
        // YouTube's player needs to know which site embeds it (WebStream.tsx `embedReferrer`); the rest are told nothing.
        referrerPolicy={platform === 'youtube' ? 'strict-origin' : 'no-referrer'}
        sandbox="allow-scripts allow-same-origin"
        allow="autoplay"
        className={layer}
        data-hover-preview="frame"
      />
    );
  if (preview.kind === 'archive' && file !== null)
    return <video src={file} muted autoPlay playsInline preload="auto" aria-hidden="true" tabIndex={-1} className={layer} data-hover-preview="file" />;
  return null;
}
