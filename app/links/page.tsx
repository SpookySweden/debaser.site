import type { Metadata } from 'next';
import SiteWindow from '../components/SiteWindow';
import LinksBody from '../components/projects/LinksBody';
import { projectSection } from '../lib/projects/debaser';

export const metadata: Metadata = {
  title: 'DEBASER.SITE - Links',
  description: 'The link shelf: every page of the debaser archive, and the outbound links filed by hand.',
};

/** The link shelf. Its body is `LinksBody`, which the phone's screen draws too (R1130-71 step 10a). */
export default function LinksPage() {
  const section = projectSection('links');

  return (
    <SiteWindow title="DEBASER_OS - v1.0 [PROJECTS / DEBASER / LINKS]" active="home" tip={section?.note}>
    <h1 className="sr-only">DEBASER.SITE // LINKS</h1>

    <LinksBody />
    </SiteWindow>
  );
}
