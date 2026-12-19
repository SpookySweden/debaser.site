'use client';

import PageStopped from './components/PageStopped';
import { FACE_VARIABLES } from './theme/fonts';
import './globals.css';

/**
 * The last resort (2026-12-19): Next draws this in place of the whole site when what broke was not inside one piece
 * (`components/Contained.tsx`) or the page (`error.tsx`): one of the stores round everything. It brings its own html, body and
 * stylesheet, as Next asks, and wears the theme a first visit gets, since the reader's own was written by what is gone.
 */
export default function GlobalError({ error }: { error: unknown }) {
  return (
    <html lang="en" className={`${FACE_VARIABLES} h-full`}>
      <body className="desktop-tile min-h-full">
        <PageStopped error={error} place="the whole site" />
      </body>
    </html>
  );
}
