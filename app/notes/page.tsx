import type { Metadata } from 'next';
import SiteWindow from '../components/SiteWindow';
import NotesBody from '../components/projects/NotesBody';
import { projectSection } from '../lib/projects/debaser';

export const metadata: Metadata = {
  title: 'DEBASER.SITE - Notes',
  description: 'Working notes and house rules: how the debaser archive is built and kept.',
};

/** The notes shelf. Its body is `NotesBody`, which the phone's screen draws too (R1130-71 step 10a). */
export default function NotesPage() {
  const section = projectSection('notes');

  return (
    <SiteWindow title="DEBASER_OS - v1.0 [PROJECTS / DEBASER / NOTES]" active="home" tip={section?.note}>
    <h1 className="sr-only">DEBASER.SITE // NOTES</h1>

    <NotesBody />
    </SiteWindow>
  );
}
