import type { Metadata } from 'next';
import SiteWindow from '../components/SiteWindow';
import ConceptsBody from '../components/projects/ConceptsBody';

export const metadata: Metadata = {
  title: 'DEBASER.SITE - Concept Archive',
  description: 'Concept art and design sheets from the Debaser archive.',
};

/** The concept archive. Its body is `ConceptsBody`, which the phone's screen draws too (R1130-71 step 10a). */
export default function Concepts() {
  return (
    <SiteWindow
      title="DEBASER_OS - v1.0 [CONCEPT ARCHIVE]"
      active="home"
      tip="Concept sheets."
    >
    <h1 className="sr-only">DEBASER.SITE // CONCEPT ARCHIVE</h1>

    <ConceptsBody />
    </SiteWindow>
  );
}
