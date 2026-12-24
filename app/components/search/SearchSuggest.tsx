'use client';

import { useEffect, useState } from 'react';
import { PLATE } from '../../lib/ui/controls';
import { explain } from '../../lib/ui/explain';
import { loadRelated, type Related } from '../../lib/web/everywhere-client';

/**
 * Suggested searches under SEARCH's box: MEDIA's own "did you mean" and related topics (`/api/web/related`), for words
 * searched with Enter. `words` empty asks nothing and draws nothing.
 */
export default function SearchSuggest({ words, onPick }: { words: string; onPick: (words: string) => void }) {
  const [held, setHeld] = useState<{ for: string; related: Related } | null>(null);
  useEffect(() => {
    if (words === '') return;
    let live = true;
    void loadRelated(words, false)
      .then((related) => live && setHeld({ for: words, related }))
      .catch(() => undefined);
    return () => {
      live = false;
    };
  }, [words]);
  const related = words !== '' && held?.for === words ? held.related : null;
  if (related === null || (related.suggestion === null && related.topics.length === 0)) return null;
  const key = (query: string, label: string) => (
    <button key={label} type="button" onClick={() => onPick(query)} className={PLATE} data-search-suggest={query} {...explain(`Searches the whole site again for the words ${query}.`, 'Suggested from what you just searched: a nearer spelling, or a topic beside it.')}>
      [ {label.toUpperCase()} ]
    </button>
  );
  return (
    <div role="group" aria-label="Suggested searches" className="flex flex-wrap items-center gap-1" data-search-suggested>
      {related.suggestion !== null ? (
        <>
          <span className="text-label text-ink-quiet">DID YOU MEAN:</span>
          {key(related.suggestion, related.suggestion)}
        </>
      ) : null}
      {related.topics.length > 0 ? (
        <>
          <span className="text-label text-ink-quiet">TRY:</span>
          {related.topics.map((topic) => key(topic.query, topic.label))}
        </>
      ) : null}
    </div>
  );
}
