import Link from 'next/link';
import ProjectSectionNav from '../ProjectSectionNav';
import { CONCEPT_SHEETS } from '../../lib/concepts/sheets';
import { pluralise } from '../../lib/forum/format';
import { PROJECT_SECTIONS } from '../../lib/projects/debaser';
import { ARCHIVE_LINKS, OUTBOUND_LINKS } from '../../lib/projects/links';
import { PROJECT_NOTES } from '../../lib/projects/notes';
import { TRACKS } from '../../lib/projects/tracks';

/**
 * What is on each shelf, counted from the manifest that owns it rather than typed
 * out here, so a tile can never claim a number the shelf does not have.
 */
const SECTION_COUNTS: Record<string, string> = {
  concepts: `${CONCEPT_SHEETS.length} ${pluralise(CONCEPT_SHEETS.length, 'SHEET')}`,
  music: `${TRACKS.length} ${pluralise(TRACKS.length, 'TRACK')}`,
  notes: `${PROJECT_NOTES.length} ${pluralise(PROJECT_NOTES.length, 'NOTE')}`,
  links: `${ARCHIVE_LINKS.length + OUTBOUND_LINKS.length} ${pluralise(
    ARCHIVE_LINKS.length + OUTBOUND_LINKS.length,
    'LINK',
  )}`,
};

/**
 * The debaser project's body (its shelves), drawn by the desktop page (`app/projects/debaser/page.tsx`) and by the
 * phone's screen (`app/m/projects/debaser/page.tsx`, R1130-71 step 10a).
 */
export default function DebaserProjectBody() {
  return (
    <>
    <ProjectSectionNav />

    <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
      {PROJECT_SECTIONS.map((section) => (
        <Link
          key={section.id}
          href={section.href}
          className="block hover:bg-pointed"
        >
          <div className="title-line text-accent-ink">
            <span>{section.label}</span>
            <span>{SECTION_COUNTS[section.id] ?? 'OPEN'}</span>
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
