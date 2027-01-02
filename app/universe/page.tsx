import type { Metadata } from 'next';
import SiteWindow from '../components/SiteWindow';
import UniverseDoor from '../components/UniverseDoor';

export const metadata: Metadata = {
  title: 'DEBASER.SITE - The universe',
  description: 'One universe on the real clock: it grows, burns, is swallowed and begins again, and everybody sees the same moment of it.',
};

/** The plain address that opens straight into CYCLICAL OMEGA, for somebody who was given a link: whatever background they have stays theirs. */
export default function UniversePage() {
  return (
    <SiteWindow title="DEBASER_OS - v1.0 [THE UNIVERSE]" active="forum">
      <h1 className="sr-only">DEBASER.SITE // THE UNIVERSE</h1>
      <UniverseDoor />
    </SiteWindow>
  );
}
