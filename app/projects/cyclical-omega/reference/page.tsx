import type { Metadata } from 'next';
import OmegaReferenceBody from '../../../components/projects/OmegaReferenceBody';
import SiteWindow from '../../../components/SiteWindow';
import { CYCLICAL_OMEGA_PROJECT } from '../../../lib/projects/debaser';

export const metadata: Metadata = {
  title: 'DEBASER.SITE - Cyclical Omega reference',
  description: 'Videos about the shape of the universe, played one after another.',
};

export default function CyclicalOmegaReferencePage() {
  return (
    <SiteWindow title="DEBASER_OS - v1.0 [PROJECTS / CYCLICAL OMEGA]" active="home" tip={CYCLICAL_OMEGA_PROJECT.summary}>
      <h1 className="sr-only">DEBASER.SITE // {CYCLICAL_OMEGA_PROJECT.title}</h1>

      <OmegaReferenceBody />
    </SiteWindow>
  );
}
