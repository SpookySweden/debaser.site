import type { Metadata } from 'next';
import OmegaLinksBody from '../../../components/projects/OmegaLinksBody';
import SiteWindow from '../../../components/SiteWindow';
import { CYCLICAL_OMEGA_PROJECT } from '../../../lib/projects/debaser';

export const metadata: Metadata = {
  title: 'DEBASER.SITE - Cyclical Omega links',
  description: 'Reading about zooming through the universe.',
};

export default function CyclicalOmegaLinksPage() {
  return (
    <SiteWindow title="DEBASER_OS - v1.0 [PROJECTS / CYCLICAL OMEGA]" active="home" tip={CYCLICAL_OMEGA_PROJECT.summary}>
      <h1 className="sr-only">DEBASER.SITE // {CYCLICAL_OMEGA_PROJECT.title}</h1>

      <OmegaLinksBody />
    </SiteWindow>
  );
}
