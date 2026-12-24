import type { Metadata } from 'next';
import OmegaProjectBody from '../../components/projects/OmegaProjectBody';
import SiteWindow from '../../components/SiteWindow';
import { CYCLICAL_OMEGA_PROJECT } from '../../lib/projects/debaser';

export const metadata: Metadata = {
  title: 'DEBASER.SITE - Cyclical Omega',
  description: 'The universe behind the site: what we look at while we build it.',
};

export default function CyclicalOmegaPage() {
  return (
    <SiteWindow title="DEBASER_OS - v1.0 [PROJECTS / CYCLICAL OMEGA]" active="home" tip={CYCLICAL_OMEGA_PROJECT.summary}>
      <h1 className="sr-only">DEBASER.SITE // {CYCLICAL_OMEGA_PROJECT.title}</h1>

      <OmegaProjectBody />
    </SiteWindow>
  );
}
