'use client';

import { PLATE } from '../lib/ui/controls';
import { explain } from '../lib/ui/explain';

/**
 * DID YOU MEAN under a search's heading: the platforms' better spelling of the words (`/api/web/related`, related.ts), one key
 * that searches for it instead. Drawn by the MEDIA page (WebStream.tsx) and the MEDIA window (MediaWindow.tsx), so the two
 * never drift apart (R1205-10 stage 3).
 */
export default function DidYouMean({ suggestion, onTake }: { suggestion: string; onTake: (words: string) => void }) {
  return (
    <p className="flex flex-wrap items-center gap-1 text-label font-bold text-ink" data-did-you-mean={suggestion}>
      <span>DID YOU MEAN</span>
      <button type="button" onClick={() => onTake(suggestion)} className={PLATE} {...explain('Searches for this spelling instead of what you typed.', 'A suggestion from the platforms when your words find little or look misspelt.')} aria-label={`Search for "${suggestion}" instead`}>
        {`[ ${suggestion.toUpperCase()} ]`}
      </button>
      <span>?</span>
    </p>
  );
}
