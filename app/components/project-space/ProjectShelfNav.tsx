import Link from 'next/link';
import { projectPath, shelfInfo } from '../../lib/project-space/rules';
import type { Project, ShelfId } from '../../lib/project-space/types';
import { SHELF_CHIP } from '../../lib/ui/controls';
import { explain } from '../../lib/ui/explain';

const CURRENT = 'key key-fill [--key-fill:var(--color-ink)] px-2 py-0.5 text-paper max-sm:inline-flex max-sm:min-h-tap max-sm:items-center max-sm:px-3 max-sm:text-sm';

/** The strip over a shelf of a member's project, as DEBASER's `ProjectSectionNav`: back to the project, and one key a shelf. */
export default function ProjectShelfNav({ project, current }: { project: Project; current: ShelfId }) {
  return (
    <div className="mb-4 flex flex-wrap items-center gap-1 text-label text-ink">
      <Link href={projectPath(project.slug)} className={SHELF_CHIP} {...explain('Goes back to the project\'s own page.', 'Where all the parts of this project are gathered.')}>
        [ &lt; {project.name} ]
      </Link>
      <span className="px-1 text-ink">::</span>
      {project.shelves.map((id) => {
        const shelf = shelfInfo(id);
        return id === current ? (
          <span key={id} className={CURRENT} aria-current="page">
            [ {shelf.label} ]
          </span>
        ) : (
          <Link key={id} href={projectPath(project.slug, id)} className={SHELF_CHIP} {...explain(`Goes to the project's ${shelf.label} shelf.`, shelf.summary)}>
            [ {shelf.label} ]
          </Link>
        );
      })}
    </div>
  );
}
