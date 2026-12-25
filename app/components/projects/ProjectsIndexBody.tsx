import Link from 'next/link';
import { explain } from '../../lib/ui/explain';
import { PROJECTS_ON } from '../../lib/project-space/repository';
import { ARCHIVE_PROJECTS } from '../../lib/projects/debaser';
import MemberProjects from '../project-space/MemberProjects';
import SpriteSlot from '../SpriteSlot';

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
              className={`${project.cover === undefined ? 'block' : 'flex gap-3'} p-3 text-label font-bold hover:bg-pointed`}
              {...explain(`Opens the ${project.title} project's own page.`)}
            >
              {project.cover === undefined ? null : <SpriteSlot src={project.cover} alt={`${project.title} cover`} width={64} height={64} title="Its cover drawing is not made yet." />}
              <span className="min-w-0">
                <span className="flex flex-wrap items-baseline gap-x-2">
                  <span className="text-sm">{project.title}</span>
                </span>
                <span className="mt-1 block max-w-prose font-normal text-ink">{project.summary}</span>
              </span>
            </Link>
          </li>
        ))}
      </ul>

      {/* Members' own projects and the key that makes one (SPEC-new-projects.md); off until they can be kept. */}
      {PROJECTS_ON ? <MemberProjects /> : null}
    </section>
  );
}
