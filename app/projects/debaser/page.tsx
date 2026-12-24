import type { Metadata } from 'next';
import SiteWindow from '../../components/SiteWindow';
import DebaserProjectBody from '../../components/projects/DebaserProjectBody';
import { DEBASER_PROJECT } from '../../lib/projects/debaser';

export const metadata: Metadata = {
  title: 'DEBASER.SITE - Debaser Project',
  description: 'The debaser project: concept sheets, music, notes and links, gathered on one page.',
};

/** The debaser project's page. Its shelves are `DebaserProjectBody`, which the phone's screen draws too (R1130-71 step 10a). */
export default function DebaserProjectPage() {
  return (
    <SiteWindow
      title="DEBASER_OS - v1.0 [PROJECTS / DEBASER]"
      active="home"
      tip={DEBASER_PROJECT.summary}
    >
    <h1 className="sr-only">DEBASER.SITE // {DEBASER_PROJECT.title}</h1>

    <DebaserProjectBody />

    </SiteWindow>
  );
}
