import Link from 'next/link';
import { ARCHIVE_PROJECTS } from '../../lib/projects/debaser';

/**
 * The projects index's body, drawn by the desktop page (`app/projects/page.tsx`, inside its window) and by the phone's
 * PROJECTS screen (`app/m/projects/page.tsx`, R1130-71 step 10a): one drawing, two frames.
 */
export default function ProjectsIndexBody() {
  return (
    <section>
      <div className="title-line text-accent-ink">
        <span>THE PROJECTS</span>
      </div>

      <ul>
        {ARCHIVE_PROJECTS.map((project) => (
          <li key={project.id} className="rule-pixel">
            <Link
              href={project.href}
              className="block p-3 text-label font-bold hover:bg-pointed"
            >
              <span className="flex flex-wrap items-baseline gap-x-2">
                <span className="text-sm">{project.title}</span>
              </span>
              <span className="mt-1 block max-w-prose font-normal text-ink">{project.summary}</span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
