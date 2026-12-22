'use client';

import { useRouter } from 'next/navigation';
import { useLayoutEffect, useRef, useState } from 'react';
import { askToSee } from '../../lib/seeing/ask';
import { browserHref } from '../../lib/seeing/address';
import { keyOf } from '../../lib/recommender/engine';
import { keptRef, notForMe } from '../../lib/recommender/history';
import { explain } from '../../lib/ui/explain';
import { layoutView, viewListClass, type MediaView } from '../../lib/web/media-view';
import { wordsIn } from '../ForYouParts';
import { FILTER_KEY } from '../WebFilterFold';
import SiteCard from './SiteCard';
import { canRetry, PROBLEM_WORDS, type SiteResult, type SitesAnswer } from './site-results';

/** Rows in the views that are not a grid of columns. */
const ROWS = 3;

/**
 * WEB PAGES: one row of SITE cards above MEDIA's own results, while WEB is on. The row is as tall while the web is asked, once it has
 * answered and when it has nothing or fails (its words stand in the empty row), so whatever this search does, no card under it moves.
 * SHOW ALL, pressed, lays the rest out; nothing more is asked for them.
 */
export default function SiteLane({ words, line, answer, slow, onRetry, view, never }: { words: string | null; line: string | null; answer: SitesAnswer | null; slow: boolean; onRetry: () => void; view: MediaView; /** What the reader said NOT FOR ME to, anywhere, before (recommender/engine.ts `hiddenKeys`). */ never: ReadonlySet<string> }) {
  const router = useRouter();
  const grid = layoutView(view) === 'grid';
  const list = useRef<HTMLUListElement>(null);
  const [columns, setColumns] = useState(4);
  const [allFor, setAllFor] = useState<string | null>(null);
  const [hidden, setHidden] = useState<ReadonlySet<string>>(() => new Set());
  const drawn = words !== null;
  useLayoutEffect(() => {
    const box = list.current;
    if (box === null || !grid) return;
    const measure = () => {
      // Folded away, it has no columns to count.
      if (box.clientWidth > 0) setColumns(Math.max(1, getComputedStyle(box).gridTemplateColumns.split(' ').length));
    };
    measure();
    const watch = new ResizeObserver(measure);
    watch.observe(box);
    return () => watch.disconnect();
  }, [grid, drawn]);

  if (words === null) {
    return line === null ? null : (
      <p role="status" className="py-1 text-label font-bold text-ink-quiet wrap-anywhere" data-web-line>
        {line}
      </p>
    );
  }
  const oneRow = grid ? columns : ROWS;
  const sites = answer !== null && 'sites' in answer ? answer.sites.filter((site) => !hidden.has(site.address) && !never.has(keyOf('media', keptRef(site.address)))) : [];
  const all = allFor === words;
  const cards: readonly (SiteResult | null)[] = sites.length === 0 ? Array.from({ length: oneRow }, () => null) : all ? sites : sites.slice(0, oneRow);
  const problem = answer !== null && 'problem' in answer ? answer.problem : null;
  const says =
    answer === null ? (slow ? 'STILL ASKING THE WEB...' : 'ASKING THE WEB...') : problem !== null ? PROBLEM_WORDS[problem] : sites.length === 0 && 'sites' in answer && answer.sites.length > 0 ? 'EVERY WEB PAGE THIS FOUND IS ONE YOU SAID IS NOT FOR YOU.' : sites.length === 0 ? `NO WEB PAGES FOUND FOR "${words.toUpperCase()}".` : null;
  const open = (site: SiteResult) => {
    askToSee(site.address);
    router.push(browserHref(null));
  };
  const hide = (site: SiteResult) => {
    setHidden((now) => new Set([...now, site.address]));
    void notForMe({ kind: 'media', ref: site.address, title: site.title, maker: '', words: wordsIn(site.title) });
  };
  return (
    <section aria-label="Web pages" className="mb-2" data-web-lane={answer === null ? 'asking' : (problem ?? (sites.length === 0 ? 'none' : 'found'))}>
      <div className="flex items-center gap-x-2">
        <h2 className="text-label font-bold text-ink">WEB PAGES</h2>
        {answer !== null && 'source' in answer && sites.length > 0 ? <span className="text-label text-ink-quiet" data-web-source>{`FOUND BY ${answer.source}`}</span> : null}
        {sites.length > oneRow ? (
          <button type="button" onClick={() => setAllFor(all ? null : words)} aria-expanded={all} className={FILTER_KEY} data-web-all {...explain(all ? 'Shows one row of web pages again.' : 'Shows every web page this search found.', 'Nothing more is asked of the web for them.')}>
            {all ? '[ SHOW ONE ROW ]' : `[ SHOW ALL ${sites.length} ]`}
          </button>
        ) : (
          // The key's room, so the line is as tall before it comes.
          <span aria-hidden="true" className={`${FILTER_KEY} invisible w-0 overflow-hidden px-0`}>[</span>
        )}
      </div>
      <div className="relative">
        {/* EDITORIAL makes a list's first card its big one; a web page never is, so its rows are plain here. */}
        <ul ref={list} className={grid ? viewListClass(view) : ''} aria-label={sites.length > 0 ? 'Web pages' : undefined} aria-hidden={sites.length === 0 ? true : undefined} data-media-loading-cards={sites.length === 0 ? '' : undefined}>
          {cards.map((site, index) => (
            <SiteCard key={site?.address ?? `waiting-${index}`} site={site} view={view} why={`THE WEB SEARCH FOUND THIS FOR "${words.toUpperCase()}"`} onOpen={open} onHide={hide} />
          ))}
        </ul>
        {says === null ? null : (
          <div className="absolute inset-0 flex flex-wrap content-center items-center justify-center gap-2 border border-dashed border-line p-2" data-web-says>
            <p role="status" className="text-label font-bold text-ink wrap-anywhere">
              {says}
            </p>
            {problem !== null && canRetry(problem) ? (
              <button type="button" onClick={onRetry} className={FILTER_KEY} data-web-retry {...explain('Asks the web again for the same words.', 'MEDIA’s own results stay as they are.')}>
                [ TRY AGAIN ]
              </button>
            ) : null}
          </div>
        )}
      </div>
    </section>
  );
}
