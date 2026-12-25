import Link from 'next/link';
import { CYCLICAL_OMEGA_PROJECT } from '../../lib/projects/debaser';
import { OMEGA_SECTIONS } from '../../lib/projects/omega';
import { SHELF_CHIP } from '../../lib/ui/controls';
import { explain } from '../../lib/ui/explain';

const CURRENT = 'key key-fill [--key-fill:var(--color-ink)] px-2 py-0.5 text-paper max-sm:inline-flex max-sm:min-h-tap max-sm:items-center max-sm:px-3 max-sm:text-sm';

/** The strip over CYCLICAL OMEGA's shelves, as DEBASER's `ProjectSectionNav`: back to the project, and one key a shelf. */
export default function OmegaSectionNav({ current }: { current: (typeof OMEGA_SECTIONS)[number]['id'] }) {
  return (
    <div className="mb-4 flex flex-wrap items-center gap-1 text-label text-ink">
      <Link href={CYCLICAL_OMEGA_PROJECT.href} className={SHELF_CHIP} {...explain('Goes back to the CYCLICAL OMEGA project page.', 'Where its shelves are gathered.')}>
        [ &lt; {CYCLICAL_OMEGA_PROJECT.title} ]
      </Link>
      <span className="px-1 text-ink">::</span>
      {OMEGA_SECTIONS.map((section) =>
        section.id === current ? (
          <span key={section.id} className={CURRENT} aria-current="page">
            [ {section.label} ]
          </span>
        ) : (
          <Link key={section.id} href={section.href} className={SHELF_CHIP} {...explain(`Goes to the project's ${section.label} shelf.`, section.summary)}>
            [ {section.label} ]
          </Link>
        ),
      )}
    </div>
  );
}
