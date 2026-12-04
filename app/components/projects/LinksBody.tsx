import Link from 'next/link';
import ProjectSectionNav from '../ProjectSectionNav';
import { ARCHIVE_LINKS, OUTBOUND_LINKS } from '../../lib/projects/links';
import { explain } from '../../lib/ui/explain';

/**
 * The link shelf's body, drawn by the desktop page (`app/links/page.tsx`) and by the phone's screen
 * (`app/m/links/page.tsx`, R1130-71 step 10a).
 *
 * Two lists that are not the same kind of thing: the archive's own pages, which
 * are the same hrefs the taskbar uses and so can never go stale, and the outbound
 * links, which are only worth listing once somebody has decided they should be -
 * so that half says it is waiting rather than guessing at addresses.
 */
export default function LinksBody() {
  return (
    <>
    <ProjectSectionNav current="links" />

    <section>
      <div className="title-line text-accent-ink">
        <span>THE ARCHIVE</span>
      </div>

      <ul>
        {ARCHIVE_LINKS.map((link) => (
          <li
            key={link.id}
            className="rule-pixel flex flex-wrap items-baseline gap-x-2 gap-y-1 p-2 text-label font-bold"
          >
            <Link href={link.href} {...explain(`Goes to the ${link.label} page of this site.`, link.summary)} className="text-key underline hover:bg-pointed max-sm:inline-flex max-sm:min-h-tap max-sm:items-center">
              {link.label}
            </Link>
            <span className="text-ink">:: {link.summary}</span>
          </li>
        ))}
      </ul>
    </section>

    <section className="mt-4">
      <div className="title-line text-accent-ink">
        <span>OUTBOUND</span>
      </div>

      {OUTBOUND_LINKS.length === 0 ? (
        <div className="space-y-2 p-3 text-label font-bold text-ink">
          <p>NOTHING YET.</p>
        </div>
      ) : (
        <ul>
          {OUTBOUND_LINKS.map((link) => (
            <li
              key={link.id}
              className="rule-pixel flex flex-wrap items-baseline gap-x-2 gap-y-1 p-2 text-label font-bold"
            >
              <span className="text-key" title={link.href}>
                {link.label}
              </span>
              <span className="text-ink">:: {link.summary}</span>
            </li>
          ))}
        </ul>
      )}
    </section>
    </>
  );
}
