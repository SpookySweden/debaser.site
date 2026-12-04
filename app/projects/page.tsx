import type { Metadata } from 'next';
import SiteWindow from '../components/SiteWindow';
import ProjectsIndexBody from '../components/projects/ProjectsIndexBody';

export const metadata: Metadata = {
  title: 'DEBASER.SITE - Projects',
  description: 'The projects the archive holds, and what is filed under each one.',
};

/**
 * The projects index: the map, before any one project's own page.
 *
 * It is drawn from `ARCHIVE_PROJECTS` rather than from a link typed out here, which is the whole
 * reason that list exists - the module's own note says "a second project is one more entry here plus
 * its own page", and this is the page that makes that true. With one project today the map has one
 * row; it is a map rather than a block so that adding the second one is a data change and not a
 * rewrite.
 *
 * It is *not* a project's page, so it carries no `ProjectSectionNav`: that strip lists the shelves of
 * the debaser project, and offering them here would be offering the shelves of something the reader
 * has not chosen yet. The way in is the project's own row.
 *
 * The body is `ProjectsIndexBody`, which the phone's PROJECTS screen draws too (R1130-71 step 10a).
 */
export default function ProjectsPage() {
  return (
    <SiteWindow
      title="DEBASER_OS - v1.0 [PROJECTS]"
      tip="The projects."
      active="home"
    >
      <h1 className="sr-only">DEBASER.SITE // PROJECTS</h1>

      <ProjectsIndexBody />

    </SiteWindow>
  );
}
