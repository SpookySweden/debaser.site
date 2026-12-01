'use client';

/**
 * A stat's word with Riot's own small icon before it (SPEC-leaguebot-20.md, push 0). The word is always printed and is
 * what a screen reader reads: the icon is decoration. A stat Riot has no icon for (`stat-icons.ts`) draws its word alone.
 * The icons are pale, drawn for Riot's dark client, so each sits on a small black chip (`ink-plate`, black in every
 * look); the few Riot drew dark sit on a white one (`ink-bar`, white in every look). An icon that fails to load leaves
 * its chip's space empty, so the word stays where it was and nothing moves.
 *
 * Plain inline boxes on purpose (no flex): a flex item counts as a block, which would put line breaks round the word in
 * the page's copied text and in what the drives read.
 */

import { useState } from 'react';
import { statIconIsDark, statIconUrl } from '../lib/leaguebot/stat-icons';

/** The icon alone, for a place that prints the word itself. Draws nothing for a word with no icon. */
export function StatIcon({ label }: { label: string }) {
  const src = statIconUrl(label);
  const [failed, setFailed] = useState<string | null>(null);
  if (!src) return null;
  const gone = failed === src;
  const chip = statIconIsDark(label) ? 'bg-ink-bar' : 'bg-ink-plate';
  return (
    <span className={`mr-1 inline-block h-4 w-4 align-text-bottom ${gone ? '' : chip}`} aria-hidden="true" data-stat-icon={gone ? 'failed' : 'shown'}>
      {gone ? null : (
        // eslint-disable-next-line @next/next/no-img-element -- Riot's own files at Riot's own sizes; nothing to optimise.
        <img src={src} alt="" width={16} height={16} decoding="async" referrerPolicy="no-referrer" className="block h-4 w-4 object-contain p-px" onError={() => setFailed(src)} />
      )}
    </span>
  );
}

/** The word with its icon before it. `children` is what is printed when it differs from the word the icon is found by. */
export default function LeagueStat({ label, children }: { label: string; children?: React.ReactNode }) {
  return (
    <>
      <StatIcon label={label} />
      {children ?? label}
    </>
  );
}
