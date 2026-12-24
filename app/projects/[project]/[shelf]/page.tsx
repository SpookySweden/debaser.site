import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import ProjectBody from '../../../components/project-space/ProjectBody';
import SiteWindow from '../../../components/SiteWindow';
import { PROJECTS_ON } from '../../../lib/project-space/repository';
import { WORKING_SHELVES, isProjectAddress, isShelfId } from '../../../lib/project-space/rules';

export const metadata: Metadata = {
  title: 'DEBASER.SITE - Project shelf',
  description: 'One shelf of a member\'s project.',
};

/** One shelf of a member's project. */
export default async function MemberShelfPage({ params }: { params: Promise<{ project: string; shelf: string }> }) {
  const { project, shelf } = await params;
  if (!PROJECTS_ON || !isProjectAddress(project) || !isShelfId(shelf) || !WORKING_SHELVES.includes(shelf)) notFound();

  return (
    <SiteWindow title="DEBASER_OS - v1.0 [PROJECTS]" tip="A shelf of a member's project.">
      <h1 className="sr-only">DEBASER.SITE // PROJECT</h1>

      <ProjectBody slug={project} shelf={shelf} />
    </SiteWindow>
  );
}
