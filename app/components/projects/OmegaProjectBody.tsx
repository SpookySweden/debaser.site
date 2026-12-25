import Link from 'next/link';
import { pluralise } from '../../lib/forum/format';
import { CYCLICAL_OMEGA_PROJECT } from '../../lib/projects/debaser';
import { OMEGA_SECTIONS } from '../../lib/projects/omega';
import { TITLE_BAR } from '../../lib/ui/controls';
import { explain } from '../../lib/ui/explain';
import SpriteSlot from '../SpriteSlot';

/** CYCLICAL OMEGA's own page: its cover and line, and a tile a shelf. */
export default function OmegaProjectBody() {
  return (
    <>
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <SpriteSlot src={CYCLICAL_OMEGA_PROJECT.cover as string} alt="CYCLICAL OMEGA cover" width={64} height={64} title="Its cover drawing is not made yet." />
        <div className="min-w-0">
          <p className="text-title font-bold text-accent-ink">{CYCLICAL_OMEGA_PROJECT.title}</p>
          <p className="max-w-prose text-prose text-ink">{CYCLICAL_OMEGA_PROJECT.summary}</p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
        {OMEGA_SECTIONS.map((section) => (
          <Link key={section.id} href={section.href} className="block hover:bg-pointed" {...explain(`Opens the project's ${section.label} shelf.`, section.summary)}>
            <div className={TITLE_BAR}>
              <span>{section.label}</span>
              <span>
                {section.count} {pluralise(section.count, section.unit)}
              </span>
            </div>
            <div className="space-y-1 p-3 text-label font-bold">
              <p className="text-key">{section.summary}</p>
            </div>
          </Link>
        ))}
      </div>
    </>
  );
}
