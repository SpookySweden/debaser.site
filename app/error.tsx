'use client';

import PageStopped from './components/PageStopped';

/**
 * Next draws this in place of a page whose own part threw (2026-12-19). Everything `app/layout.tsx` keeps round the page stays: the
 * music, the dock, the windows, the sky. Going to another page clears it.
 */
export default function PageError({ error }: { error: unknown }) {
  return <PageStopped error={error} place="the page" />;
}
