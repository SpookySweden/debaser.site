import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import ProjectBody from '../../components/project-space/ProjectBody';
import SiteWindow from '../../components/SiteWindow';
import { PROJECTS_ON } from '../../lib/project-space/repository';
import { isProjectAddress } from '../../lib/project-space/rules';

// The tab never names a member's project: it may be private (as DOCS does).
export const metadata: Metadata = {
  title: 'DEBASER.SITE - Project',
  description: 'A member\'s project, with its shelves.',
};

/** One member's project. `/projects/debaser` is its own written page, and Next picks that one first. */
export default async function MemberProjectPage({ params }: { params: Promise<{ project: string }> }) {
  const { project } = await params;
  if (!PROJECTS_ON || !isProjectAddress(project)) notFound();

  return (
    <SiteWindow title="DEBASER_OS - v1.0 [PROJECTS]" tip="A member's project.">
      <h1 className="sr-only">DEBASER.SITE // PROJECT</h1>

      <ProjectBody slug={project} />
    </SiteWindow>
  );
}
