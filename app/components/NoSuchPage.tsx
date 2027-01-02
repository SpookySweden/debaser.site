'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { PLATE, PLATE_MAIN } from '../lib/ui/controls';
import { explain } from '../lib/ui/explain';
import { openSearch } from '../lib/search/site-search';

/** The address nothing stands at, and the two ways on. */
export default function NoSuchPage() {
  const pathname = usePathname();
  return (
    <section className="flex flex-col items-start gap-3 p-3" data-no-such-page>
      <p className="text-title text-accent-ink">NOTHING IS AT THIS ADDRESS.</p>
      <p className="max-w-full break-all text-label text-ink-quiet">{pathname}</p>
      <div className="flex flex-wrap gap-2">
        <Link href="/forum" className={PLATE_MAIN} {...explain('Opens the board, where the site begins.', 'Every other page is on the bar above.')}>
          [ THE BOARD ]
        </Link>
        <button type="button" onClick={() => openSearch()} className={PLATE} {...explain('Opens SEARCH, which looks through the whole site.', 'For when you know what you are after, but not where it stands.')}>
          [ SEARCH ]
        </button>
      </div>
    </section>
  );
}
