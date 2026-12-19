'use client';

import { useEffect } from 'react';
import { cleanWords } from '../lib/ops/page-error-line';
import { missingPiece, notePageError, reloadOnce, wordsOf } from '../lib/ops/page-errors';
import { PLATE_MAIN } from '../lib/ui/controls';
import { explain } from '../lib/ui/explain';

/**
 * What stands in for a page that broke, where Next would put its own "This page couldn't load": a plain window saying so, with one
 * line of what broke (cleaned as the log's is), and RELOAD. Drawn by `app/error.tsx` in the page's own area, with the bar, the dock
 * and the sky still round it, and by `app/global-error.tsx` when everything went. Type and plates only.
 *
 * When what broke is a file that is gone, the site was updated since this page was opened: the page loads itself again, once.
 */
export default function PageStopped({ error, place }: { error: unknown; place: string }) {
  useEffect(() => {
    notePageError(place, error);
    if (missingPiece(error)) reloadOnce();
  }, [error, place]);
  return (
    <main className="flex min-h-dvh items-center justify-center p-4 font-mono">
      <div role="alert" className="frame flex max-w-xl flex-col items-start gap-2 bg-sun-pale p-4 text-ink" data-page-stopped="">
        <p className="text-title text-accent-ink">THIS PAGE STOPPED.</p>
        <p className="max-w-full truncate text-label text-ink-quiet">{cleanWords(wordsOf(error).message, 160)}</p>
        <p className="text-label">WRITTEN DOWN FOR REPAIR.</p>
        <button type="button" onClick={() => window.location.reload()} className={PLATE_MAIN} {...explain('Loads this page again from the start.', 'What broke is already written down, so there is nothing to send.')}>
          [ RELOAD ]
        </button>
      </div>
    </main>
  );
}
