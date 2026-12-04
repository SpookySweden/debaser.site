import Link from 'next/link';
import ProjectSectionNav from '../ProjectSectionNav';
import { formatStamp } from '../../lib/forum/format';
import { PROJECT_NOTES } from '../../lib/projects/notes';

/**
 * The notes shelf's body, drawn by the desktop page (`app/notes/page.tsx`) and by the phone's screen
 * (`app/m/notes/page.tsx`, R1130-71 step 10a).
 */
export default function NotesBody() {
  return (
    <>
    <ProjectSectionNav current="notes" />

    <div className="space-y-4">
      {PROJECT_NOTES.map((note) => (
        <section
          key={note.id}
          id={note.id}
        >
          {/* Each note folds shut under its title (Luke, 2026-10-25, SPEC-less-text.md): the page is a
              list of titles, and a reader opens the one they want. Native <details>, like a thread. */}
          <details className="group">
          <summary className="title-line flex-wrap cursor-pointer select-none text-accent-ink hover:underline max-sm:min-h-tap">
            <span>
              <span aria-hidden="true" className="group-open:hidden">[+] </span>
              <span aria-hidden="true" className="hidden group-open:inline">[-] </span>
              {note.title}
            </span>
            {/* The stamp is the board's blue on light panels; on the navy bar it
                stays plain white so it can be read. */}
            <span>FILED {formatStamp(note.filed)}</span>
          </summary>

          <div className="space-y-2 p-3">
            <p className="flex flex-wrap items-center gap-1 text-label font-bold">
              {note.kinds.map((kind) => (
                <span key={kind} className="border border-ink-plate bg-paper px-1">
                  {kind}
                </span>
              ))}
            </p>

            {note.body.map((paragraph) => (
              <p key={paragraph.slice(0, 24)} className="text-prose leading-normal text-ink">
                {paragraph}
              </p>
            ))}

            {note.href === undefined || note.hrefLabel === undefined ? null : (
              <p className="text-label font-bold">
                <Link href={note.href} className="underline hover:bg-pointed">
                  {note.hrefLabel}
                </Link>
              </p>
            )}
          </div>
          </details>
        </section>
      ))}
    </div>
    </>
  );
}
